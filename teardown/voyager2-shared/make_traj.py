"""Voyager 2 heliocentric track (ecliptic J2000, AU) from data/probes/voyager2.json (JPL Horizons, 10-day steps),
cut to 1977-08-21..2037-01-01, written as traj.json for the teardown page. Run from the repo root."""
import json, datetime as D
AU = 149597870.7
seg = [s for s in json.load(open('data/probes/voyager2.json')) if s['c'] == 'sun'][0]
end = D.datetime(2037, 1, 1, tzinfo=D.timezone.utc).timestamp() * 1000
rows = []
for i, r in enumerate(seg['rows']):
    if seg['t0'] + i * seg['step'] > end:
        break
    rows += [round(r[0] / AU, 3), round(r[1] / AU, 3), round(r[2] / AU, 3)]
json.dump({'t0': seg['t0'], 'step': seg['step'], 'xyz': rows}, open('teardown/voyager2-shared/traj.json', 'w'), separators=(',', ':'))
print(len(rows) // 3, 'points')
