#!/usr/bin/env python3
"""After the giant impact: the debris disk gathers into a Moon. Direct N-body on the GPU, started from the real disk of scripts/moon-impact-sim.py.

Collisions follow the rule of Ida et al. 1997 and Kokubo et al. 2000: a pair merges only if it fits inside its own Hill sphere and is bound after an
inelastic bounce, otherwise it bounces (normal restitution 0.1). Near Earth the Hill sphere is smaller than the pair, so the Roche limit emerges rather
than being imposed. Earth is a live body that absorbs what hits it. Left out: vapour and its radiative cooling (which slows the inner disk, Salmon & Canup 2012),
Earth's oblateness, and tides. It is a film and teaching simulation, not research output.

Usage: python scripts/moon-accretion-sim.py <impact_dir> <out_dir> [--split 8] [--days 30] [--frame-min 15] [--dt-s 32]
Needs: pip install taichi numpy. Writes <out_dir>/frames.bin, frames.json, diagnostics.csv.
Units: R_earth = M_earth = G = 1, so 1 time unit = 805 s.
"""
import argparse, json, math, time
from pathlib import Path
import numpy as np
import taichi as ti

ap = argparse.ArgumentParser()
ap.add_argument('impact'); ap.add_argument('out'); ap.add_argument('--split', type=int, default=8, help='bodies per disk particle of the impact run')
ap.add_argument('--days', type=float, default=30); ap.add_argument('--frame-min', type=float, default=15); ap.add_argument('--dt-s', type=float, default=32)
ap.add_argument('--streamer', type=float, default=.3, help='spread of split bodies along the orbit, in Earth radii'); ap.add_argument('--seed', type=int, default=11); ap.add_argument('--restitution', type=float, default=.1)
o = ap.parse_args()
IMPACT, OUT = Path(o.impact), Path(o.out); OUT.mkdir(parents=True, exist_ok=True)

L_U, M_U, G_SI = 6.371e6, 5.972e24, 6.674e-11
T_U = math.sqrt(L_U ** 3 / (G_SI * M_U)); RHO_U = M_U / L_U ** 3; MOON = .0123
RHO_BODY = 3300 / RHO_U
SIGMA, CV = 5.67e-8, 1000.0  # Stefan-Boltzmann, specific heat of rock in J/kg/K

# ---- the disk at the end of the impact run ----
meta = json.loads((IMPACT / 'frames.json').read_text())
n0, times = meta['n'], np.array(meta['times_s']); PM = meta['pm_earth']
rec = np.dtype([('x', 'f4'), ('y', 'f4'), ('z', 'f4'), ('u', 'f4')])
frames = np.memmap(IMPACT / 'frames.bin', dtype=rec, mode='r', shape=(len(times), n0))
mat = np.fromfile(IMPACT / 'mat.bin', dtype=np.uint8); body = np.fromfile(IMPACT / 'body.bin', dtype=np.uint8)


def xyz(k):
    return np.stack([frames[k]['x'], frames[k]['y'], frames[k]['z']], 1).astype(np.float64)


k = len(times) - 1; h_u = (times[k] - times[k - 1]) / T_U
p0 = xyz(k); v0 = (3 * p0 - 4 * xyz(k - 1) + xyz(k - 2)) / (2 * h_u)  # frames hold no velocities: 3-point backward difference
cen = np.median(p0[mat == 1], axis=0); d = p0 - cen; R = np.linalg.norm(d, axis=1)
w = v0 - v0[R < 1].mean(0)
edges = np.linspace(.3, 3, 55); hist, _ = np.histogram(R, edges)
shell = PM * hist / (4 / 3 * math.pi * (edges[1:] ** 3 - edges[:-1] ** 3))
Rp = edges[np.where(shell < 1000 / RHO_U)[0][0]]; Mp = PM * (R < Rp).sum()
bound = .5 * (w ** 2).sum(1) - Mp / R < 0; aeq = (np.cross(d, w) ** 2).sum(1) / Mp
disk = bound & (aeq > Rp) & (R > .8 * Rp)
L_all = PM * np.cross(d - d.mean(0), w - w.mean(0)).sum(0)  # total angular momentum of the impact run
esc0 = PM * (~bound).sum()
M_E0 = n0 * PM - disk.sum() * PM - esc0  # the envelope that later falls back counts as Earth: it is inside every orbit
print(f'disk {disk.sum()} particles, {disk.sum() * PM / MOON:.3f} M_moon; Earth {M_E0:.4f}, escaped {esc0:.4f}, Rp {Rp:.2f}', flush=True)

rng = np.random.default_rng(o.seed)
parents = np.where(disk)[0]; K = o.split
pos0 = np.repeat(d[parents], K, axis=0); vel0 = np.repeat(w[parents], K, axis=0)
if K > 1:
    # Children spread along the parent's own orbit, as a streamer: same energy and angular momentum, by the elliptic f and g functions.
    # Packed at the parent's position they would all merge back in the first hours and the split would add nothing.
    r0 = np.linalg.norm(pos0, axis=1); speed2 = (vel0 ** 2).sum(1)
    a0 = 1 / (2 / r0 - speed2 / M_E0); sq = np.sqrt(M_E0 * a0); s0 = (pos0 * vel0).sum(1) / sq
    dE = np.clip(rng.normal(0, 1, len(r0)) * o.streamer / r0, -.6, .6)
    r1 = a0 - a0 * ((1 - r0 / a0) * np.cos(dE) - s0 * np.sin(dE))
    f = 1 - a0 / r0 * (1 - np.cos(dE)); g = (dE - (1 - r0 / a0) * np.sin(dE) + s0 * (1 - np.cos(dE))) / np.sqrt(M_E0 / a0 ** 3) - (dE - np.sin(dE)) / np.sqrt(M_E0 / a0 ** 3)
    fd = -sq * np.sin(dE) / (r1 * r0); gd = 1 - a0 / r1 * (1 - np.cos(dE))
    pos0, vel0 = f[:, None] * pos0 + g[:, None] * vel0, fd[:, None] * pos0 + gd[:, None] * vel0
    pos0 += rng.normal(0, .015, pos0.shape); vel0 *= 1 + rng.normal(0, .004, (len(vel0), 1))  # so that children do not share one exact path
mass0 = np.full(len(pos0), PM / K)
heat0 = np.repeat(frames[k]['u'][parents].astype(np.float64), K)  # kJ/kg
impact0 = np.repeat((body[parents] == 1).astype(np.float64), K)
iron0 = np.repeat((mat[parents] == 1).astype(np.float64), K)
NB = len(pos0) + 1

# Body 0 is Earth. Move to the frame where the whole system has no momentum.
P = np.vstack([np.zeros(3), pos0]); V = np.vstack([np.zeros(3), vel0]); M = np.concatenate([[M_E0], mass0])
V -= (M[:, None] * V).sum(0) / M.sum(); P -= (M[:, None] * P).sum(0) / M.sum()
U = np.concatenate([[0.], heat0]); IMP = np.concatenate([[0.], impact0]); FE = np.concatenate([[0.], iron0])
IDS = np.arange(NB)
radius_of = lambda m: (3 * m / (4 * math.pi * RHO_BODY)) ** (1 / 3)
RAD = radius_of(M); RAD[0] = Rp
SPIN = np.zeros((NB, 3))
SPIN[0] = L_all - (M[:, None] * np.cross(P, V)).sum(0)  # Earth's spin holds what the bodies do not
print(f'bodies {NB - 1}, body radius {RAD[1] * L_U / 1000:.0f} km, Earth spin {np.linalg.norm(SPIN[0]):.4f}', flush=True)

ti.init(arch=ti.cuda, default_fp=ti.f64, device_memory_GB=2, log_level=ti.WARN, offline_cache=True)
pos, vel, acc = [ti.Vector.field(3, ti.f64, NB) for _ in range(3)]
mass, rad = ti.field(ti.f64, NB), ti.field(ti.f64, NB)
hit = ti.field(ti.i32, NB); count = ti.field(ti.i32, ()); count[None] = NB
EPS2 = (.3 * RAD[1]) ** 2  # softening: well under the size of the smallest body, which collides first


@ti.kernel
def accelerations():
    """Direct sum; also flags each body's earliest collision within this step, from the closest approach of the straight paths."""
    n = count[None]
    for i in range(n):
        a = ti.Vector([0.0, 0.0, 0.0]); pi_ = pos[i]; vi = vel[i]; ri = rad[i]; best = 1e30; who = -1
        for j in range(n):
            if j == i:
                continue
            s = pos[j] - pi_; r2 = s.dot(s); e2 = r2 + EPS2
            a += s * (mass[j] / (e2 * ti.sqrt(e2)))
            if j > i:
                dv = vel[j] - vi; sv = s.dot(dv)
                if sv < 0:  # approaching: a bounced pair is moving apart and is not seen again
                    tc = min(-sv / max(dv.dot(dv), 1e-30), DT); c = s + dv * tc; rr = ri + rad[j]
                    if c.dot(c) < rr * rr and tc < best:
                        best = tc; who = j
        acc[i] = a; hit[i] = who


@ti.kernel
def kick(dt: float):
    for i in range(count[None]):
        vel[i] += acc[i] * dt


@ti.kernel
def drift(dt: float):
    for i in range(count[None]):
        pos[i] += vel[i] * dt


def push():
    n = len(M); pad = lambda a: np.concatenate([a, np.zeros((NB - n,) + a.shape[1:])])
    pos.from_numpy(pad(P)); vel.from_numpy(pad(V)); mass.from_numpy(pad(M)); rad.from_numpy(pad(RAD)); count[None] = n


def pull():
    global P, V
    n = len(M); P = pos.to_numpy()[:n]; V = vel.to_numpy()[:n]


merges = bounces = 0
absorbed = 0.0
escaped = esc0


def collide(hits):
    """Resolve at most one collision per body per step: merge, bounce, or fall into Earth. Lost orbital angular momentum goes into spin, so the total is kept exactly."""
    global merges, bounces, absorbed
    used = set(); dead = []
    for i in np.where(hits >= 0)[0]:
        i = int(i); j = int(hits[i])
        if i in used or j in used:
            continue
        used.update((i, j))
        m = M[i] + M[j]; x = (M[i] * P[i] + M[j] * P[j]) / m; v = (M[i] * V[i] + M[j] * V[j]) / m
        s = P[j] - P[i]; d_ = max(np.linalg.norm(s), 1e-9); nrm = s / d_; dv = V[j] - V[i]; vn = dv @ nrm
        if i == 0:  # falls into Earth; Earth keeps its place in the arrays
            absorbed += M[j]
            SPIN[0] += SPIN[j] + M[i] * np.cross(P[i], V[i]) + M[j] * np.cross(P[j], V[j]) - m * np.cross(x, v)
            M[i] = m; P[i] = x; V[i] = v; dead.append(j); merges += 1
            continue
        after = dv - (1 + o.restitution) * vn * nrm
        Rr = RAD[i] + RAD[j]; a = np.linalg.norm(x - P[0]); hill = a * (m / (3 * M[0])) ** (1 / 3)
        if Rr < hill and .5 * after @ after < m / Rr:  # fits inside its Hill sphere and stays bound
            U[i] = (M[i] * U[i] + M[j] * U[j]) / m + .5 * (M[i] * M[j] / m) * (dv @ dv) * E_KJ / m
            IMP[i] = (M[i] * IMP[i] + M[j] * IMP[j]) / m; FE[i] = (M[i] * FE[i] + M[j] * FE[j]) / m
            SPIN[i] += SPIN[j] + M[i] * np.cross(P[i], V[i]) + M[j] * np.cross(P[j], V[j]) - m * np.cross(x, v)
            M[i] = m; P[i] = x; V[i] = v; RAD[i] = radius_of(m); dead.append(j); merges += 1
        else:  # inelastic bounce: an impulse along the line of centres keeps momentum and angular momentum
            jn = -(1 + o.restitution) * vn * (M[i] * M[j] / m)
            lost = .5 * (M[i] * M[j] / m) * vn * vn * (1 - o.restitution ** 2)
            U[i] += .5 * lost * E_KJ / M[i]; U[j] += .5 * lost * E_KJ / M[j]
            V[i] = V[i] - jn / M[i] * nrm; V[j] = V[j] + jn / M[j] * nrm; bounces += 1
    return dead


E_KJ = (L_U / T_U) ** 2 / 1000  # speed unit squared, in kJ/kg


def remove(dead):
    global P, V, M, RAD, U, IMP, FE, IDS, SPIN
    keep = np.ones(len(M), bool); keep[dead] = False
    P, V, M, RAD, U, IMP, FE, IDS, SPIN = P[keep], V[keep], M[keep], RAD[keep], U[keep], IMP[keep], FE[keep], IDS[keep], SPIN[keep]


def sweep_escapers():
    """Unbound bodies far outside the system count as escaped: their angular momentum leaves with them."""
    global escaped, L_gone
    r = np.linalg.norm(P - P[0], axis=1); s = V - V[0]
    out = np.where((r > 150) & (.5 * (s * s).sum(1) - M[0] / np.maximum(r, 1e-6) > 0))[0]
    out = out[out != 0]
    if len(out):
        escaped += M[out].sum()
        L_gone += (M[out, None] * np.cross(P[out], V[out])).sum(0) + SPIN[out].sum(0)
    return list(out)


L_gone = np.zeros(3)


def total_L():
    return np.linalg.norm((M[:, None] * np.cross(P, V)).sum(0) + SPIN.sum(0) + L_gone)


def cool(dt_s):
    """Radiation from the surface of each body, with the surface at the body's mean temperature: an upper bound on cooling, since a real crust insulates."""
    T = np.maximum(U[1:] * 1000 / CV, 1.0); r_m = RAD[1:] * L_U
    U[1:] = (T ** -3 + 3 * (3 * SIGMA / (3300 * r_m * CV)) * dt_s) ** (-1 / 3) * CV / 1000


DT = o.dt_s / T_U; t_end = o.days * 86400 / T_U; frame_dt = o.frame_min * 60 / T_U
fb = open(OUT / 'frames.bin', 'wb'); table = []
diag = open(OUT / 'diagnostics.csv', 'w')
diag.write('t_h,bodies,largest_moons,second_moons,third_moons,orbit_moons,earth_gain_moons,escaped_moons,largest_a,largest_e,largest_impactor,largest_iron,largest_kJkg,L_total,merges,bounces\n')


def save(t):
    """One frame: count, then ids, positions, masses and energies of the living bodies (Earth first)."""
    n = len(M); table.append({'t_h': 24 + t * T_U / 3600, 'n': n, 'offset': fb.tell()})
    IDS.astype('<i4').tofile(fb); P.astype('<f4').tofile(fb); M.astype('<f4').tofile(fb); U.astype('<f4').tofile(fb); fb.flush()
    (OUT / 'frames.json').write_text(json.dumps({'total': NB, 'bodyMassStart': float(mass0[0]), 'rp': float(Rp), 'start_h': 24, 'frames': table}))


def report(t):
    order = np.argsort(M[1:])[::-1][:3] + 1; big = order[0]
    s = P[big] - P[0]; v = V[big] - V[0]; r = np.linalg.norm(s); mu = M[0] + M[big]
    a = -mu / (2 * (.5 * v @ v - mu / r)); e = math.sqrt(max(0, 1 + 2 * (.5 * v @ v - mu / r) * (np.cross(s, v) @ np.cross(s, v)) / mu ** 2))
    top = [M[b] / MOON for b in order] + [0, 0, 0]
    row = (24 + t * T_U / 3600, len(M) - 1, top[0], top[1], top[2], M[1:].sum() / MOON, absorbed / MOON, (escaped - esc0) / MOON, a, e, IMP[big], FE[big], U[big], total_L(), merges, bounces)
    diag.write('%.2f,%d,%.4f,%.4f,%.4f,%.4f,%.4f,%.4f,%.2f,%.3f,%.3f,%.3f,%.0f,%.6f,%d,%d\n' % row); diag.flush()
    return row


push(); accelerations(); L0 = total_L(); print(f'L start {L0:.6f} (impact run {np.linalg.norm(L_all):.6f})', flush=True)
t, nf, ns, t0, t_last = 0.0, 0, 0, time.time(), 0.0
while t < t_end and len(M) > 2:
    if t >= nf * frame_dt:
        pull(); cool((t - t_last) * T_U); t_last = t
        gone = sweep_escapers()
        if gone:
            remove(gone); push(); accelerations()
        save(t); r = report(t); nf += 1
        if nf % 48 == 1:
            print(f'{r[0] / 24:.1f} d bodies {r[1]} largest {r[2]:.3f} {r[3]:.3f} {r[4]:.3f} orbit {r[5]:.3f} earth+ {r[6]:.3f} esc {r[7]:.3f} a={r[8]:.2f} e={r[9]:.2f} L {r[13]:.6f} merges {merges} bounces {bounces} {(time.time() - t0) / max(ns, 1) * 1000:.1f} ms/step', flush=True)
    kick(.5 * DT); drift(DT); accelerations(); kick(.5 * DT)
    t += DT; ns += 1
    hits = hit.to_numpy()[:len(M)]
    if (hits >= 0).any():
        pull(); dead = collide(hits)
        if dead:
            remove(dead)
        push(); accelerations()
fb.close(); diag.close()
print(f'DONE t={t * T_U / 86400:.2f} d, {nf} frames, L {L0:.6f} -> {total_L():.6f}, wall {time.time() - t0:.0f} s', flush=True)
