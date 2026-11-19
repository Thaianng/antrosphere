"""Checks kerr.py (the numpy reference for M_Galaxy's Kerr branch) against independent values in tests/gc_stars_m87.json
(kerr_checks, computed by a separate script): equatorial deflection angles (Iyer & Hansen 2009 elliptic integrals and
direct quadrature, a = 0 and 0.9) and Bardeen's critical curve (area-equivalent diameter and centroid).

    python py/blackhole/check_kerr.py [--float32]
"""
import json
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
import kerr as K  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
REF = json.loads((ROOT / "tests/gc_stars_m87.json").read_text(encoding="utf-8"))["kerr_checks"]
DT = np.float32 if "--float32" in sys.argv else np.float64


def ray_for_b(a, b, r0, prograde):
    """Equatorial camera at (r0, 0, 0); find the look direction whose photon has L/E = ±b (bisection on its angle)."""
    cam = np.array([r0, 0.0, 0.0])
    s = 1.0 if prograde else -1.0

    def rd_of(al):
        # the photon arrives with momentum −rd; prograde (L > 0) means −rd_y > 0
        return np.array([[-math.cos(al), -s * math.sin(al), 0.0]])

    lo, hi = 0.0, math.asin(min(1.0, 2.0 * b / r0))
    for _ in range(80):
        mid = 0.5 * (lo + hi)
        _, _, _, _, _, E, L, _ = K.init(cam, rd_of(mid), a)
        if abs(L[0] / E[0]) < b:
            lo = mid
        else:
            hi = mid
    return cam, rd_of(0.5 * (lo + hi))


def deflections():
    out = []
    for key, v in REF["equatorial_deflection"]["value"].items():
        a = float(key.split("_")[0][1:])
        pro = "prograde" in key
        b = float(key.split("_b")[-1])
        r0 = 1e6
        cam, rd = ray_for_b(a, b, r0, pro)
        D, cap, _ = K.trace(cam, rd, a, kappa=0.02, dtype=DT)
        ref = "captured" if v.get("captured") else v["deflection_deg_IyerHansen"]
        if cap[0] or ref == "captured":
            out.append((key, "captured" if cap[0] else "escaped", ref))
            continue
        dev = math.degrees(math.acos(np.clip(np.dot(rd[0], D[0]), -1, 1)))
        out.append((key, dev, v["deflection_deg_IyerHansen"]))
    return out


def shadow(a, inc, n=360, half=6.5, r0=1e5):
    """Captured region on a screen of impact parameters (α right, β along the projected spin), camera at r0."""
    i = math.radians(inc)
    X = r0 * np.array([math.sin(i), 0.0, math.cos(i)])
    fwd = -X / r0
    up = np.array([0, 0, 1.0]) - fwd[2] * fwd
    up /= np.linalg.norm(up)
    right = np.cross(fwd, up)
    ax = (np.arange(n) + 0.5) / n * 2 * half - half
    A, B = np.meshgrid(ax, ax[::-1])
    rd = fwd + (A[..., None] * right + B[..., None] * up) / r0
    rd = (rd / np.linalg.norm(rd, axis=-1, keepdims=True)).reshape(-1, 3)
    _, cap, _ = K.trace(X, rd, a, kappa=0.02, dtype=DT)
    cap = cap.reshape(n, n)
    px = ax[1] - ax[0]
    # a static camera at r0 sees impact parameter b under sin ψ = b√(1 − 2/r0)/r0: screen offsets are b√(1 − 2/r0)
    scale = 1.0 / math.sqrt(1 - 2 / r0)
    area = cap.sum() * px * px * scale * scale
    return 2 * math.sqrt(area / math.pi), A[cap].mean() * scale


def main():
    print(f"kerr.py ({DT.__name__}) vs tests/gc_stars_m87.json kerr_checks")
    worst = 0.0
    for key, got, ref in deflections():
        if isinstance(got, str) or isinstance(ref, str):
            print(f"  {key:22s} {got}  (ref {ref})")
            continue
        worst = max(worst, abs(got - ref))
        print(f"  {key:22s} deflection {got:9.4f}°  ref {ref:9.4f}°  Δ {got - ref:+.4f}°")
    print(f"  worst deflection error {worst:.4f}°")
    curves = REF["critical_curve"]["curves"]["value"]
    for (a, inc, k) in ((0.94, 17, "a0.94_i17"), (0.5, 25, "a0.5_i25"), (0.0, 17, "a0")):
        d, ca = shadow(a, inc)
        ref = curves[k].get("area_equivalent_diameter", curves[k]["mean_diameter_2<R(phi)>"])
        rc = curves[k].get("centroid_alpha", 0.0)
        print(f"  shadow a={a} i={inc}°: area-equivalent d {d:.4f} M (ref {ref:.4f}, Δ {d - ref:+.4f}), "
              f"centroid α {ca:+.4f} M (ref {rc:+.4f})")


if __name__ == "__main__":
    main()
