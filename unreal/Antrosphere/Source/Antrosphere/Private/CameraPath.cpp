#include "CameraPath.h"
#include "ExplorerPawn.h"
#include "AstroMath.h"
#include "Universe.h"
#include "Dom/JsonObject.h"
#include "HAL/FileManager.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

namespace
{
	double Ease(double U) { return U * U * U * (U * (U * 6 - 15) + 10); }   // smootherstep

	template <class V>
	V Hermite(const V& P0, const V& P1, const V& M0, const V& M1, double H, double U)
	{
		const double U2 = U * U, U3 = U2 * U;
		return P0 * (2 * U3 - 3 * U2 + 1) + M0 * (H * (U3 - 2 * U2 + U)) + P1 * (-2 * U3 + 3 * U2) + M1 * (H * (U3 - U2));
	}

	FString Vec(const FVector& V) { return FString::Printf(TEXT("[%.17g, %.17g, %.17g]"), V.X, V.Y, V.Z); }

	FVector ReadVec(const TSharedPtr<FJsonObject>& O, const TCHAR* Name, const FVector& Default)
	{
		const TArray<TSharedPtr<FJsonValue>>* A;
		if (!O->TryGetArrayField(Name, A) || A->Num() != 3) return Default;
		return FVector((*A)[0]->AsNumber(), (*A)[1]->AsNumber(), (*A)[2]->AsNumber());
	}
}

FString FCameraPath::Dir()
{
	const FString D = FPaths::ConvertRelativePathToFull(FPaths::Combine(FPaths::ProjectDir(), TEXT("../paths")));
	IFileManager::Get().MakeDirectory(*D, true);
	return D;
}

FString FCameraPath::Resolve(const FString& Name)
{
	FString F = Name.EndsWith(TEXT(".json")) ? Name : Name + TEXT(".json");
	return FPaths::IsRelative(F) ? FPaths::Combine(Dir(), F) : F;
}

bool FCameraPath::Save(const FString& File) const
{
	// written by hand: %.17g keeps the Julian date and the km offsets exact
	FString S = FString::Printf(TEXT("{\n  \"version\": 1,\n  \"live\": %s,\n  \"keys\": [\n"), bLive ? TEXT("true") : TEXT("false"));
	for (int32 I = 0; I < Keys.Num(); ++I)
	{
		const FPathKey& K = Keys[I];
		S += FString::Printf(TEXT("    {\"t\": %.6f, \"jd\": %.17g, \"focus\": \"%s\", \"rel_km\": %s, \"fwd\": %s, \"up\": %s, \"fov\": %.6g, \"ev100\": %.6g, ")
			TEXT("\"flow\": %d, \"feed\": %d, \"spin\": %d, \"streaks\": %s, \"glare\": %s, \"orbits\": %s}%s\n"),
			K.T, K.JD, *K.Focus, *Vec(K.RelKm), *Vec(K.Fwd), *Vec(K.Up), K.Fov, K.EV100, K.Flow, K.Feed, K.Spin,
			K.bStreaks ? TEXT("true") : TEXT("false"), K.bGlare ? TEXT("true") : TEXT("false"), K.bOrbits ? TEXT("true") : TEXT("false"),
			I + 1 < Keys.Num() ? TEXT(",") : TEXT(""));
	}
	S += TEXT("  ]\n}\n");
	return FFileHelper::SaveStringToFile(S, *File, FFileHelper::EEncodingOptions::ForceUTF8WithoutBOM);
}

bool FCameraPath::Load(const FString& File)
{
	FString Text;
	if (!FFileHelper::LoadFileToString(Text, *File)) return false;
	TSharedPtr<FJsonObject> Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid()) return false;
	Keys.Reset();
	Root->TryGetBoolField(TEXT("live"), bLive);
	const TArray<TSharedPtr<FJsonValue>>* A;
	if (!Root->TryGetArrayField(TEXT("keys"), A)) return false;
	for (const TSharedPtr<FJsonValue>& V : *A)
	{
		const TSharedPtr<FJsonObject> O = V->AsObject();
		if (!O.IsValid()) continue;
		FPathKey K;
		O->TryGetNumberField(TEXT("t"), K.T);
		O->TryGetNumberField(TEXT("jd"), K.JD);
		O->TryGetStringField(TEXT("focus"), K.Focus);
		K.RelKm = ReadVec(O, TEXT("rel_km"), K.RelKm);
		K.Fwd = ReadVec(O, TEXT("fwd"), K.Fwd).GetSafeNormal();
		K.Up = ReadVec(O, TEXT("up"), K.Up).GetSafeNormal();
		O->TryGetNumberField(TEXT("fov"), K.Fov);
		O->TryGetNumberField(TEXT("ev100"), K.EV100);
		O->TryGetNumberField(TEXT("flow"), K.Flow);
		O->TryGetNumberField(TEXT("feed"), K.Feed);
		O->TryGetNumberField(TEXT("spin"), K.Spin);
		O->TryGetBoolField(TEXT("streaks"), K.bStreaks);
		O->TryGetBoolField(TEXT("glare"), K.bGlare);
		O->TryGetNumberField(TEXT("sky_ev"), K.SkyEV);
		O->TryGetStringField(TEXT("markers"), K.Markers);
		O->TryGetStringField(TEXT("cutaway"), K.Cutaway);
		O->TryGetBoolField(TEXT("radar"), K.bRadar);
		O->TryGetBoolField(TEXT("enhanced"), K.bEnhanced);
		O->TryGetBoolField(TEXT("sodium"), K.bSodium);
		O->TryGetNumberField(TEXT("craters"), K.Craters);
		O->TryGetBoolField(TEXT("orbits"), K.bOrbits);
		O->TryGetBoolField(TEXT("lock"), K.bLock);
		if (!O->TryGetNumberField(TEXT("lock_jd"), K.LockJD)) K.LockJD = K.JD;
		Keys.Add(K);
	}
	Keys.StableSort([](const FPathKey& X, const FPathKey& Y) { return X.T < Y.T; });
	return Keys.Num() > 0;
}

FPathView FCameraPath::Apply(AUniverse* U, double T, double ViewWidthPx, double DeltaSeconds, double ExtraEV) const
{
	FPathView View;
	if (!U || Keys.Num() == 0) return View;
	T = FMath::Clamp(T, Keys[0].T, Keys.Last().T);
	// locked keys turn with their body: from the key's JD to this frame's (time interpolated as below)
	TArray<FPathKey> Ks = Keys;
	{
		int32 I0 = 0;
		while (I0 < Ks.Num() - 2 && T > Ks[I0 + 1].T) ++I0;
		const FPathKey& A0 = Ks[I0];
		const FPathKey& B0 = Ks[FMath::Min(I0 + 1, Ks.Num() - 1)];
		const double U0 = Ks.Num() == 1 ? 0.0 : FMath::Clamp((T - A0.T) / FMath::Max(B0.T - A0.T, 1e-9), 0.0, 1.0);
		const double JDNow = FMath::Lerp(A0.JD, B0.JD, U0);
		for (FPathKey& K : Ks)
		{
			if (!K.bLock) continue;
			const int32 Ci = K.IsCraft() ? U->CraftIndex(K.Focus.RightChop(6)) : INDEX_NONE;
			const int32 Body = K.IsCraft() ? (Ci == INDEX_NONE ? INDEX_NONE : U->Craft(Ci).Body) : U->Catalog().Find(FName(*K.Focus));
			if (Body == INDEX_NONE) continue;
			const FMatrix M0 = U->Catalog().Orientation(Body, K.LockJD, U->PositionsKm());
			const FMatrix M1 = U->Catalog().Orientation(Body, JDNow, U->PositionsKm());
			auto Turn = [&](const FVector& Ecl) { return M1.TransformVector(M0.InverseTransformVector(Ecl)); };
			auto TurnU = [&](const FVector& Un) { return Astro::ToUnreal(Turn(Astro::ToUnreal(Un))); };   // ToUnreal is its own inverse
			K.RelKm = Turn(K.RelKm);
			K.Fwd = TurnU(K.Fwd);
			K.Up = TurnU(K.Up);
		}
	}
	int32 I = 0;
	while (I < Ks.Num() - 2 && T > Ks[I + 1].T) ++I;
	const FPathKey& A = Ks[I];
	const FPathKey& B = Ks[FMath::Min(I + 1, Ks.Num() - 1)];
	const double H = FMath::Max(B.T - A.T, 1e-9);
	const double Uu = Ks.Num() == 1 ? 0.0 : FMath::Clamp((T - A.T) / H, 0.0, 1.0);
	const bool bSame = A.Focus == B.Focus;

	// the look state: a flight to another focus arrives in the new focus's state; otherwise it switches at the next key
	const FPathKey& S = !bSame || Uu >= 1.0 ? B : A;
	View.bGalaxy = S.IsHole();
	View.bCraft = S.IsCraft();
	if (View.bGalaxy)
	{
		const int32 Hole = U->HoleIndex(S.HoleId());
		U->ActiveHole = Hole == INDEX_NONE ? 0 : Hole;
	}
	if (View.bCraft) U->ActiveCraft = U->CraftIndex(S.Focus.RightChop(6));
	U->FlowMode = S.Flow;
	U->FeedIndex = S.Feed;
	U->SpinIndex = FMath::Clamp(S.Spin, 0, FMath::Max(U->SpinCount() - 1, 0));
	U->bDiscStreaks = S.bStreaks;
	U->bGlare = S.bGlare;
	U->SkyEV = S.SkyEV;
	U->SetMarkers(S.Markers);
	U->bRadar = S.bRadar;
	U->bEnhancedColour = S.bEnhanced;
	U->bSodium = S.bSodium;
	U->TerrainCraters = S.Craters;
	U->CutawayBody = S.Cutaway.IsEmpty() ? NAME_None : FName(*S.Cutaway);
	U->bShowOrbits = S.bOrbits;

	// time runs linearly between keys (as it ran while recording)
	View.Rate = (B.JD - A.JD) * 86400.0 / H;
	U->bPaused = true;
	U->TimeScale = View.Rate;
	U->LastFrameSeconds = FMath::Max(DeltaSeconds, 1e-4);
	U->SetTime(FDateTime::FromJulianDay(FMath::Lerp(A.JD, B.JD, Uu)));

	const int32 Sun = U->Catalog().Find("sun");
	auto FocusOf = [&](const FPathKey& K)
	{
		if (K.IsCraft()) { const int32 C = U->CraftIndex(K.Focus.RightChop(6)); return C == INDEX_NONE ? Sun : U->Craft(C).Body; }
		return K.IsHole() ? Sun : U->Catalog().Find(FName(*K.Focus));
	};
	auto CentreKm = [&](const FPathKey& K)
	{
		if (K.IsHole()) { const int32 Ho = U->HoleIndex(K.HoleId()); return U->HoleCentreKmOf(Ho == INDEX_NONE ? 0 : Ho); }
		if (K.IsCraft()) return U->CraftKmOf(U->CraftIndex(K.Focus.RightChop(6)));
		const int32 Bo = U->Catalog().Find(FName(*K.Focus));
		return U->PositionsKm().IsValidIndex(Bo) ? U->PositionsKm()[Bo] : FVector::ZeroVector;
	};
	View.Focus = FocusOf(S);
	if (View.Focus == INDEX_NONE) View.Focus = Sun;

	FVector Rel, Fwd, Up;
	if (bSame)
	{
		// Catmull-Rom tangents from neighbours around the same focus; at rest at the ends and where the focus changes
		auto Tangent = [&](int32 K, auto Get) -> decltype(Get(Ks[0]))
		{
			using V = decltype(Get(Ks[0]));
			if (K <= 0 || K >= Ks.Num() - 1 || Ks[K - 1].Focus != Ks[K].Focus || Ks[K + 1].Focus != Ks[K].Focus) return V(0);
			return (Get(Ks[K + 1]) - Get(Ks[K - 1])) / FMath::Max(Ks[K + 1].T - Ks[K - 1].T, 1e-9);
		};
		const int32 J = FMath::Min(I + 1, Ks.Num() - 1);
		auto LogD = [](const FPathKey& K) { return FMath::Loge(FMath::Max(K.RelKm.Size(), 1e-9)); };
		auto Dir = [](const FPathKey& K) { return K.RelKm.GetSafeNormal(); };
		auto GetFwd = [](const FPathKey& K) { return K.Fwd; };
		auto GetUp = [](const FPathKey& K) { return K.Up; };
		const double D = FMath::Exp(Hermite(LogD(A), LogD(B), Tangent(I, LogD), Tangent(J, LogD), H, Uu));
		Rel = Hermite(Dir(A), Dir(B), Tangent(I, Dir), Tangent(J, Dir), H, Uu).GetSafeNormal() * D;
		Fwd = Hermite(A.Fwd, B.Fwd, Tangent(I, GetFwd), Tangent(J, GetFwd), H, Uu);
		Up = Hermite(A.Up, B.Up, Tangent(I, GetUp), Tangent(J, GetUp), H, Uu);
		auto Fov = [](const FPathKey& K) { return K.Fov; };
		auto Ev = [](const FPathKey& K) { return K.EV100; };
		View.Fov = Hermite(A.Fov, B.Fov, Tangent(I, Fov), Tangent(J, Fov), H, Uu);
		View.EV100 = Hermite(A.EV100, B.EV100, Tangent(I, Ev), Tangent(J, Ev), H, Uu);
	}
	else
	{
		// a flight along the straight line between the two camera places, at a speed that scales with the distance from the
		// nearer end: it leaves the start exponentially (r0 (e^λ − 1) from it) and comes in the same way (r1 (e^(Λ−λ) − 1)
		// from the end), the two halves meeting midway; λ runs eased over the segment. Each half is computed from its own end
		// so the km stay exact near a body or a stellar hole. The camera turns towards the new focus over the first half,
		// then settles on the key's own framing.
		const double E = Ease(Uu);
		const FVector CA = CentreKm(A), CB = CentreKm(B);
		const FVector Line = (CA + A.RelKm) - (CB + B.RelKm);       // start − end, km
		const double L = FMath::Max(Line.Size(), 1e-9);
		const FVector Dir = Line / L;                                  // from the end back to the start
		const double R0 = FMath::Max(A.RelKm.Size(), 1e-6), R1 = FMath::Max(B.RelKm.Size(), 1e-6);
		const double L0 = FMath::Loge(L / (2 * R0) + 1), L1 = FMath::Loge(L / (2 * R1) + 1), Lam = E * (L0 + L1);
		FVector CamKm;
		if (Lam < L0)
		{
			const FVector RelA = A.RelKm - Dir * (R0 * (FMath::Exp(Lam) - 1));
			CamKm = CA + RelA;
			Rel = (CA - CB) + RelA;
		}
		else
		{
			Rel = B.RelKm + Dir * (R1 * (FMath::Exp(L0 + L1 - Lam) - 1));
			CamKm = CB + Rel;
		}
		View.CamKm = CamKm;
		const FVector ToFocus = Astro::ToUnreal(-Rel).GetSafeNormal();
		const double LookE = Ease(FMath::Min(1.0, Uu * 2.0)), Settle = Ease(FMath::Clamp((Uu - 0.6) / 0.4, 0.0, 1.0));
		Fwd = FMath::Lerp(FMath::Lerp(A.Fwd, ToFocus, LookE), B.Fwd, Settle);
		Up = FMath::Lerp(A.Up, B.Up, E);
		View.Fov = FMath::Lerp(A.Fov, B.Fov, E);
		// exposure: from one key's to the other's, but once the camera is far from both ends (30× to 10⁴× its distance
		// there, when each subject has shrunk to a dot) the frame is the sky, keyed as the meter keys the night sky
		const double EvSky = AExplorerPawn::BaseEV + FMath::Log2(UE_DOUBLE_PI * U->SkyLuminance / 0.18 / (U->SolarLux1AU * 2.0 / 3.0)) + 1.5;   // 1.5 EV under the meter's grey card: the Milky Way not burnt
		auto Far = [](double X) { const double S = FMath::Clamp((X - FMath::Loge(30.0)) / (FMath::Loge(1e4) - FMath::Loge(30.0)), 0.0, 1.0); return S * S * (3 - 2 * S); };
		View.EV100 = FMath::Lerp(FMath::Lerp(A.EV100, B.EV100, E), EvSky, FMath::Min(Far(Lam), Far(L0 + L1 - Lam)));
	}
	Fwd = Fwd.GetSafeNormal(UE_SMALL_NUMBER, FVector::XAxisVector);
	Up = (Up - FVector::DotProduct(Up, Fwd) * Fwd).GetSafeNormal(UE_SMALL_NUMBER, FVector::ZAxisVector);
	View.Rot = FRotationMatrix::MakeFromXZ(Fwd, Up).ToQuat();
	View.EV100 -= ExtraEV;
	View.RelKm = Rel;
	if (bSame) View.CamKm = (View.bGalaxy || View.bCraft ? CentreKm(S) : U->PositionsKm().IsValidIndex(View.Focus) ? U->PositionsKm()[View.Focus] : FVector::ZeroVector) + Rel;

	U->CamRelHoleKm = Rel;
	U->bCamRelHole = View.bGalaxy;
	U->HighlightOrbit = View.Focus;
	U->PixelRadians = 2.0 * FMath::Tan(FMath::DegreesToRadians(View.Fov) / 2) / FMath::Max(ViewWidthPx, 1.0);
	U->WhiteNits = 1.2 * FMath::Pow(2.0, View.EV100);
	U->Place(View.CamKm, View.Focus);
	return View;
}
