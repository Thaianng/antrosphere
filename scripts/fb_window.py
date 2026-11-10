#!/usr/bin/env python3
"""Track Facebook video/reel views inside a rolling challenge window (e.g. 1M views in 30 days).

Usage: python scripts/fb_window.py [--baseline]
  Snapshots lifetime views of every page video into out/analytics/fb-window/<timestamp>.json.
  --baseline marks this snapshot as the window start. Otherwise prints views of videos published since START,
  views per day and the 30-day projection. Photo/text posts are not counted (no read_insights).
"""
import json, re, sys, time
from datetime import datetime
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'out/analytics/fb-window'
GOAL, DAYS = 1_000_000, 30
# Window start (local time). Videos created after it count all their views; older ones count views gained since the baseline snapshot.
START = datetime(2026, 11, 10, 11, 0).timestamp()


def env(name):
    m = re.search(r'^\s*' + name + r'\s*=\s*["\']?(.*?)["\']?\s*$', (ROOT / '.env').read_text(encoding='utf8'), re.M)
    return m[1]


def ts(s):
    return datetime.strptime(s, '%Y-%m-%dT%H:%M:%S%z').timestamp()


def snapshot():
    token, page = env('FB_PAGE_TOKEN'), env('PAGE_ID')
    url = f'https://graph.facebook.com/v21.0/{page}/videos'
    params = {'fields': 'id,views,description,title,created_time,updated_time,post_id', 'limit': 100, 'access_token': token}
    views = {}
    while url:
        r = requests.get(url, params=params, timeout=60).json()
        if 'error' in r:
            sys.exit(r['error']['message'])
        for v in r.get('data', []):
            # created_time is the upload time; a scheduled Reel goes live later, so use its post's created_time.
            created = ts(v['created_time'])
            if v.get('post_id') and ts(v['updated_time']) >= START:
                p = requests.get(f"https://graph.facebook.com/v21.0/{page}_{v['post_id']}",
                                 params={'fields': 'created_time', 'access_token': token}, timeout=60).json()
                created = ts(p['created_time']) if 'created_time' in p else created
            views[v['id']] = {'views': v.get('views') or 0, 'name': (v.get('description') or v.get('title') or '')[:60], 'created': created}
        url, params = r.get('paging', {}).get('next'), None
    return views


def main():
    DIR.mkdir(parents=True, exist_ok=True)
    now = time.time()
    snap = {'t': now, 'views': snapshot()}
    (DIR / f"{datetime.fromtimestamp(now):%Y%m%d-%H%M}.json").write_text(json.dumps(snap, ensure_ascii=False), encoding='utf8')
    if '--baseline' in sys.argv:
        (DIR / 'baseline.json').write_text(json.dumps(snap, ensure_ascii=False), encoding='utf8')
        print(f"baseline set: {sum(v['views'] for v in snap['views'].values()):,} lifetime views on {len(snap['views'])} videos")
        return
    base = json.loads((DIR / 'baseline.json').read_text(encoding='utf8'))
    # The challenge only counts content published inside the window (checked against the Professional Dashboard 10/11).
    gain = {k: v['views'] for k, v in snap['views'].items() if v['created'] >= START}
    total, days = sum(gain.values()), (now - START) / 86400
    rate = total / days if days > 0 else 0
    need = (GOAL - total) / max(DAYS - days, 1e-9)
    print(f"{days:.1f}/{DAYS} days: {total:,} views on videos published in the window ({rate:,.0f}/day; photo posts not included) · projection {rate * DAYS:,.0f} · need {need:,.0f}/day for {GOAL:,}")
    for k in sorted(gain, key=gain.get, reverse=True)[:10]:
        print(f"  {gain[k]:>8,}  {snap['views'][k]['name']}")


if __name__ == '__main__':
    main()
