#!/usr/bin/env python3
"""YouTube channel report: totals, per-video watch stats, traffic sources, audience, retention of the long films.

Usage: python scripts/yt_stats.py [start YYYY-MM-DD] [end YYYY-MM-DD]   (default: since 2026-10-20 until today)
Auth comes from .yt-token.json (scripts/yt_auth.py, needs yt-analytics.readonly). Figures lag about 2 days.
"""
import sys
from datetime import date
from pathlib import Path
import requests

sys.path.insert(0, str(Path(__file__).parent))
from yt_upload import access_token, API

A = 'https://youtubeanalytics.googleapis.com/v2/reports'
start = sys.argv[1] if len(sys.argv) > 1 else '2026-10-20'
end = sys.argv[2] if len(sys.argv) > 2 else date.today().isoformat()
h = {'Authorization': 'Bearer ' + access_token()}


def q(metrics, **kw):
    r = requests.get(A, params={'ids': 'channel==MINE', 'startDate': start, 'endDate': end, 'metrics': metrics, **kw}, headers=h, timeout=60)
    if not r.ok:
        return None, r.text[:300]
    j = r.json()
    return [c['name'] for c in j['columnHeaders']], j.get('rows', [])


def show(title, res):
    print('\n##', title)
    if res[0] is None:
        print('LỖI', res[1]); return
    print(' | '.join(res[0]))
    for row in res[1]:
        print(' | '.join(f'{x:.1f}' if isinstance(x, float) else str(x) for x in row))


show('Tổng', q('views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares'))
cols, rows = q('views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,comments,shares', dimensions='video', sort='-views', maxResults=50)
if cols is None:
    print('LỖI', rows); sys.exit(1)
ids = [r[0] for r in rows]; titles = {}
for i in range(0, len(ids), 50):
    for v in requests.get(f'{API}/youtube/v3/videos', params={'part': 'snippet', 'id': ','.join(ids[i:i + 50])}, headers=h, timeout=60).json().get('items', []):
        titles[v['id']] = v['snippet']['title'][:44]
print('\n## Theo video')
print('view | phút | giây TB | %xem | +sub | like | cmt | share | tiêu đề')
for r in rows:
    print(f'{r[1]} | {r[2]} | {r[3]} | {r[4]:.0f}% | {r[5]} | {r[6]} | {r[7]} | {r[8]} | {titles.get(r[0], r[0])}')
show('Nguồn lưu lượng', q('views,estimatedMinutesWatched', dimensions='insightTrafficSourceType', sort='-views'))
show('Loại nội dung', q('views,estimatedMinutesWatched,subscribersGained', dimensions='creatorContentType', sort='-views'))
show('Quốc gia', q('views,estimatedMinutesWatched', dimensions='country', sort='-views', maxResults=8))
show('Tuổi/giới', q('viewerPercentage', dimensions='ageGroup,gender', sort='-viewerPercentage', maxResults=10))
show('Theo ngày', q('views,estimatedMinutesWatched,subscribersGained', dimensions='day', sort='day'))
for vid in ids:
    if titles.get(vid, '').startswith('Mặt Trời toàn tập'):
        show('Giữ chân: ' + titles[vid], q('audienceWatchRatio,relativeRetentionPerformance', dimensions='elapsedVideoTimeRatio', filters=f'video=={vid}'))
        show('Nguồn của phim', q('views,estimatedMinutesWatched,averageViewPercentage', dimensions='insightTrafficSourceType', filters=f'video=={vid}', sort='-views'))
