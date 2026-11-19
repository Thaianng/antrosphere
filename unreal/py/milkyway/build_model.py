"""Build c:/space_web/unreal/tests/milkyway_model.json and preview images.

Run:  python -I build_model.py   from source/milkyway_dl (this copy in py/milkyway is kept for the record; it needs ../colors_dl)
Outputs (this folder): preview_faceon.png, preview_edgeon.png, preview_m31view.png,
                       preview_faceon_measured_arms.png, build_log.txt
Reuses the colour pipeline of ../colors_dl (CIE 1931 2deg, ASTM G173 Sun, Bessell/SDSS filters).
"""
import os, sys, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "colors_dl"))
import numpy as np
import colorlib as cl
import mwmodel as mw
from mwmodel import P

OUT_JSON = r"c:\space_web\unreal\tests\milkyway_model.json"
LOG = []


def log(*a):
    s = " ".join(str(x) for x in a)
    print(s)
    LOG.append(s)


M_SUN_V = 4.81          # Willmer 2018 (Vega)  [unverified]
M_SUN_B = 5.44          # Willmer 2018 (Vega)  [unverified]
SB_CONST = 21.572       # mag/arcsec^2 of 1 Lsun/pc^2 is M_sun + 21.572


def mu_from_sigma(sig, Msun=M_SUN_V):
    return Msun + SB_CONST - 2.5 * np.log10(np.maximum(sig, 1e-30))


# =============================================================== 1. colours
def spectrum_from_ci(**ci):
    """Smooth SED = Sun x r(lambda) whose UBVRI colours match ci (colorlib band fit)."""
    bands, vals = cl.ci_to_bands(**ci)
    wl, r, resid = cl.fit_bands(bands, vals)
    return wl, np.clip(r, 0.0, None), resid


def rgb_abs(wl, r):
    rr = np.interp(cl.WL, wl, r)
    rgb = cl.norm_y(cl.rgb_of(rr * cl.SUN))
    rgb2, des = cl.desat(rgb)
    return rgb2, des


def ab_colour(wl, r, b1, b2):
    """Synthetic AB colour b1-b2 of the SED Sun x r (photon-counting filters)."""
    sun = cl._sun_full()
    flam = np.interp(cl.FWL, wl, r) * sun
    nu = 2.99792458e17 / cl.FWL            # Hz (lambda in nm)
    fnu = flam * cl.FWL ** 2
    def m(b):
        T = cl.filt(b)
        # AB: integral fnu T dnu/nu / integral T dnu/nu ; dnu/nu = dlambda/lambda
        return -2.5 * np.log10((fnu * T / cl.FWL).sum() / (T / cl.FWL).sum())
    return m(b1) - m(b2)


def vega_free_bv(wl, r):
    """B-V synthesised relative to the Sun's B-V = 0.653."""
    rb = cl.band_avg(wl, r, "B") / cl.band_avg(wl, r, "V")
    return 0.653 - 2.5 * np.log10(rb)


SUN_G_R_AB = ab_colour(cl.FWL, np.ones_like(cl.FWL), "g'", "r'")

COLOUR_INPUTS = {
    "whole_MW_faceon_LNB15": dict(ci=dict(UB=0.149, BV=0.744, VR=0.541, RI=0.598), trust="src",
                                  src="Licquia, Newman & Brinchmann 2015 (ApJ 809, 96) Table 3, rest-frame z=0 Johnson-Cousins; "
                                      "colour of SDSS Milky-Way analogues, i.e. as seen from outside at low inclination INCLUDING their own dust"),
    "whole_MW_BHG16": dict(ci=dict(UB=0.14, BV=0.73, VR=0.54, RI=0.58), trust="src",
                           src="Bland-Hawthorn & Gerhard 2016 (ARA&A 54, 529) Table 2"),
    "thin_disc_solar_column": dict(ci=dict(BV=0.53, VI=0.84), trust="src",
                                   src="Flynn et al. 2006 (MNRAS 372, 1149) Table 5, thin disc, column (surface) colours"),
    "thick_disc": dict(ci=dict(BV=0.89, VI=1.13), trust="src", src="Flynn et al. 2006 Table 5, thick disc column colours"),
    "solar_column_total": dict(ci=dict(BV=0.58, VI=0.90), trust="src", src="Flynn et al. 2006 Table 5, total local column"),
    "bulge_bar": dict(ci=dict(BV=0.95, VI=1.20), trust="unverified",
                      src="old (~10 Gyr), ~solar-metallicity stellar population (SSP models, e.g. Maraston 2005 / BC03); no direct "
                          "integrated measurement of the dust-free Galactic bulge light was found"),
    "young_arm_light": dict(ci=dict(BV=0.05, VI=0.15), trust="unverified",
                            src="continuous star formation over ~100 Myr (Starburst99-like); dominated by B/A stars"),
}


def colour_entry(name, ci):
    wl, r, resid = spectrum_from_ci(**ci)
    rgb, des = rgb_abs(wl, r)
    return dict(rgb_linear_Y1=[round(float(v), 4) for v in rgb], desaturated=bool(des),
                input_colours=ci, synthetic_B_minus_V=round(float(vega_free_bv(wl, r)), 3),
                synthetic_g_minus_r_AB=round(float(ab_colour(wl, r, "g'", "r'")), 3),
                fit_residual_max=round(float(np.abs(resid).max()), 4)), (wl, r)


# =============================================================== 2. lines (HII)
def line_rgb_and_luminance(lines):
    """lines: list of (lambda_nm, relative energy).  Returns rgb (Y=1) and Y per unit energy
    relative to the Sun's Y per unit energy (i.e. luminous efficacy ratio)."""
    spd = np.zeros_like(cl.WL)
    for lam, e in lines:
        i = int(round(lam - cl.WL[0]))
        spd[i] += e
    rgb = cl.rgb_of(spd)
    Y_line = (cl.CMF[1] * spd).sum() / spd.sum()            # Y per unit energy (1 nm bins)
    sun_full = cl._sun_full()
    Y_sun = (cl.CMF[1] * cl.SUN).sum() / sun_full.sum()       # Y per unit solar energy (300-1100 nm band only)
    rgbn = cl.norm_y(rgb)
    rgbd, des = cl.desat(rgbn)
    return rgbd, des, Y_line, Y_sun


# =============================================================== 3. ray marcher
def march(model, o, e1, e2, u, v, s_grid, kbands, comps_keep=None, dust_on=True):
    """Orthographic ray-march.  o = unit vector towards the observer; image axes e1, e2.
    u, v: 1-D image coordinates (kpc); s_grid: 1-D positions along o (kpc), processed from +s (observer
    side) down.  Returns I[comp][band] (Lsun/pc^2 seen through dust for k_band) and tau_V(total) map."""
    U, V = np.meshgrid(u, v, indexing="ij")
    tau = np.zeros_like(U)
    I = {}
    s_sorted = np.sort(s_grid)[::-1]
    ds = np.abs(np.gradient(s_sorted))
    for s, d in zip(s_sorted, ds):
        X = U * e1[0] + V * e2[0] + s * o[0]
        Y = U * e1[1] + V * e2[1] + s * o[1]
        Z = U * e1[2] + V * e2[2] + s * o[2]
        j = model.components(X, Y, Z)
        dtau = model.dust(X, Y, Z) * d if dust_on else 0.0
        tmid = tau + 0.5 * dtau
        T = {b: np.exp(-tmid * k) for b, k in kbands.items()}
        for c, jc in j.items():
            if comps_keep is not None and c not in comps_keep:
                continue
            Ic = I.setdefault(c, {b: np.zeros_like(U) for b in kbands})
            w = jc * (d * 1e3)
            for b in kbands:
                Ic[b] += w * T[b]
        tau = tau + dtau
    return I, tau


def nonuniform(half, fine, fine_half, coarse):
    a = np.arange(0, fine_half, fine)
    b = np.arange(fine_half, half + coarse / 2, coarse)
    pos = np.concatenate([a, b])
    return np.concatenate([-pos[::-1][:-1], pos])


# =============================================================== main
def main():
    t0 = time.time()
    log("== colours")
    COL = {}
    SED = {}
    for name, d in COLOUR_INPUTS.items():
        e, sed = colour_entry(name, d["ci"])
        e["trust"] = "calc" if d["trust"] == "src" else "calc_from_unverified"
        e["colour_source"] = d["src"]
        e["colour_source_trust"] = d["trust"]
        COL[name] = e
        SED[name] = sed
        log(name, e)
    # check pipeline: Sun
    log("Sun synthetic g-r (AB) =", round(SUN_G_R_AB, 3), "(Willmer 2018: 0.44-0.46 [unverified])")

    # effective extinction per channel and per band for the whole-galaxy SED (CCM89, R_V = 3.1)
    wl, r = SED["whole_MW_faceon_LNB15"]
    rr = np.interp(cl.WL, wl, r) * cl.SUN
    kl = mw.ccm_A_over_AV(cl.WL)
    tau_test = 0.2
    rgb0 = cl.rgb_of(rr)
    rgb1 = cl.rgb_of(rr * np.exp(-tau_test * kl))
    k_rgb = -np.log(rgb1 / rgb0) / tau_test
    sunf = cl._sun_full()
    klf = mw.ccm_A_over_AV(cl.FWL)
    rf = np.interp(cl.FWL, wl, r) * sunf
    def kband(b):
        w = cl.filt(b) * rf * cl.FWL
        return float((w * klf).sum() / w.sum())
    kB, kV = kband("B"), kband("V")
    kB_rel = kB / kV
    log("k per channel (A_ch/A_V) =", np.round(k_rgb / kV, 4), " A_B/A_V =", round(kB_rel, 4), " A_Halpha/A_V =",
        round(float(mw.ccm_A_over_AV(np.array([656.3]))[0]), 4))
    kbands = {"V": 1.0, "B": kB_rel, "r": k_rgb[0] / kV, "g": k_rgb[1] / kV, "b": k_rgb[2] / kV, "V0": 0.0}

    # Halpha + [NII] + Hbeta emission colour (case B, Galactic HII region ratios)
    lines = [(656.3, 1.0), (658.4, 0.30), (654.8, 0.10), (486.1, 1 / 2.86), (500.7, 0.15), (495.9, 0.05),
             (671.6, 0.08), (673.1, 0.06)]
    rgb_hii, des_hii, Yl, Ys = line_rgb_and_luminance(lines)
    log("HII line rgb", np.round(rgb_hii, 4), "desat", des_hii, " Y/energy line vs Sun:", round(Yl / Ys, 3))

    # SFR -> Halpha (Kennicutt & Evans 2012, Kroupa IMF): log SFR = log L(Ha) - 41.27
    SFR = 1.65
    L_Ha = SFR * 10 ** 41.27        # erg/s, intrinsic
    L_sun = 3.828e33
    L_lines = L_Ha * sum(e for _, e in lines) / 1.0
    # Y luminance of the lines in units of the Sun's Y (Lsun,Y): (L_lines * Yl) / (L_sun * Y_sun_full)
    # Y per unit energy of the Sun over ALL wavelengths: ASTM covers 280-4000 nm; use the 300-1100 nm share ~0.80
    Y_sun_allE = (cl.CMF[1] * cl.SUN).sum() / (sunf.sum() / 0.80)
    L_hii_Ysun = L_lines * Yl / (L_sun * Y_sun_allE)
    log("L(Halpha) =", "%.3g" % L_Ha, "erg/s; lines total %.3g erg/s = %.3g Lsun ->" % (L_lines, L_lines / L_sun),
        "luminance-equivalent %.3g Lsun,Y" % L_hii_Ysun)

    # =========================================================== model grid
    log("== building model (arm maps) ...")
    g = np.arange(-25.0, 25.0001, 0.05)
    model = mw.Model(g, g)
    log("  done in %.1f s" % (time.time() - t0))

    # local checks
    R0 = P["R0"]
    jsun = model.components(np.array(-R0), np.array(0.0), np.array(P["z_sun"]))
    log("local V luminosity density at Sun (Lsun/pc^3):", {k: float("%.4g" % v) for k, v in jsun.items()})
    tau_sun = float(model.dust(np.array(-R0), np.array(0.0), np.array(0.0)))
    log("dust tau_V/kpc at Sun (azimuth of Sun):", round(tau_sun, 3), "-> A_V/kpc", round(1.0857 * tau_sun, 3))
    # sight line to Sgr A* and to the NGP
    s = np.linspace(0, R0, 4001)
    zz = P["z_sun"] * (1 - s / R0)
    AV_gc = 1.0857 * np.trapezoid(model.dust(-R0 + s, 0 * s, zz), s)
    s = np.linspace(0, 5, 5001)
    AV_ngp = 1.0857 * np.trapezoid(model.dust(-R0 + 0 * s, 0 * s, P["z_sun"] + s), s)
    log("A_V Sun->Sgr A* = %.1f mag ; A_V Sun->NGP = %.3f mag" % (AV_gc, AV_ngp))
    # face-on column A_V at R0 (both halves) and in the centre region
    zc = np.linspace(-5, 5, 20001)
    def colAV(x, y):
        return 1.0857 * np.trapezoid(model.dust(x + 0 * zc, y + 0 * zc, zc), zc)
    ringR = lambda R: np.mean([colAV(R * np.cos(p), R * np.sin(p)) for p in np.linspace(0, 2 * np.pi, 72, endpoint=False)])
    face_AV = {R: round(float(ringR(R)), 3) for R in (2, 4, 6, R0, 12)}
    log("face-on dust column A_V (ring mean) by R:", face_AV)

    # =========================================================== face-on render
    log("== face-on render")
    u = np.arange(-20.0, 20.0001, 0.05)
    sz = nonuniform(4.0, 0.01, 0.6, 0.05)
    o, e1, e2 = np.array([0, 0, 1.0]), np.array([1.0, 0, 0]), np.array([0, 1.0, 0])
    If, tauf = march(model, o, e1, e2, u, u, sz, kbands)
    I0f = {c: {"V": If[c]["V0"], "B": If[c]["V0"]} for c in If}
    log("  t = %.0f s" % (time.time() - t0))
    pix_pc2 = (0.05e3) ** 2
    L_comp = {c: float(I0f[c]["V"].sum() * pix_pc2) for c in I0f}
    L_tot = sum(L_comp.values())
    log("L_V per component (Lsun):", {c: "%.3g" % v for c, v in L_comp.items()}, " total %.3g" % L_tot)
    M_V_intr = M_SUN_V - 2.5 * np.log10(L_tot)
    L_face_att = sum(float(If[c]["V"].sum() * pix_pc2) for c in If)
    log("M_V intrinsic = %.2f ; face-on attenuation = %.3f mag" % (M_V_intr, -2.5 * np.log10(L_face_att / L_tot)))

    # --- colour calibration: thin-disc old colour such that face-on B-V (with dust) = LNB15 0.744
    BV = {"thin_old": None, "young": 0.05, "thick": 0.89, "bulge_bar": 0.95, "long_bar": 0.85, "nsd": 0.95}
    def faceon_BV(bv_thin, dust=True):
        Iuse = If if dust else I0f
        sV = sB = 0.0
        for c in Iuse:
            bvc = bv_thin if c == "thin_old" else BV[c]
            LV = Iuse[c]["V"].sum()
            LB_raw = Iuse[c]["B"].sum()          # V-light seen through B attenuation
            sV += LV
            sB += LB_raw * 10 ** (-0.4 * (bvc - 0.653))
        return 0.653 - 2.5 * np.log10(sB / sV)
    lo, hi = 0.3, 1.0
    for _ in range(60):
        mid = 0.5 * (lo + hi)
        if faceon_BV(mid) > 0.744:
            hi = mid
        else:
            lo = mid
    bv_thin_old = 0.5 * (lo + hi)
    BV["thin_old"] = bv_thin_old
    bv_intr = faceon_BV(bv_thin_old, dust=False)
    E_face = faceon_BV(bv_thin_old) - bv_intr
    # thin disc total (old + young) intrinsic colour
    Lo, Ly = L_comp["thin_old"], L_comp["young"]
    bv_thin_tot = 0.653 - 2.5 * np.log10((Lo * 10 ** (-0.4 * (bv_thin_old - .653)) + Ly * 10 ** (-0.4 * (0.05 - .653))) / (Lo + Ly))
    log("calibrated thin-disc OLD B-V = %.3f ; thin disc total (old+young) B-V = %.3f ; whole MW intrinsic B-V = %.3f ;"
        " face-on dust reddening E(B-V) = %.3f" % (bv_thin_old, bv_thin_tot, bv_intr, E_face))
    # V-I for the old thin disc: scale with B-V along the Flynn thin->thick line
    vi_thin_old = 0.84 + (bv_thin_old - 0.53) * (1.13 - 0.84) / (0.89 - 0.53)
    e, sed = colour_entry("thin_old", dict(BV=bv_thin_old, VI=vi_thin_old))
    e.update(trust="calc", colour_source="B-V solved so that the rendered face-on Galaxy (with this model's dust) "
             "has LNB15 B-V = 0.744; V-I interpolated on the Flynn+06 thin/thick colour line")
    COL["thin_disc_old_calibrated"] = e
    SED["thin_disc_old_calibrated"] = sed
    e, sed = colour_entry("thin_total", dict(BV=float(bv_thin_tot), VI=float(vi_thin_old - 0.05)))
    e.update(trust="calc", colour_source="old + young thin disc, luminosity-weighted")
    COL["thin_disc_total_calibrated"] = e
    e, sed = colour_entry("mw_intrinsic", dict(BV=float(bv_intr), VI=1.0))
    e.update(trust="calc", colour_source="whole Galaxy WITHOUT dust in this model; V-I ~1.0 assumed")
    COL["whole_MW_dust_free_model"] = e
    COMP_COL = {"thin_old": "thin_disc_old_calibrated", "young": "young_arm_light", "thick": "thick_disc",
                "bulge_bar": "bulge_bar", "long_bar": "thin_disc_old_calibrated", "nsd": "bulge_bar"}

    # --- surface brightness numbers from the face-on maps
    U, Vv = np.meshgrid(u, u, indexing="ij")
    Rimg = np.hypot(U, Vv)
    SV = sum(If[c]["V"] for c in If)
    SV0 = sum(I0f[c]["V"] for c in I0f)
    ic = len(u) // 2
    ring = np.abs(Rimg - R0) < 0.25
    sb = dict(faceon_centre_with_dust=float(mu_from_sigma(SV[ic, ic])), faceon_centre_no_dust=float(mu_from_sigma(SV0[ic, ic])),
              faceon_R0_ring_mean_with_dust=float(mu_from_sigma(SV[ring].mean())),
              faceon_R0_ring_mean_no_dust=float(mu_from_sigma(SV0[ring].mean())),
              faceon_Sun_position_no_dust=float(mu_from_sigma(SV0[np.argmin(np.abs(u + R0)), ic])))
    # radius of the 25 mag/arcsec^2 B isophote (face-on, with dust): R25
    SB_B = sum(If[c]["B"] * 10 ** (-0.4 * (BV[c] - 0.653)) for c in If)     # Lsun,B/pc^2
    muB = mu_from_sigma(SB_B, M_SUN_B)
    Rbins = np.arange(0, 20, 0.25)
    muB_R = [np.median(muB[(Rimg >= a) & (Rimg < a + 0.25)]) for a in Rbins]
    R25 = float(Rbins[np.argmax(np.array(muB_R) > 25.0)])
    # half-light radius (face-on V, with dust)
    order = np.argsort(Rimg.ravel())
    cum = np.cumsum(SV.ravel()[order])
    R50 = float(Rimg.ravel()[order][np.searchsorted(cum, 0.5 * cum[-1])])
    log("SB:", {k: round(v, 2) for k, v in sb.items()}, " R25(B, face-on) = %.2f kpc ; R50(V) = %.2f kpc" % (R25, R50))
    # radial profile table (V, with dust, azimuthal median)
    prof = [(float(a), round(float(mu_from_sigma(np.mean(SV[(Rimg >= a) & (Rimg < a + 0.5)]))), 2)) for a in np.arange(0, 20, 1.0)]

    # =========================================================== edge-on render (observer at +y)
    log("== edge-on render")
    ue = np.arange(-20.0, 20.0001, 0.05)
    ve = np.arange(-5.0, 5.0001, 0.025)
    se = np.arange(-20.0, 20.0001, 0.06)
    o2, e1b, e2b = np.array([0, 1.0, 0]), np.array([-1.0, 0, 0]), np.array([0, 0, 1.0])
    Ie, taue = march(model, o2, e1b, e2b, ue, ve, se, kbands)
    log("  t = %.0f s" % (time.time() - t0))
    pix_e = 0.05e3 * 0.025e3
    L_edge_att = sum(float(Ie[c]["V"].sum() * pix_e) for c in Ie)
    SVe = sum(Ie[c]["V"] for c in Ie)
    iu0 = np.argmin(np.abs(ue)); iv0 = np.argmin(np.abs(ve))
    sb["edgeon_centre_midplane_with_dust"] = float(mu_from_sigma(SVe[iu0, iv0]))
    sb["edgeon_centre_peak_with_dust"] = float(mu_from_sigma(SVe[iu0].max()))
    sb["edgeon_bulge_at_z_1kpc_with_dust"] = float(mu_from_sigma(SVe[iu0, np.argmin(np.abs(ve - 1.0))]))
    iuR0 = np.argmin(np.abs(ue - R0))
    sb["edgeon_projected_R0_midplane_with_dust"] = float(mu_from_sigma(SVe[iuR0, iv0]))
    sb["edgeon_projected_R0_peak_with_dust"] = float(mu_from_sigma(SVe[iuR0].max()))
    log("edge-on attenuation = %.2f mag ; SB:" % (-2.5 * np.log10(L_edge_att / L_tot)), {k: round(v, 2) for k, v in sb.items()})

    # =========================================================== external observers
    def galcen_dir(l, b, d):
        v = mw.helio_gal_to_galcen(l, b, d)
        return v / np.linalg.norm(v), np.linalg.norm(v)
    obs = {}
    for name, (l, b, d) in {"M31": (121.174, -21.573, 765.0), "LMC": (280.47, -32.89, 49.6)}.items():
        oo, D = galcen_dir(l, b, d)
        e1o = np.cross([0, 0, 1.0], oo); e1o /= np.linalg.norm(e1o)
        e2o = np.cross(oo, e1o)
        uo = np.arange(-20.0, 20.0001, 0.15)
        so = np.arange(-24.0, 24.0001, 0.04)
        Io, tauo = march(model, oo, e1o, e2o, uo, uo, so, kbands)
        Lo_att = sum(float(Io[c]["V"].sum() * 0.15e3 ** 2) for c in Io)
        incl = float(np.degrees(np.arccos(abs(oo[2]))))
        m_app = M_SUN_V - 2.5 * np.log10(Lo_att) + 5 * np.log10(D * 1e3 / 10)
        obs[name] = dict(galactocentric_distance_kpc=round(float(D), 1), inclination_deg=round(incl, 1),
                         seen_from="south" if oo[2] < 0 else "north", attenuation_mag=round(-2.5 * np.log10(Lo_att / L_tot), 2),
                         m_V=round(float(m_app), 2), angular_diameter_deg_of_30kpc=round(float(np.degrees(30 / D)), 2))
        log(name, obs[name], " t = %.0f s" % (time.time() - t0))
        if name == "M31":
            Im31, um31 = Io, uo
    for D in (50.0, 100.0):
        obs["faceon_%dkpc" % D] = dict(m_V=round(float(M_SUN_V - 2.5 * np.log10(L_face_att) + 5 * np.log10(D * 1e3 / 10)), 2),
                                       note="observer above the NGP, distant-observer approximation (orthographic)")
        obs["edgeon_%dkpc" % D] = dict(m_V=round(float(M_SUN_V - 2.5 * np.log10(L_edge_att) + 5 * np.log10(D * 1e3 / 10)), 2),
                                       note="observer in the plane along +y")
    log("observers:", obs)

    # =========================================================== images
    def to_rgb(I, ccol):
        img = 0
        for c in I:
            rgbc = np.array(COL[ccol[c]]["rgb_linear_Y1"])
            img = img + np.stack([I[c]["r"] * rgbc[0], I[c]["g"] * rgbc[1], I[c]["b"] * rgbc[2]], -1)
        return img
    def tonemap(img, mu_soft=23.0, mu_white=17.5):
        """asinh stretch of the luminance (Lupton et al. 2004 style), chroma kept; then sRGB encoding.
        mu_soft: surface brightness where the stretch turns from linear to logarithmic."""
        Y = img @ np.array([0.2126, 0.7152, 0.0722])
        soft = 10 ** (-0.4 * (mu_soft - M_SUN_V - SB_CONST))
        white = 10 ** (-0.4 * (mu_white - M_SUN_V - SB_CONST))
        t = np.arcsinh(Y / soft) / np.arcsinh(white / soft)
        out = img / np.maximum(Y, 1e-30)[..., None] * np.clip(t, 0, 1)[..., None]
        out = np.clip(out, 0, 1)
        return np.where(out <= 0.0031308, 12.92 * out, 1.055 * out ** (1 / 2.4) - 0.055)
    from PIL import Image
    rgb_f = to_rgb(If, COMP_COL)
    im = (tonemap(rgb_f) * 255).astype(np.uint8)
    im = np.transpose(im, (1, 0, 2))[::-1]          # rows = +y up, cols = +x right
    # mark the Sun
    iy, ix = len(u) - 1 - np.argmin(np.abs(u - 0)), np.argmin(np.abs(u + R0))
    im[iy - 2:iy + 3, ix - 2:ix + 3] = [255, 255, 0]
    Image.fromarray(im).save(os.path.join(HERE, "preview_faceon.png"))
    rgb_e = to_rgb(Ie, COMP_COL)
    nz2 = (rgb_e.shape[1] // 2) * 2
    rgb_e = 0.5 * (rgb_e[:, 0:nz2:2] + rgb_e[:, 1:nz2:2])        # 2x row binning -> square 50 pc pixels
    ime = (tonemap(rgb_e) * 255).astype(np.uint8)
    ime = np.transpose(ime, (1, 0, 2))[::-1]
    Image.fromarray(ime).save(os.path.join(HERE, "preview_edgeon.png"))
    ime2 = (tonemap(to_rgb(Ie, COMP_COL)) * 255).astype(np.uint8)
    Image.fromarray(np.transpose(ime2, (1, 0, 2))[::-1]).save(os.path.join(HERE, "preview_edgeon_z_x2.png"))
    rgb_m = to_rgb(Im31, COMP_COL)
    imm = (tonemap(rgb_m) * 255).astype(np.uint8)
    Image.fromarray(np.transpose(imm, (1, 0, 2))[::-1]).save(os.path.join(HERE, "preview_m31view.png"))
    # dust optical depth map face-on
    tv = np.clip(np.log10(np.maximum(tauf * 1.0857, 1e-3)) / 2.0 + 0.5, 0, 1)   # A_V 0.03..30 mag log
    Image.fromarray((np.transpose(tv)[::-1] * 255).astype(np.uint8)).save(os.path.join(HERE, "preview_faceon_dust_AV.png"))
    # 'measured arms only' young-star map (honest view)
    Sm = mw.arm_field(U, Vv, 1.0, statuses={"measured"})
    Sa = mw.arm_field(U, Vv, 1.0)
    pic = np.stack([Sa * 0.35 + Sm * 0.65, Sm, Sa * 0.6], -1)
    Image.fromarray((np.transpose(np.clip(pic, 0, 1), (1, 0, 2))[::-1] * 255).astype(np.uint8)).save(
        os.path.join(HERE, "preview_arms_status.png"))
    log("images written, t = %.0f s" % (time.time() - t0))

    # =========================================================== JSON
    write_json(COL, COMP_COL, kbands, k_rgb / kV, kB_rel, rgb_hii, L_Ha, L_lines, L_hii_Ysun, L_comp, L_tot, M_V_intr,
               L_face_att, L_edge_att, sb, R25, R50, prof, obs, E_face, bv_intr, AV_gc, AV_ngp, face_AV, jsun, tau_sun)
    with open(os.path.join(HERE, "build_log.txt"), "w") as f:
        f.write("\n".join(LOG))


def V(value, unit, unc, source, trust, note=None):
    d = {"value": value, "unit": unit, "uncertainty": unc, "source": source, "trust": trust}
    if note:
        d["note"] = note
    return d


def write_json(COL, COMP_COL, kbands, k_rgb, kB_rel, rgb_hii, L_Ha, L_lines, L_hii_Ysun, L_comp, L_tot, M_V_intr,
               L_face_att, L_edge_att, sb, R25, R50, prof, obs, E_face, bv_intr, AV_gc, AV_ngp, face_AV, jsun, tau_sun):
    A = mw.icrs_to_galactic_matrix()
    r4 = lambda x: round(float(x), 4)
    J = {
        "_doc": ("Quantitative Milky Way model for the Antrosphere galactic view. Every number has value, unit, uncertainty, "
                 "source and trust: src = read in the source PDF (arXiv full text, read for this file); calc = computed here "
                 "(build_model.py) from sourced inputs; summary = from a web-search summary only; unverified = from memory or "
                 "an adopted assumption. Frame: galactocentric, right-handed, kpc: origin Sgr A*, +x from the Sun towards the GC "
                 "(Sun at x = -R0), +y towards l = 90 deg (rotation direction at the Sun), +z towards the NGP; the disc rotates "
                 "clockwise seen from +z. Azimuth beta (Reid 2019): 0 towards the Sun, increasing with rotation: "
                 "x = -R cos beta, y = R sin beta. Colours are LINEAR sRGB (D65), luminance Y = 0.2126R+0.7152G+0.0722B = 1, "
                 "same convention as true_colors.json (Sun = [1.0975, 0.9768, 0.9432]). Luminosity densities in Lsun,V/pc^3, "
                 "surface brightness in V mag/arcsec^2 (M_sun,V = 4.81). Built by source/milkyway_dl/build_model.py; "
                 "reasoning in tests/milkyway_research.md."),
        "frame": {
            "R0": V(8.275, "kpc", "+-0.009 stat +-0.033 sys", "GRAVITY Collaboration 2021, A&A 647, A59 (arXiv 2101.12098) eq. 38", "src",
                    "GRAVITY 2019 (A&A 625, L10): 8.178 +-0.013 +-0.022; the 2021 aberration correction resolved the difference; "
                    "Reid+2019 masers: 8.15 +-0.15"),
            "z_sun": V(0.0208, "kpc", 0.0003, "Bennett & Bovy 2019, MNRAS 482, 1417 (arXiv 1809.03507)", "src",
                       "BHG16 recommend 25 +-5 pc; Reid 2019 used 5.5 pc for masers. Use 20.8 pc"),
            "sgr_a_star_icrs": V({"ra_deg": 266.41683708, "dec_deg": -29.00781056, "sexagesimal": "17 45 40.0409  -29 00 28.118 (J2000)"},
                                 "deg", "~1 mas", "Reid & Brunthaler 2004, ApJ 616, 872 (arXiv astro-ph/0408107)", "src"),
            "sgr_a_star_galactic": V({"l_deg": 359.94425, "b_deg": -0.04616}, "deg", "~1e-6 deg", "computed with the matrix below", "calc"),
            "mass_sgr_a_star": V(4.297e6, "Msun", 0.013e6, "GRAVITY 2021 (arXiv 2101.12098)", "src"),
            "icrs_to_galactic_matrix": V([[float("%.10f" % x) for x in row] for row in A], "", "exact definition",
                                         "Hipparcos Catalogue (ESA 1997) Vol.1 sect. 1.5.3: NGP at ICRS (192.85948, +27.12825) deg, "
                                         "l of the ascending node of the galactic plane on the equator l_Omega = 32.93192 deg", "calc",
                                         "r_gal = A r_icrs for unit vectors; rows are the galactic x (l=0,b=0), y (l=90), z (NGP) axes in "
                                         "ICRS. Reproduces the published Hipparcos A_G matrix to 5e-11; IAU 1958 definition carried "
                                         "to J2000 (Reid & Brunthaler 2004 appendix: NGP 12h51m26.282s +27d07m42.01s, theta = 122.932 deg)"),
            "galactocentric_transform": V(
                "1) u = A r_icrs (or u = (cos b cos l, cos b sin l, sin b) from l,b); p = d u (heliocentric galactic, kpc). "
                "2) rotate so the GC (Sgr A*: l_gc = 359.94425, b_gc = -0.04616) lies on +x: p' = Ry(b_gc) Rz(l_gc) p with "
                "Rz(a) = [[cos a, sin a, 0], [-sin a, cos a, 0], [0,0,1]], Ry(a) = [[cos a, 0, sin a], [0,1,0], [-sin a, 0, cos a]]. "
                "3) p'' = p' - (R0, 0, 0). 4) tilt so the Sun sits z_sun above the plane: theta = asin(z_sun/R0), "
                "r_gc = [[cos t, 0, sin t], [0,1,0], [-sin t, 0, cos t]] p''. The Sun ends at (-8.27497, 0, +0.0208) kpc. "
                "Simple form (error < 10 pc near the GC): x = d cos b cos l - R0, y = d cos b sin l, z = d sin b + z_sun.",
                "", "", "astropy Galactocentric frame convention (roll = 0); implemented in mwmodel.helio_gal_to_galcen", "calc"),
            "sun_velocity_note": V({"v_c_R0": 229.0, "solar_peculiar_UVW": [11.1, 12.24, 7.25]}, "km/s", "v_c +-0.2 stat, 2-5% sys",
                                   "Eilers+2019 (ApJ 871, 120) for v_c; Schoenrich, Binney & Dehnen 2010 UVW [unverified]", "src"),
        },
        "stellar_disc": {
            "thin_scale_length": V(2.6, "kpc", 0.5, "Bland-Hawthorn & Gerhard 2016 (BHG16, ARA&A 54, 529) sect. 5.1.2", "src",
                                   "Juric+2008: 2.6 (20%); McMillan 2017: 2.50; DS01 NIR: 2.26; Lian+2024 find a broken profile "
                                   "(flat 3.5-7.5 kpc, R50 = 5.75 +-0.38 kpc) [summary]"),
            "thin_scale_height": V(0.300, "kpc", 0.050, "BHG16 (exponential)", "src", "Juric+2008: 300 pc (bias corrected)"),
            "thick_scale_length": V(2.0, "kpc", 0.2, "BHG16 sect. 5.2.2 (high-[alpha/Fe] definition)", "src", "Juric+2008: 3.6 kpc; McMillan 2017: 3.02"),
            "thick_scale_height": V(0.900, "kpc", 0.180, "BHG16", "src", "Juric+2008: 900 pc"),
            "thick_to_thin_local_density": V(0.04, "", 0.02, "BHG16", "src", "Juric+2008: 0.12"),
            "thick_to_thin_surface_density_R0": V(0.12, "", 0.04, "BHG16", "src"),
            "thin_disc_mass": V(3.5e10, "Msun", 1e10, "BHG16", "src"),
            "thick_disc_mass": V(6e9, "Msun", 3e9, "BHG16", "src"),
            "total_stellar_mass": V(5e10, "Msun", 1e10, "BHG16 sect. 6.4", "src",
                                    "Licquia & Newman 2015: 6.08 +-1.14e10; McMillan 2017: 5.43e10"),
            "mcmillan2017_discs": V({"thin": {"Sigma0": 896, "Rd": 2.50, "zd": 0.300}, "thick": {"Sigma0": 183, "Rd": 3.02, "zd": 0.900}},
                                    "Msun/pc^2, kpc", "see paper", "McMillan 2017, MNRAS 465, 76 Table 3", "src", "mass model, for dynamics"),
            "local_surface_brightness_V": V({"thin": 19.92, "thick": 4.43, "total": 24.35}, "Lsun,V/pc^2", "~10%",
                                            "Flynn et al. 2006, MNRAS 372, 1149 Table 5 (solar column)", "src",
                                            "= 23.14 / 24.78 / 22.93 V mag/arcsec^2; the Sun sits in an inter-arm region; Flynn "
                                            "estimate +10% for the azimuthal average"),
            "model_thin_SigmaV_R0": V(P["thin_SigmaV_R0"], "Lsun,V/pc^2", "~15%", "Flynn+06 thin x 1.10", "calc"),
            "model_thick_SigmaV_R0": V(P["thick_SigmaV_R0"], "Lsun,V/pc^2", "+-1.5",
                                       "adopted: Flynn+06 gives 4.43 but BHG16's 12% thick surface-mass fraction with an old-population "
                                       "M/L_V ~2.5 gives ~1.5", "unverified"),
            "young_light_fraction": V(P["young_frac"], "of thin-disc V light", "factor 2",
                                      "SFR 1.65 Msun/yr (Licquia & Newman 2015) x 100 Myr with M/L_V ~0.07-0.1", "unverified",
                                      "carried in the arms; part of (not added to) the thin disc"),
            "young_scale_height": V(P["young_hz"], "kpc", 0.02, "OB stars (Maiz-Apellaniz 2001 ~34 pc for O-B5) [unverified]; "
                                    "masers: rms z = 20 pc (R<7) + 36 pc/kpc (R-7) (Reid+2019 sect. 3.1) [src]", "unverified"),
            "truncation": V({"R_t": P["trunc_R"], "outer_efold": P["trunc_scale"]}, "kpc", "R_t 12-16",
                            "DS01 NIR cut-off 10.5 kpc [src]; Minniti+2011 13.9 kpc, Sale+2010 13 kpc [unverified]; "
                            "Cepheids reach >= 20 kpc (Chen+2019) [src]", "unverified", "soft edge; not a hard cut"),
            "flare": V({"starts_R": P["flare_R"], "hz(R)": "hz(R0) exp((R-R0)/%.0f kpc)" % P["flare_scale"]}, "kpc", "large",
                       "flaring seen in HI and Cepheids (Chen+2019 Fig. 4) [src, qualitative]; amplitude adopted [unverified]", "unverified"),
            "warp": V({"form": "z_w = a (R - R_w)^b sin(phi - phi_w), R > R_w", "R_w": 7.72, "a": 0.060, "b": 1.33, "phi_w_deg": 17.5,
                       "linear_alternative": {"R_w": 9.26, "a": 0.148, "b": 1}, "R0_used": 8.0},
                      "kpc, deg", {"R_w": 0.27, "a": 0.012, "b": 0.08, "phi_w": "1.0 formal, 3 sys"},
                      "Chen et al. 2019, Nature Astronomy 3, 320 (arXiv 1902.00998) Table 1, classical Cepheids", "src",
                      "phi measured from the Sun in the sense of rotation (same as beta); z>0 (north) towards beta = 107.5 deg, i.e. the "
                      "1st/2nd quadrants, as the HI warp. At R = 15 kpc z_w = 0.83 kpc. Line of nodes twists (leading) beyond 12 kpc. "
                      "DS01 dust warp: R_w 7.0 kpc, quadratic 72.8 pc/kpc^2 [src]"),
        },
        "bar_bulge": {
            "bar_angle": V(28.0, "deg", "27 +-2 (b/p bulge, WG13); 28-33 (long bar, WGP15)",
                           "Wegg & Gerhard 2013 (MNRAS 435, 1874); Wegg, Gerhard & Portail 2015 (MNRAS 450, 4050)", "src",
                           "near end at positive longitudes (1st quadrant): major-axis unit vector towards the near end = (-cos a, +sin a, 0)"),
            "bp_bulge_scale_lengths": V([0.70, 0.44, 0.18], "kpc", "", "WG13 (exponential along the axes, inner 1 kpc)", "src",
                                        "axis ratios 10:6.3:2.6; face-on projected 1:2.1 to 2 kpc; X-shape maximal at x = 1.5 +-0.2 kpc"),
            "long_bar_half_length": V(5.0, "kpc", 0.2, "WGP15 (2-component bar); 4.6 +-0.3 for the thin bar alone", "src",
                                      "scale heights: thin bar 180 pc, super-thin 45 pc; masses 7e9 / 3e9 Msun (BHG16)"),
            "pattern_speed": V(37.5, "km/s/kpc", "+-3; literature 33-41",
                               "Portail+2017 model used by Sormani+2022 (37.5) [src]; BHG16 43 +-9 [src]; Sanders+2019 41 +-3; "
                               "Clarke & Gerhard 2022 33.3 +-1.8 [unverified]", "src", "corotation ~6 kpc"),
            "density_law": V({"form": "Sormani et al. 2022 (MNRAS 514, L1; arXiv 2204.13114) analytic fit to the Portail+2017 M2M model: "
                                      "rho = rho_bar1 + rho_bar2 (b/p bar) + rho_bar3 (long bar ends); see mwmodel.s22_bar1/s22_bari",
                              "eq_bar1": "rho1 sech(a^m) [1 + alpha (exp(-a+^n) + exp(-a-^n))] exp(-(r/rcut)^2); "
                                         "a = {[(|x|/x1)^cperp + (|y|/y1)^cperp]^(cpar/cperp) + (|z|/z1)^cpar}^(1/cpar); "
                                         "a+- = sqrt(((x +- c z)/xc)^2 + (y/yc)^2); r = sqrt(x^2+y^2+z^2)",
                              "eq_bar23": "rho_i exp(-a_i^n_i) sech^2(z/z_i) exp(-(R/R_i,out)^n_i,out) exp(-(R_i,in/R)^n_i,in); "
                                          "a_i = [(|x|/x_i)^cperp_i + (|y|/y_i)^cperp_i]^(1/cperp_i)",
                              "params": mw.S22, "masses_1e10Msun": {"bar1": 1.28, "bar2": 0.33, "bar3": 0.22}},
                             "1e10 Msun/kpc^3, kpc", "fit to one dynamical model", "Sormani+2022 Table 1", "src",
                             "equations reconstructed from the PDF and verified: integrating them gives 1.274/0.337/0.217e10 Msun "
                             "vs the paper's 1.28/0.33/0.22 [calc]. x along the bar major axis, z to the NGP."),
            "model_bar_mass_scale": V(P["bar_mass_scale"], "x Sormani masses", "+-0.2",
                                      "chosen so bar1+bar2 = 0.97e10 Msun, the bulge+bar EXCESS over exponential discs that run to the "
                                      "centre (Licquia & Newman 2015: 0.91 +-0.07e10 [src]); the full 1.4-1.7e10 Msun in the VVV box "
                                      "(Portail+2015 via BHG16 [src]) includes the inner disc", "calc"),
            "bulge_ML_V": V(P["bar_ML_V"], "Msun/Lsun,V", "+-0.7", "old ~10 Gyr Kroupa population (SSP models)", "unverified"),
            "mcmillan2017_bulge": V({"rho0": 98.4, "r0": 0.075, "rcut": 2.1, "q": 0.5, "alpha": 1.8, "M": 9.23e9},
                                    "Msun/pc^3, kpc", "", "McMillan 2017 eq. 1 and Table 3 (axisymmetrised Bissantz & Gerhard 2002)", "src",
                                    "axisymmetric alternative"),
        },
        "nuclear": {
            "nuclear_stellar_disc": V({"radius": 0.230, "scale_height": 0.045, "break_radius": 0.090, "mass": 1.4e9},
                                      "kpc, Msun", {"radius": 0.020, "scale_height": 0.005, "mass": 0.6e9},
                                      "Launhardt, Zylka & Mezger 2002 (A&A 384, 112) abstract; BHG16 (r_NSD 90 pc, h 45 pc)", "src",
                                      "Nuclear bulge luminosity 2.5 +-1e9 Lsun (bolometric/NIR) [src]; model: exponential 75 pc x 45 pc, "
                                      "M/L_V 2.5 [unverified]"),
            "nuclear_star_cluster": V({"half_light_radius": 4.2e-3, "mass": 1.8e7, "axis_ratio": 0.71, "L_4.5um": 4.1e7},
                                      "kpc, Msun, Lsun", {"half_light_radius": 0.4e-3, "mass": 0.3e7},
                                      "Schoedel+2014 via BHG16 sect. 3", "src", "sub-pixel at galactic scale; a point of light at the centre"),
        },
        "spiral_arms": {
            "form": V("ln(R/R_kink) = -(beta - beta_kink) tan(psi); psi = psi_lt for beta <= beta_kink, psi_gt above", "", "",
                      "Reid et al. 2019, ApJ 885, 131 (arXiv 1910.03357) sect. 3", "src",
                      "beta = Galactocentric azimuth, 0 towards the Sun, increasing in the direction of rotation; R0 = 8.15 kpc in "
                      "the fits: scale radii by R0/8.15 for R0 = 8.275"),
            "table2": V(mw.REID_T2, "deg, kpc", "see table (+-)", "Reid+2019 Table 2 (uncertainties: see md)", "src",
                        "data = azimuth range covered by parallaxes; w = Gaussian 1-sigma width at R_kink"),
            "width_vs_radius": V("sigma(R) = 0.336 + 0.036 (R - 8.15) kpc (in plane); z rms = 20 pc (R<7), 20 + 36 (R - 7) pc", "kpc",
                                 "", "Reid+2019 sect. 3 and 3.1", "src"),
            "mean_pitch_major_arms": V(10, "deg", "", "Reid+2019 sect. 8.1 (length-weighted)", "src"),
            "arm_centrelines_for_rendering": V(mw.ARMS, "deg (unwrapped beta), kpc (Reid scale)", "status per segment",
                                               "Reid 2019 Table 2 + text (tangency priors, CO traces) + Poggio+2021", "calc",
                                               "R(beta) = R_start exp(-(beta - beta_start) tan psi). status: measured = within the "
                                               "parallax data; tangency = constrained by CO/HI tangent longitude; co_traced = CO "
                                               "l-v trace with kinematic distances; gaia_young = Gaia young-star overdensities; "
                                               "joined/extrapolated = assumption (far side of the GC)"),
            "gaia_updates": V("Gaia EDR3 UMS stars (Poggio+2021, A&A 651, A104) and Gaia DR3 OB stars/Cepheids (Gaia Collab., "
                              "Drimmel+2023, A&A 674, A37): Local arm >= 8 kpc long, extends >= 4 kpc into the 3rd quadrant; larger "
                              "Perseus pitch in the 3rd quadrant; an outer arm continuing Perseus; RGB stars show the bar but no "
                              "clear spiral density", "", "", "abstracts of arXiv 2103.01970 and 2206.06207", "src"),
            "contrast": V({"young_stars_masers_HII": "arm-confined (essentially all masers lie on arms; arm/inter-arm >~ 5-10)",
                           "dust_gas": "arm/inter-arm ~ 2-4 (DS01 dust arms rho_a g(R) vs disc: ~3 at R0)",
                           "old_stars_NIR": "+10% on the azimuthal mean at R0 (Flynn+06 from Bissantz & Gerhard 2002); DS01 K-band "
                                            "arm amplitude B_K = 1.28 +-0.24 but carried by a ~18 Myr population",
                           "model": {"old_arm_amp": P["old_arm_amp"], "old_width_factor": P["old_width_factor"],
                                     "young_width_factor": P["young_width_factor"], "dust_arm_amp": P["dust_arm_amp"]}},
                          "", "factor ~2", "DS01 Table 1-2 [src]; Flynn+06 [src]; external-galaxy arm contrasts [unverified]", "summary"),
        },
        "dust": {
            "model": V("tau_V/kpc = k exp(-R/h_r) sech^2((z - z_warp)/h_z(R)) (1 + A_d S_arm)/<1 + A_d S_arm>_ring; hole inside "
                       "0.5 R0: value at 0.5 R0 x exp(-((R - 0.5R0)/0.25R0)^2); h_z(R) = h0 + 14.8 pc/kpc (R - 4.4 kpc) beyond 4.4 kpc",
                       "", "", "Drimmel & Spergel 2001 (ApJ 556, 181; arXiv astro-ph/0101259) eqs. 13-14 + Table 1; arms from Reid 2019",
                       "calc"),
            "scale_length": V(2.26, "kpc", 0.16, "DS01 Table 1 (0.28 R0 for R0 = 8 kpc); model uses 0.28 x 8.275 = 2.34", "src"),
            "scale_height": V(0.1344, "kpc", 0.0085, "DS01 Table 1 (sech^2 scale)", "src"),
            "flare": V(0.0148, "kpc/kpc beyond 4.40 kpc", 0.0099, "DS01 Table 1", "src"),
            "arms_DS01": V({"rho_a": 162, "r_m": 6.71, "r_a": 2.07, "c_a_pc_per_kpc": 64.1, "h0_a_pc": 80.0, "Sgr_Car_reduction": 0.407},
                           "", "", "DS01 Table 1", "src", "Gaussian arm half-width w = c_a R (sigma = 0.045 R, close to Reid's 0.336 kpc at R0)"),
            "AV_per_kpc_midplane_R0": V(P["AV_per_kpc_R0"], "mag/kpc", "0.7-1.8",
                                        "calibration choice: diffuse-ISM averages ~0.7 mag/kpc to the classic 1.8 mag/kpc", "unverified",
                                        "model at the Sun's azimuth: %.2f mag/kpc" % (1.0857 * tau_sun)),
            "model_checks": V({"A_V_Sun_to_SgrA": round(float(AV_gc), 1), "A_V_Sun_to_NGP": round(float(AV_ngp), 3),
                               "faceon_column_A_V_by_R": {str(k): v for k, v in face_AV.items()}},
                              "mag", "", "integrated through this model", "calc",
                              "observed: A_Ks ~2.4-2.7 to Sgr A* i.e. A_V ~20-45 depending on the law [unverified]; NGP E(B-V) ~0.015-0.02 "
                              "i.e. A_V ~0.05 [unverified]. The model has no Local Bubble (Sun really sits in a ~100 pc cavity)."),
            "extinction_law": V({"law": "CCM89 R_V = 3.1", "A_B/A_V": round(kB_rel, 4),
                                 "A_channel/A_V_linear_sRGB": [round(float(v), 4) for v in k_rgb],
                                 "A_Halpha/A_V": round(float(mw.ccm_A_over_AV(np.array([656.3]))[0]), 4)}, "", "",
                                "Cardelli, Clayton & Mathis 1989 [unverified coefficients from memory]; channel factors computed for the "
                                "whole-MW SED through a tau_V = 0.2 screen", "calc",
                                "line of sight: A_V = 1.0857 * integral tau_V/kpc ds; channel transmission exp(-tau_V k_ch)"),
            "scattering_note": V("absorption only; dust albedo ~0.6 in V would return part of the light, so a pure-absorption "
                                 "model over-attenuates face-on by ~30-50% of the attenuation", "", "", "general RT result", "unverified"),
        },
        "hii_and_young": {
            "wise_hii_catalogue": V({"total": 8000, "known_HII": 1500, "radio_candidates": 2500, "radio_quiet": 4000, "with_distances": 1500},
                                    "objects", "", "Anderson et al. 2014, ApJS 212, 1 (arXiv 1312.6202) abstract", "src",
                                    "concentrated in the arms and the 4-8 kpc molecular ring, more confined to the plane in the inner Galaxy"),
            "SFR": V(1.65, "Msun/yr", 0.19, "Licquia & Newman 2015 (ApJ 806, 96)", "src", "Kroupa IMF; Chomiuk & Povich 2011: 1.9 +-0.4"),
            "L_Halpha_intrinsic": V(float("%.3g" % L_Ha), "erg/s", "+-25%", "SFR with Kennicutt & Evans 2012: log SFR = log L(Ha) - 41.27 [unverified]", "calc",
                                    "before dust; total line light incl. [NII], Hbeta, [OIII], [SII]: %.3g erg/s = %.3g Lsun" % (L_lines, L_lines / 3.828e33)),
            "hii_emission_luminance": V(float("%.3g" % L_hii_Ysun), "Lsun,Y (luminance-equivalent)", "factor 2", "this file", "calc",
                                        "%.2f%% of the stellar luminance: negligible for the whole-galaxy colour, visible as pink knots "
                                        "in the arms at close range" % (100 * L_hii_Ysun / L_tot)),
            "hii_line_colour": V([round(float(v), 4) for v in rgb_hii], "linear sRGB, Y=1", "", "lines: Halpha 1, [NII]6584 0.30, "
                                 "[NII]6548 0.10, Hbeta 1/2.86 (case B), [OIII]5007 0.15, 4959 0.05, [SII] 0.08+0.06 [unverified ratios]",
                                 "calc", "out of gamut, desaturated towards white at constant Y"),
        },
        "luminosity_colour": {
            "M_V_galaxy": V(-21.37, "mag", 0.4, "BHG16 Table 2 (from LNB15 analogues; R0 = 8.2, Rd = 2.6)", "src",
                            "LNB15 Table 3: M_V - 5 log h = -20.74 (+0.37/-0.39) -> -21.51 for h = 0.7; vdKruit 1986 M_B = -20.3, "
                            "B-V 0.83; dVaucouleurs 1983 M_B -20.2, B-V 0.53"),
            "L_V_galaxy_literature": V(float("%.3g" % 10 ** (0.4 * (M_SUN_V + 21.37))), "Lsun,V", "+-40%", "from BHG16 M_V", "calc"),
            "integrated_colours_faceon": V({"U-B": 0.149, "B-V": 0.744, "V-R": 0.541, "R-I": 0.598, "u-r": 2.043, "g-r": 0.682, "r-i": 0.296},
                                           "mag", {"B-V": "+0.068/-0.054", "g-r": "+0.066/-0.056"}, "Licquia, Newman & Brinchmann 2015 Tables 1, 3",
                                           "src", "BHG16 Table 2: B-V 0.73, g-r 0.65, M/L_V = 1.70"),
            "flynn_I_band": V({"L_I_total": 3.8e10, "M_I": -22.3, "L_I_disc": "2.5-3e10", "L_bulge_NIR": 1e10}, "Lsun", "+-0.6e10",
                              "Flynn+06 sect. 5", "src"),
            "model_component_L_V": V({c: float("%.3g" % v) for c, v in L_comp.items()}, "Lsun,V", "+-30%", "this model, integrated",
                                     "calc"),
            "model_component_share_V": V({c: round(v / L_tot, 3) for c, v in L_comp.items()}, "", "", "this model", "calc"),
            "model_L_V_total": V(float("%.3g" % L_tot), "Lsun,V", "+-30%", "this model", "calc", "M_V = %.2f (literature -21.37 +-0.4)" % M_V_intr),
            "model_dust_attenuation": V({"faceon_mag": round(-2.5 * np.log10(L_face_att / L_tot), 3),
                                         "edgeon_mag": round(-2.5 * np.log10(L_edge_att / L_tot), 3),
                                         "faceon_E_B_V": round(float(E_face), 3)}, "mag", "", "this model, absorption only", "calc"),
            "model_intrinsic_B_V": V(round(float(bv_intr), 3), "mag", "", "this model, no dust", "calc"),
            "component_colours": V({k: {**COL[k]} for k in COL}, "linear sRGB, Y=1", "~2-3% per channel for the fit; colour inputs dominate",
                                   "colours -> smooth SED = Sun x r(lambda) fitted to the Bessell UBVRI band ratios relative to the Sun "
                                   "(U-B 0.166, B-V 0.653, V-Rc 0.356, R-I 0.345), integrated against CIE 1931 2deg, XYZ -> sRGB (IEC 61966-2-1)",
                                   "calc", "renderer mapping: thin_old -> thin_disc_old_calibrated, young -> young_arm_light, "
                                           "thick -> thick_disc, bulge/bar/NSD -> bulge_bar, long bar -> thin_disc_old_calibrated"),
            "component_to_colour_map": V(COMP_COL, "", "", "this model", "calc"),
        },
        "external_view": {
            "surface_brightness_V": V({k: round(v, 2) for k, v in sb.items()}, "mag/arcsec^2", "+-0.3",
                                      "this model (absorption-only dust)", "calc",
                                      "literature check: solar column 22.93 (Flynn+06) [src]; Freeman-law disc central 21.65 B (21.0 V) "
                                      "for typical spirals [unverified]"),
            "R25_B_faceon": V(round(R25, 2), "kpc", "+-1.5", "this model", "calc", "Chen+2019 quote R25 = 3 Rd = 7.8 kpc (Rd 2.6)"),
            "R50_V_faceon": V(round(R50, 2), "kpc", "+-0.7", "this model", "calc", "Lian+2024: 5.75 +-0.38 kpc [summary]"),
            "radial_profile_V_faceon": V(prof, "[R kpc, mag/arcsec^2]", "", "this model, ring means with dust", "calc"),
            "observers": V(obs, "", "", "this model (orthographic, total flux through the model's dust)", "calc",
                           "m_V from M31 (765 kpc, Cepheid/TRGB distance [unverified]) and from the LMC; the Galaxy would be a "
                           "naked-eye object (m ~ 3) from M31"),
            "analogues": V({"NGC4565": "edge-on Sb, R ~ 12 Mpc, prominent dust lane and boxy/peanut bulge [unverified]",
                            "M83": "face-on barred SABc [unverified]", "NGC891": "edge-on Sb, closest MW analogue in size and dust lane",
                            "M109/NGC1073/NGC4314": "barred, bar-lens inner structure (BHG16 Fig. 10 compares NGC 4314)"},
                           "", "", "general", "unverified"),
        },
        "rotation": {
            "eilers2019": V({"v_c_R0": 229.0, "dvdR": -1.7, "range_kpc": [5, 25]}, "km/s, km/s/kpc",
                            {"v_c": "+-0.2 stat, 2-5% sys", "dvdR": "+-0.1 stat, 0.46 sys"},
                            "Eilers et al. 2019, ApJ 871, 120 (arXiv 1810.09466) eq. 7", "src",
                            "v_c(R) = 229.0 - 1.7 (R - R0) km/s for 5 < R < 25 kpc; rise inside 5 kpc from the bar (not measured there)"),
            "halo_mcmillan2017": V({"rho0": 0.00854, "r_h": 19.6, "profile": "NFW", "M_vir": 1.37e12}, "Msun/pc^3, kpc, Msun", "",
                                   "McMillan 2017 Table 3", "src", "only for a rotation-curve animation; invisible"),
            "reid2019_theta0": V(236, "km/s", 7, "Reid+2019 Table 3 fit A5 (R0 8.15)", "src"),
        },
        "model_parameters": V(P, "see mwmodel.py", "", "mwmodel.P (adopted values used for the previews)", "calc"),
    }
    with open(OUT_JSON, "w") as f:
        json.dump(J, f, indent=1)
    log("wrote", OUT_JSON)


if __name__ == "__main__":
    main()
