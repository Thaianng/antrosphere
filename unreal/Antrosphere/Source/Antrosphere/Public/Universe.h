// The whole Solar System in one level. Bodies move on the atlas's ephemeris; the scene is rebuilt around the camera
// every frame (camera at the Unreal origin) so true sizes and distances fit Large World Coordinates:
// everything nearer than NearKm is placed at true scale, farther bodies are pulled in along their line of sight with a
// logarithmic distance and scaled by the same factor, so their direction and angular size stay exact.
#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "BodyCatalog.h"
#include "Comets.h"
#include "MercurySodium.h"
#include "Spacecraft.h"
#include "Components/LineBatchComponent.h"
#include "Universe.generated.h"

class UStaticMeshComponent;
class UDirectionalLightComponent;
class USkyAtmosphereComponent;
class UMaterialInterface;
class UMaterialInstanceDynamic;
class ULineBatchComponent;
class UProceduralMeshComponent;
class ACesiumGeoreference;
class ACesium3DTileset;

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
	/** Mercury's sodium tail (key T, -Sodium[=gain]): physically simulated, invisible to the eye, so drawn boosted by
	 *  SodiumGain like a narrow-band sodium image and labelled as such. */
	bool bSodium = false;
	/** MESSENGER MD3 enhanced colour on terrain-site drapes (key Y, -Enhanced): a labelled false-colour view. */
	bool bEnhancedColour = false;
	// light scattered from sunlit terrain into a ground site's shadows (-NoFill turns it off)
	bool bTerrainFill = true;
	// illustrative markers (labelled "minh hoạ" in films): "<body>:axis" spin axis through the poles, "<body>:stake@lon[,lat]"
	// a red stake standing on that body-fixed point, "<body>:equator"; ';'-separated. -Markers="…", path key "markers"
	void SetMarkers(const FString& Spec);
	// illustrative cutaway ("minh hoạ"): a 90° orange-slice wedge out of the body facing the camera, its edge on the spin
	// axis, the two cut faces painted with the interior layers (UpdateCutaway). -Cutaway=<body id>, path key "cutaway"
	FName CutawayBody;
	// illustrative: Arecibo radar brightness of the north pole glowing over a ground site there (-Radar, path "radar")
	bool bRadar = false;
	// illustrative: a terrain site's fine grid refined ×TerrainCraters (≤ 1600² vertices) and seeded with small craters below
	// the DEM's resolution (0 = off). -Craters=<n>, path key "craters"; BuiltCraters = what the built terrain has
	int32 TerrainCraters = 0;
	int32 BuiltCraters = 0;
	FString MarkerSpec;
	// illustrative: the sky (stars, Milky Way, deep sky) exposed on its own at SkyEV like a double exposure, when the frame's
	// exposure is brighter than that (a sunlit ground hides every star). 1e9 = off (the physical sky). -SkyEV=<ev>, path "sky_ev"
	double SkyEV = 1.0e9;
	double SkyBoost() const { return SkyEV > 1.0e8 ? 1.0 : FMath::Max(1.0, WhiteNits / (1.2 * FMath::Pow(2.0, SkyEV))); }
	double TerrainFillFraction = 0.01;
	double SodiumGain = 3e4;
	double SodiumRayleighAt1e6() const { return MercurySodium::LastRayleighAt1e6; }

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
	/** Jump the clock (camera paths) and recompute the bodies' places at once. */
	void SetTime(const FDateTime& T) { SimUtc = T; Advance(0); }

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
	/** The black hole M_Galaxy draws (key J): 0 Sgr A*, 1 M87* (Data/blackhole.json "m87"), then Data/holes.json
	 *  (py/blackhole/holes.py: other galaxies' centres, X-ray binaries, dormant and lone stellar holes). */
	int32 ActiveHole = 0;
	int32 HoleCount() const { return Holes.Num(); }
	bool HasM87() const { return Holes.Num() > 1; }
	int32 HoleIndex(const FString& Id) const { return Holes.IndexOfByPredicate([&](const FHole& H) { return H.Id == Id; }); }
	/** Arrival framing (key J): distance in GM/c² and the angle from the disc axis (−1 = Earth's side). */
	double HoleViewDistM(int32 I) const { return I >= 2 && Holes.IsValidIndex(I) ? Holes[I].ViewDistM : 30.0; }
	double HoleViewIncl(int32 I) const { return I >= 2 && Holes.IsValidIndex(I) ? Holes[I].ViewIncl : -1.0; }
	bool HoleRadio() const { return Holes.IsValidIndex(ActiveHole) && Holes[ActiveHole].bRadio; }
	FString HoleName() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Name : FString(); }
	FString HoleTitle() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Title : FString(); }
	FString HoleNote() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Note : FString(); }
	FString HoleSpinNote() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].SpinNote : FString(); }
	double HoleRealRate() const { return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].RealRate : 0.0; }
	FVector HoleCentreKm() const { return HoleCentreKmOf(ActiveHole); }
	FVector HoleCentreKmOf(int32 I) const { return I == 0 || !Holes.IsValidIndex(I) ? GalacticCentreKm() : GalacticToKm(Holes[I].GalKpc); }
	FString HoleIdOf(int32 I) const { return Holes.IsValidIndex(I) ? Holes[I].Id : FString(); }
	/** The camera relative to the active hole, km, set by the pawn from its orbit (CameraKm − HoleCentreKm loses the
	 *  last digits 2 kpc from the Sun, where a stellar hole's GM/c² is ~30 km). */
	FVector CamRelHoleKm = FVector::ZeroVector;
	bool bCamRelHole = false;
	FVector CameraFromHoleKm() const { return bCamRelHole ? CamRelHoleKm : CameraKm - HoleCentreKm(); }
	double HoleRgKm() const { return ActiveHole == 0 || !Holes.IsValidIndex(ActiveHole) ? SgrARg : Holes[ActiveHole].RgKm; }
	/** The EHT's 20 µas FWHM in GM/c² of the active hole's impact parameter. */
	/** Radius (GM/c²) the visible flow fills, for the meter: ~10 at Sgr A*; 20 at M87*, whose broad fitted disc fills the
	 *  40 M field its median luminance was taken over. */
	double HoleFlowExtentM() const { return DiscOn() ? FMath::Min(DiscRoutM(), 36.0) : Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].ExtentM : 10.0; }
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
	/** Feeding (key V, visible-light mode only): 0 = the hole as it is (Sgr A*, M87*: their faint hot flow; X-ray binaries
	 *  and quasars: their measured thin disc; dormant and lone holes: none), 1–3 = AS IF it fed at 1 %, 10 %, 30 % of
	 *  Eddington: an opaque Novikov–Thorne thin disc (Data/thindisc.json, py/blackhole/thin_disc.py), labelled on screen. */
	int32 FeedIndex = 0;
	static double FeedRate(int32 I) { static const double R[4] = {0.0, 0.01, 0.1, 0.3}; return R[FMath::Clamp(I, 0, 3)]; }
	/** The drawn thin disc's accretion rate as a fraction of Eddington, 0 = no disc. */
	double DiscRate() const
	{
		if (FlowMode != 1 || !Holes.IsValidIndex(ActiveHole) || Holes[ActiveHole].Disc.Num() == 0) return 0;
		return FeedIndex > 0 ? FeedRate(FeedIndex) : Holes[ActiveHole].RealRate;
	}
	bool DiscOn() const { return DiscRate() > 0; }
	/** The disc's turbulent streaks (key X; an illustration of MRI turbulence sheared by the rotation, labelled). */
	bool bDiscStreaks = true;
	double LastFrameSeconds = 1.0 / 60.0;
	bool CineOn() const { return FeedIndex > 0 && DiscOn(); }
	double DiscRoutM() const { return !Holes.IsValidIndex(ActiveHole) ? 36.0 : FeedIndex > 0 ? Holes[ActiveHole].CineRoutM : Holes[ActiveHole].RealRoutM; }
	/** The disc table's spin (thindisc.json order) nearest the hole's: 0.001, 0.5, 0.94, 0.998. */
	int32 DiscSel() const
	{
		int32 Best = 0;
		for (int32 I = 1; I < DiscSpins.Num(); ++I) if (FMath::Abs(DiscSpins[I] - Spin()) < FMath::Abs(DiscSpins[Best] - Spin())) Best = I;
		return Best;
	}
	TArray<double> DiscSpins, DiscRates;
	/** Sgr A*'s spin a* (key K), one of Data/blackhole.json's calibrated values (0, 0.5, 0.94): it is unmeasured. */
	int32 SpinIndex = 0;
	double Spin() const { return HoleSpins().IsValidIndex(SpinIndex) ? HoleSpins()[SpinIndex].A : 0.0; }
	int32 SpinCount() const { return HoleSpins().Num(); }
	/** Median luminance of the flow's lit area in visible light, cd/m² (Data/blackhole.json). */
	double FlowTypicalNits() const
	{
		// cinematic disc: keyed 2 EV under its face-on median (×4), which keeps the hot inner disc and the Doppler-bright side
		// out of the tonemapper's shoulder (at the median the whole disc reads as a flat pastel plate)
		if (DiscOn() && Holes[ActiveHole].Disc.IsValidIndex(DiscSel()))
		{
			// log-log on the rate grid
			const TArray<double>& T = Holes[ActiveHole].Disc[DiscSel()].Typical;
			const double X = FMath::LogX(10.0, DiscRate());
			int32 I = 0;
			while (I < DiscRates.Num() - 2 && X > FMath::LogX(10.0, DiscRates[I + 1])) ++I;
			if (T.Num() != DiscRates.Num() || T.Num() < 2) return 1e5;
			const double F = FMath::Clamp((X - FMath::LogX(10.0, DiscRates[I])) / (FMath::LogX(10.0, DiscRates[I + 1]) - FMath::LogX(10.0, DiscRates[I])), 0.0, 1.0);
			return 4.0 * FMath::Pow(10.0, FMath::Lerp(FMath::LogX(10.0, T[I]), FMath::LogX(10.0, T[I + 1]), F));
		}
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

	/** Spacecraft (key C, Data/spacecraft.json): the one drawn, and where each is shown (heliocentric ecliptic km). */
	int32 ActiveCraft = INDEX_NONE;
	int32 CraftCount() const { return Crafts.Num(); }
	const FCraft& Craft(int32 I) const { return Crafts[I]; }
	int32 CraftIndex(const FString& Id) const { return Crafts.IndexOfByPredicate([&](const FCraft& C) { return C.Id == Id; }); }
	FVector CraftKmOf(int32 I) const;
	FQuat CraftRotationOf(int32 I) const;
	double CraftRadiusKm(int32 I) const { return Crafts.IsValidIndex(I) ? Crafts[I].SpanM / 2000.0 : 0.005; }
	/** The ground a surface craft stands on, if drawn close up (Moon, Mars, Venus, Titan): its mean albedo, and the share
	 *  of the sunlight above the atmosphere that reaches it (1 on the Moon and Mars; the clouds/haze of Venus and Titan). */
	bool CraftGround(int32 I, double* OutAlbedo = nullptr, double* OutTransmit = nullptr) const;
	/** The light falling on a surface craft's ground, lux (the Sun's height and setting disc, atmosphere, eclipses). */
	double CraftGroundLux(int32 I) const;
	/** The colour of the light there (white; reddened under Venus's clouds, orange under Titan's haze). */
	FLinearColor CraftLightTint(int32 I) const;
	/** Is the close-up ground patch drawn now. */
	bool GroundShown() const;
	/** Real ground streamed under a craft on Earth (Google 3D Tiles via Cesium ion), and whether it has reached the foot. */
	bool EarthTilesShown() const { return EarthTileset && EarthTilesGround && EarthTilesWanted(); }
	/** The craft's real position at the current time, if its track covers it (heliocentric ecliptic km).
	 *  OutExtrapolated: a satellite read past its TLE table (two-body from the nearest row). */
	bool CraftTrackKm(int32 I, FVector& OutKm, bool* OutExtrapolated = nullptr) const;
	// a probe's Sun-centred position at any date from its Horizons table (no flyby blending): trails
	bool CraftHelioKm(int32 I, double AtJD, FVector& OutRelSunKm) const;
	/** Where the craft is shown, in Vietnamese: real (and from what) or representative, and its height or distance. */
	FString CraftPlaceText(int32 I) const;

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
	void LoadCrafts();
	void LoadCraftTracks();
	TArray<FCraftTrack> CraftTracks;
	void PlaceCraft();
	TArray<FCraft> Crafts;
	UPROPERTY() TObjectPtr<UStaticMeshComponent> CraftMesh;
	FString CraftMeshModel;
	// the close-up ground under a lander or rover: a disc of the true sphere 20 km across the site, scanned detail
	void BuildGround(int32 I);
	void BuildTerrain(const FString& Name, const FVector& SiteKm, const FVector& East, int32 Body);
	double TerrainHoleCos = 2.0;              // a gnomonic site's cap the globe leaves out (2: none)
	FVector TerrainHoleDir = FVector::UpVector; // its centre, globe mesh frame
	int32 HoleBody = INDEX_NONE;
	void PlaceGround();
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> GroundPatch;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> GroundShade;
	int32 GroundCraft = INDEX_NONE;
	int32 HiddenGlobe = INDEX_NONE;   // the body whose globe a terrain site's ground replaces near the camera
	bool EarthTilesWanted() const;
	void PlaceEarthTiles();
	UPROPERTY() TObjectPtr<ACesiumGeoreference> EarthGeo;
	UPROPERTY() TObjectPtr<ACesium3DTileset> EarthTileset;
	int32 EarthTilesCraft = INDEX_NONE;
	double EarthTilesLiftCm = 0;
	bool EarthTilesGround = false;
	bool bNoIonToken = false;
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
	double GalaxyW = 0, GalaxyWShown = -1, SkyBoostShown = -1;
	double SgrARg = 4.297e6 * 1.476625;
	TArray<double> SkyR, SkyZ, SkyMean;                            // Data/milkyway.json sky_mean: [R][|z|] cd/m²
	FVector GalToSky[3] = {FVector::XAxisVector, FVector::YAxisVector, FVector::ZAxisVector};   // galactocentric → l, b axes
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
		// the thin disc per table spin (DiscSpins): T scale at Eddington (T ∝ rate^¼), meter key on the DiscRates grid
		struct FDisc { double TStarEdd; TArray<double> Typical; };
		TArray<FDisc> Disc;
		// Data/holes.json: id, Vietnamese title and notes, the measured disc (rate 0 = none) and the disc drawn when fed
		// (V), the Earth sky as background (a hole within a few kpc), the radio modes (Sgr A*, M87*), arrival framing
		FString Id, Title, Note, SpinNote;
		double RealRate = 0, RealRoutM = 36, CineRoutM = 36, ViewDistM = 30, ViewIncl = -1;
		bool bLocalSky = false, bRadio = false;
		FVector SkyToGal[3] = {FVector::XAxisVector, FVector::YAxisVector, FVector::ZAxisVector};
		// companion stars on Kepler orbits about the hole (sky-plane elements, a in M, P and T_peri in years)
		struct FComp { FString Name; double A, E, Inc, Node, Peri, Tp, P, Radius; FLinearColor Col; };
		TArray<FComp> Comps;
	};
	TArray<FHole> Holes;
	const TArray<FFlowSpin>& HoleSpins() const { static const TArray<FFlowSpin> None; return Holes.IsValidIndex(ActiveHole) ? Holes[ActiveHole].Spins : None; }
	// the nuclear cluster's bright stars (Data/blackhole.json nsc_stars): state at NscEpoch in M and M/yr; Kepler orbits
	// about Sgr A* for those with a measured orbit, straight lines for the rest; drawn by M_Galaxy from NscTex
	struct FNscStar { FString Name; FVector P, V; bool bKepler; FLinearColor Col; double Radius; bool bStatZ; };
	TArray<FNscStar> NscStars;
	double NscEpoch = 2010.0, NscMu = 0, NscTexYear = -1e9;
	int32 NscTexHole = -1, NscTexW = 0;
	FVector CompRg(const FHole& Ho, const FHole::FComp& C) const;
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
	FSodiumModel SodiumModel;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> SodiumShade;
	double SodiumJD = -1e12;
	bool bSodiumDrawn = false;
	static constexpr int32 SodiumSection = 60;   // CometMesh section (comets use 0…N−1)
	void UpdateSodium();
	TArray<int32> BodyPointIndex;                                  // quad → body
	TMap<FName, double> BodyAlbedo;                                // geometric albedo p (Data/photometry.json)
	TArray<double> PhaseAlpha;                                     // degrees
	TMap<FName, TArray<double>> PhaseDmag;                         // Δmag(α), Data/phase_curves.json
	UPROPERTY() TObjectPtr<ULineBatchComponent> OrbitLines;
	struct FMarker { int32 Body = INDEX_NONE; int32 Craft = INDEX_NONE; int32 Kind = 0; double LonDeg = 0, LatDeg = 0; };
	TArray<FMarker> Markers;
	void DrawMarkers();
	UPROPERTY() TArray<TObjectPtr<class UInstancedStaticMeshComponent>> MarkerMeshes;   // axis, stake, equator
	UPROPERTY() TArray<TObjectPtr<UMaterialInstanceDynamic>> MarkerShades;
	UPROPERTY() TObjectPtr<UProceduralMeshComponent> CutCaps;
	UPROPERTY() TObjectPtr<UMaterialInstanceDynamic> CutShade;
	int32 CutShown = INDEX_NONE;
	void UpdateCutaway();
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
