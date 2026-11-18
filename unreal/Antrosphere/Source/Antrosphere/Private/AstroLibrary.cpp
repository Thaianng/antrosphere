#include "AstroLibrary.h"
#include "AstroMath.h"

double UAstroLibrary::JulianDate(const FDateTime& Utc)
{
	return Astro::ToJD(static_cast<double>((Utc - FDateTime(1970, 1, 1)).GetTotalMilliseconds()));
}

FVector UAstroLibrary::PlanetPositionAU(FName Planet, double JD)
{
	const Astro::FPlanetElements* El = Astro::FindPlanet(Planet);
	return El ? Astro::PlanetPosition(*El, JD) : FVector::ZeroVector;
}

FVector UAstroLibrary::MoonGeocentricKm(double JD)
{
	return Astro::MoonGeocentric(JD);
}
