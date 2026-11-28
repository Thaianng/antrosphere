"""Shared math for CDKG-01 scene 2.2 (121.2-133.2): "chia nhau bộ não". After May 1945 about 1,600 German scientists and
engineers went to the US (Operation Paperclip; the V-2 team to Fort Bliss, Texas) and the USSR took factories, drawings
and more than 2,000 German specialists (Operation Osoaviakhim, Oct 1946; the rocket group to NII-88 at Podlipki near
Moscow). Two illustrative arcs from the Mittelwerk / Nordhausen area, dots running along them. Lighting staged: "minh hoạ".

    python lib3d/scenes/brain_drain_path.py      # framing check (VN must stay hidden)"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'earth'))
from r7_globe_path import (R, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
import borders as BD

T_START, T_END = 121.2, 133.2
NORD, BLISS, PODLIPKI = ecef(51.5, 10.8), ecef(31.8, -106.4), ecef(55.9, 37.8)
USSR_LINES = [BD.densify(l) for l in BD.outline(BD.USSR)]
USA_LINES = [BD.densify(l) for l in BD.outline(BD.USA)]
def pts(line, h=0.0): return [mul(ecef(la, lo), R + h) for la, lo in line]
def arc_point(a, b, u, h): return mul(norm(slerp(a, b, u)), R + 4 * h * u * (1 - u))
H_US, H_SU = 900.0, 450.0                                         # drawn heights only (they went by ship, train)
def us_u(T): return ss((T - 121.5) / 2.2)                         # "…được đưa sang Mỹ" 121.2-125.2
def su_u(T): return ss((T - 126.6) / 1.6)                         # "Liên Xô đến sau, chở về…" 125.2-128.0

LENS = 35.0
def _pose(pos, look, upv):
    fw = norm(sub(look, pos)); rt = norm(cross(fw, upv)); up = cross(rt, fw); return pos, rt, up, fw
KEYS = [  # (T, dir lat, dir lon, altitude km, look shift km): Atlantic view for the US arc, a pan to Europe on
    (121.2, 41.0, -42.0, 13200.0, 3500.0, 2200.0),   # "Liên Xô đến sau", then a slow drift; last = look raised
    (124.4, 41.0, -39.5, 13000.0, 3500.0, 2200.0),   # (km) so the Atlantic view sits lower in the frame
    (127.4, 55.0, 18.0, 6000.0, 1500.0, 0.0),
    (133.2, 55.0, 20.5, 5700.0, 1500.0, 0.0)]
def cam(T):
    """north up. 121.2-124.4 from over the Atlantic (the US left, Germany right of the cards); 124.4-127.4 a pan to
    Europe (Germany centre, Moscow right); then a slow drift."""
    k = 0
    while k < len(KEYS) - 2 and T > KEYS[k + 1][0]: k += 1
    t0, la0, lo0, h0, s0, v0 = KEYS[k]; t1, la1, lo1, h1, s1, v1 = KEYS[k + 1]
    u = ss((T - t0) / (t1 - t0)) if k == 1 else min(1.0, max(0.0, (T - t0) / (t1 - t0)))
    upv = ecef(90.0, 0.0); dirv = norm(slerp(ecef(la0, lo0), ecef(la1, lo1), u))
    hh = math.exp(math.log(h0) * (1 - u) + math.log(h1) * u); sh = s0 * (1 - u) + s1 * u; vs = v0 * (1 - u) + v1 * u
    fw0 = mul(dirv, -1.0); rt0 = norm(cross(fw0, upv)); up0 = cross(rt0, fw0)
    return _pose(mul(dirv, R + hh), add(mul(rt0, -sh), mul(up0, vs)), upv)
SUN = norm(ecef(40.0, -30.0))
MID = ecef(50.0, -40.0)
REGION = 'none'

if __name__ == '__main__':
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7), ecef(23.0, 105.3), ecef(8.6, 111.9)]
    for T in (121.2, 123.0, 124.4, 125.9, 127.4, 130.0, 133.2):
        pose = cam(T); W, H = 1920, 1080
        chk = {'nord': NORD, 'bliss': BLISS, 'podlipki': PODLIPKI}
        out = {k: (tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]), hidden(mul(v, R), pose)) for k, v in chk.items()}
        vis = [1 for v in VN if not hidden(mul(v, R), pose) and (lambda q: q and -80 < q[0] < W + 80 and -80 < q[1] < H + 80)(project(mul(v, R), pose, W, H))]
        print(T, out, 'VN visible', vis)
