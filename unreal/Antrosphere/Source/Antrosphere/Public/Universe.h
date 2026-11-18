// The whole Solar System in one level. Bodies move on the atlas's ephemeris; the scene is rebuilt around the camera
// every frame (camera at the Unreal origin) so true sizes and distances fit Large World Coordinates:
// everything nearer than NearKm is placed at true scale, farther bodies are pulled in along their line of sight with a
// logarithmic distance and scaled by the same factor, so their direction and angular size stay exact.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "BodyCatalog.h"
#include "Universe.generated.h"

class UStaticMeshComponent;
class UDirectionalLightComponent;
class USkyAtmosphereComponent;
class UMaterialInterface;
class UMaterialInstanceDynamic;
class ULineBatchComponent;

UCLASS()
class ANTROSPHERE_API AUniverse : public AActor
{
	GENERATED_BODY()
public:
	AUniverse();

	/** Simulation clock, UTC. Starts at the real time when play begins. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Time")
	FDateTime SimUtc;

	/** Simulated seconds per real second (negative runs backwards). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Time")
	double TimeScale = 1.0;

	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Time")
	bool bPaused = false;

	/** Within this distance of the camera everything is at true scale (km). */
	UPROPERTY(EditAnywhere, Category = "Space")
	double NearKm = 4.0e6;

	/** Solar illuminance at 1 AU above any atmosphere (lux) and the photosphere's disc-centre luminance (cd/m²),
	 *  from Data/photometry.json. */
	double SolarLux1AU = 128000;
	double SunCenterLuminance = 2.0e9;

	/** Orbit lines (a drawing aid, toggled with O). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Look")
	bool bShowOrbits = true;

	/** Body whose orbit is highlighted. */
	int32 HighlightOrbit = INDEX_NONE;

	/** Sunlight reaching a body (lux): 1/r² from its true distance to the Sun. */
	double SunlightLux(int32 Body) const;

	const FBodyCatalog& Catalog() const { return Bodies; }
	double JulianDate() const { return JD; }
	const TArray<FVector>& PositionsKm() const { return PosKm; }

	/** Rebuild the scene for a camera at CamKm (heliocentric ecliptic km); Light is the body whose sunlight we see. */
	void Place(const FVector& CamKm, int32 LitBody);

	/** Where a body is drawn this frame (Unreal cm, camera at origin) and its drawn radius; false if not placed. */
	bool Drawn(int32 Body, FVector& OutLocation, double& OutRadius) const;

	/** Ecliptic km → Unreal cm for the current camera, with the same compression as the bodies. */
	FVector ToScene(const FVector& Km) const;

	virtual void Tick(float DeltaSeconds) override;

protected:
	virtual void BeginPlay() override;

private:
	struct FDrawn
	{
		UStaticMeshComponent* Mesh = nullptr;
		UStaticMeshComponent* Ring = nullptr;
		UMaterialInstanceDynamic* Shade = nullptr;       // photometric material, fed the true sun direction and lux each frame
		UMaterialInstanceDynamic* RingShade = nullptr;
		FVector Location = FVector::ZeroVector;
		double Radius = 0;
		FVector RingNormal = FVector::UpVector;
		double RingScale = 1;
	};

	void Build();
	void LoadPhotometry();
	void DrawOrbits();
	void SetEclipses(UMaterialInstanceDynamic* M, int32 Receiver, const FVector& SunDirUnreal, double SunRadiusRad) const;
	void Advance(double Seconds);

	FBodyCatalog Bodies;
	TArray<FVector> PosKm;
	TArray<FDrawn> Drawn_;
	FVector CameraKm = FVector::ZeroVector;
	double JD = 0;

	UPROPERTY() TObjectPtr<USceneComponent> Root;
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> SunLight;
	UPROPERTY() TObjectPtr<USkyAtmosphereComponent> Sky;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> StarSphere;
	UPROPERTY() TObjectPtr<ULineBatchComponent> OrbitLines;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Meshes;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Shades;   // keeps FDrawn's material instances alive
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> EarthLit;
};
