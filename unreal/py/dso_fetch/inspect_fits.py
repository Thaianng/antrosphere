import sys, numpy as np
sys.path.insert(0, r"c:\space_web\unreal\source\dso_dl\_scripts")
from fitsio_min import read_fits
for p in sys.argv[1:]:
    for h, a in read_fits(p):
        keys = [c for c in h["_cards"] if c[:8].strip() in ("NAXIS1","NAXIS2","NAXIS3","CTYPE1","CTYPE2","CDELT1","CDELT2","CD1_1","CD1_2","CD2_2","CRPIX1","CRPIX2","CRVAL1","CRVAL2","BUNIT","BANDS","BAND0","BAND1","BAND2","BAND3","EXPTIME","BSOFTEN","BOFFSET","HIERARCH","FILTER","ZPT","MAGZERO","PIXSCAL")]
        print(p); print("\n".join(k.rstrip() for k in keys))
        if a is not None:
            a2 = a.reshape(-1, a.shape[-2], a.shape[-1])
            for k in range(a2.shape[0]):
                x = a2[k]; f = np.isfinite(x)
                print(k, "finite", f.mean().round(3), "nonzero", (x[f] != 0).mean().round(3), "pct", np.percentile(x[f], [1, 50, 99, 99.99]).round(4), "sum", x[f].sum().round(2))
