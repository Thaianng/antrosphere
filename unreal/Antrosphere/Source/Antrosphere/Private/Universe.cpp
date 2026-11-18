#include "Universe.h"
#include "AstroMath.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/LineBatchComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

DEFINE_LOG_CATEGORY_STATIC(LogUniverse, Log, All);

namespace
{
	constexpr double CmPerKm = 1e5;
	constexpr double MeshRadius = 100.0;      // SM_Sphere_512 and SM_Ring_* are built with radius 100
	constexpr double StarSphereCm = 6.0e12;   // beyond every compressed body (Hale–Bopp at aphelion lands near 4e12)

	template <class T>
	T* LoadAsset(const FString& Path)
	{
		const FString Name = FPaths::GetBaseFilename(Path);
		return LoadObject<T>(nullptr, *FString::Printf(TEXT("%s.%s"), *Path, *Name), nullptr, LOAD_Quiet | LOAD_NoWarn);
	}

	/** Body-fixed geographic axes (right-handed) → Unreal world rotation, given body-fixed → ecliptic. */
	FQuat ToUnrealRotation(const FMatrix& BodyToEcl)
	{
		FMatrix Flip = FMatrix::Identity;
		Flip.M[1][1] = -1;
		return FQuat(Flip * BodyToEcl * Flip);
	}

	/** Rocky worlds and Titan get a SkyAtmosphere; gas giants' textures already are their cloud tops, and they are too
	 *  flattened for a spherical atmosphere. */
	bool HasSkyAtmosphere(const FBody& B) { return B.Atmosphere.IsSet() && B.Flattening < 0.01; }

	bool Drawable(EBodyKind K)
	{
		return K == EBodyKind::Star || K == EBodyKind::Planet || K == EBodyKind::Dwarf || K == EBodyKind::Moon || K == EBodyKind::Asteroid || K == EBodyKind::Comet;
	}

	double Compression(double D, double NearKm) { return D <= NearKm ? 1.0 : NearKm * (1.0 + FMath::Loge(D / NearKm)) / D; }
}

AUniverse::AUniverse()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Root = CreateDefaultSubobject<USceneComponent>(TEXT("Root"));
	RootComponent = Root;

	SunLight = CreateDefaultSubobject<UDirectionalLightComponent>(TEXT("SunLight"));
	SunLight->SetupAttachment(Root);
	SunLight->SetMobility(EComponentMobility::Movable);
	SunLight->SetAtmosphereSunLight(true);
	// Sunlight colour through the atmosphere per pixel: the default evaluates it once for a viewer standing on the planet at the
	// world origin with +Z up, which in our moving space turns daylight into sunset red.
	SunLight->bPerPixelAtmosphereTransmittance = true;

	Sky = CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Sky"));
	Sky->SetupAttachment(Root);
	Sky->TransformMode = ESkyAtmosphereTransformMode::PlanetCenterAtComponentTransform;

	OrbitLines = CreateDefaultSubobject<ULineBatchComponent>(TEXT("Orbits"));
	OrbitLines->SetupAttachment(Root);
	OrbitLines->bCalculateAccurateBounds = false;

	StarSphere = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Stars"));
	StarSphere->SetupAttachment(Root);
	StarSphere->SetCastShadow(false);
	StarSphere->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}

void AUniverse::BeginPlay()
{
	Super::BeginPlay();
	SimUtc = FDateTime::UtcNow();
	Build();
	Advance(0);
	const int32 Earth = Bodies.Find("earth");
	Place(PosKm.IsValidIndex(Earth) ? PosKm[Earth] + FVector(0, 0, 50000) : FVector::ZeroVector, Earth);
}

void AUniverse::LoadPhotometry()
{
	FString Text;
	TSharedPtr<FJsonObject> Root_;
	if (FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/photometry.json")))
		&& FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root_) && Root_.IsValid())
	{
		Root_->TryGetNumberField(TEXT("solar_lux_1au"), SolarLux1AU);
		const TSharedPtr<FJsonObject>* Sun;
		if (Root_->TryGetObjectField(TEXT("sun"), Sun)) (*Sun)->TryGetNumberField(TEXT("center_luminance_cd_m2"), SunCenterLuminance);
	}
	UE_LOG(LogUniverse, Log, TEXT("Sunlight at 1 AU: %.0f lux; photosphere %.3g cd/m2"), SolarLux1AU, SunCenterLuminance);
}

void AUniverse::Build()
{
	if (!Bodies.Load()) return;
	LoadPhotometry();
	UStaticMesh* Sphere = LoadAsset<UStaticMesh>(TEXT("/Game/Common/SM_Sphere_512"));
	if (!Sphere || !LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_Planet")))
	{
		UE_LOG(LogUniverse, Error, TEXT("Universe assets missing: run py/build_universe_assets.py"));
		return;
	}
	if (UMaterialInterface* SkyLook = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_SkyGalactic")))
	{
		StarSphere->SetStaticMesh(Sphere);
		StarSphere->SetMaterial(0, SkyLook);
		StarSphere->SetWorldScale3D(FVector(StarSphereCm / MeshRadius));
	}
	if (UMaterialInterface* E = LoadAsset<UMaterialInterface>(TEXT("/Game/Earth/Materials/M_Earth"))) EarthLit = UMaterialInstanceDynamic::Create(E, this);

	Drawn_.SetNum(Bodies.Bodies().Num());
	for (int32 I = 0; I < Bodies.Bodies().Num(); ++I)
	{
		const FBody& B = Bodies.Bodies()[I];
		UMaterialInterface* Look = LoadAsset<UMaterialInterface>(FString::Printf(TEXT("/Game/Universe/Materials/MI_%s"), *B.Id.ToString()));
		if (!Drawable(B.Kind) || !Look) continue;
		UStaticMeshComponent* M = NewObject<UStaticMeshComponent>(this, *FString::Printf(TEXT("Body_%s"), *B.Id.ToString()));
		M->SetupAttachment(Root);
		M->SetMobility(EComponentMobility::Movable);
		M->SetStaticMesh(Sphere);
		M->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		// Shadow maps break down on planet-sized casters (blotchy self-shadowing); eclipses and ring shadows: to do in the materials.
		M->SetCastShadow(false);
		FDrawn& Dr = Drawn_[I];
		if (B.Kind == EBodyKind::Star) M->SetMaterial(0, Look);
		else
		{
			Dr.Shade = UMaterialInstanceDynamic::Create(Look, this);
			Shades.Add(Dr.Shade);
			M->SetMaterial(0, Dr.Shade);
		}
		M->RegisterComponent();
		Meshes.Add(M);
		Dr.Mesh = M;

		if (B.RingOuterKm > 0)
		{
			UStaticMesh* RingMesh = LoadAsset<UStaticMesh>(FString::Printf(TEXT("/Game/Universe/Meshes/SM_Ring_%s"), *B.Id.ToString()));
			UMaterialInterface* RingLook = LoadAsset<UMaterialInterface>(FString::Printf(TEXT("/Game/Universe/Materials/MI_%s_ring"), *B.Id.ToString()));
			if (RingMesh && RingLook)
			{
				UStaticMeshComponent* R = NewObject<UStaticMeshComponent>(this, *FString::Printf(TEXT("Ring_%s"), *B.Id.ToString()));
				R->SetupAttachment(Root);
				R->SetMobility(EComponentMobility::Movable);
				R->SetStaticMesh(RingMesh);
				Dr.RingShade = UMaterialInstanceDynamic::Create(RingLook, this);
				Shades.Add(Dr.RingShade);
				R->SetMaterial(0, Dr.RingShade);
				R->SetCollisionEnabled(ECollisionEnabled::NoCollision);
				R->SetCastShadow(false);
				R->RegisterComponent();
				Meshes.Add(R);
				Dr.Ring = R;
			}
		}
	}
	UE_LOG(LogUniverse, Log, TEXT("Universe built: %d meshes"), Meshes.Num());
}

void AUniverse::Advance(double Seconds)
{
	if (!bPaused && Seconds != 0)
	{
		SimUtc += FTimespan::FromSeconds(FMath::Clamp(Seconds * TimeScale, -3.15e10, 3.15e10));
		// Keep to the span the JPL elements are good for.
		SimUtc = FMath::Clamp(SimUtc, FDateTime(1800, 1, 2), FDateTime(2199, 12, 30));
	}
	JD = SimUtc.GetJulianDay();
	Bodies.Positions(JD, PosKm);
}

void AUniverse::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	Advance(DeltaSeconds);
}

FVector AUniverse::ToScene(const FVector& Km) const
{
	const FVector Rel = Km - CameraKm;
	return Astro::ToUnreal(Rel * Compression(Rel.Size(), NearKm)) * CmPerKm;
}

double AUniverse::SunlightLux(int32 Body) const
{
	const int32 Sun = Bodies.Find("sun");
	if (!PosKm.IsValidIndex(Body) || !PosKm.IsValidIndex(Sun) || Body == Sun) return 0;
	const double R = FMath::Max((PosKm[Body] - PosKm[Sun]).Size(), 1.0) / Astro::AU;
	return SolarLux1AU / (R * R);
}

void AUniverse::Place(const FVector& CamKm, int32 LitBody)
{
	CameraKm = CamKm;
	const TArray<FBody>& List = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	if (PosKm.Num() != List.Num() || !PosKm.IsValidIndex(Sun)) return;

	// The atmosphere goes to the nearest body that has one, if the camera is close enough to see it as more than a dot.
	int32 AtmoBody = INDEX_NONE;
	double AtmoD = TNumericLimits<double>::Max();
	for (int32 I = 0; I < Drawn_.Num(); ++I)
	{
		const double D = (PosKm[I] - CamKm).Size();
		if (Drawn_[I].Mesh && HasSkyAtmosphere(List[I]) && D <= NearKm && D < 40.0 * List[I].RadiusKm && D < AtmoD)
		{
			AtmoBody = I;
			AtmoD = D;
		}
	}

	for (int32 I = 0; I < Drawn_.Num(); ++I)
	{
		FDrawn& Dr = Drawn_[I];
		if (!Dr.Mesh) continue;
		const FBody& B = List[I];
		const FVector Rel = PosKm[I] - CamKm;
		const double S = Compression(Rel.Size(), NearKm);
		Dr.Location = Astro::ToUnreal(Rel * S) * CmPerKm;
		Dr.Radius = B.RadiusKm * S * CmPerKm;
		const FQuat Rot = ToUnrealRotation(Bodies.Orientation(I, JD, PosKm));
		const double R = Dr.Radius / MeshRadius;
		// SkyAtmosphere is a perfect sphere: bodies drawn with one stay round (their flattening is < 1 %, invisible).
		const double Flat = HasSkyAtmosphere(B) ? 0.0 : B.Flattening;
		Dr.Mesh->SetWorldTransform(FTransform(Rot, Dr.Location, FVector(R, R, R * (1.0 - Flat))));

		if (Dr.Ring)
		{
			const double RR = B.RingOuterKm * S * CmPerKm / MeshRadius;
			Dr.Ring->SetWorldTransform(FTransform(Rot, Dr.Location, FVector(RR, RR, RR)));
			Dr.RingNormal = Rot.GetAxisZ();
			Dr.RingScale = S;
		}
	}

	for (int32 I = 0; I < Drawn_.Num(); ++I)
	{
		FDrawn& Dr = Drawn_[I];
		if (!Dr.Shade) continue;
		const FBody& B = List[I];
		// True sunlight at this body: direction from its real position, illuminance 1/r², the Sun's true angular radius.
		const FVector ToSunKm = PosKm[Sun] - PosKm[I];
		const FVector SunDir = Astro::ToUnreal(ToSunKm).GetSafeNormal();
		const double SunRadius = FMath::Atan(List[Sun].RadiusKm / ToSunKm.Size());
		const float Lux = float(SunlightLux(I));
		const bool bLit = I == AtmoBody;
		UMaterialInstanceDynamic* M = Dr.Shade;
		// Earth has its own engine-lit material (night lights, ocean glint) while the atmosphere is on it.
		if (B.Id == FName("earth") && EarthLit)
		{
			Dr.Mesh->SetMaterial(0, bLit ? static_cast<UMaterialInterface*>(EarthLit.Get()) : Dr.Shade);
			if (bLit) M = EarthLit;
		}
		M->SetScalarParameterValue("Irradiance", Lux);
		M->SetScalarParameterValue("Lit", bLit ? 1.f : 0.f);
		SetEclipses(M, I, SunDir, SunRadius);
		if (Dr.RingShade)
		{
			Dr.RingShade->SetScalarParameterValue("Irradiance", Lux);
			SetEclipses(Dr.RingShade, I, SunDir, SunRadius);
			// the planet shades its own rings
			Dr.RingShade->SetVectorParameterValue("Occ0", FLinearColor(Dr.Location.X, Dr.Location.Y, Dr.Location.Z, Dr.Radius));
			Dr.RingShade->SetVectorParameterValue("OccAtmo", FLinearColor(0, 0, 0, 0));
			Dr.RingShade->SetScalarParameterValue("RingOuter", 0.f);
		}
	}

	DrawOrbits();

	// The engine's sun light only shades the body under the atmosphere (or the focus): true direction and illuminance there,
	// and the Sun's true angular size as the light's source angle.
	const int32 Lit = AtmoBody != INDEX_NONE ? AtmoBody : LitBody;
	if (PosKm.IsValidIndex(Lit) && Lit != Sun)
	{
		const FVector FromSun = PosKm[Lit] - PosKm[Sun];
		SunLight->SetWorldRotation(Astro::ToUnreal(FromSun).GetSafeNormal().Rotation());
		SunLight->SetIntensity(float(SunlightLux(Lit)));
		SunLight->SetLightSourceAngle(float(2.0 * FMath::RadiansToDegrees(FMath::Atan(List[Sun].RadiusKm / FromSun.Size()))));
	}

	Sky->SetVisibility(AtmoBody != INDEX_NONE);
	if (AtmoBody != INDEX_NONE)
	{
		const FBody& B = List[AtmoBody];
		const FBodyAtmosphere& A = B.Atmosphere.GetValue();
		Sky->SetWorldLocation(Drawn_[AtmoBody].Location);
		// The ground sphere sits just under the mesh: facets of the tessellated sphere dip ~0.1 km below the true radius,
		// and a surface point inside the ground sphere counts as underground (black, in the planet's own shadow).
		const double Margin = FMath::Max(0.5, B.RadiusKm * 1e-4);
		Sky->SetBottomRadius(B.RadiusKm - Margin);
		Sky->SetAtmosphereHeight(A.HeightKm + Margin);
		const double Peak = FMath::Max3(A.RayleighPerKm.X, A.RayleighPerKm.Y, A.RayleighPerKm.Z);
		Sky->SetRayleighScatteringScale(Peak);
		if (Peak > 0) Sky->SetRayleighScattering(FLinearColor(A.RayleighPerKm.X / Peak, A.RayleighPerKm.Y / Peak, A.RayleighPerKm.Z / Peak));
		Sky->SetRayleighExponentialDistribution(A.RayleighScaleHeightKm);
		Sky->SetMieScatteringScale(A.MiePerKm);
		Sky->SetMieExponentialDistribution(A.MieScaleHeightKm);
		Sky->SetMieAnisotropy(A.MieG);
		Sky->SetOtherAbsorptionScale(B.Id == FName("earth") ? 0.001881f : 0.f);   // ozone only on Earth
	}
}

void AUniverse::SetEclipses(UMaterialInstanceDynamic* M, int32 I, const FVector& SunDir, double SunRadius) const
{
	// Up to four bodies that can hide part of the Sun from body I, picked from true positions: sunward of it and within
	// the shadow cone plus penumbra (R_i + R_j + t·tan(sun radius) off the Sun line). Positions sent to the material are
	// scene positions; nearby bodies share the same compression, so the geometry between them is preserved.
	const TArray<FBody>& List = Bodies.Bodies();
	const FVector L = (PosKm[Bodies.Find("sun")] - PosKm[I]).GetSafeNormal();
	struct FCand { int32 J; double T; };
	TArray<FCand, TInlineAllocator<8>> Cands;
	for (int32 J = 0; J < Drawn_.Num(); ++J)
	{
		if (J == I || !Drawn_[J].Mesh || List[J].Kind == EBodyKind::Star) continue;
		const FVector V = PosKm[J] - PosKm[I];
		const double T = FVector::DotProduct(V, L);
		if (T <= 0) continue;
		const double Off = (V - L * T).Size();
		if (Off < List[I].RadiusKm + List[J].RadiusKm + T * FMath::Tan(SunRadius)) Cands.Add({J, T});
	}
	Cands.Sort([](const FCand& A, const FCand& B) { return A.T < B.T; });
	M->SetVectorParameterValue("SunDir", FLinearColor(SunDir.X, SunDir.Y, SunDir.Z, 0));
	M->SetScalarParameterValue("SunRadius", float(SunRadius));
	static const FName Occ[] = {"Occ0", "Occ1", "Occ2", "Occ3"};
	float Atmo[4] = {0, 0, 0, 0};
	for (int32 K = 0; K < 4; ++K)
	{
		FLinearColor O(0, 0, 0, 0);
		if (Cands.IsValidIndex(K))
		{
			const FDrawn& D = Drawn_[Cands[K].J];
			O = FLinearColor(D.Location.X, D.Location.Y, D.Location.Z, D.Radius);
			Atmo[K] = List[Cands[K].J].Id == FName("earth") ? 1.f : 0.f;   // refracted red light: measured for Earth only
		}
		M->SetVectorParameterValue(Occ[K], O);
	}
	M->SetVectorParameterValue("OccAtmo", FLinearColor(Atmo[0], Atmo[1], Atmo[2], Atmo[3]));
	// A ringed body's rings shade its own surface.
	const FDrawn& Self = Drawn_[I];
	if (Self.Ring && List[I].RingOuterKm > 0)
	{
		M->SetVectorParameterValue("RingCenter", FLinearColor(Self.Location.X, Self.Location.Y, Self.Location.Z, 0));
		M->SetVectorParameterValue("RingNormal", FLinearColor(Self.RingNormal.X, Self.RingNormal.Y, Self.RingNormal.Z, 0));
		M->SetScalarParameterValue("RingInner", float(List[I].RingInnerKm * Self.RingScale * CmPerKm));
		M->SetScalarParameterValue("RingOuter", float(List[I].RingOuterKm * Self.RingScale * CmPerKm));
	}
}

void AUniverse::DrawOrbits()
{
	OrbitLines->Flush();
	if (!bShowOrbits) return;
	const TArray<FBody>& List = Bodies.Bodies();
	TArray<FBatchedLine> Lines;
	Lines.Reserve(16384);
	constexpr int32 Base = 256;
	const double MaxStep = FMath::DegreesToRadians(0.5);   // finest angular step seen from the camera
	for (int32 I = 0; I < List.Num(); ++I)
	{
		const FBody& B = List[I];
		const int32 C = Bodies.OrbitCenter(I);
		if (C == INDEX_NONE || !Drawn_.IsValidIndex(I) || !Drawn_[I].Mesh) continue;
		FLinearColor Col;
		switch (B.Kind)
		{
		case EBodyKind::Planet: case EBodyKind::Dwarf: Col = FLinearColor(0.30f, 0.45f, 0.80f); break;
		case EBodyKind::Moon: Col = FLinearColor(0.45f, 0.45f, 0.55f); break;
		case EBodyKind::Comet: Col = FLinearColor(0.30f, 0.60f, 0.55f); break;
		default: Col = FLinearColor(0.55f, 0.48f, 0.38f); break;
		}
		if (B.Kind == EBodyKind::Moon)
		{
			// a moon's orbit only once the camera is within reach of its planet's system
			const double A = B.Id == FName("moon") ? 384400.0 : B.MoonA;
			if ((PosKm[C] - CameraKm).Size() > 60.0 * A) continue;
		}
		// comets and asteroids cross everything: only the one in focus
		if ((B.Kind == EBodyKind::Comet || B.Kind == EBodyKind::Asteroid) && I != HighlightOrbit) continue;
		if (I == HighlightOrbit) Col = FLinearColor(1.0f, 0.78f, 0.35f);
		const FVector CenterKm = PosKm[C];
		FVector PrevKm = CenterKm + Bodies.OrbitPoint(I, JD, 0.0);
		for (int32 K = 1; K <= Base; ++K)
		{
			const double U0 = double(K - 1) / Base, U1 = double(K) / Base;
			const FVector NextKm = CenterKm + Bodies.OrbitPoint(I, JD, U1);
			// subdivide where the segment spans a large angle as seen from the camera (near it, a chord misses the curve)
			const double Ang = FMath::Acos(FMath::Clamp(FVector::DotProduct((PrevKm - CameraKm).GetSafeNormal(), (NextKm - CameraKm).GetSafeNormal()), -1.0, 1.0));
			const int32 Sub = FMath::Clamp(FMath::CeilToInt32(Ang / MaxStep), 1, 64);
			FVector A = ToScene(PrevKm);
			for (int32 J = 1; J <= Sub; ++J)
			{
				const FVector P = J == Sub ? NextKm : CenterKm + Bodies.OrbitPoint(I, JD, FMath::Lerp(U0, U1, double(J) / Sub));
				const FVector Bp = ToScene(P);
				Lines.Emplace(A, Bp, Col, 0.f, 0.f, SDPG_World);
				A = Bp;
			}
			PrevKm = NextKm;
		}
	}
	OrbitLines->DrawLines(Lines);
}

bool AUniverse::Drawn(int32 Body, FVector& OutLocation, double& OutRadius) const
{
	if (!Drawn_.IsValidIndex(Body) || !Drawn_[Body].Mesh) return false;
	OutLocation = Drawn_[Body].Location;
	OutRadius = Drawn_[Body].Radius;
	return true;
}
