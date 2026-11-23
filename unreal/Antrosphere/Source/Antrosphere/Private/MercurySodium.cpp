#include "MercurySodium.h"
#include "AstroMath.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	constexpr double GMSun = 1.32712440018e11;   // km³/s²
	constexpr double GMMercury = 22032.0;        // km³/s²
	constexpr double RMercury = 2439.4;          // km
	constexpr double KOverMNa = 1.380649e-23 / 3.8175e-26 * 1e-6;   // k/m for Na, km²/s²/K
	constexpr double DaySec = 86400.0;

	uint32 Hash(uint32 X) { X ^= X >> 16; X *= 0x7feb352dU; X ^= X >> 15; X *= 0x846ca68bU; X ^= X >> 16; return X; }
	double U01(uint32 Seed) { return (Hash(Seed) + 0.5) / 4294967296.0; }

	/** A cosine-weighted direction about N. */
	FVector CosDir(const FVector& N, uint32 Seed)
	{
		const double U = U01(Seed), V = U01(Seed * 2654435761U + 7);
		const double R = FMath::Sqrt(U), A = 2 * UE_DOUBLE_PI * V;
		FVector T = FVector::CrossProduct(N, FMath::Abs(N.Z) < 0.9 ? FVector::ZAxisVector : FVector::XAxisVector).GetSafeNormal();
		const FVector B = FVector::CrossProduct(N, T);
		return (T * (R * FMath::Cos(A)) + B * (R * FMath::Sin(A)) + N * FMath::Sqrt(FMath::Max(0.0, 1 - U))).GetSafeNormal();
	}

	/** Mercury's heliocentric km, tabulated every Step s back from JD and read linearly (error ~2 km at 600 s). */
	struct FMercuryPath
	{
		double JD0 = 0, Step = 600;
		TArray<FVector> P;
		void Build(double JD, double Back)
		{
			JD0 = JD;
			const Astro::FPlanetElements* El = Astro::FindPlanet("mercury");
			const int32 N = FMath::CeilToInt(Back / Step) + 2;
			P.SetNum(N);
			for (int32 I = 0; I < N; ++I) P[I] = Astro::PlanetPosition(*El, JD - I * Step / DaySec) * Astro::AU;
		}
		/** T: seconds before JD0. */
		FVector At(double T) const
		{
			const double X = FMath::Clamp(T / Step, 0.0, double(P.Num() - 1) - 1e-9);
			const int32 I = int32(X);
			return FMath::Lerp(P[I], P[I + 1], X - I);
		}
		FVector Vel(double T) const { return (At(FMath::Max(T - 30, 0.0)) - At(T + 30)) / (T >= 30 ? 60.0 : 30.0 + T); }
	};
}

double MercurySodium::LastRayleighAt1e6 = 0;

bool FSodiumModel::Load(const FString& Path)
{
	FString Text;
	TSharedPtr<FJsonObject> O;
	if (!FFileHelper::LoadFileToString(Text, *Path) || !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), O) || !O.IsValid()) return false;
	const TArray<TSharedPtr<FJsonValue>>* T;
	if (!O->TryGetArrayField(TEXT("table"), T)) return false;
	for (const TSharedPtr<FJsonValue>& R : *T)
	{
		const TArray<TSharedPtr<FJsonValue>>& A3 = R->AsArray();
		if (A3.Num() < 3) continue;
		V.Add(A3[0]->AsNumber()); G.Add(A3[1]->AsNumber()); A.Add(A3[2]->AsNumber());
	}
	O->TryGetNumberField(TEXT("continuum_g_1AU"), ContinuumG);
	O->TryGetNumberField(TEXT("continuum_accel_1AU_ms2"), ContinuumA);
	O->TryGetNumberField(TEXT("tau_1au_s"), Tau1AU);
	O->TryGetNumberField(TEXT("source_atoms_per_s"), Source);
	O->TryGetNumberField(TEXT("photon_energy_J"), PhotonJ);
	O->TryGetNumberField(TEXT("V_lambda"), VLambda);
	const TArray<TSharedPtr<FJsonValue>>* L;
	if (O->TryGetArrayField(TEXT("launch"), L))
		for (const TSharedPtr<FJsonValue>& X : *L)
		{
			const TSharedPtr<FJsonObject> Q = X->AsObject();
			double Tk = 0, S = 0;
			if (Q.IsValid() && Q->TryGetNumberField(TEXT("T_K"), Tk) && Q->TryGetNumberField(TEXT("share"), S)) Launch.Add(FVector2D(Tk, S));
		}
	if (Launch.Num() == 0) Launch.Add(FVector2D(1300, 1));
	bValid = V.Num() > 4;
	return bValid;
}

void FSodiumModel::At(double Vr, double R, double& OutG, double& OutA) const
{
	const double S = 1.0 / FMath::Max(R * R, 1e-4);
	if (Vr <= V[0] || Vr >= V.Last()) { OutG = ContinuumG * S; OutA = ContinuumA * S; return; }   // beyond ±150 km/s: off the lines
	int32 Lo = 0, Hi = V.Num() - 1;
	while (Hi - Lo > 1) { const int32 M = (Lo + Hi) / 2; (V[M] <= Vr ? Lo : Hi) = M; }
	const double F = (Vr - V[Lo]) / (V[Hi] - V[Lo]);
	OutG = FMath::Lerp(G[Lo], G[Hi], F) * S;
	OutA = FMath::Lerp(A[Lo], A[Hi], F) * S;
}

void MercurySodium::Build(const FSodiumModel& M, double JD, TArray<FCometParticle>& Out)
{
	Out.Reset();
	if (!M.bValid) return;
	const Astro::FPlanetElements* El = Astro::FindPlanet("mercury");
	if (!El) return;
	const FVector Pm = Astro::PlanetPosition(*El, JD) * Astro::AU;
	const double Rnow = Pm.Size() / Astro::AU;
	const double Tau = M.Tau1AU * Rnow * Rnow;
	const double TMax = FMath::Min(4.5 * Tau, 2.0 * DaySec);
	FMercuryPath Path;
	Path.Build(JD, TMax + 600);

	// The light of N atoms scattering g photons/s each: I = N g E 683 V(λ) / 4π candela
	const double CdPerPhoton = M.PhotonJ * 683.0 * M.VLambda / (4 * UE_DOUBLE_PI);
	constexpr int32 NT = 240, NL = 112;
	const FLinearColor Na(1.0f, 0.62f, 0.12f);   // 589 nm
	const FVector SideView = FVector::CrossProduct(-Pm.GetSafeNormal(), FVector::ZAxisVector).GetSafeNormal();   // diagnostics
	const FVector Probe = Pm + Pm.GetSafeNormal() * 1e6;
	double Rayleigh = 0;
	for (int32 K = 0; K < NT; ++K)
	{
		const double U = (K + 0.5) / NT;
		const double Age = TMax * U * U, DAge = TMax * 2 * U / NT;
		const FVector P0 = Path.At(Age), V0 = Path.Vel(Age);
		const FVector SunWard = -P0.GetSafeNormal();
		for (int32 J = 0; J < NL; ++J)
		{
			const uint32 Seed = uint32(K * 7919 + J * 104729 + 13);
			// where on the dayside (cos of the solar zenith angle) and how fast (Maxwell flux: E = −kT ln(u1 u2))
			const FVector Nrm = CosDir(SunWard, Seed);
			double Tk = M.Launch[0].X, Pick = U01(Seed + 3), Acc = 0;
			for (const FVector2D& L : M.Launch) { Acc += L.Y; if (Pick <= Acc) { Tk = L.X; break; } }
			const double Speed = FMath::Sqrt(-2 * KOverMNa * Tk * FMath::Loge(U01(Seed + 5) * U01(Seed + 11)));
			FVector P = P0 + Nrm * (RMercury + 1), V = V0 + CosDir(Nrm, Seed + 17) * Speed;
			// fly forward Age seconds (T counts down: seconds before JD), adaptive RK4
			double T = Age, Survive = 1;
			bool bLost = false;
			auto Accel = [&](const FVector& X, const FVector& Vx, double Tb) -> FVector
			{
				const double R = X.Size();
				FVector Ac = -GMSun * X / (R * R * R);
				const FVector Dm = X - Path.At(Tb);
				const double D = Dm.Size();
				Ac -= GMMercury * Dm / (D * D * D);
				// in Mercury's shadow (the cylinder behind it): no sunlight, no push
				const FVector Out1 = X / R;
				const double Along = FVector::DotProduct(Dm, Out1);
				if (Along > 0 && (Dm - Along * Out1).SizeSquared() < RMercury * RMercury) return Ac;
				double Gp, Ap;
				M.At(FVector::DotProduct(Vx, Out1), R / Astro::AU, Gp, Ap);
				return Ac + Out1 * (Ap * 1e-3);   // m/s² → km/s²
			};
			while (T > 0)
			{
				const double D = (P - Path.At(T)).Size();
				const double H = FMath::Min(T, FMath::Clamp(0.03 * D / FMath::Max((V - Path.Vel(T)).Size(), 0.3), 5.0, 900.0));
				const FVector A1 = Accel(P, V, T), V1 = V;
				const FVector A2 = Accel(P + V1 * (H / 2), V + A1 * (H / 2), T - H / 2), V2 = V + A1 * (H / 2);
				const FVector A3 = Accel(P + V2 * (H / 2), V + A2 * (H / 2), T - H / 2), V3 = V + A2 * (H / 2);
				const FVector A4 = Accel(P + V3 * H, V + A3 * H, T - H), V4 = V + A3 * H;
				P += (V1 + 2 * V2 + 2 * V3 + V4) * (H / 6);
				V += (A1 + 2 * A2 + 2 * A3 + A4) * (H / 6);
				T -= H;
				const double R = P.Size() / Astro::AU;
				Survive *= FMath::Exp(-H / (M.Tau1AU * R * R));
				if ((P - Path.At(T)).Size() < RMercury) { bLost = true; break; }   // fell back onto the surface
				if (Survive < 1e-4) { bLost = true; break; }
			}
			if (bLost) continue;
			const FVector Off = P - Pm;
			const double R = P.Size() / Astro::AU;
			const FVector Out1 = P.GetSafeNormal();
			double Gp, Ap;
			M.At(FVector::DotProduct(V, Out1), R, Gp, Ap);
			const double Along = FVector::DotProduct(Off, Out1);
			if (Along > 0 && (Off - Along * Out1).SizeSquared() < RMercury * RMercury) Gp = 0;   // in the shadow: dark
			const double N = M.Source * DAge / NL * Survive;
			// width: the release's own spread (~0.5 km/s × age) and the gap to the next release along the tail
			// a puff of same-age atoms spreads at their ~1 km/s launch-speed scatter (smooths the sampling into a continuous tail)
			const double Sigma = FMath::Max3(300.0 + 1.0 * Age, 0.6 * (V - V0).Size() * DAge, 250.0);
			Out.Add({Off, Sigma, N * Gp * CdPerPhoton, Na});
			// side-on column brightness 1e6 km down the tail: R = Σ N g G2D / 1e10 (G2D per m²)
			const FVector Q = P - Probe;
			const double D2 = (Q - FVector::DotProduct(Q, SideView) * SideView).SizeSquared();
			const double Sm = Sigma * 1e3;
			Rayleigh += N * Gp * FMath::Exp(-D2 / (2 * Sigma * Sigma)) / (2 * UE_DOUBLE_PI * Sm * Sm) / 1e10;
		}
	}
	LastRayleighAt1e6 = Rayleigh;
}
