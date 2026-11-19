"""Per-object processing configuration, built from the catalogue metadata in _meta/."""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import objects
META = os.path.join(os.path.dirname(HERE), "_meta")


def _j(name):
    p = os.path.join(META, name)
    return json.load(open(p)) if os.path.exists(p) else {}


RC3 = _j("meta_rc3.json")
GC = _j("meta_globclust.json")
PN = _j("meta_plnebulae.json")
MS = _j("meta_messier.json")
COV = _j("coverage.json")
OVR = _j("overrides.json")      # hand decisions (layer, fov) with reasons, see dso_research.md

# Line ratios for planetary nebulae (observed, relative to H-alpha for the red group, H-beta for the blue group).
# Only the intra-group ratios are taken from here; the red/blue balance is measured from the g and r images.
PN_RATIOS = {
    "m57": {"NII6583": 0.9, "SII": 0.12, "OIII5007": 9.0, "HeII4686": 0.15, "OI6300": 0.05},
    "m27": {"NII6583": 1.1, "SII": 0.15, "OIII5007": 9.5, "HeII4686": 0.3, "OI6300": 0.06},
    "ngc7293": {"NII6583": 0.8, "SII": 0.12, "OIII5007": 6.0, "HeII4686": 0.3, "OI6300": 0.05},
    "m97": {"NII6583": 0.15, "SII": 0.03, "OIII5007": 10.0, "HeII4686": 0.4, "OI6300": 0.0},
    "ngc6543": {"NII6583": 0.3, "SII": 0.02, "OIII5007": 11.0, "HeII4686": 0.0, "OI6300": 0.01},
    "ngc3132": {"NII6583": 0.8, "SII": 0.1, "OIII5007": 7.0, "HeII4686": 0.05, "OI6300": 0.03},
    "ngc7009": {"NII6583": 0.06, "SII": 0.01, "OIII5007": 13.0, "HeII4686": 0.25, "OI6300": 0.0},
    "m76": {"NII6583": 1.6, "SII": 0.2, "OIII5007": 8.0, "HeII4686": 0.3, "OI6300": 0.08},
}


# Objects not in the catalogue tables above (parameters from memory -> [unverified] in the catalogue)
EXTRA = {
    "m1": {"name": "Crab Nebula (M1)", "kind": "planetary", "type": "snr", "cat": None,
           "center": [83.63308, 22.01450], "size_arcmin": [7.0, 5.0], "pa_deg": 130.0, "colour_model": "emission",
           "continuum": "powerlaw:0.8", "ebv_cont": 0.52, "margin": 2.2, "minfrac": 2.2, "nucleus_keep_arcsec": 15.0,
           "protect_scale": 1.3, "distance_pc": 2000,
           "line_ratios": {"NII6583": 0.6, "SII": 0.45, "OIII5007": 4.0, "HeII4686": 0.25, "OI6300": 0.12}},
    "m42": {"name": "Orion Nebula (M42, with M43)", "kind": "nebula", "type": "emission", "cat": None,
            "center": [83.82, -5.39], "size_arcmin": [85.0, 60.0], "pa_deg": 0.0, "colour_model": "emission",
            "continuum": "flatnu", "ebv_cont": 0.1, "fov_arcmin": [78.0, 90.0], "margin": 1.0, "minfrac": 1.0,
            "protect_scale": 1.0, "keep_scale": 0.6, "star_r_max_arcsec": 18.0, "star_r_cap_within_arcmin": 9.0, "growth": False, "distance_pc": 400,
            "gaia_gmax": 17.0,
            "line_ratios": {"NII6583": 0.22, "SII": 0.06, "OIII5007": 3.3, "OI6300": 0.01, "HeI5876": 0.04}},
    "m78": {"name": "M78 (NGC 2068, reflection)", "kind": "galaxy", "type": "reflection", "cat": None,
            "center": [86.6917, 0.0792], "size_arcmin": [8.0, 6.0], "pa_deg": 0.0, "colour_model": "continuum",
            "margin": 3.0, "minfrac": 3.0, "nucleus_keep_arcsec": 30.0, "distance_pc": 400},
    "m11": {"name": "Wild Duck Cluster (M11, NGC 6705)", "kind": "globular", "type": "open", "cat": None,
            "center": [282.7708, -6.2700], "size_arcmin": [14.0, 14.0], "pa_deg": 0.0, "colour_model": "continuum",
            "r_h_arcmin": 3.0, "margin": 1.8, "minfrac": 1.8, "protect_scale": 1.0, "vmag_cat": 5.8, "distance_pc": 1877},
    "ngc869": {"name": "h Persei (NGC 869, Double Cluster)", "kind": "globular", "type": "open", "cat": None,
               "center": [34.7417, 57.1333], "size_arcmin": [18.0, 18.0], "pa_deg": 0.0, "colour_model": "continuum",
               "r_h_arcmin": 4.0, "margin": 1.6, "minfrac": 1.6, "protect_scale": 1.0, "vmag_cat": 4.3, "distance_pc": 2300},
    "ngc884": {"name": "chi Persei (NGC 884, Double Cluster)", "kind": "globular", "type": "open", "cat": None,
               "center": [35.5833, 57.1500], "size_arcmin": [18.0, 18.0], "pa_deg": 0.0, "colour_model": "continuum",
               "r_h_arcmin": 4.0, "margin": 1.6, "minfrac": 1.6, "protect_scale": 1.0, "vmag_cat": 4.4, "distance_pc": 2300},
}


def box_for_ellipse(a, b, pa, margin, minfrac):
    p = math.radians(pa)
    ex = math.sqrt((a / 2 * math.sin(p)) ** 2 + (b / 2 * math.cos(p)) ** 2)
    ey = math.sqrt((a / 2 * math.cos(p)) ** 2 + (b / 2 * math.sin(p)) ** 2)
    fx = max(2 * ex * margin, minfrac * a)
    fy = max(2 * ey * margin, minfrac * a)
    return fx, fy


def base(oid):
    for gid, name, rc3n, hl in objects.GALAXIES:
        if gid == oid:
            r = RC3[rc3n]
            a = 0.1 * 10 ** r["log_d25"]
            b = a / 10 ** r.get("log_r25", 0.0)
            pa = r.get("position_angle", 0)
            if pa in (-32768, None):
                pa = 0.0
            early = (r.get("hubble_stage") is not None and r["hubble_stage"] <= -1)
            return {"id": oid, "name": name, "kind": "galaxy", "type": "galaxy", "cat": rc3n,
                    "center": [r["ra"], r["dec"]], "size_arcmin": [a, b], "pa_deg": float(pa),
                    "colour_model": "continuum", "margin": 3.0 if early else 2.0, "minfrac": 1.2 if early else 0.9,
                    "hubble_stage": r.get("hubble_stage")}
    for gid, name, hn in objects.GLOBULARS:
        if gid == oid:
            r = GC[hn]
            rh = r.get("half_light_radius", 1.0)
            ell = r.get("ellipticity", 0.0) or 0.0
            d = 2 * rh * 4                      # protected diameter: 4 half-light radii
            return {"id": oid, "name": name, "kind": "globular", "type": "globular", "cat": hn,
                    "center": [r["ra"], r["dec"]], "size_arcmin": [d, d * (1 - ell)], "pa_deg": 0.0,
                    "r_h_arcmin": rh, "colour_model": "continuum", "margin": 1.6, "minfrac": 1.0,
                    "protect_scale": 1.0}
    for gid, name, pnn in objects.PLANETARIES:
        if gid == oid:
            r = PN.get(pnn, {})
            dia = (r.get("opt_diameter") or 60.0) / 60.0
            return {"id": oid, "name": name, "kind": "planetary", "type": "planetary", "cat": pnn,
                    "center": [r.get("ra"), r.get("dec")], "size_arcmin": [dia, dia], "pa_deg": 0.0,
                    "colour_model": "emission", "line_ratios": PN_RATIOS.get(oid, {}), "margin": 3.0,
                    "minfrac": 3.0, "nucleus_keep_arcsec": (0.6 * dia * 60 if dia < 2.0 else max(6.0, 0.15 * dia * 60)), "protect_scale": 1.6}
    if oid in EXTRA:
        c = dict(EXTRA[oid]); c["id"] = oid
        return c
    raise KeyError(oid)


def get(oid):
    cfg = base(oid)
    cfg.update(OVR.get(oid, {}).get("base", {}))
    for k, v in OVR.get(oid, {}).items():
        if k not in ("base", "layer", "reason"):
            cfg[k] = v
    a, b = cfg["size_arcmin"]
    fx, fy = box_for_ellipse(a, b, cfg["pa_deg"], cfg["margin"], cfg["minfrac"])
    fx, fy = cfg.get("fov_arcmin", (fx, fy))
    if cfg["kind"] == "planetary":
        fx, fy = max(fx, 4.0), max(fy, 4.0)
    longpx = cfg.get("long_px", 1024)
    ps = max(fx, fy) * 60 / longpx
    ps = max(ps, 0.27)
    cfg["pixscale"] = round(ps, 4)
    cfg["npx"] = [int(round(fx * 60 / ps)), int(round(fy * 60 / ps))]
    cov = COV.get(oid, {})
    layer = None
    for L in ("ls-dr10", "ps1", "sdss"):
        c = cov.get(L)
        if c and sum(1 for v in c.values() if v > 0.98) >= 3 and c.get("g", 0) > 0.98 and c.get("r", 0) > 0.98:
            layer = L
            break
    cfg["layer"] = OVR.get(oid, {}).get("layer", layer)
    cfg["layer_reason"] = OVR.get(oid, {}).get("reason", "first of ls-dr10 / ps1 / sdss covering g, r and a third band")
    return cfg


ALL = list(EXTRA) + [g[0] for g in objects.GALAXIES] + [g[0] for g in objects.GLOBULARS] + [g[0] for g in objects.PLANETARIES]
