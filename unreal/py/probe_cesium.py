import unreal
def props(cls, keys=None):
    out = []
    for p in dir(cls):
        if p.startswith("_"): continue
        try: attr = getattr(cls, p)
        except Exception: continue
        if callable(attr) and not keys: continue
        if keys and not any(k in p for k in keys): continue
        out.append(p)
    return out
for c, k in [(unreal.CesiumUrlTemplateRasterOverlay, None), (unreal.CesiumSunSky, None), (unreal.CesiumGeoreference, ["transform", "origin", "set_", "ellipsoid"]),
             (unreal.Cesium3DTileset, ["set_", "tileset_source", "ellipsoid", "screen_space", "ion_asset", "access_token", "loaded", "load_progress"])]:
    print("SMOKE", c.__name__, props(c, k))
