#!/usr/bin/env python3
"""Post a Page comment on a published FB video/Reel post, and try to pin it.

Usage: python scripts/fb_comment.py <video_id> <text.txt> [--pin]
Exits 2 (without commenting) if the video's post is not live yet, so a scheduler can retry.
"""
import argparse, json, sys
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
G = 'https://graph.facebook.com/v21.0'


def env():
    e = {}
    for line in (ROOT / '.env').read_text(encoding='utf-8').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1)
            e[k.strip()] = v.strip().strip('"\'')
    return e


def main():
    a = argparse.ArgumentParser()
    a.add_argument('video'); a.add_argument('text'); a.add_argument('--pin', action='store_true')
    o = a.parse_args()
    e = env(); tok, page = e['FB_PAGE_TOKEN'], e['PAGE_ID']
    v = requests.get(f'{G}/{o.video}', params={'fields': 'post_id,published', 'access_token': tok}, timeout=60).json()
    pid = v.get('post_id')
    if not pid:
        print(json.dumps({'error': 'no post_id', 'resp': {k: v[k] for k in v if k != 'access_token'}})); sys.exit(2)
    post = f'{page}_{pid}'
    p = requests.get(f'{G}/{post}', params={'fields': 'is_published', 'access_token': tok}, timeout=60).json()
    if not p.get('is_published'):
        print(json.dumps({'status': 'not live yet', 'post': post})); sys.exit(2)
    msg = Path(o.text).read_text(encoding='utf-8').strip()
    c = requests.post(f'{G}/{post}/comments', data={'message': msg, 'access_token': tok}, timeout=60).json()
    out = {'post': post, 'comment': c}
    if o.pin and 'id' in c:
        r = requests.post(f'{G}/{c["id"]}', data={'is_pinned': 'true', 'access_token': tok}, timeout=60)
        out['pin'] = r.json()
    print(json.dumps(out, ensure_ascii=False))


if __name__ == '__main__':
    main()
