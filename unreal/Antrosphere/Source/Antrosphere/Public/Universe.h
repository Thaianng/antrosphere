// The whole Solar System in one level. Bodies move on the atlas's ephemeris; the scene is rebuilt around the camera
// every frame (camera at the Unreal origin) so true sizes and distances fit Large World Coordinates:
// everything nearer than NearKm is placed at true scale, farther bodies are pulled in along their line of sight with a
// logarithmic distance and scaled by the same factor, so their direction and angular size stay exact.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "BodyCatalog.h"
#include "Comets.h"
#include "Universe.generated.h"

class UStaticMeshComponent;
class UDirectionalLightComponent;
class USkyAtmosphereComponent;
class UMaterialInterface;
class UMaterialInstanceDynamic;
class ULineBatchComponent;
class UProceduralMeshComponent;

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
	int32 StarCount = 0;
	/** White of the current exposure, cd/m² (1.2 · 2^EV100); set by the pawn, sizes the point-source glare. */
	double WhiteNits = 1.0;

	/** Light reaching the camera from a body (lux): p · Φ(phase) · sunlight at the body · (R/d)², with its measured phase
	 *  curve (Data/phase_curves.json) and eclipses. 0 for the Sun. */
	double BodyLuxAtCamera(int32 Body) const;

	/** Orbit lines (a drawing aid, toggled with O). */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Look")
	bool bShowOrbits = true;

	/** Body whose orbit is highlighted. */
	int32 HighlightOrbit = INDEX_NONE;

	/** The Sun's veiling glare as a human eye sees it (CIE 146:2002 disability glare), toggled with G. */
	UPROPERTY(EditAnywhere, BlueprintReadWrite, Category = "Look")
	bool bGlare = true;

	/** Angular size of one screen pixel (radians), set by the camera each frame. A body smaller than a pixel is drawn one
	 *  pixel wide and dimmed by the same area factor, so its total light is conserved. */
	double PixelRadians = 0.0;

	/** Mean luminance of the night sky (cd/m²), from Data/photometry.json. */
	double SkyLuminance = 1.5e-4;

	/** Fraction of the Sun's disc seen from a point (heliocentric ecliptic km), every drawn body but Exclude hiding part
	 *  of it (uniform disc, true sizes). OutRed: the share of sunlight refracted into Earth's umbra (as in the materials). */
	double SunVisibleFrom(const FVector& PointKm, int32 Exclude, double* OutRed = nullptr) const;

	/** Exposure meter reading on a body (lux, as incident light on an 18 % grey card): the mean over rays through the
	 *  middle of the frame, or over the body's disc when it is small in frame, of sunlight · cos(incidence) · eclipse,
	 *  OutNightKey: the brightest of Earth's city lights among those rays (cd/m²), 0 if none. */
	double MeterLux(int32 Body, const FVector& CamKm, const FVector& LookEcl, double HalfFovRad, double* OutNightKey = nullptr) const;

	/** Veiling glare from the Sun (cd/m²) seen in an ecliptic direction from the camera, as drawn (0 with G off). */
	double GlareAt(const FVector& DirEcl) const;

	/** Mean veiling glare (cd/m²) over a frame looking along LookEcl (horizontal half field of view, width/height). */
	double GlareFrameMean(const FVector& LookEcl, double HalfFovX, double Aspect) const;

	/** Sunlight reaching a body (lux): 1/r² from its true distance to the Sun. */
	double SunlightLux(int32 Body) const;

	const FBodyCatalog& Catalog() const { return Bodies; }
	double JulianDate() const { return JD; }
	const TArray<FVector>& PositionsKm() const { return PosKm; }

	/** Rebuild the scene for a camera at CamKm (heliocentric ecliptic km); Light is the body whose sunlight we see. */
	void Place(const FVector& CamKm, int32 LitBody);

	/** The Milky Way (Data/milkyway.json): galactocentric kpc of a heliocentric ecliptic point, the Galactic centre in
	 *  heliocentric ecliptic km, and how much the view is "from outside" (0 at the Sun: the sky map, catalog stars and
	 *  deep-sky images; 1 beyond ~1 kpc: the ray-marched model), from the camera's distance to the Sun. */
	bool HasGalaxy() const { return bHasGalaxy; }
	FVector GalacticKpc(const FVector& Km) const;
	FVector GalacticCentreKm() const;
	FVector GalacticToEcliptic(const FVector& G) const { return EclToGal[0] * G.X + EclToGal[1] * G.Y + EclToGal[2] * G.Z; }
	FVector SunGalacticKpc() const { return SunGalKpc; }
	/** A galactocentric point (kpc) in heliocentric ecliptic km. */
	FVector GalacticToKm(const FVector& GalKpc) const;
	/** Sgr A*: GM/c² in km (the lens is drawn in M_Galaxy, at the galactocentric origin). */
	double SgrARgKm() const { return SgrARg; }
	/** The black hole M_Galaxy draws (key J): 0 Sgr A*, 1 M87* (Data/blackhole.json "m87"). */
	int32 ActiveHole = 0;
	int32 HoleCount() const { return Holes.Num(); }
	bool HasM87() const { return Holes.Num() > 1; }
	FVector HoleCentreKm() const { return ActiveHole == 0 || !Holes.IsValidIndex(ActiveHole) ? GalacticCentreKm() : GalacticToKm(Holes[ActiveHole].GalKpc); }
	double HoleRgKm() const { return ActiveHole == 0 || !Holes.IsValidIndex(ActiveHole) ? SgrARg : Holes[ActiveHole].RgKm; }
	/** The EHT's 20 µas FWHM in GM/c² of the active hole's impact parameter. */
	/** Radius (GM/c²) the visible flow fills, for the meter: ~10 at Sgr A*; 20 at M87*, whose broad fitted disc fills the
	 *  40 M field its median luminance was taken over. */
	double HoleFlowExtentM() const { return CineOn() ? DiscRoutM : Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].ExtentM : 10.0; }
	double HoleBlurM() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].BlurM : 3.902; }
	/** The active hole's disc axis (its spin), galactocentric axes. */
	FVector HoleAxisGal() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Axis : FVector::ZAxisVector; }
	/** Unit vector from the active hole towards the Sun, galactocentric axes. */
	FVector HoleToSunGal() const { return (SunGalKpc - (Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].GalKpc : FVector::ZeroVector)).GetSafeNormal(); }
	double GalaxyWeight() const { return GalaxyW; }
	/** Mean sky luminance (cd/m², V, through the dust) the model gives around the camera, for the exposure meter; 0 if unknown. */
	double SkyMeanNits() const;
	/** Sgr A*'s accretion flow as drawn (key B): 0 hidden (the lensed background alone), 1 visible light extrapolated from the
	 *  near-IR (default), 2 the 1.3 mm radio view like the EHT, false colour, 3 the same blurred to the EHT's 20 µas. */
	int32 FlowMode = 1;
	/** Cinematic disc (key V, visible-light mode only): the hole as if FEEDING hard, an opaque Novikov–Thorne thin disc at
	 *  10 % Eddington out to DiscRoutM (Data/thindisc.json, py/blackhole/thin_disc.py), not today's faint flow. */
	bool bCine = false;
	double DiscRoutM = 36.0;
	bool CineOn() const { return bCine && FlowMode == 1 && Holes.IsValidIndex(ActiveHole) && Holes[ActiveHole].Disc.Num() > 0; }
	/** Sgr A*'s spin a* (key K), one of Data/blackhole.json's calibrated values (0, 0.5, 0.94): it is unmeasured. */
	int32 SpinIndex = 0;
	double Spin() const { return HoleSpins().IsValidIndex(SpinIndex) ? HoleSpins()[SpinIndex].A : 0.0; }
	int32 SpinCount() const { return HoleSpins().Num(); }
	/** Median luminance of the flow's lit area in visible light, cd/m² (Data/blackhole.json). */
	double FlowTypicalNits() const
	{
		// cinematic disc: keyed 2 EV under its face-on median (×4), which keeps the hot inner disc and the Doppler-bright side
		// out of the tonemapper's shoulder (at the median the whole disc reads as a flat pastel plate)
		if (CineOn() && Holes[ActiveHole].Disc.IsValidIndex(SpinIndex)) return 4.0 * Holes[ActiveHole].Disc[SpinIndex].Typical;
		return HoleSpins().IsValidIndex(SpinIndex) ? HoleSpins()[SpinIndex].Typical : 1e5;
	}
	/** Mean diffuse starlight around the active hole at the camera, cd/m²: Sgr A*'s nuclear cluster (0 beyond 100 pc) or
	 *  M87's galaxy (0 beyond 10 kpc). */
	double NscMeanNits() const;
	/** An S-star's place on the current date, galactocentric axes, GM/c² from Sgr A*; INDEX_NONE if unknown. */
	FVector SStarRg(int32 I) const;
	/** A nuclear-cluster star's position (M from Sgr A*, galactocentric axes) on the current date. */
	FVector NscStarRg(int32 I) const;
	int32 NscStarCount() const { return NscStars.Num(); }
	const FString& NscStarName(int32 I) const { return NscStars[I].Name; }
	bool NscStarZIsStatistical(int32 I) const { return NscStars[I].bStatZ; }
	int32 SStarIndex(const FString& Id) const;
	int32 SStarCount() const { return SStars.Num(); }
	const FString& SStarId(int32 I) const { return SStars[I].Id; }
	static constexpr double KmPerKpc = 3.0856775814913673e16;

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
		FVector Pole = FVector::UpVector;                // body's north pole, Unreal world
		float Flux = 1.f;                                // (true / drawn size)² for discs below a pixel
		UStaticMeshComponent* Clouds = nullptr;          // Earth's cloud layer
		UMaterialInstanceDynamic* CloudShade = nullptr;
	};

	void Build();
	void LoadPhotometry();
	void LoadStars();
	void LoadDeepSky();
	void LoadGalaxy();
	void UpdateGalaxy();
	void LoadPhaseCurves();
	void LoadComets();
	void UpdateComets();
	void DrawOrbits();
	void SetEclipses(UMaterialInstanceDynamic* M, int32 Receiver, const FVector& SunDirUnreal, double SunRadiusRad) const;
	void Advance(double Seconds);
	double EarthNightAt(const FMatrix& BodyToEcl, const FVector& NormalEcl) const;

	FBodyCatalog Bodies;
	TArray<FVector> PosKm;
	TArray<FDrawn> Drawn_;
	FVector CameraKm = FVector::ZeroVector;
	double JD = 0;

	UPROPERTY() TObjectPtr<USceneComponent> Root;
	UPROPERTY() TObjectPtr<UDirectionalLightComponent> SunLight;
	UPROPERTY() TObjectPtr<USkyAtmosphereComponent> Sky;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> StarSphere;
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> StarPoints;   // the catalog's stars, one quad each
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> StarShade;
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> DeepSky;     // galaxies, nebulae, clusters: one calibrated image quad each
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> DeepSkyShades;
	TArray<double> DeepSkyNits;                                    // each image's NitsPerUnit, before the galaxy fade
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> SkyShade;     // the Milky Way map seen from the Sun
	double SkyNits = 0;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> GalaxyShell;      // the Milky Way from outside, ray-marched
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> GalaxyShade;
	bool bHasGalaxy = false;
	FVector EclToGal[3] = {FVector::XAxisVector, FVector::YAxisVector, FVector::ZAxisVector};
	FVector SunGalKpc = FVector(-8.275, 0, 0.0208);
	double GalaxyW = 0, GalaxyWShown = -1;
	double SgrARg = 4.297e6 * 1.476625;
	TArray<double> SkyR, SkyZ, SkyMean;                            // Data/milkyway.json sky_mean: [R][|z|] cd/m²
	struct FSStar { FString Id; double A, E, Inc, Node, Peri, Tp, P, Icd; FLinearColor Rgb; };
	TArray<FSStar> SStars;                                         // Data/blackhole.json: S2, S29, S38, S55 (GRAVITY 2022)
	FVector SkyToGal[3] = {FVector::XAxisVector, FVector::YAxisVector, FVector::ZAxisVector};
	double BhR0Pc = 8275;
	struct FFlowSpin { double A, Gamma, Amp, Typical, EhtPeak; };
	// per hole: centre (galactocentric kpc; Sgr A* at the origin), GM/c² (km; Sgr A*'s is SgrARg), the EHT blur in M, the
	// disc axis, the visible flow's colour and g power, its calibration per spin, the host's starlight (colour, the table's
	// span in decades from 1e-3 pc, its mean over directions vs radius in pc)
	struct FHole
	{
		FString Name;
		FVector GalKpc = FVector::ZeroVector, Axis = FVector::ZAxisVector;
		double RgKm = 0, BlurM = 3.902, GPow = 5, HostDec = 5, ExtentM = 10;
		FLinearColor FlowCol = FLinearColor::White, HostCol = FLinearColor::White;
		TArray<FFlowSpin> Spins;
		TArray<double> HostR, HostMean;
		struct FDisc { double TStar, Typical; };
		TArray<FDisc> Disc;   // the cinematic thin disc per spin (same order as Spins)
	};
	TArray<FHole> Holes;
	const TArray<FFlowSpin>& HoleSpins() const { static const TArray<FFlowSpin> None; return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Spins : None; }
	// the nuclear cluster's bright stars (Data/blackhole.json nsc_stars): state at NscEpoch in M and M/yr; Kepler orbits
	// about Sgr A* for those with a measured orbit, straight lines for the rest; drawn by M_Galaxy from NscTex
	struct FNscStar { FString Name; FVector P, V; bool bKepler; FLinearColor Col; double Radius; bool bStatZ; };
	TArray<FNscStar> NscStars;
	double NscEpoch = 2010.0, NscMu = 0, NscTexYear = -1e9;
	UPROPERTY() TObjectPtr<class UTexture2D> NscTex;
	void UpdateNscStars();
	void LoadBlackHole();
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> BodyPoints;   // one glare quad per body (no core: the disc is drawn)
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> BodyGlareShade;
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> CometMesh;      // one section per comet: coma, dust and ion tail blobs
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> CometShades;
	TArray<int32> CometBody;
	TArray<FCometParams> CometPar;
	double CometJD = -1e12;
	TArray<int32> BodyPointIndex;                                  // quad → body
	TMap<FName, double> BodyAlbedo;                                // geometric albedo p (Data/photometry.json)
	TArray<double> PhaseAlpha;                                     // degrees
	TMap<FName, TArray<double>> PhaseDmag;                         // Δmag(α), Data/phase_curves.json
	UPROPERTY() TObjectPtr<ULineBatchComponent> OrbitLines;
	UPROPERTY() TArray<TObjectPtr<UStaticMeshComponent>> Meshes;
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> Shades;   // keeps FDrawn's material instances alive
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> EarthLit;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> SunShade;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> Glare;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> GlareShade;

	// Earth: cloud-top height, city-light scale, and the meter's coarse night-light map (Data/earth_grid.json, 2° cells).
	double CloudTopKm = 6.0;
	double GlareAge = 25, GlarePigment = 0.5;     // CIE glare observer (Data/photometry.json "glare")
	double GlareLux = 0;                          // the Sun's illuminance at the camera × its visible fraction, this frame
	FVector GlareDirEcl = FVector::XAxisVector;
	double NightNits = 0.3;
	TArray<float> EarthNight;                     // brightest city light per 2° cell, cd/m²
};
