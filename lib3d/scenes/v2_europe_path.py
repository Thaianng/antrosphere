"""Shared math for CDKG-01 scene 1.1 globe (44.45-58.7): September 1944, the first V-2s. Pure Python, km, ECEF.

The first operational V-2 hit Paris on 8 Sep 1944 (fired from Gouvy, Belgium); hours later the first one on London
(Chiswick) came from Wassenaar near The Hague. Range ~320 km, apogee ~90 km (illustrative ballistic arcs: a parabola
in height over the great circle; the real trajectory is not symmetric). Real-Earth plates with the North Sea VIIRS patch
(region 'eu'); lighting staged: "minh hoạ".

    python lib3d/scenes/v2_europe_path.py      # framing check"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from r7_globe_path import (R, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)

T_START, T_END = 44.45, 58.7
HAGUE, LONDON = ecef(52.13, 4.37), ecef(51.49, -0.26)            # Wassenaar launch area -> Chiswick
GOUVY, PARIS = ecef(50.19, 5.97), ecef(48.86, 2.35)
H_TOP = 90.0
def arc_point(a, b, u, h=H_TOP): return mul(norm(slerp(a, b, u)), R + 4 * h * u * (1 - u))
def gc_km(a, b): return R * math.acos(max(-1.0, min(1.0, dot(a, b))))

def paris_u(T): return ss((T - 45.7) / 1.0)                       # "rơi xuống Paris" 46.52
def london_u(T): return ss((T - 46.9) / 1.2)                      # "rồi London" 47.48
def range_k(T): return ss((T - 50.5) / 0.6) * (1 - ss((T - 55.4) / 0.5))
def top_k(T): return ss((T - 53.5) / 0.5) * (1 - ss((T - 55.8) / 0.5))
def dive_u(T): return ss((T - 55.6) / 1.6)                        # one more warhead coming down on London, "nhanh hơn tiếng động"

LENS = 35.0
def _pose(pos, look):
    fw = norm(sub(look, pos)); rt = norm(cross(fw, norm(pos)))
    up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    u = ss((T - T_START) / (T_END - T_START))
    d0, d1 = ecef(44.0, -4.0), ecef(48.6, -3.2)
    dirv = norm(slerp(d0, d1, u)); alt = 1500.0 * (1 - u) + 420.0 * u
    look = mul(norm(slerp(ecef(50.6, 2.6), ecef(51.5, 0.6), u)), R)
    return _pose(mul(dirv, R + alt), look)
SUN = norm(ecef(30.0, -10.0))                                     # staged: early-afternoon light from the south-west
MID = ecef(50.5, 2.0)
REGION = 'eu'

if __name__ == '__main__':
    print('Hague-London %.0f km, Gouvy-Paris %.0f km' % (gc_km(HAGUE, LONDON), gc_km(GOUVY, PARIS)))
    for T in (44.45, 48.0, 52.0, 58.7):
        pose = cam(T); W, H = 1920, 1080
        pts = {'hague': HAGUE, 'london': LONDON, 'paris': PARIS, 'gouvy': GOUVY}
        print(T, {k: tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]) for k, v in pts.items()},
              'apex', tuple(round(x) for x in project(arc_point(HAGUE, LONDON, 0.5), pose, W, H)[:2]))
