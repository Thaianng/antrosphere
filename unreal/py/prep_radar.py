"""Arecibo S-band radar of Mercury's north pole (Harmon et al. 2011 composite, as shipped with PGDA Barker et al. 2022,
radar3b.map2.4rms.cub: ISIS cube, 2904² float32, 484² tiles, polar stereographic true at the pole on R = 2439.7 km,
287.575 m/px, upper-left corner (−417,558.89, +417,558.89) m) → source/universe/T_Radar_NPole.png: the backscatter in
file's units (non-zero values 0.025–0.23; 0 = no echo above the noise), stretched 0…1 over [0.03, 0.15], gamma 0.8 (8-bit grey, linear).
M_Ground draws it as an illustrative glow over the ground (RadarOn), radar-bright = the ice deposits.
    python py/prep_radar.py"""
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "source/mercury_dl/pgda_barker2022_prokofiev/raw/radar3b.map2.4rms.cub"
N, T, START = 2904, 484, 65536
raw = np.fromfile(SRC, dtype="<f4", offset=START)
nt = N // T
a = raw[:N * N].reshape(nt, nt, T, T).transpose(0, 2, 1, 3).reshape(N, N)
bad = ~np.isfinite(a) | (a < -1e30)
a[bad] = 0
v = a[~bad & (a != 0)]
print("non-zero percentiles 1/50/99/99.9:", np.percentile(v, [1, 50, 99, 99.9]).round(3))
x = np.clip((a - 0.03) / (0.15 - 0.03), 0, 1) ** 0.8
x[bad] = 0
out = ROOT / "source/universe/T_Radar_NPole.png"
Image.fromarray((x * 255 + 0.5).astype(np.uint8), "L").save(out)
print(out, "bright fraction", float((x > 0.5).mean()))
