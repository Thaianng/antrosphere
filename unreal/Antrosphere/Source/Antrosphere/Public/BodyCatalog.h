// The Solar System catalog shared with the web atlas: Data/bodies.json, written by unreal/tests/export_bodies.mjs from
// src/bodies.ts. Positions follow the atlas exactly (main.ts updateBodies / moonRel), in heliocentric ecliptic km.
#pragma once

#include "CoreMinimal.h"

enum class EBodyKind : uint8 { Star, Planet, Dwarf, Moon, Asteroid, Comet, Satellite, Other };

struct FBodyAtmosphere
{
	double HeightKm = 0;
	FVector RayleighPerKm = FVector::ZeroVector;   // RGB scattering coefficients, 1/km
	double MiePerKm = 0;
	double RayleighScaleHeightKm = 8;
	double MieScaleHeightKm = 1.2;
	double MieG = 0.76;
};

struct FBody
{
	FName Id;
	FString Name;          // English, from the atlas
	FString NameVi;        // Vietnamese label shown in the app
	EBodyKind Kind = EBodyKind::Other;
	FName ParentId;
	int32 Parent = INDEX_NONE;
	double RadiusKm = 1;
	double Flattening = 0;
	bool bHasPole = false;
	double Pole[4] = {0, 90, 0, 0};          // RA°, Dec°, W0°, W°/day (IAU)
	bool bHasElements = false;
	double El[2][6] = {};                    // JPL planet elements at J2000 and per century
	bool bHasSmall = false;
	double Small[6] = {};                    // SBDB: q, e, i, Ω, ω, Tp(JD)
	bool bHasMoonOrbit = false;
	double MoonA = 0, MoonP = 1, MoonL0 = 0, MoonInc = 0;   // circular orbit in the parent's equator
	double RingInnerKm = 0, RingOuterKm = 0;
	TOptional<FBodyAtmosphere> Atmosphere;
	FLinearColor Tint = FLinearColor::White;
	FString Description;
};

class ANTROSPHERE_API FBodyCatalog
{
public:
	/** Loads <Project>/Data/bodies.json. Returns false (and logs) if the file is missing or malformed. */
	bool Load();

	const TArray<FBody>& Bodies() const { return List; }
	int32 Find(FName Id) const { const int32* I = Index.Find(Id); return I ? *I : INDEX_NONE; }

	/** Heliocentric ecliptic J2000 position in km of every body at a Julian date (UT). Satellites without data stay at their parent. */
	void Positions(double JD, TArray<FVector>& OutKm) const;

	/** Body-fixed axes (x → prime meridian, z → north) to ecliptic, at JD; moons are tidally locked to their parent. */
	FMatrix Orientation(int32 Body, double JD, const TArray<FVector>& PositionsKm) const;

private:
	TArray<FBody> List;
	TMap<FName, int32> Index;
};
