"""Mesh helpers: weld, orientation checks, mass properties, OBJ I/O."""
import json
import math

import numpy as np


def weld(verts, faces, tol=1e-9):
    """Merge vertices closer than tol (km) by rounding; drop degenerate faces."""
    q = np.round(verts / tol).astype(np.int64) if tol > 0 else verts
    _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
    inv = inv.reshape(-1)
    nv = verts[first]
    nf = inv[faces]
    keep = (nf[:, 0] != nf[:, 1]) & (nf[:, 1] != nf[:, 2]) & (nf[:, 0] != nf[:, 2])
    nf = nf[keep]
    # remove zero-volume fins: faces that share their vertex set with another face
    sf = np.sort(nf, axis=1)
    _, finv, fcnt = np.unique(sf, axis=0, return_inverse=True, return_counts=True)
    dup = fcnt[finv.reshape(-1)] > 1
    nf = nf[~dup]
    ndup = int(dup.sum())
    # remove unused vertices
    used = np.zeros(len(nv), bool)
    used[nf.ravel()] = True
    remap = -np.ones(len(nv), np.int64)
    remap[used] = np.arange(used.sum())
    return nv[used], remap[nf], int((~keep).sum()) + ndup


def mass_props(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    vol6 = np.einsum("ij,ij->i", a, np.cross(b, c))
    vol = vol6.sum() / 6.0
    cen = ((a + b + c) * vol6[:, None]).sum(0) / (24.0 * vol)
    area = 0.5 * np.linalg.norm(np.cross(b - a, c - a), axis=1).sum()
    return vol, cen, area


def inertia(v, f, cen):
    """Inertia tensor (unit density) of a closed triangle mesh about cen."""
    a, b, c = v[f[:, 0]] - cen, v[f[:, 1]] - cen, v[f[:, 2]] - cen
    d = np.einsum("ij,ij->i", a, np.cross(b, c))  # 6*tet volume
    # second moments of each tetrahedron (origin,a,b,c): integral x_i x_j dV
    s = a + b + c
    M = np.zeros((3, 3))
    for i in range(3):
        for j in range(3):
            t = (a[:, i] * a[:, j] + b[:, i] * b[:, j] + c[:, i] * c[:, j] + s[:, i] * s[:, j])
            M[i, j] = (d * t).sum() / 120.0
    return np.trace(M) * np.eye(3) - M


def edge_check(f):
    """Return (n_boundary_edges, n_nonmanifold, n_bad_orientation)."""
    e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]])
    und = np.sort(e, axis=1)
    _, cnt = np.unique(und, axis=0, return_counts=True)
    boundary = int((cnt == 1).sum())
    nonman = int((cnt > 2).sum())
    _, dcnt = np.unique(e, axis=0, return_counts=True)
    bad = int((dcnt > 1).sum())  # same directed edge used twice -> inconsistent winding
    return boundary, nonman, bad


def outward_fraction(v, f, cen):
    """Fraction of faces whose normal points away from cen (area weighted)."""
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    n = np.cross(b - a, c - a)
    r = (a + b + c) / 3.0 - cen
    w = np.linalg.norm(n, axis=1)
    return float(w[np.einsum("ij,ij->i", n, r) > 0].sum() / w.sum())


def write_obj(path, v, f, header):
    with open(path, "w", newline="\n") as fh:
        for line in header:
            fh.write("# " + line + "\n")
        np.savetxt(fh, v, fmt="v %.6f %.6f %.6f")
        np.savetxt(fh, f + 1, fmt="f %d %d %d")


def read_obj(path):
    vs, fs = [], []
    with open(path, "r", errors="replace") as fh:
        for line in fh:
            p = line.split()
            if not p:
                continue
            if p[0] == "v":
                vs.append([float(x) for x in p[1:4]])
            elif p[0] == "f":
                idx = [int(x.split("/")[0]) for x in p[1:]]
                for k in range(1, len(idx) - 1):
                    fs.append([idx[0], idx[k], idx[k + 1]])
    v = np.array(vs, float)
    f = np.array(fs, np.int64)
    f = np.where(f > 0, f - 1, len(v) + f)
    return v, f


def report(v, f):
    vol, cen, area = mass_props(v, f)
    b, nm, bad = edge_check(f)
    r = np.linalg.norm(v - cen, axis=1)
    out = {
        "n_vertices": int(len(v)), "n_triangles": int(len(f)),
        "volume_km3": float(vol), "r_vol_eq_km": float(np.cbrt(3 * abs(vol) / (4 * math.pi))),
        "area_km2": float(area),
        "centroid_km": [float(x) for x in cen],
        "bbox_min_km": [float(x) for x in v.min(0)], "bbox_max_km": [float(x) for x in v.max(0)],
        "r_min_km": float(r.min()), "r_max_km": float(r.max()),
        "boundary_edges": b, "nonmanifold_edges": nm, "inconsistent_edges": bad,
        "outward_area_fraction": outward_fraction(v, f, cen),
    }
    I = inertia(v, f, cen)
    w, vec = np.linalg.eigh(I)
    out["principal_moments_rel"] = [float(x / w.max()) for x in w]
    # axis of max moment (short axis); angle to +Z
    zax = vec[:, 2]
    out["max_moment_axis_angle_to_Z_deg"] = float(math.degrees(math.acos(min(1, abs(zax[2])))))
    xax = vec[:, 0]  # min moment = long axis
    out["long_axis_lon_deg"] = float(math.degrees(math.atan2(xax[1], xax[0])) % 180.0)
    out["long_axis_lat_deg"] = float(math.degrees(math.asin(min(1, abs(xax[2])))))
    return out


def dumps(d):
    return json.dumps(d, indent=1)
