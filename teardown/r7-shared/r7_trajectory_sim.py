"""R-7 8K71PS (M1-1PS, Sputnik 1, 4 Oct 1957) point-mass ascent model.  Stdlib only.

2D, in the orbital plane, inertial frame, spherical Earth.  Earth rotation is folded in
as the in-plane component of the launch site's eastward speed (and the air co-rotates with
that in-plane speed), which is what matters for the speed budget.

    python r7_trajectory_sim.py              # table every 5 s + events + orbit, calibrated program
    python r7_trajectory_sim.py --calibrate  # refine pitch program + booster throttle time (~20 s)
    python r7_trajectory_sim.py --calibrate --full  # coarse grid first, then refine (~1.5 min)
    python r7_trajectory_sim.py --csv out.csv  # dense (0.5 s) table for the page / film

Calibration targets (FACTS.md 4b): 228.6 km and 0.35 deg path angle at the 295.4 s cutoff and
a 947 km apogee.  Free parameters: stage-1 tilt at separation, tilt-curve exponent, stage-2
linear-tangent rate, and the booster drop-to-73 % time (lands at T+101.8 s, cf. lpre "100 s").

Sources and flags are in FACTS.md (section 4).  Short version:
  [S] masses at liftoff: 4 x 42.0 t boosters + 99.1 t core = 267.1 t (RSW sputnik_lv)
  [S] booster thrust 80.9 tf SL / 99.4 tf vac each (RSW); core ~92-93 tf vac (RSW 93.2)
  [S] nozzle exits 0.720 m main x4, 0.310 m vernier (lpre.de Table 3/4) -> exit areas
  [S] 8D74PS/8D75PS Isp = 8D74/8D75 minus 5 s / 6 s (lpre.de)
  [S] booster drop to intermediate-1 stage near the 100th second on 8D74PS (lpre.de); calibrated 101.8 s
  [S] boosters to main stage 6 s after lift-off contact (lpre.de)
  [S] SOB failure at T+16 s -> core chamber pressure ~4 % high for the rest of the burn (RSW)
  [S] booster sep T+116.38 s; core cutoff T+295.4 s; PS-1 separation T+314.5 s (RSW)
  [S] at cutoff: 228.6 km, 7,780 m/s (Earth-relative), path angle ~0.35 deg (RSW)
  [S] orbit 228 x 947 km (initial), 65.1 deg (RSW)
  [E] drag coefficients, pitch program shape, vertical-rise time, intermediate-stage levels
"""
import math, sys

R = 6371.0e3; MU = 3.986004e14; G0 = 9.80665; P0 = 101325.0
LAT = math.radians(45.92)                       # Site 1 [S]
INC = math.radians(65.1)                        # [S]
AZ = math.asin(math.cos(INC) / math.cos(LAT))   # launch azimuth ~37.3 deg [D]
V_ROT = 465.1 * math.cos(LAT) * math.sin(AZ)    # in-plane Earth-rotation speed ~196 m/s [D]

# --- engines (per block) -------------------------------------------------------------
A_MAIN = math.pi / 4 * 0.720 ** 2               # main chamber exit [S lpre]
A_VERN = math.pi / 4 * 0.310 ** 2               # vernier exit [S lpre]
AE_B = 4 * A_MAIN + 2 * A_VERN                  # RD-107: 1.78 m^2
AE_A = 4 * A_MAIN + 4 * A_VERN                  # RD-108: 1.93 m^2
FB_VAC = 99.4 * 1000 * G0                       # 974.8 kN per booster [S RSW]
ISPB_VAC = 3067.0 - 5 * G0                      # 8D74PS: 3018 m/s [S lpre, -5 s]
MDOT_B = FB_VAC / ISPB_VAC                      # 323 kg/s per booster [D]
ISPA_VAC = 3087.0 - 6 * G0                      # 8D75PS: 3028 m/s [S lpre, -6 s]
MDOT_A = 298.8                                  # nominal, sized so core = 7.5 t at 295.4 s [D]
FA_VAC = MDOT_A * ISPA_VAC                      # 905 kN = 92.2 tf [D] (RSW 93.2 tf)
SOB_FACTOR = 1.04                               # +4 % after T+16 s [S RSW]

# --- masses at liftoff ----------------------------------------------------------------
M_BOOST = 42.0e3                                # each, 168.0 t / 4 [S]
M_CORE = 99.1e3                                 # incl. PS-1 + fairing [S]
T_SEP = 116.38; T_CUT = 295.4; T_PS = 314.5     # [S]

# --- aerodynamics [E] -----------------------------------------------------------------
S1 = math.pi / 4 * (2.95 ** 2 + 4 * 2.68 ** 2)  # 29.4 m^2 frontal, full stack
S2 = math.pi / 4 * 2.95 ** 2                    # 6.83 m^2 core alone
CD_PTS = [(0, 0.30), (0.8, 0.32), (1.05, 0.55), (1.3, 0.50), (2.0, 0.38), (3.0, 0.30),
          (5.0, 0.25), (10, 0.22)]


def cd(M):
    for (a, ca), (b, cb) in zip(CD_PTS, CD_PTS[1:]):
        if M <= b:
            return ca + (cb - ca) * (M - a) / (b - a)
    return CD_PTS[-1][1]


def atm(h):
    """US76 piecewise (p, rho, speed of sound)."""
    if h < 11000: T = 288.15 - 0.0065 * h; p = 101325 * (T / 288.15) ** 5.2559
    elif h < 20000: T = 216.65; p = 22632 * math.exp(-(h - 11000) / 6341.6)
    elif h < 32000: T = 216.65 + 0.001 * (h - 20000); p = 5474.9 * (T / 216.65) ** -34.163
    elif h < 47000: T = 228.65 + 0.0028 * (h - 32000); p = 868.02 * (T / 228.65) ** -12.201
    elif h < 51000: T = 270.65; p = 110.91 * math.exp(-(h - 47000) / 7922)
    elif h < 71000: T = 270.65 - 0.0028 * (h - 51000); p = 66.939 * (T / 270.65) ** 12.201
    elif h < 86000: T = 214.65 - 0.002 * (h - 71000); p = 3.9564 * math.exp(-(h - 71000) / 5800)
    else: T = 186.9; p = 0.3734 * math.exp(-(h - 86000) / 6500.0)
    return p, p / (287.05 * T), math.sqrt(1.4 * 287.05 * T)


def booster_level(t, t_thr=100.0):
    """Fraction of main-stage flow.  T=0 = lift-off contact (lpre: RD-108 to main, RD-107 to
    intermediate-2 ~85 %).  Main stage 6 s after lift-off.  8D74PS to intermediate-1 (~73 %)
    at 100 s of flight [E: lpre says '100th second of operation']."""
    if t < 1.0: return 0.80 + 0.05 * t
    if t < 6.0: return 0.85
    if t < 7.0: return 0.85 + 0.15 * (t - 6.0)
    if t < t_thr: return 1.0
    if t < t_thr + 1.0: return 1.0 - 0.27 * (t - t_thr)
    return 0.73


def core_level(t):
    if t < 16.0: return 1.0
    if t < 17.0: return 1.0 + (SOB_FACTOR - 1.0) * (t - 16.0)
    return SOB_FACTOR


# --- pitch program [E] ----------------------------------------------------------------
T_VERT = 10.0          # vertical rise [E]
PROG = dict(th_sep=60.0, k=1.15, c=0.0)   # replaced by calibrated values below


def pitch_from_vertical(t, P):
    """Stage 1: theta = th_sep * x^k, x=(t-T_VERT)/(T_SEP-T_VERT).
    Stage 2: linear-tangent law on the elevation phi above local horizontal:
    tan(phi) = tan(phi_sep) - c*(t - T_SEP)  (phi may go negative = nose below horizon)."""
    if t < T_VERT: return 0.0
    if t < T_SEP:
        x = (t - T_VERT) / (T_SEP - T_VERT)
        return math.radians(P['th_sep']) * x ** P['k']
    phi0 = math.radians(90.0 - P['th_sep'])
    phi = math.atan(math.tan(phi0) - P['c'] * (t - T_SEP))
    return math.pi / 2 - phi


def run(P, dt=0.02, t_end=T_PS, record=5.0):
    r = R; th = 0.0; vr = 0.0; vt = V_ROT          # inertial polar state
    mb = M_BOOST; ma = M_CORE; t = 0.0
    rows = []; ev = {}; nextrec = 0.0
    qmax = (0, 0)
    while t <= t_end + 1e-9:
        h = r - R; p, rho, a = atm(max(h, 0.0))
        stage1 = t < T_SEP
        # air co-rotates: in-plane air speed V_ROT*(r/R)
        ur = vr; ut = vt - V_ROT * r / R; vrel = math.hypot(ur, ut)
        if t < T_CUT:
            la = core_level(t)
            Fa = la * FA_VAC - p * AE_A; mda = la * MDOT_A
        else:
            Fa = 0.0; mda = 0.0
        if stage1:
            lb = booster_level(t, P.get('t_thr', 100.0))
            Fb = 4 * (lb * FB_VAC - p * AE_B); mdb = 4 * lb * MDOT_B
        else:
            Fb = 0.0; mdb = 0.0
        m = ma + (4 * mb if stage1 else 0.0)
        F = Fa + Fb
        S = S1 if stage1 else S2
        q = 0.5 * rho * vrel * vrel
        D = q * S * cd(vrel / a) if vrel > 0 else 0.0
        thp = pitch_from_vertical(t, P)
        Fr = F * math.cos(thp); Ft = F * math.sin(thp)
        Dr = -D * ur / vrel if vrel > 0 else 0.0; Dt = -D * ut / vrel if vrel > 0 else 0.0
        ar = (Fr + Dr) / m - MU / r ** 2 + vt * vt / r
        at = (Ft + Dt) / m - vr * vt / r
        if q > qmax[1]: qmax = (t, q, h, vrel)
        gam = math.degrees(math.atan2(ur, ut)) if vrel > 1 else 90.0
        if t + 1e-9 >= nextrec:
            rows.append(dict(t=t, h=h, x=R * th - V_ROT * t, v=vrel, vi=math.hypot(vr, vt),
                             gam=gam, m=m, F=F, g=math.hypot(Fr + Dr, Ft + Dt) / m / G0,
                             q=q, M=vrel / a, pitch=math.degrees(thp)))
            nextrec += record
        for name, tt in (("sep", T_SEP), ("cut", T_CUT)):
            if name not in ev and t + dt > tt:
                ev[name] = dict(t=tt, h=h, x=R * th - V_ROT * t, v=vrel, vi=math.hypot(vr, vt),
                                gam=gam, m=m, mb=mb, ma=ma)
        # integrate (semi-implicit Euler, dt small)
        vr += ar * dt; vt += at * dt; r += vr * dt; th += vt / r * dt
        ma -= mda * dt
        if stage1: mb -= mdb / 4 * dt
        t += dt
    # orbit from final inertial state
    v2 = vr * vr + vt * vt; en = v2 / 2 - MU / r; sma = -MU / (2 * en)
    hmom = r * vt; e = math.sqrt(max(0.0, 1 + 2 * en * hmom * hmom / MU ** 2))
    ev['orbit'] = dict(per=(sma * (1 - e) - R) / 1e3, apo=(sma * (1 + e) - R) / 1e3,
                       T=2 * math.pi * math.sqrt(sma ** 3 / MU) / 60, a=sma / 1e3, e=e)
    ev['qmax'] = qmax
    return rows, ev


def miss(P):
    _, ev = run(P, dt=0.05, record=1e9)
    c = ev['cut']; o = ev['orbit']
    return (((c['h'] - 228.6e3) / 2e3) ** 2 + ((c['gam'] - 0.35) / 0.3) ** 2
            + ((o['apo'] - 947.0) / 20.0) ** 2), ev


def calibrate(full=False):
    if not full:   # local refinement from the stored program
        P = dict(CAL); P.setdefault('t_thr', 100.0); f, ev = miss(P)
        best = (f, P, ev)
        return refine(best)
    best = None
    for th_sep in [x * 1.0 for x in range(50, 76, 1)]:
        for k in (0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5):
            for c in [i * 0.0004 for i in range(0, 26)]:
                P = dict(th_sep=th_sep, k=k, c=c)
                f, ev = miss(P)
                if best is None or f < best[0]: best = (f, P, ev)
    best[1]['t_thr'] = 100.0
    return refine(best)


def refine(best):
    f, P, ev = best
    step = dict(th_sep=0.5, k=0.05, c=0.0002, t_thr=1.0)
    for _ in range(200):
        improved = False
        for key in P:
            for s in (+1, -1):
                Q = dict(P); Q[key] += s * step[key]
                fq, evq = miss(Q)
                if fq < f: f, P, ev, improved = fq, Q, evq, True
        if not improved:
            for key in step: step[key] /= 2
    return P, f, ev


CAL = dict(th_sep=65.38, k=1.445, c=0.003921, t_thr=101.8)   # result of --calibrate (FACTS.md 4b)

if __name__ == "__main__":
    if "--calibrate" in sys.argv:
        P, f, ev = calibrate(full="--full" in sys.argv)
        print("calibrated", P, "miss", f)
        print(ev['cut'], ev['orbit'])
        sys.exit()
    P = CAL
    rec = 0.5 if "--csv" in sys.argv else 5.0
    rows, ev = run(P, record=rec)
    if "--csv" in sys.argv:
        fn = sys.argv[sys.argv.index("--csv") + 1]
        with open(fn, "w") as fo:
            fo.write("t_s,alt_km,downrange_km,v_rel_ms,v_inertial_ms,gamma_deg,pitch_from_vertical_deg,"
                     "mass_t,thrust_kN,accel_g,q_kPa,mach\n")
            for w in rows:
                fo.write("%.1f,%.3f,%.3f,%.1f,%.1f,%.3f,%.2f,%.3f,%.1f,%.3f,%.3f,%.2f\n" % (
                    w['t'], w['h'] / 1e3, w['x'] / 1e3, w['v'], w['vi'], w['gam'], w['pitch'],
                    w['m'] / 1e3, w['F'] / 1e3, w['g'], w['q'] / 1e3, w['M']))
        print("wrote", fn); sys.exit()
    print("launch azimuth %.1f deg, in-plane rotation speed %.0f m/s" % (math.degrees(AZ), V_ROT))
    print("booster: F_vac %.0f kN, F_SL %.0f kN, mdot %.0f kg/s; core: F_vac %.0f kN, F_SL %.0f kN, mdot %.1f kg/s"
          % (FB_VAC / 1e3, (FB_VAC - P0 * AE_B) / 1e3, MDOT_B, FA_VAC / 1e3, (FA_VAC - P0 * AE_A) / 1e3, MDOT_A))
    print("program", P)
    print("| t (s) | alt (km) | downrange (km) | V rel (m/s) | V inertial (m/s) | path angle (deg) | pitch from vert (deg) | mass (t) | thrust (kN) | accel (g) | q (kPa) | Mach |")
    print("|---|---|---|---|---|---|---|---|---|---|---|---|")
    for w in rows:
        print("| %.0f | %.1f | %.1f | %.0f | %.0f | %.1f | %.1f | %.1f | %.0f | %.2f | %.1f | %.1f |" % (
            w['t'], w['h'] / 1e3, w['x'] / 1e3, w['v'], w['vi'], w['gam'], w['pitch'], w['m'] / 1e3,
            w['F'] / 1e3, w['g'], w['q'] / 1e3, w['M']))
    s, c, o, qm = ev['sep'], ev['cut'], ev['orbit'], ev['qmax']
    print("max q %.1f kPa at t=%.1f s, h=%.1f km, V=%.0f m/s" % (qm[1] / 1e3, qm[0], qm[2] / 1e3, qm[3]))
    print("booster sep t=%.2f: h=%.1f km x=%.1f km V=%.0f m/s (inertial %.0f) gamma=%.1f; each booster %.2f t; core %.1f t"
          % (s['t'], s['h'] / 1e3, s['x'] / 1e3, s['v'], s['vi'], s['gam'], s['mb'] / 1e3, s['ma'] / 1e3))
    print("core cutoff t=%.1f: h=%.1f km x=%.0f km V=%.0f m/s (inertial %.0f) gamma=%.2f; mass %.2f t"
          % (c['t'], c['h'] / 1e3, c['x'] / 1e3, c['v'], c['vi'], c['gam'], c['ma'] / 1e3))
    print("orbit: %.0f x %.0f km, period %.1f min (a=%.0f km, e=%.4f)" % (o['per'], o['apo'], o['T'], o['a'], o['e']))
