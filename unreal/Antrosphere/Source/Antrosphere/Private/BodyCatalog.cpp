#include "BodyCatalog.h"
#include "AstroMath.h"
#include "Dom/JsonObject.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Serialization/JsonReader.h"
#include "Serialization/JsonSerializer.h"

DEFINE_LOG_CATEGORY_STATIC(LogBodies, Log, All);

namespace
{
	const TMap<FName, FString>& VietnameseNames()
	{
		static const TMap<FName, FString> Names = {
			{"sun", TEXT("Mặt Trời")}, {"mercury", TEXT("Sao Thủy")}, {"venus", TEXT("Sao Kim")}, {"earth", TEXT("Trái Đất")},
			{"moon", TEXT("Mặt Trăng")}, {"mars", TEXT("Sao Hỏa")}, {"jupiter", TEXT("Sao Mộc")}, {"saturn", TEXT("Sao Thổ")},
			{"uranus", TEXT("Sao Thiên Vương")}, {"neptune", TEXT("Sao Hải Vương")}, {"pluto", TEXT("Sao Diêm Vương")},
			{"ceres", TEXT("Ceres")}, {"halley", TEXT("Sao chổi Halley")}, {"iss", TEXT("Trạm ISS")}, {"css", TEXT("Trạm Thiên Cung")},
			{"hst", TEXT("Kính Hubble")},
		};
		return Names;
	}

	EBodyKind ParseKind(const FString& K)
	{
		if (K == TEXT("star")) return EBodyKind::Star;
		if (K == TEXT("planet")) return EBodyKind::Planet;
		if (K == TEXT("dwarf")) return EBodyKind::Dwarf;
		if (K == TEXT("moon")) return EBodyKind::Moon;
		if (K == TEXT("asteroid")) return EBodyKind::Asteroid;
		if (K == TEXT("comet")) return EBodyKind::Comet;
		if (K == TEXT("satellite")) return EBodyKind::Satellite;
		return EBodyKind::Other;
	}

	bool Numbers(const TSharedPtr<FJsonObject>& O, const TCHAR* Key, double* Out, int32 Count)
	{
		const TArray<TSharedPtr<FJsonValue>>* A;
		if (!O->TryGetArrayField(Key, A) || A->Num() < Count) return false;
		for (int32 I = 0; I < Count; ++I) Out[I] = (*A)[I]->AsNumber();
		return true;
	}

	// Body-fixed (x, y, z) about the x axis by A radians.
	FVector RotX(const FVector& V, double A)
	{
		const double C = FMath::Cos(A), S = FMath::Sin(A);
		return FVector(V.X, V.Y * C - V.Z * S, V.Y * S + V.Z * C);
	}
}

bool FBodyCatalog::Load()
{
	const FString Path = FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/bodies.json"));
	FString Text;
	if (!FFileHelper::LoadFileToString(Text, *Path))
	{
		UE_LOG(LogBodies, Error, TEXT("Cannot read %s"), *Path);
		return false;
	}
	TSharedPtr<FJsonObject> Root;
	if (!FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(Text), Root) || !Root.IsValid())
	{
		UE_LOG(LogBodies, Error, TEXT("Malformed %s"), *Path);
		return false;
	}
	List.Reset();
	Index.Reset();
	for (const TSharedPtr<FJsonValue>& V : Root->GetArrayField(TEXT("bodies")))
	{
		const TSharedPtr<FJsonObject> O = V->AsObject();
		FBody B;
		B.Id = FName(O->GetStringField(TEXT("id")));
		B.Name = O->GetStringField(TEXT("name"));
		const FString* Vi = VietnameseNames().Find(B.Id);
		B.NameVi = Vi ? *Vi : B.Name;
		B.Kind = ParseKind(O->GetStringField(TEXT("kind")));
		FString Parent;
		if (O->TryGetStringField(TEXT("parent"), Parent)) B.ParentId = FName(Parent);
		O->TryGetNumberField(TEXT("radius"), B.RadiusKm);
		O->TryGetNumberField(TEXT("flat"), B.Flattening);
		O->TryGetStringField(TEXT("desc"), B.Description);
		B.bHasPole = Numbers(O, TEXT("pole"), B.Pole, 4);
		B.bHasSmall = Numbers(O, TEXT("small"), B.Small, 6);
		const TArray<TSharedPtr<FJsonValue>>* El;
		if (O->TryGetArrayField(TEXT("el"), El) && El->Num() == 2)
		{
			B.bHasElements = true;
			for (int32 R = 0; R < 2; ++R)
			{
				const TArray<TSharedPtr<FJsonValue>>& Row = (*El)[R]->AsArray();
				for (int32 K = 0; K < 6 && K < Row.Num(); ++K) B.El[R][K] = Row[K]->AsNumber();
			}
		}
		const TSharedPtr<FJsonObject>* Moon;
		if (O->TryGetObjectField(TEXT("moon"), Moon))
		{
			B.bHasMoonOrbit = true;
			(*Moon)->TryGetNumberField(TEXT("a"), B.MoonA);
			(*Moon)->TryGetNumberField(TEXT("P"), B.MoonP);
			(*Moon)->TryGetNumberField(TEXT("L0"), B.MoonL0);
			(*Moon)->TryGetNumberField(TEXT("inc"), B.MoonInc);
		}
		double Rings[2];
		if (Numbers(O, TEXT("rings"), Rings, 2)) { B.RingInnerKm = Rings[0]; B.RingOuterKm = Rings[1]; }
		double Tint[3];
		if (Numbers(O, TEXT("tint"), Tint, 3)) B.Tint = FLinearColor(Tint[0], Tint[1], Tint[2]);
		const TSharedPtr<FJsonObject>* Atmo;
		if (O->TryGetObjectField(TEXT("atmo"), Atmo))
		{
			// The atlas stores coefficients per metre and scale heights in metres (Bruneton style).
			FBodyAtmosphere A;
			double R[3] = {0, 0, 0}, Num = 0;
			(*Atmo)->TryGetNumberField(TEXT("height"), A.HeightKm);
			Numbers(*Atmo, TEXT("rayleigh"), R, 3);
			A.RayleighPerKm = FVector(R[0], R[1], R[2]) * 1000.0;
			if ((*Atmo)->TryGetNumberField(TEXT("mie"), Num)) A.MiePerKm = Num * 1000.0;
			if ((*Atmo)->TryGetNumberField(TEXT("hR"), Num)) A.RayleighScaleHeightKm = Num / 1000.0;
			if ((*Atmo)->TryGetNumberField(TEXT("hM"), Num)) A.MieScaleHeightKm = Num / 1000.0;
			(*Atmo)->TryGetNumberField(TEXT("g"), A.MieG);
			B.Atmosphere = A;
		}
		Index.Add(B.Id, List.Num());
		List.Add(MoveTemp(B));
	}
	for (FBody& B : List)
	{
		if (!B.ParentId.IsNone()) B.Parent = Find(B.ParentId);
	}
	// Small bodies' real shapes and rotation states (py/prep_shapes.py, tests/shapes_research.md): the IAU rotation model
	// replaces the atlas's arbitrary spin, the shape's mean radius replaces the table radius.
	FString ShapesText;
	TSharedPtr<FJsonObject> Shapes;
	const TSharedPtr<FJsonObject>* SB = nullptr;
	if (FFileHelper::LoadFileToString(ShapesText, *FPaths::Combine(FPaths::ProjectDir(), TEXT("Data/shapes.json")))
		&& FJsonSerializer::Deserialize(TJsonReaderFactory<>::Create(ShapesText), Shapes) && Shapes.IsValid()
		&& Shapes->TryGetObjectField(TEXT("bodies"), SB))
	{
		for (const auto& KV : (*SB)->Values)
		{
			const int32* I = Index.Find(FName(*KV.Key));
			const TSharedPtr<FJsonObject>* O;
			if (!I || !KV.Value->TryGetObject(O)) continue;
			FBody& B = List[*I];
			double Ra, Dec, W0, Wd;
			if ((*O)->TryGetNumberField(TEXT("pole_ra"), Ra) && (*O)->TryGetNumberField(TEXT("pole_dec"), Dec)
				&& (*O)->TryGetNumberField(TEXT("w0"), W0) && (*O)->TryGetNumberField(TEXT("w_dot"), Wd))
			{
				B.Pole[0] = Ra; B.Pole[1] = Dec; B.Pole[2] = W0; B.Pole[3] = Wd;
				B.bHasPole = true;
				(*O)->TryGetNumberField(TEXT("pole_ra_rate"), B.PoleRate[0]);
				(*O)->TryGetNumberField(TEXT("pole_dec_rate"), B.PoleRate[1]);
				(*O)->TryGetNumberField(TEXT("w_ddot"), B.WDdot);
			}
			FString Obj;
			double R;
			if ((*O)->TryGetStringField(TEXT("obj"), Obj) && !Obj.IsEmpty() && (*O)->TryGetNumberField(TEXT("mean_radius_km"), R) && R > 0)
			{
				B.bHasShape = true;
				B.RadiusKm = R;
				B.Flattening = 0;
			}
		}
	}
	UE_LOG(LogBodies, Log, TEXT("Loaded %d bodies from %s"), List.Num(), *Path);
	return List.Num() > 0;
}

void FBodyCatalog::Positions(double JD, TArray<FVector>& OutKm) const
{
	OutKm.SetNumZeroed(List.Num());
	TArray<FVector> Rel;
	Rel.SetNumZeroed(List.Num());
	for (int32 I = 0; I < List.Num(); ++I)
	{
		const FBody& B = List[I];
		if (B.Kind == EBodyKind::Star) continue;
		if (B.bHasElements)
		{
			Astro::FPlanetElements E;
			FMemory::Memcpy(E.At2000, B.El[0], sizeof(E.At2000));
			FMemory::Memcpy(E.PerCentury, B.El[1], sizeof(E.PerCentury));
			OutKm[I] = Astro::PlanetPosition(E, JD) * Astro::AU;
		}
		else if (B.bHasSmall)
		{
			OutKm[I] = Astro::SmallBodyPosition(B.Small, JD) * Astro::AU;
		}
		else if (B.Id == FName("moon"))
		{
			Rel[I] = Astro::MoonGeocentric(JD);
		}
		else if (B.bHasMoonOrbit && B.Parent != INDEX_NONE)
		{
			// main.ts moonRel: circular orbit in the parent's equator, tilted by inc about the node, phase from L0 and P.
			const double Th = (B.MoonL0 + 360.0 * (JD - Astro::J2000) / B.MoonP) * Astro::Deg;
			FVector V = FVector(FMath::Cos(Th), FMath::Sin(Th), 0) * B.MoonA;
			if (B.MoonInc != 0) V = RotX(V, B.MoonInc * Astro::Deg);
			const FBody& P = List[B.Parent];
			Rel[I] = P.bHasPole ? FVector(Astro::BodyToEcliptic(P.Pole[0], P.Pole[1], 0).TransformVector(V)) : V;
		}
	}
	// Parents come before children in the atlas list, but resolve by walking up anyway (Charon → Pluto → Sun).
	for (int32 I = 0; I < List.Num(); ++I)
	{
		if (List[I].Parent == INDEX_NONE || List[I].bHasElements || List[I].bHasSmall) continue;
		FVector P = Rel[I];
		for (int32 Up = List[I].Parent, Guard = 0; Up != INDEX_NONE && Guard < 8; Up = List[Up].Parent, ++Guard)
		{
			if (List[Up].bHasElements || List[Up].bHasSmall || List[Up].Kind == EBodyKind::Star) { P += OutKm[Up]; break; }
			P += Rel[Up];
		}
		OutKm[I] = P;
	}
}

int32 FBodyCatalog::OrbitCenter(int32 I) const
{
	const FBody& B = List[I];
	if (B.Kind == EBodyKind::Star) return INDEX_NONE;
	if (B.bHasElements || B.bHasSmall) return Find("sun");
	if ((B.bHasMoonOrbit || B.Id == FName("moon")) && B.Parent != INDEX_NONE) return B.Parent;
	return INDEX_NONE;
}

double FBodyCatalog::OrbitPeriodDays(int32 I, double JD) const
{
	const FBody& B = List[I];
	if (B.Id == FName("moon")) return 27.321661;
	if (B.bHasMoonOrbit) return FMath::Abs(B.MoonP);
	double A = 1;
	if (B.bHasElements) A = B.El[0][0] + B.El[1][0] * (JD - Astro::J2000) / 36525.0;
	else if (B.bHasSmall) A = B.Small[0] / (1 - B.Small[1]);
	return 2 * UE_DOUBLE_PI / (Astro::GaussK / FMath::Pow(A, 1.5));
}

FVector FBodyCatalog::OrbitPoint(int32 I, double JD, double U) const
{
	const FBody& B = List[I];
	const double E2 = U * 2 * UE_DOUBLE_PI;
	if (B.bHasElements)
	{
		const double T = (JD - Astro::J2000) / 36525.0;
		double V[6];
		for (int32 K = 0; K < 6; ++K) V[K] = B.El[0][K] + B.El[1][K] * T;
		return Astro::KeplerPositionE(V[0], V[1], V[2] * Astro::Deg, V[5] * Astro::Deg, (V[4] - V[5]) * Astro::Deg, E2) * Astro::AU;
	}
	if (B.bHasSmall)
	{
		const double E = B.Small[1];
		if (E >= 1) return FVector::ZeroVector;
		return Astro::KeplerPositionE(B.Small[0] / (1 - E), E, B.Small[2] * Astro::Deg, B.Small[3] * Astro::Deg, B.Small[4] * Astro::Deg, E2) * Astro::AU;
	}
	if (B.Id == FName("moon")) return Astro::MoonGeocentric(JD + (U - 1.0) * 27.321661);
	if (B.bHasMoonOrbit && B.Parent != INDEX_NONE)
	{
		FVector V = FVector(FMath::Cos(E2), FMath::Sin(E2), 0) * B.MoonA;
		if (B.MoonInc != 0) V = RotX(V, B.MoonInc * Astro::Deg);
		const FBody& P = List[B.Parent];
		return P.bHasPole ? FVector(Astro::BodyToEcliptic(P.Pole[0], P.Pole[1], 0).TransformVector(V)) : V;
	}
	return FVector::ZeroVector;
}

FMatrix FBodyCatalog::Orientation(int32 I, double JD, const TArray<FVector>& PositionsKm) const
{
	const FBody& B = List[I];
	const double D = JD - Astro::J2000;
	if (B.Id == FName("earth"))
	{
		const double Gmst = 280.46061837 + 360.98564736629 * D;
		return Astro::BodyToEcliptic(0, 90, Gmst - 90);
	}
	if (B.Kind == EBodyKind::Moon && B.Parent != INDEX_NONE)
	{
		// Tidally locked: the prime meridian faces the parent, the pole follows the parent's pole.
		const FBody& P = List[B.Parent];
		const FVector X = (PositionsKm[B.Parent] - PositionsKm[I]).GetSafeNormal();
		const FVector Pole = P.bHasPole ? FVector(Astro::BodyToEcliptic(P.Pole[0], P.Pole[1], 0).TransformVector(FVector::ZAxisVector)) : FVector::ZAxisVector;
		const FVector Y = (Pole ^ X).GetSafeNormal();
		const FVector Z = X ^ Y;
		return FMatrix(X, Y, Z, FVector::ZeroVector);
	}
	if (B.bHasPole)
	{
		const double T = D / 36525.0;
		return Astro::BodyToEcliptic(B.Pole[0] + B.PoleRate[0] * T, B.Pole[1] + B.PoleRate[1] * T, B.Pole[2] + B.Pole[3] * D + B.WDdot * D * D);
	}
	const double Spin = D * 2.5;   // the atlas spins pole-less small bodies slowly so they read as 3D
	return Astro::BodyToEcliptic(0, 90, Spin / Astro::Deg);
}
