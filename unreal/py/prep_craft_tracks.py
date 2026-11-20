"""Run with system Python (numpy, sgp4; node for the web catalog): the spacecraft's real positions over time →
Antrosphere/Data/craft_tracks.bin (gitignored, rebuilt from the web's data). Three sources, as the web atlas uses them:
  - deep-space probes (public/data/probes/*.bin, JPL Horizons via scripts/probes_data.py): segments of [x, y, z, vx, vy,
    vz] rows (J2000 ecliptic km, km/s) around the Sun, or around a planet near a flyby / in orbit. Read between rows
    like the web's tableAt: two-body orbits forward from the row before and back from the row after, blended.
  - telescopes at Sun–Earth L2 (public/data/l2.bin, Horizons, daily): Earth-centred J2000 ecliptic km, linear.
  - Earth satellites (NORAD TLE): fresh elements from CelesTrak (falls back to the web's bundled snapshot), propagated
    with SGP4 every 10 min (1 h above 225-min periods) from 30 days before the element epoch to 90 days after, TEME →
    J2000 (IAU 1976 precession; nutation, < 10", ignored) → ecliptic. Read like the probe tables.
Matched to Data/spacecraft.json by id. Each track also carries the web's attitude rule (below) and model turn.
    python py/prep_craft_tracks.py [--offline]"""
import gzip
import json
import math
import struct
import subprocess
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parent
OUT = ROOT / "Antrosphere/Data/craft_tracks.bin"
OBL = math.radians(23.4392911)
MS_DAY = 86400000.0
# The web's attitudes (src/main.ts): Earth satellites fly LVLH (1: model +Y along the velocity, +Z to nadir); telescopes
# at L2 and the Sun-watchers face the Sun with +Z (2: JWST's sunshield always does); other probes point +Z, their dish, at
# Earth (3). The model's +Y stays toward ecliptic north (three.js lookAt).
SUNWARD = {"parker", "solarorbiter"}
# Models whose sunward side is not the web's +Z, measured from the imported meshes (the largest flat area is the shield;
# the craft's body sits on its cold side): JWST's sunshield faces glTF −Y (the mirror's boresight, +Z, then lies 90°
# from the Sun, inside its 85–135° field of regard); Euclid's sunshield −Z; Gaia's shield disc −Y, its spin axis held
# 45° from the Sun as it scanned. Three.js XYZ Euler, radians, bringing that side onto +Z. (Solar Orbiter's +Z is right:
# its heat shield is SolarBlack, dark seen from the Sun.)
MODEL_ROT = {"jwst": [-math.pi / 2, 0, 0], "euclid": [0, math.pi, 0], "gaia": [-math.pi / 4, 0, 0]}


def unpack(path):
    """The web's packed data (src/pack.ts): gzip of a uint32 header length, a JSON header with {$: col} slots, the blob."""
    b = gzip.decompress(path.read_bytes())
    n = struct.unpack("<I", b[:4])[0]
    head, blob = b[4:4 + n].decode(), b[4 + n:]

    def col(c):
        off, cnt, kind, d, delta = c
        if kind == "f":
            return np.frombuffer(blob, "<f8", cnt, off).astype(float)
        v = np.frombuffer(blob, "<i4", cnt, off).astype(np.int64)
        if delta:
            v = np.cumsum(v)
        return v / 10 ** d if d else v.astype(float)

    def hook(o):
        if len(o) == 1 and "$" in o:
            s = o["$"]
            if isinstance(s[0], (int, float)) and isinstance(s[1], (int, float)):
                return col(s).tolist()
            rows, *cols = s
            return np.stack([col(c) for c in cols], axis=1).tolist() if rows else []
        return o

    return json.loads(head, object_hook=hook)


def web_sources():
    """id → ('probe', file) / ('eph', key) / ('tle', norad), and the model's turn (the web's PROBE_ROT: three.js XYZ Euler,
    radians, that brings the dish or heat shield onto the model's +Z), from the web's BODIES (src/bodies.ts, rolldown)."""
    mjs = ROOT / "source" / "bodies_catalog.mjs"
    subprocess.run(f'"{WEB / "node_modules/.bin/rolldown"}" src/bodies.ts --format esm --platform node -o "{mjs}"',
                   cwd=WEB, shell=True, check=True, capture_output=True)
    js = ("import('" + mjs.as_uri() + "').then(m => process.stdout.write(JSON.stringify(m.BODIES.filter(b => b.probe || b.eph"
          " || b.norad).map(b => [b.id, b.probe ? 'probe' : b.eph ? 'eph' : 'tle', b.probe || b.eph || b.norad,"
          " (b.model && b.model.rot) || [0, 0, 0]]))))")
    out = subprocess.run(["node", "-e", js], cwd=WEB, check=True, capture_output=True, text=True).stdout
    return {i: (k, v, r) for i, k, v, r in json.loads(out)}


def tle_lines(norad, offline):
    if not offline:
        try:
            req = urllib.request.Request(f"https://celestrak.org/NORAD/elements/gp.php?CATNR={norad}&FORMAT=tle",
                                         headers={"User-Agent": "antrosphere-prep"})
            t = urllib.request.urlopen(req, timeout=20).read().decode().splitlines()
            l1 = [x for x in t if x.startswith("1 ")]
            l2 = [x for x in t if x.startswith("2 ")]
            if l1 and l2:
                return l1[0].strip(), l2[0].strip(), "CelesTrak"
        except Exception as e:  # noqa: BLE001
            print(f"  CelesTrak {norad}: {e}; using the bundled snapshot")
    for f in sorted((WEB / "public/data/tle").glob("*.txt")):
        t = f.read_text().splitlines()
        for i, x in enumerate(t):
            if x.startswith(f"1 {norad:05d}") or x.startswith(f"1 {norad}U"):
                return x.strip(), t[i + 1].strip(), f"snapshot {f.name}"
    return None


def precess_to_j2000(jd):
    """IAU 1976 precession: mean equator/equinox of date → J2000 (the transpose of J2000 → date)."""
    t = (jd - 2451545.0) / 36525.0
    a = math.radians(1 / 3600)
    zeta = (2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3) * a
    z = (2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3) * a
    th = (2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3) * a
    cz, sz, cZ, sZ, ct, st = math.cos(zeta), math.sin(zeta), math.cos(z), math.sin(z), math.cos(th), math.sin(th)
    p = np.array([[cZ * ct * cz - sZ * sz, -cZ * ct * sz - sZ * cz, -cZ * st],
                  [sZ * ct * cz + cZ * sz, -sZ * ct * sz + cZ * cz, -sZ * st],
                  [st * cz, -st * sz, ct]])
    return p.T


def eq_to_ecl(v):
    x, y, z = v
    return np.array([x, y * math.cos(OBL) + z * math.sin(OBL), -y * math.sin(OBL) + z * math.cos(OBL)])


def tle_track(l1, l2):
    from sgp4.api import Satrec, jday
    sat = Satrec.twoline2rv(l1, l2)
    epoch = datetime(2000 + int(l1[18:20]), 1, 1, tzinfo=timezone.utc) + timedelta(days=float(l1[20:32]) - 1)
    period_min = 2 * math.pi / sat.no_kozai
    step = 600.0 if period_min < 225 else 3600.0
    t0 = epoch - timedelta(days=30)
    n = int((120 * 86400) / step) + 1
    rows = []
    p = precess_to_j2000(2451545.0 + (epoch - datetime(2000, 1, 1, 12, tzinfo=timezone.utc)).total_seconds() / 86400)
    for k in range(n):
        t = t0 + timedelta(seconds=k * step)
        jd, fr = jday(t.year, t.month, t.day, t.hour, t.minute, t.second + t.microsecond * 1e-6)
        e, r, v = sat.sgp4(jd, fr)
        if e:
            break
        rows.append(np.concatenate([eq_to_ecl(p @ np.array(r)), eq_to_ecl(p @ np.array(v))]))
    return t0.timestamp() * 1000, step * 1000, rows, epoch.timestamp() * 1000


def main():
    offline = "--offline" in sys.argv
    crafts = {c["id"] for c in json.loads((ROOT / "Antrosphere/Data/spacecraft.json").read_text(encoding="utf-8"))["crafts"]}
    src = web_sources()
    l2 = unpack(WEB / "public/data/l2.bin")
    tracks = []
    for cid in sorted(crafts & set(src)):
        kind, key, rot = src[cid]
        rot = MODEL_ROT.get(cid, rot)
        if kind == "probe":
            segs = [(s["c"], float(s["t0"]), float(s["step"]), float(s.get("last") or 0), np.array(s["rows"], float))
                    for s in unpack(WEB / f"public/data/probes/{key}.bin")]
            tracks.append((cid, 0, 0.0, segs, 2 if cid in SUNWARD else 3, rot))
        elif kind == "eph":
            e = l2[key]
            tracks.append((cid, 1, 0.0, [("earth", float(e["t0"]), float(e["step"]), 0.0, np.array(e["rows"], float))], 2, rot))
        else:
            tl = tle_lines(int(key), offline)
            if not tl:
                print(f"  {cid}: no TLE")
                continue
            t0, step, rows, epoch = tle_track(tl[0], tl[1])
            print(f"  {cid}: TLE {tl[2]}, epoch {datetime.fromtimestamp(epoch / 1000, timezone.utc):%Y-%m-%d}, {len(rows)} rows")
            tracks.append((cid, 2, epoch, [("earth", t0, step, 0.0, np.array(rows, float))], 1, rot))
    b = bytearray(b"CTR2" + struct.pack("<I", len(tracks)))
    for cid, kind, epoch, segs, att, rot in tracks:
        idb = cid.encode()
        b += struct.pack("<B", len(idb)) + idb + struct.pack("<BdB3dI", kind, epoch, att, *rot, len(segs))
        for c, t0, step, last, rows in segs:
            cb = c.encode()
            b += struct.pack("<B", len(cb)) + cb + struct.pack("<dddIB", t0, step, last, len(rows), rows.shape[1])
            b += rows.astype("<f8").tobytes()
    OUT.write_bytes(bytes(b))
    print(f"{len(tracks)} tracks ({sum(1 for t in tracks if t[1] == 0)} probes, {sum(1 for t in tracks if t[1] == 1)} L2,"
          f" {sum(1 for t in tracks if t[1] == 2)} TLE) → {OUT.name}, {len(b) / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
