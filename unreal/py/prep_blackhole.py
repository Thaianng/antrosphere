"""Sgr A* for the explorer: Data/blackhole.json from the research agent's tests/blackhole_model.json.

What M_Galaxy draws around the hole (all in galactocentric axes, lengths in GM/c²):
  * the accretion flow: the thin equatorial model of Gralla, Lupsasca & Marrone 2020 (Johnson-SU emissivity, Keplerian
    outside the ISCO, Cunningham plunge inside), added at each crossing of the disc plane along the lensed camera ray;
      - visible (default): its near-IR power law extrapolated to V (F_nu ∝ nu^-2, quiescent), so I_V ∝ g^(3-alpha) = g^5,
        normalised so that Earth would see M_V = +4.7 without extinction (research §A4; uncertain ×10);
      - "1.3 mm radio like the EHT": g^3, gamma = -0.85 (fitted to the 51.8 µas ring), false colour.
  * the nuclear star cluster's diffuse light: a table of the line-of-sight integral of the Nuker law (Schödel 2018,
    2.5e7 Msun, M/L_V = 2) against the camera's radius and the ray's direction;
  * the S-stars S2, S29, S38, S55 (GRAVITY 2022 elements) as lensed spheres.

This script also ports the shader's ray integrator to numpy and checks it against the agent's reference tracer
(py/blackhole/bh_tracer.py, copied from source/bh_dl): same image, ring diameter and asymmetry. Run: python py/prep_blackhole.py
"""
import json
import math
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tests/blackhole_model.json"
OUT = ROOT / "Antrosphere/Data/blackhole.json"
LUX_V0 = 2.54e-6           # lux of a V = 0 star (as py/prep_stars.py)
KM_PC = 3.0856775814913673e13

M = json.loads(SRC.read_text(encoding="utf-8"))
S = M["sgr_a_star"]
MASS = S["mass"]["value"]
R0_PC = S["distance_R0"]["value"]
MASS = MASS if MASS > 1e5 else MASS * 1e6
R0_PC = R0_PC if R0_PC > 100 else R0_PC * 1000
RG_KM = MASS * 1.476625
RG_PC = RG_KM / KM_PC
D_EARTH = R0_PC / RG_PC                       # Earth's distance in GM/c²
SPIN = np.array([0.906, -0.239, 0.351])       # disc angular momentum, galactocentric (research §E2, GRAVITY 2023 flares)
L_sky = S["spin_and_inclination"]["flare_angular_momentum_vector_sky"]["value"]
SKY2GAL = np.array(S["sky_to_galactic_matrix"]["value"])
SPIN = SKY2GAL @ np.array([L_sky["east"], L_sky["north"], L_sky["away"]])
SPIN /= np.linalg.norm(SPIN)

E_ISCO, L_ISCO, R_ISCO = math.sqrt(8 / 9), math.sqrt(12), 6.0
F_LATER = 1.5
MU, SIG = 2.0, 0.5


def johnson_su(r, gamma):
    x = r - MU
    return np.exp(-0.5 * (gamma + np.arcsinh(x / SIG)) ** 2) / np.sqrt(x * x + SIG * SIG)


def redshift(r, lam, b, s):
    """ν_obs/ν_em for an observer at infinity (multiply by the static camera's (1-2/r_cam)^-1/2)."""
    g = np.zeros_like(r)
    out = r >= R_ISCO
    g[out] = np.sqrt(1 - 3 / r[out]) / (1 - lam[out] * r[out] ** -1.5)
    ins = (~out) & (r > 2)
    ri = r[ins]
    ut = E_ISCO / (1 - 2 / ri)
    uphi = L_ISCO / ri ** 2
    ur = -np.sqrt(2 / (3 * R_ISCO)) * np.clip(R_ISCO / ri - 1, 0, None) ** 1.5
    pr = s[ins] * np.sqrt(np.clip(1 - b[ins] ** 2 * (1 - 2 / ri) / ri ** 2, 0, None)) / (1 - 2 / ri)
    g[ins] = 1 / (ut - lam[ins] * uphi - pr * ur)
    return g


def shader_trace(cam, rd, spin, gamma, gpow):
    """numpy port of the lens block in M_Galaxy (py/build_universe_assets.py): same steps, same crossing test.
    cam: camera position (M), rd: (N,3) unit ray directions. Returns flow sum Σ f g^p J (camera at infinity's g),
    captured flag, escape direction."""
    r0 = np.linalg.norm(cam)
    n = cam / r0
    ca = rd @ n
    pe = rd - ca[:, None] * n
    sa = np.linalg.norm(pe, axis=1)
    e2 = pe / sa[:, None]
    b = r0 * sa / math.sqrt(1 - 2 / r0)
    lam = -b * (np.cross(n, e2) @ spin)
    zn, ze = n @ spin, e2 @ spin
    u = np.full(len(rd), 1 / r0)
    w = np.where(ca >= 0, -1.0, 1.0) * np.sqrt(np.clip(1 / b ** 2 - u * u * (1 - 2 * u), 0, None))
    phi = np.zeros(len(rd))
    alive = np.ones(len(rd), bool)
    cap = np.zeros(len(rd), bool)
    phi_end = np.arctan2(sa, ca)
    flow = np.zeros(len(rd))
    ncross = np.zeros(len(rd))
    f = lambda x: 3 * x * x - x
    for _ in range(2000):
        if not alive.any():
            break
        h = np.clip(0.25 * np.maximum(u, 0.02) / np.maximum(np.abs(w), 0.02), 0.002, 0.03)
        k1u, k1w = w, f(u)
        k2u, k2w = w + 0.5 * h * k1w, f(u + 0.5 * h * k1u)
        k3u, k3w = w + 0.5 * h * k2w, f(u + 0.5 * h * k2u)
        k4u, k4w = w + h * k3w, f(u + h * k3u)
        un = u + h / 6 * (k1u + 2 * k2u + 2 * k3u + k4u)
        wn = w + h / 6 * (k1w + 2 * k2w + 2 * k3w + k4w)
        z0 = np.cos(phi) * zn + np.sin(phi) * ze
        z1 = np.cos(phi + h) * zn + np.sin(phi + h) * ze
        x = alive & (z0 * z1 <= 0) & (z0 != z1)
        if x.any():
            s = z0[x] / (z0[x] - z1[x])
            hh = h[x]
            h00, h10, h01, h11 = 2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2
            uc = h00 * u[x] + h10 * hh * w[x] + h01 * un[x] + h11 * hh * wn[x]
            ok = (uc > 1e-9) & (uc < 0.5)
            rc = 1 / np.where(ok, uc, 1)
            sgn = np.where(w[x] + s * (wn[x] - w[x]) > 0, 1.0, -1.0)
            g = redshift(rc, lam[x], b[x], sgn)
            add = np.where(ok & (g > 0), np.where(ncross[x] > 0, F_LATER, 1.0) * np.abs(g) ** gpow * johnson_su(rc, gamma), 0)
            flow[x] += add
            ncross[x] += 1
        c = alive & (un >= 0.5)
        cap |= c
        e = alive & ~c & (un <= 0)
        phi_end[e] = phi[e] + h[e] * u[e] / np.maximum(u[e] - un[e], 1e-12)
        alive &= ~(c | e)
        u = np.where(alive, un, u)
        w = np.where(alive, wn, w)
        phi = np.where(alive, phi + h, phi)
    cap |= alive
    d = np.cos(phi_end)[:, None] * n + np.sin(phi_end)[:, None] * e2
    return flow, cap, d


def screen(r0, e1, up, fov, npx):
    """Camera at r0·e1 looking at the hole; a pixel grid in impact parameter (M) like the reference tracer."""
    ax = np.linspace(-fov / 2, fov / 2, npx)
    A, B = np.meshgrid(ax, ax[::-1])
    right = np.cross(up, e1); right /= np.linalg.norm(right)
    up = np.cross(e1, right)
    bb = np.hypot(A, B).ravel() + 1e-9
    e2 = (A.ravel()[:, None] * right + B.ravel()[:, None] * up) / bb[:, None]
    sp = bb / r0 * math.sqrt(1 - 2 / r0)
    rd = -np.sqrt(1 - sp * sp)[:, None] * e1 + sp[:, None] * e2
    return rd, ax


def validate():
    sys.path.insert(0, str(ROOT / "py/blackhole"))
    import bh_tracer as T
    inc = math.radians(17)
    e1 = np.array([math.sin(inc), 0, math.cos(inc)])
    ref = T.trace_image(n=161, fov=24.0, incl_deg=17.0, gamma=-1.5)
    rd, ax = screen(1e6, e1, np.array([-math.cos(inc), 0, math.sin(inc)]), 24.0, 161)
    flow, cap, _ = shader_trace(1e6 * e1, rd, np.array([0, 0, 1.0]), -1.5, 3)
    img = flow.reshape(161, 161)
    a, b = T.ring_stats(ref["I"], ax), T.ring_stats(img, ax)
    rel = np.abs(img - ref["I"]).sum() / ref["I"].sum()
    print(f"check vs reference tracer (M87*, i 17°): d {b['d']:.3f} vs {a['d']:.3f} M, A {b['A']:.3f} vs {a['A']:.3f}, "
          f"bright PA {b['pa_bright_from_up_ccw']:.0f} vs {a['pa_bright_from_up_ccw']:.0f}, flux {img.sum() / ref['I'].sum():.4f}, "
          f"|Δ|/Σ {rel:.4f}")
    assert abs(b["d"] - a["d"]) < 0.1 and abs(b["A"] - a["A"]) < 0.02 and abs(img.sum() / ref["I"].sum() - 1) < 0.02
    return dict(d_M=round(b["d"], 3), d_ref=round(a["d"], 3), A=round(b["A"], 3), A_ref=round(a["A"], 3),
                flux_ratio=round(img.sum() / ref["I"].sum(), 4), pixel_l1=round(rel, 4))


def calibrate():
    """Earth's view: the flow's flux → amplitude. Returns per-mode amplitude, peak and typical luminance."""
    sun = np.array([-8.275, 0, 0.0208]); e1 = sun / np.linalg.norm(sun)
    npx, fov = 241, 30.0
    rd, ax = screen(1e7, e1, np.array([0, 0, 1.0]), fov, npx)
    dA = (ax[1] - ax[0]) ** 2
    out = {}
    for mode, gamma, gpow in (("visible", -0.85, 5.0), ("eht", -0.85, 3.0)):
        flow, cap, _ = shader_trace(1e7 * e1, rd, SPIN, gamma, gpow)
        img = flow.reshape(npx, npx)
        tot = img.sum() * dA                              # ∫ S d²b  (M²)
        if mode == "visible":
            mv = 4.7
            E = LUX_V0 * 10 ** (-0.4 * (mv + 5 * math.log10(R0_PC / 10)))
            amp = E * D_EARTH ** 2 / tot                  # cd/m² per unit S
            lum = img * amp
            lit = lum[lum > 0.01 * lum.max()]
            out[mode] = dict(amp=amp, peak=float(lum.max()), typical=float(np.median(lit)), M_V=mv,
                             colour=S["optical_glow_colour"]["value"]["alpha_-2"])
            print(f"visible glow: M_V {mv} from Earth → peak {lum.max():.3g} cd/m², median of the lit area {np.median(lit):.3g} "
                  f"(agent's estimate 2.6e5–1e6 for R_em 10–5 r_g)")
        else:
            import bh_tracer as T
            st = T.ring_stats(img, ax)
            out[mode] = dict(peak=float(img.max()), d_M=float(st["d"]), A=float(st["A"]))
            print(f"EHT mode from Earth: ring d {st['d']:.2f} M = {st['d'] * 5.126:.1f} µas unblurred, A {st['A']:.2f}, "
                  f"bright PA(screen) {st['pa_bright_from_up_ccw']:.0f}")
    return out


def nsc_table():
    D = M["nuclear_star_cluster"]["density_profile"]["value"]
    rb, gm, be, al, rho_b = D["r_b_pc"], D["gamma"], D["beta"], D["alpha"], D["rho_rb_Msun_pc3_for_M2.5e7"]
    ml = 2.0
    soft = 1e-3

    def j(r):
        r = np.sqrt(r * r + soft * soft)
        x = r / rb
        return rho_b * 2 ** ((be - gm) / al) * x ** -gm * (1 + x ** al) ** ((gm - be) / al) / ml   # Lsun,V / pc³

    Rs = np.geomspace(1e-3, 100.0, 21)
    Cs = np.linspace(-1, 1, 33)
    s = np.concatenate([[0], np.geomspace(1e-5, 300.0, 3000)])
    ds = np.diff(s); sm = 0.5 * (s[1:] + s[:-1])
    L = np.zeros((len(Rs), len(Cs)))
    for i, r in enumerate(Rs):
        for k, c in enumerate(Cs):
            # ray from radius r in direction with cos c to the outward radial: |p|² = r² + s² + 2 r s c
            rr = np.sqrt(np.maximum(r * r + sm * sm + 2 * r * sm * c, 0))
            sig = (j(rr) * ds).sum()                     # Lsun / pc²
            L[i, k] = 10.8e4 * 10 ** (-0.4 * (4.81 + 21.572)) * sig
    # check against the agent's table (NSC only): towards the hole is c = -1
    ref = M["nuclear_star_cluster"]["sky_seen_from_inside"]["value"]
    for key, r in (("r0.01pc_NSC_only", 0.01), ("r0.1pc_NSC_only", 0.1), ("r1.0pc_NSC_only", 1.0), ("r4.2pc_NSC_only", 4.2)):
        rr = np.sqrt(r * r + sm * sm)
        lt = lambda c: 10.8e4 * 10 ** (-0.4 * 26.382) * (j(np.sqrt(np.maximum(r * r + sm * sm + 2 * r * sm * c, 0))) * ds).sum()
        cg = np.linspace(-1, 1, 401)
        mean = np.mean([lt(c) for c in cg])
        print(f"NSC sky at {r} pc: towards {lt(-1):.3g} (agent {ref[key]['luminance_towards_hole_cd_m2']:.3g}), "
              f"away {lt(1):.3g} ({ref[key]['luminance_away_cd_m2']:.3g}), mean {mean:.3g} ({ref[key]['mean_luminance_cd_m2']:.3g}) cd/m²")
    return dict(r_pc=[float(f"{v:.5g}") for v in Rs], cos=Cs.tolist(), cd_m2=[[float(f"{v:.4g}") for v in row] for row in L],
                colour=M["nuclear_star_cluster"]["intrinsic_colour"]["value"]["linear_srgb"], soft_pc=soft, M_over_L_V=ml)


def stars():
    out = []
    for sid in ("S2", "S29", "S38", "S55"):
        st = M["s_stars"][sid]
        v = lambda k: st[k]["value"] if isinstance(st[k], dict) else st[k]
        mv = v("M_V")
        if sid == "S2":
            mv = -3.6      # research §A6: K-based −4.0 and luminosity-based −3.3
        icd = LUX_V0 * 10 ** (-0.4 * mv) * (10 * KM_PC * 1e3) ** 2     # luminous intensity, cd
        out.append(dict(id=sid, a_arcsec=v("a"), e=v("e"), i=v("i"), Omega=v("Omega"), omega=v("omega"), t_peri=v("t_peri"),
                        period_yr=v("period"), M_V=mv, intensity_cd=float(f"{icd:.4g}"), rgb=v("colour_linear_srgb"), Teff=v("Teff")))
    return out


def main():
    t0 = time.time()
    check = validate()
    cal = calibrate()
    nsc = nsc_table()
    out = {"_doc": "Generated by py/prep_blackhole.py from tests/blackhole_model.json (research: tests/blackhole_research.md).",
           "mass_msun": MASS, "R0_pc": R0_PC, "rg_km": RG_KM, "spin_galactic": [round(x, 5) for x in SPIN],
           "sky_to_galactic": SKY2GAL.tolist(),
           "flow": {"gamma": -0.85, "mu": MU, "sigma": SIG, "f_later": F_LATER, "visible": cal["visible"], "eht": cal["eht"],
                    "check_vs_reference": check,
                    "_doc": "visible: I = amp·Σ f g^5 J cd/m², colour linear sRGB Y=1, F_nu ∝ nu^-2 extrapolated from 2.2 µm "
                            "(uncertain ×10); eht: Σ f g^3 J / peak, false colour"},
           "nsc": nsc, "stars": stars()}
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({time.time() - t0:.0f} s)")


if __name__ == "__main__":
    main()
