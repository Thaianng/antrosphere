#include "Universe.h"
#include "AstroMath.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/StaticMesh.h"
#include "Materials/MaterialInstanceDynamic.h"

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
	SunLight->SetLightSourceAngle(0.5357f);
	// Sunlight colour through the atmosphere per pixel: the default evaluates it once for a viewer standing on the planet at the
	// world origin with +Z up, which in our moving space turns daylight into sunset red.
	SunLight->bPerPixelAtmosphereTransmittance = true;

	Sky = CreateDefaultSubobject<USkyAtmosphereComponent>(TEXT("Sky"));
	Sky->SetupAttachment(Root);
	Sky->TransformMode = ESkyAtmosphereTransformMode::PlanetCenterAtComponentTransform;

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
	Place(PosKm.IsValidIndex(Bodies.Find("earth")) ? PosKm[Bodies.Find("earth")] + FVector(0, 0, 50000) : FVector::ZeroVector, Bodies.Find("earth"));
}

void AUniverse::Build()
{
	if (!Bodies.Load()) return;
	UStaticMesh* Sphere = LoadAsset<UStaticMesh>(TEXT("/Game/Common/SM_Sphere_512"));
	UMaterialInterface* Planet = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_Planet"));
	UMaterialInterface* Fallback = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/MI_moon"));
	if (!Sphere || !Planet)
	{
		UE_LOG(LogUniverse, Error, TEXT("Universe assets missing: run py/build_universe_assets.py"));
		return;
	}
	if (UMaterialInterface* Stars = LoadAsset<UMaterialInterface>(TEXT("/Game/Sky/Materials/M_Stars")))
	{
		StarSphere->SetStaticMesh(Sphere);
		UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Stars, this);
		M->SetScalarParameterValue("StarIntensity", StarIntensity);
		StarSphere->SetMaterial(0, M);
		StarSphere->SetWorldScale3D(FVector(StarSphereCm / MeshRadius));
	}

	Drawn_.SetNum(Bodies.Bodies().Num());
	for (int32 I = 0; I < Bodies.Bodies().Num(); ++I)
	{
		const FBody& B = Bodies.Bodies()[I];
		if (!Drawable(B.Kind)) continue;
		UStaticMeshComponent* M = NewObject<UStaticMeshComponent>(this, *FString::Printf(TEXT("Body_%s"), *B.Id.ToString()));
		M->SetupAttachment(Root);
		M->SetMobility(EComponentMobility::Movable);
		M->SetStaticMesh(Sphere);
		M->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		UMaterialInterface* Look = B.Id == FName("earth") ? LoadAsset<UMaterialInterface>(TEXT("/Game/Earth/Materials/M_Earth")) : nullptr;
		if (!Look) Look = LoadAsset<UMaterialInterface>(FString::Printf(TEXT("/Game/Universe/Materials/MI_%s"), *B.Id.ToString()));
		if (!Look)
		{
			// Asteroids and comet nuclei: the Moon's map, tinted.
			UMaterialInstanceDynamic* D = UMaterialInstanceDynamic::Create(Planet, this);
			if (UMaterialInstance* F = Cast<UMaterialInstance>(Fallback))
			{
				UTexture* T = nullptr;
				if (F->GetTextureParameterValue(FName("Albedo"), T)) D->SetTextureParameterValue("Albedo", T);
			}
			D->SetVectorParameterValue("Tint", B.Kind == EBodyKind::Comet ? FLinearColor(0.35f, 0.33f, 0.32f) : B.Tint);
			Look = D;
		}
		M->SetMaterial(0, Look);
		// Shadow maps break down on planet-sized casters (blotchy self-shadowing); eclipses and ring shadows will be done in the materials.
		M->SetCastShadow(false);
		M->RegisterComponent();
		Meshes.Add(M);
		Drawn_[I].Mesh = M;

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
				R->SetMaterial(0, RingLook);
				R->SetCollisionEnabled(ECollisionEnabled::NoCollision);
				R->SetCastShadow(false);
				R->RegisterComponent();
				Meshes.Add(R);
				Drawn_[I].Ring = R;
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
	const double D = Rel.Size();
	const double S = D <= NearKm ? 1.0 : NearKm * (1.0 + FMath::Loge(D / NearKm)) / D;
	return Astro::ToUnreal(Rel * S) * CmPerKm;
}

void AUniverse::Place(const FVector& CamKm, int32 LitBody)
{
	CameraKm = CamKm;
	const TArray<FBody>& List = Bodies.Bodies();
	if (PosKm.Num() != List.Num()) return;

	// Nearest body with an atmosphere, if the camera is close enough to see it as more than a dot.
	int32 AtmoBody = INDEX_NONE;
	double AtmoD = TNumericLimits<double>::Max();
	for (int32 I = 0; I < Drawn_.Num(); ++I)
	{
		FDrawn& Dr = Drawn_[I];
		if (!Dr.Mesh) continue;
		const FBody& B = List[I];
		const FVector Rel = PosKm[I] - CamKm;
		const double D = Rel.Size();
		const double S = D <= NearKm ? 1.0 : NearKm * (1.0 + FMath::Loge(D / NearKm)) / D;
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
		}
		if (HasSkyAtmosphere(B) && D <= NearKm && D < 40.0 * B.RadiusKm && D < AtmoD)
		{
			AtmoBody = I;
			AtmoD = D;
		}
	}

	// Sunlight as seen at the body we are looking at.
	const int32 Sun = Bodies.Find("sun");
	if (PosKm.IsValidIndex(LitBody) && PosKm.IsValidIndex(Sun))
	{
		const FVector Dir = Astro::ToUnreal(PosKm[LitBody] - PosKm[Sun]).GetSafeNormal();
		SunLight->SetWorldRotation(Dir.Rotation());
		SunLight->SetIntensity(SunIlluminanceLux);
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

bool AUniverse::Drawn(int32 Body, FVector& OutLocation, double& OutRadius) const
{
	if (!Drawn_.IsValidIndex(Body) || !Drawn_[Body].Mesh) return false;
	OutLocation = Drawn_[Body].Location;
	OutRadius = Drawn_[Body].Radius;
	return true;
}
