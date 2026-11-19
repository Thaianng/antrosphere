"""Offset V(Johnson, Vega) - V_AB(Bessell V, synthetic from g r i through the continuum matrix), fitted to Gaia DR3
synthetic photometry (GSPC: SDSS g r i in AB, Johnson V in Vega) of ~1000 unflagged stars in two high-latitude fields."""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import dsolib as D, colour as C
cache = os.path.join(D.DL, "_meta")
stars = []
for tag, ra, dec in (("f1", 210.8, 54.35), ("f2", 150.0, 2.2)):
    stars += D.gaia_gspc(os.path.join(cache, f"gspc_{tag}.json"), ra, dec, 1.0, 12.0, 17.0)
M, _ = C.continuum_matrix("sdss", list("gri"))
dv, col = [], []
for s in stars:
    if any(s.get(k) is None for k in ("g_sdss_mag", "r_sdss_mag", "i_sdss_mag", "v_jkc_mag")):
        continue
    if any(s.get(k) not in (0, None) for k in ("g_sdss_flag", "r_sdss_flag", "i_sdss_flag")):
        continue
    f = np.array([10 ** (-0.4 * (s[k] - 22.5)) for k in ("g_sdss_mag", "r_sdss_mag", "i_sdss_mag")])
    vab = 22.5 - 2.5 * np.log10(M[3] @ f)
    dv.append(s["v_jkc_mag"] - vab); col.append(s["g_sdss_mag"] - s["r_sdss_mag"])
dv, col = np.array(dv), np.array(col)
k = np.polyfit(col, dv, 1)
off = float(np.median(dv))
res = {"V_vega_minus_V_ab": off, "fit_intercept": float(k[1]), "fit_slope_g_r": float(k[0]), "n": int(len(dv)), "scatter_mag": float(D.mad_sigma(dv)),
       "colour_trend_per_mag_g_r": float(k[0]), "g_r_range": [float(np.percentile(col, 5)), float(np.percentile(col, 95))],
       "source": "Gaia DR3 GSPC (Gaia Collaboration, Montegriffo et al. 2023) [src]; offset [calc]"}
out = {s: res for s in ("sdss", "ps1", "decam")}
json.dump(out, open(os.path.join(cache, "v_offset.json"), "w"), indent=1)
print(json.dumps(res, indent=1))
