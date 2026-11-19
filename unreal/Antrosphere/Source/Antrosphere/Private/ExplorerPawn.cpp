#include "ExplorerPawn.h"
#include "AstroMath.h"
#include "Universe.h"
#include "Camera/CameraComponent.h"
#include "Components/InputComponent.h"
#include "EngineUtils.h"
#include "Engine/Engine.h"
#include "Engine/GameViewportClient.h"
#include "GameFramework/PlayerController.h"
#include "HighResScreenshot.h"
#include "Misc/CommandLine.h"
#include "UnrealClient.h"

namespace
{
	// Time steps for , and . (simulated seconds per real second).
	const double Rates[] = {-31557600, -2592000, -604800, -86400, -3600, -60, -1, 0, 1, 60, 3600, 86400, 604800, 2592000, 31557600};
	constexpr double FlySeconds = 4.0;
	double Ease(double T) { return T * T * T * (T * (T * 6 - 15) + 10); }   // smootherstep
}

AExplorerPawn::AExplorerPawn()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	RootComponent = Camera;
	Camera->SetFieldOfView(50.f);
	// Physical exposure fixed at a sunlit scene (ISO 100, 1/250 s, f/16 ≈ EV 16): night sides stay dark, as in space.
	FPostProcessSettings& PP = Camera->PostProcessSettings;
	PP.bOverride_AutoExposureMethod = true;  PP.AutoExposureMethod = AEM_Manual;
	PP.bOverride_AutoExposureApplyPhysicalCameraExposure = true; PP.AutoExposureApplyPhysicalCameraExposure = true;
	PP.bOverride_CameraISO = true;           PP.CameraISO = 100;
	PP.bOverride_CameraShutterSpeed = true;  PP.CameraShutterSpeed = 250;
	PP.bOverride_DepthOfFieldFstop = true;   PP.DepthOfFieldFstop = 16;
	PP.bOverride_AutoExposureBias = true;    PP.AutoExposureBias = 0.f;
	PP.bOverride_BloomIntensity = true;      PP.BloomIntensity = 0.35f;
	PP.bOverride_VignetteIntensity = true;   PP.VignetteIntensity = 0.2f;
	PP.bOverride_MotionBlurAmount = true;    PP.MotionBlurAmount = 0.f;
	PP.bOverride_LensFlareIntensity = true;  PP.LensFlareIntensity = 0.f;
}

void AExplorerPawn::BeginPlay()
{
	Super::BeginPlay();
	for (TActorIterator<AUniverse> It(GetWorld()); It; ++It) { Universe = *It; break; }
	if (!Universe) Universe = GetWorld()->SpawnActor<AUniverse>();
	AddTickPrerequisiteActor(Universe);
	FString List;
	if (FParse::Value(FCommandLine::Get(), TEXT("Tour="), List, false)) List.ParseIntoArray(Tour, TEXT(","));
	FParse::Value(FCommandLine::Get(), TEXT("ShotDir="), ShotDir);
	FParse::Value(FCommandLine::Get(), TEXT("EV100="), FixedEV100);
	float Fov;
	if (FParse::Value(FCommandLine::Get(), TEXT("Fov="), Fov)) Camera->SetFieldOfView(Fov);   // horizontal, degrees
	FString Date;
	if (FParse::Value(FCommandLine::Get(), TEXT("Date="), Date))
	{
		FDateTime T;
		if (FDateTime::ParseIso8601(*Date, T)) { Universe->SimUtc = T; Universe->bPaused = true; }
	}
}

void AExplorerPawn::View(int32 Body)
{
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Body)) return;
	FlyTo(Body);
	FlyT = 1.0;
	double V;
	if (FParse::Value(FCommandLine::Get(), TEXT("Yaw="), V)) Yaw = TargetYaw = V;
	if (FParse::Value(FCommandLine::Get(), TEXT("Pitch="), V)) Pitch = TargetPitch = V;
	if (FParse::Value(FCommandLine::Get(), TEXT("Dist="), V)) Distance = TargetDistance = V * Universe->Catalog().Bodies()[Body].RadiusKm;
	if (FParse::Value(FCommandLine::Get(), TEXT("EV="), V)) UserEV = V;
	FString Toward;
	const bool bToward = FParse::Value(FCommandLine::Get(), TEXT("Toward="), Toward);
	const bool bAway = !bToward && FParse::Value(FCommandLine::Get(), TEXT("Away="), Toward);
	if (bToward || bAway)
	{
		// look at the body from the side that faces another one (e.g. Earth from the Moon's direction: where its shadow falls),
		// or from the opposite side (-Away=sun: the night side, the Sun behind the body)
		const int32 T = Universe->Catalog().Find(FName(*Toward));
		if (Universe->PositionsKm().IsValidIndex(T))
		{
			const FVector D = (Universe->PositionsKm()[T] - Universe->PositionsKm()[Body]).GetSafeNormal() * (bAway ? -1.0 : 1.0);
			Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
			Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(D.Z));
		}
	}
	FString Over;
	if (FParse::Value(FCommandLine::Get(), TEXT("Over="), Over, false))
	{
		TArray<FString> P;
		Over.ParseIntoArray(P, TEXT(","));
		if (P.Num() == 2)
		{
			const double La = FCString::Atod(*P[0]) * Astro::Deg, Lo = FCString::Atod(*P[1]) * Astro::Deg;
			const FVector G(FMath::Cos(La) * FMath::Cos(Lo), FMath::Cos(La) * FMath::Sin(Lo), FMath::Sin(La));
			const FVector D = Universe->Catalog().Orientation(Body, Universe->JulianDate(), Universe->PositionsKm()).TransformVector(G).GetSafeNormal();
			Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
			Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(D.Z));
			const FVector S = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - Universe->PositionsKm()[Body]).GetSafeNormal();
			UE_LOG(LogTemp, Log, TEXT("Over %s: JD %.5f dir %s, sun elevation %.1f deg"), *Over, Universe->JulianDate(), *D.ToString(),
				FMath::RadiansToDegrees(FMath::Asin(FVector::DotProduct(D, S))));
		}
	}
	FString Sky;
	if (FParse::Value(FCommandLine::Get(), TEXT("Sky="), Sky, false))
	{
		// look along a sky direction (RA°, Dec° J2000) past the body: the camera sits on the body's far side from it
		TArray<FString> P;
		Sky.ParseIntoArray(P, TEXT(","));
		if (P.Num() == 2)
		{
			const double A = FCString::Atod(*P[0]) * Astro::Deg, De = FCString::Atod(*P[1]) * Astro::Deg, Ob = 23.4392911 * Astro::Deg;
			const FVector Eq(FMath::Cos(De) * FMath::Cos(A), FMath::Cos(De) * FMath::Sin(A), FMath::Sin(De));
			const FVector Ecl(Eq.X, Eq.Y * FMath::Cos(Ob) + Eq.Z * FMath::Sin(Ob), -Eq.Y * FMath::Sin(Ob) + Eq.Z * FMath::Cos(Ob));
			const FVector D = -Ecl.GetSafeNormal();   // the orbit offset is in ecliptic km, like -Toward
			Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
			Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(D.Z));
		}
	}
	if (FParse::Value(FCommandLine::Get(), TEXT("YawOff="), V)) Yaw = TargetYaw = Yaw + V;
	if (FParse::Value(FCommandLine::Get(), TEXT("PitchOff="), V)) Pitch = TargetPitch = Pitch + V;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoOrbits"))) Universe->bShowOrbits = false;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoGlare"))) Universe->bGlare = false;
	FString Flow;
	if (FParse::Value(FCommandLine::Get(), TEXT("Flow="), Flow)) Universe->FlowMode = Flow == TEXT("off") ? 0 : Flow == TEXT("eht") ? 2 : 1;
}

void AExplorerPawn::TourTick(float DeltaSeconds)
{
	if (Tour.Num() == 0) return;
	TourClock += DeltaSeconds;
	if (TourStep < 0 || (bShotRequested && TourClock > 1.0))
	{
		if (++TourStep >= Tour.Num())
		{
			FGenericPlatformMisc::RequestExit(false);
			Tour.Reset();
			return;
		}
		if (Tour[TourStep] == TEXT("milkyway")) ViewGalaxy();
		else View(Universe->Catalog().Find(FName(*Tour[TourStep])));
		MeteredEV = 1e9;   // re-meter at once for the new subject
		TourClock = 0;
		bShotRequested = false;
	}
	else if (!bShotRequested && TourClock > 6.0)
	{
		FScreenshotRequest::RequestScreenshot(FPaths::Combine(ShotDir.IsEmpty() ? FPaths::ProjectSavedDir() / TEXT("Tour") : ShotDir, Tour[TourStep] + TEXT(".png")), false, false);
		bShotRequested = true;
		TourClock = 0;
	}
}

void AExplorerPawn::PossessedBy(AController* NewController)
{
	Super::PossessedBy(NewController);
	if (APlayerController* PC = Cast<APlayerController>(NewController))
	{
		PC->bShowMouseCursor = true;
		PC->bEnableClickEvents = true;
		FInputModeGameAndUI Mode;
		Mode.SetHideCursorDuringCapture(false);
		PC->SetInputMode(Mode);
	}
}

double AExplorerPawn::FramingDistance(int32 Body) const
{
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Body)) return 20000;
	const FBody& B = Universe->Catalog().Bodies()[Body];
	return B.RadiusKm * (B.RingOuterKm > 0 ? 7.0 : 3.6);
}

double AExplorerPawn::Altitude() const
{
	if (bGalaxy && Universe) return (CamKm - Universe->GalacticCentreKm()).Size();
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Focus)) return 0;
	return (CamKm - Universe->PositionsKm()[Focus]).Size() - Universe->Catalog().Bodies()[Focus].RadiusKm;
}

FVector AExplorerPawn::OrbitOffsetKm() const
{
	const double Y = Yaw * Astro::Deg, P = Pitch * Astro::Deg;
	return FVector(FMath::Cos(P) * FMath::Cos(Y), FMath::Cos(P) * FMath::Sin(Y), FMath::Sin(P)) * Distance;
}

void AExplorerPawn::Tick(float DeltaSeconds)
{
	Super::Tick(DeltaSeconds);
	if (!Universe || Universe->PositionsKm().Num() == 0) return;
	if (Focus == INDEX_NONE)
	{
		Focus = Universe->Catalog().Find("earth");
		Distance = TargetDistance = FramingDistance(Focus);
		const FVector ToSun = -Universe->PositionsKm()[Focus].GetSafeNormal();
		Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(ToSun.Y, ToSun.X)) - 35;
	}
	TourTick(DeltaSeconds);
	if (!Universe->PositionsKm().IsValidIndex(Focus)) return;
	const FBody& B = Universe->Catalog().Bodies()[Focus];
	const double K = 1.0 - FMath::Exp(-10.0 * DeltaSeconds);
	Yaw += (TargetYaw - Yaw) * K;
	Pitch += (TargetPitch - Pitch) * K;
	// zoom in log space so it feels the same at 100 km and at 1 AU; around the Galaxy from 4 GM/c² of Sgr A* to 3 Mpc
	TargetDistance = bGalaxy ? FMath::Clamp(TargetDistance, 4.0 * Universe->SgrARgKm(), 3000.0 * AUniverse::KmPerKpc)
		: FMath::Clamp(TargetDistance, B.RadiusKm * 1.0015 + 0.05, 2.0e10);
	Distance = FMath::Exp(FMath::Loge(Distance) + (FMath::Loge(TargetDistance) - FMath::Loge(Distance)) * K);

	const FVector FocusKm = bGalaxy ? Universe->GalacticCentreKm() : Universe->PositionsKm()[Focus];
	const FVector OrbitKm = FocusKm + OrbitOffsetKm();
	const FVector OrbitLook = (FocusKm - OrbitKm).GetSafeNormal();
	if (FlyT < 1.0)
	{
		FlyT = FMath::Min(1.0, FlyT + DeltaSeconds / FlySeconds);
		const double E = Ease(FlyT);
		// Travel in log-distance from the target so the last approach slows down instead of crashing in.
		const double D0 = (FlyFromKm - FocusKm).Size(), D1 = Distance;
		const FVector Dir = ((FlyFromKm - FocusKm).GetSafeNormal() * (1 - E) + (OrbitKm - FocusKm).GetSafeNormal() * E).GetSafeNormal();
		CamKm = FocusKm + Dir * FMath::Exp(FMath::Lerp(FMath::Loge(FMath::Max(D0, 1.0)), FMath::Loge(D1), E));
		const double LookE = Ease(FMath::Min(1.0, FlyT * 2.5));   // turn towards the target first, then travel
		LookDir = (FlyFromLook * (1 - LookE) + (FocusKm - CamKm).GetSafeNormal() * LookE).GetSafeNormal();
	}
	else
	{
		CamKm = OrbitKm;
		LookDir = OrbitLook;
	}
	Universe->HighlightOrbit = Focus;
	if (GEngine && GEngine->GameViewport)
	{
		FVector2D Size;
		GEngine->GameViewport->GetViewportSize(Size);
		if (Size.X > 0) Universe->PixelRadians = 2.0 * FMath::Tan(FMath::DegreesToRadians(Camera->FieldOfView) / 2) / Size.X;
	}
	Universe->Place(CamKm, Focus);
	UpdateExposure(DeltaSeconds);
	SetActorLocation(FVector::ZeroVector);
	SetActorRotation(Astro::ToUnreal(LookDir).Rotation());
}

void AExplorerPawn::UpdateExposure(float DeltaSeconds)
{
	// A photographer's meter. The camera is fixed at ISO 100, 1/250 s, f/16 (EV100 = log2(16²·250) ≈ 15.97, "sunny 16"),
	// right for a sunlit subject at 1 AU seen face-on. The meter reads the light falling on the focused body where the
	// frame looks at it (sunlight · cos incidence, eclipses, Earth's city lights) and opens up by log2 of how much dimmer
	// that is: +6.5 EV at Saturn, ~+11 EV for the Moon in Earth's umbra, ~+20 EV for cities at night. With nothing lit it
	// opens down to the night sky. For the Sun itself it stops down to the photosphere, like a solar filter.
	// Everything else in frame keeps its true brightness relative to the subject, so faint stars stay invisible beside a
	// sunlit planet, as in real photographs, unless the user opens up with ].
	constexpr double BaseEV = 15.966;
	const TArray<FBody>& L = Universe->Catalog().Bodies();
	double Target = BaseEV;
	const double HalfFov = FMath::DegreesToRadians(Camera->FieldOfView) / 2;
	const double Floor = UE_DOUBLE_PI * Universe->SkyLuminance / 0.18;   // the night sky as an 18 % grey card
	const double Glare = Universe->bGlare ? UE_DOUBLE_PI * Universe->GlareFrameMean(LookDir, HalfFov, 16.0 / 9.0) / 0.18 : 0.0;
	if (L[Focus].Kind == EBodyKind::Star)
	{
		// Near the Sun (disc wider than 8°): stop down to the photosphere, disc centre just under white
		// (L_white ≈ 1.2 · 2^EV100 cd/m²) so limb darkening and granulation show. From afar the Sun is a blinding point:
		// meter the frame like the eye, on its glare. Blend in between (2°–8° angular radius).
		const double R = FMath::Asin(FMath::Min(1.0, L[Focus].RadiusKm / FMath::Max((CamKm - Universe->PositionsKm()[Focus]).Size(), 1.0)));
		const double Filter = FMath::Log2(Universe->SunCenterLuminance / 1.2) + 1.0;
		const double Eye = BaseEV + FMath::Log2(FMath::Max(Glare, Floor) / (Universe->SolarLux1AU * 2.0 / 3.0));
		Target = FMath::Lerp(Eye, Filter, FMath::Clamp((FMath::RadiansToDegrees(R) - 2.0) / 6.0, 0.0, 1.0));
	}
	else
	{
		// the Sun's glare veils the frame like any other light: with the Sun in or near the frame the meter stops down for it
		double NightKey = 0;
		const double Lux = Universe->MeterLux(Focus, CamKm, LookDir, HalfFov, &NightKey) + Glare;
		Target = BaseEV + FMath::Log2(FMath::Max(Lux, Floor) / (Universe->SolarLux1AU * 2.0 / 3.0));   // face-on full disc: mean cos = 2/3
		// city lights: the brightest one in view a stop over white, as in night photographs from the ISS (≈ EV100 −2)
		if (NightKey > 0) Target = FMath::Max(Target, FMath::Log2(NightKey / 1.2) - 1.0);
	}
	if (Universe->GalaxyWeight() > 0)
	{
		// the Galaxy from outside: keyed so the inner disc (~21 mag/arcsec², 4e-4 cd/m²) sits in the mid-tones and the
		// bulge (15.8 face-on) burns out a little, as in a galaxy photograph. 0.005 cd/m² is white.
		// Inside the Galaxy (the centre's sky is ~350× the Sun's) key on the mean sky around the camera instead, white at 6× it.
		// Near Sgr A*: the nuclear cluster's light, and the flow by the share of the frame it covers (≈ π(10 M / r)²).
		double White = 6.0 * (Universe->SkyMeanNits() + Universe->NscMeanNits());
		const double Rm = (CamKm - Universe->GalacticCentreKm()).Size() / Universe->SgrARgKm();
		const double FrameSr = 4.0 * HalfFov * HalfFov * 16.0 / 9.0;
		if (Universe->FlowMode == 1)
			White = FMath::Max(White, 4.0 * Universe->FlowTypicalNits() * FMath::Min(1.0, UE_DOUBLE_PI * FMath::Square(10.0 / Rm) / (0.25 * FrameSr)));
		if (Universe->FlowMode == 2 && Rm < 1e4) White = 1.0;   // the false-colour ramp's white
		const double Key = FMath::Max(FMath::Log2(0.005 / 1.2), FMath::Log2(White / 1.2));
		Target = FMath::Lerp(Target, Key, Universe->GalaxyWeight());
	}
	MeteredEV = MeteredEV > 1e8 ? Target : MeteredEV + (Target - MeteredEV) * (1.0 - FMath::Exp(-4.0 * DeltaSeconds));
	CurrentEV100 = FixedEV100 < 1e300 ? FixedEV100 : MeteredEV - UserEV;
	if (Universe) Universe->WhiteNits = 1.2 * FMath::Pow(2.0, CurrentEV100);
	Camera->PostProcessSettings.AutoExposureBias = float(BaseEV - CurrentEV100);
}

void AExplorerPawn::FlyToGalaxy()
{
	if (!Universe || !Universe->HasGalaxy()) return;
	FlyFromKm = CamKm;
	FlyFromLook = LookDir;
	Focus = Universe->Catalog().Find("sun");
	bGalaxy = true;
	Distance = TargetDistance = 70.0 * AUniverse::KmPerKpc;
	// from 40° above the plane, on the Sun's side of the centre, so the Sun's place is in view
	const FVector D = Universe->GalacticToEcliptic(FVector(-FMath::Cos(40 * Astro::Deg), 0, FMath::Sin(40 * Astro::Deg)));
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(D.Z));
	FlyT = 0;
}

void AExplorerPawn::ViewGalaxy()
{
	// stills: -Dist=<kpc from the centre> -GalLat=<° above the plane, 90 = from the north galactic pole>
	// -GalLon=<° around the centre, 180 = the Sun's side, 90 = towards l = 90°>
	FlyToGalaxy();
	if (!bGalaxy) return;
	FlyT = 1.0;
	double V, Lat = 40, Lon = 180;
	if (FParse::Value(FCommandLine::Get(), TEXT("Dist="), V)) Distance = TargetDistance = V * AUniverse::KmPerKpc;
	if (FParse::Value(FCommandLine::Get(), TEXT("DistM="), V)) Distance = TargetDistance = V * Universe->SgrARgKm();   // in GM/c² of Sgr A*
	if (FParse::Value(FCommandLine::Get(), TEXT("EV="), V)) UserEV = V;
	FParse::Value(FCommandLine::Get(), TEXT("GalLat="), Lat);
	FParse::Value(FCommandLine::Get(), TEXT("GalLon="), Lon);
	if (FParse::Param(FCommandLine::Get(), TEXT("NoOrbits"))) Universe->bShowOrbits = false;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoGlare"))) Universe->bGlare = false;
	FString Flow;
	if (FParse::Value(FCommandLine::Get(), TEXT("Flow="), Flow)) Universe->FlowMode = Flow == TEXT("off") ? 0 : Flow == TEXT("eht") ? 2 : 1;
	const double A = Lat * Astro::Deg, O = Lon * Astro::Deg;
	FVector G(FMath::Cos(A) * FMath::Cos(O), FMath::Cos(A) * FMath::Sin(O), FMath::Sin(A));
	// -Behind=S2[,deg]: the camera on the far side of the hole from an S-star, the star the given angle off the line
	FString Behind;
	if (FParse::Value(FCommandLine::Get(), TEXT("Behind="), Behind, false))
	{
		FString Id = Behind, Off;
		Behind.Split(TEXT(","), &Id, &Off);
		const int32 S = Universe->SStarIndex(Id);
		if (S != INDEX_NONE)
		{
			const FVector Star = Universe->SStarRg(S).GetSafeNormal();
			const FVector Side = FVector::CrossProduct(Star, FVector::ZAxisVector).GetSafeNormal();
			G = (-Star).RotateAngleAxis(Off.IsEmpty() ? 0.0 : FCString::Atod(*Off), Side);
		}
	}
	const FVector D = Universe->GalacticToEcliptic(G);
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0)));
}

void AExplorerPawn::FlyTo(int32 Body)
{
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Body)) return;
	bGalaxy = false;
	FlyFromKm = CamKm;
	FlyFromLook = LookDir;
	Focus = Body;
	Distance = TargetDistance = FramingDistance(Body);
	// arrive on the sunlit side, a little above the equator plane
	const FVector ToSun = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - Universe->PositionsKm()[Body]).GetSafeNormal();
	const double SunYaw = FMath::RadiansToDegrees(FMath::Atan2(ToSun.Y, ToSun.X));
	Yaw = TargetYaw = Universe->Catalog().Bodies()[Body].Kind == EBodyKind::Star ? Yaw : SunYaw - 35;
	Pitch = TargetPitch = 12;
	const FBody& T = Universe->Catalog().Bodies()[Body];
	if (T.RingOuterKm > 0 && T.bHasPole)
	{
		// Rings: arrive on their sunlit face, about 20° above the ring plane (from the dark face they are only a black band).
		const FVector Pole = FVector(Astro::BodyToEcliptic(T.Pole[0], T.Pole[1], 0).TransformVector(FVector::ZAxisVector));
		const double Want = (FVector::DotProduct(ToSun, Pole) >= 0 ? 1 : -1) * FMath::Sin(20 * Astro::Deg);
		double Best = TNumericLimits<double>::Max();
		for (int32 P = -75; P <= 75; ++P)
		{
			const double Y = Yaw * Astro::Deg, Q = P * Astro::Deg;
			const FVector Dir(FMath::Cos(Q) * FMath::Cos(Y), FMath::Cos(Q) * FMath::Sin(Y), FMath::Sin(Q));
			const double Err = FMath::Abs(FVector::DotProduct(Dir, Pole) - Want);
			if (Err < Best) { Best = Err; Pitch = TargetPitch = P; }
		}
	}
	FlyT = 0;
}

void AExplorerPawn::SetupPlayerInputComponent(UInputComponent* Input)
{
	Super::SetupPlayerInputComponent(Input);
	Input->BindKey(EKeys::LeftMouseButton, IE_Pressed, this, &AExplorerPawn::Pick).bConsumeInput = false;
	Input->BindAxisKey(EKeys::MouseX, this, &AExplorerPawn::Look);
	Input->BindAxisKey(EKeys::MouseY, this, &AExplorerPawn::LookUp);
	Input->BindAxisKey(EKeys::MouseWheelAxis, this, &AExplorerPawn::Zoom);
	Input->BindKey(EKeys::Tab, IE_Pressed, this, &AExplorerPawn::NextMoon);
	Input->BindKey(EKeys::Period, IE_Pressed, this, &AExplorerPawn::Faster);
	Input->BindKey(EKeys::Comma, IE_Pressed, this, &AExplorerPawn::Slower);
	const FKey Digits[] = {EKeys::Zero, EKeys::One, EKeys::Two, EKeys::Three, EKeys::Four, EKeys::Five, EKeys::Six, EKeys::Seven, EKeys::Eight, EKeys::Nine};
	for (int32 N = 0; N < 10; ++N)
	{
		FInputKeyBinding B(FInputChord(Digits[N]), IE_Pressed);
		B.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::FocusIndex, N);
		Input->KeyBindings.Add(B);
	}
	FInputKeyBinding Pause(FInputChord(EKeys::SpaceBar), IE_Pressed);
	Pause.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bPaused = !Universe->bPaused; });
	Input->KeyBindings.Add(Pause);
	FInputKeyBinding Now(FInputChord(EKeys::N), IE_Pressed);
	Now.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) { Universe->SimUtc = FDateTime::UtcNow(); Universe->TimeScale = 1; Universe->bPaused = false; } });
	Input->KeyBindings.Add(Now);
	FInputKeyBinding Darker(FInputChord(EKeys::LeftBracket), IE_Pressed);
	Darker.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { UserEV -= 1; });
	Input->KeyBindings.Add(Darker);
	FInputKeyBinding Brighter(FInputChord(EKeys::RightBracket), IE_Pressed);
	Brighter.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { UserEV += 1; });
	Input->KeyBindings.Add(Brighter);
	FInputKeyBinding Meter(FInputChord(EKeys::BackSpace), IE_Pressed);
	Meter.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { UserEV = 0; });
	Input->KeyBindings.Add(Meter);
	FInputKeyBinding Glare(FInputChord(EKeys::G), IE_Pressed);
	Glare.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bGlare = !Universe->bGlare; });
	Input->KeyBindings.Add(Glare);
	FInputKeyBinding Orbits(FInputChord(EKeys::O), IE_Pressed);
	Orbits.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bShowOrbits = !Universe->bShowOrbits; });
	Input->KeyBindings.Add(Orbits);
	FInputKeyBinding Galaxy(FInputChord(EKeys::H), IE_Pressed);
	Galaxy.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (!Universe) return; if (bGalaxy) FlyTo(Universe->Catalog().Find("sun")); else FlyToGalaxy(); });
	Input->KeyBindings.Add(Galaxy);
	FInputKeyBinding Flow(FInputChord(EKeys::B), IE_Pressed);
	Flow.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->FlowMode = (Universe->FlowMode + 1) % 3; });
	Input->KeyBindings.Add(Flow);
	FInputKeyBinding Moon(FInputChord(EKeys::M), IE_Pressed);
	Moon.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) FlyTo(Universe->Catalog().Find("moon")); });
	Input->KeyBindings.Add(Moon);
}

void AExplorerPawn::Zoom(float V)
{
	if (Tour.Num() > 0) { bDragging = false; return; }   // a scripted tour ignores the mouse
	if (V != 0) TargetDistance *= FMath::Pow(0.82, V);
	// orbit while a mouse button is held
	if (const APlayerController* PC = Cast<APlayerController>(GetController()))
	{
		bDragging = PC->IsInputKeyDown(EKeys::LeftMouseButton) || PC->IsInputKeyDown(EKeys::RightMouseButton);
	}
}

void AExplorerPawn::FocusIndex(int32 N)
{
	static const FName Order[] = {"sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "pluto"};
	if (Universe) FlyTo(Universe->Catalog().Find(Order[N]));
}

void AExplorerPawn::NextMoon()
{
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Focus)) return;
	const TArray<FBody>& L = Universe->Catalog().Bodies();
	// the system of the focused body: the planet itself, then its moons in catalog order
	const int32 Host = L[Focus].Kind == EBodyKind::Moon && L[Focus].Parent != INDEX_NONE ? L[Focus].Parent : Focus;
	TArray<int32> System = {Host};
	for (int32 I = 0; I < L.Num(); ++I)
	{
		if (L[I].Parent == Host && L[I].Kind == EBodyKind::Moon) System.Add(I);
	}
	const int32 At = System.Find(Focus);
	FlyTo(System[(At + 1) % System.Num()]);
}

void AExplorerPawn::Faster()
{
	if (!Universe) return;
	int32 I = 0;
	while (I < UE_ARRAY_COUNT(Rates) - 1 && Rates[I] <= Universe->TimeScale) ++I;
	Universe->TimeScale = Rates[I];
}

void AExplorerPawn::Slower()
{
	if (!Universe) return;
	int32 I = UE_ARRAY_COUNT(Rates) - 1;
	while (I > 0 && Rates[I] >= Universe->TimeScale) --I;
	Universe->TimeScale = Rates[I];
}

void AExplorerPawn::Pick()
{
	APlayerController* PC = Cast<APlayerController>(GetController());
	if (!PC || !Universe) return;
	const float Now = GetWorld()->GetRealTimeSeconds();
	const bool bDouble = Now - PressTime < 0.35f;
	PressTime = Now;
	if (!bDouble) return;
	// double-click: the body whose disc (or label dot) is under the cursor, nearest first
	float MX, MY;
	if (!PC->GetMousePosition(MX, MY)) return;
	int32 Best = INDEX_NONE;
	double BestDepth = TNumericLimits<double>::Max();
	for (int32 I = 0; I < Universe->Catalog().Bodies().Num(); ++I)
	{
		FVector Loc;
		double R;
		FVector2D Screen;
		if (!Universe->Drawn(I, Loc, R) || !PC->ProjectWorldLocationToScreen(Loc, Screen)) continue;
		FVector2D Edge;
		const FVector Side = FVector::CrossProduct(Loc.GetSafeNormal(), FVector::UpVector).GetSafeNormal() * R;
		const double Px = PC->ProjectWorldLocationToScreen(Loc + Side, Edge) ? (Edge - Screen).Size() : 0;
		if (FVector2D::Distance(Screen, FVector2D(MX, MY)) <= FMath::Max(Px, 14.0) && Loc.Size() < BestDepth)
		{
			Best = I;
			BestDepth = Loc.Size();
		}
	}
	if (Best != INDEX_NONE) FlyTo(Best);
}
