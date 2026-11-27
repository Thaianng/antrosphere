"""Shared math for CDKG-01 scene 4.4: the R-7 core stage seen from the US at dawn, then in orbit. Pure Python, km, ECEF.

A real-geometry reconstruction: Sputnik's orbit model from sputnik_orbit_path (215 x 939 km, 65.1 deg, 96.2 min) plus J2
nodal regression (-3.1 deg/day). Twilight passes over the US with the object still in sunlight start ~12-15 Oct 1957 at
dawn (matches the reported dawn sightings). Chosen: 15 Oct 1957 11:59:56 UTC over south-central Nebraska (observer
40.6 N, 99.6 W): the light crosses from the north-west through 85 deg elevation to the south-east; Sun -10.1 deg at az
92.6 (nautical twilight), Moon 62 % lit at el 67 / az 193 (skyfield DE440s). The model ignores drag, so the date and
place are "about" right: label "tái dựng". Orbit-stage separation by mid-October is thousands of km, so the stage and
the sphere are never shown side by side.

    python lib3d/scenes/us_pass_path.py"""
import math
import sputnik_orbit_path as P
from r7_globe_path import R, add, sub, mul, dot, cross, norm, ecef

J2 = 1.08263e-3
_N = 2 * math.pi / P.PERIOD
D_OM = -1.5 * _N * J2 * (R / P.P_SEMI) ** 2 * math.cos(math.radians(65.1))   # rad/s
def sat(t):
    """ECEF km, t = seconds after insertion (4 Oct 19:33:50 UTC)."""
    return P.rotz(P.rotz(P.inertial(t), D_OM * t), -P.W_E * t)
T_CULM = 923166.0                                   # 15 Oct 1957 11:59:56 UTC
OBS_LAT, OBS_LON = 40.6, -99.6
UTC_CULM = '1957-10-15T11:59:56'
SUN = [0.98705, -0.06154, -0.14816]                 # ECEF unit at T_CULM
SUN_ALT, SUN_AZ = -10.1, 92.6                       # at the observer
MOON_ALT, MOON_AZ, MOON_PHASE = 67.28, 193.47, 0.62
_UP = ecef(OBS_LAT, OBS_LON); _E = norm(cross([0, 0, 1], _UP)); _N_ = cross(_UP, _E); _O = mul(_UP, R)
def enu_dir(tp):
    """unit vector (east, north, up) from the observer to the stage, tp = seconds after culmination."""
    d = sub(sat(T_CULM + tp), _O); return norm([dot(d, _E), dot(d, _N_), dot(d, _UP)])
def azel(tp):
    e, n, u = enu_dir(tp); return math.degrees(math.atan2(e, n)) % 360, math.degrees(math.asin(u))

if __name__ == '__main__':
    for tp in (-20, 0, 8, 10, 12, 20):
        print(tp, [round(x, 1) for x in azel(tp)])
