"""Build public/data/probes/<id>.json: where the deep-space probes are, from JPL Horizons.

Per probe, a list of segments [{c, t0, step, rows}], rows = [x, y, z, vx, vy, vz] (km, km/s, ecliptic J2000); between
rows the app runs two-body orbits (src/flyby.ts tableAt), so periapsis passes stay sharp at coarse steps. The app's
planets come from approximate elements, so a heliocentric path would miss them by up to millions of km: near a planet
the position comes from a planet-centred segment instead.
  - flybys: a window around each close pass
  - orbits: a planet-centred table while the craft circles it
  - last, the whole flight around the Sun
The app takes the first planet-centred segment covering a time, and the first Sun-centred one for the path itself.
Usage: python3 scripts/probes_data.py [id ...]   (downloads from ssd.jpl.nasa.gov; set HORIZONS_CACHE to keep answers)
"""
import hashlib, json, os, sys, tempfile, time, urllib.parse, urllib.request
from datetime import datetime, timedelta

CENTER = {'sun': '500@10', 'mercury': '500@199', 'venus': '500@299', 'earth': '500@399', 'mars': '500@499', '67p': '500@1000012', 'jupiter': '500@599', 'saturn': '500@699', 'uranus': '500@799',
          'neptune': '500@899', 'pluto': '500@999'}
# id: Horizons id, first, last (UTC), coarse step around the Sun,
#     flybys [(centre, closest approach, ± days, step minutes)], orbits [(centre, start, stop, step)]
PROBES = {
    'voyager1': (-31, '1977-09-06', '2099-12-31', '10d', [('jupiter', '1979-03-05 12:05', 10, 60), ('saturn', '1980-11-12 23:46', 10, 30)], []),
    'voyager2': (-32, '1977-08-21', '2099-12-31', '10d', [('jupiter', '1979-07-09 22:29', 10, 60), ('saturn', '1981-08-26 03:24', 10, 30),
                                                          ('uranus', '1986-01-24 17:59', 8, 20), ('neptune', '1989-08-25 03:56', 6, 10)], []),
    'pioneer10': (-23, '1972-03-04', '2049-12-31', '10d', [('jupiter', '1973-12-04 02:25', 10, 30)], []),
    'pioneer11': (-24, '1973-04-07', '2049-12-31', '10d', [('jupiter', '1974-12-03 05:22', 8, 10), ('saturn', '1979-09-01 16:31', 8, 20)], []),
    'newhorizons': (-98, '2006-01-20', '2049-12-31', '10d', [('jupiter', '2007-02-28 05:43', 10, 120), ('pluto', '2015-07-14 11:49', 6, 10)], []),
    'parker': (-96, '2018-08-13', '2029-12-31', '1d', [('venus', '2018-10-03 08:44', 2, 10), ('venus', '2019-12-26 18:14', 2, 10), ('venus', '2020-07-11 03:22', 2, 10),
                                                       ('venus', '2021-02-20 20:05', 2, 10), ('venus', '2021-10-16 09:37', 2, 10), ('venus', '2023-08-21 12:07', 2, 10),
                                                       ('venus', '2024-11-06 06:30', 2, 10)], []),
    'juno': (-61, '2011-08-06', '2028-09-30', '10d', [('earth', '2013-10-09 19:21', 1, 5)],
             [('jupiter', '2016-06-25', '2028-09-30', '1d')]),
    'cassini': (-82, '1997-10-16', '2017-09-15 10:30', '10d', [('venus', '1998-04-26 13:44', 2, 10), ('venus', '1999-06-24 20:30', 2, 10), ('earth', '1999-08-18 03:28', 1, 5)],
                [('saturn', '2004-06-20', '2017-09-15 10:30', '1d')]),
    'galileo': (-77, '1989-10-19 02:00', '2003-09-21 18:00', '10d', [('venus', '1990-02-10 05:58', 2, 10), ('earth', '1990-12-08 20:34', 1, 5), ('earth', '1992-12-08 15:09', 1, 5)],
                [('jupiter', '1995-11-25', '2003-09-21 18:00', '1d')]),
    # Later missions: flyby windows ±6 days at 1 h (two-body motion between rows keeps the pass itself sharp)
    'rosetta': (-226, '2004-03-03', '2016-09-30 10:30', '5d', [('earth', '2005-03-04 22:09', 6, 60), ('mars', '2007-02-25 01:58', 6, 60), ('earth', '2007-11-13 20:57', 6, 60), ('earth', '2009-11-13 07:45', 6, 60)],
                [('67p', '2014-08-01', '2016-09-30 10:30', '6h')]),
    'bepicolombo': (-121, '2018-10-21', '2027-04-10', '5d', [('earth', '2020-04-10 04:25', 6, 60), ('venus', '2020-10-15 03:58', 6, 60), ('venus', '2021-08-10 13:51', 6, 60), ('mercury', '2021-10-01 23:34', 6, 60), ('mercury', '2022-06-23 09:44', 6, 60), ('mercury', '2023-06-19 19:34', 6, 60), ('mercury', '2024-09-05 21:48', 6, 60), ('mercury', '2024-12-01 14:23', 6, 60), ('mercury', '2025-01-08 05:59', 6, 60)],
                    [('mercury', '2026-10-15', '2027-04-10', '2h')]),
    'juice': (-28, '2023-04-15', '2031-07-20', '5d', [('earth', '2024-08-20 21:56', 6, 60), ('venus', '2025-08-31 05:28', 6, 60), ('earth', '2026-09-29 12:00', 6, 60), ('earth', '2029-01-18 12:00', 6, 60)], []),
    'europaclipper': (-159, '2024-10-15', '2034-09-02', '5d', [('mars', '2025-03-01 17:57', 6, 60), ('earth', '2026-12-03 12:00', 6, 60)],
                      [('jupiter', '2030-03-20', '2034-09-02', '1d')]),
    'lucy': (-49, '2021-10-17', '2033-04-01', '5d', [('earth', '2022-10-16 11:04', 6, 60), ('earth', '2024-12-12 12:15', 6, 60)], []),
    'psyche': (-255, '2023-10-14', '2029-02-10', '5d', [('mars', '2026-05-15 12:00', 6, 60)], []),
}


def parse(t): return datetime.strptime(t, '%Y-%m-%d %H:%M' if ' ' in t else '%Y-%m-%d')


def horizons(cmd, center, start, stop, step):
    """Long tables in chunks of 400 rows: Horizons stalls on big answers."""
    a, b, dt = parse(start), parse(stop), timedelta(milliseconds=ms_of(step))
    if os.path.exists(cache_path(cmd, center, start, stop, step)): return horizons1(cmd, center, start, stop, step)  # fetched whole before
    t0, rows = None, []
    while True:
        c = min(a + dt * 400, b)
        ct0, crows = horizons1(cmd, center, a.strftime('%Y-%m-%d %H:%M'), c.strftime('%Y-%m-%d %H:%M'), step)
        if t0 is None: t0 = ct0
        rows += crows[1:] if rows else crows
        if c >= b: return t0, rows
        a = c


def query(cmd, center, start, stop, step):
    q = {'format': 'text', 'COMMAND': f"'{cmd}'", 'EPHEM_TYPE': 'VECTORS', 'CENTER': f"'{center}'", 'START_TIME': f"'{start}'",
         'STOP_TIME': f"'{stop}'", 'STEP_SIZE': f"'{step}'", 'VEC_TABLE': '2', 'REF_PLANE': 'ECLIPTIC', 'OUT_UNITS': 'KM-S', 'CSV_FORMAT': 'YES'}
    url = 'https://ssd.jpl.nasa.gov/api/horizons.api?' + urllib.parse.urlencode(q)
    return url, os.path.join(os.environ.get('HORIZONS_CACHE', tempfile.gettempdir()), 'horizons-' + hashlib.md5(url.encode()).hexdigest() + '.txt')


def cache_path(*a): return query(*a)[1]


def horizons1(cmd, center, start, stop, step):
    url, cache = query(cmd, center, start, stop, step)
    for tries in range(10):  # Horizons is slow and sometimes drops long answers: cache each one, retry
        if os.path.exists(cache): break
        try: text = urllib.request.urlopen(url, timeout=300).read().decode()
        except Exception as e: print('retry', e, flush=True); time.sleep(30); continue
        if '$$SOE' not in text: sys.exit(text[-600:])  # Horizons explains what's wrong at the end
        open(cache, 'w').write(text)
    text = open(cache).read()
    rows, jd0 = [], None
    for line in text.split('$$SOE')[1].split('$$EOE')[0].strip().splitlines():
        f = line.split(',')
        if jd0 is None: jd0 = float(f[0])
        rows.append([round(float(v)) for v in f[2:5]] + [round(float(v), 3) for v in f[5:8]])
    return round((jd0 - 2440587.5) * 864e5), rows  # t0: Unix ms (TDB, ~1 min off UTC: nothing at these scales)


def shift(t, days):
    return (datetime.strptime(t, '%Y-%m-%d %H:%M') + timedelta(days=days)).strftime('%Y-%m-%d %H:%M')
def ms_of(step): return int(step[:-1]) * {'m': 6e4, 'h': 36e5, 'd': 864e5}[step[-1]]


def capped(cmd, c, start, stop, step):
    """A table ending exactly at stop (the flight's end), even off the step: one more row there, its time in 'last'."""
    t0, rows = horizons(cmd, CENTER[c], start, stop, step)
    seg = {'c': c, 't0': t0, 'step': ms_of(step), 'rows': rows}
    end = round((parse(stop) - datetime(1970, 1, 1)).total_seconds() * 1000)
    if end - (t0 + (len(rows) - 1) * seg['step']) > 60000:
        te, tail = horizons1(cmd, CENTER[c], stop, (parse(stop) + timedelta(minutes=1)).strftime('%Y-%m-%d %H:%M'), '1m')
        seg['rows'].append(tail[0])
        seg['last'] = te
    return seg


def build(cmd, first, last, coarse, flybys, orbits):
    segs = []
    for c, at, days, mins in flybys:
        t0, rows = horizons(cmd, CENTER[c], shift(at, -days), shift(at, days), f'{mins}m')
        segs.append({'c': c, 't0': t0, 'step': mins * 60000, 'rows': rows})
    for c, start, stop, step in orbits:
        segs.append(capped(cmd, c, start, stop, step))
    segs.append(capped(cmd, 'sun', first, last, coarse))
    return segs


os.makedirs('public/data/probes', exist_ok=True)
for name in sys.argv[1:] or PROBES:
    segs = build(*PROBES[name])
    json.dump(segs, open(f'public/data/probes/{name}.json', 'w'), separators=(',', ':'))
    print(name, len(segs), 'segments', sum(len(s['rows']) for s in segs), 'rows', flush=True)
