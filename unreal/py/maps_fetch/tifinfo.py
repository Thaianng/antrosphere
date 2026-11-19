"""Print TIFF/GeoTIFF structure: size, dtype, tiling, compression, GeoTIFF tags, value stats (subsampled)."""
import sys, numpy as np, tifffile
for p in [a for a in sys.argv[1:] if not a.startswith("--")]:
    with tifffile.TiffFile(p) as t:
        pg = t.pages[0]
        print("==", p, "pages", len(t.pages))
        print(" shape", pg.shape, pg.dtype, "compr", pg.compression, "tiled", pg.is_tiled, "photometric", pg.photometric)
        for tag in ("ModelPixelScaleTag", "ModelTiepointTag", "GDAL_NODATA", "GDAL_METADATA"):
            v = pg.tags.get(tag)
            if v is not None: print(" ", tag, str(v.value)[:600])
        gk = pg.tags.get("GeoAsciiParamsTag")
        if gk: print("  GeoAscii", gk.value[:400])
        gd = pg.tags.get("GeoKeyDirectoryTag")
        if gd: print("  GeoKeys", gd.value)
        dp = pg.tags.get("GeoDoubleParamsTag")
        if dp: print("  GeoDouble", dp.value)
        if "--nostats" not in sys.argv:
            a = pg.asarray()
            s = a[::7, ::7]
            print("  min/max/mean", s.min(), s.max(), float(s.mean()), "zero frac", float((s == 0).mean()))
