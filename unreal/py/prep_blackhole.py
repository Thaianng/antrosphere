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


SPINS = (0.0, 0.5, 0.94)      # Sgr A*'s spin is unmeasured; the EHT's passing GRMHD models have a* = 0.5 or 0.94
THETA_G_UAS = 5.12572
EHT_D_UAS = 51.8              # EHT 2017 ring diameter (Paper I Table 1), after a 20 µas FWHM blur


def bh_frame(ez=SPIN):
    """The shader's hole frame: z = disc axis, x = normalize(z × ẑ_gal) (or × x̂ near the pole), y = z × x."""
    ex = np.cross(ez, [0, 0, 1.0]) if abs(ez[2]) < 0.9 else np.cross(ez, [1.0, 0, 0])
    ex /= np.linalg.norm(ex)
    return ex, np.cross(ez, ex), ez


def earth_image(a, gamma, gpow, npx=121, fov=30.0, axis=SPIN, e1=None, up=(0, 0, 1.0)):
    """The flow from Earth's direction (camera at 1e5 M), Σ f g^p J per pixel on an impact-parameter grid.
    e1: unit vector from the hole to Earth (default Sgr A*'s), up: the image's up (default galactic north)."""
    sys.path.insert(0, str(ROOT / "py/blackhole"))
    import kerr as K
    if e1 is None:
        sun = np.array([-8.275, 0, 0.0208]); e1 = sun / np.linalg.norm(sun)
    r0 = 1e5
    rd, ax = screen(r0, e1, np.array(up, float), fov, npx)
    if a == 0:
        flow, _, _ = shader_trace(r0 * e1, rd, axis, gamma, gpow)
        flow = flow * (1 - 2 / r0) ** (-gpow / 2)            # the Kerr branch's g includes the camera's own blueshift
    else:
        ex, ey, ez = bh_frame(axis)
        Mx = np.stack([ex, ey, ez])
        _, _, flow = K.trace(Mx @ (r0 * e1), rd @ Mx.T, a, kappa=0.02, flow=(gamma, K.horizon(a), SIG, F_LATER, gpow))
    return flow.reshape(npx, npx), ax


def calibrate():
    """Per spin: fit γ so that the 20 µas-blurred 230 GHz ring seen from Earth is 51.8 µas (as the agent did at a = 0,
    i = 30°; here at Earth's own view of the GRAVITY disc axis, i ≈ 25°), then normalise the visible glow to M_V +4.7."""
    sys.path.insert(0, str(ROOT / "py/blackhole"))
    import bh_tracer as T
    out = []
    target = EHT_D_UAS / THETA_G_UAS
    for a in SPINS:
        lo, hi = -2.5, 0.5
        for _ in range(9):
            g = 0.5 * (lo + hi)
            img, ax = earth_image(a, g, 3.0)
            px = ax[1] - ax[0]
            d = T.ring_stats(T.gaussian_blur(img, 20.0 / THETA_G_UAS / px), ax)["d"]
            if d > target:
                lo = g
            else:
                hi = g
        gamma = 0.5 * (lo + hi)
        img, ax = earth_image(a, gamma, 3.0)
        px = ax[1] - ax[0]
        raw, blur = T.ring_stats(img, ax), T.ring_stats(T.gaussian_blur(img, 20.0 / THETA_G_UAS / px), ax)
        vis, _ = earth_image(a, gamma, 5.0)
        mv = 4.7
        E = LUX_V0 * 10 ** (-0.4 * (mv + 5 * math.log10(R0_PC / 10)))
        amp = E * D_EARTH ** 2 / (vis.sum() * px * px)
        lum = vis * amp
        lit = lum[lum > 0.01 * lum.max()]
        out.append(dict(spin=a, gamma=round(gamma, 4), amp=float(f"{amp:.6g}"), typical=float(f"{np.median(lit):.4g}"),
                        peak_visible=float(f"{lum.max():.4g}"), eht_peak=float(f"{img.max():.6g}"),
                        ring_d_uas=round(raw["d"] * THETA_G_UAS, 2), ring_d_blurred_uas=round(blur["d"] * THETA_G_UAS, 2),
                        A=round(raw["A"], 3), A_blurred=round(blur["A"], 3), width_blurred_uas=round(blur["w"] * THETA_G_UAS, 1),
                        bright_pa_deg=round((301.40 + blur["pa_bright_from_up_ccw"]) % 360, 1)))
        o = out[-1]
        print(f"a* {a}: γ {o['gamma']}, ring {o['ring_d_uas']} µas ({o['ring_d_blurred_uas']} blurred; EHT 51.8 ± 2.3), "
              f"A {o['A_blurred']} (EHT 0.04–0.3), width {o['width_blurred_uas']} µas, bright PA {o['bright_pa_deg']}°, "
              f"visible median {o['typical']:.3g} cd/m², peak {o['peak_visible']:.3g}")
    return out


def nsc_table(stars):
    D = M["nuclear_star_cluster"]["density_profile"]["value"]
    rb, gm, be, al, rho_b = D["r_b_pc"], D["gamma"], D["beta"], D["alpha"], D["rho_rb_Msun_pc3_for_M2.5e7"]
    ml = 2.0
    soft = 1e-3

    def j(r):
        r = np.sqrt(r * r + soft * soft)
        x = r / rb
        return rho_b * 2 ** ((be - gm) / al) * x ** -gm * (1 + x ** al) ** ((gm - be) / al) / ml   # Lsun,V / pc³

    edges, frac = old_star_fraction([o for o in stars if "old" in o["population"] or "AGB" in o["population"]], j)
    j0 = j

    def j(r):
        k = np.clip(np.searchsorted(edges, r, side="right") - 1, 0, len(frac) - 1)
        return j0(r) * np.where(r < edges[-1], 1 - frac[k], 1.0)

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
    # captured rays see only the column between the camera and the hole
    F = np.array([10.8e4 * 10 ** (-0.4 * (4.81 + 21.572)) * (j(0.5 * (q[1:] + q[:-1])) * np.diff(q)).sum()
                  for q in (np.concatenate([[0], np.geomspace(1e-7, r, 2000)]) for r in Rs)])
    print("NSC column in front of the hole:", ", ".join(f"{r:.3g} pc {f:.3g}" for r, f in zip(Rs[::5], F[::5])), "cd/m²")
    # check against the agent's table (NSC only, before the catalogued old stars are taken out): towards the hole is c = -1
    j = j0
    ref = M["nuclear_star_cluster"]["sky_seen_from_inside"]["value"]
    for key, r in (("r0.01pc_NSC_only", 0.01), ("r0.1pc_NSC_only", 0.1), ("r1.0pc_NSC_only", 1.0), ("r4.2pc_NSC_only", 4.2)):
        rr = np.sqrt(r * r + sm * sm)
        lt = lambda c: 10.8e4 * 10 ** (-0.4 * 26.382) * (j(np.sqrt(np.maximum(r * r + sm * sm + 2 * r * sm * c, 0))) * ds).sum()
        cg = np.linspace(-1, 1, 401)
        mean = np.mean([lt(c) for c in cg])
        print(f"NSC sky at {r} pc: towards {lt(-1):.3g} (agent {ref[key]['luminance_towards_hole_cd_m2']:.3g}), "
              f"away {lt(1):.3g} ({ref[key]['luminance_away_cd_m2']:.3g}), mean {mean:.3g} ({ref[key]['mean_luminance_cd_m2']:.3g}) cd/m²")
    return dict(r_pc=[float(f"{v:.5g}") for v in Rs], cos=Cs.tolist(), cd_m2=[[float(f"{v:.4g}") for v in row] for row in L],
                front_cd_m2=[float(f"{v:.4g}") for v in F],
                old_stars_removed={"edges_pc": edges.tolist(), "fraction": [round(float(x), 4) for x in frac]},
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


GC_JSON = ROOT / "tests/gc_stars_m87.json"      # research: tests/gc_stars_m87_research.md
NSC_EPOCH = 2010.0                              # orbit positions are at 2010.0; the astrometry is from 2004–2010
YR_S = 3.15576e7
L_SUN_W, SIGMA_SB = 3.828e26, 5.670374e-8


def nsc_stars():
    """The nuclear cluster's bright stars (the 300 brightest in intrinsic V within 1 pc, less those drawn from their own
    orbits in stars()): position (M) at NSC_EPOCH, velocity (M/yr), luminous intensity (cd), colour, radius (M) from L_bol
    and Teff. Stars with a full orbit (von Fellenberg+2022) are propagated as Kepler orbits about Sgr A* (C++), the rest
    move in straight lines. z (along the line of sight) is measured for 53 stars and a labelled statistical draw for
    the others; ~3/4 of the M_V are unverified (derived from M_K with an inferred type, ±0.7–0.8 mag)."""
    G = json.loads(GC_JSON.read_text(encoding="utf-8"))["gc_nuclear_cluster_stars"]
    own = {k for k in M["s_stars"] if not k.startswith("_")}
    out = []
    for s in G["stars"]:
        if own & set(s["names"]):
            continue
        p = np.array(s["position_galactic_pc"]["value"]) / RG_PC
        vv = s.get("velocity", {}).get("value", {})
        v_sky = np.array([vv.get(k) or 0.0 for k in ("v_east_kms", "v_north_kms", "v_away_kms")])   # unknown: 0
        v = SKY2GAL @ v_sky * YR_S / RG_KM
        zsrc = s["z_away"]["source"] if "z_away" in s else "statistical"
        z = ("orbit" if zsrc.startswith("full orbit") else "disk model" if zsrc.startswith("Paumard") else
             "on the disk (assumed)" if zsrc.startswith("ASSUMED") else "statistical")
        mv = s["M_V"]["value"]
        icd = LUX_V0 * 10 ** (-0.4 * mv) * (10 * KM_PC * 1e3) ** 2
        T, Lb = s["Teff"]["value"], s["L_bol"]["value"]
        rad = math.sqrt(Lb * L_SUN_W / (4 * math.pi * SIGMA_SB * T ** 4)) / 1e3 / RG_KM
        name = next((n for n in s["names"] if n.lower().startswith("irs")), s["names"][0])
        if name.lower().startswith("irs"):
            name = "IRS " + name[3:].strip()          # irs16NE → IRS 16NE
        out.append(dict(name=name, population=s["population"], pos_m=[round(x, 1) for x in p],
                        vel_m_yr=[float(f"{x:.6g}") for x in v], kepler=z == "orbit", z=z, M_V=round(mv, 3),
                        M_V_trust=s["M_V"]["trust"], intensity_cd=float(f"{icd:.4g}"), rgb=s["linear_srgb_Y1"]["value"],
                        Teff=T, radius_m=float(f"{rad:.4g}")))
    old = [o for o in out if "old" in o["population"] or "AGB" in o["population"]]
    print(f"NSC stars: {len(out)} (of {len(G['stars'])}; {sum(o['kepler'] for o in out)} on Kepler orbits, "
          f"{sum(o['z'] == 'statistical' for o in out)} with a statistical z, {len(old)} old), "
          f"brightest {out[0]['name']} M_V {out[0]['M_V']}, radius {max(o['radius_m'] for o in out):.3g} M max")
    return out


def old_star_fraction(stars, j):
    """The old stars drawn individually are part of the smooth Nuker light (M/L_V = 2): the share they take in
    projected shells, from the catalogue (0 beyond its 25.5″ edge). The smooth density is lowered by it (as a function
    of r ≈ R), so their light is not counted twice. The young stars are extra light (not in the M/L)."""
    edges = np.array([0.0, 0.05, 0.1, 0.25, 0.5, 1.02])
    zz = np.concatenate([[0], np.geomspace(1e-5, 300.0, 3000)])
    dz, zm = np.diff(zz), 0.5 * (zz[1:] + zz[:-1])
    Rg = np.geomspace(1e-4, 1.02, 400)
    sig = np.array([2 * (j(np.sqrt(R * R + zm * zm)) * dz).sum() for R in Rg])        # Lsun / pc² (both sides)
    cum = np.concatenate([[0], np.cumsum(np.diff(Rg) * 2 * np.pi * 0.5 * (Rg[1:] * sig[1:] + Rg[:-1] * sig[:-1]))])
    Lcyl = lambda R: np.interp(R, Rg, cum)
    R_old = np.array([math.hypot(*(SKY2GAL.T @ (np.array(o["pos_m"]) * RG_PC))[:2]) for o in stars])
    L_old = np.array([10 ** (-0.4 * (o["M_V"] - 4.81)) for o in stars])
    f = []
    for a, b in zip(edges[:-1], edges[1:]):
        Lc = L_old[(R_old >= a) & (R_old < b)].sum()
        f.append(min(Lc / max(Lcyl(b) - Lcyl(a), 1e-30), 0.9))
    print("old catalogued stars' share of the smooth light by projected shell:",
          ", ".join(f"{a:g}–{b:g} pc {x:.1%}" for a, b, x in zip(edges[:-1], edges[1:], f)))
    return edges, np.array(f)


# ---------------------------------------------------------------------------------------------------------------- M87*
# tests/gc_stars_m87.json "m87" (research: tests/gc_stars_m87_research.md): position, mass, disc axis, the nucleus's
# optical flux and slope, the host galaxy's V emissivity.
M87_RING_UAS = 42.0           # EHT 2017 (M87 Paper I): 42 ± 3 µas after the 20 µas blur; 2018: 43.3
M87_AV = 3.1 * 0.023          # Galactic extinction towards M87, E(B−V) = 0.023 (SFD98, as the research uses)


def m87():
    G = json.loads(GC_JSON.read_text(encoding="utf-8"))["m87"]
    v = lambda o: o["value"] if isinstance(o, dict) and "value" in o else o
    mass = v(G["mass_recommendation"])
    d_pc = v(G["position"]["distance"]) * 1e6
    rg_km = mass * 1.476625
    rg_pc = rg_km / KM_PC
    theta_g = rg_pc / d_pc * 206264.806e6                  # µas
    sky2gal = np.array(v(G["position"]["sky_to_galactic_matrix_at_M87"]))
    assert abs(np.linalg.det(sky2gal) - 1) < 1e-3          # (east, north, away) is right-handed
    east, north, away = sky2gal[:, 0], sky2gal[:, 1], sky2gal[:, 2]
    axis = np.array(v(G["orientation"]["disc_angular_momentum_galactic"]), float)
    axis /= np.linalg.norm(axis)
    d_m = d_pc / rg_pc
    alpha = v(G["nucleus_and_jet"]["nucleus_spectral_index_optical"])
    gvis = 3.0 - alpha                                      # I_nu ∝ g^(3−α)
    cols = S["optical_glow_colour"]["value"]
    t = (alpha - (-0.5)) / (-2.0 - (-0.5))                  # power-law colours vary smoothly with α: interpolate
    col = [(1 - t) * x + t * y for x, y in zip(cols["alpha_-0.5"], cols["alpha_-2"])]
    v0 = v(G["nucleus_and_jet"]["nucleus_V_quiescent"]) - M87_AV
    sys.path.insert(0, str(ROOT / "py/blackhole"))
    import bh_tracer as T
    e1 = -away                                              # from the hole towards Earth
    target = M87_RING_UAS / theta_g
    blur_px = lambda ax: 20.0 / theta_g / (ax[1] - ax[0])
    out = []
    for a in SPINS:
        lo, hi = -5.0, 0.5
        for _ in range(10):
            g = 0.5 * (lo + hi)
            img, ax = earth_image(a, g, 3.0, fov=40.0, axis=axis, e1=e1, up=north)
            d = T.ring_stats(T.gaussian_blur(img, blur_px(ax)), ax)["d"]
            if d > target:
                lo = g
            else:
                hi = g
        gamma = 0.5 * (lo + hi)
        img, ax = earth_image(a, gamma, 3.0, fov=40.0, axis=axis, e1=e1, up=north)
        px = ax[1] - ax[0]
        raw, blur = T.ring_stats(img, ax), T.ring_stats(T.gaussian_blur(img, blur_px(ax)), ax)
        vis, _ = earth_image(a, gamma, gvis, fov=40.0, axis=axis, e1=e1, up=north)
        E = LUX_V0 * 10 ** (-0.4 * v0)                      # all of the quiescent core: an upper bound
        amp = E * d_m ** 2 / (vis.sum() * px * px)
        lum = vis * amp
        lit = lum[lum > 0.01 * lum.max()]
        out.append(dict(spin=a, gamma=round(gamma, 4), amp=float(f"{amp:.6g}"), typical=float(f"{np.median(lit):.4g}"),
                        peak_visible=float(f"{lum.max():.4g}"), eht_peak=float(f"{img.max():.6g}"),
                        ring_d_uas=round(raw["d"] * theta_g, 2), ring_d_blurred_uas=round(blur["d"] * theta_g, 2),
                        A=round(raw["A"], 3), A_blurred=round(blur["A"], 3), width_blurred_uas=round(blur["w"] * theta_g, 1),
                        bright_pa_deg=round(blur["pa_bright_from_up_ccw"] % 360, 1)))
        o = out[-1]
        print(f"M87* a* {a}: γ {o['gamma']}, ring {o['ring_d_uas']} µas ({o['ring_d_blurred_uas']} blurred; EHT 42 ± 3), "
              f"A {o['A_blurred']}, width {o['width_blurred_uas']} µas, bright PA {o['bright_pa_deg']}° (EHT 150–200), "
              f"visible median {o['typical']:.3g} cd/m², peak {o['peak_visible']:.3g}")
    host = m87_host(G, rg_pc)
    return {"mass_msun": mass, "distance_pc": d_pc, "rg_km": rg_km, "theta_g_uas": round(theta_g, 4),
            "centre_galactocentric_kpc": v(G["position"]["position_galactocentric_kpc"]),
            "spin_galactic": [round(float(x), 5) for x in axis], "sky_to_galactic": sky2gal.tolist(),
            "blur_M": round(20.0 / theta_g, 4),
            "flow": {"sigma": SIG, "f_later": F_LATER, "spins": out, "colour_visible": [round(x, 5) for x in col],
                     "g_power_visible": round(gvis, 4), "V0_core": round(v0, 3),
                     "_doc": "as Sgr A*: per spin Johnson-SU gamma fitted to the EHT 2017 ring (42 µas after a 20 µas blur, "
                             "Earth's view, up = north); visible I = amp·Σ f g^p J with p = 3 − α (α = optical slope of the "
                             "nucleus), normalised so the flow alone gives the whole quiescent core (V = 17.40, dereddened): "
                             "an UPPER bound (HST cannot separate the jet base). The jet is not drawn."},
            "host": host}


def m87_host(G, rg_pc):
    """The host galaxy's starlight around the hole: Σ(r, cos ψ) = ∫ j_V ds along each ray (flat space, no extinction,
    to 5 R_e), as the research's formula, on the Sgr A* table's grid shape (21 radii × 33 directions) over 1e-3–1e4 pc.
    front_cd_m2: what a captured ray sees, the column between the camera and the horizon (2 r_g, as the research)."""
    J = G["profile"]["j_V_table"]["value"]
    lr, lj = np.log(J["r_pc"]), np.log(J["j_V_Lsun_pc3"])
    s_in = (lj[1] - lj[0]) / (lr[1] - lr[0])
    s_out = (lj[-1] - lj[-2]) / (lr[-1] - lr[-2])
    r_end = J["r_pc"][-1]

    def j(r):
        x = np.log(np.maximum(r, 1e-12))
        y = np.interp(x, lr, lj)
        y = np.where(x < lr[0], lj[0] + s_in * (x - lr[0]), y)
        y = np.where(x > lr[-1], lj[-1] + s_out * (x - lr[-1]), y)
        return np.exp(y)

    K_ = 10.8e4 * 10 ** (-0.4 * (4.81 + 21.572))          # cd/m² per Lsun/pc²
    Rs = np.geomspace(1e-3, 1e4, 21)
    Cs = np.linspace(-1, 1, 33)
    L = np.zeros((len(Rs), len(Cs)))
    for i, r in enumerate(Rs):
        for k, c in enumerate(Cs):
            # the closest approach to the centre sets the fine sampling
            p = r * math.sqrt(max(1 - c * c, 0))
            s0 = max(-r * c, 0.0)
            near = np.geomspace(max(p, 1e-6) * 1e-3, 2 * r_end, 3000)
            s = np.unique(np.concatenate([[0, s0], np.geomspace(1e-6, 2 * r_end, 3000), s0 + near, s0 - near]))
            s = s[(s >= 0) & (s <= 2 * r_end)]
            sm = 0.5 * (s[1:] + s[:-1])
            rr = np.sqrt(np.maximum(r * r + sm * sm + 2 * r * sm * c, 0))
            L[i, k] = K_ * (j(np.maximum(rr, 2 * rg_pc)) * np.diff(s) * (rr < r_end)).sum()
    F = np.array([K_ * (j(0.5 * (q[1:] + q[:-1])) * np.diff(q)).sum()
                  for q in (np.geomspace(2 * rg_pc, max(r, 2.0001 * rg_pc), 4000) for r in Rs)])
    ref = G["sky_from_inside"]["luminance_table"]["value"]
    R = np.array(ref["luminance_cd_m2"])
    assert np.allclose(ref["r_pc"], Rs, rtol=1e-3) and len(ref["cos_angle_to_outward_radial"]) == len(Cs)
    dev = np.abs(np.log(L[:, 1:] / R[:, 1:]))               # c = −1 in the research table stops at the hole
    print(f"M87 host sky vs research table (c > −1): median |Δ| {np.median(dev):.2%}, worst {dev.max():.2%}; "
          f"front column vs its c = −1: {np.median(np.abs(np.log(F / R[:, 0]))):.2%}")
    for r in (0.01, 1.0, 100.0):
        i = int(np.argmin(np.abs(Rs - r)))
        mean = np.trapezoid(L[i], Cs) / 2
        print(f"  host at {r:g} pc: towards {L[i, 0]:.3g}, away {L[i, -1]:.3g}, mean {mean:.3g} cd/m², front column {F[i]:.3g}")
    return dict(r_pc=[float(f"{v:.5g}") for v in Rs], cos=Cs.tolist(), cd_m2=[[float(f"{v:.4g}") for v in row] for row in L],
                front_cd_m2=[float(f"{v:.4g}") for v in F], colour=G["profile"]["colour"]["value"]["linear_srgb_Y1"])


def main():
    t0 = time.time()
    check = validate()
    cal = calibrate()
    gcs = nsc_stars()
    nsc = nsc_table(gcs)
    m = m87()
    out = {"_doc": "Generated by py/prep_blackhole.py from tests/blackhole_model.json (research: tests/blackhole_research.md).",
           "mass_msun": MASS, "R0_pc": R0_PC, "rg_km": RG_KM, "spin_galactic": [round(x, 5) for x in SPIN],
           "sky_to_galactic": SKY2GAL.tolist(),
           "flow": {"sigma": SIG, "f_later": F_LATER, "spins": cal, "check_vs_reference": check,
                    "colour_visible": S["optical_glow_colour"]["value"]["alpha_-2"], "M_V": 4.7,
                    "_doc": "per spin a*: Johnson-SU gamma fitted to the EHT ring (51.8 µas after a 20 µas blur, Earth's view), "
                            "mu = r+; visible: I = amp·Σ f g^5 J cd/m², colour linear sRGB Y=1, F_nu ∝ nu^-2 extrapolated from "
                            "2.2 µm (uncertain ×10); eht: Σ f g^3 J / (0.6 eht_peak), false colour"},
           "nsc": nsc, "stars": stars(),
           "nsc_stars": {"epoch": NSC_EPOCH, "mu_m3_yr2": float(f"{(299792.458 * YR_S / RG_KM) ** 2:.8g}"), "stars": gcs,
                         "_doc": "tests/gc_stars_m87.json: pos/vel galactocentric in M (GM/c²) and M/yr; kepler = propagate "
                                 "as a two-body orbit with mu, else straight; z 'statistical' = a random draw from the "
                                 "density profile, not a measurement"},
           "m87": m}
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} ({time.time() - t0:.0f} s)")


if __name__ == "__main__":
    main()
