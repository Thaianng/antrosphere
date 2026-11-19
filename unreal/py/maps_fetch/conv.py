"""Generic converter for single-band (or RGB) global equirectangular mosaics.

usage: python conv.py <body> [<body> ...]
Each body entry in CFG gives:
  src        input file (relative to maps_dl/<body>/)
  left       EAST longitude of the input's left edge (input must run east-increasing to the right;
             every source used here does - verified with named features)
  out        output width (height = width/2)
  nodata     list of values treated as no data (default [0]); None = none
  fill       'mean' -> unimaged pixels are set to the mean of the imaged pixels (flat albedo level)
  band       for RGB inputs: 'lum' (Rec.709 luma of the stored values), 'G', or 'rgb' (keep colour)
  checks     list of (feature, lon_e, lat) to mark on the check preview
Outputs: maps_dl/<body>/T_<body>.png, _preview/<body>_check.jpg, prints coverage stats.
"""
import sys, json
sys.path.insert(0, "c:/space_web/unreal/source/maps_dl/_scripts")
from common import *
import tifffile

ROOT = "c:/space_web/unreal/source/maps_dl/"

CFG = {
    "phobos": dict(src="Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif", left=-180, out=8192,
                   checks=[("Stickney", -49.0, 1.0), ("Hall", 150.0, -80.0), ("Roche", 177.0, 53.0)]),
    "deimos": dict(src="deimoscyl4_cog.tif", left=0, out=4096, nodata=None,
                   checks=[("Voltaire", -3.5, 22.0), ("Swift", 1.8, 12.5)]),
    "io": dict(src="Io_GalileoSSI-Voyager_Global_Mosaic_1km.tif", left=-180, out=8192,
               checks=[("Loki", 51.21, 13.01), ("Pele", 104.72, -18.71), ("Prometheus", -153.94, -1.52),
                       ("Tvashtar", -123.53, 62.76)]),
    "europa": dict(src="Europa_Voyager_GalileoSSI_global_mosaic_500m.tif", left=0, out=8192,
                   checks=[("Pwyll", 88.6, -25.2), ("Tyre", -146.6, 33.6), ("Callanish", 25.5, -16.7),
                           ("Conamara", 87.3, 9.7)]),
    "ganymede": dict(src="Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif", left=0, out=8192,
                     checks=[("Osiris", -166.31, -38.0), ("Tros", -27.26, 11.14), ("Galileo R", -127.0, 45.0),
                             ("Gilgamesh", -124.83, -62.84)]),
    "callisto": dict(src="Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif", left=0, out=8192,
                     checks=[("Valhalla", -56.0, 14.7), ("Asgard", -139.9, 32.2), ("Adlinda", -35.6, -48.5)]),
    "pluto": dict(src="Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", left=0, out=8192, fill="mean",
                  checks=[("Sputnik P", 178.69, 19.51), ("Burney", 133.79, 45.68), ("Tombaugh R", -176.78, 7.62)]),
    "charon": dict(src="Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", left=-180, out=8192, fill="mean",
                   checks=[("Dorothy", 40.58, 58.53)]),
    "ceres": dict(src="Ceres_Dawn_FC_DLR_global_59ppd_Feb2016.tif", left=-180, out=8192,
                  checks=[("Occator", -120.67, 19.82), ("Kerwan", 123.99, -10.77), ("Ahuna", -43.8, -10.48),
                          ("Kait", 0.0, -2.1)]),
    "vesta": dict(src="Vesta_global.iau.clon180.DLR.tif", left=0, out=8192, nodata=[0, 1],
                  checks=[("Marcia", -20.45, 8.98), ("Calpurnia", -10.9, 16.72), ("Claudia", 146.0, -1.65),
                          ("Divalia F", -163.77, -9.05)]),
    "triton": dict(src="Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif", left=-180, out=8192, band="lum", fill="mean",
                   checks=[("Leviathan P", 28.5, 17.0), ("Ruach P", 24.0, 28.0), ("Mahilani", -0.5, -50.5)]),
    # Uranian moons: JPL Solar System Simulator maps (USGS / Tammy Becker Voyager 2 mosaics), 1440x720, centred 0 E
    "ariel": dict(src="jpl_ura1vuu2.tif", left=-180, out=2048, fill="mean",
                  checks=[("Kachina", -114.0, -33.7), ("Laica", 44.4, -21.3), ("Yangoor", -80.3, -68.7)]),
    "umbriel": dict(src="jpl_ura2vuu2.tif", left=-180, out=2048, fill="mean",
                    checks=[("Wunda", -86.4, -7.9), ("Vuver", -48.4, -4.7), ("Skynd", -28.3, -1.8)]),
    "titania": dict(src="jpl_ura3vuu2.tif", left=-180, out=2048, fill="mean",
                    checks=[("Gertrude", -72.9, -15.8), ("Messina", -25.0, -33.3), ("Ursula", 45.2, -12.4)]),
    "oberon": dict(src="jpl_ura4vuu2.tif", left=-180, out=2048, fill="mean",
                   checks=[("Hamlet", 44.4, -46.1), ("Othello", 42.9, -66.0), ("Macbeth", 112.5, -58.4)]),
    "miranda": dict(src="jpl_ura5vuu2.tif", left=-180, out=2048, fill="mean",
                    checks=[("Inverness", -34.3, -66.9), ("Arden", 73.7, -29.1), ("Elsinore", -102.9, -24.8),
                            ("Verona", -12.2, -18.3)]),
    # Venus: Magellan C3-MDIR synthetic-aperture radar (12.6 cm) mosaic -- NOT a visible-light map (see research notes)
    "venus_radar": dict(dir="venus", src="Venus_Magellan_C3-MDIR_Global_Mosaic_2025m.tif", left=-180, out=8192, fill="mean",
                        name="T_venus_surface_radar.png",
                        checks=[("Maxwell", 3.3, 65.2), ("Alpha R", 0.3, -25.5), ("Aphrodite", 104.8, -5.8)]),
    # Saturnian mid-size moons: Schenk/LPI 2014 Cassini ISS global colour mosaics (IR-G-UV); G channel used
    "mimas": dict(clean_edges=True, seam=True, src="PIA18437.tif", left=0, out=8192, band="G", nodata=None,
                  checks=[("Herschel", -111.76, -1.38)]),
    "enceladus": dict(clean_edges=True, seam=True, src="PIA18435.tif", left=0, out=8192, band="G", nodata=None,
                      checks=[("Samarkand", 32.5, 30.0), ("Ali Baba", -17.51, 56.84), ("Baghdad S", 129.46, -86.91)]),
    "tethys": dict(clean_edges=True, seam=True, src="PIA18439.tif", left=0, out=8192, band="G", nodata=None,
                   checks=[("Odysseus", -128.89, 32.82), ("Penelope", 110.78, -10.83), ("Ithaca", -6.1, -14.0)]),
    "dione": dict(clean_edges=True, seam=True, src="PIA18434.tif", left=0, out=8192, band="G", nodata=None,
                  checks=[("Evander", -145.0, -57.0), ("Aeneas", -46.27, 25.89), ("Creusa", -76.32, 49.19)]),
    "rhea": dict(clean_edges=True, seam=True, src="PIA18438.tif", left=0, out=8192, band="G", nodata=None,
                 checks=[("Inktomi", -112.1, -14.1), ("Tirawa", -151.7, 34.2), ("Mamaldi", 176.0, 14.0)]),
    "iapetus": dict(clean_edges=True, seam=True, src="PIA18436.tif", left=0, out=8192, band="G", nodata=None,
                    checks=[("Cassini R", -92.6, -28.1), ("Engelier", 95.3, -40.5), ("Turgis", -28.4, 16.9)]),
}


def run(body, over=None):
    c = dict(CFG[body]); c.update(over or {})
    d = c.get("dir", body)
    src = ROOT + d + "/" + c["src"]
    with tifffile.TiffFile(src) as t:
        a = t.pages[0].asarray()
    if a.ndim == 3 and a.shape[0] in (3, 4) and a.shape[2] not in (3, 4):
        a = np.moveaxis(a, 0, -1)
    nod = c.get("nodata", [0])
    if a.ndim == 3:
        a = a[..., :3]
        valid = np.ones(a.shape[:2], bool) if nod is None else ~np.all(a == 0, axis=-1)
        band = c.get("band", "lum")
        if band == "lum":
            a = a.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        elif band == "G":
            a = a[..., 1].astype(np.float32)
        else:
            a = a.astype(np.float32)
    else:
        valid = np.ones(a.shape, bool) if nod is None else ~np.isin(a, nod)
        a = a.astype(np.float32)
    if c.get("clean_edges"):
        a = clean_edges(a)
    H0, W0 = valid.shape
    W = c["out"]; H = W // 2
    if W <= W0:
        out, cov = area_resize(a, W, H, valid)
    else:
        # upsample: fill invalid with mean first, Lanczos; coverage resampled bilinearly
        m = float(a[valid].mean())
        a2 = np.where(valid[..., None] if a.ndim == 3 else valid, a, m)
        out = lanczos_resize(a2, W, H)
        cov = np.asarray(Image.fromarray(valid.astype(np.float32), "F").resize((W, H), Image.BILINEAR))
    out = roll_lon(out, c["left"]); cov = roll_lon(cov, c["left"])
    if c.get("seam") and out.ndim == 2:
        out = fix_seam(out, int(round((c["left"] + 180) / 360 * W)) % W)
    real = coverage_fraction(np.clip(cov, 0, 1))
    if nod is not None:
        mean = float((out[cov > 0.99]).mean(axis=0).mean()) if out.ndim == 2 else out[cov > 0.99].mean(axis=0)
        cc = np.clip(cov, 0, 1)
        if out.ndim == 3: cc = cc[..., None]
        out = out * cc + mean * (1 - cc) if c.get("fill", "mean") == "mean" else out
    else:
        mean = float(out.mean())
    out8 = to_u8(out)
    save_png(out8, ROOT + d + "/" + c.get("name", "T_" + body + ".png"))
    mark(out8, [(lo, la, n) for n, lo, la in c.get("checks", [])], ROOT + "_preview/" + body + "_check.jpg")
    info = dict(body=body, in_shape=[H0, W0], out=[W, H], coverage_real=round(real, 4),
                fill_level=(round(float(np.mean(mean)), 2)), up=W > W0)
    print(json.dumps(info))
    return info


if __name__ == "__main__":
    for b in sys.argv[1:]:
        run(b)
