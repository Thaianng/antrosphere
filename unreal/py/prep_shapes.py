"""Run with system Python: real shapes of small bodies → source/universe/SM_Shape_<id>.obj, from Data/shapes.json
(shape models fetched into source/shapes_dl/<id>/shape.obj: km, body-fixed frame, +Z north pole, +X prime meridian;
see tests/shapes_research.md for sources and checks).

The OBJ is written like SM_Sphere_512 (make_sphere.py): radius units of 100 = the body's mean radius (the app scales
every body mesh by radius / 100), geographic frame x → 0°/0°, y → 90°E, z → north (Unreal's OBJ import flips Y), and
equirectangular UVs from each vertex's planetocentric longitude and latitude, so the same maps and rotation models
apply. UVs are written per face corner and unwrapped across the ±180° seam (the textures wrap in U). Normals: area-
weighted vertex normals."""
import json, math, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "source" / "universe"


def load_obj(path):
    vs, fs = [], []
    for line in open(path, encoding="utf-8", errors="replace"):
        p = line.split()
        if not p:
            continue
        if p[0] == "v":
            vs.append([float(p[1]), float(p[2]), float(p[3])])
        elif p[0] == "f":
            idx = [int(t.split("/")[0]) for t in p[1:]]
            for k in range(1, len(idx) - 1):           # fan-triangulate
                fs.append([idx[0], idx[k], idx[k + 1]])
    v = np.array(vs, dtype=np.float64)
    f = np.array(fs, dtype=np.int64)
    f = np.where(f < 0, f + len(v), f - 1)              # OBJ is 1-based; negative = relative
    return v, f


def main():
    shapes = json.loads((ROOT / "Antrosphere" / "Data" / "shapes.json").read_text(encoding="utf-8"))["bodies"]
    only = set(sys.argv[1:])
    for bid, rec in shapes.items():
        if not rec.get("obj") or (only and bid not in only):
            continue
        v, f = load_obj(ROOT / rec["obj"])
        a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
        vol = np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6
        if vol < 0:                                     # inward-facing: flip the winding
            f = f[:, [0, 2, 1]]
            vol = -vol
        r_eq = (3 * vol / (4 * math.pi)) ** (1 / 3)
        R = rec.get("mean_radius_km") or r_eq
        # vertex normals (area-weighted)
        a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
        fn = np.cross(b - a, c - a)
        vn = np.zeros_like(v)
        for k in range(3):
            np.add.at(vn, f[:, k], fn)
        vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
        # per-corner UVs from direction, unwrapped per face
        d = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-12)
        lon = np.arctan2(d[:, 1], d[:, 0])
        lat = np.arcsin(np.clip(d[:, 2], -1, 1))
        u = (lon + math.pi) / (2 * math.pi)
        vv = 0.5 + lat / math.pi
        cu = u[f]
        span = cu.max(1) - cu.min(1)
        wrap = span > 0.5
        cu[wrap] = np.where(cu[wrap] < 0.5, cu[wrap] + 1.0, cu[wrap])
        cv = vv[f]
        lines = [f"# {bid}: {rec.get('shape_source', '')}", f"# mean radius {R:.4f} km (volume-equivalent {r_eq:.4f} km); units: 100 = mean radius"]
        s = 100.0 / R
        lines += [f"v {x * s:.5f} {y * s:.5f} {z * s:.5f}" for x, y, z in v]
        lines += [f"vn {x:.5f} {y:.5f} {z:.5f}" for x, y, z in vn]
        lines += [f"vt {uu:.6f} {w:.6f}" for uu, w in zip(cu.ravel(), cv.ravel())]
        for i, (p, q, r) in enumerate(f + 1):
            t = 3 * i + 1
            lines.append(f"f {p}/{t}/{p} {q}/{t + 1}/{q} {r}/{t + 2}/{r}")
        (OUT / f"SM_Shape_{bid}.obj").write_text("\n".join(lines) + "\n")
        ext = (v.max(0) - v.min(0)) / 2
        print(f"{bid:8s} {len(v):7d} v {len(f):7d} tri  r_eq {r_eq:.3f} km (table {R:.3f})  semi-extents {ext.round(2)} km  "
              f"centroid {v.mean(0).round(3)}")


if __name__ == "__main__":
    main()
