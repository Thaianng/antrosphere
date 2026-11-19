import sys, os, json, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import configs, process, dsolib as D
oid = sys.argv[1]
for L in sys.argv[2].split(","):
    cfg = configs.get(oid); cfg["layer"] = L
    for k in sys.argv[3:]:
        kk, vv = k.split("="); cfg[kk] = json.loads(vv)
    if "fovmul" in cfg:
        cfg["npx"] = [int(n * cfg["fovmul"]) for n in cfg["npx"]]
        if max(cfg["npx"]) > 1024:
            f = 1024 / max(cfg["npx"]); cfg["pixscale"] /= f; cfg["npx"] = [int(n * f) for n in cfg["npx"]]
    cfg["id"] = oid
    try:
        r = process.run(cfg)
        print(oid, L, cfg["npx"], cfg["pixscale"], "V_ap %.2f -> %.2f field %.2f -> %.2f final %.2f  star %.3f" % (r["V_ap_before_stars"], r["V_ap_after_stars"], r["V_field_before_stars"], r["V_field_after_stars"], r["V_final_field"], r["star_light_removed_frac_aperture"]))
        shutil.copy(os.path.join(D.DL, oid, f"preview_{oid}.jpg"), os.path.join(D.DL, "_test", f"pv_{oid}_{L}.jpg"))
    except Exception as e:
        print(oid, L, "FAIL", e)
