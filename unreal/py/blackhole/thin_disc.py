"""The explorer's cinematic disc (key V): what Sgr A* or M87* would look like while FEEDING hard — a geometrically thin,
optically thick Novikov–Thorne disc — instead of the faint hot flow they have today. Writes Antrosphere/Data/thindisc.json.

  * flux: Page & Thorne 1974, F(r) = Ṁ/(4π r) · f(r), f = −Ω'/(E − ΩL)² ∫_{r_isco}^{r} (E − ΩL) L' dr (prograde Kerr circular
    orbits, zero torque at the ISCO), integrated numerically and checked against the closed forms (a = 0 and a = 0.94);
  * accretion rate: a fraction ṁ of Eddington, Ṁ = ṁ L_Edd / (η c²), η = 1 − E_isco; T ∝ ṁ^¼, so the tables hold T at
    ṁ = 1 and the meter key on a grid of ṁ (the explorer offers 1 %, 10 %, 30 % and each hole's measured rate);
  * each face radiates a blackbody at T_eff = (F/σ)^¼ (no colour correction); what the camera sees is a blackbody at
    T_obs = g·T_eff (I_ν/ν³ invariant), times Chandrasekhar's electron-scattering limb darkening (1 + 2.06μ)/2.373;
  * outer edge: 36 M with a taper over the last 15 % (the disc a Sun-like star makes when Sgr A* tears it apart:
    2 × tidal radius ≈ 2 × 18 M). An assumption for M87*, which swallows such stars whole.

Tables for M_Galaxy: F^¼ in units of (Ṁc²/(r_g² σ))^¼ against log radius from the ISCO to 1e6 M (an X-ray binary's disc
reaches ~1e5 M) for a* = 0.001, 0.5, 0.94, 0.998;
blackbody luminance (cd/m², CIE 1931 ȳ, Wyman 2013 fit) and linear-sRGB colour (Y = 1) against log T.
    python py/blackhole/thin_disc.py
"""
import json
import math
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]


def cmf(lam):
    """CIE 1931 colour matching functions, Wyman, Sloan & Shirley 2013 multi-lobe fit (as py/photometry.py)."""
    g = lambda x, mu, s1, s2: math.exp(-0.5 * ((x - mu) / (s1 if x < mu else s2)) ** 2)
    x = 1.056 * g(lam, 599.8, 37.9, 31.0) + 0.362 * g(lam, 442.0, 16.0, 26.7) - 0.065 * g(lam, 501.1, 20.4, 26.2)
    y = 0.821 * g(lam, 568.8, 46.9, 40.5) + 0.286 * g(lam, 530.9, 16.3, 31.1)
    z = 1.217 * g(lam, 437.0, 11.8, 36.0) + 0.681 * g(lam, 459.0, 26.0, 13.8)
    return x, y, z

SPINS = (0.001, 0.5, 0.94, 0.998)   # a = 0 runs through the Kerr branch at a = 0.001; 0.998 = Thorne's limit (Cyg X-1)
EDD_RATIO = 0.1
R_OUT, TAPER, R_MAX, NR = 36.0, 0.15, 1e6, 200
RATES = [round(10 ** x, 6) for x in np.arange(-4.0, 0.01, 0.5)]   # ṁ grid for the meter key, 1e-4 … 1
LOGT0, LOGT1, NT = 3.0, 7.5, 91        # to 3e7 K: an X-ray binary's inner disc, Doppler-boosted
G, C, MSUN, SIGMA = 6.674e-11, 2.99792458e8, 1.98847e30, 5.670374e-8
L_EDD_SUN = 1.2572e31            # W per solar mass (electron scattering, X = 0.7: 4πGMm_p c/σ_T × 1/(1+X)… ≈ 1.26e31)


def isco(a):
    z1 = 1 + (1 - a * a) ** (1 / 3) * ((1 + a) ** (1 / 3) + (1 - a) ** (1 / 3))
    z2 = math.sqrt(3 * a * a + z1 * z1)
    return 3 + z2 - math.sqrt((3 - z1) * (3 + z1 + 2 * z2))


def orbit(r, a):
    """Prograde circular orbit at BL radius r (M = 1): Ω, E, L."""
    s = np.sqrt(r)
    d = r ** 0.75 * np.sqrt(r ** 1.5 - 3 * s + 2 * a)
    return 1 / (r ** 1.5 + a), (r ** 1.5 - 2 * s + a) / d, (r * r - 2 * a * s + a * a) / d


def flux_numeric(a, r):
    """F·r_g²/(Ṁc²) at radii r (array), by quadrature of Page & Thorne's integral."""
    ri = isco(a)
    out = np.zeros_like(r)
    for i, R in enumerate(r):
        if R <= ri:
            continue
        x = ri + np.geomspace(1e-6, R - ri, 6001)   # dense near the ISCO, where L′ changes fast
        x = np.concatenate([[ri], x])
        Om, E, L = orbit(x, a)
        Lp = np.gradient(L, x)
        integ = np.sum(0.5 * ((E - Om * L)[1:] * Lp[1:] + (E - Om * L)[:-1] * Lp[:-1]) * np.diff(x))
        h = 1e-5 * R
        Op = (orbit(R + h, a)[0] - orbit(R - h, a)[0]) / (2 * h)
        Om0, E0, L0 = orbit(np.array(R), a)
        f = -Op / (E0 - Om0 * L0) ** 2 * integ
        out[i] = f / (4 * math.pi * R)
    return out


def flux_closed(a, r):
    """Page & Thorne's closed form (as written by e.g. Agol & Krolik 2000, eq. 3 with zero torque), same units."""
    x = np.sqrt(r)
    x0 = math.sqrt(isco(a))
    x1 = 2 * math.cos(math.acos(a) / 3 - math.pi / 3)
    x2 = 2 * math.cos(math.acos(a) / 3 + math.pi / 3)
    x3 = -2 * math.cos(math.acos(a) / 3)
    t = (x - x0 - 1.5 * a * np.log(x / x0)
         - 3 * (x1 - a) ** 2 / (x1 * (x1 - x2) * (x1 - x3)) * np.log((x - x1) / (x0 - x1))
         - 3 * (x2 - a) ** 2 / (x2 * (x2 - x1) * (x2 - x3)) * np.log((x - x2) / (x0 - x2))
         - 3 * (x3 - a) ** 2 / (x3 * (x3 - x1) * (x3 - x2)) * np.log((x - x3) / (x0 - x3)))
    f = 1.5 / (x * x * (x ** 3 - 3 * x + 2 * a)) * t
    return f / (4 * math.pi * r)


def blackbody_tables():
    h, c, k = 6.62607015e-34, 2.99792458e8, 1.380649e-23
    lam = np.arange(360, 831) * 1e-9
    cm = np.array([cmf(l * 1e9) for l in lam])
    M = np.array([[3.2404542, -1.5371385, -0.4985314], [-0.9692660, 1.8760108, 0.0415560], [0.0556434, -0.2040259, 1.0572252]])
    logL, rgb = [], []
    for lt in np.linspace(LOGT0, LOGT1, NT):
        T = 10 ** lt
        B = 2 * h * c * c / lam ** 5 / np.expm1(np.minimum(h * c / (lam * k * T), 700))     # W m⁻² sr⁻¹ m⁻¹
        X, Y, Z = (B[:, None] * cm).sum(0) * 1e-9
        logL.append(math.log10(683.0 * Y))                                                    # cd/m²
        v = M @ np.array([X / Y, 1.0, Z / Y])
        v = np.maximum(v, 0)
        rgb.append([float(f"{u:.5g}") for u in v / (v @ np.array([0.2126, 0.7152, 0.0722]))])
    return [round(x, 4) for x in logL], rgb


def main():
    # 1. the flux against the closed form
    rr = np.array([6.5, 8, 12, 20, 40, 1e4])
    for a in (0.001, 0.94):
        rs = rr * isco(a) / 6
        num, cl = flux_numeric(a, rs), flux_closed(a, rs)
        print(f"a {a}: Page–Thorne quadrature vs closed form, max rel. diff {np.max(np.abs(num / cl - 1)):.2e}")
    # 2. tables
    tab = {}
    for a in SPINS:
        ri = isco(a)
        r = ri * (R_MAX / ri) ** np.linspace(0, 1, NR)
        F = np.maximum(flux_closed(a, r[1:]), 0)   # the closed form (= the quadrature, checked above); 0 at the ISCO
        F = np.concatenate([[0.0], F])
        tab[str(a)] = {"r_isco": round(ri, 6), "eta": round(1 - orbit(np.array(ri), a)[1].item(), 6),
                       "F_quarter": [float(f"{v:.5g}") for v in F ** 0.25]}
    logL, rgb = blackbody_tables()
    BH = json.loads((ROOT / "Antrosphere/Data/blackhole.json").read_text(encoding="utf-8"))
    holes = {}
    masses = [("sgra", BH["mass_msun"]), ("m87", BH["m87"]["mass_msun"])]
    HJ = ROOT / "Antrosphere/Data/holes.json"
    if HJ.exists():   # the other holes (py/blackhole/holes.py)
        masses += [(h["id"], h["mass_msun"]) for h in json.loads(HJ.read_text(encoding="utf-8"))["holes"]]
    for name, mass in masses:
        rg = G * mass * MSUN / C ** 2
        out = []
        for a in SPINS:
            t = tab[str(a)]
            ri = t["r_isco"]
            r = ri * (R_MAX / ri) ** np.linspace(0, 1, NR)
            keep = r <= R_OUT   # the meter keys on the inner 36 M, what a close-up frames
            w = (r * np.gradient(r))[keep]
            Tedd = (L_EDD_SUN * mass / (t["eta"] * rg * rg * SIGMA)) ** 0.25    # T scale at ṁ = 1: (Ṁc²/(r_g²σ))^¼
            typ = []
            for m in RATES:
                T = Tedd * m ** 0.25 * np.array(t["F_quarter"])
                Lr = 10 ** np.interp(np.log10(np.maximum(T, 10 ** LOGT0)), np.linspace(LOGT0, LOGT1, NT), logL)
                # meter: area-weighted median face-on luminance (no Doppler) over the inner disc
                o = np.argsort(Lr[keep])
                cw = np.cumsum(w[o]) / w.sum()
                typ.append(float(f"{Lr[keep][o][np.searchsorted(cw, 0.5)]:.4g}"))
            T10 = Tedd * EDD_RATIO ** 0.25 * np.array(t["F_quarter"])
            mdot = EDD_RATIO * L_EDD_SUN * mass / (t["eta"] * C * C)
            out.append({"spin": a, "T_star_edd_K": float(f"{Tedd:.5g}"), "T_max_K_at_10pct": float(f"{T10.max():.4g}"),
                        "mdot_msun_yr_at_10pct": float(f"{mdot / MSUN * 3.15576e7:.4g}"), "typical_cd_m2": typ})
            print(f"{name} a {a}: at 10 % Eddington T_max {T10.max():.3g} K at r {r[np.argmax(T10)]:.2f} M, "
                  f"Ṁ {out[-1]['mdot_msun_yr_at_10pct']:.3g} M☉/yr, face-on median {typ[RATES.index(0.1)]:.3g} cd/m²")
        holes[name] = out
    res = {"_doc": __doc__.strip().splitlines()[0] + " See py/blackhole/thin_disc.py.",
           "rates": RATES, "r_out_M": R_OUT, "taper": TAPER, "r_max_M": R_MAX,
           "spins": tab, "holes": holes,
           "blackbody": {"logT0": LOGT0, "logT1": LOGT1, "log10_cd_m2": logL, "rgb": rgb}}
    (ROOT / "Antrosphere/Data/thindisc.json").write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
    print("wrote Antrosphere/Data/thindisc.json")


if __name__ == "__main__":
    main()
