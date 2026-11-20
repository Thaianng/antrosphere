"""Kerr null geodesics for the explorer (numpy reference of the Kerr branch of M_Galaxy's lens; M = 1, spin a along +z).

Boyer–Lindquist, p_t = −E, p_φ = L, Carter constant K = Q + (L − aE)² (from the θ side: p_θ² + (L − aE sin²θ)²/sin²θ),
affine λ, first order in (r, θ, φ, p_r, p_θ); see deriv() for the cancellation-free ṗ_r.
The camera is a ZAMO at its BL position; its local frame is the orthonormalised BL–Cartesian tangent basis
(x, y, z) = (√(r²+a²) sinθ cosφ, √(r²+a²) sinθ sinφ, r cosθ). The physical photon arrives along −rd with unit local
energy, so E = α + ωL and the redshift of any emitter is g = 1/(−p·u). Traced backwards in λ with a step that bounds the
angular change; rays end in the horizon (r < r₊ + 0.01) or escape (r > R_esc), where the weak-field bend still left to
infinity, 2(1 − cos ψ)/b, is added.
"""
import math

import numpy as np


def horizon(a):
    return 1 + math.sqrt(max(1 - a * a, 0))


def isco(a):
    z1 = 1 + (1 - a * a) ** (1 / 3) * ((1 + a) ** (1 / 3) + (1 - a) ** (1 / 3))
    z2 = math.sqrt(3 * a * a + z1 * z1)
    return 3 + z2 - math.sqrt((3 - z1) * (3 + z1 + 2 * z2))


def isco_EL(a):
    r = isco(a)
    d = r ** 0.75 * math.sqrt(r ** 1.5 - 3 * r ** 0.5 + 2 * a)
    return (r ** 1.5 - 2 * r ** 0.5 + a) / d, (r * r - 2 * a * r ** 0.5 + a * a) / d, r


def bl_from_cart(X, a):
    x, y, z = X[..., 0], X[..., 1], X[..., 2]
    R2 = x * x + y * y + z * z
    r = np.sqrt(0.5 * ((R2 - a * a) + np.sqrt((R2 - a * a) ** 2 + 4 * a * a * z * z)))
    th = np.arccos(np.clip(z / r, -1, 1))
    ph = np.arctan2(y, x)
    return r, th, ph


def frame(r, th, ph, a):
    q = np.sqrt(r * r + a * a)
    st, ct, sp, cp = np.sin(th), np.cos(th), np.sin(ph), np.cos(ph)
    er = np.stack([r / q * st * cp, r / q * st * sp, ct], -1)
    et = np.stack([q * ct * cp, q * ct * sp, -r * st], -1)
    ep = np.stack([-sp, cp, 0 * sp], -1)
    n = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
    return n(er), n(et), ep


def deriv(r, th, pr, pt, E, L, K, a):
    """Affine λ: ṙ = Δp_r/Σ, θ̇ = p_θ/Σ, φ̇ = [a(2rE − aL)/Δ + L/sin²θ]/Σ, ṗ_θ = [L² cosθ/sin³θ − a²E² sinθ cosθ]/Σ and
    ṗ_r = −[P·N/Δ² − (r − 1)K/Δ]/Σ with N = 2E(r² − a²) − 2(r − 1)aL: the textbook ∂_r(P²/Δ) − Δ'p_r² cancels terms of
    size r² at large r (useless in float32); substituting the null constraint Δp_r² = P²/Δ − K leaves only O(1) terms."""
    sn = np.sin(th)
    st = np.maximum(np.abs(sn), 1e-7) * np.where(sn < 0, -1, 1)
    ct = np.cos(th)
    S = r * r + a * a * ct * ct
    D = r * r - 2 * r + a * a
    P = E * (r * r + a * a) - a * L
    Nn = 2 * E * (r * r - a * a) - 2 * (r - 1) * a * L
    dr = D * pr / S
    dth = pt / S
    dph = (a * (2 * r * E - a * L) / D + np.where(L == 0, 0.0, L / (st * st))) / S
    dpr = -(P * Nn / (D * D) - (r - 1) * K / D) / S
    dpt = (np.where(L == 0, 0.0, L * L * ct / (st * st * st)) - a * a * E * E * st * ct) / S
    return dr, dth, dph, dpr, dpt


def init(cam, rd, a, dtype=np.float64):
    """Camera (ZAMO) at cam (BH frame, z = spin), rays rd → Mino state (r, r', θ, θ', φ), E, L, K."""
    r, th, ph = bl_from_cart(cam, a)
    er, et, ep = frame(r, th, ph, a)
    n = -rd
    nr, nt, nph = n @ er, n @ et, n @ ep
    S = r * r + a * a * math.cos(th) ** 2
    D = r * r - 2 * r + a * a
    A = (r * r + a * a) ** 2 - a * a * D * math.sin(th) ** 2
    alpha, omega = math.sqrt(S * D / A), 2 * a * r / A
    L = math.sin(th) * math.sqrt(A / S) * nph
    # rays (almost) over the pole: L → 0 exactly, so the ray crosses the axis smoothly (θ < 0 ≡ (−θ, φ + π)) instead of
    # bouncing off the stiff L²/sin²θ barrier; the direction moves by < 0.01°
    L = np.where(np.abs(L) < 3e-3, 0.0, L)
    E = alpha + omega * L
    pr = math.sqrt(S / D) * nr
    pt = math.sqrt(S) * nt
    s2 = math.sin(th) ** 2
    K = pt * pt + (L - a * E * s2) ** 2 / s2      # Carter K = Q + (L − aE)², from the θ side (no cancellation)
    N = len(rd)
    c = lambda x: np.asarray(x, dtype)
    return c(np.full(N, r)), c(pr), c(np.full(N, th)), c(pt), c(np.full(N, ph)), c(E), c(L), c(K)


def disc_light(rc, ptc, g, a, disc):
    """The cinematic thin disc (py/blackhole/thin_disc.py) where a ray crosses the equator: opacity α (taper at the outer
    edge) and the light it sends to the camera, linear-sRGB cd/m² — a blackbody at g·T_eff(r) with Chandrasekhar limb
    darkening, μ = |p_θ̂|/E_fluid = |p_θ|·g/r."""
    ri, rmax, Fq, Tstar, rout, taper, lt0, lt1, logL, rgb = (disc[k] for k in ("r_isco", "r_max", "F_quarter", "T_star", "r_out",
                                                                               "taper", "logT0", "logT1", "logL", "rgb"))
    x = np.log(np.maximum(rc, ri) / ri) / np.log(rmax / ri) * (len(Fq) - 1)
    T = Tstar * np.interp(x, np.arange(len(Fq)), Fq)
    lt = np.log10(np.maximum(g * T, 1.0))
    xt = (lt - lt0) / (lt1 - lt0) * (len(logL) - 1)
    L = 10 ** np.interp(xt, np.arange(len(logL)), logL) * np.where(lt < lt0, 0.0, 1.0)
    col = np.stack([np.interp(xt, np.arange(len(logL)), np.array(rgb)[:, k]) for k in range(3)], -1)
    mu = np.clip(np.abs(ptc) * g / rc, 0, 1)
    t = np.clip((rout - rc) / (taper * rout), 0, 1)
    alpha = np.where((rc >= ri) & (g > 0), t * t * (3 - 2 * t), 0.0)
    return alpha, (L * (1 + 2.06 * mu) / 2.373)[:, None] * col


def trace(cam, rd, a, kappa=0.02, r_esc=None, flow=None, max_steps=4000, dtype=np.float64, disc=None):
    """Returns escape direction (N,3), captured mask, flow sum (if flow = (gamma, mu, sigma, f_later, gpow)).
    dtype=np.float32 emulates the shader's precision. With disc (a dict, see disc_light) the flow sum is instead the
    (N,3) light of the opaque thin disc, and the captured mask also marks rays the disc blocks (transmission < 1e-3);
    trace.last_trans holds each ray's remaining transmission."""
    r, pr, th, pt, ph, E, L, K = init(cam, rd, a, dtype)
    a = dtype(a)
    rp = dtype(horizon(a))
    r_esc = dtype(r_esc or max(1000.0, 1.5 * float(r[0])))
    N = len(rd)
    alive = np.ones(N, bool)
    cap = np.zeros(N, bool)
    out = np.zeros((N, 3))
    fs = np.zeros(N)
    nc = np.zeros(N)
    if flow:
        gam, mu, sig, fl, gp = flow
    if flow or disc:
        EI, LI, RI = isco_EL(float(a))
    if disc:
        fs = np.zeros((N, 3))
        trans = np.ones(N)

    def f(r, th, pr, pt):
        return deriv(r, th, pr, pt, E, L, K, a)

    for _ in range(max_steps):
        if not alive.any():
            break
        k1 = f(r, th, pr, pt)
        # bounds: r changes ≤ κ·min(r, 4(r − r₊)), θ and φ by ≤ κ rad, and θ by ≤ 3κ·|sin θ| when L ≠ 0 — rays that skim
        # the spin axis (small L ≠ 0) meet a stiff L²/sin³θ barrier at θ ~ |L|/√K, which a fixed Δθ steps across and blows
        # up; L = 0 rays cross the axis smoothly and keep the plain bound
        h = -dtype(kappa) / np.maximum.reduce([np.abs(k1[0]) / np.minimum(r, np.maximum(r - rp, dtype(1e-6)) * 4),
                                               np.abs(k1[1]), np.abs(k1[2]),
                                               np.where(L == 0, 0, np.abs(k1[1]) / (3 * np.maximum(np.abs(np.sin(th)), 1e-7))), np.full(N, 1e-9, dtype)])
        h = np.where(alive, h, 0).astype(dtype)
        k2 = f(r + 0.5 * h * k1[0], th + 0.5 * h * k1[1], pr + 0.5 * h * k1[3], pt + 0.5 * h * k1[4])
        k3 = f(r + 0.5 * h * k2[0], th + 0.5 * h * k2[1], pr + 0.5 * h * k2[3], pt + 0.5 * h * k2[4])
        k4 = f(r + h * k3[0], th + h * k3[1], pr + h * k3[3], pt + h * k3[4])
        st = [r, th, ph, pr, pt]
        nw = [v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) for i, v in enumerate(st)]
        if disc:
            c0, c1 = np.cos(th), np.cos(nw[1])
            x = alive & (c0 * c1 <= 0) & (c0 != c1)
            if x.any():
                s = c0[x] / (c0[x] - c1[x])
                rc = (r[x] + s * (nw[0][x] - r[x])).astype(float)
                prc = (pr[x] + s * (nw[3][x] - pr[x])).astype(float)
                ptc = (pt[x] + s * (nw[4][x] - pt[x])).astype(float)
                g = redshift(rc, prc, E[x].astype(float), L[x].astype(float), float(a), EI, LI, RI)
                al, Ld = disc_light(rc, ptc, g, float(a), disc)
                al = np.where(rc > rp, al, 0.0)
                fs[x] += (trans[x] * al)[:, None] * Ld
                trans[x] *= 1 - al
        if flow:
            c0, c1 = np.cos(th), np.cos(nw[1])
            x = alive & (c0 * c1 <= 0) & (c0 != c1)
            if x.any():
                s = c0[x] / (c0[x] - c1[x])
                rc = r[x] + s * (nw[0][x] - r[x])
                prc = pr[x] + s * (nw[3][x] - pr[x])
                g = redshift(rc.astype(float), prc.astype(float), E[x].astype(float), L[x].astype(float), float(a), EI, LI, RI)
                ok = (rc > rp) & (g > 0)
                J = johnson_su(rc.astype(float), gam, mu, sig)
                fs[x] += np.where(ok, np.where(nc[x] > 0, fl, 1.0) * np.abs(g) ** gp * J, 0)
                nc[x] += 1
        r, th, ph, pr, pt = (np.where(alive, v, w) for v, w in zip(nw, st))
        c = alive & ((r < rp + 0.01) | ((trans < 1e-3) if disc else False))
        cap |= c
        alive &= ~c
        e = alive & (r > r_esc)
        if e.any():
            out[e] = escape_dir(*(np.asarray(v[e], float) for v in (r, th, ph, pr, pt, E, L, K)), float(a))
            alive &= ~e
    cap |= alive
    if disc:
        trace.last_trans = trans
    return out, cap, fs


def escape_dir(r, th, ph, pr, pt, E, L, K, a):
    dr, dth, dph, _, _ = deriv(r, th, pr, pt, E, L, K, a)
    dr, dth, dph = -dr, -dth, -dph                     # travel direction of the backward trace
    q = np.sqrt(r * r + a * a)
    st, ct, sp, cp = np.sin(th), np.cos(th), np.sin(ph), np.cos(ph)
    X = np.stack([q * st * cp, q * st * sp, r * ct], -1)
    V = np.stack([r / q * dr * st * cp + q * (ct * dth * cp - st * sp * dph),
                  r / q * dr * st * sp + q * (ct * dth * sp + st * cp * dph),
                  dr * ct - r * st * dth], -1)
    V /= np.linalg.norm(V, axis=-1, keepdims=True)
    R = np.linalg.norm(X, axis=-1, keepdims=True)
    xh = X / R
    cpsi = np.sum(V * xh, -1, keepdims=True)
    b = R * np.sqrt(np.maximum(1 - cpsi * cpsi, 1e-30))
    d = 2 * (1 - cpsi) / b
    t = -(xh - cpsi * V)
    tn = np.linalg.norm(t, axis=-1, keepdims=True)
    t = np.where(tn > 1e-12, t / np.maximum(tn, 1e-30), 0)
    return np.cos(d) * V + np.sin(d) * t


def johnson_su(r, gam, mu, sig):
    x = (r - mu) / sig
    return np.exp(-0.5 * (gam + np.arcsinh(x)) ** 2) / (sig * np.sqrt(x * x + 1))


def redshift(r, pr, E, L, a, EI, LI, RI):
    """g = 1/(−p·u): Keplerian prograde circular orbits outside the ISCO, Cunningham plunge (ISCO E, L) inside."""
    g = np.zeros_like(r)
    o = r >= RI
    ro = r[o]
    Lo, Eo = L[o], E[o]
    ut = (ro ** 1.5 + a) / (ro ** 0.75 * np.sqrt(ro ** 1.5 - 3 * ro ** 0.5 + 2 * a))
    Om = 1 / (ro ** 1.5 + a)
    g[o] = 1 / (ut * (Eo - Om * Lo))
    i = ~o & (r > horizon(a))
    ri = r[i]
    Li, Ei = L[i], E[i]
    D = ri * ri - 2 * ri + a * a
    Pm = EI * (ri * ri + a * a) - a * LI
    Rm = np.maximum(Pm * Pm - D * (ri * ri + (LI - a * EI) ** 2), 0)
    ur = -np.sqrt(Rm) / (ri * ri)
    ut_ = ((ri * ri + a * a) / D * Pm - a * (a * EI - LI)) / (ri * ri)
    uph = (a / D * Pm - (a * EI - LI)) / (ri * ri)
    g[i] = 1 / (Ei * ut_ - pr[i] * ur - Li * uph)
    return g


def bardeen(a, inc_deg, n=4000):
    """Critical curve (observer at infinity): screen (α, β) in M; α = −ξ/sin θo, prograde photons (ξ > 0) at α < 0."""
    r1 = 2 * (1 + math.cos(2 / 3 * math.acos(-a)))
    r2 = 2 * (1 + math.cos(2 / 3 * math.acos(a)))
    rr = np.linspace(r1, r2, n)
    xi = -(rr ** 3 - 3 * rr ** 2 + a * a * rr + a * a) / (a * (rr - 1))
    eta = rr ** 3 * (4 * a * a - rr * (rr - 3) ** 2) / (a * a * (rr - 1) ** 2)
    to = math.radians(inc_deg)
    b2 = eta + a * a * math.cos(to) ** 2 - xi ** 2 / math.tan(to) ** 2
    ok = b2 >= 0
    return -xi[ok] / math.sin(to), np.sqrt(b2[ok])
