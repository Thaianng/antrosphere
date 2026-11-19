"""Band coverage of each object's field in the Legacy Surveys viewer layers (64 px probe) -> _meta/coverage.json"""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D, configs

out_p = os.path.join(configs.META, "coverage.json")
cov = json.load(open(out_p)) if os.path.exists(out_p) else {}
pdir = os.path.join(D.DL, "_probe"); os.makedirs(pdir, exist_ok=True)


def probe(oid):
    cfg = configs.get(oid)
    fx = cfg["npx"][0] * cfg["pixscale"]; fy = cfg["npx"][1] * cfg["pixscale"]
    res = {}
    for L in ("ls-dr10", "ps1", "sdss"):
        p = os.path.join(pdir, f"{oid}_{L}.fits")
        try:
            D.legacy_cutout(p, L, cfg["center"][0], cfg["center"][1], max(fx, fy) / 64, 64, 64)
            h, a = D.load_cube(p)
            res[L] = {b: float(np.mean(a[i] != 0)) for i, b in enumerate(h.get("BANDS", "").strip())}
        except Exception as e:  # noqa: BLE001
            res[L] = {"err": 0}
    return oid, res


ids = [o for o in configs.ALL if o not in cov or "--all" in sys.argv]
with ThreadPoolExecutor(6) as ex:
    for oid, res in ex.map(probe, ids):
        cov[oid] = res
        print(oid, {L: {b: round(v, 2) for b, v in r.items()} for L, r in res.items()})
json.dump(cov, open(out_p, "w"), indent=1)
