"""The explorer's other black holes (key J after Sgr A* and M87*) → Antrosphere/Data/holes.json.

Values and sources: tests/black_holes_research.md (literature 2020–2026). Per hole: mass, distance, sky position →
galactocentric place (Data/milkyway.json's frame, as the C++); the sky frame (east, north, away from Earth) there; the
disc axis (an orbit's normal from its i, Ω, or a stated assumption); spins to offer (K); the measured thin disc (accretion
rate as a fraction of Eddington and outer radius; 0 = none, e.g. dormant or lone holes) and the disc drawn when fed (V);
companion stars on their relative Kepler orbits, as spheres with the blackbody surface luminance of their T_eff
(thin_disc.py's table); the Earth sky as background for holes within a few kpc; arrival framing.
    python py/blackhole/holes.py        (then python py/blackhole/thin_disc.py: the disc's T scale per hole)
"""
import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OBL = math.radians(23.4392911)
EQ2GAL = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                   [0.4941094279, -0.44482963, 0.7469822445],
                   [-0.867666149, -0.1980763734, 0.4559837762]])
RG_KM_PER_MSUN = 1.476625
AU_KM, RSUN_KM, PC_KM = 1.495978707e8, 695700.0, 3.0856775814913673e13

MW = json.loads((ROOT / "Antrosphere/Data/milkyway.json").read_text(encoding="utf-8"))
ECL2GC = np.array(MW["ecliptic_to_galactocentric"])
SUN_KPC = np.array(MW["sun_kpc"])
TD = json.loads((ROOT / "Antrosphere/Data/thindisc.json").read_text(encoding="utf-8"))
BB = TD["blackbody"]


def eq_to_ecl(v):
    return np.array([v[0], v[1] * math.cos(OBL) + v[2] * math.sin(OBL), -v[1] * math.sin(OBL) + v[2] * math.cos(OBL)])


def ecl_to_eq(v):
    return np.array([v[0], v[1] * math.cos(OBL) - v[2] * math.sin(OBL), v[1] * math.sin(OBL) + v[2] * math.cos(OBL)])


def sky_frame(ra_deg, dec_deg):
    """East, north, away (from Earth) at a sky position, galactocentric axes."""
    a, d = math.radians(ra_deg), math.radians(dec_deg)
    away = np.array([math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)])
    east = np.array([-math.sin(a), math.cos(a), 0.0])
    north = np.cross(away, east)
    return [ECL2GC @ eq_to_ecl(v) for v in (east, north, away)]


def orbit_vectors(i, node, peri):
    """The S-stars' Thiele–Innes convention (Universe.cpp SStarRg/CompRg): position = a (X·P + Y·Q), (east, north, away)."""
    i, O, w = map(math.radians, (i, node, peri))
    cw, sw, cO, sO, ci, si = math.cos(w), math.sin(w), math.cos(O), math.sin(O), math.cos(i), math.sin(i)
    P = np.array([cw * sO + sw * cO * ci, cw * cO - sw * sO * ci, sw * si])     # east, north, away
    Q = np.array([-sw * sO + cw * cO * ci, -sw * cO - cw * sO * ci, cw * si])
    return P, Q


def blackbody(T):
    """Surface luminance (cd/m²) and linear-sRGB colour (Y = 1) of a blackbody, from thin_disc.py's table."""
    x = np.linspace(BB["logT0"], BB["logT1"], len(BB["log10_cd_m2"]))
    lt = math.log10(T)
    L = 10 ** np.interp(lt, x, BB["log10_cd_m2"])
    rgb = [float(np.interp(lt, x, np.array(BB["rgb"])[:, k])) for k in range(3)]
    return float(L), rgb


def tde_disc_M(mass, star_msun=1.0, star_rsun=1.0):
    """2 × the tidal radius of a star (a TDE's circularised disc), in GM/c² of the hole."""
    rt = star_rsun * RSUN_KM * (mass / star_msun) ** (1 / 3)
    return 2 * rt / (mass * RG_KM_PER_MSUN)


def roche_lobe(q):
    """Eggleton 1983: the Roche lobe radius / separation of the body with mass ratio q = M_this / M_other."""
    return 0.49 * q ** (2 / 3) / (0.6 * q ** (2 / 3) + math.log(1 + q ** (1 / 3)))


def build(h):
    mass = h["mass_msun"]
    rg = mass * RG_KM_PER_MSUN
    east, north, away = sky_frame(h["ra_deg"], h["dec_deg"])
    pos = SUN_KPC + ECL2GC @ eq_to_ecl(np.array([math.cos(math.radians(h["dec_deg"])) * math.cos(math.radians(h["ra_deg"])),
                                                 math.cos(math.radians(h["dec_deg"])) * math.sin(math.radians(h["ra_deg"])),
                                                 math.sin(math.radians(h["dec_deg"]))])) * h["distance_pc"] / 1000.0
    stars = []
    axis = None
    for c in h.get("companions", []):
        P, Q = orbit_vectors(c["i_deg"], c["node_deg"], c["peri_deg"])
        n = np.cross(P, Q)                                  # the orbit's angular momentum, (east, north, away)
        if axis is None:
            axis = n[0] * east + n[1] * north + n[2] * away
        a_rel_au = c["a_rel_au"]
        L, rgb = blackbody(c["teff_K"])
        rad_M = c["radius_rsun"] * RSUN_KM / rg
        stars.append({"name": c["name"], "a_M": a_rel_au * AU_KM / rg, "e": c["e"], "i_deg": c["i_deg"], "node_deg": c["node_deg"],
                      "peri_deg": c["peri_deg"], "t_peri_yr": c["t_peri_yr"], "period_yr": c["period_d"] / 365.25,
                      "radius_M": rad_M, "rgb": [round(x, 5) for x in rgb],
                      "cd_per_M2": float(f"{L * math.pi * rad_M ** 2:.6g}"), "teff_K": c["teff_K"],
                      "surface_cd_m2": float(f"{L:.4g}")})
    if axis is None:
        axis = np.array(h["axis_galactic"], float)          # an assumption, stated in the hole's notes
    axis = axis / np.linalg.norm(axis)
    d = h["disc"]
    return {"id": h["id"], "name": h["name"], "title_vi": h["title_vi"], "note_vi": h["note_vi"], "spin_note_vi": h["spin_note_vi"],
            "kind": h["kind"], "mass_msun": mass, "rg_km": rg, "distance_pc": h["distance_pc"], "ra_deg": h["ra_deg"], "dec_deg": h["dec_deg"],
            "galactocentric_kpc": [round(float(x), 9) for x in pos], "axis_galactic": [round(float(x), 6) for x in axis],
            "sky_to_galactic": [[round(float(x), 9) for x in v] for v in (east, north, away)],
            "spins": h["spins"], "local_sky": h["distance_pc"] < 5000,
            "disc": {"real_rate": d["real_rate"], "real_r_out_M": d["real_r_out_M"], "cine_r_out_M": d["cine_r_out_M"]},
            "view": h["view"], "stars": stars, "sources": h.get("sources", "")}


# ── the holes (tests/black_holes_research.md); filled from the research
HOLES = []


def main():
    gal = EQ2GAL @ np.array([ecl_to_eq(c) for c in ECL2GC]).T   # galactocentric → galactic (l, b) axes: G = EQ2GAL·R·ECL2GCᵀ
    out = {"_doc": __doc__.strip().splitlines()[0] + " See py/blackhole/holes.py.",
           "galactocentric_to_galactic": [[round(float(x), 9) for x in row] for row in gal],
           "holes": [build(h) for h in HOLES]}
    (ROOT / "Antrosphere/Data/holes.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    for h in out["holes"]:
        print(f"{h['id']}: {h['mass_msun']} M☉, r_g {h['rg_km']:.4g} km, {h['distance_pc']:.4g} pc, galactocentric "
              f"{np.round(h['galactocentric_kpc'], 3)}, axis {np.round(h['axis_galactic'], 3)}, "
              + ", ".join(f"{s['name']} a {s['a_M']:.4g} M R {s['radius_M']:.4g} M" for s in h["stars"]))
    print("wrote Antrosphere/Data/holes.json")


if __name__ == "__main__":
    main()
