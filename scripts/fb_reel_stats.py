#!/usr/bin/env python3
"""Per-video Facebook stats for the Reel experiments (content-plan/THU-NGHIEM-REELS.md).

Usage: python scripts/fb_reel_stats.py [--since YYYY-MM-DD] [--json out.json]
For every page video published since the date: plays, age, average watch time, share of viewers still watching
at 3 s and at the halfway point (from post_video_retention_graph, 40 buckets over the video length),
replay rate, and shares / comments / reactions per 1,000 plays. Needs read_insights on FB_PAGE_TOKEN.
"""
import argparse, json, re, sys, time
from datetime import datetime
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
G = 'https://graph.facebook.com/v26.0/'


def env(name):
    return re.search(r'^\s*' + name + r'\s*=\s*["\']?(.*?)["\']?\s*$', (ROOT / '.env').read_text(encoding='utf8'), re.M)[1]


def get(path, token, **q):
    q['access_token'] = token
    r = requests.get(G + path, params=q, timeout=60).json()
    if 'error' in r:
        raise RuntimeError(r['error'].get('message'))
    return r


def at(graph, frac):
    """Retention at a fraction of the video length, linear between the 40 buckets."""
    pts = sorted((int(k), v) for k, v in graph.items())
    x = frac * (len(pts) - 1)
    i = min(int(x), len(pts) - 2)
    return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (x - i)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--since', default='2026-11-09')
    ap.add_argument('--json')
    a = ap.parse_args()
    token, page = env('FB_PAGE_TOKEN'), env('PAGE_ID')
    since = datetime.strptime(a.since, '%Y-%m-%d').timestamp()
    rows, url, params = [], G + f'{page}/videos', {'fields': 'id,description,title,length,created_time,post_id,published', 'limit': 100, 'access_token': token}
    while url:
        r = requests.get(url, params=params, timeout=60).json()
        if 'error' in r:
            sys.exit(r['error']['message'])
        for v in r.get('data', []):
            if not v.get('published', True):
                continue
            created = datetime.strptime(v['created_time'], '%Y-%m-%dT%H:%M:%S%z').timestamp()
            if v.get('post_id'):
                try:
                    created = datetime.strptime(get(f"{page}_{v['post_id']}", token, fields='created_time')['created_time'], '%Y-%m-%dT%H:%M:%S%z').timestamp()
                except RuntimeError:
                    pass
            if created < since:
                continue
            try:
                m = {x['name']: x['values'][0]['value'] for x in get(f"{v['id']}/video_insights", token)['data']}
            except RuntimeError as e:
                print('skip', v['id'], e, file=sys.stderr)
                continue
            plays = m.get('fb_reels_total_plays') or m.get('blue_reels_play_count') or m.get('total_video_views') or 0
            L = float(v.get('length') or 0)
            ret = m.get('post_video_retention_graph') or {}
            soc = m.get('post_video_social_actions') or {}
            reac = sum((m.get('post_video_likes_by_reaction_type') or {}).values())
            k = 1000 / plays if plays else 0
            rows.append(dict(id=v['id'], name=(v.get('description') or v.get('title') or '').split('\n')[0][:48],
                             published=datetime.fromtimestamp(created).strftime('%d/%m %H:%M'), age_h=round((time.time() - created) / 3600),
                             length_s=round(L), plays=plays, avg_s=round((m.get('post_video_avg_time_watched') or 0) / 1000, 1),
                             hold3=round(at(ret, min(3 / L, 1)), 3) if ret and L else None, hold50=round(at(ret, 0.5), 3) if ret else None,
                             replay=round((m.get('fb_reels_replay_count') or 0) * k / 1000, 3),
                             share_k=round(soc.get('SHARE', 0) * k, 1), comment_k=round(soc.get('COMMENT', 0) * k, 1), react_k=round(reac * k, 1)))
        url, params = r.get('paging', {}).get('next'), None
    rows.sort(key=lambda x: datetime.strptime(x['published'], '%d/%m %H:%M'))
    cols = ['published', 'age_h', 'length_s', 'plays', 'avg_s', 'hold3', 'hold50', 'replay', 'share_k', 'comment_k', 'react_k', 'name']
    print('\t'.join(cols))
    for x in rows:
        print('\t'.join(str(x[c]) for c in cols))
    if a.json:
        Path(a.json).write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf8')


if __name__ == '__main__':
    main()
