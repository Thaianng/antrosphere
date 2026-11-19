"""Tiny VOTable (TABLEDATA) parser + TAP helpers."""
import re, urllib.parse, urllib.request, html


def parse(text):
    fields = re.findall(r'<FIELD\b([^>]*)>', text)
    names = [re.search(r'name="([^"]*)"', f).group(1) for f in fields]
    rows = []
    for tr in re.findall(r'<TR>(.*?)</TR>', text, re.S):
        tds = re.findall(r'<TD\s*/>|<TD>(.*?)</TD>', tr, re.S)
        rows.append([html.unescape(t) if t is not None else '' for t in tds])
    return names, rows


def tap(url, query, timeout=300, fmt=None):
    p = {"REQUEST": "doQuery", "LANG": "ADQL", "QUERY": query}
    if fmt:
        p["FORMAT"] = fmt
    data = urllib.parse.urlencode(p).encode()
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "dso-prep/1.0"})
    return urllib.request.urlopen(req, timeout=timeout).read().decode("utf-8", "replace")


def tap_dicts(url, query, timeout=300):
    t = tap(url, query, timeout)
    if 'QUERY_STATUS" value="ERROR' in t:
        raise RuntimeError(re.search(r'value="ERROR">(.*?)<', t, re.S).group(1))
    n, r = parse(t)
    return [dict(zip(n, x)) for x in r]

HEASARC = "https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync"
GAIA = "https://gea.esac.esa.int/tap-server/tap/sync"


import base64, struct

_SZ = {"double": (">d", 8), "float": (">f", 4), "int": (">i", 4), "long": (">q", 8), "short": (">h", 2),
       "unsignedByte": (">B", 1), "boolean": ("c", 1), "char": ("c", 1), "unicodeChar": ("2s", 2)}


def parse_any(text):
    if "<BINARY" not in text and "<BINARY2" not in text:
        return parse(text)
    fields = re.findall(r'<FIELD\b([^>]*)/?>', text)
    meta = []
    for f in fields:
        name = re.search(r'name="([^"]*)"', f).group(1)
        dt = re.search(r'datatype="([^"]*)"', f).group(1)
        m = re.search(r'arraysize="([^"]*)"', f)
        meta.append((name, dt, m.group(1) if m else None))
    b2 = "<BINARY2" in text
    raw = base64.b64decode(re.search(r'<STREAM[^>]*>(.*?)</STREAM>', text, re.S).group(1))
    rows, o = [], 0
    nf = len(meta)
    while o < len(raw):
        if b2:
            nb = (nf + 7) // 8
            nullbits = raw[o:o + nb]; o += nb
        row = []
        for name, dt, asz in meta:
            fmt, sz = _SZ[dt]
            if asz is None:
                n = 1
            elif asz.endswith("*"):
                n = struct.unpack(">i", raw[o:o + 4])[0]; o += 4
            else:
                n = int(asz.rstrip("*"))
            if dt in ("char", "unicodeChar"):
                v = raw[o:o + n * sz].decode("latin1" if dt == "char" else "utf-16-be").rstrip("\x00 ")
            elif n == 1:
                v = struct.unpack(fmt, raw[o:o + sz])[0]
                if dt == "boolean":
                    v = v in (b"T", b"t", b"1")
            else:
                v = struct.unpack(">" + fmt[1] * n, raw[o:o + n * sz])
            o += n * sz
            row.append(v)
        rows.append(row)
    return [m[0] for m in meta], rows


def query(url, q, timeout=300):
    t = tap(url, q, timeout)
    if 'QUERY_STATUS" value="ERROR' in t:
        raise RuntimeError(re.search(r'value="ERROR">(.*?)<', t, re.S).group(1))
    n, r = parse_any(t)
    return [dict(zip(n, x)) for x in r]
