#!/usr/bin/env python3
"""Upload a video to the channel (resumable), optionally scheduled, with Vietnamese captions and a thumbnail.

Usage: python3 scripts/yt_upload.py <video.mp4> <title> <description.txt> [--at "YYYY-MM-DD HH:MM" (Vietnam time)]
         [--srt file.srt] [--thumb file.jpg] [--tags "a,b"] [--playlist ID] [--private]
Without --at it uploads private. Auth comes from .yt-token.json (scripts/yt_auth.py).
Until the API project passes YouTube's audit, every upload is locked private regardless of these settings.
"""
import argparse, json, os
from datetime import datetime, timedelta, timezone
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
API = 'https://www.googleapis.com'
VN = timezone(timedelta(hours=7))


def access_token():
    c = json.loads((ROOT / '.yt-client.json').read_text())['installed']
    t = json.loads((ROOT / '.yt-token.json').read_text())
    r = requests.post(c['token_uri'], data={'client_id': c['client_id'], 'client_secret': c['client_secret'], 'refresh_token': t['refresh_token'], 'grant_type': 'refresh_token'}, timeout=60)
    r.raise_for_status()
    return r.json()['access_token']


def upload(path, body, h):
    size = os.path.getsize(path)
    r = requests.post(f'{API}/upload/youtube/v3/videos', params={'uploadType': 'resumable', 'part': 'snippet,status'},
                      headers={**h, 'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': str(size)}, json=body, timeout=60)
    r.raise_for_status()
    url, pos, chunk = r.headers['Location'], 0, 64 << 20
    with open(path, 'rb') as f:
        while True:
            f.seek(pos); data = f.read(chunk)
            r = requests.put(url, data=data, headers={'Content-Range': f'bytes {pos}-{pos + len(data) - 1}/{size}'}, timeout=600)
            if r.status_code in (200, 201):
                return r.json()
            if r.status_code != 308:
                raise SystemExit(f'upload failed {r.status_code}: {r.text[:300]}')
            pos = int(r.headers['Range'].split('-')[1]) + 1 if 'Range' in r.headers else 0


def main():
    a = argparse.ArgumentParser()
    a.add_argument('video'); a.add_argument('title'); a.add_argument('desc')
    a.add_argument('--at'); a.add_argument('--srt'); a.add_argument('--thumb'); a.add_argument('--tags', default=''); a.add_argument('--playlist')
    o = a.parse_args()
    h = {'Authorization': 'Bearer ' + access_token()}
    status = {'privacyStatus': 'private', 'selfDeclaredMadeForKids': False, 'containsSyntheticMedia': False}
    if o.at:
        status['publishAt'] = datetime.strptime(o.at, '%Y-%m-%d %H:%M').replace(tzinfo=VN).astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    body = {'snippet': {'title': o.title[:100], 'description': Path(o.desc).read_text(), 'tags': [t.strip() for t in o.tags.split(',') if t.strip()],
                        'categoryId': '28', 'defaultLanguage': 'vi', 'defaultAudioLanguage': 'vi'}, 'status': status}
    v = upload(o.video, body, h)
    vid = v['id']
    print(json.dumps({'id': vid, 'url': f'https://youtu.be/{vid}', 'status': v['status']}, ensure_ascii=False))
    if o.srt:
        meta = {'snippet': {'videoId': vid, 'language': 'vi', 'name': 'Tiếng Việt'}}
        files = {'metadata': (None, json.dumps(meta), 'application/json'), 'media': ('c.srt', Path(o.srt).read_bytes(), 'application/octet-stream')}
        r = requests.post(f'{API}/upload/youtube/v3/captions', params={'part': 'snippet', 'uploadType': 'multipart'}, headers=h, files=files, timeout=120)
        print('captions', r.status_code, r.json().get('id') if r.ok else r.text[:200])
    if o.thumb:
        r = requests.post(f'{API}/upload/youtube/v3/thumbnails/set', params={'videoId': vid}, headers={**h, 'Content-Type': 'image/jpeg'}, data=Path(o.thumb).read_bytes(), timeout=120)
        print('thumbnail', r.status_code, '' if r.ok else r.text[:200])
    if o.playlist:
        r = requests.post(f'{API}/youtube/v3/playlistItems', params={'part': 'snippet'}, headers=h,
                          json={'snippet': {'playlistId': o.playlist, 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}}, timeout=60)
        print('playlist', r.status_code)


if __name__ == '__main__':
    main()
