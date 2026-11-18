// Blueprint / Python access to AstroMath, so build scripts and checks can compare against the web atlas.
#pragma once

#include "Kismet/BlueprintFunctionLibrary.h"
#include "AstroLibrary.generated.h"

UCLASS()
class ANTROSPHERE_API UAstroLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()
public:
	/** Julian date for a UTC date and time. */
	UFUNCTION(BlueprintPure, Category = "Astro")
	static double JulianDate(const FDateTime& Utc);

	/** Heliocentric ecliptic J2000 position in AU (right-handed ecliptic axes, not Unreal axes). Zero if unknown. */
	UFUNCTION(BlueprintPure, Category = "Astro")
	static FVector PlanetPositionAU(FName Planet, double JD);

	/** Geocentric ecliptic J2000 Moon position in km (right-handed ecliptic axes). */
	UFUNCTION(BlueprintPure, Category = "Astro")
	static FVector MoonGeocentricKm(double JD);
};
