"""Shared math for CDKG-02 scene 2.2 (157.5-187.0): Explorer 1's Geiger counter and the Van Allen belts. Pure Python,
km, ECEF.

Explorer 1 (launched 31 Jan 1958 03:48 UTC): perigee 358 km, apogee 2,550 km, inclination 33.24 deg, period 114.8 min
(NSSDCA 1958-001A). Its argument of perigee / node here are set so the apogee arc lies over the South Atlantic in view
(the counter's "zero" passes really came over South America and the South Atlantic, where the inner belt dips low).
The dot runs about one revolution while the voice explains; the counter reading is illustrative (rises with height,
then jams to 0 inside the belt) -> "minh hoạ".

Belts: dipole shells r = L cos^2(lambda) in Earth radii, magnetic axis tilted to the 1958 geomagnetic pole (78.5 N,
69 W). Inner belt L ~ 1.2-2.5 (protons, peak ~1.5), outer belt L ~ 3-7 (electrons, peak ~4.5), slot between; particles
only within their mirror latitudes. Drawn by van_allen_overlay.py as a projected particle cloud.

    python lib3d/scenes/van_allen_path.py       # framing check (VN hidden), altitudes"""
import math
from r7_globe_path import (R, MU, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)

T_START, T_END = 157.5, 187.0
# ---- Explorer 1 orbit
RP, RA = R + 358.0, R + 2550.0
A_ORB = (RP + RA) / 2; E_ORB = (RA - RP) / (RA + RP); INC = math.radians(33.24)
_node = norm(ecef(0.0, 30.0))                               # ascending node (illustrative)
_nrm = norm(add(mul([0, 0, 1], math.cos(INC)), mul(norm(cross([0, 0, 1], _node)), -math.sin(INC))))
_q = norm(cross(_nrm, _node))
W_PERI = math.radians(115.0)                                   # perigee angle from the node -> apogee over the S Atlantic
_P = norm(add(mul(_node, math.cos(W_PERI)), mul(_q, math.sin(W_PERI)))); _Q = norm(cross(_nrm, _P))
def orbit_at(nu):
    r = A_ORB * (1 - E_ORB ** 2) / (1 + E_ORB * math.cos(nu))
    return add(mul(_P, r * math.cos(nu)), mul(_Q, r * math.sin(nu)))
def nu_of_M(M):
    E = M
    for _ in range(30): E -= (E - E_ORB * math.sin(E) - M) / (1 - E_ORB * math.cos(E))
    return 2 * math.atan2(math.sqrt(1 + E_ORB) * math.sin(E / 2), math.sqrt(1 - E_ORB) * math.cos(E / 2))
def sat_M(T):   # perigee at "Lên càng cao" (157.8), climbs to apogee by ~166, then drifts on through the belt
    return math.pi * ss((T - 157.8) / 8.5) ** 0.8 + 0.3 * math.pi * ss((T - 166.3) / 8.0)
def sat(T): return orbit_at(nu_of_M(sat_M(T)))
def alt(T): p = sat(T); return math.sqrt(dot(p, p)) - R
def orbit_f(T): return ss((T - 157.6) / 1.4)                  # the ellipse draws itself in

# ---- magnetic frame (1958 geomagnetic north pole)
MZ = ecef(78.5, -69.0); MX = norm(cross(MZ, [0, 0, 1])); MY = cross(MZ, MX)
def mag_point(L, lam, phi):
    r = R * L * math.cos(lam) ** 2
    e = add(mul(MX, math.cos(phi) * math.cos(lam)), mul(MY, math.sin(phi) * math.cos(lam)))
    return add(mul(e, r), mul(MZ, r * math.sin(lam)))
def in_belt(p):
    """0..1 particle density at an ECEF point (inner + outer belt, illustrative profile)."""
    r = math.sqrt(dot(p, p)) / R
    sl = dot(norm(p), MZ); cl2 = max(1e-6, 1 - sl * sl); L = r / cl2
    lam = math.asin(max(-1.0, min(1.0, sl)))
    inner = math.exp(-((L - 1.55) / 0.35) ** 2) * (1.0 if abs(lam) < math.radians(38) else 0.0)
    outer = math.exp(-((L - 4.6) / 1.1) ** 2) * (1.0 if abs(lam) < math.radians(58) else 0.0)
    return max(inner, 0.8 * outer) * (1.0 if r > 1.01 else 0.0)

def counts(T):
    """illustrative counter reading: rises with altitude, jams to 0 once the craft is deep in the inner belt."""
    a = alt(T); dens = in_belt(sat(T))
    if dens > 0.55 and a > 1100.0: return 0
    return int(3 + 32 * min(1.0, a / 1100.0) ** 1.4)

def belt_f(T): return ss((T - 174.2) / 3.0)                    # "Hoá ra Trái Đất được bao quanh..."
def outer_f(T): return ss((T - 176.0) / 2.6)
def name_f(T): return ss((T - 179.3) / 0.8)                    # "Ngày nay chúng mang tên ông"

# ---- camera: close on the orbit, then pull back to show both belts
LENS = 35.0
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1]))
    if dot(rt, rt) < 1e-6: rt = [1, 0, 0]
    up = cross(rt, fw); return pos, rt, up, fw
def back(T): return ss((T - 173.2) / 8.0)
def cam(T):
    u = (T - T_START) / (T_END - T_START)
    dirv = norm(slerp(ecef(16.0, -42.0), ecef(24.0, -34.0), ss(u)))      # ~45 deg off the orbit plane: an open ellipse
    side = norm(cross([0, 0, 1], dirv)); b = back(T)
    look = add(mul(side, 4200.0 * (1 - b)), [0, 0, -1500.0 * (1 - b)])  # globe left of centre while the counter card is up (right)
    return _pose(dirv, R + 26000.0 + 118000.0 * b ** 1.5, look)
SUN = norm(ecef(-17.5, -10.0))                                 # 31 Jan, mid-morning over the S Atlantic (staged)
MID = ecef(-10.0, -38.0)
REGION = 'none'

if __name__ == '__main__':
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7), ecef(8.6, 111.9)]
    for T in (157.5, 162.0, 166.0, 170.0, 174.0, 180.0, 187.0):
        pose = cam(T); W, H = 1920, 1080
        vis = [project(mul(v, R), pose, W, H) for v in VN if not hidden(mul(v, R), pose)]
        vis = [q for q in vis if q and -50 < q[0] < W + 50 and -50 < q[1] < H + 50]
        e = project([0, 0, 0], pose, W, H)
        print(T, 'alt %.0f' % alt(T), 'counts', counts(T), 'belt %.2f' % in_belt(sat(T)), 'earth', tuple(round(x) for x in e[:2]), 'VN', vis)
