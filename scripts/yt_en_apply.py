"""Apply English localizations (videos.update, 50 units) and English SRT (captions.insert, 400 units).
Usage (run from a work dir holding en/): python scripts/yt_en_apply.py meta <file.en.json>...   |   python en_apply.py caps <id>...
Progress kept in en/applied.json; stops cleanly on quotaExceeded."""
import sys, json, os, requests
sys.path.insert(0, 'C:/space_web/scripts'); import yt_upload as Y
LOG = 'en/applied.json'
log = json.load(open(LOG)) if os.path.exists(LOG) else {'meta': [], 'caps': []}
def save(): json.dump(log, open(LOG, 'w'), indent=1)
h = {'Authorization': 'Bearer ' + Y.access_token()}
def quota(r):
    if r.status_code == 403 and 'quota' in r.text.lower():
        save(); print('QUOTA EXCEEDED, stop'); sys.exit(2)

mode = sys.argv[1]
if mode == 'meta':
    items = []
    for f in sys.argv[2:]: items += json.load(open(f, encoding='utf-8'))
    items = [x for x in items if x['id'] not in log['meta']]
    for k in range(0, len(items), 50):
        chunk = items[k:k + 50]
        r = requests.get(f'{Y.API}/youtube/v3/videos', params={'part': 'snippet,localizations', 'id': ','.join(x['id'] for x in chunk)}, headers=h, timeout=60)
        quota(r); cur = {v['id']: v for v in r.json()['items']}
        for x in chunk:
            v = cur[x['id']]; s = v['snippet']
            sn = {kk: s[kk] for kk in ('title', 'description', 'categoryId', 'tags', 'defaultLanguage', 'defaultAudioLanguage') if kk in s}
            sn['defaultLanguage'] = sn.get('defaultLanguage') or 'vi'
            loc = v.get('localizations') or {}
            loc['en'] = {'title': x['title'][:100], 'description': x['description']}
            r = requests.put(f'{Y.API}/youtube/v3/videos', params={'part': 'snippet,localizations'}, headers=h,
                             json={'id': x['id'], 'snippet': sn, 'localizations': loc}, timeout=60)
            quota(r)
            if r.ok:
                log['meta'].append(x['id']); save(); print('meta ok', x['id'])
            else:
                print('meta FAIL', x['id'], r.status_code, r.text[:300])
elif mode == 'caps':
    for vid in sys.argv[2:]:
        if vid in log['caps']: continue
        meta = {'snippet': {'videoId': vid, 'language': 'en', 'name': 'English'}}
        files = {'metadata': (None, json.dumps(meta), 'application/json'),
                 'media': ('c.srt', open(f'en/srt-en/{vid}.srt', 'rb').read(), 'application/octet-stream')}
        r = requests.post(f'{Y.API}/upload/youtube/v3/captions', params={'part': 'snippet', 'uploadType': 'multipart'}, headers=h, files=files, timeout=120)
        quota(r)
        if r.ok:
            log['caps'].append(vid); save(); print('caps ok', vid, r.json().get('id'))
        else:
            print('caps FAIL', vid, r.status_code, r.text[:300])
