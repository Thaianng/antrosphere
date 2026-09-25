"""Build public/data/galaxies.json from the 2MASS Redshift Survey (Huchra et al. 2012, ~44,600 galaxies to K = 11.75).

Input (download first):
  2mrs.tsv  https://vizier.cds.unistra.fr/viz-bin/asu-tsv?-source=J/ApJS/199/26/table3&-out.max=unlimited&-out=RAJ2000,DEJ2000,Kcmag,cz,type
Usage: python3 scripts/galaxies_data.py 2mrs.tsv
"""
import json, math, sys

H0 = 70  # km/s/Mpc: distance = cz / H0, fine beyond ~20 Mpc where galaxies' own motions are small next to the expansion
flat = []
for line in open(sys.argv[1]):
    f = line.rstrip('\n').split('\t')
    if line.startswith('#') or len(f) < 5: continue
    try: ra, dec, k, cz = float(f[0]), float(f[1]), float(f[2]), float(f[3])
    except ValueError: continue
    if cz < 400: continue  # the Local Group and nearest neighbours: velocities say nothing about distance (and the big ones are drawn already)
    mpc = cz / H0
    try: t = int(f[4][:2])  # de Vaucouleurs T-type: < 0 ellipticals and lenticulars, > 0 spirals, 10 irregulars
    except ValueError: t = 3
    bv = 0.95 if t < 0 else 0.7 if t < 5 else 0.5  # rough colour by type
    a, d, mly = math.radians(ra), math.radians(dec), mpc * 3.26156
    # x, y, z: million light years, J2000 equatorial; absolute K magnitude; B−V
    flat += [round(mly * math.cos(d) * math.cos(a), 2), round(mly * math.cos(d) * math.sin(a), 2), round(mly * math.sin(d), 2), round(k - 5 * math.log10(mpc * 1e6) + 5, 1), bv]
json.dump(flat, open('public/data/galaxies.json', 'w'), separators=(',', ':'))
print('galaxies', len(flat) // 5)
