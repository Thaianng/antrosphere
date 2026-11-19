"""Catalogue metadata for the DSO list -> source/dso_dl/_meta/meta_<table>.json
Galaxies: RC3 (de Vaucouleurs et al. 1991, via HEASARC) + HyperLEDA (Makarov et al. 2014) + UNGC (Karachentsev et al.
2013, HEASARC neargalcat). Globulars: Harris (1996, 2010 edition, HEASARC globclust). PNe: Strasbourg-ESO catalogue
(Acker et al. 1992, HEASARC plnebulae)."""
import json, os, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import votab, objects
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "_meta")
os.makedirs(OUT, exist_ok=True)


def clean(d):
    return {k: v for k, v in d.items() if not k.startswith("__") and v not in ("", None)
            and not (isinstance(v, float) and v != v)}


def hyperleda(names):
    fields = "objname,pgc,al2000,de2000,logd25,logr25,pa,bt,vt,it,mod0,e_mod0,modbest,e_modbest,ag,type"
    sql = "objname in (" + ",".join(f"'{n}'" for n in names) + ")"
    url = ("http://atlas.obs-hp.fr/hyperleda/fG.cgi?n=meandata&c=o&of=1,leda,simbad&nra=l&nakd=1&d="
           + fields + "&sql=" + urllib.parse.quote(sql) + "&ob=&a=t")
    t = urllib.request.urlopen(url, timeout=300).read().decode("latin1")
    open(os.path.join(OUT, "hyperleda_raw.txt"), "w").write(t)
    out = {}
    cols = fields.split(",")
    for line in t.splitlines():
        if line.startswith("#") or not line.strip():
            continue
        p = line.split()
        # objname is first token; remaining columns are fixed order but may be blank -> parse by width below
        out[p[0]] = line
    return out, cols


def main():
    # RC3
    names = [g[2] for g in objects.GALAXIES]
    q = "SELECT * FROM rc3 WHERE name IN (" + ",".join(f"'{n}'" for n in names) + ")"
    rc3 = {r["name"]: clean(r) for r in votab.query(votab.HEASARC, q)}
    print("rc3", len(rc3), "of", len(names), "missing", [n for n in names if n not in rc3])
    json.dump(rc3, open(os.path.join(OUT, "meta_rc3.json"), "w"), indent=1)
    # UNGC by position
    ungc = {}
    for gid, _, n, _ in objects.GALAXIES:
        r = rc3.get(n)
        if not r:
            continue
        q = (f"SELECT * FROM neargalcat WHERE CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',{r['ra']},{r['dec']},"
             f"{0.5 if gid in ('lmc', 'smc') else 0.05}))=1")
        rows = votab.query(votab.HEASARC, q)
        if rows:
            ungc[gid] = clean(rows[0])
    print("ungc", len(ungc))
    json.dump(ungc, open(os.path.join(OUT, "meta_ungc.json"), "w"), indent=1)
    # HyperLEDA
    try:
        hl, cols = hyperleda([g[3] for g in objects.GALAXIES])
        print("hyperleda lines", len(hl))
    except Exception as e:  # noqa: BLE001
        print("hyperleda failed", e)
    # Harris
    names = [g[2] for g in objects.GLOBULARS]
    q = "SELECT * FROM globclust WHERE name IN (" + ",".join(f"'{n}'" for n in names) + ")"
    gc = {r["name"]: clean(r) for r in votab.query(votab.HEASARC, q)}
    print("globclust", len(gc), "missing", [n for n in names if n not in gc])
    json.dump(gc, open(os.path.join(OUT, "meta_globclust.json"), "w"), indent=1)
    # PNe
    names = [g[2] for g in objects.PLANETARIES]
    q = "SELECT * FROM plnebulae WHERE name IN (" + ",".join(f"'{n}'" for n in names) + ")"
    pn = {r["name"]: clean(r) for r in votab.query(votab.HEASARC, q)}
    print("plnebulae", len(pn), "missing", [n for n in names if n not in pn])
    json.dump(pn, open(os.path.join(OUT, "meta_plnebulae.json"), "w"), indent=1)
    # Messier table (all)
    ms = {r["name"]: clean(r) for r in votab.query(votab.HEASARC, "SELECT * FROM messier")}
    json.dump(ms, open(os.path.join(OUT, "meta_messier.json"), "w"), indent=1)
    print("messier", len(ms))


if __name__ == "__main__":
    main()
