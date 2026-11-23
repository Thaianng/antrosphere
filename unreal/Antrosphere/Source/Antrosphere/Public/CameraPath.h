// Camera paths for films: bookmarks (key P) and live recordings (key R) of the explorer's view, previewed in the app
// (key L) and rendered with Movie Render Queue by AShotCamera (./path_render.sh). One JSON file per path in unreal/paths/.
//
// A key holds everything the frame depends on: the simulation time (JD), what the camera orbits (a body, or a black hole
// in the Galaxy view), the camera's offset from it in heliocentric ecliptic km, its axes, field of view, the exposure the
// meter had chosen, and the look toggles. Between keys around the same focus the offset is interpolated as log-distance
// and direction (cubic Hermite, Catmull-Rom tangents, at rest at the first and last key and wherever the focus changes);
// between keys around different foci the camera flies like the explorer's fly-to (log distance from the new focus, eased).
#pragma once

#include "CoreMinimal.h"

class AUniverse;

struct ANTROSPHERE_API FPathKey
{
	double T = 0;                                         // seconds on the path
	double JD = 0;                                        // simulation time (UTC Julian date)
	FString Focus;                                        // body id ("earth"), or "hole:<id>" (Galaxy view, that hole)
	FVector RelKm = FVector(0, -20000, 0);                // camera − focus centre, heliocentric ecliptic km
	FVector Fwd = FVector::XAxisVector;                   // camera forward and up, Unreal world axes
	FVector Up = FVector::ZAxisVector;
	double Fov = 50, EV100 = 15.97;                       // horizontal degrees; exposure the meter chose
	int32 Flow = 1, Feed = 0, Spin = 0;
	bool bStreaks = true, bGlare = true, bOrbits = true;
	/** "lock": the key rides its focus body's rotation (a camera on a surface or a time-lapse over a spinning planet):
	 *  rel_km, fwd and up are as at the key's own JD, carried by the body's rotation to the frame's time. */
	bool bLock = false;
	double SkyEV = 1.0e9;   // "sky_ev": AUniverse::SkyEV (illustrative sky exposure)
	bool bRadar = false;
	bool bEnhanced = false;   // "enhanced": AUniverse::bEnhancedColour (MD3 enhanced colour on terrain drapes)
	int32 Craters = 0;   // "craters": AUniverse::TerrainCraters
	bool bSodium = false;   // "sodium": AUniverse::bSodium   // "radar": AUniverse::bRadar
	FString Cutaway;   // "cutaway": AUniverse::CutawayBody
	FString Markers;   // "markers": AUniverse::SetMarkers spec
	double LockJD = 0.0;   // "lock_jd": the date rel/fwd/up were written for (default: the key's own jd)
	bool IsHole() const { return Focus.StartsWith(TEXT("hole:")); }
	bool IsCraft() const { return Focus.StartsWith(TEXT("craft:")); }
	FString HoleId() const { return Focus.RightChop(5); }
};

/** The camera a path gives at one instant (the Universe has been set to it). */
struct FPathView
{
	FVector CamKm = FVector::ZeroVector, RelKm = FVector::ZeroVector;
	int32 Focus = INDEX_NONE;
	bool bGalaxy = false, bCraft = false;
	FQuat Rot = FQuat::Identity;
	double Fov = 50, EV100 = 15.97, Rate = 0;
};

class ANTROSPHERE_API FCameraPath
{
public:
	TArray<FPathKey> Keys;
	/** A live recording (dense keys) rather than bookmarks. */
	bool bLive = false;

	double Duration() const { return Keys.Num() ? Keys.Last().T : 0.0; }
	bool Load(const FString& File);
	bool Save(const FString& File) const;

	/** Set the Universe to the path at T seconds (time, hole, look toggles, camera place) and place the scene for a view
	 *  ViewWidthPx pixels wide, exposed at the path's EV100 + ExtraEV (brighter < 0). Returns the camera to use. */
	FPathView Apply(AUniverse* U, double T, double ViewWidthPx, double DeltaSeconds, double ExtraEV = 0.0) const;

	/** unreal/paths, created if missing. */
	static FString Dir();
	/** A path file name: absolute, or relative to Dir() (".json" added if missing). */
	static FString Resolve(const FString& Name);
};
