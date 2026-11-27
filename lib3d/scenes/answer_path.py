"""Shared math for CDKG-01 scene 6.1 (437.13-458.64): the answer. The same pad as scene 4.2 (Tyuratam): the 200 km orbit
(7.8 km/s) and the minimum-energy arc to Washington (7.2 km/s) drawn together, their two speed cards slide into one
line; the fan of arcs; then the camera backs away for "twelve years" (1957 -> 1969). Geometry from orbit_icbm_path;
seen from a different side (over Iberia/Atlantic, ~45 deg off the orbit plane). Lighting staged: "minh hoạ"."""
import math
from r7_globe_path import (R, MU, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
from orbit_icbm_path import PAD, orbit_point, MAIN, FAN, V_ORB, SUN, MID, REGION

T_START, T_END = 437.13, 458.64
def orbit_f(T): return ss((T - 441.3) / 2.8)              # "bảy phẩy tám"
def main_u(T): return ss((T - 443.9) / 2.6)               # "và bảy phẩy hai"
def merge(T): return ss((T - 446.4) / 1.4)                # "gần nhau đến mức không còn ranh giới"
def fan_u(T, k): t0 = 448.9 + 0.22 * k; return ss((T - t0) / 1.5)   # "cuộc đua... sinh ra từ nỗi sợ"
def back(T): return ss((T - 452.0) / 6.2)                 # pull back: "mười hai năm tiếp theo"

LENS = 35.0
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1]))
    if dot(rt, rt) < 1e-6: rt = [1, 0, 0]
    up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    u = (T - T_START) / (T_END - T_START)
    dirv = norm(slerp(ecef(39.0, -8.0), ecef(43.0, -14.0), ss(u)))
    side = norm(cross([0, 0, 1], dirv))
    b = back(T)
    look = add(mul(side, -2400.0 * (1 - b)), [0, 0, 1500.0 * (1 - b)])     # globe right of centre while the cards are up
    return _pose(dirv, R + 17500.0 + 75000.0 * b * b, look)

if __name__ == '__main__':
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7)]
    for T in (437.13, 444.0, 450.0, 455.0, 458.6):
        pose = cam(T); W, H = 1920, 1080
        out = {k: (tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]), hidden(mul(v, R), pose)) for k, v in (('pad', PAD), ('wash', MAIN.B))}
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        print(T, out, 'VN visible', [q for q, h in vn if q and not h and -50 < q[0] < W + 50 and -50 < q[1] < H + 50])
