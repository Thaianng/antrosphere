"""Run with system Python: the catalog's stars as an HDR sky map for the black-hole lens → source/T_LensStars.exr.

Near a stellar-mass hole a few hundred to a few thousand parsecs from the Sun (Cygnus X-1, the Gaia holes, the lone
OGLE-2011-BLG-0462) M_Galaxy bends the sky seen from the Sun, the best measured sky there is: the star-free Milky Way
(T_Sky_Diffuse, its own build-time scale) plus this map. Within a few kpc the Milky Way's band looks much the same; the
nearest stars would not (the HUD says the sky is Earth's).

Each HYG star (Antrosphere/Data/stars.bin, prep_stars.py) is splatted bilinearly into an equirectangular galactic map
(8192 × 4096, the sky material's layout: u = 0.5 − l/2π, v = 0.5 + b/π) as luminance = E / Ω_pixel, cd/m², linear sRGB:
its light is conserved, and the lens's magnification is surface-brightness conserving. Written as an uncompressed
half-float OpenEXR (B, G, R), which Unreal imports as an HDR Texture2D.
    python py/prep_lens_sky.py
"""
import math
import struct
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
W, H = 8192, 4096
OBL = math.radians(23.4392911)
LUX_V0 = 2.54e-6
# ICRS → galactic (Hipparcos 1997, as M_SkyGalactic)
EQ2GAL = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                   [0.4941094279, -0.44482963, 0.7469822445],
                   [-0.867666149, -0.1980763734, 0.4559837762]])


def write_exr_half(path, rgb):
    """Uncompressed scanline OpenEXR, channels B, G, R as half floats."""
    h, w, _ = rgb.shape

    def attr(name, typ, data):
        return name.encode() + b"\0" + typ.encode() + b"\0" + struct.pack("<i", len(data)) + data

    ch = b"".join(c.encode() + b"\0" + struct.pack("<iB3xii", 1, 0, 1, 1) for c in "BGR") + b"\0"
    box = struct.pack("<iiii", 0, 0, w - 1, h - 1)
    header = (b"\x76\x2f\x31\x01" + struct.pack("<i", 2)
              + attr("channels", "chlist", ch) + attr("compression", "compression", b"\0")
              + attr("dataWindow", "box2i", box) + attr("displayWindow", "box2i", box)
              + attr("lineOrder", "lineOrder", b"\0") + attr("pixelAspectRatio", "float", struct.pack("<f", 1.0))
              + attr("screenWindowCenter", "v2f", struct.pack("<ff", 0, 0)) + attr("screenWindowWidth", "float", struct.pack("<f", 1.0))
              + b"\0")
    line = 8 + w * 2 * 3
    start = len(header) + 8 * h
    offsets = struct.pack(f"<{h}Q", *[start + y * line for y in range(h)])
    half = rgb.astype("<f2")
    with open(path, "wb") as f:
        f.write(header + offsets)
        for y in range(h):
            f.write(struct.pack("<ii", y, w * 2 * 3))
            f.write(half[y, :, 2].tobytes() + half[y, :, 1].tobytes() + half[y, :, 0].tobytes())


def main():
    blob = (ROOT / "Antrosphere/Data/stars.bin").read_bytes()
    assert blob[:4] == b"STAR"
    cnt = struct.unpack("<I", blob[4:8])[0]
    st = np.frombuffer(blob, dtype="<f4", offset=8, count=cnt * 8).reshape(-1, 8)
    x, y, z, V, r, g, b = (st[:, i].astype(float) for i in range(7))
    n = np.sqrt(x * x + y * y + z * z)
    ok = n > 0
    e = np.stack([x[ok], y[ok], z[ok]], 1) / n[ok, None]
    # ecliptic J2000 → equatorial → galactic
    eq = np.stack([e[:, 0], e[:, 1] * math.cos(OBL) - e[:, 2] * math.sin(OBL), e[:, 1] * math.sin(OBL) + e[:, 2] * math.cos(OBL)], 1)
    gl = eq @ EQ2GAL.T
    l = np.arctan2(gl[:, 1], gl[:, 0])
    bb = np.arcsin(np.clip(gl[:, 2], -1, 1))
    lux = LUX_V0 * 10 ** (-0.4 * V[ok])
    rgb = np.stack([r[ok], g[ok], b[ok]], 1)
    # pixel centres at (i + 0.5)/W: splat at the fractional pixel position
    u = (0.5 - l / (2 * math.pi)) % 1.0 * W - 0.5
    v = (0.5 + bb / math.pi) * H - 0.5
    i0, j0 = np.floor(u).astype(int), np.floor(v).astype(int)
    fu, fv = u - i0, v - j0
    out = np.zeros((H, W, 3))
    dl, db = 2 * math.pi / W, math.pi / H
    for di, dj, wt in ((0, 0, (1 - fu) * (1 - fv)), (1, 0, fu * (1 - fv)), (0, 1, (1 - fu) * fv), (1, 1, fu * fv)):
        ii, jj = (i0 + di) % W, np.clip(j0 + dj, 0, H - 1)
        bc = (jj + 0.5) / H * math.pi - math.pi / 2
        omega = dl * db * np.maximum(np.cos(bc), 1e-4)
        np.add.at(out, (jj, ii), (lux * wt / omega)[:, None] * rgb)
    print(f"{ok.sum()} stars, total {lux.sum():.3g} lux (catalog), map integral "
          f"{(out[..., 1] * dl * db * np.maximum(np.cos((np.arange(H)[:, None] + 0.5) / H * math.pi - math.pi / 2), 1e-4)).sum():.3g} lux (G), "
          f"peak {out.max():.3g} cd/m²")
    write_exr_half(ROOT / "source/T_LensStars.exr", np.minimum(out, 60000.0))
    print("wrote source/T_LensStars.exr")


if __name__ == "__main__":
    main()
