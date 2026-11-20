// The film camera: plays a camera path (unreal/paths/*.json, recorded in the explorer) for Movie Render Queue.
// py/make_path_render.py puts one in a shot level, labelled ShotCam, and keys PathSeconds linearly in the level sequence,
// so every MRQ sample (temporal sub-frames too) sets the Universe exactly as the path says at that instant.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CameraPath.h"
#include "ShotCamera.generated.h"

class UCameraComponent;
class AUniverse;

UCLASS()
class ANTROSPHERE_API AShotCamera : public AActor
{
	GENERATED_BODY()
public:
	AShotCamera();

	/** Seconds along the path (keyed by the level sequence). */
	UPROPERTY(EditAnywhere, Interp, BlueprintReadWrite, Category = "Shot")
	float PathSeconds = 0.f;

	/** The path file (absolute, or relative to unreal/paths). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Shot")
	FString PathFile;

	/** Output width in pixels (the pixel size that sub-pixel bodies and stars are drawn at). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Shot")
	int32 OutputWidth = 1920;

	/** Exposure offset from the recorded meter, EV (positive = brighter). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Shot")
	float ExposureOffsetEV = 0.f;

	virtual void Tick(float DeltaSeconds) override;

protected:
	virtual void BeginPlay() override;

private:
	UPROPERTY(VisibleAnywhere) TObjectPtr<UCameraComponent> Camera;
	UPROPERTY() TObjectPtr<AUniverse> Universe;
	FCameraPath Path;
	float LastLogged = -1.f;
};
