// The spacecraft catalog (Data/spacecraft.json, py/prep_spacecraft.py from the web atlas's mission list + researched
// sizes and places in tests/spacecraft_sizes.json). Each craft is the web's GLB model imported as one static mesh
// (py/build_spacecraft.py → /Game/Spacecraft/<model>), scaled to its true largest dimension, and shown where its mission
// put it: an orbit, a flyby, a landing site, a Lagrange point or its place in the sky beyond the planets. The place is
// representative (labelled on screen), not today's position, except where noted.
#pragma once

#include "CoreMinimal.h"

enum class ECraftPlace : uint8 { Orbit, Surface, L1, L2, Trailing, Helio };

/** A stage of a craft's life with its own model (BepiColombo: cruise stack → MPO + Mio after the MTM left → MPO alone). */
struct FCraftPhase
{
	double FromJD = 0;
	FString Model, Credit, SpanNote;
	double SpanM = 0;   // its own largest dimension (0: the craft's)
};

struct FCraft
{
	FString Id, Name, Model, KindVi, Years, Agency, Summary, Credit, PlaceNote, SpanNote;
	TArray<FString> Details;
	FName BodyId;
	int32 Body = INDEX_NONE;          // catalog index of the body it is shown at (the Sun for heliocentric places)
	ECraftPlace Place = ECraftPlace::Orbit;
	double AltKm = 500;               // orbit / flyby height above the surface
	double LatDeg = 0, LonDeg = 0;    // landing site, planetocentric, east-positive
	double DistAu = 0, RaDeg = 0, DecDeg = 0;   // heliocentric: distance and J2000 direction from the Sun
	double GroundAlbedo = 0;   // the ground's albedo at a landing site, from the drawn map (0: unknown)
	FVector ModelUp = FVector::ZAxisVector;   // the model axis that is up when it stands on the ground
	double SurfaceRadiusKm = 0;       // on a body with a real shape: the site's distance from the centre (0: the sphere)
	FVector SurfaceNormal = FVector::ZeroVector;   // and the facet's outward normal there, body-fixed geographic axes
	double SpanM = 5;                 // true largest dimension, metres
	FString Terrain;                  // a site's real terrain, Data/terrain/<Terrain>.bin (py/prep_terrain.py); no model
	int32 Track = INDEX_NONE;         // its real positions over time (FCraftTrack), if any
	TArray<FCraftPhase> Phases;       // later configurations, in date order (Data/spacecraft.json "phases")
	const FString& ModelAt(double JD) const { const FCraftPhase* P = PhaseAt(JD); return P ? P->Model : Model; }
	const FString& CreditAt(double JD) const { const FCraftPhase* P = PhaseAt(JD); return P && !P->Credit.IsEmpty() ? P->Credit : Credit; }
	double SpanAt(double JD) const { const FCraftPhase* P = PhaseAt(JD); return P && P->SpanM > 0 ? P->SpanM : SpanM; }
	const FString& SpanNoteAt(double JD) const { const FCraftPhase* P = PhaseAt(JD); return P && !P->SpanNote.IsEmpty() ? P->SpanNote : SpanNote; }
	const FCraftPhase* PhaseAt(double JD) const
	{
		const FCraftPhase* Best = nullptr;
		for (const FCraftPhase& P : Phases) if (JD >= P.FromJD) Best = &P;
		return Best;
	}
};

/** One table of a craft's real positions (Data/craft_tracks.bin, py/prep_craft_tracks.py): rows every Step ms from T0
 *  (the last may fall at Last instead) relative to the body Centre, J2000 ecliptic. Six columns (km, km/s): read with
 *  two-body orbits forward and back from the rows either side, blended (the web atlas's tableAt). Three (km): linear. */
struct FTrackSeg
{
	FName Centre;
	int32 Body = INDEX_NONE;
	double T0 = 0, Step = 1, Last = 0;
	int32 Cols = 6, N = 0;
	TArray<double> Rows;
	double End() const { return Last > 0 ? Last : T0 + (N - 1) * Step; }
};

/** Kind 0: a deep-space probe (JPL Horizons; heliocentric segments plus finer planet-centred ones near flybys and in
 *  orbit). 1: a telescope at Sun–Earth L2 (Horizons, daily). 2: an Earth satellite (SGP4 from the TLE of epoch Epoch). */
struct FCraftTrack
{
	uint8 Kind = 0;
	double Epoch = 0;   // Unix ms
	/** The web atlas's attitude (src/main.ts): 1 LVLH (model +Y along the velocity, +Z to nadir: the ISS as flown), 2 +Z to
	 *  the Sun (JWST's sunshield, Parker's heat shield), 3 +Z (the dish) to Earth; +Y toward ecliptic north. Model axes
	 *  are glTF's, after Rot (three.js XYZ Euler, radians: the web's PROBE_ROT). */
	uint8 Attitude = 0;
	FVector Rot = FVector::ZeroVector;
	TArray<FTrackSeg> Segs;
};
