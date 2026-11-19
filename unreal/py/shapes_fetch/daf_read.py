"""Minimal DAF (SPK/CK) reader: summaries and raw double arrays.

File record: LOCIDW[0:8], ND int@8, NI int@12, LOCIFN[16:76], FWARD int@76, BWARD int@80,
FREE int@84, LOCFMT[88:96].  Summary record: next, prev, nsum (doubles), then nsum summaries
each of ND doubles + ceil(NI/2) doubles holding NI int32.
Addresses are 1-based double-word addresses into the file (record r word w -> (r-1)*128 + w).
"""
import struct
import sys

import numpy as np


class DAF:
    def __init__(self, path):
        self.data = open(path, "rb").read()
        d = self.data
        self.idword = d[0:8].decode("ascii", "replace")
        if d[88:96] != b"LTL-IEEE":
            raise ValueError("not little-endian IEEE DAF: %r" % d[88:96])
        self.nd, self.ni = struct.unpack("<2i", d[8:16])
        self.fward, self.bward, self.free = struct.unpack("<3i", d[76:88])
        self.ss = self.nd + (self.ni + 1) // 2
        self.all = np.frombuffer(d, "<f8")

    def summaries(self):
        rec = self.fward
        out = []
        while rec > 0:
            base = (rec - 1) * 128
            nxt, prv, nsum = self.all[base: base + 3]
            for k in range(int(nsum)):
                off = base + 3 + k * self.ss
                dc = self.all[off: off + self.nd].copy()
                ic = np.frombuffer(self.data, "<i4", self.ni, (off + self.nd) * 8).copy()
                out.append((dc, ic))
            rec = int(nxt)
        return out

    def array(self, a0, a1):
        return self.all[a0 - 1: a1].copy()


if __name__ == "__main__":
    f = DAF(sys.argv[1])
    print(f.idword, "ND", f.nd, "NI", f.ni)
    s = f.summaries()
    print("segments", len(s))
    for dc, ic in s[:10]:
        print(dc, ic)
