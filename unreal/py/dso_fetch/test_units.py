import sys, numpy as np
sys.path.insert(0, r"c:\space_web\unreal\source\dso_dl\_scripts")
import dsolib as D
ra, dec = float(sys.argv[1]), float(sys.argv[2]); ps = float(sys.argv[3]); n = int(sys.argv[4]); tag = sys.argv[5]
layers = sys.argv[6].split(",")
st = D.gaia_gspc(f"gspc_{tag}.json", ra, dec, ps * n / 3600 / 2 * 1.3, 13.0, 17.5)
print("gspc stars", len(st))
for L in layers:
    p = D.legacy_cutout(f"{tag}_{L}.fits", L, ra, dec, ps, n, n)
    h, a = D.load_cube(p); w = D.Tan(h)
    bands = h.get("BANDS", "").strip()
    yy, xx = np.mgrid[0:n, 0:n]
    x, y = w.world2pix(np.array([s["ra"] for s in st]), np.array([s["dec"] for s in st]))
    for bi, b in enumerate(bands):
        key = {"g": "g_sdss_mag", "r": "r_sdss_mag", "i": "i_sdss_mag", "z": "z_sdss_mag"}[b]
        rat = []
        rap = 6.0 / ps
        for s, xs, ys in zip(st, x, y):
            if s[key] is None or not (10 < xs < n - 10 and 10 < ys < n - 10): continue
            x0, y0 = int(round(xs)), int(round(ys)); R = int(rap * 2.5) + 2
            sub = a[bi, y0 - R:y0 + R + 1, x0 - R:x0 + R + 1]
            if sub.shape != (2 * R + 1, 2 * R + 1): continue
            rr = np.hypot(xx[:2*R+1, :2*R+1] - R - (xs - x0), yy[:2*R+1, :2*R+1] - R - (ys - y0))
            ap = sub[rr < rap].sum(); bg = np.median(sub[(rr > rap * 1.6) & (rr < rap * 2.4)]) * (rr < rap).sum()
            f = ap - bg
            if f <= 0 or np.all(sub == 0): continue
            rat.append(10 ** (-0.4 * (s[key] - 22.5)) / f)
        rat = np.array(rat)
        if len(rat):
            print(L, b, "N", len(rat), "catalog nmgy / image sum: median %.4g  (x ps^2 = %.4g)  scatter %.3f" % (np.median(rat), np.median(rat) * 1, mad := D.mad_sigma(np.log10(rat))))
