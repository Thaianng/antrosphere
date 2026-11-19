"""How much of each object's light is already in the Milky Way background map (source/T_Sky_Diffuse.png)?

The map is galactic equirectangular, 16-bit linear, u = 0.5 - l/360, v = 0.5 + b/180 (galactic north at the bottom),
rendered as L = (map rgb . luma) x DIFFUSE_NITS cd/m^2 with DIFFUSE_NITS = (sky_mean - catalog_lux/4pi) / map mean
(py/build_universe_assets.py). For each object: excess luminance inside its footprint ellipse over the median of an
annulus (1.4-2.2 x), integrated over solid angle -> lux, compared with the object's illuminance
2.54e-6 * 10^(-0.4 V) lux. Writes _meta/skymap_check.json."""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D

ROOT = os.path.dirname(os.path.dirname(D.DL))           # unreal/
R = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
              [0.4941094279, -0.4448296300, 0.7469822445],
              [-0.8676661490, -0.1980763734, 0.4559837762]])


def eq2gal(ra, dec):
    a, d = np.radians(ra), np.radians(dec)
    v = np.array([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)])
    g = np.tensordot(R, v, axes=1)
    return np.degrees(np.arctan2(g[1], g[0])) % 360, np.degrees(np.arcsin(np.clip(g[2], -1, 1)))


def load_map():
    cache = os.path.join(D.DL, "_meta", "skymap_lum.npy")
    if os.path.exists(cache):
        return np.load(cache)
    q = D.read_png16(os.path.join(ROOT, "source", "T_Sky_Diffuse.png")) / 65535.0
    Y = (q @ np.array([0.2126, 0.7152, 0.0722])).astype(np.float32)
    np.save(cache, Y)
    return Y


def main(objs):
    Y = load_map()
    H, W = Y.shape
    phot = json.load(open(os.path.join(ROOT, "Antrosphere", "Data", "photometry.json")))
    meta = json.load(open(os.path.join(ROOT, "source", "universe", "stars_meta.json")))
    nits = (phot["sky_mean_cd_m2"] - meta["catalog_lux"] / (4 * math.pi)) / meta["diffuse_map_mean"]
    out = {"_doc": __doc__, "diffuse_nits_per_unit": nits}
    for oid, o in objs.items():
        ra0, dec0 = o["ra"], o["dec"]
        a, b, pa = o["a"], o["b"], o["pa"]
        rmax = 2.3 * a / 2 / 60
        n = 241
        xs = np.linspace(-rmax, rmax, n)
        XI, ET = np.meshgrid(xs, xs)
        ra, dec = D.tan_deproject(XI, ET, ra0, dec0)
        l, bb = eq2gal(ra, dec)
        col = ((0.5 - l / 360) % 1.0) * W
        row = (0.5 + bb / 180) * H
        val = Y[np.clip(row.astype(int), 0, H - 1), np.clip(col.astype(int), 0, W - 1)]
        p = math.radians(pa)
        u = (XI * math.sin(p) + ET * math.cos(p)) * 60
        v = (XI * math.cos(p) - ET * math.sin(p)) * 60
        e = (u / (a / 2)) ** 2 + (v / (b / 2)) ** 2
        inside = e <= 1.0
        ann = (e >= 1.4 ** 2) & (e <= 2.2 ** 2)
        bg = float(np.median(val[ann]))
        dpix = (xs[1] - xs[0]) * math.pi / 180
        Lex = (val[inside] - bg).sum() * nits * dpix * dpix        # cd/m^2 * sr = lux
        lux_obj = 2.54e-6 * 10 ** (-0.4 * o["V"]) if o.get("V") is not None else None
        res = {"map_excess_lux": float(Lex), "object_lux": lux_obj,
               "fraction_in_map": float(Lex / lux_obj) if lux_obj else None,
               "map_peak_over_bg": float(np.percentile(val[inside], 95) / max(bg, 1e-9)),
               "map_resolution_arcmin": 360 * 60 / W}
        out[oid] = res
        print(f"{oid:12s} V {o.get('V')!s:6.6s} excess {Lex:.3g} lux obj {lux_obj!s:9.9s} frac {res['fraction_in_map']!s:6.6s} peak/bg {res['map_peak_over_bg']:.2f}")
    D.save_json(os.path.join(D.DL, "_meta", "skymap_check.json"), out)


if __name__ == "__main__":
    objs = json.load(open(sys.argv[1]))
    main(objs)
