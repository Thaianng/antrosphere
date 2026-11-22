// Mercury's neutral sodium tail as light-carrying particles: atoms released from the dayside (Maxwell flux at 1300 K and
// 4000 K, cos-of-zenith weighted), flown under the Sun's and Mercury's gravity plus resonant radiation pressure looked up
// from each atom's own heliocentric radial velocity (the solar D lines' Doppler shift), photoionised as they go.
// Data: Data/sodium.json (py/prep_sodium.py ← tests/mercury_sodium_model.json). Invisible to the eye: drawn boosted,
// labelled as a narrow-band sodium view.
#pragma once

#include "CoreMinimal.h"
#include "Comets.h"

struct FSodiumModel
{
	TArray<double> V, G, A;          // radial velocity km/s → photons/s per atom and acceleration m/s², both at 1 AU
	double ContinuumG = 16.2, ContinuumA = 0.477;
	double Tau1AU = 1.69e5;          // s
	double Source = 2e24;            // atoms/s
	TArray<FVector2D> Launch;        // (T K, share)
	double PhotonJ = 3.3705e-19, VLambda = 0.765;
	bool bValid = false;

	bool Load(const FString& Path);
	/** Photons/s per atom and acceleration (m/s²) at heliocentric distance R AU and radial velocity Vr km/s. */
	void At(double Vr, double R, double& OutG, double& OutA) const;
};

namespace MercurySodium
{
	/** Column brightness (rayleighs) the last Build put 1e6 km down the tail, seen side-on (diagnostics, vs 100–200 R). */
	extern double LastRayleighAt1e6;

	/** Atoms as blobs at JD, offsets from Mercury's centre (km, heliocentric ecliptic). Candela are the true values. */
	void Build(const FSodiumModel& M, double JD, TArray<FCometParticle>& Out);
}
