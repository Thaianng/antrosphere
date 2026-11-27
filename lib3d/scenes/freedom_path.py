"""Shared math for CDKG-01 scene 5.2 (380.85-409.6): "freedom of space". Pure Python, km, ECEF.

Shot A (380.85-401.9): the US and the USSR on one face of the globe (seen from over the North Atlantic); an illustrative
reconnaissance-satellite orbit (polar, 300 km) crosses both: is flying over another country legal? Then the same ring
turns into a calm science orbit above the edge of the atmosphere (~100 km) - the precedent NSC 5520 (May 1955) wanted.
Shot B (401.9-409.6): Sputnik's real ground tracks over the contiguous US piling up over its 92 days (orbit model of
us_pass_path: Kepler + J2, no drag, so the count is an estimate: ~580 passes; research agrees 550-650).
Lighting is staged: "minh hoạ".

    python lib3d/scenes/freedom_path.py       # framing check (VN must stay hidden), pass count"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'earth'))
from r7_globe_path import (R, MU, add, sub, mul, dot, cross, norm, ecef, slerp, ss, project, hidden)
import borders as BD

T_START, T_CUT, T_END = 380.85, 401.9, 409.6
USSR_LINES = [BD.densify(l) for l in BD.outline(BD.USSR)]
USA_LINES = [BD.densify(l) for l in BD.outline(BD.USA)]
def pts(line, h=0.0): return [mul(ecef(la, lo), R + h) for la, lo in line]

# ---- shot A: an illustrative polar orbit whose ground track runs over the US, the pole and the USSR
H_SPY = 300.0
_A, _B = ecef(39.0, -98.0), ecef(56.0, 45.0)                  # Kansas -> over the pole -> Volga
N_SPY = norm(cross(_A, _B))
def spy_point(f, h=H_SPY):
    a = 2 * math.pi * f; return mul(norm(add(mul(_A, math.cos(a)), mul(cross(N_SPY, _A), math.sin(a)))), R + h)
def ring_f(T): return ss((T - 383.6) / 3.6)                    # drawn while "vệ tinh do thám"
def sat_f(T): return 0.02 + 0.55 * ss((T - 386.5) / 14.0)      # the satellite moving US -> pole -> USSR
def alarm(T): return max(0.0, min(1.0, (T - 388.4) / 0.4, (393.6 - T) / 0.6))       # "có hợp pháp không? chưa có luật"
def calm(T): return ss((T - 394.2) / 1.2)                      # "một vệ tinh khoa học, hiền lành"
def atm_k(T): return ss((T - 396.6) / 1.0)                     # "bầu trời phía trên khí quyển là của chung"
H_ATM = 100.0

# ---- shot B: Sputnik's passes over the US, day by day
import us_pass_path as U, sputnik_orbit_path as P
DAYS = 92.0
def _us_runs():
    """every revolution's run over the contiguous US, in time order: list of (t, [ecef points])."""
    out = []; n = int(DAYS * 86400 / P.PERIOD)
    for k in range(n):
        run = []; t_first = None
        for i in range(240):
            t = (k + i / 239) * P.PERIOD; p = U.sat(t)
            if P.over_us(p):
                if t_first is None: t_first = t
                run.append(mul(norm(p), R))
            elif run: break
        if len(run) > 1: out.append((t_first, run))
    return out
_RUNS = None
def runs():
    global _RUNS
    if _RUNS is None: _RUNS = _us_runs()
    return _RUNS
def runs_shown(T):
    """how many of the passes are drawn at T (accelerating, then all)."""
    return int(len(runs()) * ss((T - 402.3) / 4.4) ** 1.3)

# ---- cameras
LENS = 35.0
def _pose(dirv, dist, look):
    pos = mul(dirv, dist); fw = norm(sub(look, pos)); rt = norm(cross(fw, [0, 0, 1]))
    if dot(rt, rt) < 1e-6: rt = [1, 0, 0]
    up = cross(rt, fw); return pos, rt, up, fw
def cam(T):
    if T < T_CUT:
        u = (T - T_START) / (T_CUT - T_START)
        dirv = norm(slerp(ecef(38.0, -38.0), ecef(41.0, -31.0), ss(u)))      # ~35 deg off the spy-orbit plane: the ring reads as an open ellipse
        return _pose(dirv, R + 23500.0 - 2500.0 * ss(u), mul(dirv, 900.0))
    u = (T - T_CUT) / (T_END - T_CUT)
    dirv = norm(slerp(ecef(30.0, -92.0), ecef(33.0, -96.0), ss(u)))
    side = norm(cross([0, 0, 1], dirv))
    look = add(mul(side, -1500.0), [0, 0, 300.0])                # globe right of centre: the counter on the left
    return _pose(dirv, R + 16500.0 - 1200.0 * ss(u), look)
def SUN_AT(T): return norm(ecef(40.0, -20.0)) if T < T_CUT else norm(ecef(25.0, -80.0))
SUN = norm(ecef(42.0, -50.0))                                 # staged: lights both the Atlantic face and the US
MID = ecef(60.0, -20.0)
REGION = 'none'

if __name__ == '__main__':
    print('US passes in %d days: %d' % (DAYS, len(runs())))
    VN = [ecef(16.5, 112.0), ecef(10.0, 114.0), ecef(21.0, 105.8), ecef(10.8, 106.7)]
    for T in (380.85, 390.0, 401.8, 402.0, 409.6):
        pose = cam(T); W, H = 1920, 1080
        chk = {'kansas': ecef(39, -98), 'moscow': ecef(55.7, 37.6), 'novosib': ecef(55, 83), 'kamch': ecef(56, 160)}
        out = {k: (tuple(round(x) for x in project(mul(v, R), pose, W, H)[:2]), hidden(mul(v, R), pose)) for k, v in chk.items()}
        vn = [(project(mul(v, R), pose, W, H), hidden(mul(v, R), pose)) for v in VN]
        vis = [q for q, h in vn if q and not h and -50 < q[0] < W + 50 and -50 < q[1] < H + 50]
        print(T, out, 'VN visible', vis)
