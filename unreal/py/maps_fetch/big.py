"""Mercury, Mars, Moon from large mosaics, processed in row strips (area-average downsampling).

mercury: USGS MESSENGER MDIS BDR basemap (166 m, 256 ppd), read from the WMS overview file
         Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_256ppd.tif.ovr, page 0 = 46080x23040 (2x decimated),
         geo: -180..180 E, 90..-90 (from the base GeoTIFF tags).  -> 16384x8192 greyscale.
mars:    USGS Viking MDIM 2.1 greyscale (232 m, 256 ppd) COG mdim21_256ppd_clon180_oc_cog.tif, overview page 1 =
         46080x23040, geo: 0..360 E (tiepoint x=0), planetocentric.  -> 16384x8192 greyscale.
moon:    NASA SVS CGI Moon Kit 2025 colour, lroc_color_16bit_srgb_16k.tif (16384x8192, 16-bit sRGB, LROC WAC
         Hapke-normalised 643/566/415 nm; poles from LOLA albedo), centred 0 E.
         -> T_moon.png 16384x8192 8-bit greyscale (luminance computed in linear light, re-encoded sRGB)
            T_moon_color.png 8192x4096 8-bit sRGB (area-averaged in linear light).
"""
import sys, json
sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *
import tifffile

ROOT = "c:/space_web/unreal/source/maps_dl/"


def strip_resize(page_arr, W, H, nodata=None, strip=None):
    """Area-average a (H0, W0) uint8 array (np.memmap or ndarray) to (H, W) in row strips that align with
    output rows.  Returns (out float32, coverage)."""
    H0, W0 = page_arr.shape[:2]
    f = H0 / H
    if strip is None:
        k = 1
        while (k * f) != int(k * f) or k * f < 1000 or H % k:
            k += 1
            if k > 4096: raise ValueError("no aligned strip")
        strip = k
    rows_in = int(round(strip * f))
    out = np.zeros((H, W), np.float32); cov = np.zeros((H, W), np.float32)
    for j in range(0, H, strip):
        s0 = int(round(j * f)); s1 = s0 + rows_in
        a = np.asarray(page_arr[s0:s1]).astype(np.float32)
        m = None if nodata is None else ~np.isin(a, nodata)
        o, c = area_resize(a, W, strip, m)
        out[j:j + strip] = o
        cov[j:j + strip] = 1.0 if c is None else c
    return out, cov


def finish(body, out, cov, left, checks, name=None):
    out = roll_lon(out, left); cov = roll_lon(cov, left)
    real = coverage_fraction(np.clip(cov, 0, 1))
    good = cov > 0.99
    mean = float(out[good].mean())
    cc = np.clip(cov, 0, 1)
    out = out * cc + mean * (1 - cc)
    out8 = to_u8(out)
    save_png(out8, ROOT + body + "/" + (name or "T_" + body + ".png"))
    mark(out8, checks, ROOT + "_preview/" + body + "_check.jpg")
    info = dict(body=body, out=[out.shape[1], out.shape[0]], coverage_real=round(real, 4), fill_level=round(mean, 2))
    print(json.dumps(info))


def mercury():
    t = tifffile.TiffFile(ROOT + "mercury/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_256ppd.tif.ovr")
    a = t.pages[0].asarray()                    # 23040 x 46080 uint8 (tiled, uncompressed)
    print("mercury page0", a.shape, "zero frac", float((a[::17, ::17] == 0).mean()))
    out, cov = strip_resize(a, 16384, 8192, nodata=[0])
    finish("mercury", out, cov, -180.0, [(-20.0, -0.6, "Hun Kal"), (162.7, 30.5, "Caloris"), (-31.5, -11.4, "Kuiper")],
           name="T_mercury_bdr_shaded.png")


def mars():
    t = tifffile.TiffFile(ROOT + "mars/mdim21_256ppd_clon180_oc_cog.tif")
    a = t.pages[1].asarray()                    # 23040 x 46080 uint8 (JPEG tiles)
    print("mars page1", a.shape, "zero frac", float((a[::17, ::17] == 0).mean()))
    out, cov = strip_resize(a, 16384, 8192, nodata=[0])
    finish("mars", out, cov, 0.0, [(-133.8, 18.65, "Olympus"), (0.0, -5.07, "Airy-0"), (70.0, -42.0, "Hellas"),
                                   (69.5, 8.4, "Syrtis")])


def mars_color():
    """USGS/NASA Ames recoloured Viking MDIM 2.1 (wms_basemaps/Mars/MDIM21_AMESColor/MDIM21_AMES_recolor_dd360_jpeg_cog.tif),
    overview page 1 = 46080x23040x3 JPEG tiles, read by HTTP range requests (only that level is fetched), 0..360 E.
    -> T_mars.png 16384x8192 greyscale (linear-light luminance, re-encoded sRGB) + T_mars_color.png 8192x4096."""
    from httpfile import HTTPFile
    url = "https://asc-pds-services.s3.us-west-2.amazonaws.com/wms_basemaps/Mars/MDIM21_AMESColor/MDIM21_AMES_recolor_dd360_jpeg_cog.tif"
    f = HTTPFile(url, block=8 << 20)
    t = tifffile.TiffFile(f)
    a = t.pages[1].asarray()
    print("mars colour page1", a.shape, "fetched MB", f.fetched / 1e6)
    H0, W0 = a.shape[:2]
    W, H = 16384, 8192
    grey = np.zeros((H, W), np.float32); col = np.zeros((H // 2, W // 2, 3), np.float32)
    S = 1024; rin = int(H0 / H * S)
    for j in range(0, H, S):
        x = srgb_to_lin(a[j * H0 // H: j * H0 // H + rin].astype(np.float32) / 255.0)
        lum = x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        grey[j:j + S], _ = area_resize(lum, W, S)
        col[j // 2:(j + S) // 2], _ = area_resize(x, W // 2, S // 2)
    grey = roll_lon(grey, 0.0); col = roll_lon(col, 0.0)
    g8 = (lin_to_srgb(grey) * 255 + 0.5).astype(np.uint8)
    save_png(g8, ROOT + "mars/T_mars.png")
    save_png((lin_to_srgb(col) * 255 + 0.5).astype(np.uint8), ROOT + "mars/T_mars_color.png")
    mark(g8, [(-133.8, 18.65, "Olympus"), (0.0, -5.07, "Airy-0"), (70.0, -42.0, "Hellas"), (69.5, 8.4, "Syrtis")],
         ROOT + "_preview/mars_check.jpg")
    print(json.dumps(dict(body="mars", out=[W, H], zero_frac=float((a[::31, ::31].max(-1) == 0).mean()))))


def srgb_to_lin(x):
    return np.where(x <= 0.04045, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)


def lin_to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def moon():
    t = tifffile.TiffFile(ROOT + "moon/lroc_color_16bit_srgb_16k.tif")
    p = t.pages[0]
    a = p.asarray()
    print("moon", a.shape, a.dtype, p.compression)
    H, W = a.shape[:2]
    grey = np.zeros((H, W), np.float32)
    col8k = np.zeros((H // 2, W // 2, 3), np.float32)
    S = 1024
    for j in range(0, H, S):
        x = srgb_to_lin(a[j:j + S].astype(np.float32) / 65535.0)
        grey[j:j + S] = x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        col8k[j // 2:(j + S) // 2] = x.reshape(S // 2, 2, W // 2, 2, 3).mean((1, 3))
    g8 = (lin_to_srgb(grey) * 255 + 0.5).astype(np.uint8)
    save_png(g8, ROOT + "moon/T_moon.png")
    c8 = (lin_to_srgb(col8k) * 255 + 0.5).astype(np.uint8)
    save_png(c8, ROOT + "moon/T_moon_color.png")
    mark(g8, [(59.1, 16.18, "Crisium"), (-11.22, -43.3, "Tycho"), (0.0, 0.0, "0,0")], ROOT + "_preview/moon_check.jpg")
    print(json.dumps(dict(body="moon", out=[W, H], mean_lin=float(grey.mean()))))


def mercury_md3_probe():
    """Per-band previews of the MD3 colour mosaic (to identify the 749 nm band and judge shading)."""
    t = tifffile.TiffFile(ROOT + "mercury/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_64ppd.tif")
    a = t.pages[0].asarray()
    print("md3", a.shape, a.dtype, [float(a[::13, ::13, k].mean()) for k in range(3)],
          "zero", float((a[::13, ::13].max(-1) == 0).mean()))
    from PIL import Image
    for k in range(3):
        Image.fromarray(a[::10, ::10, k]).save(ROOT + "_preview/md3_band%d.jpg" % k, quality=85)
    Image.fromarray(a[::10, ::10]).save(ROOT + "_preview/md3_rgb.jpg", quality=85)


def mercury_md3():
    """Albedo map: USGS/ACT MESSENGER MDIS MD3 3-colour basemap (64 ppd, 665 m; NAC+WAC 3-colour campaign,
    photometrically normalised; bands R,G,B = 996, 749, 433 nm).  The 749 nm band (MDIS's standard monochrome
    filter) is used.  Geo from the label: -180..180 E, planetocentric, 90..-90.  -> 8192x4096 T_mercury.png.
    (The 256 ppd BDR mosaic, converted by mercury(), is a moderate-incidence MORPHOLOGY basemap with baked
    shading; it is kept as T_mercury_bdr_shaded.png.)"""
    t = tifffile.TiffFile(ROOT + "mercury/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_64ppd.tif")
    a = t.pages[0].asarray()
    valid = a.max(-1) > 0
    g = a[..., 1].astype(np.float32)
    out, cov = area_resize(g, 8192, 4096, valid)
    finish("mercury", out, cov, -180.0, [(-20.01, -0.46, "Hun Kal"), (161.98, 31.65, "Caloris"), (-31.32, -11.34, "Kuiper"),
                                         (12.54, -33.95, "Debussy"), (16.65, 57.84, "Hokusai"), (64.5, 36.0, "Nathair F")])


if __name__ == "__main__":
    for b in sys.argv[1:]:
        globals()[b]()
