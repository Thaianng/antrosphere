"""Shared math for CDKG-01 scene 4.2 (289.5-315.9): orbit vs ICBM from the same pad. Pure Python, km, ECEF.

Circular orbit 200 km up, 7.78 km/s, plane through Tyuratam at Sputnik's 65 deg inclination (heading north-east);
minimum-energy ballistic arc Tyuratam -> Washington (9,790 km great circle, "mười nghìn"), burnout speed from the
same formula as research/claims.json (v^2 = GM/R * 2 sin(psi/2) / (1 + sin(psi/2)) -> 7.2 km/s for 10,000 km);
then a fan of arcs to other cities of the time's target list. Lighting is staged (not a dated moment): "minh hoạ"."""
import math
from r7_globe_path import (R, MU, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)

PAD = ecef(45.92, 63.34)
H_ORB = 200.0
V_ORB = math.sqrt(MU / (R + H_ORB))                         # 7.78
INC = math.radians(65.1)
def _orbit_plane():
    lat = math.radians(45.92); az = math.asin(min(1.0, math.cos(INC) / math.cos(lat)))   # launch azimuth (north-east)
    east = norm(cross([0, 0, 1], PAD)); north = cross(PAD, east)
    head = norm(add(mul(north, math.cos(az)), mul(east, math.sin(az))))
    return head
HEAD_O = _orbit_plane()
def orbit_point(f):
    """f = fraction of one revolution from the pad."""
    a = 2 * math.pi * f; return mul(norm(add(mul(PAD, math.cos(a)), mul(HEAD_O, math.sin(a)))), R + H_ORB)

class Arc:
    def __init__(s, lat, lon):
        s.B = ecef(lat, lon); s.psi = math.acos(max(-1, min(1, dot(PAD, s.B)))); p = s.psi
        s.v0 = math.sqrt(MU / R * 2 * math.sin(p / 2) / (1 + math.sin(p / 2))); s.gam = (math.pi - p) / 4
        h = R * s.v0 * math.cos(s.gam); en = s.v0 ** 2 / 2 - MU / R; a = -MU / (2 * en); s.e = math.sqrt(max(0, 1 - h * h / (MU * a))); s.P = h * h / MU
        s.apo = a * (1 + s.e) - R; s.km = p * R
        # flight time (Kepler) from the pad to the target, for the "half an hour" check
        E0 = 2 * math.atan(math.sqrt((1 - s.e) / (1 + s.e)) * math.tan((math.pi - p / 2) / 2)); M0 = E0 - s.e * math.sin(E0)
        s.tof = 2 * (math.pi - M0) * math.sqrt(a ** 3 / MU)
    def point(s, u):
        th = (u - 0.5) * s.psi; r = s.P / (1 - s.e * math.cos(th))
        return mul(norm(slerp(PAD, s.B, u)), max(R, r))
MAIN = Arc(38.9, -77.04)                                   # Washington
FAN = [Arc(*c) for c in ((40.71, -74.0), (41.88, -87.63), (47.6, -122.3), (37.77, -122.42), (34.05, -118.24), (51.5, -0.13), (48.86, 2.35),
                         (29.76, -95.37), (42.36, -71.06), (39.74, -104.99))]

# timeline (voice seconds)
T_START, T_END = 289.5, 315.9
def orbit_f(T): return ss((T - 290.0) / 4.6)              # one revolution drawn 290.0-294.6 ("bảy phẩy tám")
def main_u(T): return ss((T - 296.0) / 4.8)               # the 10,000 km arc 296.0-300.8 ("bảy phẩy hai")
def fan_u(T, k): t0 = 309.2 + 0.32 * k; return ss((T - t0) / 1.6)     # "bất cứ thành phố nào"

# camera: high over the Arctic side so the pad, the pole route and North America share the face; slow drift
LENS = 35.0
SIDE_DIR = norm(add(add(mul(ecef(72.0, 0.0), 1.0), mul(PAD, 0.0)), [0, 0, 0]))
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1]))
    if dot(rt, rt) < 1e-6: rt = [1, 0, 0]
    up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    """from over the Sahara: the orbit ring runs down the eastern limb, the polar route rises above the top limb;
    the globe sits right of centre to leave the left third for the cards."""
    u = (T - T_START) / (T_END - T_START)
    dirv = norm(slerp(ecef(18.0, 4.0), ecef(20.0, -2.0), u))           # 55 deg off the orbit plane normal, 39 off the arc plane normal (searched)
    side = norm(cross([0, 0, 1], dirv))                       # points to screen-right
    look = add(mul(side, -3600.0), [0, 0, 900.0])
    return _pose(dirv, R + 23500.0 - 1200.0 * ss(u), look)
SUN = norm(add(ecef(35.0, 20.0), mul(ecef(5.0, -40.0), 0.5)))       # staged: the faces we look at are lit
MID = ecef(66.0, 10.0)
REGION = 'none'                                            # no regional VIIRS patch: the Gulf one's edge shows mid-Atlantic

if __name__ == '__main__':
    print('orbit v %.2f km/s' % V_ORB)
    print('main %.0f km, v0 %.2f km/s, apogee %.0f km, %.1f min' % (MAIN.km, MAIN.v0, MAIN.apo, MAIN.tof / 60))
    print('fan', [(round(a.km), round(a.v0, 2), round(a.tof / 60, 1)) for a in FAN])
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7)]
    for T in (289.5, 295.0, 300.0, 305.0, 310.0, 315.9):
        pose = cam(T); W, H = 1920, 1080
        pts = {'pad': mul(PAD, R), 'wash': mul(MAIN.B, R), 'LA': mul(FAN[5].B, R)}
        out = {k: (tuple(round(x) for x in project(v, pose, W, H)[:2]), hidden(v, pose)) for k, v in pts.items()}
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        vis = [tuple(round(x) for x in q[:2]) for q, h in vn if q and not h and -50 < q[0] < W + 50 and -50 < q[1] < H + 50]
        print(T, out, 'VN visible:', vis)
