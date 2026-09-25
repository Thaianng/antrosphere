"""Build public/data/probes.json: where the deep-space probes are, from JPL Horizons.

Per probe, a list of segments [{c, t0, step, rows}], rows = [x, y, z, vx, vy, vz] (km, km/s, ecliptic J2000), for
cubic Hermite between rows. Around each planet flyby a planet-centred segment (the app's planets come from
approximate elements, so a heliocentric path would miss them by up to millions of km); then the whole flight
around the Sun every 10 days. The first segment covering a time wins.
Usage: python3 scripts/probes_data.py   (downloads from ssd.jpl.nasa.gov)
"""
import hashlib, json, os, tempfile, time, urllib.parse, urllib.request
from datetime import datetime, timedelta

CENTER = {'sun': '500@10', 'jupiter': '500@599', 'saturn': '500@699', 'uranus': '500@799', 'neptune': '500@899', 'pluto': '500@999'}
# id: Horizons id, first and last day, flybys (planet, closest approach UTC, ± days, step minutes)
PROBES = {
    'voyager1': (-31, '1977-09-06', '2099-12-31', [('jupiter', '1979-03-05 12:05', 10, 60), ('saturn', '1980-11-12 23:46', 10, 30)]),
    'voyager2': (-32, '1977-08-21', '2099-12-31', [('jupiter', '1979-07-09 22:29', 10, 60), ('saturn', '1981-08-26 03:24', 10, 30),
                                                   ('uranus', '1986-01-24 17:59', 8, 20), ('neptune', '1989-08-25 03:56', 6, 10)]),
    'pioneer10': (-23, '1972-03-04', '2049-12-31', [('jupiter', '1973-12-04 02:25', 10, 30)]),
    'pioneer11': (-24, '1973-04-07', '2049-12-31', [('jupiter', '1974-12-03 05:22', 8, 10), ('saturn', '1979-09-01 16:31', 8, 20)]),
    'newhorizons': (-98, '2006-01-20', '2049-12-31', [('jupiter', '2007-02-28 05:43', 10, 120), ('pluto', '2015-07-14 11:49', 6, 10)]),
}


def horizons(cmd, center, start, stop, step):
    q = {'format': 'text', 'COMMAND': f"'{cmd}'", 'EPHEM_TYPE': 'VECTORS', 'CENTER': f"'{center}'", 'START_TIME': f"'{start}'",
         'STOP_TIME': f"'{stop}'", 'STEP_SIZE': f"'{step}'", 'VEC_TABLE': '2', 'REF_PLANE': 'ECLIPTIC', 'OUT_UNITS': 'KM-S', 'CSV_FORMAT': 'YES'}
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    cache = os.path.join(os.environ.get('HORIZONS_CACHE', tempfile.gettempdir()), 'horizons-' + hashlib.md5(url.encode()).hexdigest() + '.txt')
    for tries in range(5):  # Horizons is slow and sometimes drops long answers: cache each one, retry
        if os.path.exists(cache): break
        try: text = urllib.request.urlopen(url, timeout=600).read().decode()
        except OSError as e: print('retry', e, flush=True); time.sleep(10); continue
        open(cache, 'w').write(text)
    text = open(cache).read()
    rows, jd0 = [], None
    for line in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        f = line.split(',')
        if jd0 is None: jd0 = float(f[0])
        rows.append([round(float(v)) for v in f[2:5]] + [round(float(v), 3) for v in f[5:8]])
    return round((jd0 - 2440587.5) * 864e5), rows  # t0: Unix ms (TDB, ~1 min off UTC: nothing at these scales)


def shift(utc, days):
    return (datetime.strptime(utc, '%Y-%m-%d %H:%M') + timedelta(days=days)).strftime('%Y-%m-%d %H:%M')


out = {}
for name, (cmd, first, last, flybys) in PROBES.items():
    segs = []
    for planet, at, days, mins in flybys:
        t0, rows = horizons(cmd, CENTER[planet], shift(at, -days), shift(at, days), f'{mins}m')
        segs.append({'c': planet, 't0': t0, 'step': mins * 60000, 'rows': rows})
    t0, rows = horizons(cmd, CENTER['sun'], first, last, '10d')
    segs.append({'c': 'sun', 't0': t0, 'step': 864000000, 'rows': rows})
    out[name] = segs
    print(name, [(s['c'], len(s['rows'])) for s in segs], flush=True)
json.dump(out, open('public/data/probes.json', 'w'), separators=(',', ':'))
