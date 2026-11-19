"""Minimal FITS reader/writer (primary HDU + simple image extensions), no astropy.
read_fits(path) -> list of (header dict, ndarray or None). Arrays are float64 in natural FITS axis order
reversed (numpy: [naxis3, naxis2, naxis1]); row 0 is the FIRST FITS row (the bottom of the image when north is up).
BSCALE/BZERO applied. BLANK -> nan for integer images."""
import numpy as np

_DT = {8: ">u1", 16: ">i2", 32: ">i4", 64: ">i8", -32: ">f4", -64: ">f8"}


def _parse_header(buf, off):
    hdr, cards = {}, []
    while True:
        block = buf[off:off + 2880]
        if len(block) < 2880:
            return None, off
        off += 2880
        end = False
        for i in range(0, 2880, 80):
            c = block[i:i + 80].decode("latin1")
            k = c[:8].strip()
            if k == "END":
                end = True
                break
            if c[8:10] == "= ":
                v = c[10:]
                if v.strip().startswith("'"):
                    s = v.strip()[1:]
                    j = s.find("'")
                    while j >= 0 and j + 1 < len(s) and s[j + 1] == "'":
                        j = s.find("'", j + 2)
                    val = s[:j].replace("''", "'").rstrip()
                else:
                    v = v.split("/")[0].strip()
                    if v in ("T", "F"):
                        val = v == "T"
                    else:
                        try:
                            val = int(v)
                        except ValueError:
                            try:
                                val = float(v.replace("D", "E"))
                            except ValueError:
                                val = v
                hdr[k] = val
            cards.append(c)
        if end:
            break
    hdr["_cards"] = cards
    return hdr, off


def read_fits(path):
    buf = open(path, "rb").read()
    off, out = 0, []
    while off < len(buf):
        hdr, off = _parse_header(buf, off)
        if hdr is None:
            break
        nax = hdr.get("NAXIS", 0)
        bp = hdr.get("BITPIX", 8)
        shape = [hdr.get(f"NAXIS{i}", 0) for i in range(1, nax + 1)]
        n = int(np.prod(shape)) if nax else 0
        if hdr.get("XTENSION", "IMAGE").strip() not in ("IMAGE",) or hdr.get("ZIMAGE"):
            nbytes = abs(bp) // 8 * n + hdr.get("PCOUNT", 0)
            out.append((hdr, None))
        else:
            nbytes = abs(bp) // 8 * n
            if n:
                a = np.frombuffer(buf[off:off + nbytes], dtype=_DT[bp]).astype(np.float64).reshape(shape[::-1])
                if bp > 0 and "BLANK" in hdr:
                    a = np.where(a == hdr["BLANK"], np.nan, a)
                a = a * hdr.get("BSCALE", 1.0) + hdr.get("BZERO", 0.0)
            else:
                a = None
            out.append((hdr, a))
        off += (nbytes + 2879) // 2880 * 2880
    return out
