"""Run with system Python (and node): the explorer's spacecraft catalog → Antrosphere/Data/spacecraft.json.
From the web atlas's mission list (src/spacecraft-missions.ts, bundled with rolldown and read with node: names, kinds,
years, agencies, Vietnamese summaries and credits, the GLB each uses) and the researched true sizes and places
(tests/spacecraft_sizes.json). Ground observatories are left out (they need the Earth's surface).
    python py/prep_spacecraft.py      (then ./run_py.sh py/build_spacecraft.py for the meshes)"""
import json
import subprocess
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
# models whose up (on the ground) is not their Z: Huygens is modelled on its side (symmetry axis X)
MODEL_UP = {"huygens": [1, 0, 0]}
FULL_SPAN = {"voyager1", "voyager2"}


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
        planned = lon is None
        return {"mode": "surface", "body": body, "lat": p["lat_deg"], "lon": lon or 0.0,
                "note_vi": (f"khu vực dự kiến (chưa chọn điểm đáp): {bvi}, vĩ độ {p['lat_deg']:.1f}°" if planned else
                            f"nơi đáp thật: {site + ', ' if site else ''}{bvi} ({p['lat_deg']:.2f}°, {lon:.2f}°Đ)").replace(".", ",")}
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
        pl = out[-1]["place"]
        if pl["mode"] == "surface" and c["id"] in MODEL_UP:
            pl["model_up"] = MODEL_UP[c["id"]]
        if pl["mode"] == "surface" and (alb := site_albedo(pl["body"], pl["lat"], pl["lon"])) is not None:
            pl["ground_albedo"] = alb
    (ROOT / "Antrosphere/Data/spacecraft.json").write_text(json.dumps({"crafts": out}, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(f"{len(out)} crafts ({len(sizes)} researched), places {dict(Counter(o['place']['mode'] for o in out))}, missing models {missing}")


if __name__ == "__main__":
    main()
