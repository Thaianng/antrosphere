"""Run with system Python: the Milky Way as a volume for the galactic view → source/T_MilkyWay.png (a 16-bit RGBA atlas of
z-slices, gitignored) and Antrosphere/Data/milkyway.json (grid, encoding, frame), read by AUniverse and M_Galaxy.

The model is py/milkyway/mwmodel.py with the parameters, colours and checks of tests/milkyway_model.json (sources and
reasoning in tests/milkyway_research.md; py/milkyway/build_model.py made that file): thin and thick exponential discs
(BHG16, Flynn 2006 light), Reid 2019 spiral arms (old light ×(1 + 0.25 S), young light and HII on the arms), the
Sormani 2022 bar/bulge and long bar, the nuclear stellar disc, the Chen 2019 warp, Drimmel & Spergel 2001 dust.

Per voxel:
- RGB: light emitted per unit path, cd/m² per kpc. A luminosity density ρ (L☉,V/pc³) seen through a path s gives
  Σ = ρ s (L☉/pc²), i.e. μ_V = M☉ + 21.572 − 2.5 log Σ, and L = 1.081e5 · 10^(−0.4 μ) cd/m² (V = 0 → 2.54 µlux over
  1 arcsec²): 2.98e-6 cd/m² per L☉/pc², 2.98e-3 per L☉/pc³ · kpc. Each component carries its colour (linear sRGB,
  luminance 1); HII line light rides on the young light (Hα from the star-formation rate, 12 % of the young light).
- A: dust optical depth per kpc in V. The material scales it per channel by CCM89 (A_ch/A_V = 0.848, 1.014, 1.324).
Values are stored as log10, 16 bits over a fixed range (RGB 14 dex, A 12 dex); 0 means none.
Grid: x, y ∈ ±20 kpc in 512 texels (78 pc); 64 slices at z = Z0 sinh(t asinh(Zm/Z0)), Z0 = 0.1, Zm = 6 kpc (13 pc
spacing in the midplane, ~0.6 kpc at |z| = 5). Voxels within 1.2 kpc of the centre are averaged over 4 × 4 in-plane
samples (the nuclear disc's 75 pc scale is under a texel). Frame: galactocentric as astropy (Sun at x = −R0, z = +z☉,
+y towards l = 90°), from the ecliptic J2000 the app uses."""
import json
import math
import sys
import time
import zlib
import struct
from pathlib import Path

import numpy as np

UNREAL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(UNREAL / "py" / "milkyway"))
import mwmodel as mw  # noqa: E402

N, NZ, B, Z0, ZM = 512, 64, 20.0, 0.1, 6.0
TILES = 8                                    # 8 × 8 slices of 512² → 4096²
RGB_HI, RGB_RANGE = 0.5, 14.0                # log10 of cd/m² per kpc
DUST_HI, DUST_RANGE = 1.5, 12.0              # log10 of τ_V per kpc
OBL = math.radians(23.4392911)
KM_PER_KPC = 3.0856775814913673e16
M_SUN_V = 4.81


def z_of_slice(k):
    t = -1.0 + (k + 0.5) * 2.0 / NZ
    return Z0 * math.sinh(t * math.asinh(ZM / Z0))


def frame():
    """L: ecliptic J2000 direction → galactocentric; the Sun's galactocentric position (kpc)."""
    R0, zs = mw.P["R0"], mw.P["z_sun"]
    ecl_to_eq = np.array([[1, 0, 0], [0, math.cos(OBL), -math.sin(OBL)], [0, math.sin(OBL), math.cos(OBL)]])
    A = mw.icrs_to_galactic_matrix()
    lgc, bgc = math.radians(359.94422), math.radians(-0.04617)
    Rz = np.array([[math.cos(lgc), math.sin(lgc), 0], [-math.sin(lgc), math.cos(lgc), 0], [0, 0, 1]])
    Ry = np.array([[math.cos(bgc), 0, math.sin(bgc)], [0, 1, 0], [-math.sin(bgc), 0, math.cos(bgc)]])
    th = math.asin(zs / R0)
    H = np.array([[math.cos(th), 0, math.sin(th)], [0, 1, 0], [-math.sin(th), 0, math.cos(th)]])
    L = H @ Ry @ Rz @ A @ ecl_to_eq
    sun = H @ np.array([-R0, 0.0, 0.0])
    # check against the agent's helper: Deneb (l 84.28, b 1.99) at 0.8 kpc
    v = mw.helio_gal_to_galcen(84.28, 1.99, 0.8)
    g = mw.lb_to_vec(84.28, 1.99)
    w = sun + 0.8 * (H @ Ry @ Rz @ g)
    assert np.allclose(v, w, atol=1e-9), (v, w)
    return L, sun


def colours(model_json):
    cc = model_json["luminosity_colour"]["component_colours"]["value"]
    cmap = model_json["luminosity_colour"]["component_to_colour_map"]["value"]
    rgb = {c: np.array(cc[name]["rgb_linear_Y1"]) for c, name in cmap.items()}
    hii = np.array(model_json["hii_and_young"]["hii_line_colour"]["value"])
    l_young = model_json["luminosity_colour"]["model_component_L_V"]["value"]["young"]
    hii_frac = model_json["hii_and_young"]["hii_emission_luminance"]["value"] / l_young
    k_rgb = model_json["dust"]["extinction_law"]["value"]["A_channel/A_V_linear_sRGB"]
    return rgb, hii, hii_frac, k_rgb


def write_png16_rgba(path, a):
    h, w, _ = a.shape
    raw = np.zeros((h, 1 + w * 8), dtype=np.uint8)
    raw[:, 1:] = a.astype(">u2").reshape(h, w * 4).view(np.uint8)
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    Path(path).write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 16, 6, 0, 0, 0))
                           + chunk(b"IDAT", zlib.compress(raw.tobytes(), 6)) + chunk(b"IEND", b""))


def encode(v, hi, rng):
    u = (np.log10(np.maximum(v, 1e-300)) - (hi - rng)) / rng
    return np.where(v > 10 ** (hi - rng), np.clip(np.round(u * 65534) + 1, 1, 65535), 0).astype(np.uint16)


def sky_mean_table(model, K):
    """Mean sky luminance (cd/m², V, through the model's dust) seen from points in the Galaxy, for the exposure meter:
    192 directions × 3 azimuths, log-spaced steps from 0.3 pc to 60 kpc."""
    Rs = np.array([0, 0.05, 0.15, 0.4, 1, 2, 3, 4, 5, 6, 7, 8.275, 9, 10, 12, 14, 17, 20, 25])
    zs = np.array([0, 0.05, 0.15, 0.4, 1, 2, 3, 5, 8])
    k = np.arange(192) + 0.5
    th, ph = np.arccos(1 - 2 * k / 192), np.pi * (1 + 5 ** 0.5) * k
    d = np.stack([np.sin(th) * np.cos(ph), np.sin(th) * np.sin(ph), np.cos(th)], -1)
    s = np.geomspace(3e-4, 60.0, 320)
    ds = np.diff(np.concatenate([[0], s]))
    out = np.zeros((len(Rs), len(zs)))
    for i, R in enumerate(Rs):
        for j, z in enumerate(zs):
            acc = 0.0
            for az in (0.0, 2.1, 4.2):
                o = np.array([R * math.cos(az + math.pi), R * math.sin(az + math.pi), z])
                p = o[None, None] + d[:, None] * s[None, :, None]
                inside = (np.abs(p[..., 0]) < 25) & (np.abs(p[..., 1]) < 25)
                rho = sum(model.components(p[..., 0], p[..., 1], p[..., 2]).values()) * inside
                tau = np.cumsum(model.dust(p[..., 0], p[..., 1], p[..., 2]) * inside * ds, axis=1)
                acc += (rho * np.exp(-tau) * ds).sum(1).mean() * K
            out[i, j] = acc / 3
    return Rs, zs, out


def main():
    t0 = time.time()
    mj = json.loads((UNREAL / "tests/milkyway_model.json").read_text(encoding="utf-8"))
    rgb, hii, hii_frac, k_rgb = colours(mj)
    L, sun = frame()
    g = -B + (np.arange(N) + 0.5) * (2 * B / N)
    model = mw.Model(g, g)
    X, Y = np.meshgrid(g, g, indexing="ij")
    R = np.hypot(X, Y)
    inner = R < 1.2
    sub = (np.arange(4) + 0.5) / 4 - 0.5          # 4 × 4 sub-samples inside a texel
    dx = 2 * B / N
    K = 1.081e5 * 10 ** (-0.4 * (M_SUN_V + 21.572)) * 1000.0      # cd/m² per (L☉/pc³ · kpc)
    atlas = np.zeros((TILES * N, TILES * N, 4), dtype=np.uint16)
    total_lv, total_rgb = 0.0, np.zeros(3)
    zs = np.array([z_of_slice(k) for k in range(NZ)])
    edges = np.concatenate([[-ZM], 0.5 * (zs[1:] + zs[:-1]), [ZM]])
    for k in range(NZ):
        z = zs[k]
        comp = model.components(X, Y, np.full_like(X, z))
        if inner.any():
            xi, yi = X[inner], Y[inner]
            acc = None
            for a in sub:
                for b in sub:
                    c = model.components(xi + a * dx, yi + b * dx, np.full_like(xi, z))
                    acc = c if acc is None else {n: acc[n] + c[n] for n in acc}
            for n in comp:
                comp[n][inner] = acc[n] / 16.0
        e = np.zeros(X.shape + (3,))
        lv = 0.0
        for n, rho in comp.items():
            e += rho[..., None] * rgb[n]
            lv += rho
        e += (comp["young"] * hii_frac)[..., None] * hii
        tau = model.dust(X, Y, np.full_like(X, z))
        dz = edges[k + 1] - edges[k]
        total_lv += lv.sum() * (dx * 1e3) ** 2 * dz * 1e3
        total_rgb += e.reshape(-1, 3).sum(0) * (dx * 1e3) ** 2 * dz * 1e3
        tile = np.concatenate([encode(e * K, RGB_HI, RGB_RANGE), encode(tau, DUST_HI, DUST_RANGE)[..., None]], axis=-1)
        r0, c0 = (k // TILES) * N, (k % TILES) * N
        atlas[r0:r0 + N, c0:c0 + N] = tile.transpose(1, 0, 2)     # rows = y, columns = x
        print(f"slice {k:2d} z = {z:+.3f} kpc  max j {e.max() * K:.3g} cd/m2/kpc  max tau {tau.max():.3g}/kpc  ({time.time() - t0:.0f} s)")
    write_png16_rgba(UNREAL / "source/T_MilkyWay.png", atlas)
    lit = mj["luminosity_colour"]["model_L_V_total"]["value"]
    print(f"volume light {total_lv:.3g} Lsun,V (model {lit:.3g}); M_V {M_SUN_V - 2.5 * math.log10(total_lv):.2f}; "
          f"RGB luminance {total_rgb @ [0.2126, 0.7152, 0.0722]:.3g}")
    Rs, zs_, sky = sky_mean_table(model, K)
    print("sky mean at the Sun", f"{sky[11, 0]:.3g}", "cd/m2; at the centre", f"{sky[0, 0]:.3g}", f"({time.time() - t0:.0f} s)")
    out = {"_doc": "Generated by py/prep_milkyway.py from tests/milkyway_model.json (model py/milkyway/mwmodel.py). "
                   "Volume atlas source/T_MilkyWay.png → /Game/Universe/Textures/T_MilkyWay. Do not edit.",
           "grid": {"n": N, "nz": NZ, "tiles": TILES, "half_kpc": B, "z0_kpc": Z0, "zmax_kpc": ZM},
           "encoding": {"rgb_hi": RGB_HI, "rgb_range": RGB_RANGE, "dust_hi": DUST_HI, "dust_range": DUST_RANGE,
                        "rgb_unit": "cd/m2 per kpc of path", "dust_unit": "tau_V per kpc"},
           "dust_rgb_over_v": k_rgb,
           "ecliptic_to_galactocentric": [[round(float(v), 12) for v in row] for row in L],
           "sun_kpc": [round(float(v), 9) for v in sun],
           "km_per_kpc": KM_PER_KPC,
           "sgra_mass_msun": mj["frame"]["mass_sgr_a_star"]["value"],
           "sgra_mass_note": "GRAVITY 2021; GM/c² = mass × 1.476625 km (Sgr A* at the galactocentric origin)",
           "light_lsun_v": float(f"{total_lv:.4g}"),
           "sky_mean": {"_doc": "mean sky luminance (cd/m2, V, with dust) seen from galactocentric (R, |z|) kpc; for the exposure meter",
                        "R_kpc": Rs.tolist(), "z_kpc": zs_.tolist(), "cd_m2": [[float(f"{v:.4g}") for v in row] for row in sky]}}
    (UNREAL / "Antrosphere/Data/milkyway.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    print("done", f"{time.time() - t0:.0f} s")


if __name__ == "__main__":
    main()
