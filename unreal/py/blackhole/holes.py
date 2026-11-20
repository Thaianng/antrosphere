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
        assert c["node_deg"] is not None and c["peri_deg"] is not None and c["tp_key"] in TP, f"{h['id']}: orbit elements missing"
        c["t_peri_yr"] = TP[c["tp_key"]]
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
    if axis is None and "axis_tilt_deg" in h:               # a type-1 quasar: the disc faces us within ~45°; assumed
        t = math.radians(h["axis_tilt_deg"])
        axis = -away * math.cos(t) + north * math.sin(t)
    if axis is None:
        axis = np.array(h["axis_galactic"], float)          # an assumption, stated in the hole's notes
    axis = axis / np.linalg.norm(axis)
    d = dict(h["disc"])
    if d["cine_r_out_M"] is None:
        # fed by its companion (Roche-lobe overflow): the disc fills ~0.7 of the hole's Roche lobe at periastron
        c = h["companions"][0]
        rl = roche_lobe(mass / c["mass_msun"]) * c["a_rel_au"] * (1 - c["e"]) * AU_KM / rg
        d["cine_r_out_M"] = min(0.7 * rl, 0.9 * TD["r_max_M"])
    return {"id": h["id"], "name": h["name"], "title_vi": h["title_vi"], "note_vi": h["note_vi"], "spin_note_vi": h["spin_note_vi"],
            "kind": h["kind"], "mass_msun": mass, "rg_km": rg, "distance_pc": h["distance_pc"], "ra_deg": h["ra_deg"], "dec_deg": h["dec_deg"],
            "galactocentric_kpc": [round(float(x), 9) for x in pos], "axis_galactic": [round(float(x), 6) for x in axis],
            "sky_to_galactic": [[round(float(x), 9) for x in v] for v in (east, north, away)],
            "spins": h["spins"], "local_sky": h["distance_pc"] < 5000,
            "disc": {"real_rate": d["real_rate"], "real_r_out_M": round(d["real_r_out_M"], 3), "cine_r_out_M": round(d["cine_r_out_M"], 3)},
            "view": h["view"], "stars": stars, "sources": h.get("sources", "")}


# ── the holes (tests/black_holes_research.md: values, uncertainties and sources)
CYGX1_RG_KM = 21.2 * RG_KM_PER_MSUN
jdyr = lambda jd: 2000.0 + (jd - 2451545.0) / 365.25
# periastron epochs (decimal years; research "orbital elements for placement"): Gaia BH1/BH2 El-Badry 2023a/b (J2016.0 + −1.1 d, + 49.3 d), BH3 Panuzzo 2024 (JD 2458177.39), Cyg X-1 from the Brocksopp 1999 conjunction ephemeris with the O star nearest us at u = 270° (±0.1 d)
TP = {"gaiabh1": jdyr(2457387.9), "gaiabh2": jdyr(2457438.3), "gaiabh3": jdyr(2458177.39), "cygx1": jdyr(2461362.662)}

HOLES = [
    {"id": "cygx1", "name": "Cygnus X-1", "kind": "xrb", "mass_msun": 21.2, "distance_pc": 2220.0,
     "ra_deg": 299.590316, "dec_deg": 35.201607,
     "title_vi": "Cygnus X-1 · hố đen sao trong hệ đôi (21 lần Mặt Trời · cách 7.240 năm ánh sáng · hố đen đầu tiên được công nhận)",
     "note_vi": "đĩa thật (trạng thái mềm, ~2,4% Eddington), ăn gió của sao siêu khổng lồ xanh HDE 226868 cách 0,24 AU · "
                "ngôi sao sáng hơn đĩa ~2.000 lần · chưa vẽ tia phản lực, gió sao · nền: trời nhìn từ Trái Đất",
     "spin_note_vi": "còn tranh cãi: 0,87–0,90 (phổ liên tục + phản xạ 2024), > 0,998 (phổ liên tục 2021), ~0–0,1 (XRISM 2026)",
     "spins": [0.94, 0.998, 0.001],
     # the disc's outer edge ~1e11 cm (research: 1e11 default, up to 1.1e12)
     "disc": {"real_rate": 0.024, "real_r_out_M": 1e6 / CYGX1_RG_KM, "cine_r_out_M": 1e6 / CYGX1_RG_KM},
     "view": {"dist_M": 150.0, "incl_deg": 75.0},   # Earth sees the orbit at 27.5°: -Incl=27.5
     # the orbit is seen clockwise on the sky (i > 90° in the Thiele–Innes convention); Ω = 64° assumes the jet ⟂ the orbit
     "companions": [{"name": "HDE 226868", "a_rel_au": 0.244, "e": 0.0189, "i_deg": 180 - 27.51, "node_deg": 64.0, "peri_deg": 306.6,
                     "tp_key": "cygx1", "period_d": 5.599829, "radius_rsun": 22.3, "teff_K": 31100, "mass_msun": 40.6}]},
    {"id": "gaiabh1", "name": "Gaia BH1", "kind": "dormant", "mass_msun": 9.62, "distance_pc": 477.0,
     "ra_deg": 262.17120816, "dec_deg": -0.58109202,
     "title_vi": "Gaia BH1 · hố đen gần Trái Đất nhất đã biết (9,6 lần Mặt Trời · cách 1.560 năm ánh sáng)",
     "note_vi": "đang ngủ: không có đĩa (tia X < 3e30 erg/s) · chỉ thấy ánh sáng nền bị bẻ cong và một sao giống Mặt Trời quay quanh "
                "mỗi 186 ngày (1,4 AU) · nền: bầu trời nhìn từ Trái Đất (gần đúng)",
     "spin_note_vi": "chưa đo được",
     "spins": [0.001, 0.5, 0.94],
     "disc": {"real_rate": 0.0, "real_r_out_M": 36.0, "cine_r_out_M": None},
     "view": {"dist_M": 60.0, "incl_deg": -1},
     "companions": [{"name": "sao Gaia BH1", "a_rel_au": 1.40, "e": 0.451, "i_deg": 126.6, "node_deg": 97.8, "peri_deg": 12.8,
                     "tp_key": "gaiabh1", "period_d": 185.59, "radius_rsun": 0.99, "teff_K": 5850, "mass_msun": 0.93}]},
    {"id": "gaiabh2", "name": "Gaia BH2", "kind": "dormant", "mass_msun": 8.94, "distance_pc": 1160.0,
     "ra_deg": 207.56971624, "dec_deg": -59.2390050,
     "title_vi": "Gaia BH2 · hố đen ngủ cùng một sao khổng lồ đỏ (8,9 lần Mặt Trời · cách 3.780 năm ánh sáng)",
     "note_vi": "đang ngủ: không có đĩa · sao khổng lồ đỏ (7,8 lần bán kính Mặt Trời) quay quanh mỗi 3,5 năm (5 AU) · "
                "nền: bầu trời nhìn từ Trái Đất (gần đúng)",
     "spin_note_vi": "chưa đo được",
     "spins": [0.001, 0.5, 0.94],
     "disc": {"real_rate": 0.0, "real_r_out_M": 36.0, "cine_r_out_M": None},
     "view": {"dist_M": 60.0, "incl_deg": -1},
     "companions": [{"name": "sao Gaia BH2", "a_rel_au": 4.96, "e": 0.5176, "i_deg": 34.87, "node_deg": 266.9, "peri_deg": 130.9,
                     "tp_key": "gaiabh2", "period_d": 1276.7, "radius_rsun": 7.77, "teff_K": 4604, "mass_msun": 1.07}]},
    {"id": "gaiabh3", "name": "Gaia BH3", "kind": "dormant", "mass_msun": 32.70, "distance_pc": 590.6,
     "ra_deg": 294.8278625, "dec_deg": 14.9309796,
     "title_vi": "Gaia BH3 · hố đen sao nặng nhất Ngân Hà đã biết (32,7 lần Mặt Trời · cách 1.930 năm ánh sáng)",
     "note_vi": "đang ngủ: không có đĩa · một sao khổng lồ già, rất nghèo kim loại, quay quanh mỗi 11,6 năm trên quỹ đạo rất dẹt "
                "(4,5–28,6 AU) · nền: bầu trời nhìn từ Trái Đất (gần đúng)",
     "spin_note_vi": "chưa đo được",
     "spins": [0.001, 0.5, 0.94],
     "disc": {"real_rate": 0.0, "real_r_out_M": 36.0, "cine_r_out_M": None},
     "view": {"dist_M": 60.0, "incl_deg": -1},
     "companions": [{"name": "sao Gaia BH3", "a_rel_au": 16.5, "e": 0.7291, "i_deg": 110.58, "node_deg": 136.236, "peri_deg": 77.34,
                     "tp_key": "gaiabh3", "period_d": 4253.1, "radius_rsun": 4.936, "teff_K": 5212, "mass_msun": 0.76}]},
    {"id": "ogle0462", "name": "OGLE-2011-BLG-0462", "kind": "isolated", "mass_msun": 7.15, "distance_pc": 1520.0,
     "ra_deg": 267.917533, "dec_deg": -29.890694,
     "title_vi": "OGLE-2011-BLG-0462 · hố đen lang thang một mình (7,1 lần Mặt Trời · cách 4.960 năm ánh sáng · lộ ra nhờ thấu kính hấp dẫn)",
     "note_vi": "không bạn đồng hành, không đĩa (tia X < 3e29 erg/s): chỉ thấy nhờ nó bẻ cong ánh sáng sao phía sau, vùng lõi Ngân Hà · "
                "bay 51 km/s · hố đen đơn độc duy nhất đã xác nhận · nền: bầu trời nhìn từ Trái Đất (gần đúng) · trục quay chưa biết",
     "spin_note_vi": "chưa đo được",
     "spins": [0.001, 0.5, 0.94],
     "axis_galactic": [0.0, 0.0, 1.0],
     "disc": {"real_rate": 0.0, "real_r_out_M": 36.0, "cine_r_out_M": tde_disc_M(7.15)},
     "view": {"dist_M": 60.0, "incl_deg": -1},
     "companions": []},
    {"id": "ton618", "name": "TON 618", "kind": "quasar", "mass_msun": 6.6e10, "distance_pc": 5.614e9,
     "ra_deg": 187.10375, "dec_deg": 31.477222,
     "title_vi": "TON 618 · một trong những hố đen lớn nhất từng đo (~66 tỷ lần Mặt Trời · chuẩn tinh, ánh sáng đã đi 10,8 tỷ năm)",
     "note_vi": "đĩa thật của chuẩn tinh: ~20% Eddington (14–29%), sáng gấp 400 nghìn tỷ lần Mặt Trời · đĩa vẽ tới 1.000 M (giả định: xa hơn "
                "đĩa tự hấp dẫn vỡ ra) · hướng đĩa giả định · khối lượng sai số ~×3 · chưa vẽ thiên hà chủ, mây khí, tia phản lực",
     "spin_note_vi": "chưa đo được",
     "spins": [0.94, 0.5, 0.001],
     "axis_tilt_deg": 30.0,
     "disc": {"real_rate": 0.2, "real_r_out_M": 1000.0, "cine_r_out_M": 1000.0},
     "view": {"dist_M": 90.0, "incl_deg": 75.0},
     "companions": []},
]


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
