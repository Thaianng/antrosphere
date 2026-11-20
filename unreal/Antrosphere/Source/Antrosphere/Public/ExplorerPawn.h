// The explorer's eye: orbits a focused body, zooms from its surface to the edge of the Solar System and flies between
// bodies. The camera stays at the Unreal origin; AUniverse moves the Solar System around it.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Pawn.h"
#include "CameraPath.h"
#include "ExplorerPawn.generated.h"

class UCameraComponent;
class AUniverse;

UCLASS()
class ANTROSPHERE_API AExplorerPawn : public APawn
{
	GENERATED_BODY()
public:
	AExplorerPawn();

	/** The camera's fixed physical exposure (ISO 100, 1/250 s, f/16): EV100 15.966; the meter's choice goes in as a bias. */
	static constexpr double BaseEV = 15.966;
	static void SetupCamera(UCameraComponent* C);
	/** Camera path state for the HUD (recording, playing, last message); empty when idle. */
	FString PathStatus() const;

	AUniverse* GetUniverse() const { return Universe; }
	int32 FocusBody() const { return Focus; }
	/** Camera height above the focused body's surface, km. */
	double Altitude() const;
	/** Exposure: EV100 the camera uses now, and the photographer's offset set with [ and ]. */
	double ExposureEV100() const { return CurrentEV100; }
	double ExposureOffsetEV() const { return UserEV; }

	/** True while flying from one body to another. */
	bool IsFlying() const { return FlyT < 1.0; }

	/** Fly to a body by catalog index; the view ends at a distance that frames it. */
	void FlyTo(int32 Body);

	/** The Milky Way from outside (H): the orbit pivots on the Galactic centre, tens of kpc out. */
	void FlyToGalaxy();
	/** Fly to a black hole (key J: the next one; Universe->Holes): its arrival distance and inclination, Earth's side. */
	void FlyToHole(int32 Hole);
	bool InGalaxy() const { return bGalaxy; }
	/** Orbiting a spacecraft (key C; Universe->ActiveCraft). */
	bool InCraft() const { return bCraft; }
	void FlyToCraft(int32 I);
	FVector CameraKm() const { return CamKm; }

	virtual void Tick(float DeltaSeconds) override;
	virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
	virtual void PossessedBy(AController* NewController) override;

protected:
	virtual void BeginPlay() override;

private:
	FVector OrbitOffsetKm() const;
	double FramingDistance(int32 Body) const;
	void Pick();

	void Look(float V) { if (bDragging) TargetYaw += V * 0.25; }
	void LookUp(float V) { if (bDragging) TargetPitch = FMath::Clamp(TargetPitch + V * 0.25, -89.0, 89.0); }
	void Zoom(float V);
	void FocusIndex(int32 N);
	void NextMoon();
	void Faster();
	void Slower();
	void UpdateExposure(float DeltaSeconds);
	void UpdateEhtPass();
	UPROPERTY() TArray<TObjectPtr<class UMaterialInstanceDynamic>> EhtPasses;

	UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> Camera;
	UPROPERTY() TObjectPtr<AUniverse> Universe;

	int32 Focus = INDEX_NONE;
	bool bGalaxy = false;             // orbiting the Galactic centre (Focus stays the Sun)
	bool bCraft = false;              // orbiting a spacecraft (Focus = the world it is shown at)
	void NextCraft(int32 Dir);
	void ViewCraft(const FString& Id);
	double Distance = 20000;          // km from the focus centre
	double TargetDistance = 20000;
	double Yaw = 200, Pitch = 15;     // degrees, around the focus in ecliptic axes
	double TargetYaw = 200, TargetPitch = 15;
	bool bDragging = false;
	double UserEV = 0;            // photographer's offset, EV ([ darker, ] brighter)
	double MeteredEV = 1e9;       // EV100 metered on the focused body (1e9 = meter at once)
	double CurrentEV100 = 15.97;
	double FixedEV100 = TNumericLimits<double>::Max();   // -EV100= for stills: an absolute exposure, no meter
	float PressTime = 0;

	// fly-to
	double FlyT = 1.0;
	// frame-rate cap for power (see BeginPlay)
	float MaxFpsActive = 60.f, MaxFpsIdle = 15.f, AppliedFps = -1.f;
	double ActiveUntil = 0;
	double CineRoll = 0;   // camera roll that levels the cinematic disc
	void UpdateFrameCap(bool bMoving);
	FVector FlyFromKm = FVector::ZeroVector;
	FVector FlyFromLook = FVector::XAxisVector;
	FVector CamKm = FVector::ZeroVector;
	FVector CamRelKm = FVector::ZeroVector;   // from the focus (the hole in the Galaxy view): exact, for stellar holes
	/** Direction from the active hole to the camera, galactocentric: Earth's side, or Incl° from the disc axis (Az° round it). */
	FVector HoleViewDir(double Incl, double Az) const;
	FVector LookDir = FVector::XAxisVector;   // ecliptic

	// Camera paths (P key, R live recording, L play, Delete; -Path=<file> [-PlayPath]): unreal/paths/*.json
	FCameraPath Path;
	FString PathFile;
	bool bRecording = false, bPlaying = false, bPlayAtStart = false, bPrePlayPaused = false;
	double RecordClock = 0, PathClock = 0, PrePlayScale = 1, PathMsgUntil = 0;
	FVector PlayedRelKm = FVector::ZeroVector;
	FString PathMsg;
	FPathKey CaptureKey(double T) const;
	FString NewPathFile(const TCHAR* Kind) const;
	void Notify(const FString& Msg);
	void AddKey();
	void DropKey();
	void ToggleRecord();
	void RecordTick(float DeltaSeconds);
	void TogglePlay();
	void StopPlay();
	bool PathTick(float DeltaSeconds);

	// Self-test / stills from the command line: -Tour=earth,moon,saturn -ShotDir=C:/x [-Date=2026-11-18T01:30:00 -Yaw=.. -Pitch=.. -Dist=<radii>]
	// Each stop is framed at once (no flight), held a few seconds for textures to stream, saved as <ShotDir>/<id>.png; then the app quits.
	void TourTick(float DeltaSeconds);
	void View(int32 Body);
	void ViewGalaxy();
	TArray<FString> Tour;
	FString ShotDir;
	int32 TourStep = -1;
	double TourClock = 0;
	// frames rendered on this tour step, and the GPU's time summed over them after the first 8 (the timing log)
	int32 TourFrames = 0;
	double TourGpuMs = 0, TourGpuMax = 0;
	bool bShotRequested = false;
};
