"""Minimal pure-numpy reader for SPICE DSK type-2 (plate model) files.

DAS layout (NAIF DAS Required Reading):
  record 1 = file record; NRESVR reserved records; NCOMR comment records;
  then directory records, each followed by the data records it describes.
  Directory record (256 int32): [0]=backward ptr, [1]=forward ptr,
  [2:8]=min/max logical address for CHAR, DP, INT; [8]=type of first cluster
  (1 char, 2 dp, 3 int); [9:] = cluster record counts, sign gives the type
  step (+ = next type in cyclic order C->D->I->C, - = previous), 0 ends.
DLA layout: int[1]=format version, int[2]=head descriptor, int[3]=tail,
  each descriptor 8 ints: bwd, fwd, ibase, isize, dbase, dsize, cbase, csize.
DSK segment: first 24 doubles of the segment DP area are the descriptor; type data follow.
Type 2: int[1]=NV, int[2]=NP, plates start at int index 11;
        dp[1..6]=vertex bounds, 7..9 voxel origin, 10 voxel size, vertices at dp 11.
"""
import struct
import sys

import numpy as np

REC = 1024


def read_das(path):
    with open(path, "rb") as fh:
        data = fh.read()
    idword = data[0:8].decode("ascii", "replace")
    if not idword.startswith("DAS/"):
        raise ValueError("not a DAS file: %r" % idword)
    fmt = data[84:92].decode("ascii", "replace")
    if fmt != "LTL-IEEE":
        raise ValueError("unsupported binary format %r" % fmt)
    nresvr, nresvc, ncomr, ncomc = struct.unpack("<4i", data[68:84])
    nrec = len(data) // REC
    comments = data[REC * (1 + nresvr): REC * (1 + nresvr + ncomr)]
    rec_type = {1: [], 2: [], 3: []}
    cur = 1 + nresvr + ncomr + 1  # 1-based record number of first directory
    last = {1: 0, 2: 0, 3: 0}
    seen = set()
    while cur > 0:
        if cur in seen or cur > nrec:
            raise ValueError("bad directory chain")
        seen.add(cur)
        d = np.frombuffer(data, "<i4", 256, REC * (cur - 1))
        fwd = int(d[1])
        for t, (lo, hi) in zip((1, 2, 3), ((2, 3), (4, 5), (6, 7))):
            if d[hi] > 0:
                last[t] = max(last[t], int(d[hi]))
        t = int(d[8])
        r = cur + 1
        k = 9
        first = True
        while k < 256 and d[k] != 0:
            n = int(d[k])
            if not first:
                t = (t % 3) + 1 if n > 0 else ((t - 2) % 3) + 1
            first = False
            for _ in range(abs(n)):
                rec_type[t].append(r)
                r += 1
            k += 1
        cur = fwd
    dp = np.concatenate([np.frombuffer(data, "<f8", 128, REC * (r - 1)) for r in rec_type[2]]) if rec_type[2] else np.zeros(0)
    it = np.concatenate([np.frombuffer(data, "<i4", 256, REC * (r - 1)) for r in rec_type[3]]) if rec_type[3] else np.zeros(0, "<i4")
    return dp[: last[2]], it[: last[3]], comments.replace(b"\x00", b"\n").decode("latin-1")


def read_dsk(path):
    dp, it, comments = read_das(path)
    # DLA: 1-based int addresses
    head = int(it[1])
    segs = []
    p = head
    guard = 0
    while p > 0 and guard < 100000:
        guard += 1
        desc = it[p - 1: p - 1 + 8]
        bwd, fwd, ib, isz, db, dsz, cb, csz = [int(x) for x in desc]
        ints = it[ib: ib + isz]
        dps = dp[db: db + dsz]
        dsk_desc = dps[:24]
        seg = {
            "surface": int(dsk_desc[0]), "center": int(dsk_desc[1]),
            "class": int(dsk_desc[2]), "type": int(dsk_desc[3]),
            "frame": int(dsk_desc[4]), "corsys": int(dsk_desc[5]),
            "bounds": dsk_desc[16:22].tolist(),
        }
        if seg["type"] == 2:
            nv, npl = int(ints[0]), int(ints[1])
            seg["verts"] = dps[24 + 10: 24 + 10 + 3 * nv].reshape(nv, 3).copy()
            seg["plates"] = ints[10: 10 + 3 * npl].reshape(npl, 3).astype(np.int64) - 1
        segs.append(seg)
        p = fwd
    return segs, comments


if __name__ == "__main__":
    segs, com = read_dsk(sys.argv[1])
    for s in segs:
        print({k: v for k, v in s.items() if k not in ("verts", "plates")},
              s.get("verts", np.zeros((0, 3))).shape, s.get("plates", np.zeros((0, 3))).shape)
