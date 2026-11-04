#!/usr/bin/env python3
"""Collect top-level YouTube comments the channel has not answered into JSON, in the same shape as fb_unreplied.py.

Usage: python scripts/yt_unreplied.py [out.json]   (default out/yt/unreplied.json)
Auth comes from .yt-token.json (needs youtube.force-ssl). A comment counts as answered only if the channel itself replied.
"""
import json, sys
from pathlib import Path
import requests

sys.path.insert(0, str(Path(__file__).parent))
from yt_upload import access_token, API

ROOT = Path(__file__).resolve().parents[1]
h = {'Authorization': 'Bearer ' + access_token()}


def get(path, **params):
    """All pages of a list call."""
    items, token = [], None
    while True:
        r = requests.get(f'{API}/youtube/v3/{path}', params={**params, **({'pageToken': token} if token else {})}, headers=h, timeout=60)
        r.raise_for_status()
        j = r.json(); items += j.get('items', []); token = j.get('nextPageToken')
        if not token:
            return items


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'out/yt/unreplied.json'
    me = get('channels', part='id', mine='true')[0]['id']
    threads = get('commentThreads', part='snippet,replies', allThreadsRelatedToChannelId=me, maxResults=100, textFormat='plainText')
    video_ids = sorted({t['snippet']['videoId'] for t in threads}); titles = {}
    for i in range(0, len(video_ids), 50):
        for v in get('videos', part='snippet', id=','.join(video_ids[i:i + 50])):
            titles[v['id']] = v['snippet']['title']
    rows = []
    for t in threads:
        s = t['snippet']; c = s['topLevelComment']['snippet']
        if (c.get('authorChannelId') or {}).get('value') == me:
            continue
        replies = (t.get('replies') or {}).get('comments', [])
        if s['totalReplyCount'] > len(replies):  # the thread only embeds the first few
            replies = get('comments', part='snippet', parentId=s['topLevelComment']['id'], maxResults=100, textFormat='plainText')
        if any((r['snippet'].get('authorChannelId') or {}).get('value') == me for r in replies):
            continue
        rows.append({'id': s['topLevelComment']['id'], 'time': c['publishedAt'], 'post': titles.get(s['videoId'], s['videoId']), 'text': c.get('textOriginal') or c.get('textDisplay', ''),
                     'others': [r['snippet'].get('textOriginal') or r['snippet'].get('textDisplay', '') for r in replies][:5]})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(sorted(rows, key=lambda r: r['time']), ensure_ascii=False, indent=1), encoding='utf8')
    print(f'{len(threads)} threads, {len(rows)} unanswered -> {out}')


if __name__ == '__main__':
    main()
