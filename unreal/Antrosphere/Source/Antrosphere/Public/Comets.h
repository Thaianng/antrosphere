// Comet comae and tails as light-carrying particles (Finson–Probstein dust model, aberrated ion tail, 1/ρ coma),
// calibrated to the comet's total magnitude law m1 = M1 + 5 log Δ + K1 log r. Parameters: Data/comets.json.
#pragma once

#include "CoreMinimal.h"

/** One piece of a piecewise light curve (Yoshida): from T0 to T1 days after perihelion, m1 = M1 + 5 log Δ + K1 log r(t − Lag). */
struct FCometSegment
{
	double T0, T1, M1, K1, Lag;
};

struct FCometParams
{
	double M1 = 10, K1 = 10;           // total magnitude law (Δ, r in AU), used where no segment covers the date
	TArray<FCometSegment> Segments;
	double DustFrac = 0.5;             // share of the total light in the dust tail
	double IonFrac = 0.15;             // … in the ion (plasma) tail
	double ActivityAU = 3.0;           // activity fades beyond this heliocentric distance
	double TauDays = 40;               // oldest dust drawn
	double EjectKmS = 0.6;             // grain ejection speed for β = 1 at 1 AU: v = EjectKmS · √β · r^−0.5
	double IonLengthKm = 3e7;          // e-folding length of the ion tail's light
	double ComaKm = 1e5;               // coma scale (water-product scale length at 1 AU, ∝ r²)
	double HeadKm = 1e5;               // radius of the head a visual total magnitude takes in (the tails are left out)
	FLinearColor DustRgb = FLinearColor(1.05f, 1.0f, 0.93f);
	FLinearColor IonRgb = FLinearColor(0.35f, 0.75f, 2.2f);
	FLinearColor ComaRgb = FLinearColor(0.75f, 1.15f, 0.8f);
	bool bValid = false;
};

/** One blob of light: offset from the nucleus (km, heliocentric ecliptic axes), Gaussian radius (km), intensity (cd). */
struct FCometParticle
{
	FVector OffsetKm;
	double SigmaKm;
	double Candela;
	FLinearColor Rgb;
};

namespace Comets
{
	/** Dust light in the whole tail over that inside the head, from the last Build (diagnostics). */
	extern double LastTailGain;

	/** Heliocentric ecliptic km at JD of a body on the given SBDB small-body elements. */
	FVector Position(const double (&Small)[6], double JD);

	/** Heliocentric magnitude M1 + K1 log r (the m1 law at Δ = 1 AU) at JD, from the segment covering the date. */
	double HelioMagnitude(const double (&Small)[6], const FCometParams& P, double JD);

	/** The head's intensity in candela at JD (m1 law at Δ = 1 AU; visual total magnitudes leave the tails out). */
	double TotalCandela(const double (&Small)[6], const FCometParams& P, double JD);

	/** Particles for the comet at JD (empty when inactive). */
	void Build(const double (&Small)[6], const FCometParams& P, double JD, TArray<FCometParticle>& Out);
}
