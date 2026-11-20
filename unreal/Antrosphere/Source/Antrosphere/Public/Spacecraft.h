// The spacecraft catalog (Data/spacecraft.json, py/prep_spacecraft.py from the web atlas's mission list + researched
// sizes and places in tests/spacecraft_sizes.json). Each craft is the web's GLB model imported as one static mesh
// (py/build_spacecraft.py → /Game/Spacecraft/<model>), scaled to its true largest dimension, and shown where its mission
// put it: an orbit, a flyby, a landing site, a Lagrange point or its place in the sky beyond the planets. The place is
// representative (labelled on screen), not today's position, except where noted.
#pragma once

#include "CoreMinimal.h"

enum class ECraftPlace : uint8 { Orbit, Surface, L1, L2, Trailing, Helio };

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
	double SpanM = 5;                 // true largest dimension, metres
};
