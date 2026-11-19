"""Run with system Python: tests/dso_catalog.json (deep-sky objects: calibrated linear images, magnitudes, sources in
tests/dso_research.md) → Antrosphere/Data/dso.json, what the app's LoadDeepSky reads:
- center / east / north: unit vectors of the image centre and its east and north directions, ecliptic J2000 (as
  Data/stars.bin), so the image lies on the sky as seen from inside: north up, east left;
- tan_half_w / tan_half_h: the gnomonic image's half field;
- lux: illuminance of the light inside the image at the Sun, E = 2.54e-6 · 10^(−0.4 V) · flux_fraction_in_image;
- y_mean: the image's mean luminance (0.2126 R + 0.7152 G + 0.0722 B) in texture units (16-bit → 0…1), from the
  catalogue's y_sum (PIL reads 48-bit PNGs as 8-bit);
- mask: the footprint (ellipse: centre, semi-axes and position angle in degrees) where prep_stars.py fills the Milky Way
  map from the surrounding sky, so the object's light is the measured one, counted once.
Checked by eye on a gentle-stretch sheet before use: objects in REJECT show survey defects that would be drawn on the sky
(blocky Hα mosaics, holes, cut edges, wrong colour, junk) and are left to the Milky Way map, unmasked. REPAIR "chroma"
(→ T_dso_<id>_fix.png): colour noise from misregistered bands smoothed (colour over luminance blurred over ~30 px, each
pixel's luminance kept, so y_mean is unchanged).
An object lying inside another delivered one ("inside": 30 Doradus in the LMC, whose image already holds its H-alpha)
is left out.

`python py/prep_dso.py --test` writes a synthetic object instead (a Gaussian ellipse of V = 5.0 at M31's place),
to check the calibration on a render."""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

UNREAL = Path(__file__).resolve().parent.parent
OBL = math.radians(23.4392911)
LUX_V0 = 2.54e-6


def ecliptic(v):
    x, y, z = v
    return [x, y * math.cos(OBL) + z * math.sin(OBL), -y * math.sin(OBL) + z * math.cos(OBL)]


def frame(ra_deg, dec_deg):
    a, d = math.radians(ra_deg), math.radians(dec_deg)
    n = [math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d)]
    east = [-math.sin(a), math.cos(a), 0.0]
    north = [-math.sin(d) * math.cos(a), -math.sin(d) * math.sin(a), math.cos(d)]
    return [[round(c, 9) for c in ecliptic(v)] for v in (n, east, north)]


def entry(oid, ra, dec, fov, vmag, frac, file, extra, y_mean):
    c, e, n = frame(ra, dec)
    return {"name": extra.get("name", oid), "type": extra.get("type", ""), "file": file, "texture": f"T_dso_{oid}",
            "center": c, "east": e, "north": n,
            "tan_half_w": math.tan(math.radians(fov[0]) / 2), "tan_half_h": math.tan(math.radians(fov[1]) / 2),
            "lux": LUX_V0 * 10 ** (-0.4 * vmag) * frac, "vmag": vmag, "y_mean": y_mean}


def test():
    d = UNREAL / "source/dso_dl/_test"
    d.mkdir(parents=True, exist_ok=True)
    W = H = 512
    y, x = np.mgrid[0:H, 0:W]
    x, y = (x - W / 2) / (W / 2), (y - H / 2) / (H / 2)
    g = np.exp(-0.5 * ((x / 0.5) ** 2 + (y / 0.15) ** 2))
    rgb = np.stack([g * 1.1, g * 0.97, g * 0.85], axis=-1)
    a = (rgb / rgb.max() * 65535).astype(np.uint16)
    # PIL cannot write 48-bit RGB PNGs: a tiny writer
    write_png16(d / "T_dso_test.png", a)
    out = {"_doc": "TEST object only (py/prep_dso.py --test)", "objects": {
        "test": entry("test", 10.6847, 41.2690, [3.0, 3.0], 5.0, 1.0, "source/dso_dl/_test/T_dso_test.png", {"name": "TEST"},
                      float((a / 65535.0 @ np.array([0.2126, 0.7152, 0.0722])).mean()))}}
    (UNREAL / "Antrosphere/Data/dso.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    print(json.dumps(out["objects"]["test"], indent=1))


def write_png16(path, a):
    import struct
    import zlib
    h, w = a.shape[:2]
    raw = b"".join(b"\x00" + a[r].astype(">u2").tobytes() for r in range(h))
    chunk = lambda t, data: struct.pack(">I", len(data)) + t + data + struct.pack(">I", zlib.crc32(t + data) & 0xFFFFFFFF)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 16, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 6)) + chunk(b"IEND", b"")
    Path(path).write_bytes(png)


REJECT = {
    "ngc3372": "saturated SHASSA core with a bright trail; cyan, not Hα red",
    "ngc7000": "holes and a cut corner in the Hα mosaic", "ngc1499": "image cut by a straight edge",
    "ic1396": "flat saturated blob, no structure", "m20": "blocky pixels", "m16": "blocky pixels", "m17": "blocky pixels",
    "m78": "shredded by the masking", "m62": "yellow and blue residuals", "ngc253": "background junk patches",
    "m76": "holes from star removal",
}
REJECT.update({k: "chip gaps and saturation bleed across the core (a local fill made the field worse)" for k in ("47tuc", "omegacen")})
REPAIR = {"m33": "chroma"}


def read_png16(path):
    """16-bit RGB PNG written with filter 0 (as the research scripts write them) → float array, raw units."""
    import struct
    import zlib
    data = Path(path).read_bytes()
    o, idat, ihdr = 8, b"", None
    while o < len(data):
        n = struct.unpack(">I", data[o:o + 4])[0]
        t, d = data[o + 4:o + 8], data[o + 8:o + 8 + n]
        if t == b"IHDR":
            ihdr = struct.unpack(">IIBBBBB", d)
        elif t == b"IDAT":
            idat += d
        o += 12 + n
    w, h, bd, ct = ihdr[:4]
    assert bd == 16 and ct == 2, (path, bd, ct)
    raw = np.frombuffer(zlib.decompress(idat), dtype=np.uint8).reshape(h, 1 + w * 6)
    assert not raw[:, 0].any(), "filtered PNG rows"
    return raw[:, 1:].copy().view(">u2").reshape(h, w, 3).astype(np.float64)


def box_blur(a, r):
    for ax in (0, 1):
        pad = [(0, 0)] * a.ndim
        pad[ax] = (r + 1, r)
        c = np.cumsum(np.pad(a, pad, mode="edge"), axis=ax)
        n = a.shape[ax]
        a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, np.arange(n), axis=ax)) / (2 * r + 1)
    return a


def repair(oid, f, kind):
    a = read_png16(UNREAL / f)
    y = a @ np.array([0.2126, 0.7152, 0.0722])
    if kind == "chroma":
        c = a / np.maximum(y, 1e-9)[..., None]
        wgt = y[..., None]
        sm = np.stack([box_blur(box_blur(c[..., k] * y, 15), 15) for k in range(3)], -1) / np.maximum(box_blur(box_blur(y, 15), 15), 1e-9)[..., None]
        sm /= np.maximum(sm @ np.array([0.2126, 0.7152, 0.0722]), 1e-9)[..., None]
        a = np.where(wgt > 0, sm * y[..., None], 0)
        print(f"  {oid}: colour smoothed")
    out = f.replace(".png", "_fix.png")
    q = np.clip(np.round(a), 0, 65535)
    write_png16(UNREAL / out, q.astype(np.uint16))
    return out, float((q @ np.array([0.2126, 0.7152, 0.0722])).sum())


def main():
    src = json.loads((UNREAL / "tests/dso_catalog.json").read_text(encoding="utf-8"))["objects"]
    out = {"_doc": "Generated by py/prep_dso.py from tests/dso_catalog.json (sources: tests/dso_research.md). Do not edit.", "objects": {}}
    for oid, o in src.items():
        if oid in REJECT:
            print("skip", oid, "(" + REJECT[oid] + ")")
            continue
        if o.get("inside") in src:
            print("skip", oid, "(inside", o["inside"] + ")")
            continue
        f = o.get("image")
        if not f or not (UNREAL / f).exists() or o.get("vmag_total") is None:
            print("skip", oid)
            continue
        w, h = Image.open(UNREAL / f).size          # PIL reads 48-bit PNGs as 8-bit: the catalogue's y_sum is used instead
        ysum = o["y_sum"]
        if oid in REPAIR:
            f, ysum = repair(oid, f, REPAIR[oid])
        out["objects"][oid] = entry(oid, o["image_center_ra_deg"], o["image_center_dec_deg"], o["image_fov_deg"], o["vmag_total"],
                                    o.get("flux_fraction_in_image", 1.0), f, o, ysum / (w * h * 65535.0))
        m = o.get("mask_ellipse")
        if m:
            out["objects"][oid]["mask"] = [{"ra": m["ra_deg"], "dec": m["dec_deg"], "a": m["axes_arcmin"][0] / 120.0,
                                            "b": m["axes_arcmin"][1] / 120.0, "pa": m.get("pa_deg", 0.0)}]
    (UNREAL / "Antrosphere/Data/dso.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(len(out["objects"]), "objects")


if __name__ == "__main__":
    test() if "--test" in sys.argv else main()
