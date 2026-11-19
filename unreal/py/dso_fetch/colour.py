"""Colour science for the DSO layer.

- CIE 1931 2-degree colour-matching functions, 1 nm, 360-830 nm (CVRL ciexyz31_1, copy in source/colors_dl).
- Survey bandpasses: SVO Filter Profile Service (PS1 g r i z: Tonry et al. 2012; DECam g r i z; SDSS g r i z),
  photon-counting responses. Johnson V: Bessell (1990) via SVO (Generic/Bessell.V).
- Spectra are f_lambda in W m^-2 nm^-1 on WL (300-1100 nm, 0.5 nm). AB band flux density in nanomaggies
  (1 nmgy = 3.631e-6 Jy): f_nu = int f_lam R lam dlam / (c int R dlam/lam).
- XYZ -> linear sRGB (D65), IEC 61966-2-1 matrix. Luminance Y = 0.2126 R + 0.7152 G + 0.0722 B.
- Photopic illuminance E = 683 lm/W * int f_lam ybar dlam (lux).
"""
import math, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FILT = os.path.join(os.path.dirname(HERE), "_filters")
CDIR = os.path.join(os.path.dirname(os.path.dirname(HERE)), "colors_dl")
WL = np.arange(300.0, 1100.01, 0.5)
DW = 0.5
C_NM = 2.99792458e17          # nm/s
NMGY = 3.631e-32              # W m^-2 Hz^-1
M_XYZ2RGB = np.array([[3.2404542, -1.5371385, -0.4985314],
                      [-0.9692660, 1.8760108, 0.0415560],
                      [0.0556434, -0.2040259, 1.0572252]])
LUMA = np.array([0.2126, 0.7152, 0.0722])

_d = np.loadtxt(os.path.join(CDIR, "cie_xyz_1931_2deg.csv"), delimiter=",")
CMF = np.array([np.interp(WL, _d[:, 0], _d[:, i], left=0, right=0) for i in (1, 2, 3)])

FILES = {
    "ps1": {"g": "PAN-STARRS_PS1.g", "r": "PAN-STARRS_PS1.r", "i": "PAN-STARRS_PS1.i", "z": "PAN-STARRS_PS1.z"},
    "decam": {"g": "CTIO_DECam.g", "r": "CTIO_DECam.r", "i": "CTIO_DECam.i", "z": "CTIO_DECam.z"},
    "sdss": {"g": "SLOAN_SDSS.g", "r": "SLOAN_SDSS.r", "i": "SLOAN_SDSS.i", "z": "SLOAN_SDSS.z"},
}


def response(system, band):
    if system == "bessell" and band == "V":
        d = np.loadtxt(os.path.join(FILT, "Generic_Bessell.V.dat"))
    else:
        d = np.loadtxt(os.path.join(FILT, FILES[system][band] + ".dat"))
    return np.interp(WL, d[:, 0] / 10.0, d[:, 1], left=0, right=0)


def fnu_ab(spec, R):
    """AB flux density in nanomaggies of f_lambda spectrum (W m^-2 nm^-1) through photon response R."""
    return (spec * R * WL).sum() / (C_NM * (R / WL).sum()) / NMGY


def xyz(spec):
    return CMF @ spec * DW


def rgb(spec):
    return M_XYZ2RGB @ xyz(spec)


def lux(spec):
    return 683.0 * (CMF[1] * spec).sum() * DW


def blackbody(T):
    h, c, k = 6.62607015e-34, 2.99792458e8, 1.380649e-23
    l = WL * 1e-9
    return 1.0 / l ** 5 / np.expm1(h * c / (l * k * T))


def ccm_alam_av(rv=3.1):
    """Cardelli, Clayton & Mathis (1989) A_lambda/A_V for 300-1100 nm."""
    x = 1000.0 / WL  # 1/micron
    a = np.zeros_like(x); b = np.zeros_like(x)
    ir = x < 1.1
    a[ir] = 0.574 * x[ir] ** 1.61; b[ir] = -0.527 * x[ir] ** 1.61
    op = ~ir
    y = x[op] - 1.82
    a[op] = (1 + 0.17699 * y - 0.50447 * y ** 2 - 0.02427 * y ** 3 + 0.72085 * y ** 4 + 0.01979 * y ** 5
             - 0.77530 * y ** 6 + 0.32999 * y ** 7)
    b[op] = (1.41338 * y + 2.28305 * y ** 2 + 1.07233 * y ** 3 - 5.38434 * y ** 4 - 0.62251 * y ** 5
             + 5.30260 * y ** 6 - 2.09002 * y ** 7)
    return a + b / rv


def redden(spec, ebv, rv=3.1):
    return spec * 10 ** (-0.4 * ebv * rv * ccm_alam_av(rv))


def sun():
    rows = []
    with open(os.path.join(CDIR, "ASTMG173.csv")) as f:
        for line in f.readlines()[2:]:
            p = line.strip().split(",")
            rows.append((float(p[0]), float(p[1])))
    a = np.array(rows)
    return np.interp(WL, a[:, 0], a[:, 1])


def gamut_map(rgbv):
    """Desaturate toward white (R=G=B) at constant luminance until no channel is negative. Works on (...,3)."""
    r = np.asarray(rgbv, float)
    Y = r @ LUMA
    mn = r.min(axis=-1)
    with np.errstate(invalid="ignore", divide="ignore"):
        t = np.where(mn < 0, Y / np.maximum(Y - mn, 1e-30), 1.0)
    t = np.clip(np.nan_to_num(t, nan=0.0), 0, 1)[..., None]
    out = t * r + (1 - t) * Y[..., None]
    return np.where((Y > 0)[..., None], out, 0.0)


def norm_y(v):
    v = np.asarray(v, float)
    return v / (v @ LUMA)


# ------------------------------------------------------------- continuum matrix
def continuum_templates():
    T = np.geomspace(3000, 25000, 40)
    out, labels = [], []
    for ebv in (0.0, 0.25, 0.5):
        for t in T:
            s = redden(blackbody(t), ebv)
            out.append(s); labels.append(f"BB{t:.0f}K_E{ebv}")
    s = sun(); out.append(s); labels.append("Sun")
    return out, labels


def continuum_matrix(system, bands):
    """Linear map from band fluxes (nmgy) to [R, G, B, V_AB flux (nmgy), E_lux], least squares over smooth continua
    (blackbodies 3000-25000 K, reddened E(B-V) = 0, 0.25, 0.5, CCM R_V = 3.1, and the Sun). Each template is
    normalised to unit luminance. Returns M (5 x nb) and diagnostics."""
    Rb = [response(system, b) for b in bands]
    RV = response("bessell", "V")
    X, Y = [], []
    temps, labels = continuum_templates()
    for s in temps:
        s = s / fnu_ab(s, Rb[1])          # unit flux in the second (r) band
        X.append([fnu_ab(s, R) for R in Rb])
        Y.append(list(rgb(s)) + [fnu_ab(s, RV), lux(s)])
    X, Y = np.array(X), np.array(Y)
    # weight by inverse of flux scale so the fit is relative
    sc = np.abs(Y).mean(axis=0)
    M, *_ = np.linalg.lstsq(X, Y / sc, rcond=None)
    M = M * sc
    P = X @ M
    rel = np.abs(P - Y) / np.abs(Y[:, :3]).max(axis=1, keepdims=True)
    # colour check on the Sun
    i = labels.index("Sun")
    return M.T, {"max_rel_resid": float(rel[:, :3].max()), "median_rel_resid": float(np.median(rel[:, :3])),
                 "sun_rgb_true": list(norm_y(Y[i, :3])), "sun_rgb_fit": list(norm_y(P[i, :3])),
                 "V_resid_mag_max": float(np.max(np.abs(2.5 * np.log10(P[:, 3] / Y[:, 3])))),
                 "lux_resid_max": float(np.max(np.abs(P[:, 4] / Y[:, 4] - 1)))}


# ------------------------------------------------------------- emission lines
LINES = {  # air wavelengths, nm
    "Ha": 656.28, "NII6548": 654.80, "NII6583": 658.35, "SII6716": 671.64, "SII6731": 673.08,
    "HeI6678": 667.82, "OI6300": 630.03, "OI6363": 636.38, "ArIII7136": 713.58, "OII7325": 732.5,
    "HeI7065": 706.52, "HeI5876": 587.56, "NII5755": 575.46,
    "Hb": 486.13, "Hg": 434.05, "Hd": 410.17, "OIII4959": 495.89, "OIII5007": 500.68, "HeII4686": 468.57,
    "HeI4471": 447.15, "NeIII3869": 386.88, "OII3727": 372.7,
}


def line_spec(intens):
    """Spectrum (W m^-2 nm^-1 per unit total) of lines with given intensities (dict name -> relative flux)."""
    s = np.zeros_like(WL)
    for k, v in intens.items():
        lam = LINES[k]
        i = int(round((lam - WL[0]) / DW))
        f = (lam - WL[i]) / DW
        j = i + (1 if f >= 0 else -1)
        f = abs(f)
        s[i] += v * (1 - f) / DW
        s[j] += v * f / DW
    return s


def red_group(r):
    """Lines on the H-alpha side, relative to H-alpha = 1. r: dict of ratios (to H-alpha)."""
    d = {"Ha": 1.0}
    n83 = r.get("NII6583", 0.3)
    d["NII6583"] = n83; d["NII6548"] = n83 / 3.05
    s = r.get("SII", 0.1)            # sum 6716+6731
    d["SII6716"] = s * 0.55; d["SII6731"] = s * 0.45
    d["HeI6678"] = r.get("HeI6678", 0.012)
    d["HeI5876"] = r.get("HeI5876", 0.035)
    d["OI6300"] = r.get("OI6300", 0.01); d["OI6363"] = d["OI6300"] / 3.0
    d["ArIII7136"] = r.get("ArIII7136", 0.03)
    d["OII7325"] = r.get("OII7325", 0.02)
    d["HeI7065"] = r.get("HeI7065", 0.01)
    d["NII5755"] = r.get("NII5755", 0.004)
    return d


def blue_group(r):
    """Lines on the H-beta side, relative to H-beta = 1."""
    d = {"Hb": 1.0, "Hg": r.get("Hg", 0.44), "Hd": r.get("Hd", 0.24)}
    o3 = r.get("OIII5007", 1.0)
    d["OIII5007"] = o3; d["OIII4959"] = o3 / 2.98
    d["HeII4686"] = r.get("HeII4686", 0.0)
    d["HeI4471"] = r.get("HeI4471", 0.04)
    d["NeIII3869"] = r.get("NeIII3869", 0.1 * o3 / 3)
    d["OII3727"] = r.get("OII3727", 1.0)
    return d


def emission_matrix(system, bands, ratios, cont="flatnu", ebv_cont=0.0):
    """Three-component model per pixel: continuum (shape `cont`), red line group (H-alpha family), blue line group
    (H-beta family), with intra-group ratios fixed from the literature. Band fluxes f (nb) = A a; a = pinv(A) f.
    Returns M (5 x nb) mapping band fluxes to [R, G, B, V_AB flux, E_lux] (raw, not gamut-mapped), the component
    spectra and A."""
    Rb = [response(system, b) for b in bands]
    RV = response("bessell", "V")
    if cont == "flatnu":
        c = WL ** -2.0
    elif cont.startswith("powerlaw"):
        alpha = float(cont.split(":")[1])      # f_nu ~ nu^-alpha  -> f_lam ~ lam^(alpha-2)
        c = WL ** (alpha - 2.0)
    elif cont.startswith("bb"):
        c = blackbody(float(cont.split(":")[1]))
    else:
        raise ValueError(cont)
    c = redden(c, ebv_cont)
    c = c / c.sum()
    comps = [c, line_spec(red_group(ratios)), line_spec(blue_group(ratios))]
    A = np.array([[fnu_ab(s, R) for s in comps] for R in Rb])     # nb x 3
    out = np.array([list(rgb(s)) + [fnu_ab(s, RV), lux(s)] for s in comps]).T   # 5 x 3
    Ainv = np.linalg.pinv(A)
    return out @ Ainv, comps, A, out


if __name__ == "__main__":
    for sysn, bands in (("ps1", "gri"), ("decam", "gri"), ("decam", "grz"), ("sdss", "gri"), ("ps1", "griz")):
        M, d = continuum_matrix(sysn, list(bands))
        print(sysn, bands, [np.round(m / np.abs(m).max(), 4).tolist() for m in M], d)
