"""Reference Schwarzschild null-geodesic tracer (numpy only).

Units: G = c = M = 1 (lengths in GM/c^2).  Run with:  python -I bh_tracer.py   (self-test)

Contents
  * orbit equation  u'' + u = 3 u^2   (u = M/r, phi = azimuth in the ray's own plane)
  * deflection angle from infinity (two independent methods: quadrature and RK4)
  * azimuth swept from a finite-distance observer to infinity
  * Synge shadow angle
  * equatorial thin-disc "EHT view" image (Gralla, Lupsasca & Marrone 2020, PRD 102, 124004,
    arXiv 2008.03879, eq. 6, 7, 12, 13 and App. B; Cunningham 1975 velocities), Schwarzschild case a = 0.
"""
import numpy as np

B_CRIT = np.sqrt(27.0)          # critical impact parameter (photon sphere r = 3M)


# ---------------------------------------------------------------- geodesic basics
def periapsis(b):
    """Smallest radius reached by a ray of impact parameter b > sqrt(27) coming from infinity.
    Closed form: r0 = (2b/sqrt3) cos[ (1/3) arccos(-3 sqrt3 / b) ]  (Darwin 1959)."""
    b = np.asarray(b, float)
    return 2.0 * b / np.sqrt(3.0) * np.cos(np.arccos(-3.0 * np.sqrt(3.0) / b) / 3.0)


_GL_X, _GL_W = np.polynomial.legendre.leggauss(400)


def _int_to_root(b, u0):
    """int_0^{u0} du / sqrt(1/b^2 - u^2 + 2u^3), u0 = simple root. Substitution u = u0(1 - t^2)."""
    t = 0.5 * (_GL_X + 1.0)          # t in (0,1)
    w = 0.5 * _GL_W
    u = u0 * (1.0 - t * t)
    P = 1.0 / b**2 - u * u + 2.0 * u**3
    f = 2.0 * u0 * t / np.sqrt(P)
    return np.sum(w * f)


def _int_plain(b, u1):
    """int_0^{u1} du / sqrt(P(u)) for u1 well below the turning point (or no turning point)."""
    x = 0.5 * (_GL_X + 1.0) * u1
    w = 0.5 * _GL_W * u1
    P = 1.0 / b**2 - x * x + 2.0 * x**3
    return np.sum(w / np.sqrt(P))


def phi_inf_to_peri(b):
    """Azimuth swept between infinity and periapsis (b > sqrt27)."""
    return _int_to_root(b, 1.0 / periapsis(b))


def deflection_quad(b):
    """Total light deflection alpha(b) = 2*Phi - pi for an observer and source at infinity."""
    return 2.0 * phi_inf_to_peri(b) - np.pi


def _rk4_orbit(b, u_start, du_start, h=1e-4, phi_max=50.0):
    """Integrate u'' = -u + 3u^2 from (u_start, du_start) until u <= 0 (escape) or u >= 0.5 (horizon).
    Returns swept azimuth (linear interpolation of the end event) and flag ('inf' or 'hor')."""
    u, v, phi = float(u_start), float(du_start), 0.0
    acc = lambda uu: -uu + 3.0 * uu * uu
    while phi < phi_max:
        k1u, k1v = v, acc(u)
        k2u, k2v = v + 0.5 * h * k1v, acc(u + 0.5 * h * k1u)
        k3u, k3v = v + 0.5 * h * k2v, acc(u + 0.5 * h * k2u)
        k4u, k4v = v + h * k3v, acc(u + h * k3u)
        un = u + h / 6.0 * (k1u + 2 * k2u + 2 * k3u + k4u)
        vn = v + h / 6.0 * (k1v + 2 * k2v + 2 * k3v + k4v)
        if un <= 0.0:
            return phi + h * u / (u - un), 'inf'
        if un >= 0.5:
            return phi + h * (0.5 - u) / (un - u), 'hor'
        u, v, phi = un, vn, phi + h
    return phi, 'max'


def deflection_rk4(b, h=2e-5):
    """Same as deflection_quad, by direct integration starting at u = 0 (r = infinity)."""
    phi, flag = _rk4_orbit(b, 0.0, 1.0 / b, h=h)
    return phi - np.pi


def local_angle(b, r_o):
    """Angle psi between the ray and the direction to the hole, as measured by a static observer at r_o:
    sin psi = (b / r_o) sqrt(1 - 2/r_o)."""
    s = b / r_o * np.sqrt(1.0 - 2.0 / r_o)
    return np.arcsin(np.clip(s, -1, 1))


def impact_from_angle(psi, r_o):
    """Inverse of local_angle: b = r_o sin(psi) / sqrt(1 - 2/r_o)."""
    return r_o * np.sin(psi) / np.sqrt(1.0 - 2.0 / r_o)


def dphi_observer_to_inf(b, r_o):
    """Azimuth swept by a (backward-traced) ray from an observer at r_o to infinity.
    'out': ray leaves outward (psi > 90 deg from the hole direction) -> int_0^{u_o}.
    'in' : ray first moves inward, passes periapsis, escapes -> 2*Phi(u0) - int_0^{u_o}.
           Exists only if b > sqrt27 and r_o > periapsis(b).
    Returns dict with both (None where impossible)."""
    u_o = 1.0 / r_o
    P_o = 1.0 / b**2 - u_o**2 + 2 * u_o**3
    res = {'out': None, 'in': None}
    if P_o <= 0:                      # ray cannot exist at r_o with this b
        return res
    res['out'] = _int_plain(b, u_o)
    if b > B_CRIT and r_o > periapsis(b):
        res['in'] = 2.0 * phi_inf_to_peri(b) - _int_plain(b, u_o)
    return res


def dphi_observer_to_inf_rk4(b, r_o, inward=True, h=2e-5):
    """Independent check of dphi_observer_to_inf by RK4 from the observer position."""
    u_o = 1.0 / r_o
    P_o = 1.0 / b**2 - u_o**2 + 2 * u_o**3
    du = np.sqrt(P_o) * (1.0 if inward else -1.0)   # du/dphi > 0 means moving inward
    phi, flag = _rk4_orbit(b, u_o, du, h=h)
    return phi, flag


def synge_shadow_angle(r_o):
    """Angular radius of the Schwarzschild shadow seen by a static observer at r_o (Synge 1966):
    sin(psi_sh) = sqrt(27) sqrt(1 - 2/r_o) / r_o ; for r_o < 3 the angle exceeds 90 deg."""
    s = B_CRIT * np.sqrt(1.0 - 2.0 / r_o) / r_o
    psi = np.arcsin(np.clip(s, 0, 1))
    return np.where(r_o >= 3.0, psi, np.pi - psi)


# ---------------------------------------------------------------- emission model (GLM 2020, a = 0)
def J_su(r, gamma=-1.5, mu=2.0, sigma=0.5):
    """Johnson-SU radial emissivity, GLM 2020 eq. 12:
    J = exp(-0.5 [gamma + asinh((r-mu)/sigma)]^2) / sqrt((r-mu)^2 + sigma^2)."""
    x = (r - mu) / sigma
    return np.exp(-0.5 * (gamma + np.arcsinh(x))**2) / np.sqrt((r - mu)**2 + sigma**2)


R_ISCO = 6.0
E_ISCO = np.sqrt(8.0 / 9.0)
L_ISCO = np.sqrt(12.0)


def redshift_g_full(r, lam, b, pr_sign):
    """g = nu_obs / nu_em for gas in the equatorial plane of a Schwarzschild hole, observer at infinity.
    r: emission radius (M); lam: photon L_z/E (= -alpha sin i, GLM 2020); b: total impact parameter;
    pr_sign: sign of the photon's physical radial momentum at emission (+1 outgoing, -1 ingoing).
    r >= 6: circular Keplerian orbit, g = sqrt(1 - 3/r) / (1 - lam r^-3/2)   (GLM eq. B7, a = 0)
    2 < r < 6: plunge with ISCO E = sqrt(8/9), L = sqrt(12) (Cunningham 1975; GLM eq. B9-B15):
        u^t = E/(1-2/r), u^phi = L/r^2, u^r = -sqrt(2/(3*6)) (6/r - 1)^(3/2),
        p_t = -1, p_phi = lam, p_r = pr_sign sqrt(1 - b^2 (1-2/r)/r^2) / (1-2/r),
        g = 1 / (u^t - lam u^phi - p_r u^r)."""
    r = np.asarray(r, float)
    g = np.zeros_like(r)
    out = r >= R_ISCO
    ro = r[out]
    g[out] = np.sqrt(1.0 - 3.0 / ro) / (1.0 - lam[out] * ro**-1.5)
    ins = ~out & (r > 2.0)
    ri = r[ins]
    ut = E_ISCO / (1.0 - 2.0 / ri)
    uphi = L_ISCO / ri**2
    ur = -np.sqrt(2.0 / (3.0 * R_ISCO)) * np.clip(R_ISCO / ri - 1.0, 0, None)**1.5
    # photon covariant radial momentum (E = 1): p_r = +-sqrt(1 - b^2 (1-2/r)/r^2) / (1 - 2/r)
    pr = pr_sign[ins] * np.sqrt(np.clip(1.0 - b[ins]**2 * (1.0 - 2.0 / ri) / ri**2, 0, None)) / (1.0 - 2.0 / ri)
    g[ins] = 1.0 / (ut - lam[ins] * uphi - pr * ur)
    return g


def trace_image(n=401, fov=24.0, incl_deg=17.0, f_geo=1.5, gpow=3.0,
                gamma=-1.5, mu=2.0, sigma=0.5, h=2e-3, n_cross=3):
    """Image of the GLM equatorial model seen from infinity.
    Screen: alpha to the right, beta up; beta-axis = projection of the disc angular momentum (+z).
    Rotation is counter-clockwise on the screen (approaching side at alpha < 0) for incl < 90.
    Returns dict with intensity I (sum over crossings), per-order images, inner-shadow mask, axes."""
    inc = np.radians(incl_deg)
    ax = np.linspace(-fov / 2, fov / 2, n)
    A, B = np.meshgrid(ax, ax[::-1])          # row 0 = top (beta > 0)
    b = np.hypot(A, B).ravel()
    b = np.where(b == 0, 1e-9, b)
    alpha, beta = A.ravel(), B.ravel()
    e1 = np.array([np.sin(inc), 0.0, np.cos(inc)])          # BH -> observer
    ys = np.array([-np.cos(inc), 0.0, np.sin(inc)])         # screen up
    xs = np.array([0.0, 1.0, 0.0])                          # screen right
    e2 = (alpha[:, None] * xs + beta[:, None] * ys) / b[:, None]
    lam = -alpha * np.sin(inc)                              # photon L_z (E = 1)
    # equatorial crossings: cos(phi) e1z + sin(phi) e2z = 0
    phi0 = np.mod(np.arctan2(-e1[2], e2[:, 2]), np.pi)
    phi0 = np.where(phi0 < 1e-9, np.pi, phi0)
    cross = [phi0 + k * np.pi for k in range(n_cross)]
    N = b.size
    u = np.zeros(N); v = 1.0 / b
    alive = np.ones(N, bool)
    hit_h = np.zeros(N, bool)
    first_cross_done = np.zeros(N, bool)
    inner_shadow = np.zeros(N, bool)
    I_orders = np.zeros((n_cross, N))
    phi = 0.0
    acc = lambda uu: -uu + 3.0 * uu * uu
    phi_max = cross[-1].max() + h
    while phi < phi_max and alive.any():
        k1u, k1v = v, acc(u)
        k2u, k2v = v + 0.5 * h * k1v, acc(u + 0.5 * h * k1u)
        k3u, k3v = v + 0.5 * h * k2v, acc(u + 0.5 * h * k2u)
        k4u, k4v = v + h * k3v, acc(u + h * k3u)
        un = u + h / 6.0 * (k1u + 2 * k2u + 2 * k3u + k4u)
        vn = v + h / 6.0 * (k1v + 2 * k2v + 2 * k3v + k4v)
        for k in range(n_cross):
            sel = alive & (cross[k] >= phi) & (cross[k] < phi + h) & (un < 0.5) & (un > 0)
            if sel.any():
                s = (cross[k][sel] - phi) / h
                # cubic Hermite interpolation of u
                h00 = 2 * s**3 - 3 * s**2 + 1; h10 = s**3 - 2 * s**2 + s
                h01 = -2 * s**3 + 3 * s**2;   h11 = s**3 - s**2
                uc = h00 * u[sel] + h10 * h * v[sel] + h01 * un[sel] + h11 * h * vn[sel]
                dudphi = v[sel] + s * (vn[sel] - v[sel])
                rc = 1.0 / uc
                # backward trace: du/dphi > 0 means moving inward in trace direction, i.e. the
                # physical photon was moving OUTWARD at emission.
                prs = np.where(dudphi > 0, 1.0, -1.0)
                g = redshift_g_full(rc, lam[sel], b[sel], prs)
                fk = 1.0 if k == 0 else f_geo
                I_orders[k, sel] = fk * g**gpow * J_su(rc, gamma, mu, sigma)
                if k == 0:
                    first_cross_done[sel] = True
        newly_h = alive & (un >= 0.5)
        inner_shadow |= newly_h & ~first_cross_done
        hit_h |= newly_h
        esc = alive & (un <= 0)
        alive &= ~(newly_h | esc)
        keep = alive | newly_h | esc          # rays that just ended keep their last state
        u = np.where(alive, un, np.where(keep, un, u))
        v = np.where(alive, vn, np.where(keep, vn, v))
        u = np.where(alive, u, np.clip(u, -1.0, 1.0))
        phi += h
    I = I_orders.sum(0)
    return dict(I=I.reshape(n, n), orders=I_orders.reshape(n_cross, n, n),
                inner_shadow=inner_shadow.reshape(n, n), horizon=hit_h.reshape(n, n),
                ax=ax, incl=incl_deg, fov=fov)


# ---------------------------------------------------------------- image analysis
def gaussian_blur(img, fwhm_px):
    if fwhm_px <= 0:
        return img.copy()
    n0, n1 = img.shape
    s = fwhm_px / (2 * np.sqrt(2 * np.log(2)))
    ky = np.fft.fftfreq(n0)[:, None]; kx = np.fft.fftfreq(n1)[None, :]
    G = np.exp(-2 * np.pi**2 * s**2 * (kx**2 + ky**2))
    return np.real(np.fft.ifft2(np.fft.fft2(img) * G))


def ring_stats(img, ax, n_az=360, r_max=None):
    """EHT-style ring extraction (EHT M87 Paper IV, sect. 9.1): centre fixed at origin.
    For each azimuth: radius of peak brightness and FWHM of the radial profile.
    d = 2 <r_pk>, w = <FWHM>, A = |int I(theta) e^{i theta}| / int I(theta) on the ring,
    theta = position angle measured from screen-up towards screen-left (east-of-north if left = east).
    Also the bright/faint ratio max/min of I(theta) (10-deg smoothed)."""
    dx = ax[1] - ax[0]
    n = img.shape[0]
    r_max = r_max or ax[-1] * 0.95
    rr = np.arange(0, r_max, dx / 4)
    th = np.radians(np.arange(n_az) * 360.0 / n_az)
    # theta from up (beta) towards left (-alpha)
    X = -np.sin(th)[:, None] * rr[None, :]
    Y = np.cos(th)[:, None] * rr[None, :]
    # bilinear sample (row 0 = top)
    cx = (X - ax[0]) / dx
    cy = (ax[-1] - Y) / dx
    x0 = np.clip(np.floor(cx).astype(int), 0, n - 2); y0 = np.clip(np.floor(cy).astype(int), 0, n - 2)
    fx = cx - x0; fy = cy - y0
    P = (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) +
         img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)
    ipk = P.argmax(1)
    r_pk = rr[ipk]
    pk = P.max(1)
    fwhm = np.zeros(n_az)
    for j in range(n_az):
        half = pk[j] / 2
        prof = P[j]
        i = ipk[j]
        lo = i
        while lo > 0 and prof[lo] > half:
            lo -= 1
        hi = i
        while hi < len(prof) - 1 and prof[hi] > half:
            hi += 1
        # linear interpolation at the crossings
        rlo = rr[lo] + (half - prof[lo]) / (prof[lo + 1] - prof[lo] + 1e-300) * (rr[lo + 1] - rr[lo]) if lo < i else rr[lo]
        rhi = rr[hi - 1] + (prof[hi - 1] - half) / (prof[hi - 1] - prof[hi] + 1e-300) * (rr[hi] - rr[hi - 1]) if hi > i else rr[hi]
        fwhm[j] = rhi - rlo
    Ith = pk
    A = np.abs(np.sum(Ith * np.exp(1j * th))) / np.sum(Ith)
    pa_bright = np.degrees(np.angle(np.sum(Ith * np.exp(1j * th)))) % 360
    k = 10
    sm = np.convolve(np.r_[Ith[-k:], Ith, Ith[:k]], np.ones(2 * k + 1) / (2 * k + 1), 'valid')
    return dict(d=2 * r_pk.mean(), d_std=2 * r_pk.std(), w=fwhm.mean(), A=A,
                pa_bright_from_up_ccw=pa_bright, ratio=sm.max() / sm.min(),
                r_pk=r_pk, I_theta=Ith, theta=np.degrees(th))


if __name__ == '__main__':
    # quick self-test
    for bb in (5.3, 6, 10, 100):
        print(bb, np.degrees(deflection_quad(bb)), np.degrees(deflection_rk4(bb)))
    print('synge r=30:', np.degrees(synge_shadow_angle(np.array(30.0))))
