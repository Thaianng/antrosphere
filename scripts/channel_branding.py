#!/usr/bin/env python3
"""Apply the channel identity from brand/ (scripts/brand_assets.py) to YouTube and the Facebook Page.

Usage: python scripts/channel_branding.py [yt-watermark] [yt-banner] [fb-picture] [fb-cover]   (no arguments: all four)
Saves what was there before into out/brand/before.json first. YouTube's profile picture has no API; upload avatar.png by hand.
fb-picture always makes a public "updated their profile picture" post (published=false and suppress_stories did not stop it, and it cannot be unpublished by API).
Each step reports on its own, so one refused permission does not stop the others. Tokens are never printed.
"""
import json, sys
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'brand'
API = 'https://www.googleapis.com'
GRAPH = 'https://graph.facebook.com/v26.0'
sys.path.insert(0, str(ROOT / 'scripts'))
from yt_upload import access_token  # noqa: E402

env = dict(l.split('=', 1) for l in (ROOT / '.env').read_text(encoding='utf8').splitlines() if '=' in l)
FB = {'Authorization': f"OAuth {env.get('FB_PAGE_TOKEN', '').strip()}"}
PAGE = env.get('PAGE_ID', '').strip()


def check(r, step):
    if r.status_code >= 300:
        raise RuntimeError(f'{step}: HTTP {r.status_code} {r.text[:400]}')
    return r.json() if r.text else {}


def channel(h):
    items = check(requests.get(f'{API}/youtube/v3/channels', params={'part': 'brandingSettings', 'mine': 'true'}, headers=h, timeout=60), 'read channel')['items']
    return items[0]


def backup(h):
    path = ROOT / 'out/brand/before.json'
    if path.exists():
        return
    fb = check(requests.get(f'{GRAPH}/{PAGE}', params={'fields': 'picture.type(large),cover'}, headers=FB, timeout=60), 'read page')
    path.write_text(json.dumps({'youtube': channel(h), 'facebook': fb}, ensure_ascii=False, indent=1), encoding='utf8')


def yt_watermark(h):
    ch = channel(h)['id']
    meta = {'position': {'type': 'corner', 'cornerPosition': 'bottomRight'}, 'timing': {'type': 'offsetFromStart', 'offsetMs': '0'}, 'targetChannelId': ch}
    files = [('metadata', (None, json.dumps(meta), 'application/json')), ('media', ('logo.png', (ART / 'logo.png').read_bytes(), 'image/png'))]
    r = requests.post(f'{API}/upload/youtube/v3/watermarks/set', params={'channelId': ch, 'uploadType': 'multipart'}, headers=h, files=files, timeout=120)
    if r.status_code >= 300:
        raise RuntimeError(f'watermark: HTTP {r.status_code} {r.text[:400]}')


def yt_banner(h):
    data = (ART / 'youtube-banner.jpg').read_bytes()
    url = check(requests.post(f'{API}/upload/youtube/v3/channelBanners/insert', params={'uploadType': 'media'}, headers={**h, 'Content-Type': 'image/jpeg'}, data=data, timeout=180), 'banner upload')['url']
    c = channel(h)
    settings = c['brandingSettings']
    settings['image'] = {'bannerExternalUrl': url}
    check(requests.put(f'{API}/youtube/v3/channels', params={'part': 'brandingSettings'}, headers=h, json={'id': c['id'], 'brandingSettings': settings}, timeout=60), 'banner apply')


def fb_picture():
    check(requests.post(f'{GRAPH}/{PAGE}/picture', headers=FB, files={'source': ('avatar.png', (ART / 'avatar.png').read_bytes(), 'image/png')}, timeout=180), 'fb picture')


def fb_cover():
    photo = check(requests.post(f'{GRAPH}/{PAGE}/photos', headers=FB, data={'published': 'false'}, files={'source': ('cover.jpg', (ART / 'facebook-cover.jpg').read_bytes(), 'image/jpeg')}, timeout=180), 'fb cover upload')['id']
    check(requests.post(f'{GRAPH}/{PAGE}', headers=FB, data={'cover': photo, 'no_feed_story': 'true'}, timeout=60), 'fb cover apply')


def main():
    h = {'Authorization': f'Bearer {access_token()}'}
    backup(h)
    steps = {'yt-watermark': lambda: yt_watermark(h), 'yt-banner': lambda: yt_banner(h), 'fb-picture': fb_picture, 'fb-cover': fb_cover}
    failed = False
    for name in sys.argv[1:] or steps:
        try:
            steps[name]()
            print(name, 'ok')
        except Exception as e:
            failed = True
            print(name, 'FAILED', str(e).replace(env.get('FB_PAGE_TOKEN', '\0').strip() or '\0', '***'))
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
