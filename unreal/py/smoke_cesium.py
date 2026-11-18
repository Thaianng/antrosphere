import unreal
names = sorted(n for n in dir(unreal) if n.startswith("Cesium"))
print("SMOKE cesium classes", len(names))
for n in ["Cesium3DTileset", "CesiumGeoreference", "CesiumSunSky", "CesiumIonRasterOverlay", "CesiumWebMapTileServiceRasterOverlay",
          "CesiumTileMapServiceRasterOverlay", "CesiumUrlTemplateRasterOverlay", "CesiumEllipsoid", "CesiumRuntimeSettings", "CesiumCameraManager"]:
    print("SMOKE", n, hasattr(unreal, n))
ts = unreal.Cesium3DTileset
print("SMOKE tileset sources", [x for x in dir(unreal.TilesetSource) if x.isupper()])
print("SMOKE tileset props", [p for p in dir(ts) if any(k in p for k in ("url", "ion", "source", "ellipsoid", "maximum_screen_space_error", "georeference"))])
