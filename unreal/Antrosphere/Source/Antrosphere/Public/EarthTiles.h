// Real ground on Earth under a craft (Saturn V on LC-39A): Google Photorealistic 3D Tiles streamed through Cesium ion,
// only within a radius of the site (the rest of the planet is the explorer's own globe). The token comes from the
// repo's .env (CESIUM_ION_TOKEN), never from Content.
#pragma once

#include "CoreMinimal.h"
#include "CesiumTileExcluder.h"
#include "EarthTiles.generated.h"

/** Keeps only the tiles whose bounding sphere comes within RadiusCm of the georeference origin (the site). */
UCLASS()
class ANTROSPHERE_API UNearSiteExcluder : public UCesiumTileExcluder
{
	GENERATED_BODY()
public:
	double RadiusCm = 3.0e6;
	virtual bool ShouldExclude_Implementation(const UCesiumTile* TileObject) override;
};

namespace EarthTiles
{
	/** CESIUM_ION_TOKEN from the environment or the repo's .env (two levels above the project); empty if none. */
	FString IonToken();
	/** Cesium ion asset: Google Photorealistic 3D Tiles. */
	constexpr int64 GoogleTilesAsset = 2275207;
}
