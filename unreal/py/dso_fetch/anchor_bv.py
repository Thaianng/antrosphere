"""Two-band objects (only DECam r and z: Omega Cen, 47 Tuc): r-z alone does not fix the visible colour (the 2-band fit
came out blue for clusters of B-V ~ 0.8). Per-channel gains set the image's flux-weighted mean colour to a blackbody of
the catalogue (Harris 2010) B-V; the per-pixel pattern stays. Updates the PNG and result.json.
python -I anchor_bv.py omegacen 47tuc"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D, colour as C, configs, objects
from magclouds import bv_target

HN = {g[0]: g[2] for g in objects.GLOBULARS}

for oid in sys.argv[1:]:
    odir = os.path.join(D.DL, oid)
    rp = os.path.join(odir, "result.json")
    res = json.load(open(rp))
    r = res["result"]
    if r.get("colour_anchor"):
        print(oid, "already anchored"); continue
    bv = configs.GC[HN[oid]]["bv_color"]
    T, target = bv_target(bv)
    png = os.path.join(odir, f"T_dso_{oid}.png")
    a = D.read_png16(png).astype(np.float64) / 65535.0
    mean = C.norm_y(a.reshape(-1, 3).sum(0))
    g = np.asarray(target) / np.asarray(mean)
    b = a * g
    b /= max(b.max(), 1e-30)
    q = D.write_png16(png, np.clip(b, 0, 1))
    r["y_sum"] = float((q @ C.LUMA).sum())
    r["rgb_mean_before_anchor"] = r["rgb_mean"]
    r["rgb_mean"] = [float(x) for x in C.norm_y(q.reshape(-1, 3).astype(float).sum(0))]
    r["colour_anchor"] = {"bv_catalogue": bv, "bv_source": "[src] Harris 2010 B-V via HEASARC", "blackbody_T": T,
                          "gains": [float(x) for x in g]}
    from process import save_preview
    save_preview(os.path.join(odir, f"preview_{oid}.jpg"), b)
    D.save_json(rp, res)
    print(oid, bv, round(T), [round(x, 3) for x in g], r["rgb_mean"])
