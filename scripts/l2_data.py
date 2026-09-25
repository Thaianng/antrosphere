"""Build public/data/l2.json: where the telescopes around the Sun–Earth L2 point are, from JPL Horizons.

Daily geocentric positions, ecliptic J2000, km (their halo orbits take ~6 months, so a day between rows is plenty).
Download first, one file per craft (Horizons ids: JWST -170, Gaia -139479, Euclid -680):
  https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='-170'&EPHEM_TYPE=VECTORS&CENTER='500@399'
    &START_TIME='2022-01-01'&STOP_TIME='2031-01-01'&STEP_SIZE='1d'&VEC_TABLE=1&REF_PLANE=ECLIPTIC&OUT_UNITS=KM-S&CSV_FORMAT=YES
Usage: python3 scripts/l2_data.py jwst=h-170.txt gaia=h-139479.txt:2460762.5 euclid=h-680.txt   (:JD = last day to keep)
"""
import json, sys

out = {}
for arg in sys.argv[1:]:
    name, spec = arg.split('=')
    path, _, stop = spec.partition(':')
    rows, jd0 = [], None
    body = open(path).read().split('$$SOE')[1].split('$$EOE')[0]
    for line in body.strip().splitlines():
        f = line.split(',')
        jd = float(f[0])
        if stop and jd > float(stop): break
        if jd0 is None: jd0 = jd
        rows.append([round(float(f[k])) for k in (2, 3, 4)])
    # t0: Unix ms of the first row (TDB, ~69 s off UTC: nothing at this scale)
    out[name] = {'t0': round((jd0 - 2440587.5) * 864e5), 'step': 864e5, 'rows': rows}
    print(name, len(rows))
json.dump(out, open('public/data/l2.json', 'w'), separators=(',', ':'))
