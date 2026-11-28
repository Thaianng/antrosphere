"""Shared math for CDKG-01 scene 3.1 (176.77-202.5): "the 6,000 km problem", seen from above the North Pole.
Early 1950s: US long-range bombers and bases ringing the USSR (illustrative selection of real Strategic Air Command /
USAF bases in use 1951-57); the USSR has nothing near the US, so it must fire from home, over the pole (~9,800 km
to Washington, the minimum-energy arc of orbit_icbm_path), carrying a >5 t thermonuclear warhead instead of a V-2's 1 t.
Scene 2.4 (166.7-176.77, "hai bên… hai bài toán rất khác nhau") is the same globe turning into this view.
Lighting staged: "minh hoạ".

    python lib3d/scenes/cold_war_path.py      # framing check (VN must stay hidden)"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'earth'))
from r7_globe_path import (R, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
import borders as BD
from orbit_icbm_path import PAD, MAIN

T_PRE, T_START, T_END = 166.7, 176.77, 202.5           # 2.4 then 3.1
USSR_LINES = [BD.densify(l) for l in BD.outline(BD.USSR)]
USA_LINES = [BD.densify(l) for l in BD.outline(BD.USA)]
def pts(line, h=0.0): return [mul(ecef(la, lo), R + h) for la, lo in line]
BASES = [  # (lat, lon) - SAC / USAF bases in use in the 1950s (illustrative subset)
    (52.41, 0.56),    # Lakenheath, UK
    (51.75, -1.58),   # Brize Norton, UK
    (34.81, -6.83),   # Sidi Slimane, Morocco
    (32.10, -7.95),   # Ben Guerir, Morocco
    (32.89, 13.28),   # Wheelus, Libya
    (37.00, 35.43),   # Incirlik, Turkey
    (26.27, 50.15),   # Dhahran, Saudi Arabia
    (63.99, -22.61),  # Keflavik, Iceland
    (76.53, -68.70),  # Thule, Greenland
    (64.67, -147.10), # Eielson, Alaska
    (26.36, 127.77),  # Kadena, Okinawa
    (40.70, 141.37),  # Misawa, Japan
    (40.49, -3.45),   # Torrejon, Spain (1957)
    (49.44, 7.60),    # Ramstein, West Germany
]
def bases_k(T, i): return ss((T - (181.0 + 0.32 * i)) / 0.5)      # "căn cứ quân sự bao quanh Liên Xô" 184.0-185.6
def ring_k(T): return ss((T - 184.3) / 1.0) * (1 - ss((T - 188.6) / 0.8))   # a ring tightening round the USSR
def none_k(T): return ss((T - 186.6) / 0.5) * (1 - ss((T - 189.3) / 0.5))   # "không có căn cứ nào gần nước Mỹ"
def arc_u(T): return ss((T - 190.0) / 3.6)                        # "bắn từ chính lãnh thổ… qua nửa vòng Trái Đất"

LENS = 35.0
def _pose(pos, look, upv):
    fw = norm(sub(look, pos)); rt = norm(cross(fw, upv)); up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    """high over the pole, leaning toward Russia so both the USSR (top) and the US (bottom left) face the camera; the
    globe sits right of centre (cards on the left); slow turn."""
    upv = ecef(0.0, 75.0)
    if T < T_START:                                               # scene 2.4: the globe turns from over the North
        u = ss((T - T_PRE) / (T_START - T_PRE))                   # Atlantic up to the polar view, Vietnam stays hidden
        dirv = norm(slerp(ecef(62.0, -30.0), ecef(76.0, -55.0), u))
        fw0 = mul(dirv, -1.0); rt0 = norm(cross(fw0, upv))
        return _pose(mul(dirv, R + 22000.0 * (1 - u) + 19800.0 * u), mul(rt0, -SHIFT), upv)
    u = ss((T - T_START) / (T_END - T_START))
    dirv = norm(slerp(ecef(76.0, -55.0), ecef(74.0, -45.0), u))
    fw0 = mul(dirv, -1.0); rt0 = norm(cross(fw0, upv))
    look = mul(rt0, -SHIFT)                                       # aim left of the centre: the globe moves right
    return _pose(mul(dirv, R + 19800.0 - 600.0 * u), look, upv)   # framing searched so Vietnam stays hidden
SHIFT = 5000.0
SUN = norm(ecef(35.0, -40.0))                                     # staged: lights the whole Arctic face
MID = ecef(70.0, -20.0)
REGION = 'none'

if __name__ == '__main__':
    print('arc km %.0f apo %.0f' % (MAIN.km, MAIN.apo))
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7), ecef(23.0, 105.3)]
    for T in (166.7, 171.0, 176.77, 185.0, 194.0, 202.5):
        pose = cam(T); W, H = 1920, 1080
        chk = {'moscow': ecef(55.7, 37.6), 'wash': ecef(38.9, -77.0), 'pad': PAD, 'okinawa': ecef(26.4, 127.8), 'dhahran': ecef(26.3, 50.1), 'kamch': ecef(56, 160)}
        out = {k: (tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]), hidden(mul(v, R), pose)) for k, v in chk.items()}
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        vis = [q for q, h in vn if q and not h and -50 < q[0] < W + 50 and -50 < q[1] < H + 50]
        print(T, out, 'VN visible', vis)
