#!/usr/bin/env python3
"""Track Facebook video/reel views inside a rolling challenge window (e.g. 1M views in 30 days).

Usage: python scripts/fb_window.py [--baseline]
  Snapshots lifetime views of every page video into out/analytics/fb-window/<timestamp>.json.
  --baseline marks this snapshot as the window start. Otherwise prints views gained since the baseline,
  views per day and the 30-day projection. Photo/text posts are not counted (no read_insights).
"""
import json, re, sys, time
from datetime import datetime
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / 'out/analytics/fb-window'
GOAL, DAYS = 1_000_000, 30


def env(name):
    m = re.search(r'^\s*' + name + r'\s*=\s*["\']?(.*?)["\']?\s*$', (ROOT / '.env').read_text(encoding='utf8'), re.M)
    return m[1]


def snapshot():
    token, page = env('FB_PAGE_TOKEN'), env('PAGE_ID')
    url = f'https://graph.facebook.com/v21.0/{page}/videos'
    params = {'fields': 'id,views,description,title', 'limit': 100, 'access_token': token}
    views = {}
    while url:
        r = requests.get(url, params=params, timeout=60).json()
        if 'error' in r:
            sys.exit(r['error']['message'])
        for v in r.get('data', []):
            views[v['id']] = {'views': v.get('views') or 0, 'name': (v.get('description') or v.get('title') or '')[:60]}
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
    gain = {k: v['views'] - base['views'].get(k, {'views': 0})['views'] for k, v in snap['views'].items()}
    total, days = sum(gain.values()), (now - base['t']) / 86400
    rate = total / days if days > 0 else 0
    need = (GOAL - total) / max(DAYS - days, 1e-9)
    print(f"{days:.1f}/{DAYS} days: {total:,} views gained ({rate:,.0f}/day) · projection {rate * DAYS:,.0f} · need {need:,.0f}/day for {GOAL:,}")
    for k in sorted(gain, key=gain.get, reverse=True)[:8]:
        print(f"  {gain[k]:>8,}  {snap['views'][k]['name']}")


if __name__ == '__main__':
    main()
