#!/usr/bin/env python3
"""Pack frames from scripts/moon-impact-sim.py for src/moon-origin.ts.

Usage: python scripts/moon-impact-export.py <sim_dir> <out_prefix> [--particles N] [--end-h 12] [--dense-s 180] [--sparse-s 720] [--dense-until-h 6]
Writes <out_prefix>.bin (per frame: N x 3 uint16 positions, N uint8 log energies, N uint8 local densities; then N uint8 flags at the end of the file)
and <out_prefix>.json (counts, time, disk mass and planet centre per frame).
Flags: bit 0 iron, bit 1 impactor. Particles outside +-EXT get position 65535 and the player hides them.
"""
import argparse, csv, json
from pathlib import Path
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('sim'); ap.add_argument('out')
ap.add_argument('--particles', type=int, default=0, help='random subset, 0 keeps all')
ap.add_argument('--end-h', type=float, default=12); ap.add_argument('--dense-s', type=float, default=180)
ap.add_argument('--sparse-s', type=float, default=720); ap.add_argument('--dense-until-h', type=float, default=6)
o = ap.parse_args()

EXT = 24.0  # Earth radii
U_MIN, U_MAX = 200.0, 80000.0  # kJ/kg
sim = Path(o.sim)
meta = json.loads((sim / 'frames.json').read_text())
N, times = meta['n'], np.array(meta['times_s'], float)
rec = np.dtype([('x', 'f4'), ('y', 'f4'), ('z', 'f4'), ('u', 'f4')])
count = min(len(times), (sim / 'frames.bin').stat().st_size // (N * rec.itemsize))
times = times[:count]
frames = np.memmap(sim / 'frames.bin', dtype=rec, mode='r', shape=(count, N))
mat = np.fromfile(sim / 'mat.bin', dtype=np.uint8); body = np.fromfile(sim / 'body.bin', dtype=np.uint8)
with open(sim / 'diagnostics.csv', newline='') as f:
    disk = np.array([float(r['disk_moons']) for r in csv.DictReader(f)])[:count]

# Frame times: closer together while the arm forms, wider once the planet settles.
want, t = [], 0.0
while t <= o.end_h * 3600:
    want.append(t)
    t += o.dense_s if t < o.dense_until_h * 3600 else o.sparse_s
pick = sorted({int(np.argmin(np.abs(times - w))) for w in want})
rng = np.random.default_rng(7)
ids = np.arange(N) if not o.particles or o.particles >= N else np.sort(rng.choice(N, o.particles, replace=False))
iron = mat == 1
CELL = .16 * (60000 / N) ** (1 / 3)  # about 40 particles per cell in solid rock at any bake size


def density(p):
    """0 for an isolated particle, 1 for solid rock: particles sharing its grid cell, on a log scale, counted over the whole bake."""
    _, inverse, counts = np.unique(np.floor(p / CELL).astype(np.int64), axis=0, return_inverse=True, return_counts=True)
    return np.clip(np.log2(counts[inverse.ravel()]) / np.log2(40), 0, 1)


out = Path(o.out); out.parent.mkdir(parents=True, exist_ok=True)
centres = []
with open(out.with_suffix('.bin'), 'wb') as bin_file:
    for k in pick:
        f = frames[k]
        p = np.stack([f['x'], f['y'], f['z']], 1).astype(np.float64)
        centres.append([round(float(v), 4) for v in np.median(p[iron], axis=0)])
        q = np.round((p[ids] / EXT * .5 + .5) * 65534).astype(np.int64)
        q[(q < 0).any(1) | (q > 65534).any(1)] = 65535
        bin_file.write(q.astype('<u2').tobytes())
        e = np.log(np.clip(f['u'][ids].astype(np.float64), U_MIN, U_MAX) / U_MIN) / np.log(U_MAX / U_MIN)
        bin_file.write(np.round(e * 255).astype(np.uint8).tobytes())
        bin_file.write(np.round(density(p)[ids] * 255).astype(np.uint8).tobytes())
    bin_file.write(((mat[ids] & 1) | ((body[ids] & 1) << 1)).astype(np.uint8).tobytes())
out.with_suffix('.json').write_text(json.dumps({
    'particles': int(len(ids)), 'simParticles': int(N), 'frames': len(pick), 'ext': EXT, 'uMin': U_MIN, 'uMax': U_MAX,
    'hours': [round(float(times[k]) / 3600, 4) for k in pick], 'diskMoons': [round(float(disk[k]), 3) for k in pick], 'centres': centres,
}, separators=(',', ':')))
print(f'{len(ids)} particles, {len(pick)} frames, {out.with_suffix(".bin").stat().st_size / 1e6:.1f} MB')
