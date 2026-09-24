"""Build public/data/stars3d.json and exoplanets.json.

Inputs (download first):
  hyg.csv  https://raw.githubusercontent.com/astronexus/HYG-Database/main/hyg/CURRENT/hygdata_v41.csv
  exo.csv  https://exoplanetarchive.ipac.caltech.edu/TAP/sync?format=csv&query=select+hostname,pl_name,ra,dec,sy_dist,
           pl_orbsmax,pl_orbper,pl_rade,pl_bmasse,pl_eqt,disc_year,discoverymethod,st_teff,st_rad,st_spectype,sy_pnum,
           pl_orbeccen,pl_orbincl+from+pscomppars
Usage: python3 scripts/deepsky_data.py hyg.csv exo.csv
"""
import csv, json, math, sys

PC_LY = 3.26156
hyg, exo = sys.argv[1], sys.argv[2]

# Stars: everything to naked-eye+binocular magnitude 7.5, plus every star within 25 pc.
flat, names = [], []
for r in csv.DictReader(open(hyg)):
    d, m = float(r['dist']), float(r['mag'])
    if d <= 0 or d >= 100000 or not (m <= 7.5 or d <= 25): continue
    ci = float(r['ci']) if r['ci'] else 0.65
    i = len(flat) // 8
    # x, y, z: light years, J2000 equatorial; absolute magnitude; B−V colour index; vx, vy, vz: km/s relative to the Sun
    v = [round(float(r[k] or 0) * 977792.2, 1) for k in ('vx', 'vy', 'vz')]  # HYG velocities are parsecs per year
    flat += [round(float(r['x']) * PC_LY, 3), round(float(r['y']) * PC_LY, 3), round(float(r['z']) * PC_LY, 3), round(float(r['absmag']), 2), round(ci, 2), *v]
    if r['proper']: names.append([i, r['proper']])
json.dump({'s': flat, 'n': names}, open('public/data/stars3d.json', 'w'), separators=(',', ':'))
print('stars', len(flat) // 8, 'named', len(names))

f = lambda v, k=3: round(float(v), k) if v not in ('', None) else None
systems = {}
for r in csv.DictReader(open(exo)):
    if not r['sy_dist']: continue
    s = systems.setdefault(r['hostname'], [r['hostname'], f(r['ra'], 4), f(r['dec'], 4), f(float(r['sy_dist']) * PC_LY, 2), f(r['st_teff'], 0), f(r['st_rad']), r['st_spectype'], []])
    # planet: name, a (AU), period (d), radius (R⊕), mass (M⊕), T_eq (K), year, method, eccentricity, inclination
    s[7].append([r['pl_name'], f(r['pl_orbsmax'], 5), f(r['pl_orbper'], 4), f(r['pl_rade'], 2), f(r['pl_bmasse'], 2), f(r['pl_eqt'], 0), int(r['disc_year']), r['discoverymethod'], f(r['pl_orbeccen']), f(r['pl_orbincl'], 1)])
# Host star space velocity: match each host to the nearest HYG star within 0.2° and 15% in distance.
grid = {}
for r in csv.DictReader(open(hyg)):
    d = float(r['dist'])
    if d <= 0 or d >= 100000 or not (r['vx'] or r['vy'] or r['vz']): continue
    ra, dec = float(r['ra']) * 15, float(r['dec'])
    grid.setdefault((int(ra), int(dec + 90)), []).append((ra, dec, d * PC_LY, [round(float(r[k] or 0) * 977792.2, 1) for k in ('vx', 'vy', 'vz')]))
for s in systems.values():
    best, bd = None, 0.2
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for ra, dec, ly, v in grid.get(((int(s[1]) + i) % 360, int(s[2] + 90) + j), []):
                sep = ((((ra - s[1] + 180) % 360) - 180) * math.cos(math.radians(dec))) ** 2 + (dec - s[2]) ** 2
                if sep ** 0.5 < bd and abs(ly - s[3]) < 0.15 * s[3]: best, bd = v, sep ** 0.5
    s.append(best)  # [vx, vy, vz] km/s (J2000 equatorial) or None
out = sorted(systems.values(), key=lambda s: s[3])
json.dump(out, open('public/data/exoplanets.json', 'w'), separators=(',', ':'))
print('systems', len(out), 'planets', sum(len(s[7]) for s in out))
