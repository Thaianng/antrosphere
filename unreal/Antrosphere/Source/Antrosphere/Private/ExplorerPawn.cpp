#include "ExplorerPawn.h"
#include "GameFramework/HUD.h"
#include "HAL/IConsoleManager.h"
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
#include "Materials/MaterialInstanceDynamic.h"
#include "DynamicRHI.h"

namespace
{
	double TourWait()
	{
		static const double W = [] { double V = 6.0; FParse::Value(FCommandLine::Get(), TEXT("TourWait="), V); return V; }();
		return W;
	}
}

namespace
{
	// Time steps for , and . (simulated seconds per real second).
	// slow motion down to 1/1000 (a stellar hole's inner disc turns in milliseconds)
	const double Rates[] = {-31557600, -2592000, -604800, -86400, -3600, -60, -1, -0.1, -0.01, -0.001, 0, 0.001, 0.01, 0.1, 1, 60, 3600, 86400,
		604800, 2592000, 31557600};
	constexpr double FlySeconds = 4.0;
	double Ease(double T) { return T * T * T * (T * (T * 6 - 15) + 10); }   // smootherstep
}

AExplorerPawn::AExplorerPawn()
{
	PrimaryActorTick.bCanEverTick = true;
	PrimaryActorTick.TickGroup = TG_PrePhysics;
	Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Camera"));
	RootComponent = Camera;
	SetupCamera(Camera);
}

void AExplorerPawn::SetupCamera(UCameraComponent* C)
{
	C->SetFieldOfView(50.f);
	// Physical exposure fixed at a sunlit scene (ISO 100, 1/250 s, f/16 ≈ EV 16): night sides stay dark, as in space.
	FPostProcessSettings& PP = C->PostProcessSettings;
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
	// no local exposure (the template's 0.8 highlight compression): one global exposure, as a camera records it; its 64 px
	// bilateral grid also printed blocks into smooth skies
	PP.bOverride_LocalExposureHighlightContrastScale = true; PP.LocalExposureHighlightContrastScale = 1.f;
	PP.bOverride_LocalExposureShadowContrastScale = true;    PP.LocalExposureShadowContrastScale = 1.f;
}

void AExplorerPawn::BeginPlay()
{
	Super::BeginPlay();
	// Power: uncapped, the engine redraws as fast as it can and keeps the GPU at ~100 % even for a 5 ms scene. Cap at
	// 60 fps while the view moves and 15 fps when it is still (UpdateFrameCap; -MaxFPS=<n> -IdleFPS=<n>, 0 = uncapped),
	// and draw nothing while the window is in the background. Set from code: GameUserSettings' FrameRateLimit = 0
	// overrides an ini cvar.
	FParse::Value(FCommandLine::Get(), TEXT("MaxFPS="), MaxFpsActive);
	MaxFpsIdle = MaxFpsActive == 0.f ? 0.f : FMath::Min(MaxFpsIdle, MaxFpsActive);
	FParse::Value(FCommandLine::Get(), TEXT("IdleFPS="), MaxFpsIdle);
	if (IConsoleVariable* Bg = IConsoleManager::Get().FindConsoleVariable(TEXT("t.IdleWhenNotForeground")))
		Bg->Set(FParse::Param(FCommandLine::Get(), TEXT("RenderInBackground"))
			|| FCString::Strifind(FCommandLine::Get(), TEXT("-Tour=")) ? 0 : 1, ECVF_SetByCode);   // tours (stills) and power tests render behind other windows
	UpdateFrameCap(true);
	for (TActorIterator<AUniverse> It(GetWorld()); It; ++It) { Universe = *It; break; }
	if (!Universe) Universe = GetWorld()->SpawnActor<AUniverse>();
	AddTickPrerequisiteActor(Universe);
	FString List;
	if (FParse::Value(FCommandLine::Get(), TEXT("Tour="), List, false)) List.ParseIntoArray(Tour, TEXT(","));
	FParse::Value(FCommandLine::Get(), TEXT("ShotDir="), ShotDir);
	FParse::Value(FCommandLine::Get(), TEXT("EV100="), FixedEV100);
	float Fov;
	if (FParse::Value(FCommandLine::Get(), TEXT("Fov="), Fov)) Camera->SetFieldOfView(Fov);   // horizontal, degrees
	// -Path=<file> loads a camera path (unreal/paths), -PlayPath plays it at once
	FString PathArg;
	if (FParse::Value(FCommandLine::Get(), TEXT("Path="), PathArg) && Path.Load(FCameraPath::Resolve(PathArg)))
	{
		PathFile = FCameraPath::Resolve(PathArg);
		bPlayAtStart = FParse::Param(FCommandLine::Get(), TEXT("PlayPath"));
	}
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
	if (FParse::Value(FCommandLine::Get(), TEXT("Flow="), Flow)) Universe->FlowMode = Flow == TEXT("off") ? 0 : Flow == TEXT("eht") ? 2 : Flow == TEXT("ehtblur") ? 3 : 1;
	double SpinArg;
	if (FParse::Value(FCommandLine::Get(), TEXT("Spin="), SpinArg))
		for (int32 I = 0; I < Universe->SpinCount(); ++I)
		{
			Universe->SpinIndex = I;
			if (FMath::Abs(Universe->Spin() - SpinArg) < 0.05) break;
		}
}

void AExplorerPawn::TourTick(float DeltaSeconds)
{
	if (Tour.Num() == 0) return;
	TourClock += DeltaSeconds;
	if (++TourFrames > 8)
	{
		const double Ms = FPlatformTime::ToMilliseconds(RHIGetGPUFrameCycles());
		TourGpuMs += Ms;
		TourGpuMax = FMath::Max(TourGpuMax, Ms);
	}
	if (TourStep < 0 || (bShotRequested && TourClock > 1.0))
	{
		if (++TourStep >= Tour.Num())
		{
			FGenericPlatformMisc::RequestExit(false);
			Tour.Reset();
			return;
		}
		if (Tour[TourStep] == TEXT("milkyway")) ViewGalaxy();
		else if (Tour[TourStep].StartsWith(TEXT("craft:"))) ViewCraft(Tour[TourStep].RightChop(6));
		else View(Universe->Catalog().Find(FName(*Tour[TourStep])));
		MeteredEV = 1e9;   // re-meter at once for the new subject
		TourClock = 0;
		TourFrames = 0;
		TourGpuMs = TourGpuMax = 0;
		bShotRequested = false;
	}
	// at least 48 frames, so the temporal upscaler has converged even when a frame takes long (the black hole);
	// -TourWait=<s> (default 6) for streamed ground (Earth's 3D tiles) to arrive
	else if (!bShotRequested && TourClock > TourWait() && TourFrames >= 48)
	{
		UE_LOG(LogTemp, Display, TEXT("TOUR TIMING %s: %d frames in %.1f s, GPU mean %.2f ms, max %.2f ms"), *Tour[TourStep], TourFrames,
			TourClock, TourGpuMs / FMath::Max(TourFrames - 8, 1), TourGpuMax);
		// -ProfileGPU: the engine's per-pass GPU breakdown of a settled frame, into the log
		if (FParse::Param(FCommandLine::Get(), TEXT("ProfileGPU")) && GEngine) GEngine->Exec(GetWorld(), TEXT("ProfileGPU"));
		// -TourPath=<name>: each stop also becomes a key of a camera path (unreal/paths/<name>.json), -TourPathGap=<s> apart
		FString TourPath;
		if (FParse::Value(FCommandLine::Get(), TEXT("TourPath="), TourPath))
		{
			double Gap = FlySeconds;
			FParse::Value(FCommandLine::Get(), TEXT("TourPathGap="), Gap);
			if (TourStep == 0) { Path = FCameraPath(); PathFile = FCameraPath::Resolve(TourPath); }
			Path.Keys.Add(CaptureKey(TourStep * Gap));
			Path.Save(PathFile);
		}
		FScreenshotRequest::RequestScreenshot(FPaths::Combine(ShotDir.IsEmpty() ? FPaths::ProjectSavedDir() / TEXT("Tour") : ShotDir, Tour[TourStep].Replace(TEXT(":"), TEXT("_")) + TEXT(".png")), false, false);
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
	if ((bGalaxy || bCraft) && Universe) return CamRelKm.Size();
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
	if (PathTick(DeltaSeconds)) return;
	if (!Universe->PositionsKm().IsValidIndex(Focus)) return;
	const FBody& B = Universe->Catalog().Bodies()[Focus];
	const double K = 1.0 - FMath::Exp(-10.0 * DeltaSeconds);
	Yaw += (TargetYaw - Yaw) * K;
	Pitch += (TargetPitch - Pitch) * K;
	// zoom in log space so it feels the same at 100 km and at 1 AU; around the Galaxy from 4 GM/c² of Sgr A* to 3 Mpc
	TargetDistance = bGalaxy ? FMath::Clamp(TargetDistance, 4.0 * Universe->HoleRgKm(), 3000.0 * AUniverse::KmPerKpc)
		: bCraft ? FMath::Clamp(TargetDistance, Universe->CraftRadiusKm(Universe->ActiveCraft) * 1.1, 2.0e10)
		: FMath::Clamp(TargetDistance, B.RadiusKm * 1.0015 + 0.05, 2.0e10);
	Distance = FMath::Exp(FMath::Loge(Distance) + (FMath::Loge(TargetDistance) - FMath::Loge(Distance)) * K);

	const FVector FocusKm = bGalaxy ? Universe->HoleCentreKm() : bCraft ? Universe->CraftKmOf(Universe->ActiveCraft) : Universe->PositionsKm()[Focus];
	const FVector OrbitKm = FocusKm + OrbitOffsetKm();
	const FVector OrbitLook = -OrbitOffsetKm().GetSafeNormal();
	if (FlyT < 1.0)
	{
		FlyT = FMath::Min(1.0, FlyT + DeltaSeconds / FlySeconds);
		const double E = Ease(FlyT);
		// Travel in log-distance from the target so the last approach slows down instead of crashing in.
		const double D0 = (FlyFromKm - FocusKm).Size(), D1 = Distance;
		const FVector Dir = ((FlyFromKm - FocusKm).GetSafeNormal() * (1 - E) + (OrbitKm - FocusKm).GetSafeNormal() * E).GetSafeNormal();
		CamRelKm = Dir * FMath::Exp(FMath::Lerp(FMath::Loge(FMath::Max(D0, 1e-3)), FMath::Loge(D1), E));
		CamKm = FocusKm + CamRelKm;
		const double LookE = Ease(FMath::Min(1.0, FlyT * 2.5));   // turn towards the target first, then travel
		LookDir = (FlyFromLook * (1 - LookE) + (FocusKm - CamKm).GetSafeNormal() * LookE).GetSafeNormal();
	}
	else
	{
		CamRelKm = OrbitOffsetKm();
		CamKm = OrbitKm;
		LookDir = OrbitLook;
	}
	Universe->CamRelHoleKm = CamRelKm;
	Universe->bCamRelHole = bGalaxy;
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
	FRotator Rot = Astro::ToUnreal(LookDir).Rotation();
	const bool bGround = bCraft && Universe->ActiveCraft >= 0 && Universe->Craft(Universe->ActiveCraft).Place == ECraftPlace::Surface
		&& Universe->PositionsKm().IsValidIndex(Focus);
	if ((bGalaxy && Universe->DiscOn()) || bGround)
	{
		// cinematic: roll the camera so the disc lies level (its axis projects to screen-up), like a film's framing;
		// kept while the axis is near the view direction (pole-on, no "level"). On the ground: the local vertical up.
		const FVector Ax = bGround ? Astro::ToUnreal(FocusKm - Universe->PositionsKm()[Focus]).GetSafeNormal()
			: Astro::ToUnreal(Universe->GalacticToEcliptic(Universe->HoleAxisGal())).GetSafeNormal();
		const FVector Fwd = Rot.Vector();
		FVector Want = Ax - FVector::DotProduct(Ax, Fwd) * Fwd;
		if (bGround && Want.Size() <= 0.15)
		{
			// looking (nearly) straight down or up on the ground: north up the screen, as on a map
			const int32 Bi = Universe->Craft(Universe->ActiveCraft).Body;
			const FVector Pole = Astro::ToUnreal(FVector(Universe->Catalog().Orientation(Bi, Universe->JulianDate(), Universe->PositionsKm()).TransformVector(FVector::ZAxisVector))).GetSafeNormal();
			Want = (Pole - FVector::DotProduct(Pole, Fwd) * Fwd).GetSafeNormal();
			if (FVector::DotProduct(Ax, Fwd) > 0) Want = -Want;   // looking up: north at the bottom, as the sky over a map
		}
		if (Want.Size() > 0.15)
		{
			Want.Normalize();
			const FRotationMatrix M0(Rot);
			const double A = FMath::RadiansToDegrees(FMath::Atan2(FVector::DotProduct(Want, M0.GetUnitAxis(EAxis::Y)),
				FVector::DotProduct(Want, M0.GetUnitAxis(EAxis::Z))));
			// the sign of FRotator's roll: take whichever brings screen-up onto the axis
			FRotator Ra = Rot, Rb = Rot;
			Ra.Roll = A; Rb.Roll = -A;
			CineRoll = FVector::DotProduct(FRotationMatrix(Ra).GetUnitAxis(EAxis::Z), Want) >= FVector::DotProduct(FRotationMatrix(Rb).GetUnitAxis(EAxis::Z), Want) ? A : -A;
		}
		Rot.Roll = CineRoll;
	}
	SetActorRotation(Rot);
	if (bRecording) RecordTick(DeltaSeconds);
	UpdateFrameCap(FlyT < 1.0 || FMath::Abs(TargetYaw - Yaw) > 0.01 || FMath::Abs(TargetPitch - Pitch) > 0.01
		|| FMath::Abs(FMath::Loge(TargetDistance / FMath::Max(Distance, 1e-30))) > 1e-3
		|| (!Universe->bPaused && FMath::Abs(Universe->TimeScale) > 600.0));   // faster than 10 min/s the sky visibly moves
}

void AExplorerPawn::UpdateFrameCap(bool bMoving)
{
	// full rate while anything moves and for a second after (so motion ends smoothly), the idle rate otherwise; tours
	// keep the full rate so their timings stay comparable
	const double Now = FPlatformTime::Seconds();
	if (bMoving) ActiveUntil = Now + 1.0;
	const float Want = (Tour.Num() > 0 || Now < ActiveUntil) ? MaxFpsActive : MaxFpsIdle;
	if (Want != AppliedFps && GEngine)
	{
		GEngine->SetMaxFPS(Want);
		AppliedFps = Want;
	}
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
	const TArray<FBody>& L = Universe->Catalog().Bodies();
	double Target = BaseEV;
	const double HalfFov = FMath::DegreesToRadians(Camera->FieldOfView) / 2;
	const double Floor = UE_DOUBLE_PI * Universe->SkyLuminance / 0.18;   // the night sky as an 18 % grey card
	const double Glare = Universe->bGlare ? UE_DOUBLE_PI * Universe->GlareFrameMean(LookDir, HalfFov, 16.0 / 9.0) / 0.18 : 0.0;
	if (!bCraft && L[Focus].Kind == EBodyKind::Star)
	{
		// Near the Sun (disc wider than 8°): stop down to the photosphere, disc centre just under white
		// (L_white ≈ 1.2 · 2^EV100 cd/m²) so limb darkening and granulation show. From afar the Sun is a blinding point:
		// meter the frame like the eye, on its glare. Blend in between (2°–8° angular radius).
		const double R = FMath::Asin(FMath::Min(1.0, L[Focus].RadiusKm / FMath::Max((CamKm - Universe->PositionsKm()[Focus]).Size(), 1.0)));
		const double Filter = FMath::Log2(Universe->SunCenterLuminance / 1.2) + 1.0;
		const double Eye = BaseEV + FMath::Log2(FMath::Max(Glare, Floor) / (Universe->SolarLux1AU * 2.0 / 3.0));
		Target = FMath::Lerp(Eye, Filter, FMath::Clamp((FMath::RadiansToDegrees(R) - 2.0) / 6.0, 0.0, 1.0));
	}
	else if (bCraft)
	{
		// a spacecraft: metered as a sunlit subject where it is (1/r², eclipses; on the ground, the Sun's height)
		const FVector Ck = Universe->CraftKmOf(Universe->ActiveCraft);
		const double R = FMath::Max((Ck - Universe->PositionsKm()[Universe->Catalog().Find("sun")]).Size(), 1e5) / Astro::AU;
		const double Lux = Universe->SolarLux1AU / (R * R) * Universe->SunVisibleFrom(Ck, Universe->Craft(Universe->ActiveCraft).Place == ECraftPlace::Surface ? Universe->Craft(Universe->ActiveCraft).Body : INDEX_NONE);
		// on the ground the frame is mostly ground: meter the light falling on it (the Sun's height), as on the surface
		double Key = Lux;
		const FCraft& Cr = Universe->Craft(Universe->ActiveCraft);
		double Albedo = 0;
		if (Cr.Place == ECraftPlace::Surface && Universe->PositionsKm().IsValidIndex(Cr.Body))
		{
			const FVector Up = (Ck - Universe->PositionsKm()[Cr.Body]).GetSafeNormal();
			const FVector Sn = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - Ck).GetSafeNormal();
			Key = Lux * FMath::Max(FVector::DotProduct(Up, Sn), 0.15);
		}
		if (Universe->CraftGround(Universe->ActiveCraft, &Albedo))
		{
			// a drawn ground: metered on the light it reflects, the way the Apollo crews exposed the lunar surface
			// (f/8, 1/250 s on ISO 160 film: EV100 13.3, for regolith of albedo 0.12 lit by the Sun ~37° from overhead),
			// the same reflected light giving the same exposure on Mars or under Titan's haze. At night: the sky.
			const FVector Up = (Ck - Universe->PositionsKm()[Cr.Body]).GetSafeNormal();
			const FVector Sn = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - Ck).GetSafeNormal();
			// (with the Sun low, keyed on the slopes facing it, not on the flat's grazing light: long shadows stay black).
			// The albedo is the site's own, as drawn (dark mare 0.06, bright highland 0.18).
			const double Reflected = Universe->CraftGroundLux(Universe->ActiveCraft) * FMath::Max(FVector::DotProduct(Up, Sn), 0.6) * FMath::Max(Albedo, 0.03);
			const double Apollo = Universe->SolarLux1AU * 0.8 * 0.12;
			const double Sky = BaseEV + FMath::Log2(FMath::Max(Glare, Floor) / (Universe->SolarLux1AU * 2.0 / 3.0));
			Target = FMath::Log2(FMath::Exp2(13.3 + FMath::Log2(FMath::Max(Reflected, 1e-30) / Apollo)) + FMath::Exp2(Sky));
		}
		else Target = BaseEV + FMath::Log2(FMath::Max(Key + Glare, Floor) / (Universe->SolarLux1AU * 2.0 / 3.0));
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
		// Near the hole: the host's starlight, and the flow by the share of the frame it covers (≈ π(R / r)², R = 10 M at
		// Sgr A*, 20 M at M87*).
		double White = 6.0 * (Universe->SkyMeanNits() + Universe->NscMeanNits());
		const double Rm = (bGalaxy ? CamRelKm.Size() : (CamKm - Universe->HoleCentreKm()).Size()) / Universe->HoleRgKm();
		const double FrameSr = 4.0 * HalfFov * HalfFov * 16.0 / 9.0;
		if (Universe->FlowMode == 1)
			White = FMath::Max(White, 4.0 * Universe->FlowTypicalNits() * FMath::Min(1.0, UE_DOUBLE_PI * FMath::Square(Universe->HoleFlowExtentM() / Rm) / (0.25 * FrameSr)));
		if (Universe->FlowMode >= 2 && Rm < 3e5) White = 1.0;   // the false-colour ramp's white
		const double Key = FMath::Max(FMath::Log2(0.005 / 1.2), FMath::Log2(White / 1.2));
		Target = FMath::Lerp(Target, Key, Universe->GalaxyWeight());
	}
	MeteredEV = MeteredEV > 1e8 ? Target : MeteredEV + (Target - MeteredEV) * (1.0 - FMath::Exp(-4.0 * DeltaSeconds));
	CurrentEV100 = FixedEV100 < 1e300 ? FixedEV100 : MeteredEV - UserEV;
	if (Universe) Universe->WhiteNits = 1.2 * FMath::Pow(2.0, CurrentEV100);
	Camera->PostProcessSettings.AutoExposureBias = float(BaseEV - CurrentEV100);
	UpdateEhtPass();
}

void AExplorerPawn::UpdateEhtPass()
{
	// The 1.3 mm view: two post-process passes (PP_EHT_H, PP_EHT_V) blur and false-colour M_Galaxy's radio intensity.
	// Blurred (FlowMode 3): the EHT's 20 µas FWHM is 20/θ_g GM/c² of impact parameter (3.90 at Sgr A*, 6.33 at M87*); a
	// static camera at r sees it under sin ψ = b √(1 − 2/r) / r.
	if (EhtPasses.Num() == 0)
	{
		for (const TCHAR* Name : {TEXT("PP_EHT_H"), TEXT("PP_EHT_V")})
		{
			UMaterialInterface* M = LoadObject<UMaterialInterface>(nullptr, *FString::Printf(TEXT("/Game/Universe/Materials/%s.%s"), Name, Name));
			if (!M) return;
			UMaterialInstanceDynamic* D = UMaterialInstanceDynamic::Create(M, this);
			EhtPasses.Add(D);
			Camera->PostProcessSettings.WeightedBlendables.Array.Add(FWeightedBlendable(0.f, D));
		}
	}
	const bool bOn = bGalaxy && Universe && Universe->FlowMode >= 2 && Universe->GalaxyWeight() > 0.5;
	double SigmaW = 0;
	if (bOn && Universe->FlowMode == 3)
	{
		const double R = FMath::Max(CamRelKm.Size() / Universe->HoleRgKm(), 3.0);
		const double Psi = FMath::Asin(FMath::Min(1.0, Universe->HoleBlurM() * FMath::Sqrt(1.0 - 2.0 / R) / R));
		FVector2D Size(1600, 900);
		if (GEngine && GEngine->GameViewport) GEngine->GameViewport->GetViewportSize(Size);
		const double PixelAngle = 2.0 * FMath::Tan(FMath::DegreesToRadians(Camera->FieldOfView) / 2) / FMath::Max(Size.X, 1.0);
		SigmaW = FMath::Tan(Psi) / PixelAngle / 2.3548 / FMath::Max(Size.X, 1.0);   // as a fraction of the view's width
	}
	for (int32 I = 0; I < EhtPasses.Num(); ++I)
	{
		Camera->PostProcessSettings.WeightedBlendables.Array[I].Weight = bOn ? 1.f : 0.f;
		EhtPasses[I]->SetScalarParameterValue("Sigma", float(SigmaW));
	}
}

void AExplorerPawn::FlyToGalaxy()
{
	if (!Universe || !Universe->HasGalaxy()) return;
	FlyFromKm = CamKm;
	FlyFromLook = LookDir;
	Focus = Universe->Catalog().Find("sun");
	bGalaxy = true;
	bCraft = false;
	Universe->ActiveHole = 0;
	Distance = TargetDistance = 70.0 * AUniverse::KmPerKpc;
	// from 40° above the plane, on the Sun's side of the centre, so the Sun's place is in view
	const FVector D = Universe->GalacticToEcliptic(FVector(-FMath::Cos(40 * Astro::Deg), 0, FMath::Sin(40 * Astro::Deg)));
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(D.Z));
	FlyT = 0;
}

FVector AExplorerPawn::HoleViewDir(double Incl, double Az) const
{
	const FVector ToSun = Universe->HoleToSunGal();
	if (Incl < 0) return ToSun;
	const FVector Ax = Universe->HoleAxisGal();
	FVector Side = ToSun - FVector::DotProduct(ToSun, Ax) * Ax;
	Side = (Side.SizeSquared() < 1e-12 ? FVector::CrossProduct(Ax, FVector::ZAxisVector) : Side).GetSafeNormal().RotateAngleAxis(Az, Ax);
	return Ax * FMath::Cos(Incl * Astro::Deg) + Side * FMath::Sin(Incl * Astro::Deg);
}

void AExplorerPawn::FlyToHole(int32 Hole)
{
	// a hole from Earth's side (or its listed inclination) at its arrival distance: M87* 30 GM/c², the ring the EHT imaged
	if (!Universe || Hole < 0 || Hole >= Universe->HoleCount()) return;
	FlyFromKm = CamKm;
	FlyFromLook = LookDir;
	Focus = Universe->Catalog().Find("sun");
	bGalaxy = true;
	bCraft = false;
	Universe->ActiveHole = Hole;
	Universe->SpinIndex = FMath::Clamp(Universe->SpinIndex, 0, FMath::Max(Universe->SpinCount() - 1, 0));
	const double DistM = Universe->HoleViewDistM(Hole), Incl = Universe->HoleViewIncl(Hole);
	Distance = TargetDistance = DistM * Universe->HoleRgKm();
	const FVector D = Universe->GalacticToEcliptic(HoleViewDir(Incl, 0));
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0)));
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
	// -Hole=<id> (m87, cygx1, …: Data/holes.json): that hole instead of Sgr A*; -GalLat/-GalLon then default to Earth's side
	FString HoleArg;
	const int32 HoleI = FParse::Value(FCommandLine::Get(), TEXT("Hole="), HoleArg) ? Universe->HoleIndex(HoleArg) : INDEX_NONE;
	const bool bM87 = HoleI > 0;
	if (bM87)
	{
		Universe->ActiveHole = HoleI;
		Distance = TargetDistance = Universe->HoleViewDistM(HoleI) * Universe->HoleRgKm();
	}
	if (FParse::Value(FCommandLine::Get(), TEXT("DistM="), V)) Distance = TargetDistance = V * Universe->HoleRgKm();   // in GM/c² of the hole
	if (FParse::Value(FCommandLine::Get(), TEXT("EV="), V)) UserEV = V;
	FParse::Value(FCommandLine::Get(), TEXT("GalLat="), Lat);
	FParse::Value(FCommandLine::Get(), TEXT("GalLon="), Lon);
	if (FParse::Param(FCommandLine::Get(), TEXT("NoOrbits"))) Universe->bShowOrbits = false;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoGlare"))) Universe->bGlare = false;
	FString Flow;
	if (FParse::Value(FCommandLine::Get(), TEXT("Flow="), Flow)) Universe->FlowMode = Flow == TEXT("off") ? 0 : Flow == TEXT("eht") ? 2 : Flow == TEXT("ehtblur") ? 3 : 1;
	double SpinArg;
	if (FParse::Value(FCommandLine::Get(), TEXT("Spin="), SpinArg))
		for (int32 I = 0; I < Universe->SpinCount(); ++I)
		{
			Universe->SpinIndex = I;
			if (FMath::Abs(Universe->Spin() - SpinArg) < 0.05) break;
		}
	const double A = Lat * Astro::Deg, O = Lon * Astro::Deg;
	FVector G(FMath::Cos(A) * FMath::Cos(O), FMath::Cos(A) * FMath::Sin(O), FMath::Sin(A));
	if (bM87 && !FParse::Value(FCommandLine::Get(), TEXT("GalLat="), V) && !FParse::Value(FCommandLine::Get(), TEXT("GalLon="), V))
	{
		G = HoleViewDir(Universe->HoleViewIncl(HoleI), 0);
		// -Off=<deg>: swing the camera that far off Earth's line of sight (about the axis Earth's line × galactic north)
		double Off;
		if (FParse::Value(FCommandLine::Get(), TEXT("Off="), Off))
			G = G.RotateAngleAxis(Off, FVector::CrossProduct(G, FVector::ZAxisVector).GetSafeNormal());
	}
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
	// -Incl=<deg>: the camera that far from the hole's disc axis (0 = pole-on, 90 = in the disc plane), on Earth's side
	// of the axis; -Az=<deg> turns it around the axis from there
	double Incl;
	if (FParse::Value(FCommandLine::Get(), TEXT("Incl="), Incl))
	{
		double Az = 0;
		FParse::Value(FCommandLine::Get(), TEXT("Az="), Az);
		G = HoleViewDir(Incl, Az);
	}
	// -Cine = fed at 10 % Eddington; -Feed=1|10|30 (percent)
	if (FParse::Param(FCommandLine::Get(), TEXT("Cine"))) Universe->FeedIndex = 2;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoStreaks"))) Universe->bDiscStreaks = false;
	double FeedPct;
	if (FParse::Value(FCommandLine::Get(), TEXT("Feed="), FeedPct)) Universe->FeedIndex = FeedPct < 3 ? 1 : FeedPct < 20 ? 2 : 3;
	const FVector D = Universe->GalacticToEcliptic(G);
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0)));
}

void AExplorerPawn::FlyTo(int32 Body)
{
	if (!Universe || !Universe->Catalog().Bodies().IsValidIndex(Body)) return;
	bGalaxy = false;
	bCraft = false;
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
	// T: Mercury's sodium tail (simulated; drawn boosted like a narrow-band image)
	FInputKeyBinding Sodium(FInputChord(EKeys::T), IE_Pressed);
	Sodium.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bSodium = !Universe->bSodium; });
	Input->KeyBindings.Add(Sodium);
	// Y: MESSENGER enhanced colour on a terrain site's drape (labelled false colour)
	FInputKeyBinding Enh(FInputChord(EKeys::Y), IE_Pressed);
	Enh.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bEnhancedColour = !Universe->bEnhancedColour; });
	Input->KeyBindings.Add(Enh);
	FInputKeyBinding Galaxy(FInputChord(EKeys::H), IE_Pressed);
	Galaxy.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (!Universe) return; if (bGalaxy) FlyTo(Universe->Catalog().Find("sun")); else FlyToGalaxy(); });
	Input->KeyBindings.Add(Galaxy);
	FInputKeyBinding Flow(FInputChord(EKeys::B), IE_Pressed);
	// the radio modes only where the EHT imaged (Sgr A*, M87*)
	Flow.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->FlowMode = (Universe->FlowMode + 1)
		% (Universe->HoleRadio() ? 4 : 2); });
	Input->KeyBindings.Add(Flow);
	FInputKeyBinding CineKey(FInputChord(EKeys::V), IE_Pressed);
	CineKey.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) { Universe->FeedIndex = (Universe->FeedIndex + 1) % 4; if (Universe->FeedIndex > 0) Universe->FlowMode = 1; } });
	Input->KeyBindings.Add(CineKey);
	FInputKeyBinding Streaks(FInputChord(EKeys::X), IE_Pressed);
	Streaks.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe) Universe->bDiscStreaks = !Universe->bDiscStreaks; });
	Input->KeyBindings.Add(Streaks);
	FInputKeyBinding M87Key(FInputChord(EKeys::J), IE_Pressed);
	// the next hole (Sgr A* close up, M87*, then Data/holes.json), back to Sgr A* after the last
	M87Key.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (!Universe) return;
		FlyToHole(bGalaxy ? (Universe->ActiveHole + 1) % Universe->HoleCount() : 0); });
	Input->KeyBindings.Add(M87Key);
	FInputKeyBinding SpinKey(FInputChord(EKeys::K), IE_Pressed);
	SpinKey.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] { if (Universe && Universe->SpinCount() > 0) Universe->SpinIndex = (Universe->SpinIndex + 1) % Universe->SpinCount(); });
	Input->KeyBindings.Add(SpinKey);
	// camera paths for films (CameraPath.h): P adds the view as a key, Delete drops the last, R records live, L plays
	FInputKeyBinding KeyP(FInputChord(EKeys::P), IE_Pressed);
	KeyP.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::AddKey);
	Input->KeyBindings.Add(KeyP);
	FInputKeyBinding KeyDel(FInputChord(EKeys::Delete), IE_Pressed);
	KeyDel.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::DropKey);
	Input->KeyBindings.Add(KeyDel);
	FInputKeyBinding KeyR(FInputChord(EKeys::R), IE_Pressed);
	KeyR.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::ToggleRecord);
	Input->KeyBindings.Add(KeyR);
	FInputKeyBinding KeyL(FInputChord(EKeys::L), IE_Pressed);
	KeyL.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::TogglePlay);
	Input->KeyBindings.Add(KeyL);
	// F1: hide every label (a clean frame for screen capture)
	FInputKeyBinding KeyF1(FInputChord(EKeys::F1), IE_Pressed);
	KeyF1.KeyDelegate.GetDelegateForManualSet().BindWeakLambda(this, [this] {
		if (const APlayerController* PC = Cast<APlayerController>(GetController())) if (AHUD* Hud = PC->GetHUD()) Hud->ShowHUD(); });
	Input->KeyBindings.Add(KeyF1);
	// spacecraft: C the next one shown at the focused world (all of them when it has none), Shift+C the previous
	FInputKeyBinding KeyC(FInputChord(EKeys::C), IE_Pressed);
	KeyC.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::NextCraft, 1);
	Input->KeyBindings.Add(KeyC);
	FInputKeyBinding KeyShiftC(FInputChord(EKeys::C, true, false, false, false), IE_Pressed);
	KeyShiftC.KeyDelegate.GetDelegateForManualSet().BindUObject(this, &AExplorerPawn::NextCraft, -1);
	Input->KeyBindings.Add(KeyShiftC);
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

// ── camera paths ─────────────────────────────────────────────────────────────────────────────────────────────────────

FPathKey AExplorerPawn::CaptureKey(double T) const
{
	FPathKey K;
	K.T = T;
	K.JD = Universe->JulianDate();
	K.Focus = bGalaxy ? TEXT("hole:") + Universe->HoleIdOf(Universe->ActiveHole)
		: bCraft ? TEXT("craft:") + Universe->Craft(Universe->ActiveCraft).Id : Universe->Catalog().Bodies()[Focus].Id.ToString();
	K.RelKm = CamRelKm;
	const FRotationMatrix M(GetActorRotation());
	K.Fwd = M.GetUnitAxis(EAxis::X);
	K.Up = M.GetUnitAxis(EAxis::Z);
	K.Fov = Camera->FieldOfView;
	K.EV100 = CurrentEV100;
	K.Flow = Universe->FlowMode;
	K.Feed = Universe->FeedIndex;
	K.Spin = Universe->SpinIndex;
	K.bStreaks = Universe->bDiscStreaks;
	K.bGlare = Universe->bGlare;
	K.bOrbits = Universe->bShowOrbits;
	return K;
}

void AExplorerPawn::Notify(const FString& Msg)
{
	PathMsg = Msg;
	PathMsgUntil = FPlatformTime::Seconds() + 4.0;
	UE_LOG(LogTemp, Display, TEXT("Path: %s"), *Msg);
}

FString AExplorerPawn::NewPathFile(const TCHAR* Kind) const
{
	return FPaths::Combine(FCameraPath::Dir(), FString::Printf(TEXT("%s_%s.json"), Kind, *FDateTime::Now().ToString(TEXT("%Y%m%d_%H%M%S"))));
}

void AExplorerPawn::AddKey()
{
	// a bookmark: the view as it is now, 4 s after the previous key (a fly-to's length; edit "t" in the file to retime)
	if (!Universe || bRecording || bPlaying || Universe->PositionsKm().Num() == 0) return;
	if (PathFile.IsEmpty() || Path.bLive)
	{
		Path = FCameraPath();
		PathFile = NewPathFile(TEXT("khung"));
	}
	Path.Keys.Add(CaptureKey(Path.Keys.Num() ? Path.Keys.Last().T + FlySeconds : 0.0));
	Path.Save(PathFile);
	Notify(FString::Printf(TEXT("thêm khung %d (giây %.0f) · %s"), Path.Keys.Num(), Path.Keys.Last().T, *FPaths::GetCleanFilename(PathFile)));
}

void AExplorerPawn::DropKey()
{
	if (bRecording || bPlaying || Path.bLive || Path.Keys.Num() == 0) return;
	Path.Keys.Pop();
	Path.Save(PathFile);
	Notify(FString::Printf(TEXT("xóa khung cuối · còn %d khung"), Path.Keys.Num()));
}

void AExplorerPawn::ToggleRecord()
{
	if (!Universe || bPlaying || Universe->PositionsKm().Num() == 0) return;
	if (!bRecording)
	{
		Path = FCameraPath();
		Path.bLive = true;
		PathFile = NewPathFile(TEXT("ghi"));
		RecordClock = 0;
		Path.Keys.Add(CaptureKey(0));
		bRecording = true;
		Notify(TEXT("bắt đầu ghi đường bay (R để dừng)"));
		return;
	}
	bRecording = false;
	Path.Keys.Add(CaptureKey(RecordClock));
	Path.Save(PathFile);
	Notify(FString::Printf(TEXT("đã ghi %.1f giây · %s"), RecordClock, *FPaths::GetCleanFilename(PathFile)));
}

void AExplorerPawn::RecordTick(float DeltaSeconds)
{
	// 30 samples per second of real time (the pawn's own smoothing keeps the motion continuous between them)
	RecordClock += DeltaSeconds;
	if (RecordClock - Path.Keys.Last().T >= 1.0 / 30.0 - 1e-6) Path.Keys.Add(CaptureKey(RecordClock));
}

void AExplorerPawn::TogglePlay()
{
	if (!Universe || bRecording) return;
	if (bPlaying) { StopPlay(); return; }
	if (Path.Keys.Num() < 2) { Notify(TEXT("cần ít nhất 2 khung (P) hoặc một lần ghi (R)")); return; }
	bPlaying = true;
	PathClock = 0;
	PlayedRelKm = FVector::ZeroVector;
	bPrePlayPaused = Universe->bPaused;
	PrePlayScale = Universe->TimeScale;
	Notify(FString::Printf(TEXT("phát %s (%.1f giây)"), *FPaths::GetCleanFilename(PathFile), Path.Duration()));
}

void AExplorerPawn::StopPlay()
{
	// carry on from where the path stopped: orbit its focus from the camera's place there
	bPlaying = false;
	const FPathKey& K = Path.Keys.Last();
	const FVector Rel = PlayedRelKm.IsNearlyZero() ? K.RelKm : PlayedRelKm;
	if (PlayedRelKm.IsNearlyZero())
	{
		bGalaxy = K.IsHole();
		bCraft = K.IsCraft();
		Focus = bGalaxy ? Universe->Catalog().Find("sun") : FMath::Max(Universe->Catalog().Find(FName(*K.Focus)), 0);
		if (bCraft && Universe->ActiveCraft != INDEX_NONE) Focus = Universe->Craft(Universe->ActiveCraft).Body;
	}
	Distance = TargetDistance = Rel.Size();
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(Rel.Y, Rel.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(Rel.Z / FMath::Max(Rel.Size(), 1e-30), -1.0, 1.0)));
	FlyT = 1.0;
	MeteredEV = 1e9;
	Camera->SetFieldOfView(float(K.Fov));
	Universe->bPaused = bPrePlayPaused;
	Universe->TimeScale = PrePlayScale;
}

bool AExplorerPawn::PathTick(float DeltaSeconds)
{
	if (bPlayAtStart && Universe->PositionsKm().Num() > 0) { bPlayAtStart = false; TogglePlay(); }
	if (!bPlaying) return false;
	PathClock += DeltaSeconds;
	if (PathClock > Path.Duration()) { StopPlay(); return false; }
	FVector2D Size(1600, 900);
	if (GEngine && GEngine->GameViewport) GEngine->GameViewport->GetViewportSize(Size);
	const FPathView V = Path.Apply(Universe, PathClock, Size.X, DeltaSeconds);
	CamKm = V.CamKm;
	CamRelKm = PlayedRelKm = V.RelKm;
	LookDir = Astro::ToUnreal(V.Rot.GetForwardVector());   // the flip is its own inverse
	Focus = V.Focus;
	bGalaxy = V.bGalaxy;
	bCraft = V.bCraft;
	CurrentEV100 = V.EV100;
	Camera->SetFieldOfView(float(V.Fov));
	Camera->PostProcessSettings.AutoExposureBias = float(BaseEV - V.EV100);
	SetActorLocation(FVector::ZeroVector);
	SetActorRotation(V.Rot);
	UpdateFrameCap(true);
	return true;
}

FString AExplorerPawn::PathStatus() const
{
	if (bRecording) return FString::Printf(TEXT("[ĐANG GHI] %.1f giây · R: dừng"), RecordClock);
	if (bPlaying) return FString::Printf(TEXT("[PHÁT] %.1f / %.1f giây · L: dừng"), PathClock, Path.Duration());
	return FPlatformTime::Seconds() < PathMsgUntil ? PathMsg : FString();
}

// ── spacecraft ───────────────────────────────────────────────────────────────────────────────────────────────────────

void AExplorerPawn::FlyToCraft(int32 I)
{
	if (!Universe || I < 0 || I >= Universe->CraftCount()) return;
	FlyFromKm = CamKm;
	FlyFromLook = LookDir;
	bGalaxy = false;
	bCraft = true;
	Universe->ActiveCraft = I;
	const FCraft& C = Universe->Craft(I);
	Focus = C.Body;
	// about 1.6 spans away, on the sunlit side; a craft on the ground from 25° above its horizon
	Distance = TargetDistance = C.SpanAt(Universe->JulianDate()) / 1000.0 * 1.6;
	const FVector P = Universe->CraftKmOf(I);
	const FVector ToSun = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - P).GetSafeNormal();
	FVector D = ToSun.RotateAngleAxis(-35.0, FVector::ZAxisVector);
	D = (D + FVector(0, 0, 0.3)).GetSafeNormal();
	if (C.Place == ECraftPlace::Orbit && C.Body != Universe->Catalog().Find("sun") && Universe->PositionsKm().IsValidIndex(C.Body))
	{
		// the camera on the far side of the craft from its world, swung towards the Sun: the lit world fills the background
		const FVector ToBody = (Universe->PositionsKm()[C.Body] - P).GetSafeNormal();
		D = (-ToBody * 0.8 + ToSun * 0.5 + FVector::CrossProduct(ToBody, FVector::ZAxisVector).GetSafeNormal() * 0.25).GetSafeNormal();
	}
	if (C.Place == ECraftPlace::Surface && Universe->PositionsKm().IsValidIndex(C.Body))
	{
		const FVector Up = (P - Universe->PositionsKm()[C.Body]).GetSafeNormal();
		FVector H = ToSun - FVector::DotProduct(ToSun, Up) * Up;
		H = H.IsNearlyZero() ? FVector::CrossProduct(Up, FVector::ZAxisVector).GetSafeNormal() : H.GetSafeNormal().RotateAngleAxis(-35.0, Up);
		D = Up * FMath::Sin(25 * Astro::Deg) + H * FMath::Cos(25 * Astro::Deg);
	}
	Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
	Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0)));
	FlyT = 0;
}

void AExplorerPawn::NextCraft(int32 Dir)
{
	if (!Universe || Universe->CraftCount() == 0) return;
	// the crafts shown at the focused world (or at its planet, for a moon), else all of them
	const TArray<FBody>& L = Universe->Catalog().Bodies();
	const int32 Here = bCraft ? Universe->Craft(Universe->ActiveCraft).Body : Focus;
	TArray<int32> Set;
	for (int32 I = 0; I < Universe->CraftCount(); ++I)
	{
		const int32 B = Universe->Craft(I).Body;
		if (B == Here || (L.IsValidIndex(B) && L[B].Parent == Here && Here != Universe->Catalog().Find("sun"))) Set.Add(I);
	}
	if (Set.Num() == 0) for (int32 I = 0; I < Universe->CraftCount(); ++I) Set.Add(I);
	const int32 At = bCraft ? Set.Find(Universe->ActiveCraft) : INDEX_NONE;
	FlyToCraft(Set[At == INDEX_NONE ? (Dir > 0 ? 0 : Set.Num() - 1) : (At + Dir + Set.Num()) % Set.Num()]);
}

void AExplorerPawn::ViewCraft(const FString& Id)
{
	// stills: -Tour=craft:messenger [-Dist=<spans> | -DistKm=] [-Yaw= -Pitch= | -SiteAz= -SiteEl=] [-EV=]
	FlyToCraft(Universe->CraftIndex(Id));
	if (!bCraft) return;
	FlyT = 1.0;
	double V;
	if (FParse::Value(FCommandLine::Get(), TEXT("Dist="), V)) Distance = TargetDistance = V * Universe->Craft(Universe->ActiveCraft).SpanAt(Universe->JulianDate()) / 1000.0;
	if (FParse::Value(FCommandLine::Get(), TEXT("DistKm="), V)) Distance = TargetDistance = V;
	// on the ground: -SiteAz=<° from north through east> -SiteEl=<° above the local horizon>, where the camera stands
	const FCraft& Cr = Universe->Craft(Universe->ActiveCraft);
	double Az = 0, El = 0;
	const bool bAz = FParse::Value(FCommandLine::Get(), TEXT("SiteAz="), Az), bEl = FParse::Value(FCommandLine::Get(), TEXT("SiteEl="), El);
	if (Cr.Place == ECraftPlace::Surface && Universe->PositionsKm().IsValidIndex(Cr.Body))
	{
		const FVector Ck = Universe->CraftKmOf(Universe->ActiveCraft);
		const FVector Up = (Ck - Universe->PositionsKm()[Cr.Body]).GetSafeNormal();
		const FVector Pole = FVector(Universe->Catalog().Orientation(Cr.Body, Universe->JulianDate(), Universe->PositionsKm()).TransformVector(FVector::ZAxisVector)).GetSafeNormal();
		const FVector East = FVector::CrossProduct(Pole, Up).GetSafeNormal();
		const FVector North = FVector::CrossProduct(Up, East);
		const FVector Sn = (Universe->PositionsKm()[Universe->Catalog().Find("sun")] - Ck).GetSafeNormal();
		UE_LOG(LogTemp, Display, TEXT("Site %s: Sun at azimuth %.1f°, elevation %.2f° (centre)"), *Cr.Id,
			FMath::RadiansToDegrees(FMath::Atan2(FVector::DotProduct(Sn, East), FVector::DotProduct(Sn, North))),
			FMath::RadiansToDegrees(FMath::Asin(FVector::DotProduct(Sn, Up))));
	}
	if ((bAz || bEl) && Cr.Place == ECraftPlace::Surface && Universe->PositionsKm().IsValidIndex(Cr.Body))
	{
		const FVector Ck = Universe->CraftKmOf(Universe->ActiveCraft);
		const FVector Up = (Ck - Universe->PositionsKm()[Cr.Body]).GetSafeNormal();
		const FVector Pole = FVector(Universe->Catalog().Orientation(Cr.Body, Universe->JulianDate(), Universe->PositionsKm()).TransformVector(FVector::ZAxisVector)).GetSafeNormal();
		const FVector East = FVector::CrossProduct(Pole, Up).GetSafeNormal();
		const FVector North = FVector::CrossProduct(Up, East);
		const double A = Az * Astro::Deg, E = El * Astro::Deg;
		const FVector D = (North * FMath::Cos(A) + East * FMath::Sin(A)) * FMath::Cos(E) + Up * FMath::Sin(E);
		Yaw = TargetYaw = FMath::RadiansToDegrees(FMath::Atan2(D.Y, D.X));
		Pitch = TargetPitch = FMath::RadiansToDegrees(FMath::Asin(FMath::Clamp(D.Z, -1.0, 1.0)));
	}
	if (FParse::Value(FCommandLine::Get(), TEXT("Yaw="), V)) Yaw = TargetYaw = V;
	if (FParse::Value(FCommandLine::Get(), TEXT("Pitch="), V)) Pitch = TargetPitch = V;
	if (FParse::Value(FCommandLine::Get(), TEXT("YawOff="), V)) Yaw = TargetYaw = Yaw + V;
	if (FParse::Value(FCommandLine::Get(), TEXT("PitchOff="), V)) Pitch = TargetPitch = Pitch + V;
	if (FParse::Value(FCommandLine::Get(), TEXT("EV="), V)) UserEV = V;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoOrbits"))) Universe->bShowOrbits = false;
	if (FParse::Param(FCommandLine::Get(), TEXT("NoGlare"))) Universe->bGlare = false;
}
