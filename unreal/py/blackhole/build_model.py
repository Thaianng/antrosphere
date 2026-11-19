"""Builds tests/blackhole_model.json and the preview PNGs from sourced inputs.

Run:  python -I build_model.py      (numpy + PIL; bh_tracer.py is numpy only)
Inputs read from the papers in ./papers (text extracted with pdftotext) are typed in below with
their location; everything else is computed here and labelled [calc].
"""
import os, sys, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np
import bh_tracer as T

OUT_JSON = os.path.normpath(os.path.join(HERE, '..', '..', 'tests', 'blackhole_model.json'))
LOG = []


def log(*a):
    s = ' '.join(str(x) for x in a)
    print(s)
    LOG.append(s)


def q(value, unit, unc, source, trust, note=None):
    d = {'value': value, 'unit': unit, 'uncertainty': unc, 'source': source, 'trust': trust}
    if note:
        d['note'] = note
    return d


def rnd(x, n=4):
    if isinstance(x, (list, tuple)):
        return [rnd(v, n) for v in x]
    if isinstance(x, dict):
        return {k: rnd(v, n) for k, v in x.items()}
    if isinstance(x, (float, np.floating)):
        if x == 0 or not np.isfinite(x):
            return float(x)
        return float(f'{x:.{n}g}')
    if isinstance(x, np.integer):
        return int(x)
    return x


# ------------------------------------------------------------------ constants
G = 6.67430e-11; c = 299792458.0; MSUN = 1.98847e30; PC = 3.0856775814913673e16; AU = 1.495978707e11
GM_SUN_C2 = G * MSUN / c**2            # 1476.6 m
MUAS = np.pi / 180 / 3600e6
L_SUN = 3.828e26
YEAR = 365.25 * 86400
k_B = 1.380649e-23
M_SUN_V = 4.81          # Willmer 2018 (Vega)  [unverified, same value as milkyway_model.json]
V_ZERO_JY = 3636.0      # Bessell 1998 V-band zero point [unverified]
LUX_V0 = 2.54e-6        # illuminance of a V = 0 star (same constant as dso_research.md)
CD_MU0 = 10.8e4         # cd/m^2 at 0 V mag/arcsec^2 (same as albedo_check.md)


def theta_g(M, D_pc):
    return M * GM_SUN_C2 / (D_pc * PC) / MUAS


# ------------------------------------------------------------------ colour helpers (CIE 1931 2deg, analytic)
def _g(l, mu, s1, s2):
    s = np.where(l < mu, s1, s2)
    return np.exp(-0.5 * ((l - mu) / s)**2)


def cmf(l):
    """Wyman, Sloan & Shirley 2013 (JCGT 2, 1) multi-lobe fit to the CIE 1931 2-deg CMFs, l in nm."""
    x = 1.056 * _g(l, 599.8, 37.9, 31.0) + 0.362 * _g(l, 442.0, 16.0, 26.7) - 0.065 * _g(l, 501.1, 20.4, 26.2)
    y = 0.821 * _g(l, 568.8, 46.9, 40.5) + 0.286 * _g(l, 530.9, 16.3, 31.1)
    z = 1.217 * _g(l, 437.0, 11.8, 36.0) + 0.681 * _g(l, 459.0, 26.0, 13.8)
    return x, y, z


LAM = np.arange(360.0, 831.0, 1.0)
XYZ2RGB = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])


def rgb_from_spectrum(S_lambda):
    x, y, z = cmf(LAM)
    X, Y, Z = (S_lambda * x).sum(), (S_lambda * y).sum(), (S_lambda * z).sum()
    rgb = XYZ2RGB @ np.array([X, Y, Z])
    return rgb / Y


def planck_lambda(lam_nm, T_K):
    l = lam_nm * 1e-9
    return 1.0 / l**5 / (np.exp(6.62607015e-34 * c / (l * k_B * T_K)) - 1.0)


def rgb_blackbody(T_K):
    return rgb_from_spectrum(planck_lambda(LAM, T_K))


def rgb_powerlaw(alpha):
    """F_nu ~ nu^alpha  ->  F_lambda ~ lambda^(-2-alpha)."""
    return rgb_from_spectrum(LAM**(-2.0 - alpha))


# ------------------------------------------------------------------ orbits (sky frame)
def thiele_innes(a, e, i, Om, om, tp, P, t):
    """Position (north, east, z_away) in units of a, and d/dt (per year), for epoch t.
    Visual-binary convention: Omega = PA of the ascending node, east of north; ascending node =
    node where the star recedes (z increasing); i < 90 counter-clockwise (PA increasing) on the sky."""
    i, Om, om = np.radians([i, Om, om])
    Mn = 2 * np.pi * (t - tp) / P
    E = Mn.copy() if np.ndim(Mn) else float(Mn)
    for _ in range(60):
        E = E - (E - e * np.sin(E) - Mn) / (1 - e * np.cos(E))
    X = np.cos(E) - e
    Y = np.sqrt(1 - e * e) * np.sin(E)
    dE = 2 * np.pi / P / (1 - e * np.cos(E))
    dX = -np.sin(E) * dE
    dY = np.sqrt(1 - e * e) * np.cos(E) * dE
    A = a * (np.cos(om) * np.cos(Om) - np.sin(om) * np.sin(Om) * np.cos(i))
    B = a * (np.cos(om) * np.sin(Om) + np.sin(om) * np.cos(Om) * np.cos(i))
    F = a * (-np.sin(om) * np.cos(Om) - np.cos(om) * np.sin(Om) * np.cos(i))
    Gg = a * (-np.sin(om) * np.sin(Om) + np.cos(om) * np.cos(Om) * np.cos(i))
    Cc = a * np.sin(om) * np.sin(i)
    H = a * np.cos(om) * np.sin(i)
    pos = np.array([A * X + F * Y, B * X + Gg * Y, Cc * X + H * Y])
    vel = np.array([A * dX + F * dY, B * dX + Gg * dY, Cc * dX + H * dY])
    return pos, vel


def orbit_normal(i, Om):
    """Unit angular-momentum vector in (north, east, z_away) for the convention above."""
    pos, vel = thiele_innes(1.0, 0.0, i, Om, 0.0, 0.0, 1.0, 0.1)
    h = -np.cross(pos, vel)      # (north, east, away) is LEFT-handed: true cross product = -formula
    return h / np.linalg.norm(h)


# ================================================================== A. Sgr A*
t0 = time.time()
J = {}
J['_doc'] = ("Black-hole reference data for the Antrosphere black-hole view (Sgr A*, M87*), built by "
             "source/bh_dl/build_model.py; reasoning in tests/blackhole_research.md. Every number: value, unit, "
             "uncertainty, source, trust. trust: src = read in the source PDF (arXiv/journal text in source/bh_dl/papers); "
             "calc = computed here from sourced inputs; summary = from a web-search summary only; unverified = from memory "
             "or an adopted assumption. Geometric units: M = GM/c^2 (r_g). Sky angles: position angle (PA) east of north. "
             "Colours: LINEAR sRGB (D65) normalised to luminance Y = 1 (same convention as true_colors.json). "
             "Photometry: V mag, V mag/arcsec^2, illuminance E = 2.54e-6 * 10^(-0.4 V) lux, luminance L = 10.8e4 * 10^(-0.4 mu_V) cd/m^2.")

R0 = 8275.0
M_SGRA = 4.297e6
DM = 5 * np.log10(R0) - 5
rg_sgra = M_SGRA * GM_SUN_C2
sg = {}
sg['mass'] = q(M_SGRA, 'Msun', '+-0.012e6 stat (S2+S29+S38+S55 fit); rescales as M ~ R0^2', 'GRAVITY Collab. 2022, A&A 657, L12 (arXiv 2112.07478) Table B.1; same value in GRAVITY 2021 (arXiv 2101.12098) Table 2', 'src')
sg['distance_R0'] = q(R0, 'pc', '+-9 stat +-33 sys', 'GRAVITY Collab. 2021, A&A 647, A59 (arXiv 2101.12098) eq. 38', 'src',
                      'GRAVITY 2022 Table B.1: 8277 +-9 pc (4-star fit). Use 8275 to match milkyway_model.json.')
sg['mass_distance_alternatives'] = {
    'GRAVITY_2019': q({'M': 4.152e6, 'R0_pc': 8178}, 'Msun, pc', 'M +-0.014e6; R0 +-13 stat +-22 sys', 'GRAVITY Collab. 2019, A&A 625, L10 (arXiv 1904.05721) Table 1 and abstract', 'src', 'superseded by the 2021 aberration correction'),
    'Do_2019_GR_fixed': q({'M': 3.964e6, 'R0_pc': 7946}, 'Msun, pc', 'M +-0.047 +-0.026 e6; R0 +-50 +-32', 'Do et al. 2019, Science 365, 664 (arXiv 1907.10731) p. 5', 'src', 'free-redshift fit: 3.984e6, 7971 pc. EHT Sgr A* Paper I Table 1 quotes Keck 3.951e6 / 7935 pc (Do 2019 with a different prior)'),
    'Do_2019_rescaled_to_8277pc': q(4.299e6, 'Msun', '+-0.063e6', 'GRAVITY 2022 Table B.1 (M ~ R0^2 rescaling of Do 2019)', 'src', 'Keck and VLTI agree on M/R0^2; they disagree on R0 itself by ~4 %'),
    'EHT_2022': q(4.0e6, 'Msun', '+1.1 -0.6 e6', 'EHT Sgr A* Paper I (arXiv 2311.08680) Table 1', 'src', 'from theta_g = 4.8 +1.4 -0.7 uas, GRMHD-calibrated; consistent, much less precise'),
}
th_grav = theta_g(M_SGRA, R0)
th_do = theta_g(3.964e6, 7946)
th_2019 = theta_g(4.152e6, 8178)
sg['theta_g'] = q(th_grav, 'uas', '+-0.02 (EHT Paper I quotes 5.125 +-0.009 +-0.020 uas for VLTI)', 'calc: G M /(c^2 R0) with GRAVITY 2022 mass and R0 = 8275 pc', 'calc',
                  f'Keck (Do 2019, GR fixed): {th_do:.3f} uas; GRAVITY 2019: {th_2019:.3f} uas; EHT image (Paper I): 4.8 +1.4 -0.7 uas')
sg['r_g'] = q(rg_sgra, 'm', '0.3 %', 'calc: G M / c^2', 'calc', f'= {rg_sgra/AU:.4f} AU = {rg_sgra/PC:.4e} pc; GM/c^3 = {rg_sgra/c:.2f} s')
sg['distance_modulus'] = q(DM, 'mag', '+-0.009', 'calc: 5 log10(R0/10 pc)', 'calc')
sg['sky_position'] = q({'ra_deg': 266.41683708, 'dec_deg': -29.00781056, 'l_deg': 359.94425, 'b_deg': -0.04616}, 'deg', '~1 mas',
                       'Reid & Brunthaler 2004, ApJ 616, 872; (l, b) from milkyway_model.json frame', 'src')

# Galactic orientation on the sky at Sgr A*
Mgal = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                 [0.4941094279, -0.44482963, 0.7469822445],
                 [-0.867666149, -0.1980763734, 0.4559837762]])
ra, dec = np.radians([266.41683708, -29.00781056])
pvec = np.array([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)])
e_north = np.array([-np.sin(dec) * np.cos(ra), -np.sin(dec) * np.sin(ra), np.cos(dec)])
e_east = np.array([-np.sin(ra), np.cos(ra), 0.0])
ngp_icrs = Mgal[2]       # galactic z-axis expressed in ICRS
gal_x_icrs = Mgal[0]     # towards l = 0
# direction of increasing b on the sky at Sgr A*: projection of NGP onto the tangent plane
nb = ngp_icrs - np.dot(ngp_icrs, pvec) * pvec; nb /= np.linalg.norm(nb)
pa_gal_north = np.degrees(np.arctan2(np.dot(nb, e_east), np.dot(nb, e_north))) % 360
sg['galactic_north_PA_at_SgrA'] = q(pa_gal_north, 'deg east of north', '<0.01', 'calc: Hipparcos ICRS->galactic matrix (ESA 1997), tangent plane at Sgr A*', 'calc',
                                    f'Galactic plane runs along PA {(pa_gal_north+90)%180:.2f} / {(pa_gal_north+90)%180+180:.2f}; '
                                    f'increasing l points to PA {(pa_gal_north+90)%360:.2f}. '
                                    'Sky frame for orbits: x_east, y_north, z = line of sight AWAY from Earth (radial velocity > 0). '
                                    'Galactocentric (milkyway_model.json): +x Sun->GC = +z_away; +z_gal (NGP) = sky direction at this PA; '
                                    '+y_gal (l = 90 deg) = east/north direction at PA(gal north) - 90 deg ... see research note sect. A6 for the matrix.')
# full matrix sky (east, north, away) -> galactocentric (x: Sun->GC, y: l=90, z: NGP), ignoring the 0.05 deg offset
gx = gal_x_icrs; gy = Mgal[1]; gz = ngp_icrs
away = pvec
Msky = np.array([[np.dot(g_, e_east), np.dot(g_, e_north), np.dot(g_, away)] for g_ in (gx, gy, gz)])
sg['sky_to_galactic_matrix'] = q(Msky.tolist(), '', 'exact (tilt of Sgr A* off l=0,b=0 is 0.06 deg, included)',
                                 'calc: rows = galactic unit vectors (x to l=0, y to l=90, z to NGP) in sky basis (east, north, away from Earth)', 'calc',
                                 'v_gal = M @ v_sky. Galactocentric x (Sun->GC) is ~ +away; this is the heliocentric galactic triad, parallel to the galactocentric axes of milkyway_model.json up to the Sun z-offset tilt (~0.14 deg)')
log('galactic north PA at Sgr A*:', pa_gal_north)
log('sky->gal matrix', np.round(Msky, 5))

# ---------------- spin / inclination constraints
fl_n = orbit_normal(154.9, 177.3)
pa_fl = np.degrees(np.arctan2(fl_n[1], fl_n[0])) % 360
cw_n = orbit_normal(126.0, 104.0)
sg['spin_and_inclination'] = {
    'EHT_2022': q({'inclination_deg': '< 50 (i = 30 favoured), spin prograde a* = 0.5 or 0.94, MAD'}, '', 'model-dependent', 'EHT Sgr A* Paper I (arXiv 2311.08680) sect. 6 and Fig. 4; Paper V (arXiv 2311.09478)', 'src',
                      'only two fiducial GRMHD models pass all constraints: MAD, prograde spin, i = 30 deg, R_high = 160. Ring orientation NOT constrained (Paper I Table 1 note a). EHT cannot tell i from 180 - i.'),
    'GRAVITY_2023_flares': q({'inclination_deg': 154.9, 'Omega_deg': 177.3, 'radius_rg': 8.9, 'period_min': 60},
                             'deg, r_g, min', 'i +-4.6; Omega +24 -23; R +1.5 -1.3; P +-3', 'GRAVITY Collab. 2023, A&A 677, L10 (arXiv 2307.11821) Table 2 and sect. 4', 'src',
                             'clockwise on the sky (i > 90). Polarisation alone: i = 157 +-5. Angles in the stellar-orbit convention. Flare angular momentum is aligned with the clockwise stellar disc (i 126, Omega 104 per Gillessen 2017 Fig. 12).'),
    'flare_angular_momentum_vector_sky': q({'north': fl_n[0], 'east': fl_n[1], 'away': fl_n[2], 'PA_of_projection_deg': pa_fl},
                                           'unit vector', 'Omega +-24 deg', 'calc from GRAVITY 2023 (i, Omega) with the visual-binary convention (validated on S2, see S-stars)', 'calc',
                                           'points AWAY from Earth (clockwise motion on the sky). The observer-side pole (-L) projects to PA %.1f. Use as the best-guess spin axis of Sgr A*; EHT Sgr A* Paper VII (2024) cites GRAVITY astrometry and Wielgus 2022 ALMA polarimetry as support for clockwise motion [src].' % ((pa_fl + 180) % 360)),
    'flare_angular_momentum_galactic': q((Msky @ np.array([fl_n[1], fl_n[0], fl_n[2]])).tolist(), 'unit vector (x: Sun->GC, y: l = 90 deg, z: NGP)', 'Omega +-24 deg, i +-5 deg',
                                         'calc: sky_to_galactic_matrix applied to the vector above', 'calc',
                                         'Sgr A* best-guess spin axis in the galactocentric frame of milkyway_model.json: mostly along the Sun->GC line (pointing away from the Sun), tilted 21 deg towards the NGP'),
    'spin_magnitude': q('unknown; EHT favours a* ~ 0.5-0.94 prograde in GRMHD; no direct measurement', '', '', 'EHT Sgr A* Papers I, V', 'src',
                        'For the renderer: Schwarzschild is adequate; Kerr a = 0.5-0.94 changes the shadow diameter by < 4 % at i = 30 (shadow width 9.6-10.4 M) [unverified]'),
}
log('flare L vector', fl_n, 'PA', pa_fl, ' CW disk L vector', cw_n)

# ---------------- EHT 2017 Sgr A*
sg['EHT_2017_230GHz'] = {
    'ring_diameter': q(51.8, 'uas', '+-2.3', 'EHT Sgr A* Paper I (arXiv 2311.08680) Table 1', 'src', f'= {51.8/th_grav:.2f} M with theta_g = {th_grav:.3f} uas'),
    'fractional_width': q([0.3, 0.5], 'W/d', 'range', 'EHT Sgr A* Paper I Table 1', 'src'),
    'brightness_asymmetry_A': q([0.04, 0.3], '', 'range', 'EHT Sgr A* Paper I Table 1', 'src', 'A as defined in EHT M87 Paper IV: I(theta) ~ 1 + 2A cos(theta - eta); bright/faint = (1+2A)/(1-2A) = 1.2-4'),
    'asymmetry_PA': q(None, 'deg', 'not constrained', 'EHT Sgr A* Paper I Table 1 note a', 'src', 'varies among image modes and methods; the published image has three bright knots'),
    'shadow_diameter': q(48.7, 'uas', '+-7.0', 'EHT Sgr A* Paper I Table 1', 'src'),
    'total_flux_230GHz': q(2.4, 'Jy', 'day-to-day ~9 % rms (4-13 % within a night)', 'EHT Sgr A* Paper I sect. 4, 6 (benchmark 2.4 Jy); variability from Wielgus et al. 2022 as quoted in Paper I', 'src',
                           'EHT imaging movie total flux 2.3 Jy (Paper III). Image structure changes on t_g = 21 s to minutes; EHT 12-h images are averages.'),
    'bolometric_luminosity': q([6.8e35, 9.2e35], 'erg/s', 'range of best-bet models', 'EHT Sgr A* Paper V (arXiv 2311.09478) abstract', 'src', 'L_Edd = 5.2e44 erg/s (Paper V eq. 6): L/L_Edd ~ 1.5e-9'),
}

# ---------------- NIR / optical emission of Sgr A*
nuK = c / 2.2e-6; nuV = c / 0.55e-6
D_m = R0 * PC
def nuLnu(F_mJy, nu):
    return 4 * np.pi * D_m**2 * F_mJy * 1e-29 * nu   # W
FK_med = 1.1
sg['NIR'] = {
    'K_median_dereddened': q(FK_med, 'mJy at 2.2 um', '+-0.3', 'GRAVITY Collab. 2020, A&A 638, A2 (arXiv 2004.07185) abstract', 'src',
                             'A_Ks = 2.43 +-0.07 used for dereddening (same paper sect. 2). Percentiles 2018: 5 % 0.33, 50 % 1.1, 95 % 5.0 mJy; 2019 95 %: 11.8 mJy. Fluxes < 0.1 mJy hardly ever observed.'),
    'K_flares': q({'typical_bright': 10, 'record_Do2019': 70}, 'mJy dereddened', 'factor 2', 'GRAVITY 2020 (arXiv 2004.07185) sect. 1 item 5 (Do et al. 2019: 70 mJy flare)', 'src', 'several flares per day; bright (>5 mJy) ~ few % of the time'),
    'spectral_index': q({'flares': 0.5, 'quiescent': -2}, 'alpha as written in source ("F ~ nu^alpha" ambiguous: likely nuL_nu ~ nu^0.5 for flares, i.e. F_nu ~ nu^-0.5)', 'quoted from Gillessen 2006', 'GRAVITY 2020 sect. 5 item 4', 'src',
                        'below we bracket F_nu ~ nu^alpha with alpha = -0.5 (flares) and -2 (faint state)'),
    'nuLnu_K_median': q(nuLnu(FK_med, nuK) / L_SUN, 'Lsun', '+-30 %', 'calc', 'calc', f'= {nuLnu(FK_med, nuK)*1e7:.3g} erg/s'),
}
opt = {}
for lab, FK, al in (('quiescent_alpha-2', FK_med, -2.0), ('quiescent_alpha-3', FK_med, -3.0),
                    ('median_alpha-0.5', FK_med, -0.5), ('flare10mJy_alpha-0.5', 10.0, -0.5), ('flare70mJy_alpha-0.5', 70.0, -0.5)):
    FV = FK * (nuV / nuK)**al
    mV = -2.5 * np.log10(FV * 1e-3 / V_ZERO_JY)
    MV = mV - DM
    opt[lab] = dict(F_V_mJy=FV, V_unextincted_from_Earth=mV, M_V=MV, nuLnu_V_Lsun=nuLnu(FV, nuV) / L_SUN,
                    V_observed_from_Earth_with_AV30=mV + 30)
sg['optical_extrapolation'] = q(rnd(opt), 'mJy, mag, Lsun', 'factor ~3-10 (spectral slope unknown in the optical)', 'calc: power-law extrapolation 2.2 um -> 0.55 um', 'calc',
                                'Sgr A* has never been detected in the optical (A_V ~ 30 towards the GC [unverified]); the optical exists only as this extrapolation. Quiescent Sgr A* in V is about as luminous as the Sun (M_V ~ 5); bright flares reach M_V ~ -1 to -3.')
# luminance of the optical glow, emission region radius R_em
lum = {}
for R_em in (5.0, 10.0):
    Om = np.pi * (R_em * th_grav * MUAS)**2         # solid angle from Earth (unlensed, rough)
    for lab in ('quiescent_alpha-2', 'flare10mJy_alpha-0.5'):
        FV = opt[lab]['F_V_mJy']; al = -2.0 if 'alpha-2' in lab else -0.5
        # spectral radiance I_nu(nu) = F_nu(nu)/Om, F_nu ~ nu^al around V
        nu = c / (LAM * 1e-9)
        Inu = FV * 1e-29 * (nu / nuV)**al / Om
        Ilam = Inu * c / (LAM * 1e-9)**2 * 1e-9      # W m^-2 sr^-1 nm^-1
        _, ybar, _ = cmf(LAM)
        Lv = 683.0 * np.sum(Ilam * ybar)
        lum[f'R{int(R_em)}rg_{lab}'] = Lv
sg['optical_glow_luminance'] = q(rnd(lum), 'cd/m^2', 'order of magnitude', 'calc: L = 683 int I_lambda ybar dlambda, I = F / (pi (R_em theta_g)^2); surface brightness is conserved by lensing', 'calc',
                                 'The inner accretion flow, if its optical spectrum continues the NIR power law, is a 1e4-1e6 cd/m^2 glow (fluorescent tube to frosted lamp), i.e. 1e6-1e9 x brighter than the starlit sky around it. '
                                 'Seen from 30 r_g it is NOT invisible: it fills the view around the shadow. Colour: alpha = -2 -> near white; alpha = -0.5 -> blue-white.')
sg['optical_glow_colour'] = q({'alpha_-3': rgb_powerlaw(-3.0).tolist(), 'alpha_-2': rgb_powerlaw(-2.0).tolist(), 'alpha_-0.5': rgb_powerlaw(-0.5).tolist(), 'alpha_0': rgb_powerlaw(0.0).tolist()},
                              'linear sRGB, Y = 1', 'CMF fit < 1 %', 'calc: F_nu ~ nu^alpha through CIE 1931 (Wyman 2013 fit)', 'calc')
sg['SED'] = q({'peak': 'submm bump, nu ~ 0.3-1 THz (wavelength ~0.3-1 mm)', 'L_bol_erg_s': [6.8e35, 9.2e35]}, '', 'peak frequency approximate',
              'EHT Sgr A* Paper V abstract (L_bol); peak location [unverified, Bower et al. 2019 / Genzel 2010]', 'unverified',
              'nuLnu at 230 GHz = %.2g Lsun; nuLnu at 2.2 um (median) = %.2g Lsun; optical ~1-30 Lsun' % (nuLnu(2400, 230e9) / L_SUN, nuLnu(FK_med, nuK) / L_SUN))
J['sgr_a_star'] = sg
log('optical extrapolation', rnd(opt)); log('luminance', rnd(lum))

# ---------------- S-stars
stars = {
    # name: a[arcsec], e, i, Omega, omega, tp, P[yr], mK, sp, source, trust, note
    'S2': (0.12495, 0.88441, 134.70, 228.19, 66.25, 2018.3789, 16.046, 13.95, 'B0-B3 V (Teff 28513 K, log g 4.1, 13.6 Msun; Habibi 2017)', 28513,
           'GRAVITY 2022 (arXiv 2112.07478) Table B.1; P and mK from GRAVITY 2022 Deep Images (arXiv 2112.07477) Table 5',
           'uncertainties: a 0.00004", e 0.00006, i/Omega/omega 0.03 deg, tp 0.0001 yr; S2 shows Schwarzschild precession 12.1 arcmin/orbit'),
    'S29': (0.3975, 0.9693, 144.37, 7.00, 205.79, 2021.4104, 91.04, 16.6, 'early-type (Gillessen 2017 Table 3); ~B5 V from M_K', None,
            'GRAVITY 2022 Table B.1; P, mK from 2112.07477 Table 5',
            'pericentre 2021.41 at ~100 AU (the closest well-measured approach). Gillessen 2017 had a very different S29 orbit (a 0.428", e 0.728, tp 2025.96).'),
    'S38': (0.14254, 0.8145, 166.65, 109.45, 27.17, 2022.7044, 19.55, 17.0, 'late-type (CO band heads; Gillessen 2017 Table 3): K giant from M_K', None,
            'GRAVITY 2022 Table B.1; P, mK from 2112.07477 Table 5', 'tp uncertainty 0.008 yr; previous pericentre 2003.15'),
    'S55': (0.10440, 0.7267, 158.52, 314.94, 322.78, 2021.6940, 12.25, 17.5, 'unknown type (no spectrum; Gillessen 2017 type "-"); ~B8-B9 V if main sequence (from M_K)', None,
            'GRAVITY 2022 Table B.1; P, mK from 2112.07477 Table 5', 'a.k.a. S0-102 (Keck); previous pericentre 2009.44'),
}
peissker = {
    'S62': (3.588e-3, 0.976, 72.76, 42.62, 122.61, 2003.33, 9.9, 16.1, 'unknown (photometric mass 6.1 Msun)', None,
            'Peissker et al. 2020, ApJ 899, 50 (arXiv 2008.04764) Table 1, 2 (a given in mpc)',
            'CONTESTED: GRAVITY 2022 Deep Images (arXiv 2112.07477) App. D.2-D.3 does not find S62_Peissker at its predicted positions; GRAVITY\'s own "S62" (mK 18.9) moves linearly. Do not treat as established.'),
    'S4711': (3.002e-3, 0.768, 114.71, 131.59, 20.10, 2010.85, 7.6, 18.4, 'early-type (He I, Br-gamma absorption; Peissker 2020); photometric mass 2.2 Msun', None,
              'Peissker et al. 2020 (arXiv 2008.04764) Table 1, 2 (a in mpc; P assumes M = 4.1e6)',
              'single-group result from NACO; not confirmed by GRAVITY; mK +-0.22'),
}
A_K = 2.43
# (V-Ks)_0 and Teff: Pecaut & Mamajek 2013 dwarf table (EEM_dwarf_UBVIJHK_colors_Teff.txt, read 2026-11-19):
# B0V 31400 K -0.958, B1V 26000 -0.874, B2V 20600 -0.602, B3V 17000 -0.492, B5V 15700 -0.380, B8V 12300 -0.254,
# B9V 10700 -0.121, A0V 9700 +0.041, A2V 8800 +0.178. Class chosen by matching M_K = M_V - (V-Ks) of the dwarf sequence.
# S38 is a late-type giant: (V-K) ~ 2.5 for K1 III [unverified].
VK0 = {'S2': -0.91, 'S29': -0.38, 'S38': 2.5, 'S55': -0.19, 'S62': -0.55, 'S4711': 0.20}
Teff_guess = {'S2': 28513, 'S29': 15700, 'S38': 4600, 'S55': 11500, 'S62': 18500, 'S4711': 8600}
mas_to_AU = R0 / 1000.0
sst = {}
for name, rec in list(stars.items()) + list(peissker.items()):
    a, e, i, Om, om, tp, P, mK, sp, Teff, src, note = rec
    is_p = name in peissker
    a_AU = (a * PC / AU) if is_p else a * R0      # Peissker: a stored in pc (table gives mpc) ; GRAVITY: arcsec * pc = AU
    a_arcsec = a_AU / R0
    P_kepler = np.sqrt(a_AU**3 / M_SGRA)
    rp = a_AU * (1 - e); ra_ = a_AU * (1 + e)
    MK = mK - DM - A_K
    MV = MK + VK0[name]
    T_ = Teff_guess[name]
    vp = np.sqrt(G * M_SGRA * MSUN * (2 / (rp * AU) - 1 / (a_AU * AU))) / 1e3
    rec_out = {
        'a': q(a_arcsec if not is_p else a * 1e3, 'arcsec' if not is_p else 'mpc', '', src, 'src'),
        'a_AU': q(a_AU, 'AU', '', 'calc (R0 = 8275 pc)' if not is_p else 'calc (1 mpc = 206.26 AU)', 'calc'),
        'e': q(e, '', '', src, 'src'),
        'i': q(i, 'deg', '', src, 'src'),
        'Omega': q(Om, 'deg (PA of ascending node, east of north)', '', src, 'src'),
        'omega': q(om, 'deg', '', src, 'src'),
        't_peri': q(tp, 'yr (decimal)', '', src, 'src'),
        'period': q(P, 'yr', '', src, 'src', f'Kepler with M = 4.297e6: {P_kepler:.3f} yr'),
        'pericentre': q({'AU': rp, 'r_g': rp * AU / rg_sgra, 'v_peri_km_s': vp}, 'AU, r_g, km/s', '', 'calc', 'calc'),
        'apocentre_AU': q(ra_, 'AU', '', 'calc', 'calc'),
        'K_mag': q(mK, 'mag (observed, Ks)', '+-0.1-0.2', src, 'src'),
        'spectral_type': q(sp, '', '', 'Habibi et al. 2017 (arXiv 1708.06353) Table 3 for S2; Gillessen 2017 (arXiv 1611.09144) Table 3 types; rest as stated', 'src' if name in ('S2',) else 'unverified'),
        'M_K': q(MK, 'mag', '+-0.15 (A_K 2.43 +-0.07, R0)', 'calc: mK - DM - A_K, A_K = 2.43 (Schoedel 2010 / Fritz 2011 via GRAVITY 2020)', 'calc'),
        'M_V': q(MV, 'mag', '+-0.3' if name != 'S2' else '+-0.4', 'calc: M_K + (V-Ks)_0, (V-Ks)_0 = %.2f (Pecaut & Mamajek 2013 dwarf table; S38 giant colour unverified)' % VK0[name], 'calc',
                 'S2 cross-check from Habibi log L = 4.35 and BC_V(28.5 kK) = -2.80 (Pecaut & Mamajek): M_V = -3.34; the K-band value above is -3.9: true M_V(S2) is -3.3 to -4.0 (use -3.6 +-0.4)' if name == 'S2' else None),
        'Teff': q(T_, 'K', '+-2400' if name == 'S2' else 'class guess +-30 %', 'Habibi 2017 Table 3' if name == 'S2' else 'guess from type and M_K', 'src' if name == 'S2' else 'unverified'),
        'colour_linear_srgb': q(rgb_blackbody(T_).tolist(), 'linear sRGB, Y = 1', '', 'calc: blackbody at Teff through CIE 1931 (Wyman 2013 fit)', 'calc'),
        'illuminance_at_SgrA': q({'at_pericentre_lux': LUX_V0 * 10**(-0.4 * (MV + 5 * np.log10(rp / (10 * PC / AU)))),
                                   'at_apocentre_lux': LUX_V0 * 10**(-0.4 * (MV + 5 * np.log10(ra_ / (10 * PC / AU)))),
                                   'V_at_1000AU': MV + 5 * np.log10(1000 / (10 * PC / AU))}, 'lux, mag', '+-30 %', 'calc', 'calc',
                                 'a light-seconds-scale camera near the hole sees these stars as small suns (full Moon ~0.25 lux)'),
        'note': note,
    }
    sst[name] = rec_out
    log(name, 'a_AU %.1f rp %.1f AU (%.0f rg) ra %.0f  P_kep %.3f  M_K %.2f M_V %.2f' % (a_AU, rp, rp * AU / rg_sgra, ra_, P_kepler, MK, MV))
# convention check on S2: radial velocity on 2018-04-24 (Do 2019 Fig. 1 label: 3966 km/s observed incl. ~200 km/s GR+Roemer)
t_obs = 2018 + (31 + 28 + 31 + 23.5) / 365.25
pos, vel = thiele_innes(0.12495 * R0 * AU, 0.88441, 134.70, 228.19, 66.25, 2018.3789, 16.046, t_obs)
vz = vel[2] / YEAR / 1e3
pos2, vel2 = thiele_innes(0.12495 * R0 * AU, 0.88441, 134.70, 228.19, 66.25, 2018.3789, 16.046, 2018 + 211 / 365.25)
vz2 = vel2[2] / YEAR / 1e3
log('S2 vz Newtonian 2018-04-24: %.0f km/s; 2018-07-31: %.0f km/s' % (vz, vz2))
J['s_stars'] = {
    '_frame': ('Sky-plane orbital elements, visual-binary convention: x = north (Dec offset), y = east (RA offset), z = along the line of sight AWAY from Earth. '
               'Omega = position angle of the ascending node measured east of north; ascending node = where the star recedes. i < 90 deg: counter-clockwise (PA increasing) on the sky; i > 90 deg: clockwise. '
               'Thiele-Innes: A = a(cos w cos W - sin w sin W cos i), B = a(cos w sin W + sin w cos W cos i), F = a(-sin w cos W - cos w sin W cos i), '
               'G = a(-sin w sin W + cos w cos W cos i), C = a sin w sin i, H = a cos w sin i; X = cos E - e, Y = sqrt(1-e^2) sin E; north = A X + F Y, east = B X + G Y, z_away = C X + H Y. '
               f'Check: S2 Newtonian radial velocity on 2018-04-24 = {vz:+.0f} km/s and on 2018-07-31 = {vz2:+.0f} km/s; observed (Do 2019 Fig. 1, includes ~+200 km/s relativistic redshift near pericentre) +3966 and -1626 km/s, so the convention and sign are right. '
               'Elements are osculating (Newtonian) at apocentre epochs (GRAVITY 2022 Table B.1 note); a relativistic integrator will precess S2 by 12 arcmin per orbit.'),
    **sst,
    'S4716': q('Peissker et al. 2022 (arXiv 2207.02142): P ~ 4.0 yr, peri ~100 AU; not checked here', '', '', 'arXiv listing title only', 'summary'),
}

# ---------------- Nuclear star cluster sky brightness
rb, gam, beta_, alp = 3.1, 1.11, 3.8, 10.0
def nuker(r):
    return 2**((beta_ - gam) / alp) * (r / rb)**(-gam) * (1 + (r / rb)**alp)**((gam - beta_) / alp)
rr = np.logspace(-5, 3, 20001)
mass_unit = np.trapezoid(4 * np.pi * rr**2 * nuker(rr), rr)
M_NSC = 2.5e7
rho_b = M_NSC / mass_unit
rho = lambda r: rho_b * nuker(r)
for rt in (0.01, 0.1, 1.0):
    log('NSC rho(%.2f pc) = %.3g Msun/pc^3 (Schoedel 2018 Table 3 row 1a: 2.7e7, 2.0e6, 1.5e5)' % (rt, rho(rt)))
m_enc = lambda R: np.trapezoid(4 * np.pi * rr[rr < R]**2 * rho(rr[rr < R]), rr[rr < R])
log('NSC M(<1pc) = %.3g (Schoedel 2018: 1.0e6), M(<0.01) = %.3g (180)' % (m_enc(1.0), m_enc(0.01)))
UPS_V = 2.0
L_V_NSC = M_NSC / UPS_V
# nuclear stellar disc as in milkyway_model.json: double exponential 75 pc x 45 pc, 1.4e9 Msun, M/L_V 2.5 (axes: z vertical)
NSD_M, NSD_R, NSD_H, NSD_UPS = 1.4e9, 75.0, 45.0, 2.5
nsd_j0 = NSD_M / (4 * np.pi * NSD_R**2 * NSD_H) / NSD_UPS
def sky_mu(r0, nsd=False, n_dir=400):
    """Return direction grid and V surface brightness (mag/arcsec^2) seen from a point at distance r0 (pc)
    in the galactic plane (x axis), directions in the x-z plane and x-y plane averaged."""
    s = np.concatenate([[0.0], np.logspace(-6, np.log10(500.0), 6000)])
    out = {}
    ths = np.linspace(0, np.pi, n_dir)
    Sig = np.zeros(n_dir)
    for k, th in enumerate(ths):
        d = np.array([np.cos(th), 0.0, np.sin(th)])      # th = 0: away from the hole; pi: towards it
        P = np.array([r0, 0.0, 0.0])[:, None] + d[:, None] * s[None, :]
        r = np.linalg.norm(P, axis=0)
        j = rho(np.maximum(r, 1e-7)) / UPS_V
        if nsd:
            R = np.hypot(P[0], P[1]); z = np.abs(P[2])
            j = j + nsd_j0 * np.exp(-R / NSD_R - z / NSD_H)
        Sig[k] = np.trapezoid(j, s)
    mu = M_SUN_V + 21.572 - 2.5 * np.log10(Sig)
    # direction-averaged luminance (cos-weighted over sphere = 0.5 sin th)
    Lcd = CD_MU0 * 10**(-0.4 * mu)
    Lmean = np.trapezoid(Lcd * 0.5 * np.sin(ths), ths)
    E_total = np.trapezoid(Lcd * 2 * np.pi * np.sin(ths), ths)   # illuminance on a sphere-integrating detector (scalar)
    return ths, mu, Lcd, Lmean, E_total
nsc_sky = {}
for r0 in (0.01, 0.1, 1.0, 4.2):
    for nsd in (False, True):
        ths, mu, Lcd, Lmean, Esc = sky_mu(r0, nsd)
        key = f'r{r0}pc_' + ('NSC+NSD' if nsd else 'NSC_only')
        nsc_sky[key] = dict(mu_V_towards_hole=mu[-1], mu_V_perpendicular=mu[len(mu) // 2], mu_V_away=mu[0],
                            mean_luminance_cd_m2=Lmean, luminance_towards_hole_cd_m2=Lcd[-1], luminance_away_cd_m2=Lcd[0],
                            scalar_illuminance_lux=Esc)
        log(key, rnd(nsc_sky[key], 4))
J['nuclear_star_cluster'] = {
    'mass': q(2.5e7, 'Msun', '+-0.4e7', 'Schoedel et al. 2014, A&A 566, A47 (arXiv 1403.6657) abstract', 'src',
              'Neumayer, Seth & Boeker 2020 review (arXiv 2001.03626) sect. 3: published range 2.1-4.2e7. milkyway_model.json carries 1.8e7 (via BHG16) - within the range.'),
    'half_light_radius': q(4.2, 'pc', '+-0.4 (Spitzer 4.5 um); K band 7.2 +-2.0 (Fritz 2016)', 'Neumayer 2020 sect. 3; Schoedel 2014', 'src', 'axis ratio q = 0.71 +-0.02 (flattened along the Galactic plane)'),
    'luminosity': q({'L_4.5um': 4.1e7, 'L_Ks': 5.2e7, 'M_Ks_within_reff': -16.0}, 'Lsun, mag', 'L_4.5 +-0.4e7; L_Ks +-3.0e7; M_Ks +-0.5', 'Schoedel 2014 abstract; Fritz 2016 via Neumayer 2020 sect. 3', 'src'),
    'L_V_intrinsic': q(L_V_NSC, 'Lsun,V', 'factor 2 (0.6-2.5e7)', 'calc: L_Ks = 5.2e7 with (V-Ks)_old,metal-rich ~ 3.1 and (V-Ks)_sun = 1.54 gives 1.2e7; adopted M/L_V = 2.0', 'calc',
                          f'M_V(total) ~ {M_SUN_V - 2.5*np.log10(L_V_NSC):.1f}; seen from Earth without extinction V ~ {M_SUN_V - 2.5*np.log10(L_V_NSC) + DM:.1f} (spread over ~0.5 deg). Young O/WR stars in the central 0.5 pc add blue light not in this M/L.'),
    'intrinsic_colour': q({'population': 'old (>5 Gyr, ~80 % of mass), K/M giants and red clump, Teff 3000-5000 K', 'adopted_Teff_equivalent': 4300,
                           'linear_srgb': rgb_blackbody(4300).tolist()}, 'K, linear sRGB Y = 1', 'B-V ~ 1.0-1.2 [unverified]', 'Neumayer 2020 sect. 3 (population); colour from a 4300 K blackbody [unverified approximation]', 'unverified'),
    'density_profile': q({'law': 'Nuker 3D: rho(r) = rho(r_b) 2^((beta-gamma)/alpha) (r/r_b)^-gamma [1 + (r/r_b)^alpha]^((gamma-beta)/alpha)',
                          'r_b_pc': rb, 'gamma': gam, 'beta': beta_, 'alpha': alp, 'rho_rb_Msun_pc3_for_M2.5e7': rho_b * 1.0,
                          'rho_0.01pc': rho(0.01), 'rho_0.1pc': rho(0.1), 'rho_1pc': rho(1.0), 'M_lt_1pc': m_enc(1.0), 'M_lt_0.01pc': m_enc(0.01)},
                         'pc, Msun/pc^3, Msun', 'gamma +-0.03 model +-0.05 sys (abstract 1.13); r_b 3.1 +-0.1', 'Schoedel et al. 2018, A&A 609, A27 (arXiv 1701.03817) eq. 2, Table 2 row 1a, Table 3', 'src',
                         'normalisation and the rho/M values are [calc] here: Schoedel 2018 Table 3 row 1a gives rho(0.01, 0.1, 1 pc) = 2.7e7, 2.0e6, 1.5e5 and M(<1 pc) = 1.0e6; this integration (total mass 2.5e7, spherical) gives 10-17 % less.'),
    'sky_seen_from_inside': q(rnd(nsc_sky, 4), 'V mag/arcsec^2, cd/m^2, lux', 'factor ~2 (M/L_V, NSC mass); discrete bright stars not included',
                              'calc: line-of-sight integral of j_V = rho/2.0 (Nuker above) plus the nuclear stellar disc of milkyway_model.json (75 pc x 45 pc exponential, 1.4e9 Msun, M/L_V 2.5); no extinction', 'calc',
                              'mu_V = 4.81 + 21.572 - 2.5 log10(int j ds [Lsun/pc^2]). "towards_hole": looking at Sgr A*; directions are in the Galactic plane-perpendicular plane. '
                              'For comparison: the darkest sky seen from Earth orbit ~23 mag/arcsec^2 (5e-5 cd/m^2), the Milky Way from Earth ~20-21. The NSC sky averages 0.3-2 cd/m^2 (mu_V 10-14), 1e4 x the darkest Earth-orbit sky - like a sky in civil twilight - and 5-10 cd/m^2 looking towards the centre. '
                              'Much of this light is in resolved giants (thousands of stars brighter than Sirius-from-Earth); render the smooth part as diffuse light and the bright stars individually.'),
}

# ================================================================== B. M87*
D87 = 16.8e6
th87 = theta_g(6.5e9, D87)
J['m87_star'] = {
    'distance': q(16.8, 'Mpc', '+-0.8', 'EHT M87 Paper I (arXiv 1906.11238) sect. 2 (Blakeslee 2009 et al.)', 'src', 'Liepold 2023/2026 use 16.8 +-0.7'),
    'mass_EHT_2019': q(6.5e9, 'Msun', '+-0.2 stat +-0.7 sys e9', 'EHT M87 Paper I abstract / sect. 7', 'src', 'theta_g = 3.8 +-0.4 uas; alpha = d/theta_g = 10.7-11.5'),
    'mass_EHT_2025_multiepoch': q(6.16e9, 'Msun', '+0.71 -0.57 e9', 'EHT Collab. 2025 as quoted by Liepold et al. 2026 (arXiv 2611.05486) sect. 5', 'src', 'theta_g = 3.62 +0.41 -0.34 uas; Chang et al. 2025 re-analysis: theta_g 95 % HPD (2.84, 3.75) uas (2017) and (2.93, 3.44) (2018)'),
    'mass_stellar_dynamics': q(5.38e9, 'Msun', '+-0.13 stat +-0.22 sys(distance) e9', 'Liepold, Ma, Al-Amri & Walsh 2026 (arXiv 2611.05486) abstract (JWST + Keck, triaxial)', 'src',
                               'theta_g = 3.16 +-0.08 uas. Earlier: Liepold 2023 (arXiv 2302.07884) 5.37 +0.37 -0.25 +-0.22 e9; Gebhardt 2011 (arXiv 1101.1954) 6.6 +-0.4 e9 at 17.9 Mpc (6.2e9 at 16.8 Mpc)'),
    'mass_gas_dynamics': q(3.5e9, 'Msun', '+0.9 -0.7 e9 at 17.9 Mpc (3.45 +0.85 -0.26 e9 at 16.8 Mpc per Liepold 2023)', 'Walsh et al. 2013, ApJ 770, 86 (arXiv 1304.7273) abstract', 'src', 'gas disc probably not purely Keplerian; generally regarded as biased low'),
    'theta_g': q({'EHT_2019_6.5e9': th87, 'EHT_2025_6.16e9': theta_g(6.16e9, D87), 'stellar_2026_5.38e9': theta_g(5.38e9, D87)}, 'uas', '10 %', 'calc: G M/(c^2 D), D = 16.8 Mpc', 'calc'),
    'r_g': q(6.5e9 * GM_SUN_C2, 'm', '10 %', 'calc (M = 6.5e9)', 'calc', f'= {6.5e9*GM_SUN_C2/AU:.0f} AU; GM/c^3 = {6.5e9*GM_SUN_C2/c/3600:.1f} h'),
    'inclination': q(17.0, 'deg (approaching jet to line of sight)', '~ +-2 [unverified]', 'EHT M87 Paper I sect. 6 (Walker et al. 2018)', 'src', 'spin vector points AWAY from Earth: i_spin = 163 deg'),
    'jet_PA': q(288.0, 'deg east of north', '~ +-10, time-dependent near the core', 'EHT M87 Paper VI (arXiv 1906.11243) sect. 9 (large-scale jet ~288 deg)', 'src'),
    'rotation_sense': q('clockwise on the sky; matter in the south (bottom) of the image approaches Earth', '', '', 'EHT M87 Paper I sect. 6', 'src'),
    'EHT_2017_230GHz': {
        'ring_diameter': q(42.0, 'uas', '+-3', 'EHT M87 Paper I abstract; Table 1', 'src', f'= {42/th87:.2f} M (theta_g 3.8). Crescent fits 43 +-0.9; image domain 38-44 (Paper IV Table 7)'),
        'ring_width': q('< 20', 'uas', 'upper limit; image-domain FWHM 15.5-16.2 (RML) and 27.5-29 (CLEAN, 20 uas beam)', 'EHT M87 Paper I Table 1; Paper IV (arXiv 1906.11241) Table 7', 'src'),
        'asymmetry_A': q([0.20, 0.27], '', 'per day and method', 'EHT M87 Paper IV Table 7', 'src', 'I(theta) ~ 1 + 2A cos(theta - eta) (Paper IV sect. 9.1) -> bright/faint = (1+2A)/(1-2A) = 2.5-3.2'),
        'asymmetry_PA': q([150, 200], 'deg east of north', 'Paper IV Table 7: 148-176 per day', 'EHT M87 Paper I Table 1; Paper IV Table 7', 'src', 'brighter in the south; increases ~20 deg from April 5 to 11'),
        'central_contrast': q('> 10:1', '', '', 'EHT M87 Paper I abstract', 'src'),
        'total_compact_flux': q([0.5, 0.6], 'Jy', 'range adopted by imaging pipelines', 'EHT M87 Paper IV sect. 6-7', 'src'),
    },
    'EHT_2018_230GHz': {
        'ring_diameter': q(43.3, 'uas', '+1.5 -3.1', 'EHT Collab. 2024, A&A 681, A79 ("persistent shadow"), via search summary', 'summary'),
        'asymmetry_PA': q(209, 'deg east of north', '~ +-10', 'same, via search summaries ("shifted by ~30 deg" from 2017; quoted 170 -> 208/209 deg)', 'summary', 'brightest region moved counter-clockwise (south -> south-west) - turbulence in the flow, not a change of the hole'),
    },
    'optical': q({'nucleus_V': '~16.5-17.5 (variable; dominated by the jet base/core in HST images)', 'HST-1': 'flared >100x in UV/optical 2000-2005 (peak brighter than the nucleus), since faded',
                  'knot_A': 'brightest of the outer knots, V ~ 17-18', 'whole_jet': 'V ~ 15-16 integrated [unverified]', 'galaxy': 'V = 8.6 total (M87 galaxy) [unverified]'},
                 'mag', 'factor ~2', 'Perlman et al. 2003 (astro-ph/0311161) for the HST-1 flare (factor > 100 per NTRS 2012 summary); magnitudes from memory', 'unverified',
                 'At 16.8 Mpc the optical jet is 2 kpc long. Nothing near the horizon is optically resolved.'),
}

# ================================================================== C. EHT-view model images
def run_model(name, incl, th_g, blur_uas, gpow=3.0, f_geo=1.5, n=401, fov=24.0, gamma=-1.5):
    r = T.trace_image(n=n, fov=fov, incl_deg=incl, f_geo=f_geo, gpow=gpow, gamma=gamma)
    dx = r['ax'][1] - r['ax'][0]
    s0 = T.ring_stats(r['I'], r['ax'])
    blurred = T.gaussian_blur(r['I'], blur_uas / th_g / dx)
    s1 = T.ring_stats(blurred, r['ax'])
    s_n1 = T.ring_stats(r['orders'][1], r['ax'])
    ish = r['inner_shadow']
    # inner-shadow radius range along screen axes
    A_, B_ = np.meshgrid(r['ax'], r['ax'][::-1])
    RR = np.hypot(A_, B_); AZ = np.degrees(np.arctan2(B_, A_)) % 360
    edge = [RR[ish & (AZ >= k) & (AZ < k + 10)].max() for k in range(0, 360, 10) if (ish & (AZ >= k) & (AZ < k + 10)).any()]
    rad = np.array(edge)
    out = dict(name=name, incl=incl, th_g=th_g, blur_uas=blur_uas, gpow=gpow, f=f_geo, gamma=gamma,
               unblurred=dict(d_M=s0['d'], d_uas=s0['d'] * th_g, w_M=s0['w'], A=s0['A'], bright_faint=s0['ratio'], bright_dir_from_up_ccw=s0['pa_bright_from_up_ccw']),
               blurred=dict(d_M=s1['d'], d_uas=s1['d'] * th_g, w_M=s1['w'], w_uas=s1['w'] * th_g, A=s1['A'], bright_faint=s1['ratio'], bright_dir_from_up_ccw=s1['pa_bright_from_up_ccw']),
               n1_ring=dict(d_M=s_n1['d'], w_M=s_n1['w']),
               flux_fraction=dict(n0=r['orders'][0].sum() / r['I'].sum(), n1=r['orders'][1].sum() / r['I'].sum(), n2=r['orders'][2].sum() / r['I'].sum()),
               inner_shadow_radius_M=[float(rad.min()) if rad.size else None, float(rad.max()) if rad.size else None],
               I=r['I'], Ib=blurred, ax=r['ax'])
    return out

models = {}
t1 = time.time()
models['M87_i17'] = run_model('M87*', 17.0, 3.8, 20.0)
models['SgrA_i30'] = run_model('Sgr A*', 30.0, th_grav, 20.0)
models['SgrA_i30_fit'] = run_model('Sgr A* fitted (gamma = -0.85)', 30.0, th_grav, 20.0, gamma=-0.85)
models['SgrA_i25'] = run_model('Sgr A* (GRAVITY flare plane, i = 180-155)', 25.0, th_grav, 20.0)
models['M87_i17_g4'] = run_model('M87* g^4 bolometric', 17.0, 3.8, 20.0, gpow=4.0)
models['M87_i17_f1'] = run_model('M87* f = 1', 17.0, 3.8, 20.0, f_geo=1.0)
models['SgrA_i60'] = run_model('Sgr A* i = 60 (excluded by EHT)', 60.0, th_grav, 20.0)
log('model images took %.1f s' % (time.time() - t1))
for k, m in models.items():
    log(k, rnd({kk: vv for kk, vv in m.items() if kk not in ('I', 'Ib', 'ax')}, 4))

# flux normalisation -> peak brightness temperature
def tb_peak(m, F_Jy, nu=230e9):
    dx_uas = (m['ax'][1] - m['ax'][0]) * m['th_g']
    pix_sr = (dx_uas * MUAS)**2
    scale = F_Jy * 1e-26 / (m['I'].sum() * pix_sr)       # W m^-2 Hz^-1 sr^-1 per model unit
    Tb = lambda I: (I * scale) * c**2 / (2 * k_B * nu**2)
    return Tb(m['I'].max()), Tb(m['Ib'].max()), scale
tb_m87 = tb_peak(models['M87_i17'], 0.55)
tb_sg = tb_peak(models['SgrA_i30_fit'], 2.4)
up_pa_sgra = (pa_fl + 180) % 360 if fl_n[2] > 0 else pa_fl
log('Tb peak M87 unblurred %.3g blurred %.3g ; SgrA %.3g %.3g' % (tb_m87[0], tb_m87[1], tb_sg[0], tb_sg[1]))

def model_json(m):
    return rnd({'profile_gamma': m['gamma'], 'inclination_deg': m['incl'], 'theta_g_uas': m['th_g'], 'blur_FWHM_uas': m['blur_uas'], 'g_power': m['gpow'], 'f_geometric': m['f'],
                'unblurred': m['unblurred'], 'blurred_20uas': m['blurred'], 'n1_photon_ring': m['n1_ring'], 'flux_fraction_by_order': m['flux_fraction'],
                'inner_shadow_edge_radius_range_M': m['inner_shadow_radius_M']}, 4)

J['eht_view_model'] = {
    'model': q('Equatorial optically thin emission (Gralla, Lupsasca & Marrone 2020, PRD 102, 124004, arXiv 2008.03879, sect. IV A-B, App. B), Schwarzschild a = 0', '', '', 'GLM 2020 eq. 6, 7, 12, 13, B7, B9-B15', 'src',
               'I_obs(alpha, beta) = sum_m f_m g(r_m)^3 J(r_m), f_0 = 1, f_m>0 = f = 1.5; r_m = radius of the m-th equatorial crossing of the backward ray. GLM use g^4 (bolometric); g^3 is exact for a flat (alpha = 0) spectrum, appropriate near the 230 GHz peak. '
               'J(r) = exp(-0.5 [gamma + asinh((r - mu)/sigma)]^2) / sqrt((r-mu)^2 + sigma^2) with GLM profile 1 for a = 0: gamma = -1.5, mu = r_+ = 2 M, sigma = M/2.'),
    'velocity_and_redshift': q('r >= 6M: g = sqrt(1 - 3/r) / (1 - lambda r^-3/2), lambda = -alpha sin(i) (photon L_z/E; alpha = screen coordinate, positive towards the receding side). '
                               '2M < r < 6M: plunge with E = sqrt(8/9), L = sqrt(12): u^t = E/(1-2/r), u^phi = L/r^2, u^r = -(1/3)(6/r - 1)^(3/2); '
                               'g = 1 / (u^t - lambda u^phi - p_r u^r), p_r = s sqrt(1 - b^2 (1-2/r)/r^2) / (1 - 2/r), s = +1 if the photon moves outward at emission.', '', 'exact for the model', 'GLM 2020 App. B (Cunningham 1975) specialised to a = 0 here', 'calc'),
    'invariant_transfer': q('I_nu / nu^3 is conserved along a ray: I_nu,obs = g^3 I_nu,em(nu_obs/g). Thin equatorial crossings add g^3 J; a thick model would integrate dI/ds = g^2 j_nu (and absorption, negligible at 230 GHz for M87 and marginal for Sgr A*).', '', '', 'standard (Lindquist 1966; Misner, Thorne & Wheeler)', 'unverified'),
    'parameters_M87': q({'theta_g_uas': 3.8, 'inclination_deg': 17, 'rotation': 'clockwise on sky', 'f': 1.5, 'profile': 'GLM 1',
                         'flux_Jy': 0.55, 'Tb_peak_unblurred_K': tb_m87[0], 'Tb_peak_blurred_K': tb_m87[1], 'observer_side_pole_PA_deg': 288, 'predicted_bright_side_PA_deg': 198,
                         'how_to_orient': 'model screen (CCW, bright at screen-left) -> mirror left-right (clockwise) -> rotate so screen-up points to PA 288; bright side then at PA 288 - 90 = 198 (EHT 2017: 150-200, 2018: ~209)'}, '', '', 'EHT M87 Papers I/IV/VI (inputs); calc (Tb)', 'calc'),
    'parameters_SgrA': q({'theta_g_uas': th_grav, 'inclination_deg': '30 (EHT-favoured) or 25 (= 180 - 155, GRAVITY flares)', 'rotation': 'clockwise on sky (GRAVITY)', 'observer_side_pole_PA_deg': up_pa_sgra, 'predicted_bright_side_PA_deg': (up_pa_sgra - 90) % 360, 'f': 1.5, 'profile': 'Johnson SU, gamma = -0.85 (fitted to d = 51.8 uas after 20 uas blur), mu = 2, sigma = 0.5',
                          'flux_Jy': 2.4, 'Tb_peak_unblurred_K': tb_sg[0], 'Tb_peak_blurred_K': tb_sg[1]}, '', 'PA +-24 deg; EHT itself does not constrain the PA', 'GRAVITY 2023 (orientation), EHT Sgr A* Paper I (flux); calc', 'calc'),
    'validation': {k: model_json(m) for k, m in models.items()},
    'reference_curves': q({'critical_curve_b_c_M': T.B_CRIT, 'critical_curve_diameter_M': 2 * T.B_CRIT,
                           'critical_curve_diameter_uas': {'SgrA_5.125': 2 * T.B_CRIT * th_grav, 'M87_3.8': 2 * T.B_CRIT * 3.8},
                           'note': 'the shadow edge for an observer at infinity is the critical curve b = sqrt(27) M (Schwarzschild, any inclination); the n = 1, 2 rings converge on it from outside'},
                          'M, uas', 'exact', 'calc', 'calc'),
    'comparison_with_EHT': q('see research note sect. C2', '', '', '', 'calc'),
    'label': q('"1.3 mm radio (230 GHz), as imaged by the EHT - false colour; invisible to the eye"; for the blurred variant add "blurred to the EHT resolution (20 uas)".', '', '', 'recommendation', 'unverified'),
}

# ================================================================== D. Lensing checks
bs = [5.3, 6, 8, 10, 20, 50, 100]
lens = {'_doc': ('Schwarzschild, M = 1. alpha(b) = total deflection for source and observer at infinity = 2 Phi(b) - pi, '
                 'Phi(b) = int_0^u0 du / sqrt(1/b^2 - u^2 + 2u^3), u0 = 1/r_min, r_min = (2b/sqrt3) cos[(1/3) arccos(-3 sqrt3/b)]. '
                 'For an observer at r_o: psi = angle between the ray and the direction to the hole, sin psi = (b/r_o) sqrt(1 - 2/r_o). '
                 'dphi_in = azimuth swept (backward ray) from the observer to infinity when the ray first heads inward (psi < 90 deg) = 2 Phi(b) - int_0^{1/r_o}; '
                 'dphi_out = the same when it heads outward (psi_out = 180 deg - psi) = int_0^{1/r_o}. Flat space would give dphi_in = pi - psi and dphi_out = psi. '
                 'Escape direction: the backward ray leaves along azimuth dphi in its plane (measured from the observer position, towards the side it was launched). '
                 'Two independent methods (Gauss-Legendre quadrature, RK4 on u\'\' = 3u^2 - u) agree to < 1e-7 deg.')}
rows = []
for bb in bs:
    aq = np.degrees(T.deflection_quad(bb)); ar = np.degrees(T.deflection_rk4(bb))
    row = {'b_M': bb, 'r_min_M': float(T.periapsis(bb)), 'alpha_deg': aq, 'alpha_rk4_deg': ar, 'alpha_weak_field_4_over_b_deg': np.degrees(4 / bb),
           'alpha_2nd_order_deg': np.degrees(4 / bb + 15 * np.pi / (4 * bb**2) + 128 / (3 * bb**3))}
    for ro in (30.0, 1000.0):
        dd = T.dphi_observer_to_inf(bb, ro)
        psi = np.degrees(T.local_angle(bb, ro))
        ent = {'psi_deg': psi if dd['out'] is not None else None}
        if dd['in'] is not None:
            ent['dphi_in_deg'] = np.degrees(dd['in'])
            ph, fl = T.dphi_observer_to_inf_rk4(bb, ro, inward=True)
            ent['dphi_in_rk4_deg'] = np.degrees(ph)
            ent['extra_bend_in_deg'] = np.degrees(dd['in']) - (180 - psi)
        else:
            ent['dphi_in_deg'] = None
            ent['why'] = 'no inward branch: b > r_o / sqrt(1 - 2/r_o) (the ray never comes this close)' if dd['out'] is None else ''
        if dd['out'] is not None:
            ent['dphi_out_deg'] = np.degrees(dd['out'])
            ph, fl = T.dphi_observer_to_inf_rk4(bb, ro, inward=False)
            ent['dphi_out_rk4_deg'] = np.degrees(ph)
            ent['extra_bend_out_deg'] = np.degrees(dd['out']) - psi
        row[f'observer_r{int(ro)}'] = ent
    rows.append(rnd(row, 9))
    log('lens', rnd(row, 7))
lens['table'] = rows
lens['shadow_Synge'] = [rnd({'r_o_M': ro, 'psi_shadow_deg': float(np.degrees(T.synge_shadow_angle(np.array(ro)))),
                             'sin_psi': T.B_CRIT * np.sqrt(1 - 2 / ro) / ro,
                             'flat_estimate_deg_asin(sqrt27/r)': np.degrees(np.arcsin(T.B_CRIT / ro))}, 9) for ro in (10.0, 30.0, 100.0, 1000.0)]
log('synge', lens['shadow_Synge'])
lens['trust'] = 'calc'
J['lensing_checks'] = lens

# ================================================================== write JSON
J['build'] = {'script': 'source/bh_dl/build_model.py', 'tracer': 'source/bh_dl/bh_tracer.py', 'date': '2026-11-19', 'runtime_s': round(time.time() - t0, 1)}
with open(OUT_JSON, 'w', encoding='utf-8') as fh:
    json.dump(rnd(J, 6), fh, indent=1, ensure_ascii=False)
log('wrote', OUT_JSON)

# ================================================================== previews
from PIL import Image, ImageDraw

def afmhot(x):
    x = np.clip(x, 0, 1)
    r = np.clip(2 * x, 0, 1); g = np.clip(2 * x - 0.5, 0, 1); b = np.clip(2 * x - 1, 0, 1)
    return (np.stack([r, g, b], -1) * 255).astype(np.uint8)

def sky_orient(img, mirror, pa_up):
    """Model screen (up = projected disc normal on the observer side, CCW rotation) -> sky image (N up, E left).
    mirror=True for clockwise rotation on the sky. pa_up = PA (east of north) where screen-up must point."""
    im = img[:, ::-1] if mirror else img
    # rotate counter-clockwise on the image by pa_up (PA increases counter-clockwise when E is left)
    n = im.shape[0]
    ax = np.arange(n) - (n - 1) / 2
    X, Y = np.meshgrid(ax, -ax)
    t = np.radians(pa_up)
    # sky pixel (X right=west, Y up=north) -> model coords: rotate back by -t
    xm = X * np.cos(t) + Y * np.sin(t)
    ym = -X * np.sin(t) + Y * np.cos(t)
    ci = np.clip(np.round(xm + (n - 1) / 2).astype(int), 0, n - 1)
    ri = np.clip(np.round(-ym + (n - 1) / 2).astype(int), 0, n - 1)
    return im[ri, ci]

def panel(m, mirror, pa_up, title, path):
    a = sky_orient(m['I'], mirror, pa_up); b = sky_orient(m['Ib'], mirror, pa_up)
    A = afmhot(a / np.percentile(a, 99.7)); B = afmhot(b / b.max())
    n = A.shape[0]
    canvas = Image.new('RGB', (2 * n + 30, n + 60), (0, 0, 0))
    canvas.paste(Image.fromarray(A), (10, 50)); canvas.paste(Image.fromarray(B), (n + 20, 50))
    d = ImageDraw.Draw(canvas)
    d.text((10, 5), title, fill=(255, 255, 255))
    d.text((10, 25), 'left: model (99.7 pct clip)   right: blurred %.0f uas   N up, E left   fov %.0f M = %.0f uas' % (m['blur_uas'], m['ax'][-1] - m['ax'][0], (m['ax'][-1] - m['ax'][0]) * m['th_g']), fill=(200, 200, 200))
    # critical-curve circle on the left panel
    px = (n - 1) / (m['ax'][-1] - m['ax'][0])
    rc = T.B_CRIT * px
    cx, cy = 10 + (n - 1) / 2, 50 + (n - 1) / 2
    d.ellipse([cx - rc, cy - rc, cx + rc, cy + rc], outline=(0, 160, 255))
    canvas.save(path)

panel(models['M87_i17'], True, 288.0, 'M87*  GLM equatorial model, a=0, i=17, clockwise, jet PA 288, theta_g 3.8 uas (blue: b = sqrt27 M)', os.path.join(HERE, 'preview_m87_eht_view.png'))
# Sgr A*: clockwise; screen-up must point along the projection of the observer-side normal = -L (L points towards Earth? see log)
up_vec_pa = (pa_fl + 180) % 360 if fl_n[2] > 0 else pa_fl   # screen-up = observer-side pole
panel(models['SgrA_i30_fit'], True, up_vec_pa, 'Sgr A*  GLM model gamma=-0.85, a=0, i=30, clockwise, axis PA %.0f (GRAVITY flares), theta_g %.3f uas' % (up_vec_pa, th_grav), os.path.join(HERE, 'preview_sgra_eht_view.png'))

# lensing of a background sky for an observer at r = 30 M
def lens_preview(r_o, fov_deg=70, n=500, path=None):
    psis = np.radians(np.linspace(0.0, 89.999, 4000))
    out_dir = np.full(psis.size, np.nan)
    for k, p in enumerate(psis):
        bb = T.impact_from_angle(p, r_o)
        if bb <= T.B_CRIT or T.periapsis(bb) >= r_o:
            continue   # captured (shadow)
        dd = T.dphi_observer_to_inf(bb, r_o)
        out_dir[k] = dd['in']
    ax = np.radians(np.linspace(-fov_deg / 2, fov_deg / 2, n))
    X, Y = np.meshgrid(ax, -ax)
    psi = np.hypot(X, Y)                        # gnomonic-ish small-angle camera: angle from the hole direction
    az = np.arctan2(Y, X)
    dphi = np.interp(psi, psis, out_dir, right=np.nan)
    # final direction: start at observer position (angle 0 in the ray plane), the backward ray heads towards the hole
    # rotated by psi; escape azimuth dphi measured from the observer position. Direction on the celestial sphere seen from the hole:
    # polar angle from the observer->hole axis... use galactic-style lat/long grid on the sphere centred on the hole
    th = np.pi - dphi                            # angle from the anti-observer direction (behind the hole)
    lon = (np.degrees(az) + 360) % 360
    lat_like = np.degrees(th)
    grid = ((np.floor(lat_like / 10) + np.floor(lon / 30)) % 2)
    img = np.where(np.isnan(dphi), 0, 60 + 150 * grid)
    # Einstein ring marker: dphi == pi (source exactly behind the hole)
    ring = np.abs(dphi - np.pi) < 0.004
    rgb = np.stack([img, img, img], -1).astype(np.uint8)
    rgb[ring] = [255, 80, 0]
    im = Image.fromarray(rgb); d = ImageDraw.Draw(im)
    d.text((5, 5), 'Schwarzschild, observer at r = %d M, fov %d deg; checkerboard = 10 deg x 30 deg cells on the sky behind; orange = Einstein ring of the antipode' % (r_o, fov_deg), fill=(255, 255, 0))
    sh = np.degrees(T.synge_shadow_angle(np.array(float(r_o))))
    d.text((5, 20), 'shadow radius %.3f deg (Synge)' % sh, fill=(255, 255, 0))
    im.save(path)
    return sh
lens_preview(30, path=os.path.join(HERE, 'preview_lensing_r30M.png'))
with open(os.path.join(HERE, 'build_log.txt'), 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(LOG))
print('done in %.1f s' % (time.time() - t0))
