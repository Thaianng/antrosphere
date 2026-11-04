#!/usr/bin/env python3
"""Pack frames from scripts/moon-accretion-sim.py for src/moon-disk.ts.

Usage: python scripts/moon-accretion-export.py <sim_dir> <out_prefix> [--bodies N] [--end-d 30] [--fine-min 15] [--fine-until-d 3] [--coarse-min 60]
Writes <out_prefix>.bin (per frame, per body: 3 uint16 positions around Earth, uint8 log energy, uint8 log mass, 0 = gone) and <out_prefix>.json.
A body gone by a frame slides into its nearest larger neighbour there, or into Earth, while shrinking to nothing, so nothing pops.
With --bodies, a random subset is kept, plus every body that ever grew 20 times over.
"""
import argparse, json
from pathlib import Path
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('sim'); ap.add_argument('out'); ap.add_argument('--bodies', type=int, default=0); ap.add_argument('--end-d', type=float, default=30)
ap.add_argument('--fine-min', type=float, default=15); ap.add_argument('--fine-until-d', type=float, default=3); ap.add_argument('--coarse-min', type=float, default=60)
o = ap.parse_args()

EXT = 48.0  # Earth radii
U_MIN, U_MAX = 200.0, 80000.0  # kJ/kg
MOON = .0123
M_MAX = 3 * MOON
sim = Path(o.sim); meta = json.loads((sim / 'frames.json').read_text())
table, total, m0 = meta['frames'], meta['total'], meta['bodyMassStart']


def read(f, row):
    f.seek(row['offset']); n = row['n']
    ids = np.fromfile(f, '<i4', n); p = np.fromfile(f, '<f4', n * 3).reshape(n, 3).astype(np.float64)
    return ids, p - p[0], np.fromfile(f, '<f4', n), np.fromfile(f, '<f4', n)


def encode(q):
    """Positions to uint16; anything outside the box stays at 65535 and is hidden."""
    x = np.round((q / EXT * .5 + .5) * 65534).astype(np.int64)
    x[(x < 0).any(1) | (x > 65534).any(1)] = 65535
    return x.astype(np.uint16)


# Frame times: fine while the disk churns, coarser once a few bodies are left.
start = table[0]['t_h']; want, t = [], start
while t <= min(start + o.end_d * 24, table[-1]['t_h'] + 1e-6):
    want.append(t)
    t += (o.fine_min if t < start + o.fine_until_d * 24 else o.coarse_min) / 60
hours = np.array([r['t_h'] for r in table])
pick = sorted({int(np.argmin(np.abs(hours - w))) for w in want})

with open(sim / 'frames.bin', 'rb') as f:
    # Earth is drawn as a mesh, so only bodies 1.. take a slot.
    keep = np.arange(1, total)
    if o.bodies and o.bodies < len(keep):
        grew = np.zeros(total, bool)
        for k in pick[::8]:
            ids, _, m, _ = read(f, table[k]); grew[ids[m > 20 * m0]] = True
        grew[0] = False
        big = np.where(grew)[0]; rest = np.setdiff1d(keep, big)
        keep = np.sort(np.concatenate([big, np.random.default_rng(5).choice(rest, max(0, o.bodies - len(big)), replace=False)]))
    slot = np.full(total, -1); slot[keep] = np.arange(len(keep)); N = len(keep)

    out = Path(o.out); out.parent.mkdir(parents=True, exist_ok=True)
    largest, stats, previous = [], [], None
    with open(out.with_suffix('.bin'), 'wb') as b:
        for k in pick:
            ids, q, m, u = read(f, table[k])
            pos = np.full((N, 3), 65535, np.uint16); heat = np.zeros(N, np.uint8); mass = np.zeros(N, np.uint8)
            here = slot[ids] >= 0; s = slot[ids][here]
            pos[s] = encode(q[here])
            heat[s] = np.round(np.log(np.clip(u[here].astype(np.float64), U_MIN, U_MAX) / U_MIN) / np.log(U_MAX / U_MIN) * 255).astype(np.uint8)
            mass[s] = np.round(np.clip(np.log(m[here] / m0) / np.log(M_MAX / m0), 0, 1) * 254 + 1).astype(np.uint8)
            if previous is not None:
                pid, pq, pm, pheat = previous
                gone = np.where(~np.isin(pid, ids) & (slot[pid] >= 0))[0]
                others = np.arange(1, len(ids))
                for i in gone:
                    target = np.zeros(3)  # Earth, unless a larger body is near
                    if len(others):
                        d = ((q[others] - pq[i]) ** 2).sum(1); d[m[others] < pm[i]] = 1e30
                        c = int(np.argmin(d))
                        if d[c] < 4:
                            target = q[others[c]]
                    pos[slot[pid[i]]] = encode(target[None])[0]; heat[slot[pid[i]]] = pheat[slot[pid[i]]]
            b.write(pos.tobytes()); b.write(heat.tobytes()); b.write(mass.tobytes())
            previous = (ids, q, m, heat.copy())
            if len(m) > 1:
                big = int(np.argmax(m[1:])) + 1
                largest.append([round(float(v), 3) for v in q[big]])
                stats.append([round(float(m[big] / MOON), 4), round(float(m[1:].sum() / MOON), 4), int(len(m) - 1)])

out.with_suffix('.json').write_text(json.dumps({
    'bodies': int(N), 'simBodies': int(total - 1), 'frames': len(pick), 'ext': EXT, 'uMin': U_MIN, 'uMax': U_MAX, 'massStart': m0, 'massMax': M_MAX, 'rp': meta['rp'],
    'hours': [round(float(hours[k]), 3) for k in pick], 'largest': largest, 'stats': stats,
}, separators=(',', ':')))
print(f'{N} bodies, {len(pick)} frames, {out.with_suffix(".bin").stat().st_size / 1e6:.1f} MB')
