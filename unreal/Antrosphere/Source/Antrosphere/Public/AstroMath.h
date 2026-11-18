// Pure astronomy math, ported from the web atlas (src/astro.ts) so both show the same sky.
// Frames: J2000 ecliptic, right-handed (x → vernal equinox, z → ecliptic north), kilometres or AU as noted.
// Unreal is left-handed: ToUnreal() maps ecliptic (x, y, z) to Unreal (x, -y, z), the same flip the build scripts use
// for geographic frames, so nothing is mirrored.
#pragma once

#include "CoreMinimal.h"

namespace Astro
{
	inline constexpr double Deg = UE_DOUBLE_PI / 180.0;
	inline constexpr double AU = 149597870.7;          // km
	inline constexpr double J2000 = 2451545.0;
	inline constexpr double Obliquity = 23.4392911 * Deg;
	inline constexpr double GaussK = 0.01720209895;      // rad/day, n = k / a^1.5

	/** Julian date from Unix milliseconds, and back. */
	inline double ToJD(double UnixMs) { return UnixMs / 86400000.0 + 2440587.5; }
	inline double FromJD(double JD) { return (JD - 2440587.5) * 86400000.0; }

	/** Ecliptic (right-handed) → Unreal axes (left-handed), unit unchanged. */
	inline FVector ToUnreal(const FVector& Ecl) { return FVector(Ecl.X, -Ecl.Y, Ecl.Z); }

	/** JPL "Keplerian elements for approximate positions of the major planets" (Standish), 1800–2050:
	 *  a AU, e, I°, L°, ϖ°, Ω° at J2000 and their rates per Julian century. */
	struct FPlanetElements
	{
		double At2000[6];
		double PerCentury[6];
	};

	/** Elements by lowercase id (mercury … neptune, pluto); nullptr if unknown. */
	ANTROSPHERE_API const FPlanetElements* FindPlanet(FName Id);

	ANTROSPHERE_API double SolveKepler(double MeanAnomaly, double Eccentricity);

	/** Classical elements (angles in radians) → ecliptic position, same unit as A. */
	ANTROSPHERE_API FVector KeplerPosition(double A, double E, double I, double Node, double ArgPeri, double MeanAnomaly);

	/** Same, from the eccentric anomaly instead of the mean anomaly (no Kepler solve). */
	ANTROSPHERE_API FVector KeplerPositionE(double A, double E, double I, double Node, double ArgPeri, double EccAnomaly);

	/** Heliocentric ecliptic position in AU. */
	ANTROSPHERE_API FVector PlanetPosition(const FPlanetElements& El, double JD);

	/** JPL SBDB small-body elements: q AU, e, i°, Ω°, ω°, perihelion time (JD). Heliocentric ecliptic AU. */
	ANTROSPHERE_API FVector SmallBodyPosition(const double (&El)[6], double JD);

	/** Geocentric ecliptic J2000 position of the Moon in km (Meeus ch. 47, ~10″ in longitude). */
	ANTROSPHERE_API FVector MoonGeocentric(double JD);

	/** Equatorial J2000 vector → ecliptic J2000. */
	ANTROSPHERE_API FVector EquatorialToEcliptic(const FVector& Eq);

	/**
	 * Body orientation in the ecliptic frame from the IAU pole (RA α0, Dec δ0) and prime meridian W, all in degrees.
	 * The returned matrix maps body-fixed axes (x → prime meridian on the equator, z → north pole) to ecliptic axes.
	 */
	ANTROSPHERE_API FMatrix BodyToEcliptic(double PoleRA, double PoleDec, double W);
}
