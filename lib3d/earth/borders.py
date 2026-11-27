"""Country outlines from Natural Earth 1:110m (public domain; world-atlas@2.0.2 countries-110m.json, a TopoJSON).

outline(names) returns the OUTER boundary of a group of countries as polylines of (lat, lon): arcs shared by two
members of the group are dropped, so e.g. the 15 Soviet republics give one USSR border. Arcs that run along the
antimeridian (the data's cut through Chukotka) are dropped too.

Natural Earth draws the de-facto boundaries; when Vietnam is in shot the films add Hoàng Sa / Trường Sa labels
themselves (channel rule), whatever the data shows."""
import json, os
_D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'countries-110m.json'), encoding='utf-8'))
_SC, _TR = _D['transform']['scale'], _D['transform']['translate']
def _decode(arc):
    x = y = 0; out = []
    for dx, dy in arc:
        x += dx; y += dy; out.append((y * _SC[1] + _TR[1], x * _SC[0] + _TR[0]))     # (lat, lon)
    return out
ARCS = [_decode(a) for a in _D['arcs']]
GEOMS = {g['properties']['name']: g for g in _D['objects']['countries']['geometries']}
USSR = ['Russia', 'Ukraine', 'Belarus', 'Kazakhstan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan', 'Azerbaijan',
        'Armenia', 'Georgia', 'Moldova', 'Lithuania', 'Latvia', 'Estonia']
USA = ['United States of America']

def _arc_ids(g):
    rings = g['arcs'] if g['type'] == 'Polygon' else [r for p in g['arcs'] for r in p]
    return [i for ring in rings for i in ring]
def outline(names):
    count = {}
    for n in names:
        for i in _arc_ids(GEOMS[n]):
            k = i if i >= 0 else ~i; count[k] = count.get(k, 0) + 1
    lines = []
    for k, c in count.items():
        if c != 1: continue                                     # shared inside the group
        pts = ARCS[k]
        run = []
        for la, lo in pts:
            if abs(abs(lo) - 180.0) < 1e-6:
                if len(run) > 1: lines.append(run)
                run = []; continue
            run.append((la, lo))
        if len(run) > 1: lines.append(run)
    return lines
def densify(line, step_deg=0.5):
    """insert points so a projected polyline follows the sphere."""
    out = [line[0]]
    for (a0, o0), (a1, o1) in zip(line, line[1:]):
        n = max(1, int(max(abs(a1 - a0), abs(o1 - o0)) / step_deg))
        for i in range(1, n + 1): out.append((a0 + (a1 - a0) * i / n, o0 + (o1 - o0) * i / n))
    return out

if __name__ == '__main__':
    for nm, g in (('USSR', USSR), ('USA', USA)):
        ls = outline(g); print(nm, len(ls), 'lines', sum(len(l) for l in ls), 'pts')
