"""Look up IAU/USGS Gazetteer feature centres from the USGS nomenclature KMZ (asc-planetarynames-data S3).
KML <Point> coordinates are east longitude (-180..180), planetocentric latitude.
usage: python nomen.py BODY regex [regex...]   -> name, lon_e, lat, diameter_km"""
import sys, zipfile, re
D = "c:/space_web/unreal/source/maps_dl/_nomen/"
def load(body):
    z = zipfile.ZipFile(D + body.upper() + ".kmz")
    kml = z.read([n for n in z.namelist() if n.endswith(".kml")][0]).decode("utf-8", "replace")
    out = []
    for pm in re.findall(r"<Placemark.*?</Placemark>", kml, re.S):
        name = re.search(r"<name>(.*?)</name>", pm).group(1)
        lon, lat = map(float, re.search(r"<coordinates>([^<]*)</coordinates>", pm).group(1).split(",")[:2])
        dm = re.search(r'name="diameter">([^<]*)<', pm)
        out.append((name, lon, lat, float(dm.group(1)) if dm else 0.0))
    return out
def find(body, pat):
    return [f for f in load(body) if re.search(pat, f[0], re.I)]
if __name__ == "__main__":
    for p in sys.argv[2:]:
        for f in find(sys.argv[1], p):
            print(f"{f[0]:30s} lon_e {f[1]:8.2f} lat {f[2]:7.2f} D {f[3]:7.1f}")
