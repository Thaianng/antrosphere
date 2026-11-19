"""Convert a downloaded shape model to shapes_dl/<id>/shape.obj and print checks.

usage: python -I convert.py <id> <fmt> <input> [--scale S] [--weld TOL] [--flip]
                            [--source TEXT] [--frame TEXT] [--icq-sub K]
fmt: dsk | obj | icq | vf (vertex-facet table: 'v x y z' / 'f a b c' lines or
     PDS 'nv' header then vertices then facets)
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402

import meshtools as mt  # noqa: E402
import dsk_read  # noqa: E402


def load_icq(path, sub=1):
    with open(path) as fh:
        q = int(fh.readline().split()[0])
        arr = np.loadtxt(fh)
    n = q + 1
    vec = arr.reshape(6, n, n, 3)  # [face][j][i]
    if sub > 1:
        assert q % sub == 0
        vec = vec[:, ::sub, ::sub, :]
        q //= sub
        n = q + 1
    verts = vec.reshape(-1, 3)
    faces = []
    for fc in range(6):
        base = fc * n * n
        for j in range(q):
            for i in range(q):
                a = base + j * n + i
                b = a + 1
                c = a + n + 1
                d = a + n
                faces.append((a, b, c))
                faces.append((a, c, d))
    return verts, np.array(faces, np.int64)


def load_vf(path):
    vs, fs = [], []
    with open(path) as fh:
        lines = fh.read().split("\n")
    toks = [ln.split() for ln in lines if ln.strip()]
    if toks[0][0].lower() in ("v", "f"):
        for t in toks:
            if t[0].lower() == "v":
                vs.append([float(x) for x in t[1:4]])
            elif t[0].lower() == "f":
                fs.append([int(x) for x in t[1:4]])
        return np.array(vs), np.array(fs, np.int64) - 1
    # numeric table: nv / nv lines idx x y z / nf / nf lines idx a b c
    i = 0
    if len(toks[0]) == 2:  # DAMIT shape.txt: "nv nf" header, then xyz lines, then "a b c" lines
        nv, nf = int(toks[0][0]), int(toks[0][1])
        v = np.array([[float(x) for x in t[:3]] for t in toks[1:1 + nv]])
        f = np.array([[int(x) for x in t[:3]] for t in toks[1 + nv:1 + nv + nf]], np.int64) - 1
        return v, f
    nv = int(toks[i][0]); i += 1
    for _ in range(nv):
        t = toks[i]; i += 1
        vs.append([float(x) for x in t[-3:]])
    nf = int(toks[i][0]); i += 1
    for _ in range(nf):
        t = toks[i]; i += 1
        fs.append([int(x) for x in t[-3:]])
    return np.array(vs), np.array(fs, np.int64) - 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("fmt")
    ap.add_argument("inp")
    ap.add_argument("--scale", type=float, default=1.0)
    ap.add_argument("--weld", type=float, default=1e-7)
    ap.add_argument("--flip", action="store_true")
    ap.add_argument("--icq-sub", type=int, default=1)
    ap.add_argument("--segment", type=int, default=-1, help="-1 = merge all segments")
    ap.add_argument("--recenter", action="store_true", help="shift volume centroid to origin")
    ap.add_argument("--rotz", type=float, default=0.0, help="rotate about +Z by deg (frame change)")
    ap.add_argument("--header", action="append", default=[])
    a = ap.parse_args()

    info = {}
    if a.fmt == "dsk":
        segs, _ = dsk_read.read_dsk(a.inp)
        info["dsk_segments"] = [{k: s[k] for k in ("surface", "center", "class", "type", "frame", "corsys")}
                                | {"nv": len(s["verts"]), "np": len(s["plates"])} for s in segs]
        use = segs if a.segment < 0 else [segs[a.segment]]
        vs, fs, off = [], [], 0
        for s in use:
            vs.append(s["verts"]); fs.append(s["plates"] + off); off += len(s["verts"])
        v, f = np.concatenate(vs), np.concatenate(fs)
    elif a.fmt == "obj":
        v, f = mt.read_obj(a.inp)
    elif a.fmt == "icq":
        v, f = load_icq(a.inp, a.icq_sub)
    elif a.fmt == "vf":
        v, f = load_vf(a.inp)
    else:
        raise SystemExit("bad fmt")
    v = v * a.scale
    if a.rotz:
        t = np.radians(a.rotz)
        R = np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]])
        v = v @ R.T
    info["input_vertices"], info["input_faces"] = int(len(v)), int(len(f))
    v, f, ndeg = mt.weld(v, f, a.weld)
    info["degenerate_faces_dropped"] = ndeg
    vol, cen, _ = mt.mass_props(v, f)
    if vol < 0 or a.flip:
        f = f[:, [0, 2, 1]]
        info["winding_flipped"] = True
    if a.recenter:
        vol, cen, _ = mt.mass_props(v, f)
        v = v - cen
        info["recentered_by_km"] = [float(x) for x in cen]
    rep = mt.report(v, f)
    info.update(rep)
    outdir = os.path.join(os.path.dirname(HERE), a.id)
    os.makedirs(outdir, exist_ok=True)
    hdr = list(a.header) + ["units km; body-fixed frame; +Z north pole; +X prime meridian; CCW outward faces",
                            "triangles %d  r_vol_eq %.4f km" % (len(f), rep["r_vol_eq_km"])]
    mt.write_obj(os.path.join(outdir, "shape.obj"), v, f, hdr)
    with open(os.path.join(outdir, "check.json"), "w") as fh:
        json.dump(info, fh, indent=1)
    print(json.dumps(info, indent=1))


if __name__ == "__main__":
    main()
