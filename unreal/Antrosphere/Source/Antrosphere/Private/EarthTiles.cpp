// Real ground on Earth (see EarthTiles.h) and AUniverse's placing of it.
#include "EarthTiles.h"
#include "CesiumTile.h"
#include "Cesium3DTileset.h"
#include "CesiumGeoreference.h"
#include "Universe.h"
#include "AstroMath.h"
#include "Misc/FileHelper.h"
#include "Misc/Paths.h"
#include "Engine/World.h"

bool UNearSiteExcluder::ShouldExclude_Implementation(const UCesiumTile* TileObject)
{
	// the tile's bounds are in the georeference's Unreal frame, whose origin is the site
	if (!TileObject) return false;
	const FBoxSphereBounds& B = TileObject->Bounds;
	return B.Origin.Size() - B.SphereRadius > RadiusCm;
}

FString EarthTiles::IonToken()
{
	FString T = FPlatformMisc::GetEnvironmentVariable(TEXT("CESIUM_ION_TOKEN"));
	if (!T.IsEmpty()) return T.TrimStartAndEnd();
	TArray<FString> Lines;
	if (FFileHelper::LoadFileToStringArray(Lines, *FPaths::Combine(FPaths::ProjectDir(), TEXT("../../.env"))))
		for (const FString& L : Lines)
			if (L.StartsWith(TEXT("CESIUM_ION_TOKEN=")))
				return L.RightChop(17).TrimStartAndEnd().TrimQuotes();
	return FString();
}

bool AUniverse::EarthTilesWanted() const
{
	if (!Crafts.IsValidIndex(ActiveCraft) || !CraftMesh || !CraftMesh->IsVisible()) return false;
	const FCraft& C = Crafts[ActiveCraft];
	return C.Place == ECraftPlace::Surface && C.BodyId == FName("earth") && (CraftKmOf(ActiveCraft) - CameraKm).Size() < 30.0;
}

void AUniverse::PlaceEarthTiles()
{
	const bool bWant = EarthTilesWanted();
	if (!bWant)
	{
		if (EarthTileset) EarthTileset->SetActorHiddenInGame(true);
		return;
	}
	if (!EarthTileset)
	{
		if (bNoIonToken) return;
		const FString Token = EarthTiles::IonToken();
		if (Token.IsEmpty())
		{
			bNoIonToken = true;
			UE_LOG(LogTemp, Warning, TEXT("No CESIUM_ION_TOKEN in the environment or .env: no real ground on Earth"));
			return;
		}
		EarthGeo = GetWorld()->SpawnActor<ACesiumGeoreference>();
		EarthTileset = GetWorld()->SpawnActor<ACesium3DTileset>();
		EarthTileset->SetGeoreference(EarthGeo);
		EarthTileset->SetTilesetSource(ETilesetSource::FromCesiumIon);
		EarthTileset->SetIonAssetID(EarthTiles::GoogleTilesAsset);
		EarthTileset->SetIonAccessToken(Token);
		// lit by the explorer's Sun (the photographs' own shading stays in them)
		EarthTileset->SetIgnoreKhrMaterialsUnlit(true);
		EarthTileset->ShowCreditsOnScreen = true;
		UNearSiteExcluder* X = NewObject<UNearSiteExcluder>(EarthTileset, TEXT("NearSite"));
		X->RegisterComponent();
		X->AddToTileset();
		EarthTilesCraft = INDEX_NONE;
		UE_LOG(LogTemp, Display, TEXT("Earth tiles: Google Photorealistic 3D Tiles via Cesium ion"));
	}
	const FCraft& C = Crafts[ActiveCraft];
	if (EarthTilesCraft != ActiveCraft)
	{
		// Cesium's latitude is geodetic, the catalog's site is the published (geodetic) one: the frame is local anyway
		EarthGeo->SetOriginLongitudeLatitudeHeight(FVector(C.LonDeg > 180 ? C.LonDeg - 360 : C.LonDeg, C.LatDeg, 0.0));
		EarthTilesCraft = ActiveCraft;
		EarthTilesLiftCm = 0;
		EarthTilesGround = false;
	}
	// The georeference's frame at its origin is east, south, up (Unreal +X, +Y, +Z); it is laid on the globe's tangent
	// plane at the site (radial up: the globe is a sphere; geodetic up differs by ≤ 0.2°), its origin (height 0 on the
	// ellipsoid) at the craft's foot, then shifted so the streamed ground there meets the foot.
	const FMatrix M = Bodies.Orientation(C.Body, JD, PosKm);
	const double La = C.LatDeg * Astro::Deg, Lo = C.LonDeg * Astro::Deg;
	const FVector Up(FMath::Cos(La) * FMath::Cos(Lo), FMath::Cos(La) * FMath::Sin(Lo), FMath::Sin(La));
	const FVector East(-FMath::Sin(Lo), FMath::Cos(Lo), 0.0);
	const FVector North = FVector::CrossProduct(Up, East);
	auto W = [&](const FVector& G) { return Astro::ToUnreal(FVector(M.TransformVector(G))).GetSafeNormal(); };
	const FVector Ew = W(East), Sw = W(-North), Uw = W(Up);
	const FQuat Q(FMatrix(Ew, Sw, Uw, FVector::ZeroVector));
	const FVector Foot = ToScene(CraftKmOf(ActiveCraft));
	EarthTileset->SetActorLocationAndRotation(Foot - Uw * EarthTilesLiftCm, Q.GetNormalized());
	EarthTileset->SetActorHiddenInGame(false);
	// where the streamed ground is under the foot: trace the tiles' collision along the vertical (a world trace: the
	// actor-only trace misses the tiles' components)
	FHitResult Hit;
	FCollisionQueryParams P(TEXT("EarthTilesGround"), true);
	P.AddIgnoredComponent(CraftMesh.Get());
	const bool bHit = GetWorld()->LineTraceSingleByChannel(Hit, Foot + Uw * 1.0e5, Foot - Uw * 1.0e5, ECC_WorldStatic, P);
	if (bHit && Hit.GetActor() == EarthTileset)
	{
		EarthTilesLiftCm += FVector::DotProduct(Hit.ImpactPoint - Foot, Uw);
		if (!EarthTilesGround) UE_LOG(LogTemp, Display, TEXT("Earth tiles: ground under %s at %.1f m on the ellipsoid"), *C.Id, EarthTilesLiftCm / 100.0);
		EarthTilesGround = true;
	}
}
