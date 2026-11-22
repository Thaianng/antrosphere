"""Run with system Python (and node): the explorer's spacecraft catalog → Antrosphere/Data/spacecraft.json.
From the web atlas's mission list (src/spacecraft-missions.ts, bundled with rolldown and read with node: names, kinds,
years, agencies, Vietnamese summaries and credits, the GLB each uses) and the researched true sizes and places
(tests/spacecraft_sizes.json). Ground observatories are left out (they need the Earth's surface).
    python py/prep_spacecraft.py      (then ./run_py.sh py/build_spacecraft.py for the meshes)"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parent
TMP = ROOT / "source" / "spacecraft_catalog.mjs"
VI = {"sun": "Mặt Trời", "mercury": "Sao Thủy", "venus": "Sao Kim", "earth": "Trái Đất", "moon": "Mặt Trăng", "mars": "Sao Hỏa",
      "jupiter": "Sao Mộc", "saturn": "Sao Thổ", "uranus": "Sao Thiên Vương", "neptune": "Sao Hải Vương", "pluto": "Sao Diêm Vương",
      "titan": "Titan", "io": "Io", "europa": "Europa", "ganymede": "Ganymede", "callisto": "Callisto", "enceladus": "Enceladus",
      "triton": "Triton", "ceres": "Ceres", "vesta": "Vesta", "eros": "Eros", "bennu": "Bennu", "67p": "sao chổi 67P",
      "halley": "sao chổi Halley", "phobos": "Phobos", "deimos": "Deimos", "charon": "Charon"}


# wire-dominated spans the models do not draw: the craft's own size (research notes); Voyager's 13 m boom is drawn
BODY_SPAN = {"kaguya": 8.0}
# landing sites in Vietnamese (the research notes them in English)
SITE_VI = {
    "Tranquility Base (Apollo 11)": "Căn cứ Tĩnh Lặng (Apollo 11)",
    "descent from ~111 km on stabiliser chute, 2005-01-14": "đang hạ xuống từ ~111 km bằng dù ổn định, 14/01/2005",
    "planned Shangri-La dunes near Selk crater": "các đụn cát Shangri-La gần hố Selk",
    "Jezero crater, Octavia E. Butler landing": "hố Jezero, điểm đáp Octavia E. Butler",
    "Gale crater, Bradbury Landing": "hố Gale, điểm đáp Bradbury",
    "Meridiani Planum, Eagle crater": "đồng bằng Meridiani, hố Eagle",
    "Gusev crater, Columbia Memorial Station": "hố Gusev, Trạm tưởng niệm Columbia",
    "Jezero crater, Wright Brothers Field": "hố Jezero, bãi bay Anh em nhà Wright",
    "Elysium Planitia": "đồng bằng Elysium", "Chryse Planitia": "đồng bằng Chryse", "Utopia Planitia": "đồng bằng Utopia",
    "Vastitas Borealis": "đồng bằng Vastitas Borealis", "Adiri region landing site": "vùng Adiri",
    "atmospheric entry 1995-12-07 (no solid surface)": "lao vào khí quyển 07/12/1995 (không có mặt đất rắn)",
    "descent to ~22 bar, 1995-12-07": "hạ xuống tới áp suất ~22 bar, 07/12/1995",
    "Abydos (final rest); coordinates approximate": "Abydos (nơi dừng cuối cùng, tọa độ gần đúng)",
    "Oceanus Procellarum": "Đại dương Bão Tố", "Shiv Shakti point": "điểm Shiv Shakti",
    "Von Karman crater, Statio Tianhe": "hố Von Kármán, trạm Thiên Hà", "Von Karman crater": "hố Von Kármán",
    "east of Phoebe Regio": "phía đông vùng Phoebe Regio",
    "Ares Vallis, Carl Sagan Memorial Station": "thung lũng Ares Vallis, Trạm tưởng niệm Carl Sagan",
    "impact near Archimedes, Palus Putredinis (1959-09-14)": "đâm xuống gần hố Archimedes, Palus Putredinis (14/09/1959)",
    "Mare Imbrium": "biển Mưa (Mare Imbrium)", "Mons Rumker, Oceanus Procellarum": "núi Rümker, Đại dương Bão Tố",
    "Apollo basin, South Pole-Aitken": "bồn trũng Apollo, lòng chảo cực Nam–Aitken", "near Shioli crater": "gần hố Shioli",
    "Launch Complex 39A, Kennedy Space Center": "bệ phóng 39A, Trung tâm Vũ trụ Kennedy",
}
# models whose up (on the ground) is not their Z: Huygens is modelled on its side (symmetry axis X)
MODEL_UP = {"huygens": [1, 0, 0]}

def jd(y, m, d):
    from datetime import datetime, timezone
    return datetime(y, m, d, tzinfo=timezone.utc).timestamp() / 86400.0 + 2440587.5

# Later configurations, each from a date (UTC). BepiColombo: public/models/bepicolombo.glb is the cruise stack (ESA SPICE);
# py/split_bepicolombo.py cuts the later ones from it. MTM separation 3 Sep 2026; Mio separates 9-10 Dec 2026 (ESA,
# "Latest updates: BepiColombo's arrival at Mercury").
SITES = [{
    "id": "kandinsky", "name": "Kandinsky", "kind_vi": "Hố va chạm · cực bắc Sao Thủy", "years": "", "agency": "",
    "summary_vi": "Hố rộng 60 km, sâu hơn 2 km, cách cực bắc 90 km. Mặt Trời không bao giờ lên quá vài độ, nên gần nửa "
                  "lòng hố chìm trong bóng tối vĩnh viễn. Radar thấy đáy hố sáng rực: dấu hiệu của băng nước.",
    "credit_vi": "Địa hình thật: MESSENGER MLA, Barker et al. 2021 (NASA GSFC), 250 m/điểm · màu đất ước lượng",
    "details_vi": [], "source": "https://pgda.gsfc.nasa.gov/products/87",
    "place": {"mode": "surface", "body": "mercury", "note_vi": "đáy hố Kandinsky (87,9°B, 79,9°Đ), cực bắc Sao Thủy"},
}, {
    "id": "caloris", "name": "Caloris", "kind_vi": "Bồn địa va chạm · Sao Thủy", "years": "", "agency": "",
    "summary_vi": "Bồn địa va chạm rộng khoảng 1.550 km, gần một phần ba đường kính Sao Thủy. Đáy là đồng bằng dung nham, "
                  "viền quanh bởi những dãy núi cao chừng một dặm.",
    "credit_vi": "Địa hình thật: USGS MESSENGER DEM 665 m (Becker et al. 2016) · ảnh MESSENGER MDIS (NASA/JHUAPL/CIW)", "details_vi": [], "source": "https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m",
    "place": {"mode": "surface", "body": "mercury", "note_vi": "tâm bồn địa Caloris (31,5°B, 162,7°Đ)"},
}, {
    "id": "enterprise", "name": "Enterprise Rupes", "kind_vi": "Vách đứt gãy · Sao Thủy", "years": "", "agency": "",
    "summary_vi": "Vách đứt gãy dài hơn 800 km, cắt ngang hố Rembrandt: một mảng vỏ bị ép trượt chồng lên mảng bên cạnh "
                  "khi cả hành tinh co lại.",
    "credit_vi": "Địa hình thật: USGS MESSENGER DEM 665 m (Becker et al. 2016) · ảnh MESSENGER MDIS (NASA/JHUAPL/CIW)", "details_vi": [], "source": "https://planetarynames.wr.usgs.gov/Feature/15133",
    "place": {"mode": "surface", "body": "mercury", "note_vi": "Enterprise Rupes (36,5°N, 76,5°Đ)"},
}, {
    "id": "warm90", "name": "Xích đạo 90°Đ", "kind_vi": "Điểm ngắm · Sao Thủy", "years": "", "agency": "",
    "summary_vi": "Một điểm trên xích đạo ở kinh tuyến 90°Đ. Mỗi lần Sao Thủy qua cận nhật, Mặt Trời ở đây đang sát chân trời: "
                  "nơi thấy Mặt Trời mọc hoặc lặn hai lượt.",
    "credit_vi": "Địa hình thật: USGS MESSENGER DEM 665 m (Becker et al. 2016) · ảnh MESSENGER MDIS (NASA/JHUAPL/CIW)", "details_vi": [], "source": "",
    "place": {"mode": "surface", "body": "mercury", "note_vi": "xích đạo, 90°Đ"},
}, {
    "id": "warm270", "name": "Xích đạo 90°T", "kind_vi": "Điểm ngắm · Sao Thủy", "years": "", "agency": "",
    "summary_vi": "Một điểm trên xích đạo ở kinh tuyến 90°T, đối diện điểm 90°Đ: ở cận nhật Mặt Trời cũng sát chân trời ở đây.",
    "credit_vi": "Địa hình thật: USGS MESSENGER DEM 665 m (Becker et al. 2016) · ảnh MESSENGER MDIS (NASA/JHUAPL/CIW)", "details_vi": [], "source": "",
    "place": {"mode": "surface", "body": "mercury", "note_vi": "xích đạo, 90°T"},
}]

PHASES = {"bepicolombo": [
    {"from_jd": jd(2026, 9, 3), "model": "bepicolombo-mcs",
     "credit_vi": "ESA SPICE · MPO + Mio trong tấm che MOSIF, sau khi mô-đun đẩy tách ra ngày 3/9/2026",
     "span_m": 8.0, "span_note_vi": "vẽ đúng kích thước thật 8 m (đo trên mô hình, tỉ lệ theo bản hành trình 30 m)"},
    {"from_jd": jd(2026, 12, 10), "model": "bepi-mpo",
     "credit_vi": "ESA SPICE · tàu MPO, sau khi Mio tách ra ngày 9–10/12/2026",
     "span_m": 8.0, "span_note_vi": "vẽ đúng kích thước thật 8 m (đo trên mô hình, tỉ lệ theo bản hành trình 30 m)"},
]}
FULL_SPAN = {"voyager1", "voyager2"}
# sites moved on the drawn ground (lat, lon degrees): Saturn V stood on the Mobile Launcher (gone) over 39A's flame
# trench; on today's pad in Google's 3D tiles the catalog centre falls inside SpaceX's service tower, so it stands
# 22 m north of it, on the hardstand
SITE_NUDGE = {"saturn-v": (0.0002, 0.0)}


def catalog():
    TMP.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(f'"{WEB / "node_modules/.bin/rolldown"}" src/spacecraft-missions.ts --format esm --platform node -o "{TMP}"',
                   cwd=WEB, shell=True, check=True, capture_output=True)
    js = ("import('" + TMP.as_uri() + "').then(m => process.stdout.write(JSON.stringify({kinds: m.MISSION_KINDS, "
          "crafts: m.SPACECRAFT_MISSIONS})))")
    out = subprocess.run(["node", "-e", js], cwd=WEB, check=True, capture_output=True, text=True, encoding="utf-8").stdout
    return json.loads(out)


def fmt_km(x):
    return f"{x:,.0f}".replace(",", ".")


def place_of(c, res, bodies):
    """The research's place → the explorer's (mode, body, numbers) and a Vietnamese note (labelled as representative)."""
    p = (res or {}).get("place") or {}
    mode = (p.get("mode") or "").lower()
    body = (p.get("body") or (c["destinations"][0] if c["destinations"] else "sun")).lower()
    body = {"earth-moon": "moon", "67p/churyumov-gerasimenko": "67p", "small-bodies": "sun", "beyond": "sun",
            "space-observatories": "earth"}.get(body, body)
    bvi = VI.get(body, body.capitalize())
    if mode == "surface" and body in bodies and p.get("lat_deg") is not None:
        site, lon = p.get("site") or "", p.get("lon_deg_east")
        head = ("nơi đáp dự kiến" if site.startswith("planned") else "vị trí thật"
                if any(w in site for w in ("descent", "entry")) else "nơi đáp thật")
        site = SITE_VI.get(site, site)
        planned = lon is None
        dec = lambda x, d: f"{x:.{d}f}".replace(".", ",")
        return {"mode": "surface", "body": body, "lat": p["lat_deg"], "lon": lon or 0.0,
                "note_vi": (f"khu vực dự kiến (chưa chọn điểm đáp): {bvi}, vĩ độ {dec(p['lat_deg'], 1)}°" if planned else
                            f"{head}: {site + ', ' if site else ''}{bvi} ({dec(p['lat_deg'], 2)}°, {dec(lon, 2)}°Đ)")}
    if mode in ("heliocentric", "helio") and p.get("perihelion_au") and not p.get("ra_deg"):
        au = p["perihelion_au"]
        return {"mode": "orbit", "body": "sun", "alt_km": au * 149597870.7 - 695700,
                "note_vi": f"quỹ đạo quanh Mặt Trời, tại điểm cận nhật {au:g} AU (vị trí minh họa)".replace(".", ",")}
    if mode in ("l1", "l2"):
        return {"mode": mode.upper(), "body": "earth", "note_vi": f"quanh điểm Lagrange {mode.upper()} Mặt Trời–Trái Đất, cách Trái Đất 1,5 triệu km (vị trí minh họa)"}
    if mode in ("earth_trailing", "trailing"):
        return {"mode": "trailing", "body": "sun", "note_vi": "quỹ đạo quanh Mặt Trời, bám sau Trái Đất (vị trí minh họa)"}
    if mode in ("heliocentric", "helio") and p.get("dist_au_2026_11") and p.get("ra_deg") is not None:
        return {"mode": "helio", "body": "sun", "dist_au": p["dist_au_2026_11"], "ra": p["ra_deg"], "dec": p.get("dec_deg", 0),
                "note_vi": f"vị trí gần đúng tháng 11/2026: cách Mặt Trời {p['dist_au_2026_11']:.0f} AU"}
    alt = None
    if mode == "leo":
        alt, what = p.get("alt_km") or p.get("perigee_alt_km") or 500, "quỹ đạo thấp"
    elif mode == "geo":
        alt, what = 35786, "quỹ đạo địa tĩnh"
    elif mode == "heo":
        alt, what = p.get("perigee_alt_km") or p.get("alt_km") or 10000, "quỹ đạo elip cao, điểm cận địa"
    elif mode == "flyby":
        alt, what = p.get("closest_alt_km"), f"lần bay ngang {p.get('date', '')}".strip()
    elif mode == "orbit":
        alt, what = p.get("periapsis_alt_km") or p.get("alt_km"), "quỹ đạo, điểm cận"
    if mode in ("leo", "geo", "heo"):   # Earth orbit, whatever it watches (SDO, Hinode, IRIS look at the Sun)
        body, bvi = "earth", VI["earth"]
    if body not in bodies:
        return {"mode": "trailing", "body": "sun", "note_vi": f"đang trong không gian liên hành tinh (vị trí minh họa{', mục tiêu ' + bvi if body != 'sun' else ''})"}
    if alt is None and body == "sun":
        return {"mode": "trailing", "body": "sun", "note_vi": "quỹ đạo quanh Mặt Trời gần quỹ đạo Trái Đất (vị trí minh họa)"}
    if alt is None:
        alt, what = 300, "độ cao minh họa"
    return {"mode": "orbit", "body": body, "alt_km": alt, "note_vi": f"{what}: cao {fmt_km(alt)} km trên {bvi} (vị trí minh họa)"}


def site_albedo(body, lat, lon, cache={}):
    """The ground's albedo at a landing site, as the globe is drawn there: the body's calibrated albedo (geometric p for
    regolith, 1.5 p for Lambert surfaces, as build_universe_assets.py scales the map) × the map's linear luminance
    around the site (~5 km) over its mean. For the explorer's meter on the close-up ground."""
    png = ROOT / "source" / "universe" / f"T_{body}.png"
    if body not in ("moon", "mars") or not png.exists():
        return None
    if body not in cache:
        import numpy as np
        from PIL import Image
        Image.MAX_IMAGE_PIXELS = None
        a = np.asarray(Image.open(png).convert("RGB"), dtype=np.float32) / 255
        lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
        mean = json.loads((ROOT / "source" / "universe" / "photometry.json").read_text())["mean"][body]
        ph = json.loads((ROOT / "Antrosphere/Data/photometry.json").read_text(encoding="utf-8"))["bodies"][body]
        target = ph["p"] if ph["model"] == "ls" else min(1.0, 1.5 * ph["p"])
        cache[body] = (lin @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32), target / mean)
    y, k = cache[body]
    h, w = y.shape
    u, v = int((lon + 180) % 360 / 360 * w), int(min(max((90 - lat) / 180 * h, 0), h - 1))
    r = 3
    # floored at the darkest measured grounds (lunar mare ~0.05; Mars's darkest regions ~0.09, TES bolometric): the maps'
    # darkest patches are darker than any real ground
    floor = {"moon": 0.05, "mars": 0.09}[body]
    return round(max(float(y[max(v - r, 0):v + r + 1, max(u - r, 0):u + r + 1].mean() * k), floor), 4)


def shape_surface(body, lat, lon, cache={}):
    """On a body drawn with its real shape (Data/shapes.json; km, body-fixed, the frame its rotation model turns): where
    the ray from the centre towards (lat, lon) leaves the surface (the outermost crossing: 67P's neck folds back) and
    the facet's outward normal there, so a lander stands on the true ground, upright on its slope."""
    import numpy as np
    shapes = json.loads((ROOT / "Antrosphere/Data/shapes.json").read_text(encoding="utf-8"))["bodies"]
    rec = shapes.get(body)
    if not rec or not (ROOT / rec["obj"]).exists():
        return None
    if body not in cache:
        sys.path.insert(0, str(ROOT / "py"))
        from prep_shapes import load_obj
        v, f = load_obj(ROOT / rec["obj"])
        cache[body] = (v[f[:, 0]], v[f[:, 1]], v[f[:, 2]])
    a, b, c = cache[body]
    la, lo = np.radians(lat), np.radians(lon)
    d = np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)])
    # Möller–Trumbore from the origin, all facets at once
    e1, e2 = b - a, c - a
    h = np.cross(d, e2)
    det = (e1 * h).sum(1)
    ok = np.abs(det) > 1e-15
    inv = np.where(ok, 1 / np.where(ok, det, 1), 0)
    s0 = -a
    u = (s0 * h).sum(1) * inv
    q = np.cross(s0, e1)
    w = (q @ d) * inv
    t = (e2 * q).sum(1) * inv
    hit = ok & (u >= 0) & (w >= 0) & (u + w <= 1) & (t > 0)
    if not hit.any():
        return None
    k = np.flatnonzero(hit)[np.argmax(t[hit])]
    n = np.cross(e1[k], e2[k])
    n = n / np.linalg.norm(n)
    if n @ d < 0:
        n = -n
    return round(float(t[k]), 5), [round(float(x), 5) for x in n]


def main():
    cat = catalog()
    kinds = {k["id"]: k["name"][1] for k in cat["kinds"]}
    bodies = {b["id"]: b for b in json.loads((ROOT / "Antrosphere/Data/bodies.json").read_text(encoding="utf-8"))["bodies"]}
    sizes_path = ROOT / "tests" / "spacecraft_sizes.json"
    sizes = json.loads(sizes_path.read_text(encoding="utf-8")).get("crafts", {}) if sizes_path.exists() else {}
    out, missing = [], []
    for c in cat["crafts"]:
        if c.get("setting") == "ground" or not c.get("model", "").endswith(".glb"):
            continue
        stem = Path(c["model"]).stem
        if not (WEB / "public" / "models" / f"{stem}.glb").exists():
            missing.append(c["id"])
            continue
        res = sizes.get(c["id"])
        span = (res or {}).get("span_m") or (res or {}).get("estimate_m")
        body_span = (res or {}).get("body_span_m")
        # wire antennas tens of metres long (Wind, Ulysses, MARSIS, Kaguya's LRS) are not drawn at full length by the
        # models: scale by the craft itself when wires dominate the span (Voyager's 13 m boom is drawn: kept)
        if c["id"] in BODY_SPAN:
            span = BODY_SPAN[c["id"]]
        elif span and body_span and span / body_span > 2.5 and c["id"] not in FULL_SPAN:
            span = body_span
        web_size = (bodies.get(c["id"], {}).get("model") or {}).get("size")
        span_note = "kích thước thật"
        if not span:
            span, span_note = web_size or 5.0, "kích thước ước lượng"
        out.append({
            "id": c["id"], "name": c["name"], "model": stem, "kind": c["kind"], "kind_vi": kinds.get(c["kind"], c["kind"]),
            "years": c["years"], "agency": c["agency"], "summary_vi": c["summary"][1], "credit_vi": c["credit"][1],
            "details_vi": [d[1] for d in c.get("details", [])], "source": c.get("source", ""),
            "span_m": span, "span_note_vi": f"vẽ đúng {span_note} {span:g} m".replace(".", ","),
            "size_source": (res or {}).get("source", ""), "place": place_of(c, res, bodies),
        })
        if c["id"] in PHASES:
            out[-1]["phases"] = PHASES[c["id"]]
        pl = out[-1]["place"]
        if pl["mode"] == "surface" and c["id"] in SITE_NUDGE:
            pl["lat"] += SITE_NUDGE[c["id"]][0]
            pl["lon"] += SITE_NUDGE[c["id"]][1]
        if pl["mode"] == "surface" and c["id"] in MODEL_UP:
            pl["model_up"] = MODEL_UP[c["id"]]
        if pl["mode"] == "surface" and (alb := site_albedo(pl["body"], pl["lat"], pl["lon"])) is not None:
            pl["ground_albedo"] = alb
        if pl["mode"] == "surface" and (sh := shape_surface(pl["body"], pl["lat"], pl["lon"])) is not None:
            pl["radius_km"], pl["normal"] = sh
            print(f"  {c['id']}: on the real shape of {pl['body']}, {sh[0]} km from the centre, normal {sh[1]}")
    # Places without a craft, filmed like a lander's site: the camera orbits the point, the real terrain around it
    # (Data/terrain/<id>.bin from py/prep_terrain.py) stands in for the ground disc, and the globe is hidden near it.
    for s in SITES:
        meta = json.loads((ROOT / f"Antrosphere/Data/terrain/{s['id']}.json").read_text(encoding="utf-8"))
        out.append({**{k: v for k, v in s.items() if k != "place"}, "model": "", "kind": "site", "span_m": 10.0, "span_note_vi": "",
                    "place": {**s["place"], "lat": meta["lat"], "lon": meta["lon"], "terrain": s["id"],
                              "radius_km": round((meta["datum_m"] + meta["floor_centre_m"]) / 1000, 4)}})
    (ROOT / "Antrosphere/Data/spacecraft.json").write_text(json.dumps({"crafts": out}, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(f"{len(out)} crafts ({len(sizes)} researched), places {dict(Counter(o['place']['mode'] for o in out))}, missing models {missing}")


if __name__ == "__main__":
    main()
