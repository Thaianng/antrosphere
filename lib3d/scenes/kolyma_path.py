"""Shared math for CDKG-01 scene 2.3b (141.3-151.5): Korolev, arrested in Moscow in June 1938, sent to the Kolyma gold
fields (Maldyak mine, 1939); recalled and in 1940 put in the TsKB-29 engineers' prison (a "sharashka") in Moscow.
Illustrative arcs only (he went by train and ship). Lighting staged: "minh hoạ".

    python lib3d/scenes/kolyma_path.py      # framing check (VN must stay hidden)"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'earth'))
from r7_globe_path import (R, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
import borders as BD

T_START, T_END = 141.3, 151.5
MOSCOW, KOLYMA = ecef(55.75, 37.6), ecef(62.6, 149.5)            # Maldyak mine area, upper Kolyma
USSR_LINES = [BD.densify(l) for l in BD.outline(BD.USSR)]
def pts(line, h=0.0): return [mul(ecef(la, lo), R + h) for la, lo in line]
def arc_point(a, b, u, h): return mul(norm(slerp(a, b, u)), R + 4 * h * u * (1 - u))
H_ARC = 500.0
def out_u(T): return ss((T - 142.0) / 2.6)                        # "bị đày đi đào vàng ở vùng cực đông Siberia"
def back_u(T): return ss((T - 145.2) / 2.2)                       # "rồi bị đưa vào một nhà tù dành riêng cho kỹ sư"

LENS = 35.0
def _pose(pos, look, upv):
    fw = norm(sub(look, pos)); rt = norm(cross(fw, upv)); up = cross(rt, fw); return pos, rt, up, fw
SHIFT = 2500.0
def cam(T):
    u = ss((T - T_START) / (T_END - T_START)); upv = ecef(90.0, 0.0)
    dirv = norm(slerp(ecef(66.0, 76.0), ecef(66.5, 80.0), u))
    fw0 = mul(dirv, -1.0); rt0 = norm(cross(fw0, upv))
    return _pose(mul(dirv, R + 12400.0 - 800.0 * u), mul(rt0, -SHIFT), upv)
SUN = norm(ecef(45.0, 80.0))
MID = ecef(62.0, 90.0)
REGION = 'none'

if __name__ == '__main__':
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7), ecef(23.0, 105.3), ecef(8.6, 111.9), ecef(8.0, 104.8)]
    print('Moscow-Kolyma %.0f km' % (R * math.acos(dot(MOSCOW, KOLYMA))))
    for T in (141.3, 146.0, 151.5):
        pose = cam(T); W, H = 1920, 1080
        out = {k: tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]) for k, v in (('moscow', MOSCOW), ('kolyma', KOLYMA))}
        vis = [1 for v in VN if not hidden(mul(v, R), pose) and (lambda q: q and -80 < q[0] < W + 80 and -80 < q[1] < H + 80)(project(mul(v, R), pose, W, H))]
        print(T, out, 'VN visible', vis)
