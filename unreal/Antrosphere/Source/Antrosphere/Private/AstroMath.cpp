#include "AstroMath.h"

namespace Astro
{
namespace
{
	struct FNamedPlanet { const TCHAR* Id; FPlanetElements El; };
	const FNamedPlanet Planets[] = {
		{TEXT("mercury"), {{0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593}, {0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081}}},
		{TEXT("venus"), {{0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255}, {0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418}}},
		{TEXT("earth"), {{1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0}, {0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0}}},
		{TEXT("mars"), {{1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891}, {0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343}}},
		{TEXT("jupiter"), {{5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909}, {-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106}}},
		{TEXT("saturn"), {{9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448}, {-0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794}}},
		{TEXT("uranus"), {{19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503}, {-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589}}},
		{TEXT("neptune"), {{30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574}, {0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664}}},
		{TEXT("pluto"), {{39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684}, {-0.00031596, 0.0000517, 0.00004818, 145.20780515, -0.04062942, -0.01183482}}},
	};

	// Meeus ch. 47 (ELP-2000/82 truncated). Rows: D, M, M', F, Σl (1e-6°), Σr (1e-3 km).
	const int32 MoonLR[][6] = {
		{0,0,1,0,6288774,-20905355},{2,0,-1,0,1274027,-3699111},{2,0,0,0,658314,-2955968},{0,0,2,0,213618,-569925},{0,1,0,0,-185116,48888},
		{0,0,0,2,-114332,-3149},{2,0,-2,0,58793,246158},{2,-1,-1,0,57066,-152138},{2,0,1,0,53322,-170733},{2,-1,0,0,45758,-204586},
		{0,1,-1,0,-40923,-129620},{1,0,0,0,-34720,108743},{0,1,1,0,-30383,104755},{2,0,0,-2,15327,10321},{0,0,1,2,-12528,0},
		{0,0,1,-2,10980,79661},{4,0,-1,0,10675,-34782},{0,0,3,0,10034,-23210},{4,0,-2,0,8548,-21636},{2,1,-1,0,-7888,24208},
		{2,1,0,0,-6766,30824},{1,0,-1,0,-5163,-8379},{1,1,0,0,4987,-16675},{2,-1,1,0,4036,-12831},{2,0,2,0,3994,-10445},
		{4,0,0,0,3861,-11650},{2,0,-3,0,3665,14403},{0,1,-2,0,-2689,-7003},{2,0,-1,2,-2602,0},{2,-1,-2,0,2390,10056},
		{1,0,1,0,-2348,6322},{2,-2,0,0,2236,-9884},{0,1,2,0,-2120,5751},{0,2,0,0,-2069,0},{2,-2,-1,0,2048,-4950},
		{2,0,1,-2,-1773,4130},{2,0,0,2,-1595,0},{4,-1,-1,0,1215,-3958},{0,0,2,2,-1110,0},{3,0,-1,0,-892,3258},
		{2,1,1,0,-810,2616},{4,-1,-2,0,759,-1897},{0,2,-1,0,-713,-2117},{2,2,-1,0,-700,2354},{2,1,-2,0,691,0},
		{2,-1,0,-2,596,0},{4,0,1,0,549,-1423},{0,0,4,0,537,-1117},{4,-1,0,0,520,-1571},{1,0,-2,0,-487,-1739},
		{2,1,0,-2,-399,0},{0,0,2,-2,-381,-4421},{1,1,1,0,351,0},{3,0,-2,0,-340,0},{4,0,-3,0,330,0},
		{2,-1,2,0,327,0},{0,2,1,0,-323,1165},{1,1,-1,0,299,0},{2,0,3,0,294,0},{2,0,-1,-2,0,8752},
	};
	// Rows: D, M, M', F, Σb (1e-6°).
	const int32 MoonB[][5] = {
		{0,0,0,1,5128122},{0,0,1,1,280602},{0,0,1,-1,277693},{2,0,0,-1,173237},{2,0,-1,1,55413},{2,0,-1,-1,46271},
		{2,0,0,1,32573},{0,0,2,1,17198},{2,0,1,-1,9266},{0,0,2,-1,8822},{2,-1,0,-1,8216},{2,0,-2,-1,4324},
		{2,0,1,1,4200},{2,1,0,-1,-3359},{2,-1,-1,1,2463},{2,-1,0,1,2211},{2,-1,-1,-1,2065},{0,1,-1,-1,-1870},
		{4,0,-1,-1,1828},{0,1,0,1,-1794},{0,0,0,3,-1749},{0,1,-1,1,-1565},{1,0,0,1,-1491},{0,1,1,1,-1475},
		{0,1,1,-1,-1410},{0,1,0,-1,-1344},{1,0,0,-1,-1335},{0,0,3,1,1107},{4,0,0,-1,1021},{4,0,-1,1,833},
		{0,0,1,-3,777},{4,0,-2,1,671},{2,0,0,-3,607},{2,0,2,-1,596},{2,-1,1,-1,491},{2,0,-2,1,-451},
		{0,0,3,-1,439},{2,0,2,1,422},{2,0,-3,-1,421},{2,1,-1,1,-366},{2,1,0,1,-351},{4,0,0,1,331},
		{2,-1,1,1,315},{2,-2,0,-1,302},{0,0,1,3,-283},{2,1,1,-1,-229},{1,1,0,-1,223},{1,1,0,1,223},
		{0,1,-2,-1,-220},{2,1,-1,-1,-220},{1,0,1,1,-185},{2,-1,-2,-1,181},{0,1,2,1,-177},{4,0,-2,-1,176},
		{4,-1,-1,-1,166},{1,0,1,-1,-164},{4,0,1,-1,132},{1,0,-1,-1,-119},{4,-1,0,-1,115},{2,-2,0,1,107},
	};
	constexpr double DeltaT = 69.0 / 86400.0; // TT − UT in days (~69 s in the 2020s)

	double SinD(double D) { return FMath::Sin(D * Deg); }
	double CosD(double D) { return FMath::Cos(D * Deg); }
}

const FPlanetElements* FindPlanet(FName Id)
{
	for (const FNamedPlanet& P : Planets)
	{
		if (Id == FName(P.Id)) return &P.El;
	}
	return nullptr;
}

double SolveKepler(double M, double E)
{
	M = FMath::Fmod(FMath::Fmod(M, 2 * UE_DOUBLE_PI) + 3 * UE_DOUBLE_PI, 2 * UE_DOUBLE_PI) - UE_DOUBLE_PI; // −π..π
	double Ecc = E > 0.8 ? UE_DOUBLE_PI * FMath::Sign(M) : M;
	for (int32 K = 0; K < 30; ++K)
	{
		const double D = (Ecc - E * FMath::Sin(Ecc) - M) / (1 - E * FMath::Cos(Ecc));
		Ecc -= D;
		if (FMath::Abs(D) < 1e-12) break;
	}
	return Ecc;
}

FVector KeplerPosition(double A, double E, double I, double Node, double ArgPeri, double M)
{
	return KeplerPositionE(A, E, I, Node, ArgPeri, SolveKepler(M, E));
}

FVector KeplerPositionE(double A, double E, double I, double Node, double ArgPeri, double Ecc)
{
	const double Xv = A * (FMath::Cos(Ecc) - E);
	const double Yv = A * FMath::Sqrt(1 - E * E) * FMath::Sin(Ecc);
	const double Cw = FMath::Cos(ArgPeri), Sw = FMath::Sin(ArgPeri), Cn = FMath::Cos(Node), Sn = FMath::Sin(Node), Ci = FMath::Cos(I), Si = FMath::Sin(I);
	const double Xp = Xv * Cw - Yv * Sw, Yp = Xv * Sw + Yv * Cw;
	return FVector(Xp * Cn - Yp * Sn * Ci, Xp * Sn + Yp * Cn * Ci, Yp * Si);
}

FVector PlanetPosition(const FPlanetElements& El, double JD)
{
	const double T = (JD - J2000) / 36525.0;
	double V[6];
	for (int32 K = 0; K < 6; ++K) V[K] = El.At2000[K] + El.PerCentury[K] * T;
	const double A = V[0], E = V[1], I = V[2], L = V[3], Lp = V[4], Node = V[5];
	return KeplerPosition(A, E, I * Deg, Node * Deg, (Lp - Node) * Deg, (L - Lp) * Deg);
}

FVector SmallBodyPosition(const double (&El)[6], double JD)
{
	const double Q = El[0], E = El[1];
	const double A = Q / (1 - E);
	const double M = (GaussK / FMath::Pow(A, 1.5)) * (JD - El[5]);
	return KeplerPosition(A, E, El[2] * Deg, El[3] * Deg, El[4] * Deg, M);
}

FVector MoonGeocentric(double JD)
{
	const double T = (JD + DeltaT - J2000) / 36525.0, T2 = T * T, T3 = T2 * T, T4 = T3 * T;
	const double Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000;
	const double D = 297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000;
	const double M = 357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000;
	const double Mp = 134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000;
	const double F = 93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000;
	const double A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, A3 = 313.45 + 481266.484 * T;
	const double Ef = 1 - 0.002516 * T - 0.0000074 * T2;
	double Sl = 0, Sr = 0, Sb = 0;
	for (const int32* R : MoonLR)
	{
		const double Arg = R[0] * D + R[1] * M + R[2] * Mp + R[3] * F;
		const double Ek = R[1] ? FMath::Pow(Ef, FMath::Abs(R[1])) : 1.0;
		Sl += R[4] * Ek * SinD(Arg);
		Sr += R[5] * Ek * CosD(Arg);
	}
	for (const int32* R : MoonB)
	{
		const double Ek = R[1] ? FMath::Pow(Ef, FMath::Abs(R[1])) : 1.0;
		Sb += R[4] * Ek * SinD(R[0] * D + R[1] * M + R[2] * Mp + R[3] * F);
	}
	Sl += 3958 * SinD(A1) + 1962 * SinD(Lp - F) + 318 * SinD(A2);
	Sb += -2235 * SinD(Lp) + 382 * SinD(A3) + 175 * SinD(A1 - F) + 175 * SinD(A1 + F) + 127 * SinD(Lp - Mp) - 115 * SinD(Lp + Mp);
	const double R = 385000.56 + Sr / 1000.0;
	// λ is referred to the mean equinox of date; precess back to J2000 (5029.0966″ per century in longitude).
	const double L = (Lp + Sl / 1e6 - 1.396971 * T) * Deg, B = (Sb / 1e6) * Deg;
	return FVector(R * FMath::Cos(B) * FMath::Cos(L), R * FMath::Cos(B) * FMath::Sin(L), R * FMath::Sin(B));
}

FVector EquatorialToEcliptic(const FVector& Eq)
{
	const double C = FMath::Cos(Obliquity), S = FMath::Sin(Obliquity);
	return FVector(Eq.X, Eq.Y * C + Eq.Z * S, -Eq.Y * S + Eq.Z * C);
}

FMatrix BodyToEcliptic(double PoleRA, double PoleDec, double W)
{
	// Body-fixed → equatorial J2000: Rz(α0 + 90°) · Rx(90° − δ0) · Rz(W); then equatorial → ecliptic: Rx(−ε).
	auto Rx = [](double A) { const double C = FMath::Cos(A), S = FMath::Sin(A); return FMatrix(FPlane(1, 0, 0, 0), FPlane(0, C, S, 0), FPlane(0, -S, C, 0), FPlane(0, 0, 0, 1)); };
	auto Rz = [](double A) { const double C = FMath::Cos(A), S = FMath::Sin(A); return FMatrix(FPlane(C, S, 0, 0), FPlane(-S, C, 0, 0), FPlane(0, 0, 1, 0), FPlane(0, 0, 0, 1)); };
	// FMatrix multiplies row vectors (v · M), so the rightmost rotation in column notation comes first here.
	return Rz(W * Deg) * Rx((90.0 - PoleDec) * Deg) * Rz((PoleRA + 90.0) * Deg) * Rx(-Obliquity);
}
}
