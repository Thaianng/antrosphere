"""Read-only file-like object over HTTP range requests (with a block cache), so tifffile can read the IFDs
and one overview level of a multi-GB (Cloud-Optimized / tiled) GeoTIFF without downloading the whole file."""
import io, urllib.request


class HTTPFile(io.RawIOBase):
    def __init__(self, url, block=1 << 20):
        self.url, self.block, self.pos, self.cache = url, block, 0, {}
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=60) as r:
            self.size = int(r.headers["Content-Length"])
        self.name = url
        self.fetched = 0

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos

    def seek(self, off, whence=0):
        self.pos = off if whence == 0 else self.pos + off if whence == 1 else self.size + off
        return self.pos

    def _get(self, start, end):
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={start}-{end - 1}"})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=120) as r:
                    d = r.read()
                self.fetched += len(d)
                return d
            except Exception:
                if attempt == 4: raise

    def read(self, n=-1):
        if n is None or n < 0: n = self.size - self.pos
        n = min(n, self.size - self.pos)
        if n <= 0: return b""
        if n > 4 * self.block:                       # large reads: direct
            d = self._get(self.pos, self.pos + n); self.pos += n; return d
        out = bytearray()
        p, end = self.pos, self.pos + n
        while p < end:
            b = p // self.block
            if b not in self.cache:
                if len(self.cache) > 512: self.cache.clear()
                s = b * self.block
                self.cache[b] = self._get(s, min(s + self.block, self.size))
            blk = self.cache[b]
            o = p - b * self.block
            take = min(end - p, len(blk) - o)
            out += blk[o:o + take]; p += take
        self.pos = end
        return bytes(out)

    def readinto(self, buf):
        d = self.read(len(buf)); buf[:len(d)] = d; return len(d)


def pages(url):
    import tifffile
    f = HTTPFile(url)
    t = tifffile.TiffFile(f)
    out = []
    for i, p in enumerate(t.pages):
        out.append((i, p.shape, str(p.dtype), p.compression.name if hasattr(p.compression, "name") else p.compression,
                    p.is_tiled))
    return t, f, out


if __name__ == "__main__":
    import sys
    for u in sys.argv[1:]:
        t, f, ps = pages(u)
        print(u, f.size / 1e9, "GB")
        for p in ps: print("  ", p)
        print("   fetched", f.fetched)
