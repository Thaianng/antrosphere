#include "Universe.h"
#include "AstroMath.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/LineBatchComponent.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Dom/JsonObject.h"
#include "Engine/StaticMesh.h"
#include "Engine/Texture2D.h"
#include "Materials/MaterialInstanceDynamic.h"
#include "ProceduralMeshComponent.h"
#include "Misc/FileHelper.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

DEFINE_LOG_CATEGORY_STATIC(LogUniverse, Log, All);

namespace
{
	constexpr double CmPerKm = 1e5;
	constexpr double MeshRadius = 100.0;      // SM_Sphere_512 and SM_Ring_* are built with radius 100
	constexpr double StarSphereCm = 6.0e12;   // beyond every compressed body (Hale–Bopp at aphelion lands near 4e12)
	constexpr double StarPointsCm = 5.0e12;   // catalog stars: inside the sky sphere, beyond every body
	constexpr double StarBakedHalfCm = 5.0e9; // quad half-size baked into the mesh; the material resizes it to pixels
	constexpr double GlareSphereCm = 1000.0;  // the glare is drawn on a 10 m sphere around the camera, over everything
	constexpr double MinDiscPixels = 1.0;     // smallest drawn angular radius, in pixels
	constexpr int32 GridW = 180, GridH = 90;  // Data/earth_grid.json

	/** Fraction of a uniform disc of angular radius As left visible by a disc of radius Ao whose centre is Th away. */
	double DiscVisible(double Th, double As, double Ao)
	{
		if (Th >= As + Ao) return 1;
		if (Th <= FMath::Abs(Ao - As)) return Ao >= As ? 0 : 1 - (Ao * Ao) / (As * As);
		const double K1 = As * As * FMath::Acos(FMath::Clamp((Th * Th + As * As - Ao * Ao) / (2 * Th * As), -1.0, 1.0));
		const double K2 = Ao * Ao * FMath::Acos(FMath::Clamp((Th * Th + Ao * Ao - As * As) / (2 * Th * Ao), -1.0, 1.0));
		const double K3 = 0.5 * FMath::Sqrt(FMath::Max(0.0, (-Th + As + Ao) * (Th + As - Ao) * (Th - As + Ao) * (Th + As + Ao)));
		return FMath::Clamp(1 - (K1 + K2 - K3) / (UE_DOUBLE_PI * As * As), 0.0, 1.0);
	}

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

	// the spacecraft in focus (key C): a lit model that shadows itself; planets cast no shadows (see README)
	CraftMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Craft"));
	CraftMesh->SetupAttachment(Root);
	CraftMesh->SetMobility(EComponentMobility::Movable);
	CraftMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	CraftMesh->SetCastShadow(true);
	CraftMesh->SetVisibility(false);
	GroundPatch = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Ground"));
	GroundPatch->SetupAttachment(Root);
	GroundPatch->SetMobility(EComponentMobility::Movable);
	GroundPatch->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	GroundPatch->SetCastShadow(false);
	GroundPatch->SetVisibility(false);

	OrbitLines = CreateDefaultSubobject<ULineBatchComponent>(TEXT("Orbits"));
	OrbitLines->SetupAttachment(Root);
	OrbitLines->bCalculateAccurateBounds = false;

	StarSphere = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Stars"));
	StarSphere->SetupAttachment(Root);
	StarSphere->SetCastShadow(false);
	StarSphere->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	StarPoints = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("StarPoints"));
	StarPoints->SetupAttachment(Root);
	StarPoints->SetCastShadow(false);
	StarPoints->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	StarPoints->bUseAsyncCooking = false;

	DeepSky = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("DeepSky"));
	DeepSky->SetupAttachment(Root);
	DeepSky->SetCastShadow(false);
	DeepSky->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	GalaxyShell = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Galaxy"));
	GalaxyShell->SetupAttachment(Root);
	GalaxyShell->SetCastShadow(false);
	GalaxyShell->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	GalaxyShell->SetVisibility(false);

	BodyPoints = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("BodyPoints"));
	BodyPoints->SetupAttachment(Root);
	BodyPoints->SetCastShadow(false);
	BodyPoints->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	CometMesh = CreateDefaultSubobject<UProceduralMeshComponent>(TEXT("Comets"));
	CometMesh->SetupAttachment(Root);
	CometMesh->SetCastShadow(false);
	CometMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);

	Glare = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("Glare"));
	Glare->SetupAttachment(Root);
	Glare->SetCastShadow(false);
	Glare->SetCollisionEnabled(ECollisionEnabled::NoCollision);
	Glare->SetTranslucentSortPriority(1000);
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
		Root_->TryGetNumberField(TEXT("sky_mean_cd_m2"), SkyLuminance);
		const TSharedPtr<FJsonObject>* Sun;
		if (Root_->TryGetObjectField(TEXT("sun"), Sun))
		{
			// disc-centre luminance from the illuminance: E = L0 (1 − u/3) Ω at 1 AU (linear limb darkening), so the drawn
			// disc gives exactly the light that falls on the bodies
			double U = 0.6, Rk = 695700;
			(*Sun)->TryGetNumberField(TEXT("limb_u"), U);
			(*Sun)->TryGetNumberField(TEXT("radius_km"), Rk);
			const double S = Rk / Astro::AU;
			SunCenterLuminance = SolarLux1AU / (2 * UE_DOUBLE_PI * (1 - FMath::Sqrt(1 - S * S)) * (1 - U / 3));
		}
		const TSharedPtr<FJsonObject>* GlareObj;
		if (Root_->TryGetObjectField(TEXT("glare"), GlareObj))
		{
			(*GlareObj)->TryGetNumberField(TEXT("age"), GlareAge);
			(*GlareObj)->TryGetNumberField(TEXT("pigment"), GlarePigment);
		}
		const TSharedPtr<FJsonObject>* BodiesObj;
		if (Root_->TryGetObjectField(TEXT("bodies"), BodiesObj))
			for (const auto& KV : (*BodiesObj)->Values)
			{
				const TSharedPtr<FJsonObject>* O;
				double P;
				if (KV.Value->TryGetObject(O) && (*O)->TryGetNumberField(TEXT("p"), P)) BodyAlbedo.Add(FName(*KV.Key), P);
			}
		const TSharedPtr<FJsonObject>* Earth;
		if (Root_->TryGetObjectField(TEXT("earth"), Earth))
		{
			(*Earth)->TryGetNumberField(TEXT("cloud_top_km"), CloudTopKm);
			(*Earth)->TryGetNumberField(TEXT("night_cd_m2"), NightNits);
		}
	}
	TSharedPtr<FJsonObject> Grid;
	const TArray<TSharedPtr<FJsonValue>>* Night = nullptr;
	if (FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/earth_grid.json")))
		&& FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Grid) && Grid.IsValid()
		&& Grid->TryGetArrayField(TEXT("night_max"), Night) && Night->Num() == GridW * GridH)
	{
		EarthNight.Reset(GridW * GridH);
		for (const TSharedPtr<FJsonValue>& V : *Night) EarthNight.Add(float(V->AsNumber()));
	}
	UE_LOG(LogUniverse, Log, TEXT("Sunlight at 1 AU: %.0f lux; photosphere %.3g cd/m2; Earth night map %d cells"), SolarLux1AU, SunCenterLuminance, EarthNight.Num());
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
		SkyShade = UMaterialInstanceDynamic::Create(SkyLook, this);
		float Nits = 0;
		SkyShade->GetScalarParameterValue(FHashedMaterialParameterInfo(TEXT("Nits")), Nits);
		SkyNits = Nits;
		StarSphere->SetMaterial(0, SkyShade);
		StarSphere->SetWorldScale3D(FVector(StarSphereCm / MeshRadius));
	}
	LoadStars();
	LoadDeepSky();
	LoadGalaxy();
	LoadPhaseCurves();
	LoadComets();
	LoadCrafts();
	if (UMaterialInterface* E = LoadAsset<UMaterialInterface>(TEXT("/Game/Earth/Materials/M_Earth")))
	{
		EarthLit = UMaterialInstanceDynamic::Create(E, this);
		EarthLit->SetScalarParameterValue("NightIntensity", float(NightNits));   // the shot's artistic default → cd/m²
	}
	if (UMaterialInterface* G = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_Glare")))
	{
		GlareShade = UMaterialInstanceDynamic::Create(G, this);
		Glare->SetStaticMesh(Sphere);
		Glare->SetMaterial(0, GlareShade);
		Glare->SetWorldScale3D(FVector(GlareSphereCm / MeshRadius));
	}

	Drawn_.SetNum(Bodies.Bodies().Num());
	for (int32 I = 0; I < Bodies.Bodies().Num(); ++I)
	{
		const FBody& B = Bodies.Bodies()[I];
		UMaterialInterface* Look = LoadAsset<UMaterialInterface>(FString::Printf(TEXT("/Game/Universe/Materials/MI_%s"), *B.Id.ToString()));
		if (!Drawable(B.Kind) || !Look) continue;
		UStaticMeshComponent* M = NewObject<UStaticMeshComponent>(this, *FString::Printf(TEXT("Body_%s"), *B.Id.ToString()));
		M->SetupAttachment(Root);
		M->SetMobility(EComponentMobility::Movable);
		UStaticMesh* Shape = B.bHasShape ? LoadAsset<UStaticMesh>(FString::Printf(TEXT("/Game/Universe/Meshes/SM_Shape_%s"), *B.Id.ToString())) : nullptr;
		M->SetStaticMesh(Shape ? Shape : Sphere);
		M->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		// Shadow maps break down on planet-sized casters (blotchy self-shadowing); eclipses and ring shadows: to do in the materials.
		M->SetCastShadow(false);
		FDrawn& Dr = Drawn_[I];
		if (B.Kind == EBodyKind::Star)
		{
			SunShade = UMaterialInstanceDynamic::Create(Look, this);
			M->SetMaterial(0, SunShade);
		}
		else
		{
			Dr.Shade = UMaterialInstanceDynamic::Create(Look, this);
			Shades.Add(Dr.Shade);
			M->SetMaterial(0, Dr.Shade);
		}
		M->RegisterComponent();
		Meshes.Add(M);
		Dr.Mesh = M;

		UMaterialInterface* CloudLook = LoadAsset<UMaterialInterface>(FString::Printf(TEXT("/Game/Universe/Materials/MI_%s_clouds"), *B.Id.ToString()));
		if (CloudLook)
		{
			UStaticMeshComponent* C = NewObject<UStaticMeshComponent>(this, *FString::Printf(TEXT("Clouds_%s"), *B.Id.ToString()));
			C->SetupAttachment(Root);
			C->SetMobility(EComponentMobility::Movable);
			C->SetStaticMesh(Sphere);
			C->SetCollisionEnabled(ECollisionEnabled::NoCollision);
			C->SetCastShadow(false);
			Dr.CloudShade = UMaterialInstanceDynamic::Create(CloudLook, this);
			Shades.Add(Dr.CloudShade);
			C->SetMaterial(0, Dr.CloudShade);
			C->RegisterComponent();
			Meshes.Add(C);
			Dr.Clouds = C;
		}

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
		LastFrameSeconds = Seconds;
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

void AUniverse::LoadStars()
{
	// Data/stars.bin (py/prep_stars.py): "STAR", count, then per star x, y, z (pc, ecliptic J2000 from the Sun), V, r, g, b, d.
	// Directions are taken from the Sun: within the Solar System the nearest star's parallax is under 2e-5 rad.
	TArray<uint8> Bytes;
	if (!FFileHelper::LoadFileToArray(Bytes, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/stars.bin"))) || Bytes.Num() < 8
		|| FMemory::Memcmp(Bytes.GetData(), "STAR", 4) != 0)
	{
		UE_LOG(LogUniverse, Warning, TEXT("No Data/stars.bin: run python py/prep_stars.py"));
		return;
	}
	const int32 N = FMath::Min<int32>(*reinterpret_cast<const uint32*>(Bytes.GetData() + 4), (Bytes.Num() - 8) / 32);
	const float* F = reinterpret_cast<const float*>(Bytes.GetData() + 8);
	TArray<FVector> V, Nrm;
	TArray<int32> Tri;
	TArray<FVector2D> UV0, UV1, Empty;
	TArray<FColor> Col;
	TArray<FProcMeshTangent> Tan;
	V.Reserve(N * 4); Nrm.Reserve(N * 4); UV0.Reserve(N * 4); UV1.Reserve(N * 4); Col.Reserve(N * 4); Tri.Reserve(N * 6);
	static const FVector2D Corner[4] = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};
	for (int32 I = 0; I < N; ++I)
	{
		const float* S = F + I * 8;
		const FVector Dir = Astro::ToUnreal(FVector(S[0], S[1], S[2])).GetSafeNormal();
		if (Dir.IsNearlyZero()) continue;
		const FVector A = FMath::Abs(Dir.Z) < 0.9 ? FVector::ZAxisVector : FVector::XAxisVector;   // same basis as the material
		const FVector E1 = FVector::CrossProduct(Dir, A).GetSafeNormal(), E2 = FVector::CrossProduct(Dir, E1);
		const float LogLux = FMath::LogX(10.f, 2.54e-6f) - 0.4f * S[3];
		const float Mx = FMath::Max3(S[4], S[5], S[6]);
		const FColor C(uint8(FMath::Clamp(S[4] / Mx * 255.f, 0.f, 255.f)), uint8(FMath::Clamp(S[5] / Mx * 255.f, 0.f, 255.f)),
		               uint8(FMath::Clamp(S[6] / Mx * 255.f, 0.f, 255.f)), 255);
		const int32 B = V.Num();
		for (const FVector2D& K : Corner)
		{
			V.Add(Dir * StarPointsCm + (E1 * K.X + E2 * K.Y) * StarBakedHalfCm);
			Nrm.Add(Dir);
			UV0.Add(K);
			UV1.Add(FVector2D(LogLux, 0));
			Col.Add(C);
		}
		Tri.Append({B, B + 1, B + 2, B, B + 2, B + 3});
	}
	StarPoints->CreateMeshSection(0, V, Tri, Nrm, UV0, UV1, Empty, Empty, Col, Tan, false);
	StarCount = V.Num() / 4;
	if (UMaterialInterface* M = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_StarPoints")))
	{
		StarShade = UMaterialInstanceDynamic::Create(M, this);
		StarShade->SetScalarParameterValue("StarRadius", float(StarPointsCm));
		StarShade->SetScalarParameterValue("BakedHalf", float(StarBakedHalfCm));
		StarPoints->SetMaterial(0, StarShade);
	}
	UE_LOG(LogUniverse, Log, TEXT("Stars: %d from the catalog"), StarCount);
}

void AUniverse::LoadDeepSky()
{
	// Data/dso.json (py/prep_dso.py): per object the image's centre, east and north unit vectors (ecliptic J2000), the
	// tangents of its half field (gnomonic image, north up, east left as seen from inside), the illuminance its light
	// gives at the Sun (lux) and the image's mean luminance in texture units. The material spreads that light over the
	// image: L = E · Y_texel / (mean Y · W·H · Ω_centre texel · cos³θ), the gnomonic texel shrinking off-centre.
	FString Text;
	TSharedPtr<FJsonObject> R;
	const TSharedPtr<FJsonObject>* Objs = nullptr;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/dso.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), R) || !R.IsValid() || !R->TryGetObjectField(TEXT("objects"), Objs))
		return;
	UMaterialInterface* Look = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_DeepSky"));
	if (!Look) return;
	auto Vec = [](const TSharedPtr<FJsonObject>& O, const TCHAR* Key)
	{
		const TArray<TSharedPtr<FJsonValue>>* A;
		return O->TryGetArrayField(Key, A) && A->Num() == 3 ? Astro::ToUnreal(FVector((*A)[0]->AsNumber(), (*A)[1]->AsNumber(), (*A)[2]->AsNumber())) : FVector::ZeroVector;
	};
	constexpr double DeepSkyCm = 4.9e12;   // just inside the catalog stars' shell, beyond every body
	int32 Section = 0;
	for (const auto& KV : (*Objs)->Values)
	{
		const TSharedPtr<FJsonObject>* O;
		if (!KV.Value->TryGetObject(O)) continue;
		const FVector N = Vec(*O, TEXT("center")), East = Vec(*O, TEXT("east")), North = Vec(*O, TEXT("north"));
		double Tw = 0, Th = 0, Lux = 0, YMean = 0;
		FString Tex;
		if (N.IsNearlyZero() || !(*O)->TryGetNumberField(TEXT("tan_half_w"), Tw) || !(*O)->TryGetNumberField(TEXT("tan_half_h"), Th)
			|| !(*O)->TryGetNumberField(TEXT("lux"), Lux) || !(*O)->TryGetNumberField(TEXT("y_mean"), YMean) || !(*O)->TryGetStringField(TEXT("texture"), Tex))
			continue;
		UTexture* Image = LoadAsset<UTexture>(FString::Printf(TEXT("/Game/Universe/DeepSky/%s"), *Tex));
		if (!Image || YMean <= 0) continue;
		// corners: u to the right = west (−east), v down = south
		TArray<FVector> V, Nrm;
		TArray<FVector2D> UV0, Empty;
		TArray<FColor> Col;
		TArray<FProcMeshTangent> Tan;
		static const FVector2D Corner[4] = {{0, 0}, {1, 0}, {1, 1}, {0, 1}};
		for (const FVector2D& K : Corner)
		{
			V.Add((N + East * ((0.5 - K.X) * 2 * Tw) + North * ((0.5 - K.Y) * 2 * Th)) * DeepSkyCm);
			Nrm.Add(-N);
			UV0.Add(K);
			Col.Add(FColor::White);
		}
		DeepSky->CreateMeshSection(Section, V, {0, 1, 2, 0, 2, 3}, Nrm, UV0, Empty, Empty, Empty, Col, Tan, false);
		UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Look, this);
		const double OmegaTexel = (2 * Tw / Image->GetSurfaceWidth()) * (2 * Th / Image->GetSurfaceHeight());
		M->SetTextureParameterValue("Image", Image);
		M->SetScalarParameterValue("TanHalfW", float(Tw));
		M->SetScalarParameterValue("TanHalfH", float(Th));
		// L = Lux · Y / (YMean · W·H · Ωtexel): the scale is per unit texel value, before the cos³θ term
		M->SetScalarParameterValue("NitsPerUnit", float(Lux / (YMean * Image->GetSurfaceWidth() * Image->GetSurfaceHeight() * OmegaTexel)));
		DeepSky->SetMaterial(Section, M);
		DeepSkyShades.Add(M);
		DeepSkyNits.Add(Lux / (YMean * Image->GetSurfaceWidth() * Image->GetSurfaceHeight() * OmegaTexel));
		++Section;
	}
	UE_LOG(LogUniverse, Log, TEXT("Deep-sky objects: %d"), Section);
}

void AUniverse::LoadGalaxy()
{
	// Data/milkyway.json (py/prep_milkyway.py): the ecliptic → galactocentric rotation and the Sun's galactocentric place;
	// the volume itself is the material's texture.
	FString Text;
	TSharedPtr<FJsonObject> R;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/milkyway.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), R) || !R.IsValid())
		return;
	const TArray<TSharedPtr<FJsonValue>>* Rows;
	const TArray<TSharedPtr<FJsonValue>>* Sun;
	if (!R->TryGetArrayField(TEXT("ecliptic_to_galactocentric"), Rows) || Rows->Num() != 3 || !R->TryGetArrayField(TEXT("sun_kpc"), Sun) || Sun->Num() != 3)
		return;
	for (int32 I = 0; I < 3; ++I)
	{
		const TArray<TSharedPtr<FJsonValue>>& Row = (*Rows)[I]->AsArray();
		EclToGal[I] = FVector(Row[0]->AsNumber(), Row[1]->AsNumber(), Row[2]->AsNumber());
	}
	SunGalKpc = FVector((*Sun)[0]->AsNumber(), (*Sun)[1]->AsNumber(), (*Sun)[2]->AsNumber());
	double Mass = 0;
	if (R->TryGetNumberField(TEXT("sgra_mass_msun"), Mass) && Mass > 0) SgrARg = Mass * 1.476625;   // GM☉/c² = 1.476625 km
	const TSharedPtr<FJsonObject>* SkyObj;
	if (R->TryGetObjectField(TEXT("sky_mean"), SkyObj))
	{
		for (const TSharedPtr<FJsonValue>& V : (*SkyObj)->GetArrayField(TEXT("R_kpc"))) SkyR.Add(V->AsNumber());
		for (const TSharedPtr<FJsonValue>& V : (*SkyObj)->GetArrayField(TEXT("z_kpc"))) SkyZ.Add(V->AsNumber());
		for (const TSharedPtr<FJsonValue>& Row : (*SkyObj)->GetArrayField(TEXT("cd_m2")))
			for (const TSharedPtr<FJsonValue>& V : Row->AsArray()) SkyMean.Add(V->AsNumber());
		if (SkyMean.Num() != SkyR.Num() * SkyZ.Num()) SkyMean.Reset();
	}
	UMaterialInterface* Look = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_Galaxy"));
	UStaticMesh* Sphere = LoadAsset<UStaticMesh>(TEXT("/Game/Common/SM_Sphere_512"));
	if (!Look || !Sphere) return;
	GalaxyShade = UMaterialInstanceDynamic::Create(Look, this);
	for (int32 I = 0; I < 3; ++I)
	{
		GalaxyShade->SetVectorParameterValue(*FString::Printf(TEXT("Row%d"), I), FLinearColor(EclToGal[I].X, EclToGal[I].Y, EclToGal[I].Z, 0));
	}
	GalaxyShell->SetStaticMesh(Sphere);
	GalaxyShell->SetMaterial(0, GalaxyShade);
	GalaxyShell->SetWorldScale3D(FVector(5.8e12 / MeshRadius));   // between the catalog stars (5e12) and the sky map (6e12)
	bHasGalaxy = true;
	LoadBlackHole();
	UE_LOG(LogUniverse, Log, TEXT("Milky Way: Sun at %s kpc, centre %s km away"), *SunGalKpc.ToString(), *FString::Printf(TEXT("%.4g"), GalacticCentreKm().Size()));
}

FVector AUniverse::GalacticKpc(const FVector& Km) const
{
	const int32 Sun = Bodies.Find("sun");
	const FVector Rel = (Km - (PosKm.IsValidIndex(Sun) ? PosKm[Sun] : FVector::ZeroVector)) / KmPerKpc;
	return SunGalKpc + FVector(FVector::DotProduct(EclToGal[0], Rel), FVector::DotProduct(EclToGal[1], Rel), FVector::DotProduct(EclToGal[2], Rel));
}

FVector AUniverse::GalacticCentreKm() const
{
	return GalacticToKm(FVector::ZeroVector);
}

FVector AUniverse::GalacticToKm(const FVector& GalKpc) const
{
	// the inverse rotation is the transpose
	const FVector G = GalKpc - SunGalKpc;
	const FVector Ecl = EclToGal[0] * G.X + EclToGal[1] * G.Y + EclToGal[2] * G.Z;
	const int32 Sun = Bodies.Find("sun");
	return (PosKm.IsValidIndex(Sun) ? PosKm[Sun] : FVector::ZeroVector) + Ecl * KmPerKpc;
}

void AUniverse::LoadBlackHole()
{
	// Data/blackhole.json (py/prep_blackhole.py): S-star orbits, the NSC sky table; the flow model is baked into M_Galaxy.
	FString Text;
	TSharedPtr<FJsonObject> R;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/blackhole.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), R) || !R.IsValid())
		return;
	BhR0Pc = R->GetNumberField(TEXT("R0_pc"));
	const TArray<TSharedPtr<FJsonValue>>& M = R->GetArrayField(TEXT("sky_to_galactic"));
	for (int32 I = 0; I < 3; ++I)
	{
		const TArray<TSharedPtr<FJsonValue>>& Row = M[I]->AsArray();
		SkyToGal[I] = FVector(Row[0]->AsNumber(), Row[1]->AsNumber(), Row[2]->AsNumber());
	}
	auto Vec = [](const TSharedPtr<FJsonObject>& O, const TCHAR* K)
	{
		const TArray<TSharedPtr<FJsonValue>>& A = O->GetArrayField(K);
		return FVector(A[0]->AsNumber(), A[1]->AsNumber(), A[2]->AsNumber());
	};
	// a hole's flow calibration (per spin) and host-light table; the rest is filled by the caller
	auto ReadHole = [&](const TSharedPtr<FJsonObject>& Root, const TSharedPtr<FJsonObject>& Host, FHole& Ho)
	{
		const TSharedPtr<FJsonObject> F = Root->GetObjectField(TEXT("flow"));
		for (const TSharedPtr<FJsonValue>& V : F->GetArrayField(TEXT("spins")))
		{
			const TSharedPtr<FJsonObject>& O = V->AsObject();
			Ho.Spins.Add({O->GetNumberField(TEXT("spin")), O->GetNumberField(TEXT("gamma")), O->GetNumberField(TEXT("amp")),
				O->GetNumberField(TEXT("typical")), O->GetNumberField(TEXT("eht_peak"))});
		}
		const FVector Fc = Vec(F, TEXT("colour_visible")), Hc = Vec(Host, TEXT("colour"));
		Ho.FlowCol = FLinearColor(Fc.X, Fc.Y, Fc.Z);
		Ho.HostCol = FLinearColor(Hc.X, Hc.Y, Hc.Z);
		Ho.Axis = Vec(Root, TEXT("spin_galactic")).GetSafeNormal();
		for (const TSharedPtr<FJsonValue>& V : Host->GetArrayField(TEXT("r_pc"))) Ho.HostR.Add(V->AsNumber());
		Ho.HostDec = FMath::LogX(10.0, Ho.HostR.Last() / Ho.HostR[0]);
		for (const TSharedPtr<FJsonValue>& Row : Host->GetArrayField(TEXT("cd_m2")))
		{
			double Sum = 0;
			const TArray<TSharedPtr<FJsonValue>>& A = Row->AsArray();
			for (int32 I = 0; I < A.Num(); ++I) Sum += A[I]->AsNumber() * ((I == 0 || I == A.Num() - 1) ? 0.5 : 1.0);
			Ho.HostMean.Add(Sum / (A.Num() - 1));   // uniform in cos: the mean over the sphere
		}
	};
	Holes.SetNum(1);
	Holes[0].Name = TEXT("Sgr A*");
	Holes[0].BlurM = 3.902;   // 20 µas / θ_g (5.126 µas)
	ReadHole(R, R->GetObjectField(TEXT("nsc")), Holes[0]);
	const TSharedPtr<FJsonObject>* M87;
	if (R->TryGetObjectField(TEXT("m87"), M87))
	{
		FHole& Ho = Holes.AddDefaulted_GetRef();
		Ho.Name = TEXT("M87*");
		ReadHole(*M87, (*M87)->GetObjectField(TEXT("host")), Ho);
		Ho.GalKpc = Vec(*M87, TEXT("centre_galactocentric_kpc"));
		Ho.RgKm = (*M87)->GetNumberField(TEXT("rg_km"));
		Ho.BlurM = (*M87)->GetNumberField(TEXT("blur_M"));
		Ho.ExtentM = 20.0;
		Ho.GPow = (*M87)->GetObjectField(TEXT("flow"))->GetNumberField(TEXT("g_power_visible"));
	}
	for (const TSharedPtr<FJsonValue>& V : R->GetArrayField(TEXT("stars")))
	{
		const TSharedPtr<FJsonObject>& O = V->AsObject();
		const TArray<TSharedPtr<FJsonValue>>& C = O->GetArrayField(TEXT("rgb"));
		SStars.Add({O->GetStringField(TEXT("id")), O->GetNumberField(TEXT("a_arcsec")), O->GetNumberField(TEXT("e")),
			FMath::DegreesToRadians(O->GetNumberField(TEXT("i"))), FMath::DegreesToRadians(O->GetNumberField(TEXT("Omega"))),
			FMath::DegreesToRadians(O->GetNumberField(TEXT("omega"))), O->GetNumberField(TEXT("t_peri")), O->GetNumberField(TEXT("period_yr")),
			O->GetNumberField(TEXT("intensity_cd")), FLinearColor(C[0]->AsNumber(), C[1]->AsNumber(), C[2]->AsNumber())});
	}
	const TSharedPtr<FJsonObject>* NS;
	if (R->TryGetObjectField(TEXT("nsc_stars"), NS))
	{
		NscEpoch = (*NS)->GetNumberField(TEXT("epoch"));
		NscMu = (*NS)->GetNumberField(TEXT("mu_m3_yr2"));
		const double RgM = SgrARg * 1000.0;
		for (const TSharedPtr<FJsonValue>& V : (*NS)->GetArrayField(TEXT("stars")))
		{
			const TSharedPtr<FJsonObject>& O = V->AsObject();
			const FVector Rgb = Vec(O, TEXT("rgb"));
			const float Cd = float(O->GetNumberField(TEXT("intensity_cd")) / (RgM * RgM));   // cd per M²
			NscStars.Add({O->GetStringField(TEXT("name")), Vec(O, TEXT("pos_m")), Vec(O, TEXT("vel_m_yr")), O->GetBoolField(TEXT("kepler")),
				FLinearColor(Rgb.X * Cd, Rgb.Y * Cd, Rgb.Z * Cd), O->GetNumberField(TEXT("radius_m")),
				O->GetStringField(TEXT("z")) == TEXT("statistical")});
		}
	}
	Holes[0].Id = TEXT("sgra");
	Holes[0].bRadio = true;
	if (Holes.Num() > 1) { Holes[1].Id = TEXT("m87"); Holes[1].bRadio = true; }
	// the other holes (py/blackhole/holes.py)
	TSharedPtr<FJsonObject> HJ;
	if (FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/holes.json")))
		&& FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), HJ) && HJ.IsValid())
	{
		const TArray<TSharedPtr<FJsonValue>>& GS = HJ->GetArrayField(TEXT("galactocentric_to_galactic"));
		for (int32 I = 0; I < 3; ++I) GalToSky[I] = FVector(GS[I]->AsArray()[0]->AsNumber(), GS[I]->AsArray()[1]->AsNumber(), GS[I]->AsArray()[2]->AsNumber());
		for (const TSharedPtr<FJsonValue>& HV : HJ->GetArrayField(TEXT("holes")))
		{
			const TSharedPtr<FJsonObject>& O = HV->AsObject();
			FHole& Ho = Holes.AddDefaulted_GetRef();
			Ho.Id = O->GetStringField(TEXT("id"));
			Ho.Name = O->GetStringField(TEXT("name"));
			Ho.Title = O->GetStringField(TEXT("title_vi"));
			Ho.Note = O->GetStringField(TEXT("note_vi"));
			Ho.SpinNote = O->GetStringField(TEXT("spin_note_vi"));
			Ho.GalKpc = Vec(O, TEXT("galactocentric_kpc"));
			Ho.Axis = Vec(O, TEXT("axis_galactic")).GetSafeNormal();
			Ho.RgKm = O->GetNumberField(TEXT("rg_km"));
			Ho.BlurM = 1.0;
			Ho.HostDec = 7.0;            // no host light (HostCol 0); the companion loop runs out to 1e4 pc
			Ho.HostCol = FLinearColor::Black;
			Ho.FlowCol = FLinearColor::Black;
			Ho.bLocalSky = O->GetBoolField(TEXT("local_sky"));
			for (const TSharedPtr<FJsonValue>& V : O->GetArrayField(TEXT("spins"))) Ho.Spins.Add({V->AsNumber(), 0.0, 0.0, 0.0, 1.0});
			const TSharedPtr<FJsonObject> Dk = O->GetObjectField(TEXT("disc"));
			Ho.RealRate = Dk->GetNumberField(TEXT("real_rate"));
			Ho.RealRoutM = Dk->GetNumberField(TEXT("real_r_out_M"));
			Ho.CineRoutM = Dk->GetNumberField(TEXT("cine_r_out_M"));
			Ho.ExtentM = 36.0;
			const TSharedPtr<FJsonObject> Vw = O->GetObjectField(TEXT("view"));
			Ho.ViewDistM = Vw->GetNumberField(TEXT("dist_M"));
			Ho.ViewIncl = Vw->GetNumberField(TEXT("incl_deg"));
			const TArray<TSharedPtr<FJsonValue>>& SK = O->GetArrayField(TEXT("sky_to_galactic"));
			for (int32 I = 0; I < 3; ++I) Ho.SkyToGal[I] = FVector(SK[I]->AsArray()[0]->AsNumber(), SK[I]->AsArray()[1]->AsNumber(), SK[I]->AsArray()[2]->AsNumber());
			for (const TSharedPtr<FJsonValue>& SV : O->GetArrayField(TEXT("stars")))
			{
				const TSharedPtr<FJsonObject>& S = SV->AsObject();
				const FVector Rgb = Vec(S, TEXT("rgb"));
				const double Cd = S->GetNumberField(TEXT("cd_per_M2"));
				Ho.Comps.Add({S->GetStringField(TEXT("name")), S->GetNumberField(TEXT("a_M")), S->GetNumberField(TEXT("e")),
					FMath::DegreesToRadians(S->GetNumberField(TEXT("i_deg"))), FMath::DegreesToRadians(S->GetNumberField(TEXT("node_deg"))),
					FMath::DegreesToRadians(S->GetNumberField(TEXT("peri_deg"))), S->GetNumberField(TEXT("t_peri_yr")),
					S->GetNumberField(TEXT("period_yr")), S->GetNumberField(TEXT("radius_M")),
					FLinearColor(float(Rgb.X * Cd), float(Rgb.Y * Cd), float(Rgb.Z * Cd))});
			}
		}
		GalaxyShade->SetVectorParameterValue("GalToSky0", FLinearColor(GalToSky[0].X, GalToSky[0].Y, GalToSky[0].Z, 0));
		GalaxyShade->SetVectorParameterValue("GalToSky1", FLinearColor(GalToSky[1].X, GalToSky[1].Y, GalToSky[1].Z, 0));
		GalaxyShade->SetVectorParameterValue("GalToSky2", FLinearColor(GalToSky[2].X, GalToSky[2].Y, GalToSky[2].Z, 0));
	}
	// the thin disc: T scale at Eddington and meter key per hole and table spin (py/blackhole/thin_disc.py)
	TSharedPtr<FJsonObject> TD;
	if (FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/thindisc.json")))
		&& FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), TD) && TD.IsValid())
	{
		for (const auto& KV : TD->GetObjectField(TEXT("spins"))->Values) DiscSpins.Add(FCString::Atod(*KV.Key));
		DiscSpins.Sort();   // the shader's table order (ascending, as thin_disc.py writes it)
		for (const TSharedPtr<FJsonValue>& V : TD->GetArrayField(TEXT("rates"))) DiscRates.Add(V->AsNumber());
		const TSharedPtr<FJsonObject> Hs = TD->GetObjectField(TEXT("holes"));
		for (FHole& Ho : Holes)
		{
			const TArray<TSharedPtr<FJsonValue>>* A;
			if (Hs->TryGetArrayField(Ho.Id, A))
				for (const TSharedPtr<FJsonValue>& V : *A)
				{
					FHole::FDisc& Dc = Ho.Disc.AddDefaulted_GetRef();
					Dc.TStarEdd = V->AsObject()->GetNumberField(TEXT("T_star_edd_K"));
					for (const TSharedPtr<FJsonValue>& T : V->AsObject()->GetArrayField(TEXT("typical_cd_m2"))) Dc.Typical.Add(T->AsNumber());
				}
		}
	}
	UE_LOG(LogUniverse, Log, TEXT("Sgr A*: %d S-stars, %d nuclear-cluster stars, NSC sky %d radii; %d holes, thin disc %d spins × %d rates"), SStars.Num(),
		NscStars.Num(), Holes[0].HostR.Num(), Holes.Num(), DiscSpins.Num(), DiscRates.Num());
}

namespace
{
	// Two-body propagation by universal variables (Curtis, Orbital Mechanics, Alg. 3.3–3.4): r, v at t → r at t + Dt.
	double StumpffC(double Z) { return Z > 1e-8 ? (1 - FMath::Cos(FMath::Sqrt(Z))) / Z : Z < -1e-8 ? (FMath::Cosh(FMath::Sqrt(-Z)) - 1) / -Z : 0.5 - Z / 24; }
	double StumpffS(double Z)
	{
		if (Z > 1e-8) { const double Q = FMath::Sqrt(Z); return (Q - FMath::Sin(Q)) / (Q * Q * Q); }
		if (Z < -1e-8) { const double Q = FMath::Sqrt(-Z); return (FMath::Sinh(Q) - Q) / (Q * Q * Q); }
		return 1.0 / 6 - Z / 120;
	}
	FVector KeplerAfter(const FVector& R0, const FVector& V0, double Mu, double Dt)
	{
		const double r0 = R0.Size(), Vr0 = FVector::DotProduct(R0, V0) / r0, Alpha = 2.0 / r0 - V0.SizeSquared() / Mu, Sm = FMath::Sqrt(Mu);
		if (Alpha > 0) Dt = FMath::Fmod(Dt, 2 * UE_DOUBLE_PI / (Sm * Alpha * FMath::Sqrt(Alpha)));   // whole periods change nothing
		double X = Sm * FMath::Abs(Alpha) * Dt;
		for (int32 I = 0; I < 100; ++I)
		{
			const double Z = Alpha * X * X, Cz = StumpffC(Z), Sz = StumpffS(Z);
			const double F = r0 * Vr0 / Sm * X * X * Cz + (1 - Alpha * r0) * X * X * X * Sz + r0 * X - Sm * Dt;
			const double dF = r0 * Vr0 / Sm * X * (1 - Z * Sz) + (1 - Alpha * r0) * X * X * Cz + r0;
			const double dX = F / dF;
			X -= dX;
			if (FMath::Abs(dX) < 1e-12 * FMath::Max(1.0, FMath::Abs(X))) break;
		}
		const double Z = Alpha * X * X;
		return (1 - X * X / r0 * StumpffC(Z)) * R0 + (Dt - X * X * X / Sm * StumpffS(Z)) * V0;
	}
}

FVector AUniverse::NscStarRg(int32 I) const
{
	if (!NscStars.IsValidIndex(I)) return FVector::ZeroVector;
	const FNscStar& S = NscStars[I];
	const double Dt = 2000.0 + (JD - 2451545.0) / 365.25 - NscEpoch;
	return S.bKepler && NscMu > 0 ? KeplerAfter(S.P, S.V, NscMu, Dt) : S.P + S.V * Dt;
}

void AUniverse::UpdateNscStars()
{
	// positions on the current date into NscTex (row 0: position M + radius M, row 1: cd per M²), when the date moved:
	// the S-stars (their GRAVITY orbits; radius 0.7 M ≈ S2's 6 R_sun) first, then the cluster's bright stars
	// other holes: their companion stars (Data/holes.json) in the first columns
	const int32 NS = SStars.Num();
	const bool bSgr = ActiveHole == 0;
	const int32 N = bSgr ? NS + NscStars.Num() : (Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Comps.Num() : 0);
	if (!GalaxyShade) return;
	if (!NscTex)
	{
		int32 Wd = NS + NscStars.Num();
		for (const FHole& Ho : Holes) Wd = FMath::Max(Wd, Ho.Comps.Num());
		if (Wd == 0) return;
		NscTexW = Wd;
		NscTex = UTexture2D::CreateTransient(Wd, 2, PF_A32B32G32R32F);
		NscTex->Filter = TF_Nearest;
		NscTex->SRGB = false;
		NscTex->NeverStream = true;
		NscTex->UpdateResource();
		GalaxyShade->SetTextureParameterValue("NscTex", NscTex);
	}
	GalaxyShade->SetScalarParameterValue("NscN", float(N));
	const double Year = 2000.0 + (JD - 2451545.0) / 365.25;
	if (N == 0 || (FMath::Abs(Year - NscTexYear) < 1e-6 && NscTexHole == ActiveHole)) return;   // ~30 s: S2 moves < 0.04 M at periapsis
	NscTexYear = Year;
	NscTexHole = ActiveHole;
	float* Data = new float[N * 2 * 4];
	const double RgM = SgrARg * 1000.0;
	for (int32 I = 0; I < N; ++I)
	{
		const bool bS = bSgr && I < NS;
		FVector P;
		FLinearColor Col;
		double Rad;
		if (!bSgr)
		{
			const FHole::FComp& Cp = Holes[ActiveHole].Comps[I];
			P = CompRg(Holes[ActiveHole], Cp);
			Col = Cp.Col;
			Rad = Cp.Radius;
		}
		else
		{
			P = bS ? SStarRg(I) : NscStarRg(I - NS);
			Col = bS ? SStars[I].Rgb * float(SStars[I].Icd / (RgM * RgM)) : NscStars[I - NS].Col;
			Rad = bS ? 0.7 : NscStars[I - NS].Radius;
		}
		float* A = Data + I * 4;
		float* C = Data + (N + I) * 4;
		A[0] = float(P.X); A[1] = float(P.Y); A[2] = float(P.Z); A[3] = float(Rad);
		C[0] = Col.R; C[1] = Col.G; C[2] = Col.B; C[3] = 0.f;
	}
	// two rows of N texels in a texture NscTexW wide: row 1 starts at texel NscTexW
	float* Packed = new float[NscTexW * 2 * 4];
	FMemory::Memzero(Packed, NscTexW * 2 * 4 * sizeof(float));
	FMemory::Memcpy(Packed, Data, N * 4 * sizeof(float));
	FMemory::Memcpy(Packed + NscTexW * 4, Data + N * 4, N * 4 * sizeof(float));
	delete[] Data;
	Data = Packed;
	FUpdateTextureRegion2D* Region = new FUpdateTextureRegion2D(0, 0, 0, 0, NscTexW, 2);
	NscTex->UpdateTextureRegions(0, 1, Region, NscTexW * 16, 16, reinterpret_cast<uint8*>(Data),
		[](uint8* Src, const FUpdateTextureRegion2D* Rg) { delete[] reinterpret_cast<float*>(Src); delete Rg; });
}

FVector AUniverse::SStarRg(int32 I) const
{
	// Keplerian orbit (visual-binary convention, Thiele–Innes; research §A6) at the hole's distance R0 (1″ = R0 AU).
	// Light-travel time to Earth is ignored: positions are those Earth sees on the date.
	if (!SStars.IsValidIndex(I)) return FVector::ZeroVector;
	const FSStar& S = SStars[I];
	const double Year = 2000.0 + (JD - 2451545.0) / 365.25;
	const double Mn = FMath::Fmod(2.0 * UE_DOUBLE_PI * (Year - S.Tp) / S.P, 2.0 * UE_DOUBLE_PI);
	double Ea = S.E > 0.8 ? UE_DOUBLE_PI : Mn;
	for (int32 K = 0; K < 50; ++K) Ea -= (Ea - S.E * FMath::Sin(Ea) - Mn) / (1.0 - S.E * FMath::Cos(Ea));
	const double X = FMath::Cos(Ea) - S.E, Y = FMath::Sqrt(1.0 - S.E * S.E) * FMath::Sin(Ea);
	const double cw = FMath::Cos(S.Peri), sw = FMath::Sin(S.Peri), cO = FMath::Cos(S.Node), sO = FMath::Sin(S.Node), ci = FMath::Cos(S.Inc), si = FMath::Sin(S.Inc);
	const double North = S.A * ((cw * cO - sw * sO * ci) * X + (-sw * cO - cw * sO * ci) * Y);
	const double East = S.A * ((cw * sO + sw * cO * ci) * X + (-sw * sO + cw * cO * ci) * Y);
	const double Away = S.A * (sw * si * X + cw * si * Y);
	const FVector OnSky = FVector(East, North, Away) * (BhR0Pc * 1.495978707e8) / SgrARg;
	return FVector(FVector::DotProduct(SkyToGal[0], OnSky), FVector::DotProduct(SkyToGal[1], OnSky), FVector::DotProduct(SkyToGal[2], OnSky));
}

FVector AUniverse::CompRg(const FHole& Ho, const FHole::FComp& S) const
{
	// a companion's Kepler orbit about the hole (relative orbit, sky-plane elements as the S-stars; a in M), into the
	// galactocentric axes through the hole's sky frame (east, north, away from Earth)
	const double Year = 2000.0 + (JD - 2451545.0) / 365.25;
	const double Mn = FMath::Fmod(2.0 * UE_DOUBLE_PI * (Year - S.Tp) / S.P, 2.0 * UE_DOUBLE_PI);
	double Ea = S.E > 0.8 ? UE_DOUBLE_PI : Mn;
	for (int32 K = 0; K < 50; ++K) Ea -= (Ea - S.E * FMath::Sin(Ea) - Mn) / (1.0 - S.E * FMath::Cos(Ea));
	const double X = FMath::Cos(Ea) - S.E, Y = FMath::Sqrt(1.0 - S.E * S.E) * FMath::Sin(Ea);
	const double cw = FMath::Cos(S.Peri), sw = FMath::Sin(S.Peri), cO = FMath::Cos(S.Node), sO = FMath::Sin(S.Node), ci = FMath::Cos(S.Inc), si = FMath::Sin(S.Inc);
	const double North = S.A * ((cw * cO - sw * sO * ci) * X + (-sw * cO - cw * sO * ci) * Y);
	const double East = S.A * ((cw * sO + sw * cO * ci) * X + (-sw * sO + cw * cO * ci) * Y);
	const double Away = S.A * (sw * si * X + cw * si * Y);
	return Ho.SkyToGal[0] * East + Ho.SkyToGal[1] * North + Ho.SkyToGal[2] * Away;
}

int32 AUniverse::SStarIndex(const FString& Id) const
{
	return SStars.IndexOfByPredicate([&](const FSStar& S) { return S.Id == Id; });
}

double AUniverse::NscMeanNits() const
{
	if (!Holes.IsValidIndex(ActiveHole) || Holes[ActiveHole].HostR.Num() < 2) return 0;
	const TArray<double>& Rp = Holes[ActiveHole].HostR;
	const TArray<double>& Mn = Holes[ActiveHole].HostMean;
	const double Pc = FMath::Max(CameraFromHoleKm().Size() / KmPerKpc * 1000.0, Rp[0]);
	if (Pc >= Rp.Last()) return 0;
	int32 I = 0;
	while (I < Rp.Num() - 2 && Pc > Rp[I + 1]) ++I;
	const double F = FMath::Clamp(FMath::Loge(Pc / Rp[I]) / FMath::Loge(Rp[I + 1] / Rp[I]), 0.0, 1.0);
	return FMath::Exp(FMath::Lerp(FMath::Loge(Mn[I]), FMath::Loge(Mn[I + 1]), F)) * FMath::SmoothStep(0.0, 1.0, (Rp.Last() - Pc) / (0.5 * Rp.Last()));
}

double AUniverse::SkyMeanNits() const
{
	if (SkyMean.Num() == 0) return 0;
	const FVector G = GalacticKpc(CameraKm);
	const double Rc = FVector2D(G.X, G.Y).Size(), Zc = FMath::Abs(G.Z);
	if (Rc > SkyR.Last() || Zc > SkyZ.Last()) return 0;
	auto Cell = [](const TArray<double>& A, double X, double& F)
	{
		int32 I = 0;
		while (I < A.Num() - 2 && X > A[I + 1]) ++I;
		F = FMath::Clamp((X - A[I]) / (A[I + 1] - A[I]), 0.0, 1.0);
		return I;
	};
	double Fr, Fz;
	const int32 I = Cell(SkyR, Rc, Fr), J = Cell(SkyZ, Zc, Fz);
	const int32 N = SkyZ.Num();
	// interpolate the log: the sky changes by decades over a few kpc
	auto L = [&](int32 A, int32 B) { return FMath::Loge(FMath::Max(SkyMean[A * N + B], 1e-12)); };
	return FMath::Exp(FMath::Lerp(FMath::Lerp(L(I, J), L(I + 1, J), Fr), FMath::Lerp(L(I, J + 1), L(I + 1, J + 1), Fr), Fz));
}

void AUniverse::UpdateGalaxy()
{
	if (!bHasGalaxy) return;
	// From the Sun's neighbourhood the sky is the measured one (map, catalog, images, all with directions from the Sun);
	// farther out it is the model. Cross-fade over 30 pc – 1 kpc of distance from the Sun (log scale).
	const int32 Sun = Bodies.Find("sun");
	const double Pc = (CameraKm - (PosKm.IsValidIndex(Sun) ? PosKm[Sun] : FVector::ZeroVector)).Size() / KmPerKpc * 1000.0;
	GalaxyW = FMath::SmoothStep(0.0, 1.0, (FMath::LogX(10.0, FMath::Max(Pc, 1e-9)) - FMath::LogX(10.0, 30.0)) / (3.0 - FMath::LogX(10.0, 30.0)));
	// a hole within a few kpc of the Sun: the shell takes over with Earth's sky, bent (M_Galaxy LocalMix), from 1 pc of the
	// hole (where a stellar hole's Einstein ring is ~0.3″) to 0.01 pc
	double LocalMix = 0;
	if (Holes.IsValidIndex(ActiveHole) && Holes[ActiveHole].bLocalSky)
	{
		const double HolePc = CameraFromHoleKm().Size() / KmPerKpc * 1000.0;
		LocalMix = FMath::SmoothStep(0.0, 1.0, -FMath::LogX(10.0, FMath::Max(HolePc, 1e-12)) / 2.0);
		GalaxyW = FMath::Lerp(GalaxyW, 1.0, LocalMix);
	}
	GalaxyShell->SetVisibility(GalaxyW > 0);
	if (GalaxyW > 0)
	{
		const FVector C = GalacticKpc(CameraKm);
		GalaxyShade->SetVectorParameterValue("CamKpc", FLinearColor(C.X, C.Y, C.Z, 0));
		GalaxyShade->SetScalarParameterValue("Weight", float(GalaxyW));
		// the camera seen from the active hole, in its GM/c², galactocentric axes (double here: Sgr A* is 2.6e17 km
		// from the Sun, M87* 5.2e20 km)
		GalaxyShade->SetScalarParameterValue("LocalMix", float(LocalMix));
		const FVector Rel = CameraFromHoleKm() / HoleRgKm();
		const FVector G(FVector::DotProduct(EclToGal[0], Rel), FVector::DotProduct(EclToGal[1], Rel), FVector::DotProduct(EclToGal[2], Rel));
		GalaxyShade->SetVectorParameterValue("BH", FLinearColor(G.X, G.Y, G.Z, 0));
		GalaxyShade->SetScalarParameterValue("BHOn", 1.f);
		GalaxyShade->SetScalarParameterValue("FlowMode", float(FMath::Min(FlowMode, 2)));
		if (Holes.IsValidIndex(ActiveHole))
		{
			const FHole& Ho = Holes[ActiveHole];
			GalaxyShade->SetVectorParameterValue("HoleAxis", FLinearColor(Ho.Axis.X, Ho.Axis.Y, Ho.Axis.Z, 0));
			GalaxyShade->SetVectorParameterValue("FlowCol", Ho.FlowCol);
			GalaxyShade->SetVectorParameterValue("HostCol", Ho.HostCol);
			GalaxyShade->SetScalarParameterValue("FlowGPow", float(Ho.GPow));
			GalaxyShade->SetScalarParameterValue("HostDec", float(Ho.HostDec));
			GalaxyShade->SetScalarParameterValue("HoleRgPc", float(HoleRgKm() / KmPerKpc * 1000.0));
			GalaxyShade->SetScalarParameterValue("HostSel", float(FMath::Min(ActiveHole, 1)));
		}
		if (HoleSpins().IsValidIndex(SpinIndex))
		{
			const FFlowSpin& F = HoleSpins()[SpinIndex];
			// the thin disc is traced by the Kerr branch (μ and the disc's g) at the table's spin (a* = 0 runs at 0.001)
			const bool bDisc = DiscOn() && Holes[ActiveHole].Disc.IsValidIndex(DiscSel());
			GalaxyShade->SetScalarParameterValue("KerrA", float(bDisc ? DiscSpins[DiscSel()] : F.A));
			GalaxyShade->SetScalarParameterValue("DiscOn", bDisc ? 1.f : 0.f);
			if (bDisc)
			{
				GalaxyShade->SetScalarParameterValue("DiscT", float(Holes[ActiveHole].Disc[DiscSel()].TStarEdd * FMath::Pow(DiscRate(), 0.25)));
				GalaxyShade->SetScalarParameterValue("DiscSel", float(DiscSel()));
				GalaxyShade->SetScalarParameterValue("DiscRout", float(DiscRoutM()));
				// the streaks turn with the gas: time in GM/c³ of the hole; generations of Tau = 600 GM/c³, two staggered
				const double TM = (SimUtc - FDateTime(2000, 1, 1)).GetTotalSeconds() / (HoleRgKm() / 299792.458), Tau = 600.0;
				const double A1 = FMath::Fmod(TM, Tau), A2 = FMath::Fmod(TM + 0.5 * Tau, Tau);
				GalaxyShade->SetScalarParameterValue("DiscAge1", float(A1));
				GalaxyShade->SetScalarParameterValue("DiscAge2", float(A2));
				GalaxyShade->SetScalarParameterValue("DiscSeed1", float(FMath::Fmod(FMath::FloorToDouble(TM / Tau), 61.0)));
				GalaxyShade->SetScalarParameterValue("DiscSeed2", float(FMath::Fmod(FMath::FloorToDouble((TM + 0.5 * Tau) / Tau), 61.0) + 0.37));
				GalaxyShade->SetScalarParameterValue("DiscW1", float(FMath::Square(FMath::Sin(UE_DOUBLE_PI * A1 / Tau))));
				// a frame's exposure smears what turns more than ~0.3 rad in it (at the ISCO's neighbourhood, r = 6): a
				// stellar hole's disc at 1× time is a smooth blur, as a camera would see it; slow motion (,) brings it back
				const double Turn = bPaused ? 0.0 : FMath::Abs(TimeScale) * LastFrameSeconds / (HoleRgKm() / 299792.458) / FMath::Pow(6.0, 1.5);
				GalaxyShade->SetScalarParameterValue("DiscTex", bDiscStreaks ? float(1.0 / (1.0 + FMath::Square(Turn / 0.3))) : 0.f);
			}
			GalaxyShade->SetScalarParameterValue("FlowGamma", float(F.Gamma));
			GalaxyShade->SetScalarParameterValue("FlowAmp", float(F.Amp));
			GalaxyShade->SetScalarParameterValue("EhtRef", float(0.6 * F.EhtPeak));
		}
		UpdateNscStars();
	}
	const double Boost = SkyBoost();
	if (FMath::Abs(GalaxyW - GalaxyWShown) < 1e-4 && FMath::Abs(Boost / SkyBoostShown - 1.0) < 1e-3) return;
	GalaxyWShown = GalaxyW;
	SkyBoostShown = Boost;
	const float Near = float(1.0 - GalaxyW);
	if (SkyShade) SkyShade->SetScalarParameterValue("Nits", float(SkyNits * Boost) * Near);
	if (StarShade) StarShade->SetScalarParameterValue("Gain", float(Boost) * Near);
	for (int32 I = 0; I < DeepSkyShades.Num(); ++I) DeepSkyShades[I]->SetScalarParameterValue("NitsPerUnit", float(DeepSkyNits[I] * Boost) * Near);
	StarSphere->SetVisibility(Near > 0);
	StarPoints->SetVisibility(Near > 0);
	DeepSky->SetVisibility(Near > 0);
}

void AUniverse::LoadPhaseCurves()
{
	FString Text;
	TSharedPtr<FJsonObject> R;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/phase_curves.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), R) || !R.IsValid()) return;
	const TArray<TSharedPtr<FJsonValue>>* A;
	if (R->TryGetArrayField(TEXT("alpha_deg"), A)) for (const auto& V : *A) PhaseAlpha.Add(V->AsNumber());
	const TSharedPtr<FJsonObject>* Bs;
	if (R->TryGetObjectField(TEXT("bodies"), Bs))
		for (const auto& KV : (*Bs)->Values)
		{
			const TSharedPtr<FJsonObject>* O;
			const TArray<TSharedPtr<FJsonValue>>* D;
			if (!KV.Value->TryGetObject(O) || !(*O)->TryGetArrayField(TEXT("dmag"), D)) continue;
			TArray<double>& Out = PhaseDmag.Add(FName(*KV.Key));
			for (const auto& V : *D) Out.Add(V->AsNumber());
		}

	// one glare quad per body (the Sun has its own glare); updated each frame in Place
	TArray<FVector> V, Nrm;
	TArray<int32> Tri;
	TArray<FVector2D> UV0, UV1, Empty;
	TArray<FColor> Col;
	TArray<FProcMeshTangent> Tan;
	static const FVector2D Corner[4] = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};
	for (int32 I = 0; I < Bodies.Bodies().Num(); ++I)
	{
		if (Bodies.Bodies()[I].Kind == EBodyKind::Star || !BodyAlbedo.Contains(Bodies.Bodies()[I].Id)) continue;
		const int32 B = V.Num();
		for (const FVector2D& K : Corner)
		{
			V.Add(FVector(StarPointsCm, 0, 0));
			Nrm.Add(FVector::XAxisVector);
			UV0.Add(K);
			UV1.Add(FVector2D(-30, 0));
			Col.Add(FColor::White);
		}
		Tri.Append({B, B + 1, B + 2, B, B + 2, B + 3});
		BodyPointIndex.Add(I);
	}
	BodyPoints->CreateMeshSection(0, V, Tri, Nrm, UV0, UV1, Empty, Empty, Col, Tan, false);
	BodyPoints->SetMeshSectionVisible(0, true);
	if (UMaterialInterface* M = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_StarPoints")))
	{
		BodyGlareShade = UMaterialInstanceDynamic::Create(M, this);
		BodyGlareShade->SetScalarParameterValue("StarRadius", float(StarPointsCm));
		BodyGlareShade->SetScalarParameterValue("BakedHalf", float(StarBakedHalfCm));
		BodyGlareShade->SetScalarParameterValue("Core", 0.f);
		BodyGlareShade->SetScalarParameterValue("HalfPx", 0.f);
		BodyPoints->SetMaterial(0, BodyGlareShade);
	}
}

void AUniverse::LoadComets()
{
	FString Text;
	TSharedPtr<FJsonObject> R;
	const TSharedPtr<FJsonObject>* Cs = nullptr;
	if (!FFileHelper::LoadFileToString(Text, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/comets.json")))
		|| !FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), R) || !R.IsValid() || !R->TryGetObjectField(TEXT("comets"), Cs))
		return;
	UMaterialInterface* Look = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_CometBlob"));
	auto Rgb = [](const TSharedPtr<FJsonObject>& O, const TCHAR* Key, FLinearColor& C)
	{
		const TArray<TSharedPtr<FJsonValue>>* A;
		if (O->TryGetArrayField(Key, A) && A->Num() == 3) C = FLinearColor((*A)[0]->AsNumber(), (*A)[1]->AsNumber(), (*A)[2]->AsNumber());
	};
	for (const auto& KV : (*Cs)->Values)
	{
		const int32 I = Bodies.Find(FName(*KV.Key));
		const TSharedPtr<FJsonObject>* O;
		if (I == INDEX_NONE || !Bodies.Bodies()[I].bHasSmall || !KV.Value->TryGetObject(O) || !Look) continue;
		FCometParams P;
		P.bValid = (*O)->TryGetNumberField(TEXT("M1"), P.M1) && (*O)->TryGetNumberField(TEXT("K1"), P.K1);
		const TArray<TSharedPtr<FJsonValue>>* Segs;
		if ((*O)->TryGetArrayField(TEXT("segments"), Segs))
			for (const TSharedPtr<FJsonValue>& V : *Segs)
			{
				const TArray<TSharedPtr<FJsonValue>>& A = V->AsArray();
				if (A.Num() >= 5) P.Segments.Add({A[0]->AsNumber(), A[1]->AsNumber(), A[2]->AsNumber(), A[3]->AsNumber(), A[4]->AsNumber()});
			}
		(*O)->TryGetNumberField(TEXT("dust_fraction"), P.DustFrac);
		(*O)->TryGetNumberField(TEXT("ion_fraction"), P.IonFrac);
		(*O)->TryGetNumberField(TEXT("activity_r_au"), P.ActivityAU);
		(*O)->TryGetNumberField(TEXT("dust_age_days"), P.TauDays);
		(*O)->TryGetNumberField(TEXT("eject_km_s"), P.EjectKmS);
		(*O)->TryGetNumberField(TEXT("ion_length_km"), P.IonLengthKm);
		(*O)->TryGetNumberField(TEXT("coma_km"), P.ComaKm);
		(*O)->TryGetNumberField(TEXT("head_km"), P.HeadKm);
		Rgb(*O, TEXT("dust_rgb"), P.DustRgb);
		Rgb(*O, TEXT("ion_rgb"), P.IonRgb);
		Rgb(*O, TEXT("coma_rgb"), P.ComaRgb);
		if (!P.bValid) continue;
		UMaterialInstanceDynamic* M = UMaterialInstanceDynamic::Create(Look, this);
		CometMesh->SetMaterial(CometBody.Num(), M);
		CometShades.Add(M);
		CometBody.Add(I);
		CometPar.Add(P);
	}
	UE_LOG(LogUniverse, Log, TEXT("Comets with comae and tails: %d"), CometBody.Num());
	if (SodiumModel.Load(FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/sodium.json"))) && Look)
	{
		SodiumShade = UMaterialInstanceDynamic::Create(Look, this);
		double Gain = 0;
		if (FParse::Value(FCommandLine::Get(), TEXT("Sodium="), Gain) && Gain > 0) { bSodium = true; SodiumGain = Gain; }
		else if (FParse::Param(FCommandLine::Get(), TEXT("Sodium"))) bSodium = true;
	}
	else UE_LOG(LogUniverse, Warning, TEXT("No Data/sodium.json: run python py/prep_sodium.py"));
	if (FParse::Param(FCommandLine::Get(), TEXT("Enhanced"))) bEnhancedColour = true;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoFill"))) bTerrainFill = false;
	FParse::Value(FCommandLine::Get(), TEXT("-SkyEV="), SkyEV);
	{ FString Mk; if (FParse::Value(FCommandLine::Get(), TEXT("-Markers="), Mk, false)) SetMarkers(Mk); }
	if (FParse::Param(FCommandLine::Get(), TEXT("Radar"))) bRadar = true;
	{ FString Cb; if (FParse::Value(FCommandLine::Get(), TEXT("-Cutaway="), Cb)) CutawayBody = FName(*Cb); }
	FParse::Value(FCommandLine::Get(), TEXT("-Fill="), TerrainFillFraction);
	FParse::Value(FCommandLine::Get(), TEXT("-Craters="), TerrainCraters);
}

void AUniverse::UpdateSodium()
{
	const int32 Mercury = Bodies.Find("mercury");
	if (!CometMesh || !SodiumShade || Mercury == INDEX_NONE) return;
	if (!bSodium)
	{
		if (bSodiumDrawn) { CometMesh->ClearMeshSection(SodiumSection); bSodiumDrawn = false; SodiumJD = -1e12; }
		return;
	}
	if (!bSodiumDrawn || FMath::Abs(JD - SodiumJD) > 0.02)
	{
		SodiumJD = JD;
		TArray<FCometParticle> Parts;
		const double T0 = FPlatformTime::Seconds();
		MercurySodium::Build(SodiumModel, JD, Parts);
		TArray<FVector> V, Nrm;
		TArray<int32> Tri;
		TArray<FVector2D> UV0, UV1, Empty;
		TArray<FColor> Col;
		TArray<FProcMeshTangent> Tan;
		static const FVector2D Corner[4] = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};
		double Sum = 0;
		for (const FCometParticle& Pt : Parts)
		{
			const double Cd = Pt.Candela * SodiumGain;
			if (Cd <= 0) continue;
			Sum += Pt.Candela;
			const FVector Off = Astro::ToUnreal(Pt.OffsetKm);
			const FColor Cl(255, uint8(Pt.Rgb.G / Pt.Rgb.R * 255.f), uint8(Pt.Rgb.B / Pt.Rgb.R * 255.f), 255);
			const int32 B = V.Num();
			for (const FVector2D& K : Corner)
			{
				V.Add(Off + FVector(0, K.X, K.Y)); Nrm.Add(FVector::UpVector); UV0.Add(K);
				UV1.Add(FVector2D(FMath::LogX(10.0, Cd), FMath::LogX(10.0, FMath::Max(Pt.SigmaKm, 1.0)))); Col.Add(Cl);
			}
			Tri.Append({B, B + 1, B + 2, B, B + 2, B + 3});
		}
		UE_LOG(LogUniverse, Log, TEXT("Sodium tail: %d blobs, %.3g cd true (x%.3g drawn), %.0f R side-on 1e6 km down-tail (observed 100-200 R near TAA 60), %.0f ms"),
			Parts.Num(), Sum, SodiumGain, MercurySodium::LastRayleighAt1e6, (FPlatformTime::Seconds() - T0) * 1e3);
		if (V.Num() == 0) { CometMesh->ClearMeshSection(SodiumSection); bSodiumDrawn = false; return; }
		for (const FVector& Far : {FVector(-6e12, -6e12, -6e12), FVector(6e12, 6e12, 6e12), FVector(6e12, 6e12, 6e12)})
		{
			V.Add(Far); Nrm.Add(FVector::UpVector); UV0.Add(FVector2D::ZeroVector); UV1.Add(FVector2D(-30, 1)); Col.Add(FColor::Black);
		}
		Tri.Append({V.Num() - 3, V.Num() - 2, V.Num() - 1});
		CometMesh->CreateMeshSection(SodiumSection, V, Tri, Nrm, UV0, UV1, Empty, Empty, Col, Tan, false);
		CometMesh->SetMaterial(SodiumSection, SodiumShade);
		bSodiumDrawn = true;
	}
	const FVector N = Astro::ToUnreal(PosKm[Mercury] - CameraKm);
	SodiumShade->SetVectorParameterValue("NucleusKm", FLinearColor(N.X, N.Y, N.Z, 0));
	SodiumShade->SetScalarParameterValue("NearKm", float(NearKm));
	if (PixelRadians > 0) SodiumShade->SetScalarParameterValue("PixelRadians", float(PixelRadians));
}

void AUniverse::UpdateComets()
{
	if (!CometMesh || CometBody.Num() == 0) return;
	const TArray<FBody>& List = Bodies.Bodies();
	if (FMath::Abs(JD - CometJD) > 0.02)
	{
		// rebuild the particles (positions relative to the nucleus, which barely change within half an hour)
		CometJD = JD;
		TArray<FCometParticle> Parts;
		static const FVector2D Corner[4] = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};
		for (int32 C = 0; C < CometBody.Num(); ++C)
		{
			Comets::Build(List[CometBody[C]].Small, CometPar[C], JD, Parts);
			TArray<FVector> V, Nrm;
			TArray<int32> Tri;
			TArray<FVector2D> UV0, UV1, Empty;
			TArray<FColor> Col;
			TArray<FProcMeshTangent> Tan;
			for (const FCometParticle& Pt : Parts)
			{
				if (Pt.Candela <= 0) continue;
				const FVector Off = Astro::ToUnreal(Pt.OffsetKm);
				const float Mx = FMath::Max3(Pt.Rgb.R, Pt.Rgb.G, Pt.Rgb.B);
				const FColor Cl(uint8(FMath::Clamp(Pt.Rgb.R / Mx * 255.f, 0.f, 255.f)), uint8(FMath::Clamp(Pt.Rgb.G / Mx * 255.f, 0.f, 255.f)),
				                uint8(FMath::Clamp(Pt.Rgb.B / Mx * 255.f, 0.f, 255.f)), 255);
				const int32 B = V.Num();
				for (const FVector2D& K : Corner)
				{
					V.Add(Off + FVector(0, K.X, K.Y));   // corners 1 km apart (degenerate triangles may be dropped); the shader resizes
					Nrm.Add(FVector::UpVector);
					UV0.Add(K);
					UV1.Add(FVector2D(FMath::LogX(10.0, Pt.Candela), FMath::LogX(10.0, FMath::Max(Pt.SigmaKm, 1.0))));   // UVs are half floats: logs
					Col.Add(Cl);
				}
				Tri.Append({B, B + 1, B + 2, B, B + 2, B + 3});
			}
			{
				double Sum = 0;
				for (const FCometParticle& Pt : Parts) Sum += Pt.Candela;
				UE_LOG(LogUniverse, Verbose, TEXT("Comet %s: %d blobs, %.3g cd in all (tail/head dust %.1f), r = %.3f AU"), *List[CometBody[C]].Id.ToString(), Parts.Num(), Sum, Comets::LastTailGain,
					Comets::Position(List[CometBody[C]].Small, JD).Size() / Astro::AU);
			}
			if (V.Num() == 0) { CometMesh->ClearMeshSection(C); continue; }
			// The vertices hold km offsets around the origin (the shader moves them): give the section bounds that enclose
			// the whole scaled space, or it is frustum-culled as a speck at the camera. A dark, degenerate triangle does it.
			for (const FVector& Far : {FVector(-6e12, -6e12, -6e12), FVector(6e12, 6e12, 6e12), FVector(6e12, 6e12, 6e12)})
			{
				V.Add(Far); Nrm.Add(FVector::UpVector); UV0.Add(FVector2D::ZeroVector); UV1.Add(FVector2D(-30, 1)); Col.Add(FColor::Black);
			}
			Tri.Append({V.Num() - 3, V.Num() - 2, V.Num() - 1});
			CometMesh->CreateMeshSection(C, V, Tri, Nrm, UV0, UV1, Empty, Empty, Col, Tan, false);
			CometMesh->SetMaterial(C, CometShades[C]);
		}
	}
	for (int32 C = 0; C < CometBody.Num(); ++C)
	{
		const FVector N = Astro::ToUnreal(PosKm[CometBody[C]] - CameraKm);
		CometShades[C]->SetVectorParameterValue("NucleusKm", FLinearColor(N.X, N.Y, N.Z, 0));
		CometShades[C]->SetScalarParameterValue("NearKm", float(NearKm));
		if (PixelRadians > 0) CometShades[C]->SetScalarParameterValue("PixelRadians", float(PixelRadians));
	}
}

double AUniverse::BodyLuxAtCamera(int32 I) const
{
	const TArray<FBody>& List = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	if (!PosKm.IsValidIndex(I) || !PosKm.IsValidIndex(Sun) || I == Sun) return 0;
	const double* P = BodyAlbedo.Find(List[I].Id);
	if (!P) return 0;
	const FVector ToSun = PosKm[Sun] - PosKm[I], ToCam = CameraKm - PosKm[I];
	const double D = ToCam.Size();
	if (D <= List[I].RadiusKm) return 0;
	const double Alpha = FMath::RadiansToDegrees(FMath::Acos(FMath::Clamp(FVector::DotProduct(ToSun.GetSafeNormal(), ToCam.GetSafeNormal()), -1.0, 1.0)));
	double Dmag = 0;
	if (const TArray<double>* Dm = PhaseDmag.Find(List[I].Id); Dm && Dm->Num() == PhaseAlpha.Num() && PhaseAlpha.Num() > 1)
	{
		int32 K = 1;
		while (K < PhaseAlpha.Num() - 1 && PhaseAlpha[K] < Alpha) ++K;
		const double T = FMath::Clamp((Alpha - PhaseAlpha[K - 1]) / FMath::Max(PhaseAlpha[K] - PhaseAlpha[K - 1], 1e-9), 0.0, 1.0);
		Dmag = FMath::Lerp((*Dm)[K - 1], (*Dm)[K], T);
	}
	else
	{
		// no curve: Lommel–Seeliger disc phase function
		const double A = FMath::DegreesToRadians(FMath::Max(Alpha, 1e-3));
		const double Phi = 1 - FMath::Sin(A / 2) * FMath::Tan(A / 2) * FMath::Loge(1 / FMath::Tan(A / 4));
		Dmag = -2.5 * FMath::LogX(10.0, FMath::Max(Phi, 1e-12));
	}
	const double Vis = SunVisibleFrom(PosKm[I], I);
	return *P * FMath::Pow(10.0, -0.4 * Dmag) * SunlightLux(I) * Vis * FMath::Square(List[I].RadiusKm / D);
}

void AUniverse::Place(const FVector& CamKm, int32 LitBody)
{
	CameraKm = CamKm;
	PlaceCraft();
	UpdateGalaxy();
	for (UMaterialInstanceDynamic* M : {StarShade.Get(), BodyGlareShade.Get()})
	{
		if (!M) continue;
		if (PixelRadians > 0) M->SetScalarParameterValue("PixelRadians", float(PixelRadians));
		M->SetScalarParameterValue("WhiteNits", float(WhiteNits));
		M->SetScalarParameterValue("GlareOn", bGlare ? 1.f : 0.f);
	}
	const TArray<FBody>& List = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	if (PosKm.Num() != List.Num() || !PosKm.IsValidIndex(Sun)) return;

	// The atmosphere goes to the nearest body that has one, if the camera is close enough to see it as more than a dot.
	int32 AtmoBody = INDEX_NONE;
	double AtmoD = TNumericLimits<double>::Max();
	for (int32 I = 0; I < Drawn_.Num(); ++I)
	{
		const double D = (PosKm[I] - CamKm).Size();
		if (Drawn_[I].Mesh && HasSkyAtmosphere(List[I]) && List[I].Id != CutawayBody && D <= NearKm && D < 40.0 * List[I].RadiusKm && D < AtmoD)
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
		Dr.Pole = Rot.GetAxisZ();
		// Below a pixel, draw one pixel wide and dim by the area factor: the total light (what the eye sees of a far planet,
		// or of the Sun from Neptune) stays true. Dr.Radius stays true for eclipses, labels and picking.
		double Grow = 1.0;
		const double Dist = Rel.Size();
		if (PixelRadians > 0 && Dist > B.RadiusKm)
		{
			const double Ang = FMath::Asin(B.RadiusKm / Dist), MinAng = MinDiscPixels * PixelRadians;
			if (Ang < MinAng) Grow = FMath::Tan(MinAng) / FMath::Tan(Ang);
		}
		Dr.Flux = float(1.0 / (Grow * Grow));
		const double R = Dr.Radius / MeshRadius * Grow;
		// SkyAtmosphere is a perfect sphere: bodies drawn with one stay round (their flattening is < 1 %, invisible).
		const double Flat = HasSkyAtmosphere(B) ? 0.0 : B.Flattening;
		Dr.Mesh->SetWorldTransform(FTransform(Rot, Dr.Location, FVector(R, R, R * (1.0 - Flat))));
		Dr.Mesh->SetVisibility(I != HiddenGlobe);
		if (Dr.Clouds)
		{
			const double RC = (B.RadiusKm + CloudTopKm) * S * CmPerKm / MeshRadius * Grow;
			Dr.Clouds->SetWorldTransform(FTransform(Rot, Dr.Location, FVector(RC, RC, RC * (1.0 - Flat))));
		}
		if (B.Kind == EBodyKind::Star && SunShade) SunShade->SetScalarParameterValue("Intensity", float(SunCenterLuminance * Dr.Flux));

		if (Dr.Ring)
		{
			const double RR = B.RingOuterKm * S * CmPerKm / MeshRadius * Grow;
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
		M->SetScalarParameterValue("FluxScale", Dr.Flux);
		M->SetVectorParameterValue("Pole", FLinearColor(Dr.Pole.X, Dr.Pole.Y, Dr.Pole.Z, 0));
		SetEclipses(M, I, SunDir, SunRadius);
		if (Dr.CloudShade)
		{
			Dr.CloudShade->SetScalarParameterValue("Irradiance", Lux);
			Dr.CloudShade->SetScalarParameterValue("FluxScale", Dr.Flux);
			Dr.CloudShade->SetScalarParameterValue("PhaseOn", bLit ? 0.f : 1.f);
			SetEclipses(Dr.CloudShade, I, SunDir, SunRadius);
		}
		if (Dr.RingShade)
		{
			Dr.RingShade->SetScalarParameterValue("Irradiance", Lux);
			Dr.RingShade->SetScalarParameterValue("FluxScale", Dr.Flux);
			SetEclipses(Dr.RingShade, I, SunDir, SunRadius);
			// the planet shades its own rings
			Dr.RingShade->SetVectorParameterValue("Occ0", FLinearColor(Dr.Location.X, Dr.Location.Y, Dr.Location.Z, Dr.Radius));
			Dr.RingShade->SetVectorParameterValue("OccAtmo", FLinearColor(0, 0, 0, 0));
			Dr.RingShade->SetScalarParameterValue("RingOuter", 0.f);
		}
	}

	DrawOrbits();
	DrawMarkers();
	UpdateCutaway();
	UpdateComets();
	UpdateSodium();

	// glare quads of the bodies: direction to each drawn body (true directions are kept by the scaled space), its light
	if (BodyPoints && BodyPointIndex.Num() > 0)
	{
		TArray<FVector> V, Nrm;
		TArray<FVector2D> UV0, UV1, Empty;
		TArray<FColor> Col;
		TArray<FProcMeshTangent> Tan;
		static const FVector2D Corner[4] = {{-1, -1}, {1, -1}, {1, 1}, {-1, 1}};
		for (const int32 I : BodyPointIndex)
		{
			const FVector Dir = Drawn_[I].Location.GetSafeNormal();
			const double E = bGlare ? BodyLuxAtCamera(I) : 0.0;
			const FVector A = FMath::Abs(Dir.Z) < 0.9 ? FVector::ZAxisVector : FVector::XAxisVector;
			const FVector E1 = FVector::CrossProduct(Dir, A).GetSafeNormal(), E2 = FVector::CrossProduct(Dir, E1);
			for (const FVector2D& K : Corner)
			{
				V.Add(Dir * StarPointsCm + (E1 * K.X + E2 * K.Y) * StarBakedHalfCm);
				Nrm.Add(Dir);
				UV0.Add(K);
				UV1.Add(FVector2D(E > 0 ? FMath::LogX(10.0, E) : -30.0, 0));
				Col.Add(FColor::White);
			}
		}
		BodyPoints->UpdateMeshSection(0, V, Nrm, UV0, UV1, Empty, Empty, Col, Tan);
	}

	// The Sun's glare in the eye: its illuminance at the camera (1/r²) times the part of its disc not hidden by a body.
	if (GlareShade)
	{
		const FVector ToSun = PosKm[Sun] - CamKm;
		const double D = ToSun.Size();
		const double Vis = bGlare && D > List[Sun].RadiusKm ? SunVisibleFrom(CamKm, INDEX_NONE) : 0.0;
		const double E = SolarLux1AU * FMath::Square(Astro::AU / D) * Vis;
		GlareLux = E;
		GlareDirEcl = ToSun / D;
		const FVector Dir = Astro::ToUnreal(ToSun / D);
		Glare->SetWorldLocation(FVector::ZeroVector);
		Glare->SetVisibility(E > 0);
		GlareShade->SetVectorParameterValue("SunDir", FLinearColor(Dir.X, Dir.Y, Dir.Z, 0));
		GlareShade->SetScalarParameterValue("SunRadius", float(FMath::Asin(FMath::Min(1.0, List[Sun].RadiusKm / D))));
		GlareShade->SetScalarParameterValue("Illuminance", float(E));
	}

	// The engine's sun light only shades the body under the atmosphere (or the focus): true direction and illuminance there,
	// and the Sun's true angular size as the light's source angle.
	const int32 Lit = AtmoBody != INDEX_NONE ? AtmoBody : LitBody;
	const FVector CraftKm = CraftKmOf(ActiveCraft);
	if (Crafts.IsValidIndex(ActiveCraft) && (CraftKm - CameraKm).Size() < 1e5)
	{
		// a spacecraft near the camera: sunlight where it is, dimmed by any body eclipsing the Sun from there
		const FVector FromSun = CraftKm - PosKm[Sun];
		const double R = FMath::Max(FromSun.Size(), List[Sun].RadiusKm) / Astro::AU;
		const FCraft& Cr = Crafts[ActiveCraft];
		// on the ground: below the horizon, through the atmosphere (CraftGroundLux), tinted as the light gets there
		const bool bOnGround = Cr.Place == ECraftPlace::Surface && PosKm.IsValidIndex(Cr.Body);
		const double Lux = bOnGround ? CraftGroundLux(ActiveCraft) : SolarLux1AU / (R * R) * SunVisibleFrom(CraftKm, INDEX_NONE);
		const FLinearColor Tint = bOnGround ? CraftLightTint(ActiveCraft) : FLinearColor::White;
		SunLight->SetLightColor(Tint);
		SunLight->SetWorldRotation(Astro::ToUnreal(FromSun).GetSafeNormal().Rotation());
		SunLight->SetIntensity(float(Lux / FMath::Max(Tint.GetLuminance(), 0.05f)));
		SunLight->SetLightSourceAngle(float(2.0 * FMath::RadiansToDegrees(FMath::Atan(List[Sun].RadiusKm / FromSun.Size()))));
	}
	else if (PosKm.IsValidIndex(Lit) && Lit != Sun)
	{
		const FVector FromSun = PosKm[Lit] - PosKm[Sun];
		SunLight->SetLightColor(FLinearColor::White);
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

double AUniverse::SunVisibleFrom(const FVector& P, int32 Exclude, double* OutRed) const
{
	const TArray<FBody>& List = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	if (OutRed) *OutRed = 0;
	if (!PosKm.IsValidIndex(Sun)) return 1;
	const FVector ToSun = PosKm[Sun] - P;
	const double DSun = ToSun.Size();
	if (DSun <= List[Sun].RadiusKm) return 1;
	const FVector L = ToSun / DSun;
	const double As = FMath::Asin(List[Sun].RadiusKm / DSun);
	double Vis = 1, Red = 0;
	for (int32 J = 0; J < Drawn_.Num(); ++J)
	{
		if (J == Exclude || J == Sun || !Drawn_[J].Mesh) continue;
		const FVector D = PosKm[J] - P;
		const double Dist = D.Size();
		if (Dist <= List[J].RadiusKm || Dist >= DSun) continue;
		const FVector Dn = D / Dist;
		const double C = FVector::DotProduct(Dn, L);
		if (C <= 0) continue;
		const double Th = FMath::Atan2(FVector::CrossProduct(Dn, L).Size(), C);
		const double Ao = FMath::Asin(List[J].RadiusKm / Dist);
		if (Th >= As + Ao) continue;
		const double V = DiscVisible(Th, As, Ao);
		if (List[J].Id == FName("earth") && V < 1)
		{
			// light refracted into the umbra, reddened: 1e-4 of sunlight on the axis to 1e-3 at the edge (luminance ≈ 1.08×)
			const double Edge = FMath::Clamp(Th / FMath::Max(Ao - As, 1e-6), 0.0, 1.0);
			Red += (1 - V) * FMath::Lerp(1e-4, 1e-3, Edge * Edge) * 1.077;
		}
		Vis *= V;
	}
	if (OutRed) *OutRed = Red;
	return Vis;
}

double AUniverse::GlareAt(const FVector& Dir) const
{
	// CIE 146:2002 general disability glare equation (point source; M_Glare also integrates over the Sun's disc)
	if (GlareLux <= 0) return 0;
	const double T = FMath::Max(FMath::RadiansToDegrees(FMath::Acos(FMath::Clamp(FVector::DotProduct(Dir.GetSafeNormal(), GlareDirEcl), -1.0, 1.0))), 0.1);
	const double AgeK = 1.0 + FMath::Pow(GlareAge / 62.5, 4.0);
	const double F = 10.0 / (T * T * T) + (5.0 / (T * T) + 0.1 * GlarePigment / T) * AgeK + 0.0025 * GlarePigment;
	return GlareLux * F * FMath::Clamp((100.0 - T) / 10.0, 0.0, 1.0);
}

double AUniverse::GlareFrameMean(const FVector& Look, double HalfFovX, double Aspect) const
{
	// Mean veiling luminance over a 16:9 frame, as an averaging meter sees it. The glare's core (within 2° of the Sun)
	// holds most of its light and is far finer than any sampling grid: it enters as its integral (computed once) when the
	// Sun is in frame; the rest is sampled on a 32 × 18 grid.
	if (GlareLux <= 0) return 0;
	constexpr double CoreDeg = 2.0;
	static double CoreIntegral = -1, CoreAge = -1, CorePig = -1;
	if (CoreAge != GlareAge || CorePig != GlarePigment)
	{
		const double AgeK = 1.0 + FMath::Pow(GlareAge / 62.5, 4.0);
		double I = 0;
		constexpr int32 Steps = 2000;
		for (int32 K = 0; K < Steps; ++K)
		{
			const double T = (K + 0.5) / Steps * CoreDeg, Td = FMath::Max(T, 0.1);
			I += 2 * UE_DOUBLE_PI * FMath::Sin(FMath::DegreesToRadians(T)) * FMath::DegreesToRadians(CoreDeg / Steps)
				* (10.0 / (Td * Td * Td) + (5.0 / (Td * Td) + 0.1 * GlarePigment / Td) * AgeK + 0.0025 * GlarePigment);
		}
		CoreIntegral = I;
		CoreAge = GlareAge;
		CorePig = GlarePigment;
	}
	FVector Right = FVector::CrossProduct(Look, FVector::ZAxisVector);
	if (Right.SizeSquared() < 1e-6) Right = FVector::CrossProduct(Look, FVector::XAxisVector);
	Right.Normalize();
	const FVector Up = FVector::CrossProduct(Right, Look);
	const double Tx = FMath::Tan(HalfFovX), Ty = Tx / Aspect;
	double Tail = 0;
	constexpr int32 NX = 32, NY = 18;
	for (int32 I = 0; I < NX; ++I)
		for (int32 J = 0; J < NY; ++J)
		{
			const FVector D = (Look + Right * (Tx * ((I + 0.5) / NX * 2 - 1)) + Up * (Ty * ((J + 0.5) / NY * 2 - 1))).GetSafeNormal();
			if (FMath::RadiansToDegrees(FMath::Acos(FMath::Clamp(FVector::DotProduct(D, GlareDirEcl), -1.0, 1.0))) >= CoreDeg) Tail += GlareAt(D);
		}
	Tail /= NX * NY;
	double Core = 0;
	const double Z = FVector::DotProduct(GlareDirEcl, Look);
	if (Z > 0)
	{
		const double X = FMath::Abs(FVector::DotProduct(GlareDirEcl, Right) / Z), Y = FMath::Abs(FVector::DotProduct(GlareDirEcl, Up) / Z);
		const double M = FMath::Tan(FMath::DegreesToRadians(CoreDeg));
		const double W = FMath::Clamp((Tx - X) / (2 * M) + 0.5, 0.0, 1.0) * FMath::Clamp((Ty - Y) / (2 * M) + 0.5, 0.0, 1.0);
		Core = W * GlareLux * CoreIntegral / (4 * Tx * Ty);   // the frame's solid angle in the tangent plane
	}
	return Tail + Core;
}

double AUniverse::EarthNightAt(const FMatrix& BodyToEcl, const FVector& NormalEcl) const
{
	const FVector G = BodyToEcl.InverseTransformVector(NormalEcl).GetSafeNormal();   // body-fixed: x → 0°/0°, y → 90°E, z → north
	const double Lat = FMath::Asin(FMath::Clamp(G.Z, -1.0, 1.0)), Lon = FMath::Atan2(G.Y, G.X);
	const int32 Col = FMath::Clamp(FMath::FloorToInt32((Lon + UE_DOUBLE_PI) / (2 * UE_DOUBLE_PI) * GridW), 0, GridW - 1);
	const int32 Row = FMath::Clamp(FMath::FloorToInt32((UE_DOUBLE_HALF_PI - Lat) / UE_DOUBLE_PI * GridH), 0, GridH - 1);
	return EarthNight[Row * GridW + Col];
}

double AUniverse::MeterLux(int32 Body, const FVector& Cam, const FVector& Look, double HalfFov, double* OutNightKey) const
{
	if (OutNightKey) *OutNightKey = 0;
	const TArray<FBody>& List = Bodies.Bodies();
	const int32 Sun = Bodies.Find("sun");
	if (!PosKm.IsValidIndex(Body) || !PosKm.IsValidIndex(Sun)) return SolarLux1AU;
	const FBody& B = List[Body];
	const FVector C = PosKm[Body];
	const double R = B.RadiusKm;
	const double Lux = SunlightLux(Body);
	auto Hit = [&](const FVector& D, TArray<FVector, TInlineAllocator<64>>& Out)
	{
		const FVector Oc = Cam - C;
		const double Bq = FVector::DotProduct(Oc, D), Disc = Bq * Bq - (Oc.SizeSquared() - R * R);
		if (Disc < 0) return;
		const double T = -Bq - FMath::Sqrt(Disc);
		if (T > 0) Out.Add((Oc + D * T) / R);
	};
	auto Basis = [](const FVector& F, FVector& A, FVector& Bv)
	{
		A = FVector::CrossProduct(F, FVector::ZAxisVector);
		if (A.SizeSquared() < 1e-6) A = FVector::CrossProduct(F, FVector::XAxisVector);
		A.Normalize();
		Bv = FVector::CrossProduct(A, F);
	};
	// rays through the middle of a 16:9 frame (60 % of its width and height)...
	TArray<FVector, TInlineAllocator<64>> Normals;
	FVector Right, Up;
	Basis(Look, Right, Up);
	const double T = FMath::Tan(HalfFov) * 0.6;
	for (int32 I = 0; I < 9; ++I)
		for (int32 J = 0; J < 5; ++J)
			Hit((Look + Right * (T * (I / 4.0 - 1)) + Up * (T * 0.5625 * (J / 2.0 - 1))).GetSafeNormal(), Normals);
	// ...or, when the body is small in frame, over its disc
	if (Normals.Num() < 6)
	{
		Normals.Reset();
		const FVector U = (C - Cam).GetSafeNormal();
		const double Tb = FMath::Tan(FMath::Asin(FMath::Min(1.0, R / FMath::Max((C - Cam).Size(), R)))) * 0.98;
		FVector A, Bv;
		Basis(U, A, Bv);
		for (int32 X = -3; X <= 3; ++X)
			for (int32 Y = -3; Y <= 3; ++Y)
				if (X * X + Y * Y <= 12) Hit((U + (A * X + Bv * Y) * (Tb / 3.5)).GetSafeNormal(), Normals);
	}
	if (Normals.Num() == 0) return Lux * 2.0 / 3.0;
	const bool bLights = B.Id == FName("earth") && EarthNight.Num() == GridW * GridH;
	const FMatrix M = bLights ? Bodies.Orientation(Body, JD, PosKm) : FMatrix::Identity;
	// Sunlit parts are averaged. City lights are sparse points on black: an average would bury them and blow them out,
	// so like a night photographer the meter keys on the brightest light it sees (per 2° cell of the night map).
	double Sum = 0, NightKey = 0;
	for (const FVector& N : Normals)
	{
		const FVector P = C + N * R;
		const double Mu0 = FVector::DotProduct(N, (PosKm[Sun] - P).GetSafeNormal());
		double E = 0;
		if (Mu0 > 0 && Lux > 0)
		{
			double Red;
			const double V = SunVisibleFrom(P, Body, &Red);
			E = Lux * Mu0 * (V + Red);
		}
		if (bLights)
		{
			// city lights (cd/m²) as the illuminance that would make an 18 % grey card that bright: E = π L / 0.18
			const double K = FMath::Clamp((0.05 - Mu0) / 0.2, 0.0, 1.0);
			if (K > 0) NightKey = FMath::Max(NightKey, EarthNightAt(M, N) * K);
		}
		Sum += E;
	}
	if (OutNightKey) *OutNightKey = NightKey;
	return Sum / Normals.Num();
}

void AUniverse::DrawOrbits()
{
	OrbitLines->Flush();
	TArray<FBatchedLine> Lines;
	if (!bShowOrbits) return;
	const TArray<FBody>& List = Bodies.Bodies();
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

void AUniverse::SetMarkers(const FString& Spec)
{
	if (Spec == MarkerSpec) return;
	MarkerSpec = Spec;
	Markers.Reset();
	TArray<FString> Parts;
	Spec.ParseIntoArray(Parts, TEXT(";"));
	for (const FString& P : Parts)
	{
		FString B, What;
		if (!P.TrimStartAndEnd().Split(TEXT(":"), &B, &What)) continue;
		FMarker M;
		if (B == TEXT("craft"))
		{
			// craft:<id>:trail@<jd0> (its Sun-centred path from jd0 to now) | craft:<id>:dot@<jd> (where it was then)
			FString Id, Rest;
			if (!What.Split(TEXT(":"), &Id, &Rest)) continue;
			M.Craft = CraftIndex(Id);
			if (M.Craft == INDEX_NONE) { UE_LOG(LogUniverse, Warning, TEXT("Marker: no craft %s"), *Id); continue; }
			FString K2, A2;
			Rest.Split(TEXT("@"), &K2, &A2);
			M.Kind = K2 == TEXT("trail") ? 4 : 5;
			M.LonDeg = FCString::Atod(*A2);   // the date (JD)
			M.Body = Bodies.Find("sun");
			Markers.Add(M);
			continue;
		}
		M.Body = Bodies.Find(FName(*B));
		if (M.Body == INDEX_NONE) { UE_LOG(LogUniverse, Warning, TEXT("Marker: no body %s"), *B); continue; }
		FString Kind = What, Args;
		What.Split(TEXT("@"), &Kind, &Args);
		if (Kind == TEXT("axis")) M.Kind = 0;
		else if (Kind == TEXT("stake")) M.Kind = 1;
		else if (Kind == TEXT("equator")) M.Kind = 2;
		else if (Kind == TEXT("field")) M.Kind = 3;
		else { UE_LOG(LogUniverse, Warning, TEXT("Marker: unknown %s"), *Kind); continue; }
		FString Lon = Args, Lat;
		if (Args.Split(TEXT(","), &Lon, &Lat)) M.LatDeg = FCString::Atod(*Lat);
		M.LonDeg = FCString::Atod(*Lon);
		Markers.Add(M);
	}
	UE_LOG(LogUniverse, Display, TEXT("Markers: %d from \"%s\""), Markers.Num(), *Spec);
}

void AUniverse::DrawMarkers()
{
	if (MarkerMeshes.Num() == 0)
	{
		if (Markers.Num() == 0) return;
		UStaticMesh* Cyl = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
		UMaterialInterface* Mat = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_Marker"));
		if (!Cyl || !Mat) { UE_LOG(LogUniverse, Warning, TEXT("Markers: no cylinder / M_Marker (run py/build_markers.py)")); Markers.Reset(); return; }
		const FLinearColor Cols[6] = {FLinearColor(0.7f, 0.85f, 1.0f), FLinearColor(1.0f, 0.05f, 0.02f), FLinearColor(1.0f, 0.7f, 0.25f), FLinearColor(0.25f, 0.75f, 1.0f),
			FLinearColor(1.0f, 0.72f, 0.3f), FLinearColor(1.0f, 1.0f, 1.0f)};
		UStaticMesh* Ball = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Sphere.Sphere"));
		for (int32 K = 0; K < 6; ++K)
		{
			UInstancedStaticMeshComponent* Ism = NewObject<UInstancedStaticMeshComponent>(this);
			Ism->SetupAttachment(GetRootComponent());
			Ism->SetStaticMesh(K == 5 && Ball ? Ball : Cyl);
			Ism->SetCastShadow(false);
			Ism->SetCollisionEnabled(ECollisionEnabled::NoCollision);
			Ism->SetMobility(EComponentMobility::Movable);
			UMaterialInstanceDynamic* Mi = UMaterialInstanceDynamic::Create(Mat, this);
			Mi->SetVectorParameterValue("Colour", Cols[K]);
			Ism->SetMaterial(0, Mi);
			Ism->RegisterComponent();
			MarkerMeshes.Add(Ism);
			MarkerShades.Add(Mi);
		}
	}
	TArray<TArray<FTransform>> Xf;
	Xf.SetNum(6);
	for (const FMarker& M : Markers)
	{
		if (M.Kind >= 4)
		{
			// a probe's path round the Sun (Horizons), drawn up to now; a dot where it was at a date, once that date is past
			const int32 SunI = Bodies.Find("sun");
			if (!PosKm.IsValidIndex(SunI)) continue;
			auto PxAt = [&](const FVector& Sc) { return FMath::Max(PixelRadians, 2e-4) * Sc.Size(); };
			if (M.Kind == 5)
			{
				FVector Rel;
				if (JD < M.LonDeg || !CraftHelioKm(M.Craft, M.LonDeg, Rel)) continue;
				const FVector P = ToScene(PosKm[SunI] + Rel);
				const double W = 9.0 * PxAt(P);
				Xf[5].Add(FTransform(FQuat::Identity, P, FVector(W / 100.0)));
				continue;
			}
			const double J1 = JD;
			const int32 N = 1200;
			FVector Prev;
			bool bHave = false;
			for (int32 K = 0; K <= N; ++K)
			{
				const double Jk = FMath::Lerp(M.LonDeg, J1, double(K) / N);
				FVector Rel;
				if (Jk > J1 || !CraftHelioKm(M.Craft, Jk, Rel)) { bHave = false; continue; }
				const FVector P = ToScene(PosKm[SunI] + Rel);
				if (bHave)
				{
					const FVector D = P - Prev;
					Xf[4].Add(FTransform(FRotationMatrix::MakeFromZ(D.GetSafeNormal()).ToQuat(), (P + Prev) * 0.5,
						FVector(2.0 * PxAt(P) / 100.0, 2.0 * PxAt(P) / 100.0, D.Size() / 100.0)));
				}
				Prev = P;
				bHave = true;
			}
			continue;
		}
		// in the scene as drawn (distances are compressed far away: work from the body's drawn centre and radius)
		if (!PosKm.IsValidIndex(M.Body) || !Drawn_.IsValidIndex(M.Body) || !Drawn_[M.Body].Mesh) continue;
		const FVector C = Drawn_[M.Body].Location;
		const double R = Drawn_[M.Body].Radius;
		const FMatrix O = Bodies.Orientation(M.Body, JD, PosKm);
		auto Dir = [&](const FVector& Geo) { return Astro::ToUnreal(FVector(O.TransformVector(Geo))).GetSafeNormal(); };
		// a few pixels thick at the body's distance (the engine cylinder: 100 cm tall, 100 cm across, centred)
		const double Px = FMath::Max(PixelRadians, 2e-4) * FMath::Max(C.Size() - R, R * 0.05);
		auto Seg = [&](int32 K, const FVector& A, const FVector& B, double W)
		{
			const FVector D = B - A;
			Xf[K].Add(FTransform(FRotationMatrix::MakeFromZ(D.GetSafeNormal()).ToQuat(), (A + B) * 0.5,
				FVector(W * Px / 100.0, W * Px / 100.0, D.Size() / 100.0)));
		};
		if (M.Kind == 0)
		{
			const FVector Pole = Dir(FVector::ZAxisVector);
			Seg(0, C + Pole * R * 0.98, C + Pole * R * 1.5, 3.0);
			Seg(0, C - Pole * R * 0.98, C - Pole * R * 1.5, 3.0);
		}
		else if (M.Kind == 1)
		{
			const double La = M.LatDeg * Astro::Deg, Lo = M.LonDeg * Astro::Deg;
			const FVector G = Dir(FVector(FMath::Cos(La) * FMath::Cos(Lo), FMath::Cos(La) * FMath::Sin(Lo), FMath::Sin(La)));
			Seg(1, C + G * R * 0.98, C + G * R * 1.35, 6.0);
		}
		else if (M.Kind == 3)
		{
			// illustrative magnetosphere: dipole lines r = L cos²λ about the spin axis (Mercury's field is aligned with it
			// within a degree, centred ~0.2 R north: Anderson et al. 2011), squeezed on the day side and drawn out into a tail
			// on the night side. Shape only, not a field model.
			const FVector Z = Dir(FVector::ZAxisVector);
			const int32 SunI = Bodies.Find("sun");
			FVector Xs = Astro::ToUnreal(PosKm[SunI] - PosKm[M.Body]).GetSafeNormal();
			Xs = (Xs - Z * FVector::DotProduct(Xs, Z)).GetSafeNormal();
			const FVector Ys = FVector::CrossProduct(Z, Xs);
			const double Off = Bodies.Bodies()[M.Body].Id == FName("mercury") ? 0.2 : 0.0;
			for (double Phi : {0.0, 60.0, 120.0, 180.0, 240.0, 300.0})
				for (double L : {1.35, 1.7, 2.2})
				{
					const double Lm = FMath::Acos(FMath::Sqrt(FMath::Min(1.0, 1.0 / L)));
					FVector Prev = FVector::ZeroVector;
					bool bHave = false;
					for (int32 K = 0; K <= 90; ++K)
					{
						const double Lat = -Lm * 1.2 + 2.4 * Lm * K / 90.0;
						const double Rr = L * FMath::Square(FMath::Cos(Lat));
						const double Ph = FMath::DegreesToRadians(Phi);
						FVector Q(Rr * FMath::Cos(Lat) * FMath::Cos(Ph), Rr * FMath::Cos(Lat) * FMath::Sin(Ph), Rr * FMath::Sin(Lat) + Off);
						if (Q.X > 0) Q.X *= 0.72;
						else Q.X *= 1.0 + 1.6 * FMath::Square(FMath::Max(Rr - 1.0, 0.0));
						const bool bOut = Q.Size() > 1.01;
						const FVector P = C + (Xs * Q.X + Ys * Q.Y + Z * Q.Z) * R;
						if (bOut && bHave) Seg(3, Prev, P, 1.6);
						Prev = P;
						bHave = bOut;
					}
				}
		}
		else
		{
			const FVector X = Dir(FVector::XAxisVector), Y = Dir(FVector::YAxisVector);
			FVector Prev = C + X * R * 1.003;
			for (int32 K = 1; K <= 240; ++K)
			{
				const double A = K * 2.0 * PI / 240;
				const FVector P = C + (X * FMath::Cos(A) + Y * FMath::Sin(A)) * R * 1.003;
				Seg(2, Prev, P, 2.0);
				Prev = P;
			}
		}
	}
	for (int32 K = 0; K < MarkerMeshes.Num(); ++K)
	{
		MarkerMeshes[K]->ClearInstances();
		if (Xf[K].Num()) MarkerMeshes[K]->AddInstances(Xf[K], false, true);
		MarkerShades[K]->SetScalarParameterValue("Nits", float(FMath::Max(WhiteNits, 1e-3) * 0.9));   // brightest channel ~ white: a red stake reads red
	}
}

void AUniverse::UpdateCutaway()
{
	const int32 Want = CutawayBody.IsNone() ? INDEX_NONE : Bodies.Find(CutawayBody);
	if (CutShown != INDEX_NONE && CutShown != Want && Drawn_.IsValidIndex(CutShown))
	{
		if (Drawn_[CutShown].Shade) Drawn_[CutShown].Shade->SetScalarParameterValue("CutOn", 0.f);
		if (Drawn_[CutShown].Clouds) Drawn_[CutShown].Clouds->SetVisibility(true);
	}
	CutShown = Want;
	if (Want == INDEX_NONE || !Drawn_.IsValidIndex(Want) || !Drawn_[Want].Mesh || !Drawn_[Want].Shade)
	{
		if (CutCaps) CutCaps->SetVisibility(false);
		return;
	}
	if (!CutCaps)
	{
		CutCaps = NewObject<UProceduralMeshComponent>(this);
		CutCaps->SetupAttachment(GetRootComponent());
		CutCaps->SetCastShadow(false);
		CutCaps->SetCollisionEnabled(ECollisionEnabled::NoCollision);
		CutCaps->bUseAsyncCooking = false;
		CutCaps->RegisterComponent();
		if (UMaterialInterface* M = LoadAsset<UMaterialInterface>(TEXT("/Game/Universe/Materials/M_CutCap")))
		{
			CutShade = UMaterialInstanceDynamic::Create(M, this);
			CutCaps->SetMaterial(0, CutShade);
		}
		else UE_LOG(LogUniverse, Warning, TEXT("Cutaway: no M_CutCap (run py/build_markers.py)"));
	}
	const FDrawn& Dr = Drawn_[Want];
	// layers, outer radius as a fraction of the body's, outer → inner (models: Mercury Hauck et al. 2013 / NASA ~85 %
	// core, inner-core size model-dependent; Earth PREM). Colours are illustrative.
	struct FLayer { double R; FLinearColor Col; };
	const FLinearColor Crust(0.22f, 0.20f, 0.19f), Mantle(0.42f, 0.17f, 0.07f), Outer(1.0f, 0.36f, 0.04f), Inner(1.0f, 0.70f, 0.28f);
	TArray<FLayer> Lay;
	const FName Id = Bodies.Bodies()[Want].Id;
	if (Id == FName("earth")) Lay = {{1.0, Crust}, {0.995, Mantle}, {0.546, Outer}, {0.192, Inner}};
	else if (Id == FName("mercury")) Lay = {{1.0, Crust}, {0.985, Mantle}, {0.85, Outer}, {0.42, Inner}};
	else Lay = {{1.0, Crust}, {0.99, Mantle}, {0.5, Outer}};
	const FVector Pole = Dr.Pole.GetSafeNormal();
	FVector V = (-Dr.Location).GetSafeNormal();
	FVector Vh = (V - Pole * FVector::DotProduct(V, Pole)).GetSafeNormal();
	if (Vh.IsNearlyZero()) Vh = FVector::CrossProduct(Pole, FVector::RightVector).GetSafeNormal();
	const FVector S = FVector::CrossProduct(Pole, Vh).GetSafeNormal();
	const FVector A = (Vh + S).GetSafeNormal(), B = (Vh - S).GetSafeNormal();
	const FQuat Q = Dr.Mesh->GetComponentQuat();
	const FVector Al = Q.UnrotateVector(A), Bl = Q.UnrotateVector(B);
	Dr.Shade->SetVectorParameterValue("CutA", FLinearColor(Al.X, Al.Y, Al.Z, 1));
	Dr.Shade->SetVectorParameterValue("CutB", FLinearColor(Bl.X, Bl.Y, Bl.Z, 0));
	Dr.Shade->SetScalarParameterValue("CutOn", 1.f);
	if (Dr.Clouds) Dr.Clouds->SetVisibility(false);
	// two half discs: in plane ⟂A spanned by Pole and B (facing +A), in plane ⟂B spanned by Pole and A (facing +B)
	TArray<FVector> Vt, Nrm;
	TArray<int32> Tri;
	TArray<FLinearColor> Col;
	constexpr int32 Seg = 96;
	const double R = Dr.Radius * 0.999;
	for (int32 Cap = 0; Cap < 2; ++Cap)
	{
		const FVector In = Cap == 0 ? B : A, Face = Cap == 0 ? A : B;
		for (int32 L = 0; L < Lay.Num(); ++L)
		{
			const double R0 = Lay[L].R * R, R1 = (L + 1 < Lay.Num() ? Lay[L + 1].R : 0.0) * R;
			const FLinearColor C0 = Lay[L].Col, C1 = Lay[L].Col * 1.12f;   // a little brighter inwards
			const int32 Base = Vt.Num();
			for (int32 K = 0; K <= Seg; ++K)
			{
				const double T = PI * K / Seg;
				const FVector D = Pole * FMath::Cos(T) + In * FMath::Sin(T);
				Vt.Add(Dr.Location + D * R0); Col.Add(C0); Nrm.Add(Face);
				Vt.Add(Dr.Location + D * R1); Col.Add(C1); Nrm.Add(Face);
			}
			for (int32 K = 0; K < Seg; ++K)
			{
				const int32 I0 = Base + 2 * K;
				Tri.Append({I0, I0 + 2, I0 + 1, I0 + 1, I0 + 2, I0 + 3});
			}
		}
	}
	TArray<FVector2D> Uv;
	TArray<FProcMeshTangent> Tan;
	TArray<FColor> Empty;
	CutCaps->CreateMeshSection_LinearColor(0, Vt, Tri, Nrm, Uv, Col, Tan, false);
	if (CutShade)
	{
		const int32 Sun = Bodies.Find("sun");
		const FVector ToSun = Astro::ToUnreal(PosKm[Sun] - PosKm[Want]).GetSafeNormal();
		CutShade->SetScalarParameterValue("Nits", float(FMath::Max(WhiteNits, 1e-3) * 0.6));
		CutShade->SetVectorParameterValue("SunDir", FLinearColor(ToSun.X, ToSun.Y, ToSun.Z, 0));
	}
	CutCaps->SetVisibility(true);
}

bool AUniverse::Drawn(int32 Body, FVector& OutLocation, double& OutRadius) const
{
	if (!Drawn_.IsValidIndex(Body) || !Drawn_[Body].Mesh) return false;
	OutLocation = Drawn_[Body].Location;
	OutRadius = Drawn_[Body].Radius;
	return true;
}
