#include "Comets.h"
#include "AstroMath.h"

namespace
{
	constexpr double GMSun = 1.32712440018e11 * 86400.0 * 86400.0;   // km³/day²
	constexpr double AUm = 1.495978707e11;
	constexpr double KmPerDayPerKmS = 86400.0;

	double Activity(const FCometParams& P, double R)
	{
		return R <= P.ActivityAU ? 1.0 : FMath::Exp(-(R - P.ActivityAU) / (0.3 * P.ActivityAU));
	}

	/** Deterministic pseudo-random unit vector. */
	FVector HashDir(uint32 Seed)
	{
		auto H = [](uint32 X) { X ^= X >> 16; X *= 0x7feb352dU; X ^= X >> 15; X *= 0x846ca68bU; X ^= X >> 16; return X; };
		const double U = H(Seed) / 4294967296.0, V = H(Seed * 2654435761U + 1) / 4294967296.0;
		const double Z = 2 * U - 1, A = 2 * UE_DOUBLE_PI * V, S = FMath::Sqrt(FMath::Max(0.0, 1 - Z * Z));
		return FVector(S * FMath::Cos(A), S * FMath::Sin(A), Z);
	}

	/** Ballistic flight under (1 − β) solar gravity, RK4, Tau days. */
	void Fly(FVector& P, FVector& V, double Mu, double Tau)
	{
		const int32 N = FMath::Clamp(FMath::CeilToInt(Tau / 0.5), 1, 200);
		const double H = Tau / N;
		auto Acc = [Mu](const FVector& X) { const double R = X.Size(); return -Mu * X / (R * R * R); };
		for (int32 K = 0; K < N; ++K)
		{
			const FVector A1 = Acc(P), V1 = V;
			const FVector A2 = Acc(P + V1 * (H / 2)), V2 = V + A1 * (H / 2);
			const FVector A3 = Acc(P + V2 * (H / 2)), V3 = V + A2 * (H / 2);
			const FVector A4 = Acc(P + V3 * H), V4 = V + A3 * H;
			P += (V1 + 2 * V2 + 2 * V3 + V4) * (H / 6);
			V += (A1 + 2 * A2 + 2 * A3 + A4) * (H / 6);
		}
	}

	void Normalise(TArray<FCometParticle>& Out, int32 From, double Total)
	{
		double Sum = 0;
		for (int32 I = From; I < Out.Num(); ++I) Sum += Out[I].Candela;
		if (Sum <= 0) return;
		for (int32 I = From; I < Out.Num(); ++I) Out[I].Candela *= Total / Sum;
	}
}

FVector Comets::Position(const double (&Small)[6], double JD)
{
	return Astro::SmallBodyPosition(Small, JD) * Astro::AU;
}

double Comets::LastTailGain = 1;

double Comets::HelioMagnitude(const double (&Small)[6], const FCometParams& P, double JD)
{
	const double T = JD - Small[5];
	double M1 = P.M1, K1 = P.K1, Lag = 0;
	for (const FCometSegment& S : P.Segments)
		if (T >= S.T0 && T < S.T1) { M1 = S.M1; K1 = S.K1; Lag = S.Lag; break; }
	const double R = Position(Small, JD - Lag).Size() / Astro::AU;
	return M1 + K1 * FMath::LogX(10.0, FMath::Max(R, 0.01));
}

double Comets::TotalCandela(const double (&Small)[6], const FCometParams& P, double JD)
{
	// E = 2.54e-6 · 10^(−0.4 m) lux at Δ = 1 AU → I = E · (1 AU)²
	return 2.54e-6 * FMath::Pow(10.0, -0.4 * HelioMagnitude(Small, P, JD)) * AUm * AUm;
}

void Comets::Build(const double (&Small)[6], const FCometParams& P, double JD, TArray<FCometParticle>& Out)
{
	Out.Reset();
	const FVector Pc = Position(Small, JD);
	const double R = Pc.Size() / Astro::AU;
	const double Total = TotalCandela(Small, P, JD) * Activity(P, R);
	if (!P.bValid || Total <= 0 || R > 3 * P.ActivityAU) return;
	const FVector Vc = (Position(Small, JD + 0.01) - Position(Small, JD - 0.01)) / 0.02;   // km/day

	// Coma: a 1/ρ profile from three nested Gaussians (scale length grows as r²: slower photo-destruction farther out).
	const double ComaShare = FMath::Max(0.0, 1 - P.DustFrac - P.IonFrac);
	const double Lc = P.ComaKm * R * R;
	const double Rings[3][2] = {{0.04, 0.3}, {0.2, 0.35}, {1.0, 0.35}};
	for (const auto& G : Rings) Out.Add({FVector::ZeroVector, Lc * G[0], Total * ComaShare * G[1], P.ComaRgb});

	// Dust tail (Finson & Probstein 1968): grains released over the past TauDays with β = 1e-3…1, ejected sunward at
	// v ∝ √β / √r, then flying under (1 − β) gravity. Each grain's light: production at release (the light curve then,
	// with its r² of sunlight taken out), cross-section per log β ∝ √β (size distribution n(s) ∝ s^−3.5, β ∝ 1/s),
	// sunlight at its present place ∝ 1/r².
	const int32 From = Out.Num();
	constexpr int32 NT = 72, NB = 20, NM = 4;
	const double QNow = FMath::Pow(10.0, -0.4 * HelioMagnitude(Small, P, JD)) * R * R;
	for (int32 K = 0; K < NT; ++K)
	{
		const double U = (K + 0.5) / NT;
		const double Tau = P.TauDays * U * U, DTau = P.TauDays * 2 * U / NT;
		const FVector P0 = Position(Small, JD - Tau);
		const FVector V0 = (Position(Small, JD - Tau + 0.01) - Position(Small, JD - Tau - 0.01)) / 0.02;
		const double R0 = P0.Size() / Astro::AU;
		const double Q = Activity(P, R0) * FMath::Pow(10.0, -0.4 * HelioMagnitude(Small, P, JD - Tau)) * R0 * R0 / QNow;
		if (Q < 1e-6) continue;
		const FVector SunWard = -P0.GetSafeNormal();
		for (int32 J = 0; J < NB; ++J)
		{
			const double Beta = FMath::Pow(10.0, -3.0 + 3.0 * (J + 0.5) / NB);
			const double Vej = P.EjectKmS * FMath::Sqrt(Beta) / FMath::Sqrt(R0) * KmPerDayPerKmS;
			for (int32 M = 0; M < NM; ++M)
			{
				FVector D = HashDir(uint32(K * 7919 + J * 104729 + M * 1299709 + 17));
				if (FVector::DotProduct(D, SunWard) < 0) D -= 2 * FVector::DotProduct(D, SunWard) * SunWard;
				FVector Pg = P0, Vg = V0 + D * Vej;
				Fly(Pg, Vg, (1 - Beta) * GMSun, Tau);
				const double Rg = Pg.Size() / Astro::AU;
				// width: the grain's spread from its ejection speed, at least the coma's core, and for old grains at least the
				// gap to the next release time (radiation-pressure drift β g τ · Δτ), so the tail reads as a continuous sheet
				const double Drift = Beta * GMSun / P0.SizeSquared() * Tau * DTau;
				const double Sigma = FMath::Max3(0.5 * Vej * Tau, 0.3 * Lc, 0.6 * Drift);
				Out.Add({Pg - Pc, Sigma, Q * DTau * FMath::Sqrt(Beta) / (Rg * Rg), P.DustRgb});
			}
		}
	}
	// Visual total magnitudes measure the head, not the tails: the dust inside HeadKm carries DustFrac of the m1 light and
	// the tail is all the older dust on top of it (cross-section ∝ time since release, A'Hearn's Afρ argument).
	double Raw = 0, Inside = 0;
	for (int32 I = From; I < Out.Num(); ++I)
	{
		const FCometParticle& G = Out[I];
		Raw += G.Candela;
		if (G.OffsetKm.Size() < P.HeadKm) Inside += G.Candela * (1 - FMath::Exp(-FMath::Square(P.HeadKm / G.SigmaKm) / 2));
	}
	const double TailGain = Inside > 0 ? FMath::Min(Raw / Inside, 300.0) : 1.0;
	LastTailGain = TailGain;
	Normalise(Out, From, Total * P.DustFrac * TailGain);

	// Ion tail: CO+ along the solar wind's direction as seen from the moving comet (wind 400 km/s radial, minus the
	// comet's velocity: the aberration angle), light falling off as exp(−s/L), in a few slightly splayed streamers.
	const int32 FromIon = Out.Num();
	const FVector Axis = (Pc.GetSafeNormal() * 400.0 * KmPerDayPerKmS - Vc).GetSafeNormal();
	const FVector Side = FVector::CrossProduct(Axis, FVector::ZAxisVector).GetSafeNormal();
	const FVector Up = FVector::CrossProduct(Axis, Side);
	constexpr int32 NI = 640;
	const double L = P.IonLengthKm;
	for (int32 I = 0; I < NI; ++I)
	{
		const double S = 4 * L * FMath::Square((I + 0.5) / NI);
		const double DS = 4 * L * 2 * ((I + 0.5) / NI) / NI;
		const int32 Ray = I % 5;
		const double Ang = FMath::DegreesToRadians(0.6 * (Ray - 2));
		const FVector Off = Axis * S + (Ray % 2 ? Side : Up) * (S * FMath::Tan(Ang));
		Out.Add({Off, FMath::Max(3000.0 + 0.015 * S, 0.6 * DS), FMath::Exp(-S / L) * DS, P.IonRgb});   // σ ≥ the gap: no beads
	}
	Normalise(Out, FromIon, Total * P.IonFrac);
}
