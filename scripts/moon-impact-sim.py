#!/usr/bin/env python3
"""Giant-impact simulation for the Moon's origin: SPH hydrodynamics with Tillotson equations of state and direct self-gravity, on the GPU.

Setup follows the canonical late-impact family (Canup 2004, Icarus 168): impactor 0.13 of the total mass, both bodies 30% iron core
and 70% rock mantle, impact parameter b = 0.7, speed near mutual escape velocity, proto-Earth without spin. It is a low-resolution
film and teaching simulation, not research output; run it, read the bound-disk diagnostics, and call it an illustration on screen.

Usage: python scripts/moon-impact-sim.py <out_dir> [--n 60000] [--hours 24] [--steps N (stop early)] [--relax 500]
Needs: pip install taichi numpy (a venv is fine). Writes <out_dir>/frames.bin, frames.json, diagnostics.csv.
Units: R_earth = M_earth = G = 1, so 1 time unit = 806 s, 1 speed unit = 7.90 km/s.
"""
import argparse, json, math, time
from pathlib import Path
import numpy as np
import taichi as ti

ap = argparse.ArgumentParser()
ap.add_argument('out'); ap.add_argument('--n', type=int, default=60000); ap.add_argument('--hours', type=float, default=24)
ap.add_argument('--steps', type=int, default=0); ap.add_argument('--relax', type=int, default=500)
ap.add_argument('--gamma', type=float, default=.13); ap.add_argument('--b', type=float, default=.7); ap.add_argument('--vfac', type=float, default=1.0)
ap.add_argument('--frame-s', type=float, default=120, help='simulated seconds between saved frames')
o = ap.parse_args()
OUT = Path(o.out); OUT.mkdir(parents=True, exist_ok=True)

L_U, M_U, G_SI = 6.371e6, 5.972e24, 6.674e-11
T_U = math.sqrt(L_U ** 3 / (G_SI * M_U))
RHO_U = M_U / L_U ** 3
E_U = (L_U / T_U) ** 2
P_U = RHO_U * E_U

# Tillotson parameters (Melosh 1989): 0 granite-like mantle, 1 iron
EOS = {
    0: dict(rho0=2680, a=.5, b=1.3, A=1.8e10, B=1.8e10, u0=1.6e7, uiv=3.5e6, ucv=1.8e7, alpha=5, beta=5),
    1: dict(rho0=7800, a=.5, b=1.5, A=1.279e11, B=1.05e11, u0=9.5e6, uiv=2.4e6, ucv=8.67e6, alpha=5, beta=5),
}
TOTAL = 1.02  # total mass in Earth masses, slightly above today's Earth + Moon (Canup 2004 family)
M_IMP = TOTAL * o.gamma
M_TAR = TOTAL - M_IMP
IRON = .3
RHO_ROCK, RHO_IRON = 4200 / RHO_U, 10500 / RHO_U  # starting guesses, relaxation settles them
PM = TOTAL / o.n


def build(mass):
    """Equal-mass jittered lattice: an iron core inside a rock mantle."""
    n_iron = int(round(mass * IRON / PM)); n_rock = int(round(mass * (1 - IRON) / PM))
    rc = (3 * mass * IRON / (4 * math.pi * RHO_IRON)) ** (1 / 3)
    rs = (rc ** 3 + 3 * mass * (1 - IRON) / (4 * math.pi * RHO_ROCK)) ** (1 / 3)
    rng = np.random.default_rng(int(mass * 1e6))

    def lattice(spacing, r0, r1, want):
        k = int(r1 / spacing) + 2
        g = np.stack(np.meshgrid(*[np.arange(-k, k + 1)] * 3, indexing='ij'), -1).reshape(-1, 3).astype(np.float64)
        g[:, 0] += .5 * (np.abs(g[:, 2].astype(int)) % 2); g[:, 1] += .5 * (np.abs(g[:, 2].astype(int)) % 2)  # body-centred-ish
        g *= spacing * .9
        r = np.linalg.norm(g, axis=1); g = g[(r >= r0) & (r < r1)]; r = np.linalg.norm(g, axis=1)
        idx = np.argsort(r)
        if len(g) < want:
            raise SystemExit(f'lattice too small {len(g)} < {want}')
        # keep the requested count, spread evenly across the shell volume
        pick = idx[np.linspace(0, len(idx) - 1, want).astype(int)]
        return g[pick] + rng.normal(0, spacing * .03, (want, 3))

    s_i = (PM / RHO_IRON) ** (1 / 3); s_r = (PM / RHO_ROCK) ** (1 / 3)
    p = np.vstack([lattice(s_i, 0, rc, n_iron), lattice(s_r, rc, rs, n_rock)])
    m = np.concatenate([np.ones(n_iron, int), np.zeros(n_rock, int)])
    return p, m, rs


pt, mt, rt = build(M_TAR)
pi_, mi, ri = build(M_IMP)
N = len(pt) + len(pi_)
print(f'N={N} target {len(pt)} (R~{rt:.3f}) impactor {len(pi_)} (R~{ri:.3f}) T_U={T_U:.0f}s', flush=True)

ti.init(arch=ti.cuda, default_fp=ti.f32, device_memory_GB=4, log_level=ti.WARN, offline_cache=True)
HREF = 1.3 * (PM / RHO_ROCK) ** (1 / 3)
HMIN, HMAX = HREF * .5, HREF * 5.4  # HMAX stays inside the MAXN search cap: 2.2 * HMAX / CELL <= 6
CELL = 2 * HREF
TABLE = 1 << 21
MAXN = 6  # search radius cap in cells
NEIGH = 512

pos, vel, acc, acc0 = [ti.Vector.field(3, ti.f32, N) for _ in range(4)]
rho, u, du, h, prs, cs, sig = [ti.field(ti.f32, N) for _ in range(7)]
mat = ti.field(ti.i32, N); body = ti.field(ti.i32, N); cell = ti.field(ti.i32, N)
order = ti.field(ti.i32, N); start = ti.field(ti.i32, TABLE + 1); count = ti.field(ti.i32, TABLE)
mutual = ti.field(ti.i32, ()); damp = ti.field(ti.f32, ())
P_ = {k: ti.field(ti.f32, 2) for k in ['rho0', 'a', 'b', 'A', 'B', 'u0', 'uiv', 'ucv', 'alpha', 'beta']}
for m_, e in EOS.items():
    P_['rho0'][m_] = e['rho0'] / RHO_U; P_['a'][m_] = e['a']; P_['b'][m_] = e['b']; P_['A'][m_] = e['A'] / P_U; P_['B'][m_] = e['B'] / P_U
    P_['u0'][m_] = e['u0'] / E_U; P_['uiv'][m_] = e['uiv'] / E_U; P_['ucv'][m_] = e['ucv'] / E_U; P_['alpha'][m_] = e['alpha']; P_['beta'][m_] = e['beta']
RHO0 = P_['rho0']; PA = P_['a']; PB = P_['b']; AA = P_['A']; BB = P_['B']; U0 = P_['u0']; UIV = P_['uiv']; UCV = P_['ucv']; AL = P_['alpha']; BE = P_['beta']


@ti.func
def hash3(c):
    return ((c[0] * 73856093) ^ (c[1] * 19349663) ^ (c[2] * 83492791)) & (TABLE - 1)


@ti.func
def tillotson(r, e, m):
    eta = r / RHO0[m]; mu = eta - 1; e = max(e, 1e-6)
    den = e / (U0[m] * eta * eta) + 1
    p1 = (PA[m] + PB[m] / den) * r * e + AA[m] * mu + BB[m] * mu * mu
    p = p1
    if eta < 1 and e > UIV[m]:
        x = 1 / eta - 1
        p2 = PA[m] * r * e + (PB[m] * r * e / den + AA[m] * mu * ti.exp(-BE[m] * x)) * ti.exp(-AL[m] * x * x)
        if e >= UCV[m]:
            p = p2
        else:
            w = (e - UIV[m]) / (UCV[m] - UIV[m]); p = (1 - w) * p1 + w * p2
    return max(p, 0.0)


@ti.func
def sound(r, e, m, p):
    eta = r / RHO0[m]; mu = max(eta - 1, 0.0)
    c2 = (AA[m] + 2 * BB[m] * mu) / RHO0[m] + (PB[m] + 1) * p / max(r, 1e-9) + PA[m] * max(e, 0.0)
    if eta < 1:
        c2 = max(c2 * max(eta, 0.02) ** 2, PA[m] * max(e, 1e-6) + (PB[m] + 1) * p / max(r, 1e-9))
    return ti.sqrt(max(c2, 1e-6))


@ti.func
def W(r, hh):
    q = r / hh; s = 1 / (3.14159265 * hh * hh * hh); v = 0.0
    if q < 1:
        v = s * (1 - 1.5 * q * q + .75 * q * q * q)
    elif q < 2:
        v = s * .25 * (2 - q) ** 3
    return v


@ti.func
def dW(r, hh):
    q = r / hh; s = 1 / (3.14159265 * hh ** 4); v = 0.0
    if q < 1:
        v = s * (-3 * q + 2.25 * q * q)
    elif q < 2:
        v = s * (-.75 * (2 - q) ** 2)
    return v


@ti.kernel
def build_grid():
    for k in range(TABLE):
        count[k] = 0
    for i in range(N):
        c = ti.floor(pos[i] / CELL, ti.i32); k = hash3(c); cell[i] = k
        ti.atomic_add(count[k], 1)
    # cumulative sum runs serially
    ti.loop_config(serialize=True)
    for k in range(TABLE):
        start[k + 1] = start[k] + count[k]
    for k in range(TABLE):
        count[k] = 0
    for i in range(N):
        k = cell[i]; j = start[k] + ti.atomic_add(count[k], 1); order[j] = i


@ti.kernel
def density():
    for i in range(N):
        s = 0.0; hi = h[i]; ci = ti.floor(pos[i] / CELL, ti.i32); rg = min(int(ti.ceil(2 * hi / CELL)), MAXN)
        for dx in range(-rg, rg + 1):
            for dy in range(-rg, rg + 1):
                for dz in range(-rg, rg + 1):
                    cc = ci + ti.Vector([dx, dy, dz]); k = hash3(cc)
                    for a in range(start[k], start[k + 1]):
                        j = order[a]; r = (pos[i] - pos[j]).norm()
                        # two stencil cells can share a bucket: without the cell test a pair counts twice
                        if r < 2 * hi and all(ti.floor(pos[j] / CELL, ti.i32) == cc):
                            s += PM * W(r, hi)
        rho[i] = max(s, 1e-7)
    for i in range(N):
        rho[i] = max(rho[i], .02 * RHO0[mat[i]])
        h[i] = min(max(1.3 * (PM / rho[i]) ** (1 / 3), HMIN), HMAX)
        prs[i] = tillotson(rho[i], u[i], mat[i]); cs[i] = sound(rho[i], u[i], mat[i], prs[i]); sig[i] = 0.0


@ti.kernel
def forces():
    for i in range(N):
        a = ti.Vector([0.0, 0.0, 0.0]); de = 0.0; hi = h[i]; ci = ti.floor(pos[i] / CELL, ti.i32); rg = min(int(ti.ceil(2.2 * hi / CELL)), MAXN)
        pi2 = prs[i] / (rho[i] * rho[i]); sg = cs[i]
        for dx in range(-rg, rg + 1):
            for dy in range(-rg, rg + 1):
                for dz in range(-rg, rg + 1):
                    cn = ci + ti.Vector([dx, dy, dz]); k = hash3(cn)
                    for b in range(start[k], start[k + 1]):
                        j = order[b]
                        if j == i or not all(ti.floor(pos[j] / CELL, ti.i32) == cn):
                            continue
                        # min(h) keeps every pair inside both particles' search radius, so each force has its exact opposite
                        d = pos[i] - pos[j]; r2 = d.dot(d); hh = min(hi, h[j])
                        if r2 >= 4 * hh * hh or r2 < 1e-12:
                            continue
                        r = ti.sqrt(r2); e = d / r; dv = vel[i] - vel[j]; w = dW(r, hh); vr = dv.dot(e)
                        visc = 0.0
                        if vr < 0:  # Monaghan artificial viscosity
                            cc = .5 * (cs[i] + cs[j]); mu = hh * vr * r / (r2 + .01 * hh * hh)
                            visc = (-1.5 * cc * mu + 3 * mu * mu) / (.5 * (rho[i] + rho[j]))
                        pj2 = prs[j] / (rho[j] * rho[j]); f = pi2 + pj2 + visc
                        a -= PM * f * w * e
                        de += .5 * PM * f * vr * w
                        sg = max(sg, cs[j] - min(vr, 0.0))
        acc[i] = a; du[i] = de; sig[i] = sg


@ti.kernel
def gravity():
    eps2 = (HREF * .5) ** 2; mu_on = mutual[None]
    for i in range(N):
        s = ti.Vector([0.0, 0.0, 0.0]); pi_i = pos[i]; bi = body[i]
        for j in range(N):
            if mu_on == 1 or body[j] == bi:
                d = pos[j] - pi_i; r2 = d.dot(d) + eps2
                s += d * (1 / (r2 * ti.sqrt(r2)))
        acc[i] += PM * s


@ti.kernel
def max_dt() -> float:
    m = 1.0
    for i in range(N):
        v = .25 * h[i] / max(sig[i], 1e-5); g = .3 * ti.sqrt(h[i] / max(acc[i].norm(), 1e-5))
        ti.atomic_min(m, min(v, g))
    return m


@ti.kernel
def kick(dt: float):
    f = 1 - damp[None]
    for i in range(N):
        vel[i] = (vel[i] + acc[i] * dt) * f
        u[i] = max(u[i] + du[i] * dt, 1e-6)


@ti.kernel
def drift(dt: float):
    for i in range(N):
        pos[i] += vel[i] * dt


def eval_all():
    build_grid(); density(); forces(); gravity()


def step():
    dt = float(np.clip(max_dt(), 2e-4, .04))
    kick(.5 * dt); drift(dt); eval_all(); kick(.5 * dt)
    return dt


def save_state(npos):
    pos.from_numpy(npos.astype(np.float32))


# ---- initial conditions ----
p0 = np.vstack([pt + [-12, 0, 0], pi_ + [12, 0, 0]])
m0 = np.concatenate([mt, mi]); b0 = np.concatenate([np.zeros(len(pt), int), np.ones(len(pi_), int)])
save_state(p0); vel.fill(0); mat.from_numpy(m0.astype(np.int32)); body.from_numpy(b0.astype(np.int32))
u.from_numpy(np.where(m0 == 1, 1.2e6, 2.0e6).astype(np.float32) / E_U)  # roughly 2000 K
h.fill(HREF); start.fill(0)
mutual[None] = 0; damp[None] = .03
eval_all()
t0 = time.time()
for s in range(o.relax):
    step()
    if s == 20:
        print(f'{(time.time() - t0) / 21:.3f} s/step', flush=True)
    if s % 100 == 0:
        print('relax', s, 'v_max', float(np.linalg.norm(vel.to_numpy(), axis=1).max()), flush=True)
# ---- launch ----
P = pos.to_numpy().astype(np.float64); V = vel.to_numpy() * 0
isT = b0 == 0
ct, ci = P[isT].mean(0), P[~isT].mean(0)
rT = np.percentile(np.linalg.norm(P[isT] - ct, axis=1), 99.5); rI = np.percentile(np.linalg.norm(P[~isT] - ci, axis=1), 99.5)
print(f'relaxed radii target {rT:.3f} impactor {rI:.3f}', flush=True)
Rc = rT + rI; M = TOTAL
v_esc = math.sqrt(2 * M / Rc); v_imp = o.vfac * v_esc
Lz = o.b * Rc * v_imp
d = 3.5 * Rc
v_d = math.sqrt(max(v_imp ** 2 - 2 * M * (1 / Rc - 1 / d), 1e-6))
v_t = Lz / d; v_r = -math.sqrt(max(v_d ** 2 - v_t ** 2, 0))
rel_p = np.array([d, 0, 0]); rel_v = np.array([v_r, v_t, 0])
fT, fI = M_IMP / M, M_TAR / M
P[isT] += -ct - fT * rel_p; P[~isT] += -ci + fI * rel_p
V[isT] = -fT * rel_v; V[~isT] = fI * rel_v
pos.from_numpy(P.astype(np.float32)); vel.from_numpy(V.astype(np.float32))
mutual[None] = 1; damp[None] = 0
eval_all()
A = acc.to_numpy().astype(np.float64)
print(f'launch d={d:.2f} v_imp={v_imp:.3f} ({v_imp * L_U / T_U / 1000:.1f} km/s) v_esc={v_esc * L_U / T_U / 1000:.1f} km/s net_force={np.linalg.norm(PM * A.sum(0)):.2e} mean_|force|={PM * np.linalg.norm(A, axis=1).sum():.2e}', flush=True)

# ---- run ----
t_end = o.hours * 3600 / T_U; frame_dt = o.frame_s / T_U
fb = open(OUT / 'frames.bin', 'wb'); times = []; diag = open(OUT / 'diagnostics.csv', 'w'); diag.write('t_h,disk_moons,disk_iron_frac,impactor_in_disk,earth_mass,esc_mass,r95,planet_radius,L_total,com_offset\n')
m0.astype(np.uint8).tofile(OUT / 'mat.bin'); b0.astype(np.uint8).tofile(OUT / 'body.bin')
tcur, nf, ns = 0.0, 0, 0
MOON = .0123


def analyse(p, v):
    """Classify around the iron core: disk = bound with an equivalent circular orbit (a_eq = L^2 / GM) outside the planet's surface.
    Periapsis alone misses hot pressure-supported gas, which keeps its angular momentum as it settles into orbit."""
    cen = np.median(p[m0 == 1], axis=0)
    r0 = np.linalg.norm(p - cen, axis=1); vc = v[r0 < 1.0].mean(0)
    d = p - cen; w = v - vc; R = np.maximum(np.linalg.norm(d, axis=1), 1e-3)
    edges = np.linspace(.3, 3, 55); hist, _ = np.histogram(R, edges)
    shell = PM * hist / (4 / 3 * math.pi * (edges[1:] ** 3 - edges[:-1] ** 3))
    thin = np.where(shell < 1000 / RHO_U)[0]
    Rp = edges[thin[0]] if len(thin) else 3.0  # surface: first shell thinner than 1000 kg/m3
    Mp = PM * (R < Rp).sum()
    bound = .5 * (w ** 2).sum(1) - Mp / R < 0
    aeq = (np.cross(d, w) ** 2).sum(1) / Mp
    disk = bound & (aeq > Rp) & (R > .8 * Rp)
    return bound & ~disk, disk, ~bound, Rp, R


def conservation(p, v):
    """Total angular momentum and centre-of-mass offset: both must stay flat, or the forces are wrong."""
    com = p.mean(0)
    return np.linalg.norm(PM * np.cross(p - com, v - v.mean(0)).sum(0)), np.linalg.norm(com)


rec = np.dtype([('x', 'f4'), ('y', 'f4'), ('z', 'f4'), ('u', 'f4')])
t0 = time.time()
while tcur < t_end:
    dt = step(); tcur += dt; ns += 1
    if tcur >= nf * frame_dt:
        p = pos.to_numpy(); v = vel.to_numpy(); e = u.to_numpy()
        a = np.zeros(N, rec); a['x'], a['y'], a['z'] = p[:, 0], p[:, 1], p[:, 2]; a['u'] = e * E_U / 1000  # kJ/kg
        a.tofile(fb); fb.flush(); times.append(tcur * T_U); nf += 1
        pl, dk, es, Rp, R = analyse(p.astype(np.float64), v.astype(np.float64))
        Lt, com = conservation(p.astype(np.float64), v.astype(np.float64))
        dm = dk.sum() * PM
        fe = (m0[dk] == 1).mean() if dk.any() else 0; imp = (b0[dk] == 1).mean() if dk.any() else 0
        diag.write(f'{tcur * T_U / 3600:.3f},{dm / MOON:.3f},{fe:.3f},{imp:.3f},{pl.sum() * PM:.3f},{es.sum() * PM:.4f},{np.percentile(R, 95):.2f},{Rp:.2f},{Lt:.5f},{com:.4f}\n'); diag.flush()
        (OUT / 'frames.json').write_text(json.dumps({'n': N, 'pm_earth': PM, 'times_s': times, 'mat': 'mat.bin', 'body': 'body.bin', 'record': 'x y z f4 (R_earth), u f4 (kJ/kg)'}))
        if nf % 10 == 1:
            print(f't={tcur * T_U / 3600:.2f} h step {ns} dt={dt * T_U:.1f}s disk={dm / MOON:.2f} M_moon iron={fe:.2f} imp={imp:.2f} planet={pl.sum() * PM:.3f} esc={es.sum() * PM:.4f} Rp={Rp:.2f} L={Lt:.4f} com={com:.3f} {(time.time() - t0) / ns:.2f}s/step', flush=True)
    if o.steps and ns >= o.steps:
        break
fb.close(); diag.close()
print('DONE frames', nf, 'wall', round(time.time() - t0), 's', flush=True)
