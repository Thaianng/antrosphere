"""Shared math for CDKG-01 scene 4.3 shot C (324.7-331.65): Sputnik's real first day in orbit. Pure Python, km, ECEF at
the insertion epoch (1957-10-04 19:33:50 UTC).

Orbit: perigee 215 km, apogee 939 km (a = 6,948 km, e = 0.052), inclination 65.1 deg, period 96.2 min; plane through
Tyuratam with the launch azimuth, perigee at insertion ~1,700 km downrange [E: argument of perigee ~ insertion].
The plane is fixed in inertial space and the Earth turns under it (0.2507 deg/min), so each revolution's ground track
lands ~24 deg further west; the tracks that cross the contiguous US are picked out. Sun: real direction at the epoch
(subsolar 4.4 S, 110.6 W: the US is in daylight). Earth frame fixed at the epoch for the plates.

    python lib3d/scenes/sputnik_orbit_path.py      # prints the passes over the US and the framing check"""
import math
from r7_globe_path import (R, MU, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
from orbit_icbm_path import PAD, HEAD_O

PERI, APO = 215.0, 939.0
A = R + (PERI + APO) / 2; E = (APO - PERI) / (2 * A); P_SEMI = A * (1 - E * E)
PERIOD = 2 * math.pi * math.sqrt(A ** 3 / MU)               # s (96.2 min)
W_E = 2 * math.pi / 86164.1                                 # rad/s
TH_INS = 1700.0 / R                                         # insertion = perigee, angle from the pad in the plane
def _inplane(th):
    return norm(add(mul(PAD, math.cos(th)), mul(HEAD_O, math.sin(th))))
def _kepler(t):
    """true anomaly at t seconds after perigee."""
    M = 2 * math.pi * (t / PERIOD); Ea = M
    for _ in range(8): Ea -= (Ea - E * math.sin(Ea) - M) / (1 - E * math.cos(Ea))
    return 2 * math.atan2(math.sqrt(1 + E) * math.sin(Ea / 2), math.sqrt(1 - E) * math.cos(Ea / 2))
def inertial(t):
    nu = _kepler(t); r = P_SEMI / (1 + E * math.cos(nu)); return mul(_inplane(TH_INS + nu), r)
def rotz(v, a): c, s = math.cos(a), math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]]
def ecef_at(t):
    """satellite in the Earth-fixed frame t seconds after insertion."""
    return rotz(inertial(t), -W_E * t)
def track(rev, n=360):
    """ground track (unit vectors * R) of revolution rev (0 = the first)."""
    return [mul(norm(ecef_at((rev + i / (n - 1)) * PERIOD)), R) for i in range(n)]
def latlon(v): v = norm(v); return math.degrees(math.asin(v[2])), math.degrees(math.atan2(v[1], v[0]))
def over_us(v):
    la, lo = latlon(v); return 25.0 <= la <= 49.0 and -124.5 <= lo <= -67.0
US_REVS = [k for k in range(16) if any(over_us(p) for p in track(k, 720))]

# timeline (voice seconds)
T_START, T_END = 324.7, 331.65
def lap_f(T): return ss((T - 324.85) / 2.55)                # one revolution drawn while "chín mươi sáu phút… một vòng Trái Đất"
def ring_fade(T): return 1.0 - ss((T - 327.5) / 0.6)         # the orbit hands over to the ground track
T_TRK0, T_TRK_STEP, T_TRK_DUR = 327.55, 0.21, 0.55          # revs 0..15 drawn one after another ("mỗi ngày nhiều lần")
def track_u(T, k): return ss((T - (T_TRK0 + T_TRK_STEP * k)) / T_TRK_DUR)

# camera: over the central US, the globe right of centre (cards on the left), slow drift west with the tracks
LENS = 35.0
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1]))
    up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    u = (T - T_START) / (T_END - T_START)
    dirv = norm(slerp(ecef(36.0, -78.0), ecef(38.0, -90.0), ss(u)))
    side = norm(cross([0, 0, 1], dirv))
    look = add(mul(side, -3400.0), [0, 0, 700.0])
    return _pose(dirv, R + 21000.0 - 1500.0 * ss(u), look)
SUN = ecef(-4.4, -110.6)
MID = ecef(38.0, -90.0)
REGION = 'none'

if __name__ == '__main__':
    print('a %.0f km, e %.4f, period %.1f min' % (A, E, PERIOD / 60))
    for k in range(16):
        pts = track(k, 720); us = [latlon(p) for p in pts if over_us(p)]
        if us: print('rev', k, 'over US', len(us), 'pts', 'lon %.0f..%.0f' % (min(p[1] for p in us), max(p[1] for p in us)))
    print('US revs', US_REVS)
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7)]
    for T in (324.7, 327.0, 329.0, 331.65):
        pose = cam(T); W, H = 1920, 1080
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        vis = [q for q, h in vn if q and not h and -50 < q[0] < W + 50 and -50 < q[1] < H + 50]
        us = project(mul(ecef(39.0, -98.0), R), pose, W, H)
        print(T, 'US centre', tuple(round(x) for x in us[:2]), 'VN visible', vis)
