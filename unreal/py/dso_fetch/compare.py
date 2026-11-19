import json, os, sys, math, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import configs, objects, dsolib as D

def comb(vs):
    return -2.5 * math.log10(sum(10 ** (-0.4 * v) for v in vs))

for gid, name, rc3n, hl in objects.GALAXIES:
    r = configs.RC3[rc3n]
    vcat = r["bt_mag"] - r["bv_color_tot"] if r.get("bv_color_tot") is not None else None
    line = f"{gid:13s} Vcat {vcat if vcat is None else round(vcat,2)!s:6s}"
    for L in ("ls-dr10", "sdss"):
        p = os.path.join(D.DL, gid, f"result_{L}.json")
        if not os.path.exists(p):
            line += f" | {L:7s} --"; continue
        x = json.load(open(p))["result"]
        inc = [g["V_T"] for g in x.get("galaxies_included", [])]
        vc = comb([vcat] + inc) if vcat is not None else None
        d = (x["V_field_after_stars"] - vc) if vc else float("nan")
        line += f" | {L:7s} ap {x['V_ap_after_stars']:.2f} fld {x['V_field_after_stars']:.2f} d {d:+.2f} st {x['star_light_removed_frac_aperture']:.2f} inc{len(inc)} msk{len(x.get('neighbours_masked',[]))}"
    print(line)
