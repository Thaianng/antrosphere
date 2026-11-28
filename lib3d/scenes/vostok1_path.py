"""Shared math for CDKG-02 chapter 5: Vostok 1, 12 Apr 1961. Pure Python, km, ECEF.

Orbit 181 x 327 km, inclination 64.95 deg, period 89.34 min (NSSDCA 1961-012A); launch 06:07 UTC from Baikonur Site 1,
insertion ~06:17:30 UTC about 2,000 km downrange (perigee taken at insertion [E]). The plane is fixed in inertial space,
the Earth turns under it. Retro-fire 07:25:xx UTC, ~42 s (ESA timeline); the instrument module hung on by a cable bundle
until ~07:35 UTC. Real Sun direction for the date (declination +8.6 deg, equation of time -1 min).

Times: t = seconds after insertion. UTC(t) = 06:17:30 + t.

    python lib3d/scenes/vostok1_path.py      # ground track check at the shot times"""
import math
from r7_globe_path import R, MU, add, mul, dot, cross, norm, ecef
from orbit_icbm_path import PAD

PERI, APO = 181.0, 327.0
A = R + (PERI + APO) / 2; E = (APO - PERI) / (2 * A); P_SEMI = A * (1 - E * E)
PERIOD = 2 * math.pi * math.sqrt(A ** 3 / MU)
W_E = 2 * math.pi / 86164.1
INC = math.radians(64.95)
def _head():
    lat = math.radians(45.92); az = math.asin(min(1.0, math.cos(INC) / math.cos(lat)))
    east = norm(cross([0, 0, 1], PAD)); north = cross(PAD, east)
    return norm(add(mul(north, math.cos(az)), mul(east, math.sin(az))))
HEAD = _head()
UTC0 = 6 * 3600 + 17 * 60 + 30                   # insertion, s of day
TH_INS = 2000.0 / R
def _inplane(th): return norm(add(mul(PAD, math.cos(th)), mul(HEAD, math.sin(th))))
def _nu(t):
    M = 2 * math.pi * t / PERIOD; Ea = M
    for _ in range(10): Ea -= (Ea - E * math.sin(Ea) - M) / (1 - E * math.cos(Ea))
    return 2 * math.atan2(math.sqrt(1 + E) * math.sin(Ea / 2), math.sqrt(1 - E) * math.cos(Ea / 2))
def rotz(v, a): c, s = math.cos(a), math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1], v[2]]
def inertial(t):
    nu = _nu(t); r = P_SEMI / (1 + E * math.cos(nu)); return mul(_inplane(TH_INS + nu), r)
def sat(t):
    """ECEF km. The launch-epoch Earth frame turned by the elapsed time since launch (06:07)."""
    return rotz(inertial(t), -W_E * (t + 630.0))
def sun(t):
    """ECEF unit vector to the Sun at insertion + t."""
    utc_h = (UTC0 + t) / 3600.0
    return ecef(8.6, (12.0 - utc_h) * 15.0 + 0.25)
def latlon(v): v = norm(v); return math.degrees(math.asin(v[2])), math.degrees(math.atan2(v[1], v[0]))
def t_of_utc(h, m, s=0): return h * 3600 + m * 60 + s - UTC0

if __name__ == '__main__':
    for lab, t in (('insert', 0), ('06:40', t_of_utc(6, 40)), ('07:00', t_of_utc(7, 0)), ('07:10', t_of_utc(7, 10)),
                   ('07:25 retro', t_of_utc(7, 25)), ('07:35 cable', t_of_utc(7, 35)), ('07:45', t_of_utc(7, 45))):
        p = sat(t); la, lo = latlon(p); s = sun(t); day = dot(norm(p), s)
        print(f'{lab:12s} t={t:6.0f}  lat {la:6.1f} lon {lo:7.1f}  alt {math.sqrt(dot(p, p)) - R:5.0f}  sun-elev {math.degrees(math.asin(day)):5.1f}')
