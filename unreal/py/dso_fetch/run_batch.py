"""python -I run_batch.py id1 id2 ... | --galaxies | --globulars | --planetaries  [--force] [-j N]"""
import json, os, sys, time, traceback
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)


def one(args):
    oid, force, layer = args
    import configs, process
    t = time.time()
    try:
        cfg = configs.get(oid)
        if layer:
            cov = configs.COV.get(oid, {}).get(layer, {})
            if not (cov.get("g", 0) > 0.98 and cov.get("r", 0) > 0.98 and sum(v > 0.98 for v in cov.values()) >= 3):
                return oid + "/" + layer, "SKIP not covered", 0
            cfg["layer"] = layer; cfg["out_suffix"] = "_" + layer
        if not cfg.get("layer"):
            return oid, "SKIP no layer", 0
        r = process.run(cfg, force=force)
        return oid + "/" + cfg["layer"], "ok %s V_ap %.2f->%.2f star %.3f frac %.3f" % (cfg["layer"], r["V_ap_before_stars"], r["V_ap_after_stars"],
                                                         r["star_light_removed_frac_aperture"] or 0, r["flux_fraction_in_image"]), time.time() - t
    except Exception as e:  # noqa: BLE001
        return oid, "FAIL " + repr(e)[:300] + "\n" + traceback.format_exc()[-800:], time.time() - t


if __name__ == "__main__":
    import objects
    a = sys.argv[1:]
    force = "--force" in a
    j = 4
    if "-j" in a:
        j = int(a[a.index("-j") + 1])
    ids = [x for x in a if not x.startswith("-") and not x.isdigit()]
    if "--galaxies" in a: ids += [g[0] for g in objects.GALAXIES]
    if "--globulars" in a: ids += [g[0] for g in objects.GLOBULARS]
    if "--planetaries" in a: ids += [g[0] for g in objects.PLANETARIES]
    log = open(os.path.join(os.path.dirname(HERE), "_meta", "batch_log.txt"), "a")
    layers = [None]
    if "--layers" in a:
        layers = a[a.index("--layers") + 1].split(",")
        ids = [x for x in ids if x != a[a.index("--layers") + 1]]
    with ProcessPoolExecutor(j) as ex:
        for oid, msg, dt in ex.map(one, [(i, force, L) for i in ids for L in layers]):
            line = f"{oid:14s} {dt:6.1f}s {msg}"
            print(line, flush=True); log.write(line + "\n"); log.flush()
