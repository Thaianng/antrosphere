// AUniverse's spacecraft: catalog, places and the drawn model (see Spacecraft.h).
#include "Spacecraft.h"
#include "Universe.h"
#include "AstroMath.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "Misc/FileHelper.h"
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
			const TArray<TSharedPtr<FJsonValue>>* Up;
			if ((*P)->TryGetArrayField(TEXT("model_up"), Up) && Up->Num() == 3)
				C.ModelUp = FVector((*Up)[0]->AsNumber(), (*Up)[1]->AsNumber(), (*Up)[2]->AsNumber()).GetSafeNormal(UE_SMALL_NUMBER, FVector::ZAxisVector);
			C.Place = Mode == TEXT("surface") ? ECraftPlace::Surface : Mode == TEXT("L1") ? ECraftPlace::L1 : Mode == TEXT("L2") ? ECraftPlace::L2
				: Mode == TEXT("trailing") ? ECraftPlace::Trailing : Mode == TEXT("helio") ? ECraftPlace::Helio : ECraftPlace::Orbit;
			C.BodyId = FName(*BodyId);
		}
		C.Body = Bodies.Find(C.BodyId);
		if (C.Body == INDEX_NONE) { C.Body = Bodies.Find("sun"); if (C.Place != ECraftPlace::Helio) C.Place = ECraftPlace::Trailing; }
		Crafts.Add(MoveTemp(C));
	}
	UE_LOG(LogTemp, Display, TEXT("Spacecraft: %d"), Crafts.Num());
}

FVector AUniverse::CraftKmOf(int32 I) const
{
	if (!Crafts.IsValidIndex(I) || !PosKm.IsValidIndex(Crafts[I].Body)) return FVector::ZeroVector;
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
		return P + Bodies.Orientation(C.Body, JD, PosKm).TransformVector(G).GetSafeNormal() * R;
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
	// landers and rovers stand on the local vertical, facing north; craft in space keep the model's axes on the ecliptic's
	if (!Crafts.IsValidIndex(I) || Crafts[I].Place != ECraftPlace::Surface || !PosKm.IsValidIndex(Crafts[I].Body)) return FQuat::Identity;
	const FCraft& C = Crafts[I];
	const FMatrix M = Bodies.Orientation(C.Body, JD, PosKm);
	const FVector Up = (CraftKmOf(I) - PosKm[C.Body]).GetSafeNormal();
	FVector North = M.TransformVector(FVector::ZAxisVector);
	North = (North - FVector::DotProduct(North, Up) * Up).GetSafeNormal(UE_SMALL_NUMBER, FVector::XAxisVector);
	// the model's own up axis (Z, unless the catalog says otherwise: Huygens's model lies on its side) to the local vertical
	return FRotationMatrix::MakeFromXZ(Astro::ToUnreal(North), Astro::ToUnreal(Up)).ToQuat() * FQuat::FindBetweenNormals(C.ModelUp, FVector::ZAxisVector);
}

void AUniverse::PlaceCraft()
{
	if (!CraftMesh) return;
	if (!Crafts.IsValidIndex(ActiveCraft))
	{
		CraftMesh->SetVisibility(false);
		return;
	}
	const FCraft& C = Crafts[ActiveCraft];
	if (CraftMeshModel != C.Model)
	{
		CraftMeshModel = C.Model;
		UStaticMesh* M = LoadObject<UStaticMesh>(nullptr, *FString::Printf(TEXT("/Game/Spacecraft/%s/%s.%s"), *C.Model, *C.Model, *C.Model));
		if (!M) UE_LOG(LogTemp, Warning, TEXT("Spacecraft %s: no mesh /Game/Spacecraft/%s (run ./run_py.sh py/build_spacecraft.py)"), *C.Id, *C.Model);
		CraftMesh->SetStaticMesh(M);
	}
	const UStaticMesh* M = CraftMesh->GetStaticMesh();
	if (!M) { CraftMesh->SetVisibility(false); return; }
	// the model's largest box side → the craft's true largest dimension, then the scene's distance compression
	const FBoxSphereBounds B = M->GetBounds();
	const double Extent = 2.0 * FMath::Max3(B.BoxExtent.X, B.BoxExtent.Y, B.BoxExtent.Z);
	const FVector Km = CraftKmOf(ActiveCraft);
	const double D = (Km - CameraKm).Size();
	const FVector Scene = ToScene(Km);
	const double Squash = D > 0 ? Scene.Size() / (D * 1e5) : 1.0;
	const double S = C.SpanM * 100.0 / FMath::Max(Extent, 1e-3) * Squash;
	const FQuat Q = CraftRotationOf(ActiveCraft);
	// anchored at the box centre, or at the bottom centre for a craft on the ground
	const FVector Anchor = C.Place == ECraftPlace::Surface ? B.Origin - C.ModelUp * FMath::Abs(FVector::DotProduct(C.ModelUp, B.BoxExtent)) : B.Origin;
	CraftMesh->SetWorldScale3D(FVector(S));
	CraftMesh->SetWorldLocationAndRotation(Scene - Q.RotateVector(Anchor * S), Q);
	CraftMesh->SetVisibility(true);
	PlaceGround();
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
	// its own world hides the Sun below the horizon (the planet casts no shadow map), the disc setting over its diameter
	const FVector Up = (Km - PosKm[C.Body]).GetSafeNormal();
	const double Elev = FMath::Asin(FMath::Clamp(FVector::DotProduct(Up, -FromSun.GetSafeNormal()), -1.0, 1.0));
	const double SunR = FMath::Atan(L[Sun].RadiusKm / FromSun.Size());
	double Transmit = 1.0;
	CraftGround(I, nullptr, &Transmit);
	return SolarLux1AU / (R * R) * FMath::Clamp(0.5 + Elev / (2.0 * SunR), 0.0, 1.0) * SunVisibleFrom(Km, C.Body) * Transmit;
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

void AUniverse::PlaceGround()
{
	// shown while the camera is within 30 km of a surface craft's site, on the drawn globe (true scale there)
	const bool bWant = Crafts.IsValidIndex(ActiveCraft) && CraftGround(ActiveCraft) && CraftMesh->IsVisible()
		&& (CraftKmOf(ActiveCraft) - CameraKm).Size() < 30.0;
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
}
