"""Quantitative Milky Way model for the galactic view (density, light, colour, dust).

Frame (galactocentric, right-handed, kpc), same as astropy's Galactocentric:
  origin  = Sgr A* (Galactic centre)
  +x      = from the Sun's projection towards the GC   (Sun at x = -R0)
  +y      = towards l = 90 deg (direction of Galactic rotation at the Sun)
  +z      = towards the North Galactic Pole
  The disc rotates CLOCKWISE seen from +z (NGP).
Azimuth beta (Reid et al. 2019 convention): 0 towards the Sun, increasing in the
direction of rotation:  x = -R cos(beta),  y = +R sin(beta),  beta = atan2(y, -x).

All parameter values live in P (literature) and are copied with sources/trust
into tests/milkyway_model.json by build_model.py.  Luminosity densities are in
L_sun,V per pc^3, surface densities in L_sun,V per pc^2.
"""
import numpy as np

DEG = np.pi / 180.0

P = {
    # ---- frame
    "R0": 8.275,            # kpc, GRAVITY 2021
    "z_sun": 0.0208,        # kpc, Bennett & Bovy 2019
    # ---- thin disc (light)
    "thin_Rd": 2.6,         # kpc, BHG16
    "thin_hz": 0.300,       # kpc, exponential, BHG16
    "thin_SigmaV_R0": 19.92 * 1.10,   # Lsun/pc^2: Flynn+06 solar column x 1.10 arm average (Flynn+06)
    "young_frac": 0.08,     # fraction of thin-disc V light in <~100 Myr stars, concentrated in arms (calc, see md)
    "young_hz": 0.050,      # kpc (OB stars, approx.)
    "young_width_factor": 2.0,  # young-light arm width = factor x Reid maser width
    "young_inner_taper_R": 3.5,  # kpc, star-formation desert inside the bar (exp taper)
    "young_tau_Myr": 20.0,  # mean age of the V-band young light used for the arm drift (DS01 fit: 5.5 J, 17.6 K)
    "spiral_corotation": 6.66,  # kpc, DS01 Table 2 (stellar arm model)
    "V0": 229.0,            # km/s, Eilers+2019
    "old_arm_amp": 0.25,    # old-star arm amplitude (density x (1+A S)), azimuthal mean removed
    "old_width_factor": 3.0,
    # ---- disc edge / flare
    "trunc_R": 14.0,        # kpc, soft truncation
    "trunc_scale": 1.0,     # kpc, e-folding of extra decline beyond trunc_R
    "flare_R": 8.275,       # flare starts at R0
    "flare_scale": 10.0,    # kpc, hz(R) = hz exp((R-R0)/flare_scale) for R > R0
    # ---- thick disc
    "thick_Rd": 2.0,        # kpc, BHG16
    "thick_hz": 0.900,      # kpc, BHG16
    "thick_SigmaV_R0": 2.5, # Lsun/pc^2 (adopted between Flynn+06 4.43 and mass-based ~1.5)
    # ---- bar/bulge: Sormani et al. 2022 analytic fit (mass, 1e10 Msun/kpc^3), scaled
    "bar_angle": 28.0,      # deg, near end at positive l
    "bar_mass_scale": 0.60, # x Sormani masses so that the bulge+bar EXCESS over the exp. discs = 0.97e10 Msun
    "bar_ML_V": 3.0,        # M/L_V of old bulge population (Kroupa)
    "longbar_ML_V": 2.0,
    # ---- nuclear stellar disc
    "nsd_mass": 1.4e9, "nsd_R": 0.075, "nsd_hz": 0.045, "nsd_ML_V": 2.5,
    # ---- warp (Chen et al. 2019 Cepheids, power law)
    "warp_Rw": 7.72, "warp_a": 0.060, "warp_b": 1.33, "warp_phiw": 17.5,
    # ---- dust (Drimmel & Spergel 2001 disc, Reid 2019 arm geometry)
    "dust_hr": 2.26 * 8.275 / 8.0,   # kpc (0.28 R0)
    "dust_hz": 0.1344,      # kpc, sech^2 scale
    "dust_flare_R": 4.40, "dust_flare_k": 0.0148,   # kpc, kpc/kpc
    "dust_hole_R": 0.5 * 8.275, "dust_hole_w": 0.25 * 8.275,
    "dust_arm_amp": 3.0,    # arm-centre dust excess (x disc) before ring normalisation
    "AV_per_kpc_R0": 1.0,   # mag/kpc, azimuthal-mean midplane extinction at R0 (calibration)
}

# Reid et al. 2019 Table 2 (R0 = 8.15 kpc in that paper).  beta in deg (0 = Sun, + = rotation).
REID_T2 = {
    "3kpc_near": dict(N=3,  l_tan=337.0, data=(15, 18),   beta_kink=15, R_kink=3.52, psi_lt=-4.2, psi_gt=-4.2, w=0.18),
    "Norma":     dict(N=11, l_tan=327.5, data=(5, 54),    beta_kink=18, R_kink=4.46, psi_lt=-1.0, psi_gt=19.5, w=0.14),
    "Sct_Cen":   dict(N=36, l_tan=306.1, data=(0, 104),   beta_kink=23, R_kink=4.91, psi_lt=14.1, psi_gt=12.1, w=0.23),
    "Sgr_Car":   dict(N=35, l_tan=285.6, data=(2, 97),    beta_kink=24, R_kink=6.04, psi_lt=17.1, psi_gt=1.0,  w=0.27),
    "Local":     dict(N=28, l_tan=None,  data=(-8, 34),   beta_kink=9,  R_kink=8.26, psi_lt=11.4, psi_gt=11.4, w=0.31),
    "Perseus":   dict(N=41, l_tan=None,  data=(-23, 115), beta_kink=40, R_kink=8.87, psi_lt=10.3, psi_gt=8.7,  w=0.35),
    "Outer":     dict(N=11, l_tan=None,  data=(-16, 71),  beta_kink=18, R_kink=12.24, psi_lt=3.0, psi_gt=9.4,  w=0.65),
}
REID_R0 = 8.15


def reid_R(name, beta_deg):
    """Arm centre radius (kpc, Reid's R0 = 8.15 kpc scale): ln(R/Rk) = -(beta - beta_k) tan(psi)."""
    a = REID_T2[name]
    beta_deg = np.asarray(beta_deg, float)
    psi = np.where(beta_deg <= a["beta_kink"], a["psi_lt"], a["psi_gt"])
    return a["R_kink"] * np.exp(-(beta_deg - a["beta_kink"]) * DEG * np.tan(psi * DEG))


def _seg(b0, b1, R0_, psi, status, note=""):
    """Log-spiral segment from unwrapped azimuth b0 to b1 (deg), radius R0_ at b0 (Reid scale)."""
    return dict(beta_start=float(b0), beta_end=float(b1), R_start=round(float(R0_), 4), psi=round(float(psi), 3),
                status=status, note=note)


def _seg_R(s, b):
    return s["R_start"] * np.exp(-(np.asarray(b, float) - s["beta_start"]) * DEG * np.tan(s["psi"] * DEG))


def _table_segs(name, b_hi, b_lo, offset=0.0):
    """Measured segments of arm `name` from b_hi down to b_lo (outward), split at the kink."""
    a = REID_T2[name]
    bk = a["beta_kink"]
    segs = []
    note = "Reid+2019 Table 2 fit to maser parallaxes"
    if b_hi > bk:
        segs.append(_seg(b_hi + offset, max(bk, b_lo) + offset, reid_R(name, b_hi), a["psi_gt"], "measured", note))
    if b_lo < bk:
        top = min(bk, b_hi)
        segs.append(_seg(top + offset, b_lo + offset, reid_R(name, top), a["psi_lt"], "measured", note))
    return segs


def _bridge(b0, R0_, b1, R1_, status, note):
    psi = np.degrees(np.arctan(np.log(R1_ / R0_) / (-(b1 - b0) * DEG)))
    return _seg(b0, b1, R0_, psi, status, note)


def build_arms():
    """Explicit arm centre-lines: ordered lists of log-spiral segments, inner end first, unwrapped
    azimuth decreasing outwards (Reid scale, R0 = 8.15 kpc).
    status: measured | tangency | co_traced | gaia_young | joined | extrapolated."""
    A = {}
    # Norma - Outer (one arm; Reid 2019 sect. 3.2.1)
    s = _table_segs("Norma", 54, 5)
    s.append(_seg(5, -60, reid_R("Norma", 5), -1.0, "tangency",
                  "Norma pitch continued past its 4th-quadrant CO/HI tangency (l = 327.5 deg prior)"))
    Ro = float(reid_R("Outer", 130))
    s.append(_bridge(-60, float(reid_R("Norma", -60)), 130 - 360, Ro, "joined",
                     "behind the GC, unmeasured: Norma joined to the Outer arm as in Reid+2019 Fig. 1"))
    s.append(_seg(130 - 360, 71 - 360, Ro, 9.4, "extrapolated", "Outer-arm pitch continued inward (far 1st quadrant)"))
    s += _table_segs("Outer", 71, -16, offset=-360)
    s.append(_seg(-16 - 360, -120 - 360, reid_R("Outer", -16), 3.0, "extrapolated", "Outer arm into the 3rd quadrant"))
    A["Norma_Outer"] = s
    # Scutum - Centaurus - OSC
    s = _table_segs("Sct_Cen", 104, 0)
    s.append(_seg(0, -240, reid_R("Sct_Cen", 0), 14.1, "co_traced",
                  "Centaurus tangency (l = 306 deg), then behind the GC to the Outer-Scutum-Centaurus arm "
                  "(CO: Dame & Thaddeus 2011; maser G007.47+00.05, Sanna+2017)"))
    A["Sct_Cen_OSC"] = s
    # Sagittarius - Carina
    s = [_bridge(225, 4.243, 97, float(reid_R("Sgr_Car", 97)), "extrapolated",
                 "inner end taken to the bar near (X,Y) = (-3,-3) kpc by symmetry with Norma (Reid+2019 3.2.3)")]
    s += _table_segs("Sgr_Car", 97, 2)
    s.append(_seg(2, -33, reid_R("Sgr_Car", 2), 17.1, "tangency", "to the Carina tangency (l = 283 deg prior)"))
    s.append(_seg(-33, -200, reid_R("Sgr_Car", -33), 10.0, "co_traced",
                  "pitch 10 deg to follow the CO l-v trace of the Carina arm (Reid+2019 3.2.3)"))
    A["Sgr_Car"] = s
    # Perseus
    s = [_seg(262, 115, float(reid_R("Perseus", 262)), 8.7, "extrapolated",
              "inner part through the far 4th quadrant; may start near (X,Y) = (-3.5,-0.5) kpc (Reid+2019 3.2.4)")]
    s += _table_segs("Perseus", 115, -23)
    s.append(_seg(-23, -120, reid_R("Perseus", -23), 10.3, "extrapolated",
                  "3rd quadrant: star formation weakens (Koo+2017); Gaia DR3 sees an outer continuation"))
    A["Perseus"] = s
    # Local (Orion) arm: isolated segment
    s = _table_segs("Local", 34, -8)
    s.append(_seg(-8, -40, reid_R("Local", -8), 11.4, "gaia_young",
                  "Gaia EDR3 young stars: the Local arm extends >= 4 kpc into the 3rd quadrant (Poggio+2021)"))
    A["Local"] = s
    # 3-kpc near arm (bar-related, optional)
    A["3kpc_near"] = [_seg(18, 15, reid_R("3kpc_near", 18), -4.2, "measured", "bar-related, 3 sources only")]
    for segs in A.values():         # enforce continuity
        for i in range(1, len(segs)):
            segs[i]["R_start"] = round(float(_seg_R(segs[i - 1], segs[i - 1]["beta_end"])), 4)
    return A


ARMS = build_arms()
ARM_SET_MAJOR = ["Norma_Outer", "Sct_Cen_OSC", "Sgr_Car", "Perseus", "Local"]


def arm_width(R):
    """Gaussian 1-sigma width (kpc) of the young-star arms, Reid+2019: 336 pc + 36 pc/kpc (R - 8.15)."""
    return np.maximum(0.336 + 0.036 * (R - REID_R0), 0.10)


def arm_field(x, y, width_factor=1.0, arms=ARM_SET_MAJOR, statuses=None, drift=None, taper_deg=15.0):
    """Max over arms of exp(-d^2 / 2 sigma^2) in the plane; d = perpendicular distance to the arm
    centre line.  Reid radii (R0 = 8.15) are scaled by R0/8.15.
    statuses: optional set of segment statuses to include (e.g. {'measured'} for a 'measured only' view).
    drift: optional function dbeta_deg(R_kpc) -> azimuthal offset of the population from the gas/maser
           arm (positive = downstream in the sense of rotation), e.g. young_drift().
    taper_deg: the free ends of each arm (or of each kept segment) fade out linearly over this azimuth."""
    s = P["R0"] / REID_R0
    Rk = np.hypot(x, y)
    R = Rk / s
    beta = np.degrees(np.arctan2(y, -x))
    if drift is not None:
        beta = beta - drift(Rk)
    out = np.zeros_like(R)
    for arm in arms:
        segs = ARMS[arm]
        b_in, b_out = segs[0]["beta_start"], segs[-1]["beta_end"]
        for sg in segs:
            if statuses is not None and sg["status"] not in statuses:
                continue
            lo, hi = sorted((sg["beta_start"], sg["beta_end"]))
            e_hi, e_lo = (hi, lo) if statuses is not None else (b_in, b_out)
            for k in range(-2, 2):
                b = beta + 360.0 * k
                inr = (b >= lo) & (b <= hi)
                if not inr.any():
                    continue
                Ra = _seg_R(sg, b)
                d = np.abs(R - Ra) * np.cos(sg["psi"] * DEG) * s
                w = arm_width(Ra) * width_factor
                t = np.clip((b - e_lo) / taper_deg, 0, 1) * np.clip((e_hi - b) / taper_deg, 0, 1)
                out = np.maximum(out, np.where(inr, t * np.exp(-0.5 * (d / w) ** 2), 0.0))
    return out


def young_drift(R_kpc):
    """Azimuthal offset (deg) of stars of mean age tau from their birth arm for a rigidly rotating
    pattern and a flat rotation curve (Drimmel & Spergel 2001 eq. 29): dphi = V0 tau (1/R - 1/R_C)."""
    V0tau = P["V0"] * P["young_tau_Myr"] * 1.0227e-3      # km/s * Myr -> kpc
    return np.degrees(V0tau * (1.0 / np.maximum(R_kpc, 0.5) - 1.0 / P["spiral_corotation"]))


# ------------------------------------------------------------------ geometry helpers
def warp_z(R, beta_deg):
    """Midplane height (kpc) of the warped disc, Chen et al. 2019 power-law model.
    Chen's azimuth runs in the direction of rotation from the Sun (same sense as beta);
    z > 0 (north) peaks at beta = phi_w + 90 deg (towards the 1st/2nd quadrants)."""
    Rw, a, b, pw = P["warp_Rw"], P["warp_a"], P["warp_b"], P["warp_phiw"]
    dR = np.clip(R * 8.0 / P["R0"] - Rw, 0, None)   # Chen used R0 = 8.0 kpc
    return a * dR ** b * np.sin((beta_deg - pw) * DEG)


def trunc(R):
    t = P["trunc_R"]
    return np.where(R > t, np.exp(-(R - t) / P["trunc_scale"]), 1.0)


def flare(R):
    return np.where(R > P["flare_R"], np.exp((R - P["flare_R"]) / P["flare_scale"]), 1.0)


def ring_mean(fun, R_grid, nphi=720):
    """Azimuthal mean of a planar field fun(x, y) on rings of radius R_grid."""
    phi = np.linspace(0, 2 * np.pi, nphi, endpoint=False)
    RR, PP = np.meshgrid(R_grid, phi, indexing="ij")
    return fun(RR * np.cos(PP), RR * np.sin(PP)).mean(axis=1)


# ------------------------------------------------------------------ Sormani 2022 bar (mass)
S22 = dict(rho1=0.316, x1=0.490, y1=0.392, z1=0.229, cpar=1.991, cperp=2.232, m=0.873, alpha=0.626,
           n=1.940, c=1.342, xc=0.751, yc=0.469, rcut=4.370,
           rho2=0.050, x2=5.364, y2=0.959, z2=0.611, n2=3.051, cp2=0.970, R2out=3.190, R2in=0.558,
           n2out=16.731, n2in=3.196,
           rho3=1743.049, x3=0.478, y3=0.267, z3=0.252, n3=0.980, cp3=1.879, R3out=2.204, R3in=7.607,
           n3out=-27.291, n3in=1.630)


def _sech(u):
    return 1.0 / np.cosh(np.clip(u, -300, 300))


def bar_frame(x, y):
    a = P["bar_angle"] * DEG
    ux, uy = -np.cos(a), np.sin(a)          # major axis, towards the near end (l > 0)
    return x * ux + y * uy, -x * uy + y * ux


def s22_bar1(xb, yb, z, p=S22):
    a = (((np.abs(xb) / p["x1"]) ** p["cperp"] + (np.abs(yb) / p["y1"]) ** p["cperp"]) ** (p["cpar"] / p["cperp"])
         + (np.abs(z) / p["z1"]) ** p["cpar"]) ** (1 / p["cpar"])
    ap = np.sqrt(((xb + p["c"] * z) / p["xc"]) ** 2 + (yb / p["yc"]) ** 2)
    am = np.sqrt(((xb - p["c"] * z) / p["xc"]) ** 2 + (yb / p["yc"]) ** 2)
    r2 = xb * xb + yb * yb + z * z
    return p["rho1"] * _sech(a ** p["m"]) * (1 + p["alpha"] * (np.exp(-ap ** p["n"]) + np.exp(-am ** p["n"]))) \
        * np.exp(-r2 / p["rcut"] ** 2)


def s22_bari(xb, yb, z, i, p=S22):
    k = str(i)
    cp = p["cp" + k]
    a = ((np.abs(xb) / p["x" + k]) ** cp + (np.abs(yb) / p["y" + k]) ** cp) ** (1 / cp)
    R = np.sqrt(xb * xb + yb * yb) + 1e-6
    return p["rho" + k] * np.exp(-a ** p["n" + k]) * _sech(z / p["z" + k]) ** 2 \
        * np.exp(-(R / p["R" + k + "out"]) ** p["n" + k + "out"]) * np.exp(-(p["R" + k + "in"] / R) ** p["n" + k + "in"])


# ------------------------------------------------------------------ emissivities
class Model:
    """Evaluates luminosity densities (Lsun,V/pc^3) of each component and dust tau_V per kpc."""

    def __init__(self, plane_x, plane_y):
        """plane_x/plane_y: 1-D coordinate axes (kpc) of the in-plane grid on which arm maps are cached."""
        self.gx, self.gy = plane_x, plane_y
        X, Y = np.meshgrid(plane_x, plane_y, indexing="ij")
        self.X, self.Y = X, Y
        self.R = np.hypot(X, Y)
        self.beta = np.degrees(np.arctan2(Y, -X))
        Rg = np.linspace(0.0, 25.0, 501)
        self.Rg = Rg
        wf_y, wf_o = P["young_width_factor"], P["old_width_factor"]
        mean_y = ring_mean(lambda a, b: arm_field(a, b, wf_y, drift=young_drift), Rg)
        mean_o = ring_mean(lambda a, b: arm_field(a, b, wf_o), Rg)
        mean_d = ring_mean(lambda a, b: arm_field(a, b, 1.0), Rg)
        self.S_young = arm_field(X, Y, wf_y, drift=young_drift)
        self.S_old = arm_field(X, Y, wf_o)
        self.S_dust = arm_field(X, Y, 1.0)
        R = self.R
        self.norm_young = np.interp(R, Rg, np.maximum(mean_y, 0.15))
        self.norm_old = np.interp(R, Rg, 1 + P["old_arm_amp"] * mean_o)
        self.norm_dust = np.interp(R, Rg, 1 + P["dust_arm_amp"] * mean_d)
        self.zw = warp_z(R, self.beta)
        # surface densities (Lsun/pc^2), azimuthal means follow the exponential profiles
        R0 = P["R0"]
        self.Sig_thin = P["thin_SigmaV_R0"] * np.exp(-(R - R0) / P["thin_Rd"]) * trunc(R)
        self.Sig_thick = P["thick_SigmaV_R0"] * np.exp(-(R - R0) / P["thick_Rd"]) * trunc(R)
        taper = 1 - np.exp(-(R / P["young_inner_taper_R"]) ** 4)
        self.Sig_young = P["young_frac"] * self.Sig_thin * taper * self.S_young / self.norm_young
        self.Sig_old = (1 - P["young_frac"]) * self.Sig_thin * (1 + P["old_arm_amp"] * self.S_old) / self.norm_old
        self.hz_thin = P["thin_hz"] * flare(R)
        self.hz_thick = P["thick_hz"] * flare(R)
        self.hz_young = P["young_hz"] * flare(R)
        # dust: tau_V per kpc in the midplane, before normalisation
        hr = P["dust_hr"]
        Rh, wh = P["dust_hole_R"], P["dust_hole_w"]
        rad = np.where(R >= Rh, np.exp(-R / hr), np.exp(-Rh / hr) * np.exp(-((R - Rh) / wh) ** 2))
        self.dust_mid = rad * (1 + P["dust_arm_amp"] * self.S_dust) / self.norm_dust
        self.hz_dust = np.where(R > P["dust_flare_R"], P["dust_hz"] + P["dust_flare_k"] * (R - P["dust_flare_R"]), P["dust_hz"])
        # calibrate: azimuthal-mean midplane A_V at R0 = AV_per_kpc_R0 (tau = A/1.086)
        radR0 = np.exp(-R0 / hr)
        self.dust_k = P["AV_per_kpc_R0"] / 1.0857 / radR0
        self.dust_mid *= self.dust_k
        # bar luminosity scale: Sormani units 1e10 Msun/kpc^3 = 10 Msun/pc^3
        self.bar_s = P["bar_mass_scale"] * 10.0

    # ---- evaluators at physical points (kpc); cached plane maps use nearest-grid lookup
    def _idx(self, x, y):
        dx = self.gx[1] - self.gx[0]
        ix = np.clip(np.rint((x - self.gx[0]) / dx).astype(np.int32), 0, len(self.gx) - 1)
        iy = np.clip(np.rint((y - self.gy[0]) / dx).astype(np.int32), 0, len(self.gy) - 1)
        return ix, iy

    def components(self, x, y, z):
        """dict of V-band luminosity densities (Lsun/pc^3) at points (x, y, z) in kpc (broadcastable)."""
        x, y, z = np.broadcast_arrays(x, y, z)
        ix, iy = self._idx(x, y)
        zz = z - self.zw[ix, iy]
        out = {}
        h = self.hz_thin[ix, iy]
        out["thin_old"] = self.Sig_old[ix, iy] / (2e3 * h) * np.exp(-np.abs(zz) / h)
        h = self.hz_young[ix, iy]
        out["young"] = self.Sig_young[ix, iy] / (2e3 * h) * np.exp(-np.abs(zz) / h)
        h = self.hz_thick[ix, iy]
        out["thick"] = self.Sig_thick[ix, iy] / (2e3 * h) * np.exp(-np.abs(zz) / h)
        xb, yb = bar_frame(x, y)
        out["bulge_bar"] = self.bar_s * (s22_bar1(xb, yb, z) + s22_bari(xb, yb, z, 2)) / P["bar_ML_V"]
        out["long_bar"] = self.bar_s * s22_bari(xb, yb, z, 3) / P["longbar_ML_V"]
        Rn = np.hypot(x, y)
        rho_nsd = P["nsd_mass"] / (4 * np.pi * (P["nsd_R"] * 1e3) ** 2 * P["nsd_hz"] * 1e3)
        out["nsd"] = rho_nsd * np.exp(-Rn / P["nsd_R"]) * np.exp(-np.abs(z) / P["nsd_hz"]) / P["nsd_ML_V"]
        return out

    def dust(self, x, y, z):
        """tau_V per kpc at points (x, y, z)."""
        x, y, z = np.broadcast_arrays(x, y, z)
        ix, iy = self._idx(x, y)
        zz = z - self.zw[ix, iy]
        return self.dust_mid[ix, iy] * _sech(zz / self.hz_dust[ix, iy]) ** 2


# ------------------------------------------------------------------ extinction law
def ccm_A_over_AV(lam_nm, Rv=3.1):
    """Cardelli, Clayton & Mathis 1989 optical/NIR law (0.303-3.3 um)."""
    x = 1000.0 / np.asarray(lam_nm, float)
    a = np.zeros_like(x); b = np.zeros_like(x)
    ir = x < 1.1
    a[ir] = 0.574 * x[ir] ** 1.61; b[ir] = -0.527 * x[ir] ** 1.61
    op = ~ir
    y = x[op] - 1.82
    a[op] = 1 + 0.17699 * y - 0.50447 * y**2 - 0.02427 * y**3 + 0.72085 * y**4 + 0.01979 * y**5 - 0.77530 * y**6 + 0.32999 * y**7
    b[op] = 1.41338 * y + 2.28305 * y**2 + 1.07233 * y**3 - 5.38434 * y**4 - 0.62251 * y**5 + 5.30260 * y**6 - 2.09002 * y**7
    return a + b / Rv


# ------------------------------------------------------------------ frame transforms
def icrs_to_galactic_matrix(ra_gp=192.85948, dec_gp=27.12825, l_omega=32.93192):
    """Rotation matrix A with r_gal = A @ r_icrs (unit vectors), from the ICRS position of the
    North Galactic Pole and the galactic longitude of the ascending node of the galactic plane on
    the equator (Hipparcos 1997, Vol. 1, Sect. 1.5.3)."""
    a, d, lo = np.radians(ra_gp), np.radians(dec_gp), np.radians(l_omega)
    z_gal = np.array([np.cos(d) * np.cos(a), np.cos(d) * np.sin(a), np.sin(d)])     # NGP
    # ascending node of the galactic plane on the equator: RA = ra_gp + 90 deg, Dec = 0
    node = np.array([np.cos(a + np.pi / 2), np.sin(a + np.pi / 2), 0.0])
    # the node has galactic longitude l_omega: x_gal = cos(lo) node - sin(lo) (z x node)
    w = np.cross(z_gal, node)
    x_gal = np.cos(lo) * node - np.sin(lo) * w
    y_gal = np.cross(z_gal, x_gal)
    return np.vstack([x_gal, y_gal, z_gal])


def lb_to_vec(l_deg, b_deg):
    l, b = np.radians(l_deg), np.radians(b_deg)
    return np.array([np.cos(b) * np.cos(l), np.cos(b) * np.sin(l), np.sin(b)])


def helio_gal_to_galcen(l_deg, b_deg, d_kpc, R0=None, z_sun=None, exact=True):
    """Heliocentric galactic (l, b, d) -> galactocentric Cartesian (kpc), astropy-style.
    exact=True: GC direction = Sgr A* (l=359.9442, b=-0.0462), then tilt so the Sun is z_sun
    above the plane (astropy Galactocentric, roll = 0).  exact=False: simple shift."""
    R0 = P["R0"] if R0 is None else R0
    z_sun = P["z_sun"] if z_sun is None else z_sun
    v = lb_to_vec(l_deg, b_deg) * d_kpc
    if not exact:
        return np.array([v[0] - np.sqrt(R0**2 - z_sun**2), v[1], v[2] + z_sun])
    lgc, bgc = np.radians(359.94422), np.radians(-0.04617)
    Rz = np.array([[np.cos(lgc), np.sin(lgc), 0], [-np.sin(lgc), np.cos(lgc), 0], [0, 0, 1]])
    Ry = np.array([[np.cos(bgc), 0, np.sin(bgc)], [0, 1, 0], [-np.sin(bgc), 0, np.cos(bgc)]])
    v = Ry @ Rz @ v                    # GC now on +x
    v = v - np.array([R0, 0, 0])
    th = np.arcsin(z_sun / R0)
    H = np.array([[np.cos(th), 0, np.sin(th)], [0, 1, 0], [-np.sin(th), 0, np.cos(th)]])
    return H @ v
