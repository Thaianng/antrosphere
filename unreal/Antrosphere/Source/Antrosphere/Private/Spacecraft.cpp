// AUniverse's spacecraft: catalog, places and the drawn model (see Spacecraft.h).
#include "Spacecraft.h"
#include "Universe.h"
#include "AstroMath.h"
#include "Components/StaticMeshComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "Misc/FileHelper.h"
#include "HAL/IConsoleManager.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

void AUniverse::LoadCrafts()
{
	FString Text;
	TSharedPtr<FJsonObject> Doc;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/spacecraft.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Doc) || !Doc.IsValid())
	{
		UE_LOG(LogTemp, Warning, TEXT("No Data/spacecraft.json: run python py/prep_spacecraft.py"));
		return;
	}
	const TArray<TSharedPtr<FJsonValue>>* List;
	if (!Doc->TryGetArrayField(TEXT("crafts"), List)) return;
	for (const TSharedPtr<FJsonValue>& V : *List)
	{
		const TSharedPtr<FJsonObject> O = V->AsObject();
		if (!O.IsValid()) continue;
		FCraft C;
		O->TryGetStringField(TEXT("id"), C.Id);
		O->TryGetStringField(TEXT("name"), C.Name);
		O->TryGetStringField(TEXT("model"), C.Model);
		O->TryGetStringField(TEXT("kind_vi"), C.KindVi);
		O->TryGetStringField(TEXT("years"), C.Years);
		O->TryGetStringField(TEXT("agency"), C.Agency);
		O->TryGetStringField(TEXT("summary_vi"), C.Summary);
		O->TryGetStringField(TEXT("credit_vi"), C.Credit);
		O->TryGetStringField(TEXT("span_note_vi"), C.SpanNote);
		O->TryGetNumberField(TEXT("span_m"), C.SpanM);
		const TArray<TSharedPtr<FJsonValue>>* D;
		if (O->TryGetArrayField(TEXT("details_vi"), D)) for (const TSharedPtr<FJsonValue>& X : *D) C.Details.Add(X->AsString());
		const TArray<TSharedPtr<FJsonValue>>* Ph;
		if (O->TryGetArrayField(TEXT("phases"), Ph))
			for (const TSharedPtr<FJsonValue>& X : *Ph)
			{
				const TSharedPtr<FJsonObject> Q = X->AsObject();
				FCraftPhase F;
				if (!Q.IsValid() || !Q->TryGetNumberField(TEXT("from_jd"), F.FromJD) || !Q->TryGetStringField(TEXT("model"), F.Model)) continue;
				Q->TryGetStringField(TEXT("credit_vi"), F.Credit);
				Q->TryGetStringField(TEXT("span_note_vi"), F.SpanNote);
				Q->TryGetNumberField(TEXT("span_m"), F.SpanM);
				C.Phases.Add(MoveTemp(F));
			}
		const TSharedPtr<FJsonObject>* P;
		if (O->TryGetObjectField(TEXT("place"), P))
		{
			FString Mode, BodyId;
			(*P)->TryGetStringField(TEXT("mode"), Mode);
			(*P)->TryGetStringField(TEXT("body"), BodyId);
			(*P)->TryGetStringField(TEXT("note_vi"), C.PlaceNote);
			(*P)->TryGetNumberField(TEXT("alt_km"), C.AltKm);
			(*P)->TryGetNumberField(TEXT("lat"), C.LatDeg);
			(*P)->TryGetNumberField(TEXT("lon"), C.LonDeg);
			(*P)->TryGetNumberField(TEXT("dist_au"), C.DistAu);
			(*P)->TryGetNumberField(TEXT("ra"), C.RaDeg);
			(*P)->TryGetNumberField(TEXT("dec"), C.DecDeg);
			(*P)->TryGetNumberField(TEXT("ground_albedo"), C.GroundAlbedo);
			(*P)->TryGetStringField(TEXT("terrain"), C.Terrain);
			const TArray<TSharedPtr<FJsonValue>>* Up;
			if ((*P)->TryGetArrayField(TEXT("model_up"), Up) && Up->Num() == 3)
				C.ModelUp = FVector((*Up)[0]->AsNumber(), (*Up)[1]->AsNumber(), (*Up)[2]->AsNumber()).GetSafeNormal(UE_SMALL_NUMBER, FVector::ZAxisVector);
			(*P)->TryGetNumberField(TEXT("radius_km"), C.SurfaceRadiusKm);
			const TArray<TSharedPtr<FJsonValue>>* Nrm;
			if ((*P)->TryGetArrayField(TEXT("normal"), Nrm) && Nrm->Num() == 3)
				C.SurfaceNormal = FVector((*Nrm)[0]->AsNumber(), (*Nrm)[1]->AsNumber(), (*Nrm)[2]->AsNumber()).GetSafeNormal();
			C.Place = Mode == TEXT("surface") ? ECraftPlace::Surface : Mode == TEXT("L1") ? ECraftPlace::L1 : Mode == TEXT("L2") ? ECraftPlace::L2
				: Mode == TEXT("trailing") ? ECraftPlace::Trailing : Mode == TEXT("helio") ? ECraftPlace::Helio : ECraftPlace::Orbit;
			C.BodyId = FName(*BodyId);
		}
		C.Body = Bodies.Find(C.BodyId);
		if (C.Body == INDEX_NONE) { C.Body = Bodies.Find("sun"); if (C.Place != ECraftPlace::Helio) C.Place = ECraftPlace::Trailing; }
		Crafts.Add(MoveTemp(C));
	}
	UE_LOG(LogTemp, Display, TEXT("Spacecraft: %d"), Crafts.Num());
	LoadCraftTracks();
}

void AUniverse::LoadCraftTracks()
{
	// "CTRK", count; per track: id (u8 length + bytes), kind u8, epoch f64, segments u32; per segment: centre (u8 + bytes),
	// t0, step, last f64, rows u32, columns u8, rows × columns f64
	TArray<uint8> B;
	if (!FFileHelper::LoadFileToArray(B, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/craft_tracks.bin"))) || B.Num() < 8
		|| FMemory::Memcmp(B.GetData(), "CTR2", 4) != 0)
	{
		UE_LOG(LogTemp, Warning, TEXT("No (current) Data/craft_tracks.bin: run python py/prep_craft_tracks.py (craft shown at representative places)"));
		return;
	}
	int64 At = 4;
	auto Read = [&](void* Dst, int64 Bytes) { if (At + Bytes > B.Num()) return false; FMemory::Memcpy(Dst, B.GetData() + At, Bytes); At += Bytes; return true; };
	auto ReadStr = [&](FString& Out)
	{
		uint8 L = 0;
		if (!Read(&L, 1) || At + L > B.Num()) return false;
		Out = FString::ConstructFromPtrSize(reinterpret_cast<const ANSICHAR*>(B.GetData() + At), L);
		At += L;
		return true;
	};
	uint32 Count = 0;
	Read(&Count, 4);
	int32 Matched = 0;
	for (uint32 K = 0; K < Count; ++K)
	{
		FString Id;
		FCraftTrack T;
		uint32 NSeg = 0;
		double Rot[3];
		if (!ReadStr(Id) || !Read(&T.Kind, 1) || !Read(&T.Epoch, 8) || !Read(&T.Attitude, 1) || !Read(Rot, 24) || !Read(&NSeg, 4)) break;
		T.Rot = FVector(Rot[0], Rot[1], Rot[2]);
		bool bOk = true;
		for (uint32 S = 0; S < NSeg && bOk; ++S)
		{
			FTrackSeg G;
			FString C;
			uint32 N = 0;
			uint8 Cols = 0;
			bOk = ReadStr(C) && Read(&G.T0, 8) && Read(&G.Step, 8) && Read(&G.Last, 8) && Read(&N, 4) && Read(&Cols, 1);
			if (!bOk) break;
			G.Centre = FName(*C);
			G.Body = Bodies.Find(G.Centre);
			G.N = int32(N);
			G.Cols = Cols;
			G.Rows.SetNumUninitialized(int64(N) * Cols);
			bOk = Read(G.Rows.GetData(), int64(N) * Cols * 8);
			if (bOk && G.Body != INDEX_NONE && G.N >= 2) T.Segs.Add(MoveTemp(G));
		}
		if (!bOk) break;
		const int32 I = CraftIndex(Id);
		if (I == INDEX_NONE || T.Segs.IsEmpty()) continue;
		Crafts[I].Track = CraftTracks.Add(MoveTemp(T));
		++Matched;
	}
	UE_LOG(LogTemp, Display, TEXT("Spacecraft tracks: %d of %u matched"), Matched, Count);
}

namespace
{
	/** Two-body propagation by universal variables (the web's flyby.ts kepler): km, km/s, s. */
	FVector Kepler(const FVector& R0, const FVector& V0, double Dt, double Mu)
	{
		const double R = R0.Size(), Vr = FVector::DotProduct(R0, V0) / R;
		const double Alpha = 2.0 / R - V0.SizeSquared() / Mu, Sq = FMath::Sqrt(Mu);
		auto Cf = [](double Z) { return Z > 1e-6 ? (1 - FMath::Cos(FMath::Sqrt(Z))) / Z : Z < -1e-6 ? (FMath::Cosh(FMath::Sqrt(-Z)) - 1) / -Z : 0.5 - Z / 24; };
		auto Sf = [](double Z)
		{
			return Z > 1e-6 ? (FMath::Sqrt(Z) - FMath::Sin(FMath::Sqrt(Z))) / FMath::Pow(Z, 1.5)
				: Z < -1e-6 ? (FMath::Sinh(FMath::Sqrt(-Z)) - FMath::Sqrt(-Z)) / FMath::Pow(-Z, 1.5) : 1.0 / 6 - Z / 120;
		};
		double X = Alpha > 0 ? Sq * Alpha * Dt : Sq * Dt / R;
		for (int32 K = 0; K < 60; ++K)
		{
			const double Z = Alpha * X * X, C = Cf(Z), S = Sf(Z);
			const double F = (R * Vr / Sq) * X * X * C + (1 - Alpha * R) * X * X * X * S + R * X - Sq * Dt;
			const double DF = (R * Vr / Sq) * X * (1 - Z * S) + (1 - Alpha * R) * X * X * C + R;
			const double D = F / DF;
			X -= D;
			if (FMath::Abs(D) < 1e-9 * (FMath::Abs(X) + 1)) break;
		}
		const double Z = Alpha * X * X;
		const double F = 1 - X * X / R * Cf(Z), G = Dt - X * X * X / Sq * Sf(Z);
		return R0 * F + V0 * G;
	}

	/** GM (km³/s²) of the bodies the tables are centred on (the web's flyby.ts). */
	double GmOf(FName C)
	{
		static const TMap<FName, double> Gm = {
			{"sun", 1.32712440018e11}, {"mercury", 22031.8}, {"venus", 324859.0}, {"earth", 398600.4}, {"moon", 4902.8},
			{"mars", 42828.37}, {"jupiter", 1.26686534e8}, {"saturn", 3.7931187e7}, {"uranus", 5.793939e6}, {"neptune", 6.836529e6},
			{"pluto", 869.6}, {"67p", 6.66e-7}, {"vesta", 17.29}, {"ceres", 62.63}, {"bennu", 4.89e-9}, {"eros", 4.46e-4}};
		const double* G = Gm.Find(C);
		return G ? *G : 1.0;
	}

	FVector RowPos(const FTrackSeg& S, int32 I) { const double* R = &S.Rows[int64(I) * S.Cols]; return FVector(R[0], R[1], R[2]); }
	FVector RowVel(const FTrackSeg& S, int32 I) { const double* R = &S.Rows[int64(I) * S.Cols]; return S.Cols >= 6 ? FVector(R[3], R[4], R[5]) : FVector::ZeroVector; }

	/** Position relative to the segment's centre at Unix ms Ms, if the segment covers it. */
	bool TableAt(const FTrackSeg& S, double Ms, FVector& Out)
	{
		const double End = S.End();
		if (Ms < S.T0 || Ms > End || S.N < 2) return false;
		const int32 I = FMath::Min(int32((Ms - S.T0) / S.Step), S.N - 2);
		const double Ta = S.T0 + I * S.Step, Tb = I == S.N - 2 ? End : Ta + S.Step;
		const double U = (Ms - Ta) / FMath::Max(Tb - Ta, 1.0);
		if (S.Cols < 6) { Out = FMath::Lerp(RowPos(S, I), RowPos(S, I + 1), U); return true; }
		const double Mu = GmOf(S.Centre);
		const FVector P = Kepler(RowPos(S, I), RowVel(S, I), (Ms - Ta) / 1000, Mu);
		const FVector Q = Kepler(RowPos(S, I + 1), RowVel(S, I + 1), (Ms - Tb) / 1000, Mu);
		Out = FMath::Lerp(P, Q, U * U * (3 - 2 * U));
		return true;
	}

	double UnixMs(double JD) { return (JD - 2440587.5) * 86400000.0; }

	/** An Earth-centred table (L2 telescope, satellite): position relative to Earth. A satellite past its table runs on
	 *  as a two-body orbit from the nearest row (bExtra). */
	bool EarthRel(const FCraftTrack& T, double Ms, FVector& Rel, bool& bExtra)
	{
		bExtra = false;
		const FTrackSeg& S = T.Segs[0];
		if (TableAt(S, Ms, Rel)) return true;
		if (T.Kind != 2) return false;
		const int32 Row = Ms < S.T0 ? 0 : S.N - 1;
		const double Tr = Row == 0 ? S.T0 : S.End();
		Rel = Kepler(RowPos(S, Row), RowVel(S, Row), (Ms - Tr) / 1000, GmOf(S.Centre));
		bExtra = true;
		return true;
	}

	/** three.js XYZ Euler (Rx·Ry·Rz), right-handed, on a glTF-space vector. */
	FVector EulerXYZ(const FVector& R, FVector V)
	{
		auto Turn = [](double& A, double& B, double T) { const double C = FMath::Cos(T), S = FMath::Sin(T), A0 = A; A = A0 * C - B * S; B = A0 * S + B * C; };
		Turn(V.X, V.Y, R.Z);
		Turn(V.Z, V.X, R.Y);
		Turn(V.Y, V.Z, R.X);
		return V;
	}
}

bool AUniverse::CraftTrackKm(int32 I, FVector& OutKm, bool* OutExtrapolated) const
{
	if (OutExtrapolated) *OutExtrapolated = false;
	if (!Crafts.IsValidIndex(I) || !CraftTracks.IsValidIndex(Crafts[I].Track)) return false;
	const FCraftTrack& T = CraftTracks[Crafts[I].Track];
	const double Ms = UnixMs(JD);
	FVector Rel;
	if (T.Kind != 0)
	{
		// one table round Earth: a satellite past it runs on as a two-body orbit from its nearest row (labelled)
		bool bExtra = false;
		if (!PosKm.IsValidIndex(T.Segs[0].Body) || !EarthRel(T, Ms, Rel, bExtra)) return false;
		OutKm = PosKm[T.Segs[0].Body] + Rel;
		if (OutExtrapolated) *OutExtrapolated = bExtra;
		return true;
	}
	// a probe (the web's probeHelio + probeFly): the finest Sun-centred segment covering the time, eased into a
	// planet-centred one near a flyby or in orbit (over two days at most, faster for short windows)
	const int32 Sun = Bodies.Find("sun");
	bool bHelio = false;
	FVector Helio;
	for (const FTrackSeg& S : T.Segs)
		if (S.Body == Sun && TableAt(S, Ms, Rel)) { Helio = PosKm[Sun] + Rel; bHelio = true; break; }
	const double FlightEnd = T.Segs.Last().End();
	const double LastStep = T.Segs.Last().Step;
	int32 Centre = INDEX_NONE;
	FVector Near;
	double W = 0;
	for (const FTrackSeg& S : T.Segs)
	{
		if (S.Body == Sun || (Centre != INDEX_NONE && S.Body != Centre) || !PosKm.IsValidIndex(S.Body)) continue;
		if (!TableAt(S, Ms, Rel)) continue;
		const double Bl = FMath::Min(2.0 * 86400000.0, (S.End() - S.T0) / 4);
		const double Wi = FMath::Min3(1.0, (Ms - S.T0) / Bl, S.End() >= FlightEnd - LastStep ? 1.0 : (S.End() - Ms) / Bl);
		if (Centre == INDEX_NONE) { Centre = S.Body; Near = PosKm[S.Body] + Rel; W = Wi; }
		else W = FMath::Max(W, Wi);
	}
	if (Centre != INDEX_NONE) { OutKm = bHelio ? FMath::Lerp(Helio, Near, FMath::Clamp(W, 0.0, 1.0)) : Near; return true; }
	if (bHelio) { OutKm = Helio; return true; }
	return false;
}

bool AUniverse::CraftHelioKm(int32 I, double AtJD, FVector& OutRelSunKm) const
{
	if (!Crafts.IsValidIndex(I) || !CraftTracks.IsValidIndex(Crafts[I].Track)) return false;
	const FCraftTrack& T = CraftTracks[Crafts[I].Track];
	if (T.Kind != 0) return false;
	const int32 Sun = Bodies.Find("sun");
	const double Ms = UnixMs(AtJD);
	for (const FTrackSeg& S : T.Segs)
		if (S.Body == Sun && TableAt(S, Ms, OutRelSunKm)) return true;
	return false;
}

FString AUniverse::CraftPlaceText(int32 I) const
{
	if (!Crafts.IsValidIndex(I)) return FString();
	const FCraft& C = Crafts[I];
	FVector Km;
	bool bExtra = false;
	if (!CraftTrackKm(I, Km, &bExtra))
		return CraftTracks.IsValidIndex(C.Track) ? C.PlaceNote + TEXT(" · ngoài thời gian có dữ liệu quỹ đạo thật") : C.PlaceNote;
	const FCraftTrack& T = CraftTracks[C.Track];
	FString Src;
	if (T.Kind == 2)
	{
		const FDateTime E = FDateTime::FromUnixTimestamp(int64(T.Epoch / 1000));
		const double Days = FMath::Abs(UnixMs(JD) - T.Epoch) / 86400000.0;
		Src = FString::Printf(TEXT("vị trí thật theo TLE ngày %02d/%02d/%d"), E.GetDay(), E.GetMonth(), E.GetYear());
		if (bExtra || Days > 14) Src += TEXT(" (đã xa ngày đo: lệch dọc quỹ đạo có thể hàng nghìn km)");
	}
	else Src = T.Kind == 1 ? TEXT("vị trí thật quanh L2 (JPL Horizons)") : TEXT("vị trí thật (JPL Horizons)");
	// how far up, from the world it is closest to in its own radii (within 1000 radii: Juno from Jupiter, JWST from
	// Earth); else from the Sun
	const TArray<FBody>& L = Bodies.Bodies();
	int32 Best = INDEX_NONE;
	double BestRatio = 1000.0;
	for (int32 K = 0; K < L.Num() && K < PosKm.Num(); ++K)
	{
		if (L[K].Kind == EBodyKind::Star || L[K].RadiusKm <= 0) continue;
		const double Ratio = ((Km - PosKm[K]).Size() - L[K].RadiusKm) / L[K].RadiusKm;
		if (Ratio < BestRatio) { BestRatio = Ratio; Best = K; }
	}
	auto Num = [](double X) { return FText::AsNumber(FMath::RoundToInt64(X)).ToString().Replace(TEXT(","), TEXT(".")); };
	if (Best != INDEX_NONE)
	{
		const double H = (Km - PosKm[Best]).Size() - L[Best].RadiusKm;
		return BestRatio < 20.0 ? FString::Printf(TEXT("%s: cao %s km trên %s"), *Src, *Num(H), *L[Best].NameVi)
			: FString::Printf(TEXT("%s: cách %s %s km"), *Src, *L[Best].NameVi, *Num(H + L[Best].RadiusKm));
	}
	const double Au = (Km - PosKm[Bodies.Find("sun")]).Size() / Astro::AU;
	return FString::Printf(TEXT("%s: cách Mặt Trời %s AU"), *Src, *FString::Printf(TEXT("%.2f"), Au).Replace(TEXT("."), TEXT(",")));
}

FVector AUniverse::CraftKmOf(int32 I) const
{
	if (!Crafts.IsValidIndex(I) || !PosKm.IsValidIndex(Crafts[I].Body)) return FVector::ZeroVector;
	// the real position where its track covers the time; else the representative place below
	FVector Tracked;
	if (CraftTrackKm(I, Tracked)) return Tracked;
	const FCraft& C = Crafts[I];
	const TArray<FBody>& L = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun"), Earth = Bodies.Find("earth");
	const FVector P = PosKm[C.Body];
	const double R = L[C.Body].RadiusKm;
	FVector ToSun = (PosKm[Sun] - P).GetSafeNormal();
	if (ToSun.IsNearlyZero()) ToSun = (PosKm[Earth] - P).GetSafeNormal();
	const FVector Side = FVector::CrossProduct(ToSun, FVector::ZAxisVector).GetSafeNormal();
	switch (C.Place)
	{
	case ECraftPlace::Surface:
	{
		const double La = C.LatDeg * Astro::Deg, Lo = C.LonDeg * Astro::Deg;
		const FVector G(FMath::Cos(La) * FMath::Cos(Lo), FMath::Cos(La) * FMath::Sin(Lo), FMath::Sin(La));
		// on a real shape (67P), where the ray towards the site leaves the surface; else on the sphere
		return P + Bodies.Orientation(C.Body, JD, PosKm).TransformVector(G).GetSafeNormal() * (C.SurfaceRadiusKm > 0 ? C.SurfaceRadiusKm : R);
	}
	// Sun–Earth L1 / L2, 1.5 million km sunward / anti-sunward, on a halo orbit a few 10⁵ km off the line
	case ECraftPlace::L1: return PosKm[Earth] + (PosKm[Sun] - PosKm[Earth]).GetSafeNormal() * 1.5e6 + Side * 2.0e5;
	case ECraftPlace::L2: return PosKm[Earth] - (PosKm[Sun] - PosKm[Earth]).GetSafeNormal() * 1.5e6 + Side * 4.0e5;
	// an Earth-trailing heliocentric orbit (Spitzer, Kepler): Earth's place 15° behind it
	case ECraftPlace::Trailing: return PosKm[Sun] + (PosKm[Earth] - PosKm[Sun]).RotateAngleAxis(-15.0, FVector::ZAxisVector);
	case ECraftPlace::Helio:
	{
		const double A = C.RaDeg * Astro::Deg, De = C.DecDeg * Astro::Deg, Ob = 23.4392911 * Astro::Deg;
		const FVector Eq(FMath::Cos(De) * FMath::Cos(A), FMath::Cos(De) * FMath::Sin(A), FMath::Sin(De));
		const FVector Ecl(Eq.X, Eq.Y * FMath::Cos(Ob) + Eq.Z * FMath::Sin(Ob), -Eq.Y * FMath::Sin(Ob) + Eq.Z * FMath::Cos(Ob));
		return PosKm[Sun] + Ecl * C.DistAu * Astro::AU;
	}
	default:
	{
		// an orbit or flyby height, on the day side 60° round from the subsolar point and 15° above the ecliptic
		const FVector Dir = ToSun.RotateAngleAxis(60.0, FVector::ZAxisVector).RotateAngleAxis(-15.0, Side.IsNearlyZero() ? FVector::YAxisVector : Side);
		return P + Dir.GetSafeNormal() * (R + FMath::Max(C.AltKm, 0.0));
	}
	}
}

FQuat AUniverse::CraftRotationOf(int32 I) const
{
	// landers and rovers stand on the local vertical, facing north; tracked craft in space fly the web atlas's attitudes;
	// the rest keep the model's axes on the ecliptic's
	if (!Crafts.IsValidIndex(I) || !PosKm.IsValidIndex(Crafts[I].Body)) return FQuat::Identity;
	const FCraft& C = Crafts[I];
	if (C.Place != ECraftPlace::Surface)
	{
		if (!CraftTracks.IsValidIndex(C.Track)) return FQuat::Identity;
		const FCraftTrack& T = CraftTracks[C.Track];
		// where the model's glTF axes (after the web's turn) point, in the ecliptic frame
		FVector Xe, Ye, Ze;
		if (T.Attitude == 1)
		{
			// LVLH: +Y along the velocity (relative to Earth), +Z to nadir, X across the orbit
			const double Ms = UnixMs(JD);
			FVector R0, R1;
			bool bE = false;
			if (!EarthRel(T, Ms - 1000, R0, bE) || !EarthRel(T, Ms + 1000, R1, bE)) return FQuat::Identity;
			const FVector Up = (R0 + R1).GetSafeNormal(), V = R1 - R0;
			Ye = (V - FVector::DotProduct(V, Up) * Up).GetSafeNormal();
			Ze = -Up;
			Xe = FVector::CrossProduct(Ye, Ze);
		}
		else if (T.Attitude == 2 || T.Attitude == 3)
		{
			// +Z to the Sun or Earth, +Y toward ecliptic north (three.js lookAt)
			const FVector Target = PosKm[Bodies.Find(T.Attitude == 2 ? FName("sun") : FName("earth"))];
			Ze = (Target - CraftKmOf(I)).GetSafeNormal();
			Xe = FVector::CrossProduct(FVector::ZAxisVector, Ze).GetSafeNormal(UE_SMALL_NUMBER, FVector::XAxisVector);
			Ye = FVector::CrossProduct(Ze, Xe);
		}
		else return FQuat::Identity;
		// the mesh's local axes are glTF's (x, z, y) (Interchange's ConvertVec3); the scene is the ecliptic's (x, -y, z)
		FVector W[3];
		for (int32 A = 0; A < 3; ++A)
		{
			const FVector U(A == 0, A == 1, A == 2);
			const FVector G = EulerXYZ(T.Rot, FVector(U.X, U.Z, U.Y));
			W[A] = Astro::ToUnreal(Xe * G.X + Ye * G.Y + Ze * G.Z);
		}
		return FQuat(FMatrix(W[0], W[1], W[2], FVector::ZeroVector)).GetNormalized();
	}
	const FMatrix M = Bodies.Orientation(C.Body, JD, PosKm);
	// upright on the local vertical; on a real shape, square to the facet it stands on (Philae on Abydos's slope)
	const FVector Up = C.SurfaceNormal.IsNearlyZero() ? (CraftKmOf(I) - PosKm[C.Body]).GetSafeNormal()
		: FVector(M.TransformVector(C.SurfaceNormal)).GetSafeNormal();
	FVector North = M.TransformVector(FVector::ZAxisVector);
	North = (North - FVector::DotProduct(North, Up) * Up).GetSafeNormal(UE_SMALL_NUMBER, FVector::XAxisVector);
	// the model's own up axis (Z, unless the catalog says otherwise: Huygens's model lies on its side) to the local vertical
	return FRotationMatrix::MakeFromXZ(Astro::ToUnreal(North), Astro::ToUnreal(Up)).ToQuat() * FQuat::FindBetweenNormals(C.ModelUp, FVector::ZAxisVector);
}

void AUniverse::PlaceCraft()
{
	if (!CraftMesh) return;
	HiddenGlobe = INDEX_NONE;
	if (!Crafts.IsValidIndex(ActiveCraft))
	{
		CraftMesh->SetVisibility(false);
		GroundPatch->SetVisibility(false);
		PlaceEarthTiles();
		return;
	}
	const FCraft& C = Crafts[ActiveCraft];
	if (C.Model.IsEmpty() && C.Phases.Num() == 0)
	{
		// a site: no model, only its ground
		CraftMesh->SetVisibility(false);
		PlaceGround();
		PlaceEarthTiles();
		return;
	}
	const FString& Model = C.ModelAt(JD);   // the configuration flying on the shown date
	if (CraftMeshModel != Model)
	{
		CraftMeshModel = Model;
		UStaticMesh* M = LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Game/Spacecraft/%s/%s.%s"), *Model, *Model, *Model));
		if (!M) UE_LOG(LogTemp, Warning, TEXT("Spacecraft %s: no mesh /Game/Spacecraft/%s (run ./run_py.sh py/build_spacecraft.py)"), *C.Id, *Model);
		CraftMesh->SetStaticMesh(M);
	}
	const UStaticMesh* M = CraftMesh->GetStaticMesh();
	if (!M) { CraftMesh->SetVisibility(false); PlaceEarthTiles(); return; }
	// the model's largest box side → the craft's true largest dimension, then the scene's distance compression
	const FBoxSphereBounds B = M->GetBounds();
	const double Extent = 2.0 * FMath::Max3(B.BoxExtent.X, B.BoxExtent.Y, B.BoxExtent.Z);
	const FVector Km = CraftKmOf(ActiveCraft);
	const double D = (Km - CameraKm).Size();
	const FVector Scene = ToScene(Km);
	const double Squash = D > 0 ? Scene.Size() / (D * 1e5) : 1.0;
	const double S = C.SpanAt(JD) * 100.0 / FMath::Max(Extent, 1e-3) * Squash;
	const FQuat Q = CraftRotationOf(ActiveCraft);
	// anchored at the box centre, or at the bottom centre for a craft on the ground
	const FVector Anchor = C.Place == ECraftPlace::Surface ? B.Origin - C.ModelUp * FMath::Abs(FVector::DotProduct(C.ModelUp, B.BoxExtent)) : B.Origin;
	CraftMesh->SetWorldScale3D(FVector(S));
	CraftMesh->SetWorldLocationAndRotation(Scene - Q.RotateVector(Anchor * S), Q);
	CraftMesh->SetVisibility(true);
	PlaceGround();
	PlaceEarthTiles();
}

namespace
{
	// The grounds drawn close up. The Moon and Mars take their colour and albedo from the body's own map; Venus and Titan's
	// maps are their cloud and haze tops, so their ground is a measured mean (Venera's dark basalt plates, Huygens's
	// pebbly plain), lit by the share of sunlight that gets through: ≈2–3 % under Venus's clouds, reddened, and ≈10 %
	// under Titan's haze (Huygens: ~1/1000 of Earth's daylight), orange. Both are diffuse there; drawn as the Sun's beam.
	struct FGroundKit
	{
		const TCHAR* Body;
		const TCHAR* Kit;
		bool bMap;
		FLinearColor Colour;
		double Transmit, Albedo;
		FLinearColor Light;
	};
	const FGroundKit Kits[] = {
		{TEXT("moon"), TEXT("Moon"), true, FLinearColor::Black, 1.0, 0.12, FLinearColor::White},
		{TEXT("mars"), TEXT("Sand"), true, FLinearColor::Black, 1.0, 0.17, FLinearColor::White},
		{TEXT("venus"), TEXT("Moon"), false, FLinearColor(0.11f, 0.10f, 0.09f), 0.025, 0.10, FLinearColor(1.0f, 0.62f, 0.32f)},
		{TEXT("titan"), TEXT("Sand"), false, FLinearColor(0.16f, 0.13f, 0.10f), 0.10, 0.15, FLinearColor(1.0f, 0.72f, 0.42f)},
		// Mercury: the polar map is smeared, so a flat colour: the Moon's regolith albedo 0.12 × the ratio of geometric albedos
		// (0.142 / 0.12), in Mercury's disc colour (true_colors.json: 1.18, 0.97, 0.78 at luminance 1)
		{TEXT("mercury"), TEXT("Moon"), false, FLinearColor(0.166f, 0.136f, 0.109f), 1.0, 0.14, FLinearColor::White},
	};

	const FGroundKit* KitOf(FName Body)
	{
		for (const FGroundKit& K : Kits) if (Body == FName(K.Body)) return &K;
		return nullptr;
	}

	// 100 km: past the horizon from 1.5 km up on Mars (1.2 km on the Moon). The disc stays on the true sphere: the globe's
	// facets dip under it (up to ~120 m between their corners), so beyond its rim the globe carries on a little lower, in
	// the same map colours; seen from above the step is edge-on. (Sinking the rim below the facets let their corners poke
	// through near the horizon as a jagged band.)
	constexpr double GroundRadiusKm = 100.0;
}

bool AUniverse::CraftGround(int32 I, double* OutAlbedo, double* OutTransmit) const
{
	if (!Crafts.IsValidIndex(I) || Crafts[I].Place != ECraftPlace::Surface || !Bodies.Bodies().IsValidIndex(Crafts[I].Body)) return false;
	const FGroundKit* K = KitOf(Bodies.Bodies()[Crafts[I].Body].Id);
	if (!K) return false;
	if (OutAlbedo) *OutAlbedo = K->bMap && Crafts[I].GroundAlbedo > 0 ? Crafts[I].GroundAlbedo : K->Albedo;
	if (OutTransmit) *OutTransmit = K->Transmit;
	return true;
}

double AUniverse::CraftGroundLux(int32 I) const
{
	if (!Crafts.IsValidIndex(I) || !PosKm.IsValidIndex(Crafts[I].Body)) return 0;
	const FCraft& C = Crafts[I];
	const TArray<FBody>& L = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	const FVector Km = CraftKmOf(I);
	const FVector FromSun = Km - PosKm[Sun];
	const double R = FMath::Max(FromSun.Size(), L[Sun].RadiusKm) / Astro::AU;
	// its own world hides the Sun below the horizon (the planet casts no shadow map), the disc setting over its diameter;
	// on a real shape the horizon is the facet's (its cliffs cast no shadow either)
	const FVector Up = C.SurfaceNormal.IsNearlyZero() ? (Km - PosKm[C.Body]).GetSafeNormal()
		: FVector(Bodies.Orientation(C.Body, JD, PosKm).TransformVector(C.SurfaceNormal)).GetSafeNormal();
	const double Elev = FMath::Asin(FMath::Clamp(FVector::DotProduct(Up, -FromSun.GetSafeNormal()), -1.0, 1.0));
	const double SunR = FMath::Atan(L[Sun].RadiusKm / FromSun.Size());
	double Transmit = 1.0;
	CraftGround(I, nullptr, &Transmit);
	// a site drawn with its real terrain: the terrain's own slopes and shadows decide (at 88°N the Sun skims the horizon and
	// the rims and hills around a point catch it while the point itself is below it)
	const double Disc = C.Terrain.IsEmpty() ? FMath::Clamp(0.5 + Elev / (2.0 * SunR), 0.0, 1.0) : 1.0;
	return SolarLux1AU / (R * R) * Disc * SunVisibleFrom(Km, C.Body) * Transmit;
}

FLinearColor AUniverse::CraftLightTint(int32 I) const
{
	const FGroundKit* K = Crafts.IsValidIndex(I) && Crafts[I].Place == ECraftPlace::Surface && Bodies.Bodies().IsValidIndex(Crafts[I].Body)
		? KitOf(Bodies.Bodies()[Crafts[I].Body].Id) : nullptr;
	return K ? K->Light : FLinearColor::White;
}

bool AUniverse::GroundShown() const
{
	return GroundPatch && GroundPatch->IsVisible();
}

void AUniverse::BuildGround(int32 I)
{
	// A disc of the true sphere around the site, GroundRadiusKm in radius, in rings growing 10 % at a time from 30 cm: fine
	// at the craft's feet, sparse at the edge, ~13k vertices. Built in the
	// body's mesh frame (geographic (x, −y, z), as the globe's sphere), relative to the site, in cm; placed each frame
	// with the globe's rotation. No UVs: the material works its coordinates out from the local position (the procedural
	// mesh's half-precision UVs step the map in ~8-texel staircases over 100 km); it gets the site's frame here.
	GroundCraft = I;
	GroundPatch->ClearAllMeshSections();
	GroundShade = nullptr;
	double Albedo;
	if (!CraftGround(I, &Albedo)) return;
	const FCraft& C = Crafts[I];
	const FBody& B = Bodies.Bodies()[C.Body];
	const FGroundKit* K = KitOf(B.Id);
	UMaterialInterface* Base = LoadObject<UMaterialInterface>(nullptr, *FString::Printf(TEXT("/Game/Ground/Materials/MI_Ground_%s.MI_Ground_%s"), K->Kit, K->Kit));
	if (!Base)
	{
		UE_LOG(LogTemp, Warning, TEXT("No ground material MI_Ground_%s: run ./run_py.sh py/build_ground.py"), K->Kit);
		return;
	}
	GroundShade = UMaterialInstanceDynamic::Create(Base, this);
	GroundShade->SetScalarParameterValue("UseMap", K->bMap ? 1.f : 0.f);
	GroundShade->SetVectorParameterValue("Colour", K->Colour);
	if (K->bMap && Drawn_.IsValidIndex(C.Body) && Drawn_[C.Body].Shade)
	{
		// the globe's own calibrated albedo: map, tint, saturation, scale to the body's albedo
		UMaterialInstanceDynamic* G = Drawn_[C.Body].Shade;
		UTexture* Map = nullptr;
		float S = 1, Sat = 1;
		FLinearColor Tint = FLinearColor::White;
		G->GetTextureParameterValue(FMaterialParameterInfo("Albedo"), Map);
		G->GetScalarParameterValue(FMaterialParameterInfo("AlbedoScale"), S);
		G->GetScalarParameterValue(FMaterialParameterInfo("Saturation"), Sat);
		G->GetVectorParameterValue(FMaterialParameterInfo("Tint"), Tint);
		if (Map)
		{
			GroundShade->SetTextureParameterValue("Map", Map);
			// the full size (the streamed surface can be a small mip when this runs)
			const UTexture2D* T2 = Cast<UTexture2D>(Map);
			const FIntPoint Size = T2 ? T2->GetImportedSize() : FIntPoint(16384, 8192);
			GroundShade->SetVectorParameterValue("MapSize", FLinearColor(Size.X, Size.Y, 0, 0));
		}
		GroundShade->SetScalarParameterValue("AlbedoScale", S);
		GroundShade->SetScalarParameterValue("Saturation", Sat);
		GroundShade->SetVectorParameterValue("Tint", Tint);
	}

	const double R = B.RadiusKm;
	const double La = C.LatDeg * Astro::Deg, Lo = C.LonDeg * Astro::Deg;
	const FVector N(FMath::Cos(La) * FMath::Cos(Lo), FMath::Cos(La) * FMath::Sin(Lo), FMath::Sin(La));
	const FVector E = FVector(-FMath::Sin(Lo), FMath::Cos(Lo), 0.0);
	const FVector No = FVector::CrossProduct(N, E);
	auto Mesh = [](const FVector& G) { return FVector(G.X, -G.Y, G.Z); };
	const double USite = (C.LonDeg + 180.0) / 360.0;
	GroundShade->SetVectorParameterValue("SiteN", FLinearColor(N.X, N.Y, N.Z, 0));
	GroundShade->SetVectorParameterValue("SiteE", FLinearColor(E.X, E.Y, E.Z, 0));
	GroundShade->SetVectorParameterValue("SiteNo", FLinearColor(No.X, No.Y, No.Z, 0));
	GroundShade->SetScalarParameterValue("RadiusCm", float(R * 1e5));
	GroundShade->SetScalarParameterValue("SiteU", float(USite));
	GroundPatch->SetCastShadow(!C.Terrain.IsEmpty());
	if (!C.Terrain.IsEmpty())
	{
		const double Rs = C.SurfaceRadiusKm > 0 ? C.SurfaceRadiusKm : R;
		GroundShade->SetScalarParameterValue("RadiusCm", float(Rs * 1e5));
		BuildTerrain(C.Terrain, N * Rs, E, C.Body);
		return;
	}
	TArray<double> Rings = {0.0};
	for (double Rk = 3e-4; Rk < GroundRadiusKm; Rk *= 1.1) Rings.Add(Rk);
	Rings.Add(GroundRadiusKm);
	constexpr int32 Seg = 96;
	TArray<FVector> V, Nrm;
	TArray<FVector2D> Empty;
	TArray<FColor> Col;
	TArray<FProcMeshTangent> Tan;
	TArray<int32> Tri;
	for (int32 Ri = 0; Ri < Rings.Num(); ++Ri)
	{
		const double A = Rings[Ri] / R;
		for (int32 J = 0; J < (Ri == 0 ? 1 : Seg); ++J)
		{
			const double Th = 2.0 * UE_DOUBLE_PI * J / Seg;
			const FVector Dir = (N * FMath::Cos(A) + (E * FMath::Cos(Th) + No * FMath::Sin(Th)) * FMath::Sin(A)).GetSafeNormal();
			// lifted by its own triangles' sag (chords ~12 % of the radius across: 0.0018 r²/R) and as much again, so the
			// globe's facet corners (on the true sphere) never poke through it near the horizon: 0 at the craft, ~10 m at the rim
			const double Lift = 0.0036 * Rings[Ri] * Rings[Ri] / R;
			V.Add(Mesh((Dir * (R + Lift) - N * R) * 1e5));
			Nrm.Add(Mesh(Dir));
			const FVector T = (E - FVector::DotProduct(E, Dir) * Dir).GetSafeNormal();
			Tan.Add(FProcMeshTangent(Mesh(T), false));
		}
	}
	// triangles facing up (checked in renders): the centre fan, then quads between rings
	auto Idx = [&](int32 Ri, int32 J) { return Ri == 0 ? 0 : 1 + (Ri - 1) * Seg + (J % Seg); };
	for (int32 J = 0; J < Seg; ++J) Tri.Append({0, Idx(1, J), Idx(1, J + 1)});
	for (int32 Ri = 1; Ri + 1 < Rings.Num(); ++Ri)
		for (int32 J = 0; J < Seg; ++J)
			Tri.Append({Idx(Ri, J), Idx(Ri + 1, J + 1), Idx(Ri, J + 1), Idx(Ri, J), Idx(Ri + 1, J), Idx(Ri + 1, J + 1)});
	GroundPatch->CreateMeshSection(0, V, Tri, Nrm, Empty, Empty, Empty, Empty, Col, Tan, false);
	GroundPatch->SetMaterial(0, GroundShade);
}

void AUniverse::BuildTerrain(const FString& Name, const FVector& SiteKm, const FVector& East, int32 Body)
{
	// Data/terrain/<Name>.bin (py/prep_terrain.py): polar-stereographic height grids, the fine one around the site and a
	// coarse one out to the map's edge with a hole under the fine one. Each vertex: the stereographic point back to
	// latitude and longitude, out to datum + height, relative to the site, in the body's mesh frame (x, −y, z), cm.
	TArray<uint8> Bytes;
	const FString Path = FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/terrain"), Name + TEXT(".bin"));
	const bool bLoaded = FFileHelper::LoadFileToArray(Bytes, *Path) && Bytes.Num() >= 32;
	const bool bTrn2 = bLoaded && FMemory::Memcmp(Bytes.GetData(), "TRN2", 4) == 0;
	if (!bLoaded || (!bTrn2 && FMemory::Memcmp(Bytes.GetData(), "TRN1", 4) != 0))
	{
		UE_LOG(LogTemp, Warning, TEXT("No terrain %s: run python py/prep_terrain.py"), *Path);
		return;
	}
	int64 At = 4;
	auto Read = [&](void* Dst, int64 N) { if (At + N > Bytes.Num()) return false; FMemory::Memcpy(Dst, Bytes.GetData() + At, N); At += N; return true; };
	double Head[3];
	int32 Grids = 0;
	int32 Proj = 0;   // 0: north polar stereographic (TRN1), 1: gnomonic about the site (TRN2, py/prep_sites.py)
	if (!Read(Head, 24) || (bTrn2 && !Read(&Proj, 4)) || !Read(&Grids, 4)) return;
	const double Datum = Head[0] / 1000.0;   // km
	const double SLa = Head[1] * Astro::Deg, SLo = Head[2] * Astro::Deg;
	const FVector SN(FMath::Cos(SLa) * FMath::Cos(SLo), FMath::Cos(SLa) * FMath::Sin(SLo), FMath::Sin(SLa));
	const FVector SE(-FMath::Sin(SLo), FMath::Cos(SLo), 0.0);
	const FVector SNo = FVector::CrossProduct(SN, SE);
	TerrainHoleCos = 2.0;
	BuiltCraters = TerrainCraters;
	double DrapeHalfKm = 0, OuterHalfKm = 0;
	auto Mesh = [](const FVector& G) { return FVector(G.X, -G.Y, G.Z); };
	int32 Verts = 0, Tris = 0;
	// one height grid → one mesh section: vertices from heights (m) on the grid's plane, normals, triangles (a hole of cells left out)
	auto Emit = [&](int32 Section, int32 NX, int32 NY, const double* Geo, const TArray<double>& Hm, const int32* Hole)
	{
		TArray<FVector> P, V, Nrm;
		TArray<FProcMeshTangent> Tan;
		TArray<int32> Tri;
		P.SetNumUninitialized(NX * NY);
		for (int32 J = 0; J < NY; ++J)
			for (int32 I = 0; I < NX; ++I)
			{
				const double X = (Geo[0] + I * Geo[2]) / 1000.0, Y = (Geo[1] + J * Geo[3]) / 1000.0;   // km
				FVector G;
				if (Proj == 1) G = (SN + SE * (X / Datum) + SNo * (Y / Datum)).GetSafeNormal();
				else
				{
					const double Co = 2.0 * FMath::Atan(FMath::Sqrt(X * X + Y * Y) / (2.0 * Datum));    // colatitude
					const double Lo = FMath::Atan2(X, -Y);
					G = FVector(FMath::Sin(Co) * FMath::Cos(Lo), FMath::Sin(Co) * FMath::Sin(Lo), FMath::Cos(Co));
				}
				P[J * NX + I] = G * (Datum + Hm[J * NX + I] * 0.001);
			}
		V.SetNumUninitialized(NX * NY);
		Nrm.SetNumUninitialized(NX * NY);
		Tan.SetNumUninitialized(NX * NY);
		for (int32 J = 0; J < NY; ++J)
			for (int32 I = 0; I < NX; ++I)
			{
				const int32 K = J * NX + I;
				// grid steps go +x (i) and −y (j): (P[i+1] − P[i−1]) × (P[j−1] − P[j+1]) points out
				const FVector Di = P[J * NX + FMath::Min(I + 1, NX - 1)] - P[J * NX + FMath::Max(I - 1, 0)];
				const FVector Dj = P[FMath::Max(J - 1, 0) * NX + I] - P[FMath::Min(J + 1, NY - 1) * NX + I];
				FVector Nn = FVector::CrossProduct(Di, Dj).GetSafeNormal();
				if (FVector::DotProduct(Nn, P[K]) < 0) Nn = -Nn;
				V[K] = Mesh((P[K] - SiteKm) * 1e5);
				Nrm[K] = Mesh(Nn);
				const FVector Up = P[K].GetSafeNormal();
				const FVector T = FVector::CrossProduct(FVector::ZAxisVector, Up).GetSafeNormal(UE_SMALL_NUMBER, East);   // local east
				Tan[K] = FProcMeshTangent(Mesh((T - FVector::DotProduct(T, Nn) * Nn).GetSafeNormal()), false);
			}
		Tri.Reserve((NX - 1) * (NY - 1) * 6);
		for (int32 J = 0; J + 1 < NY; ++J)
			for (int32 I = 0; I + 1 < NX; ++I)
			{
				if (Hole[0] >= 0 && I >= Hole[0] && I < Hole[2] && J >= Hole[1] && J < Hole[3]) continue;
				const int32 A = J * NX + I, B = A + 1, C2 = A + NX, D = C2 + 1;
				// facing out: the mesh frame mirrors y, so wound as the ground disc (checked in renders)
				Tri.Append({A, D, B, A, C2, D});
			}
		TArray<FVector2D> Empty;
		TArray<FColor> Col;
		GroundPatch->CreateMeshSection(Section, V, Tri, Nrm, Empty, Empty, Empty, Empty, Col, Tan, false);
		GroundPatch->SetMaterial(Section, GroundShade);
		Verts += V.Num();
		Tris += Tri.Num() / 3;
	};
	for (int32 Gi = 0; Gi < Grids; ++Gi)
	{
		int32 Dim[2], Hole[4];
		double Geo[4];
		if (!Read(Dim, 8) || !Read(Geo, 32) || !Read(Hole, 16)) return;
		const int32 NX = Dim[0], NY = Dim[1];
		TArray<int16> H;
		H.SetNumUninitialized(NX * NY);
		if (!Read(H.GetData(), int64(NX) * NY * 2)) return;
		TArray<double> Hm;
		Hm.SetNumUninitialized(NX * NY);
		for (int32 K = 0; K < NX * NY; ++K) Hm[K] = H[K] * 0.5;
		if (Gi == 0 && TerrainCraters > 0)
		{
			// Illustrative relief below the DEM's resolution, in two nested windows around the site, each a block of its parent's
			// cells refined (bilinear between the parent's posts, so a window's edge is the parent's own cell edges: no seam):
			//   window 1: ~100 m posts over <= 1201^2 (Caloris 120 km); window 2: 10 m posts over 12 km in the middle of it.
			// Each adds what its parent cannot carry: fractal relief (gradient noise, ridged at wavelengths > 0.8 km, amplitude
			// 25 m x wavelength(km)^0.9, a Hurst exponent like the Moon's and Mercury's roughness) and small simple craters,
			// cumulative density N(>D) = 0.04 D^-2 per km^2 (~20 % of the empirical saturation of heavily cratered ground),
			// depth/D 0.2 fresh, rim 0.036 D, both x a degradation 0.12..1 (most old and shallow), ejecta ~ r^-3 to 3 radii. All of it fades out
			// radially over the outer half of a window's inscribed circle (a square edge showed).
			auto Grad = [](int32 X, int32 Y, int32 Seed)
			{
				uint32 H = uint32(X) * 374761393u + uint32(Y) * 668265263u + uint32(Seed) * 2246822519u;
				H = (H ^ (H >> 13)) * 1274126177u;
				const double A = (H ^ (H >> 16)) * (2.0 * UE_DOUBLE_PI / 4294967296.0);
				return FVector2D(FMath::Cos(A), FMath::Sin(A));
			};
			auto Noise = [&](double X, double Y, int32 Seed)
			{
				const int32 X0 = FMath::FloorToInt(X), Y0 = FMath::FloorToInt(Y);
				const double Fx = X - X0, Fy = Y - Y0;
				auto Q = [](double T) { return T * T * T * (T * (T * 6 - 15) + 10); };
				auto Dt = [&](int32 I, int32 J) { const FVector2D G = Grad(X0 + I, Y0 + J, Seed); return G.X * (Fx - I) + G.Y * (Fy - J); };
				return FMath::Lerp(FMath::Lerp(Dt(0, 0), Dt(1, 0), Q(Fx)), FMath::Lerp(Dt(0, 1), Dt(1, 1), Q(Fx)), Q(Fy));
			};
			const int32 Seed0 = int32(GetTypeHash(Name) & 0x7fffffff);
			// relief + craters on a window's heights (posts Step km apart, PX^2, origin Ox, Oy km)
			auto Detail = [&](TArray<double>& Hp, int32 PX, double Step, double Ox, double Oy, double Lmin, double Lmax,
				double Dmin, double Dmax, int32 Seed)
			{
				const double Lx = (PX - 1) * Step;
				for (int32 J = 0; J < PX; ++J)
					for (int32 I = 0; I < PX; ++I)
					{
						const double X = I * Step, Y = J * Step;
						const double Edge = 1.0 - FMath::SmoothStep(0.5, 0.95, FMath::Sqrt(FMath::Square(X / Lx - 0.5) + FMath::Square(Y / Lx - 0.5)) * 2.0);
						double Z = 0;
						int32 O = 0;
						for (double Lam = Lmax; Lam >= Lmin * 0.999; Lam *= 0.5, ++O)
						{
							const double N = Noise((Ox + X) / Lam, (Oy + Y) / Lam, Seed + O * 31);
							// long wavelengths as ridges (hill and wrinkle-ridge crests), short ones as rolling bumps
							const double V = Lam > 0.8 ? (0.5 - FMath::Abs(N)) * 2.0 - 0.3 : N * 1.6;
							Z += V * 25.0 * FMath::Pow(Lam, 0.9);   // m
						}
						Hp[J * PX + I] += Z * Edge;
					}
				FRandomStream Rng(Seed);
				const int32 Count = FMath::Min(int32(0.04 * Lx * Lx / (Dmin * Dmin) * (1.0 - FMath::Square(Dmin / Dmax))), 120000);
				for (int32 Ci = 0; Ci < Count; ++Ci)
				{
					const double U = Rng.FRand();
					const double D = Dmin / FMath::Sqrt(1.0 - U * (1.0 - FMath::Square(Dmin / Dmax)));
					const double Cx = Rng.FRand() * Lx, Cy = Rng.FRand() * Lx;
					const double F = 0.12 + 0.88 * FMath::Pow(Rng.FRand(), 2.5);   // most craters old and shallow
					const double Rc = 0.5 * D, Depth = 200.0 * D * F, Rim = 36.0 * D * F;   // m
					const int32 Ia = FMath::Max(0, int32((Cx - 3 * Rc) / Step)), Ib = FMath::Min(PX - 1, int32((Cx + 3 * Rc) / Step) + 1);
					const int32 Ja = FMath::Max(0, int32((Cy - 3 * Rc) / Step)), Jb = FMath::Min(PX - 1, int32((Cy + 3 * Rc) / Step) + 1);
					for (int32 J = Ja; J <= Jb; ++J)
						for (int32 I = Ia; I <= Ib; ++I)
						{
							const double X = I * Step, Y = J * Step;
							const double R = FMath::Sqrt(FMath::Square(X - Cx) + FMath::Square(Y - Cy)) / Rc;
							if (R >= 3.0) continue;
							const double Z = R < 1.0 ? FMath::Max(Rim + Depth * (R * R - 1.0), Rim - 0.85 * Depth)
								: Rim / (R * R * R) * (1.0 - FMath::SmoothStep(2.0, 3.0, R));
							const double Rr = FMath::Sqrt(FMath::Square(X / Lx - 0.5) + FMath::Square(Y / Lx - 0.5)) * 2.0;
							Hp[J * PX + I] += Z * (1.0 - FMath::SmoothStep(0.5, 0.95, Rr));
						}
				}
				return Count;
			};
			// a block of a parent grid's cells (centre Ic, Jc, half-width Wc cells) refined Uf times
			auto Refine = [](const TArray<double>& Hs, int32 SX, int32 SY, int32 Ic, int32 Jc, int32 Wc, int32 Uf, TArray<double>& Hp)
			{
				const int32 PX = 2 * Wc * Uf + 1;
				Hp.SetNumUninitialized(PX * PX);
				for (int32 J = 0; J < PX; ++J)
					for (int32 I = 0; I < PX; ++I)
					{
						const int32 I0 = FMath::Min(Ic - Wc + I / Uf, SX - 2), J0 = FMath::Min(Jc - Wc + J / Uf, SY - 2);
						const double Fx = double(I % Uf) / Uf + (I / Uf + Ic - Wc - I0), Fy = double(J % Uf) / Uf + (J / Uf + Jc - Wc - J0);
						Hp[J * PX + I] = FMath::Lerp(FMath::Lerp(Hs[J0 * SX + I0], Hs[J0 * SX + I0 + 1], Fx),
							FMath::Lerp(Hs[(J0 + 1) * SX + I0], Hs[(J0 + 1) * SX + I0 + 1], Fx), Fy);
					}
				return PX;
			};
			// window 1
			const double Cell = FMath::Abs(Geo[2]);   // m
			const int32 Uf = FMath::Clamp(FMath::RoundToInt(Cell / 100.0), 1, 24);
			const int32 Wc = FMath::Clamp(600 / Uf, 2, FMath::Min(NX, NY) / 2 - 1);
			const int32 Ic = FMath::Clamp(FMath::RoundToInt(-Geo[0] / Geo[2]), Wc, NX - 1 - Wc);
			const int32 Jc = FMath::Clamp(FMath::RoundToInt(-Geo[1] / Geo[3]), Wc, NY - 1 - Wc);
			TArray<double> Hp;
			const int32 PX = Refine(Hm, NX, NY, Ic, Jc, Wc, Uf, Hp);
			const double Step = Cell / Uf / 1000.0;   // km
			const double Ox = (Ic - Wc) * Cell / 1000.0, Oy = (Jc - Wc) * Cell / 1000.0;
			const double Dmin1 = FMath::Max(5.0 * Step, 0.3);
			const int32 N1 = Detail(Hp, PX, Step, Ox, Oy, 4.0 * Step, FMath::Min(8.0, 4.0 * Cell / 1000.0), Dmin1,
				FMath::Max(4.8 * Cell / 1000.0, 2.0 * Dmin1), Seed0);
			const double PGeo[4] = {Geo[0] + (Ic - Wc) * Geo[2], Geo[1] + (Jc - Wc) * Geo[3], Geo[2] / Uf, Geo[3] / Uf};
			// window 2 (TerrainCraters >= 3, for shots within a few km of the ground; seen from tens of km its
			// rougher shading reads as a darker patch): ~10 m posts over 12 km at the middle of window 1 (the site)
			const bool bFine = TerrainCraters >= 3;
			const int32 U2 = FMath::Max(1, FMath::RoundToInt(Step * 1000.0 / 10.0));
			const int32 W2 = FMath::Clamp(FMath::RoundToInt(6.0 / Step), 2, PX / 2 - 2);
			const int32 C2 = PX / 2;
			TArray<double> Hf;
			const int32 FX = bFine ? Refine(Hp, PX, PX, C2, C2, W2, U2, Hf) : 0;
			const double Step2 = Step / U2;
			const int32 N2 = !bFine ? 0 : Detail(Hf, FX, Step2, Ox + (C2 - W2) * Step, Oy + (C2 - W2) * Step, 2.0 * Step2, 2.0 * Step,
				5.0 * Step2, 5.0 * Step, Seed0 + 7);
			const double FGeo[4] = {PGeo[0] + (C2 - W2) * PGeo[2], PGeo[1] + (C2 - W2) * PGeo[3], PGeo[2] / U2, PGeo[3] / U2};
			const int32 NoHole[4] = {-1, -1, -1, -1};
			const int32 Hole1[4] = {C2 - W2, C2 - W2, C2 + W2, C2 + W2};
			Emit(Grids + 1, PX, PX, PGeo, Hp, bFine ? Hole1 : NoHole);
			if (bFine) Emit(Grids + 2, FX, FX, FGeo, Hf, NoHole);
			Hole[0] = Ic - Wc; Hole[1] = Jc - Wc; Hole[2] = Ic + Wc; Hole[3] = Jc + Wc;
			UE_LOG(LogTemp, Display, TEXT("Terrain %s: illustrative relief: %.0f km at %.0f m (%d craters), %.1f km at %.1f m (%d craters)"),
				*Name, (PX - 1) * Step, Step * 1000, N1, (FX - 1) * Step2, Step2 * 1000, N2);
		}
		Emit(Gi, NX, NY, Geo, Hm, Hole);
		if (Gi == 0) DrapeHalfKm = -Geo[0] / 1000.0;
		OuterHalfKm = -Geo[0] / 1000.0;
	}
	// the virtual shadow map's directional clipmaps reach 2^LastLevel cm from the camera (22: 42 km); a rim 30 km off
	// shadows a floor seen from 100+ km up: out to 2^25 cm (335 km), ~40 m shadow texels at that range
	if (IConsoleVariable* Cv = IConsoleManager::Get().FindConsoleVariable(TEXT("r.Shadow.Virtual.Clipmap.LastLevel")))
		Cv->Set(25, ECVF_SetByCode);
	SunLight->SetDynamicShadowDistanceMovableLight(3.0e7);   // 300 km (default 200 m)
	if (Proj == 1 && GroundShade)
	{
		// the drape (Ground/Textures/T_Site_<id>, _md3) over the inner grid, the globe's map beyond it; the globe leaves out the
		// cap the outer grid covers, out to where its heights have faded to the datum (97 % of its half-width)
		UTexture* Grey = LoadObject<UTexture>(nullptr, *FString::Printf(TEXT("/Game/Ground/Textures/T_Site_%s.T_Site_%s"), *Name, *Name));
		UTexture* Colour = LoadObject<UTexture>(nullptr, *FString::Printf(TEXT("/Game/Ground/Textures/T_Site_%s_md3.T_Site_%s_md3"), *Name, *Name));
		if (Grey && Colour)
		{
			GroundShade->SetTextureParameterValue("SiteMap", Grey);
			GroundShade->SetTextureParameterValue("SiteCol", Colour);
			if (UTexture* Nrm = LoadObject<UTexture>(nullptr, *FString::Printf(TEXT("/Game/Ground/Textures/T_SiteN_%s.T_SiteN_%s"), *Name, *Name)))
				GroundShade->SetTextureParameterValue("SiteNrm", Nrm);
			GroundShade->SetScalarParameterValue("UseSite", 1.f);
			GroundShade->SetScalarParameterValue("DatumCm", float(Datum * 1e5));
			GroundShade->SetScalarParameterValue("SiteHalfCm", float(DrapeHalfKm * 1e5));
		}
		else UE_LOG(LogTemp, Warning, TEXT("No drape for %s: run ./run_py.sh py/build_ground.py"), *Name);
		if (Drawn_.IsValidIndex(Body) && Drawn_[Body].Shade)
		{
			UMaterialInstanceDynamic* G = Drawn_[Body].Shade;
			UTexture* Map = nullptr;
			float S = 1, Sat = 1;
			FLinearColor Tint = FLinearColor::White;
			G->GetTextureParameterValue(FMaterialParameterInfo("Albedo"), Map);
			G->GetScalarParameterValue(FMaterialParameterInfo("AlbedoScale"), S);
			G->GetScalarParameterValue(FMaterialParameterInfo("Saturation"), Sat);
			G->GetVectorParameterValue(FMaterialParameterInfo("Tint"), Tint);
			if (Map)
			{
				GroundShade->SetTextureParameterValue("Map", Map);
				const UTexture2D* T2 = Cast<UTexture2D>(Map);
				const FIntPoint Size = T2 ? T2->GetImportedSize() : FIntPoint(8192, 4096);
				GroundShade->SetVectorParameterValue("MapSize", FLinearColor(Size.X, Size.Y, 0, 0));
				GroundShade->SetScalarParameterValue("UseMap", 1.f);
			}
			GroundShade->SetScalarParameterValue("AlbedoScale", S);
			GroundShade->SetScalarParameterValue("Saturation", Sat);
			GroundShade->SetVectorParameterValue("Tint", Tint);
		}
		TerrainHoleDir = FVector(SN.X, -SN.Y, SN.Z);
		TerrainHoleCos = FMath::Cos(FMath::Atan(0.97 * OuterHalfKm / Datum));
	}
	UE_LOG(LogTemp, Display, TEXT("Terrain %s: %d grids, %d vertices, %d triangles"), *Name, Grids, Verts, Tris);
}

void AUniverse::PlaceGround()
{
	// shown while the camera is within 30 km of a surface craft's site, on the drawn globe (true scale there); a terrain
	// site's ground reaches ~1000 km out (to 65°N at Mercury's pole): within 300 km it replaces the globe
	const bool bTerrain = Crafts.IsValidIndex(ActiveCraft) && !Crafts[ActiveCraft].Terrain.IsEmpty();
	// a terrain site is built as soon as it is chosen: only its file says how far off it shows (gnomonic sites: from orbit)
	if (bTerrain && (GroundCraft != ActiveCraft || BuiltCraters != TerrainCraters)) BuildGround(ActiveCraft);
	const bool bWant = Crafts.IsValidIndex(ActiveCraft) && CraftGround(ActiveCraft) && (CraftMesh->IsVisible() || bTerrain)
		&& (CraftKmOf(ActiveCraft) - CameraKm).Size() < (bTerrain ? (TerrainHoleCos < 1.5 ? 2.0e4 : 300.0) : 30.0);
	auto SetHole = [&](int32 Body, double Cos)
	{
		if (Drawn_.IsValidIndex(Body) && Drawn_[Body].Shade)
		{
			Drawn_[Body].Shade->SetVectorParameterValue("HoleDir", FLinearColor(TerrainHoleDir.X, TerrainHoleDir.Y, TerrainHoleDir.Z, 0));
			Drawn_[Body].Shade->SetScalarParameterValue("HoleCos", float(Cos));
		}
	};
	if (HoleBody != INDEX_NONE) { SetHole(HoleBody, 2.0); HoleBody = INDEX_NONE; }
	if (!bWant)
	{
		GroundPatch->SetVisibility(false);
		return;
	}
	if (GroundCraft != ActiveCraft) BuildGround(ActiveCraft);
	if (!GroundShade) { GroundPatch->SetVisibility(false); return; }
	const FCraft& C = Crafts[ActiveCraft];
	// the globe's rotation: body-fixed geographic → ecliptic, both mirrored in y into Unreal's axes
	FMatrix Flip = FMatrix::Identity;
	Flip.M[1][1] = -1;
	const FQuat Rot(Flip * Bodies.Orientation(C.Body, JD, PosKm) * Flip);
	GroundPatch->SetWorldLocationAndRotation(ToScene(CraftKmOf(ActiveCraft)), Rot);
	GroundPatch->SetVisibility(true);
	GroundShade->SetScalarParameterValue("Enhanced", bEnhancedColour ? 1.f : 0.f);
	GroundShade->SetScalarParameterValue("RadarOn", bRadar ? 1.f : 0.f);
	GroundShade->SetScalarParameterValue("RadarNits", float(FMath::Max(WhiteNits, 1e-3) * 0.7));
	// sunlight scattered off sunlit slopes into the shadows (no air: the only fill). Estimate: walls of albedo ~0.1 filling
	// ~10 % of a shadowed point's sky give it ~1 % of the direct illuminance (README); fades as the Sun sets at the centre
	{
		const int32 Sun = Bodies.Find("sun");
		const FVector Km = CraftKmOf(ActiveCraft);
		const FVector FromSun = Km - PosKm[Sun];
		const FVector Up = C.SurfaceNormal.IsNearlyZero() ? (Km - PosKm[C.Body]).GetSafeNormal()
			: FVector(Bodies.Orientation(C.Body, JD, PosKm).TransformVector(C.SurfaceNormal)).GetSafeNormal();
		const double Elev = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(FVector::DotProduct(Up, -FromSun.GetSafeNormal()), -1.0, 1.0)));
		double Transmit = 1.0;
		CraftGround(ActiveCraft, nullptr, &Transmit);
		const double Au = FromSun.Size() / Astro::AU;
		const double Lux = SolarLux1AU / (Au * Au) * SunVisibleFrom(Km, C.Body);
		const double F = bTerrainFill && Transmit >= 0.999 ? TerrainFillFraction * FMath::SmoothStep(-2.0, 0.5, Elev) : 0.0;
		GroundShade->SetScalarParameterValue("FillNits", float(Lux * F / PI));
		// from the far side from the Sun, a little above the horizon
		const FVector ToSun = -FromSun.GetSafeNormal();
		const FVector Hz = (ToSun - Up * FVector::DotProduct(ToSun, Up)).GetSafeNormal();
		const FVector D = (-Hz + Up * 0.5).GetSafeNormal();
		const FVector Du = Astro::ToUnreal(D);
		GroundShade->SetVectorParameterValue("FillDir", FLinearColor(Du.X, Du.Y, Du.Z, 0));
		GroundShade->SetScalarParameterValue("FillNorm", float(0.2 + 0.8 * FVector::DotProduct(D, Up)));
	}
	if (bTerrain && TerrainHoleCos < 1.5) { HoleBody = C.Body; SetHole(C.Body, TerrainHoleCos); }
	else if (bTerrain) HiddenGlobe = C.Body;
}
