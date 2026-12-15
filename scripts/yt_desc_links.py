"""Add the channel's links (antrosphere.space, teardown.antrosphere.space, one Shopee book) to every YouTube video description,
VI default + EN localization, right after the first paragraph. Videos that already contain 'antrosphere.space' are skipped.
    python scripts/yt_desc_links.py            # dry run (lists videos to change)
    python scripts/yt_desc_links.py --apply    # videos.update, 50 units each; stops on quotaExceeded"""
import sys, requests
sys.path.insert(0, 'C:/space_web/scripts'); import yt_upload as Y

VI = ['🪐 Bay quanh vũ trụ 3D ngay trên web: https://antrosphere.space',
      '🛰️ Mổ xẻ tên lửa, tàu vũ trụ (bấm tách từng bộ phận): https://teardown.antrosphere.space',
      '📚 Sách vũ trụ kênh gợi ý (10 Vạn Câu Hỏi Vì Sao): https://s.shopee.vn/3qOQSRkqnT']
EN = ['🪐 Fly around the universe in 3D, in your browser: https://antrosphere.space',
      '🛰️ Take rockets and spacecraft apart, part by part: https://teardown.antrosphere.space']

def add(desc, block):
    desc = (desc or '').rstrip()
    if 'antrosphere.space' in desc: return desc
    parts = desc.split('\n\n', 1)
    return '\n\n'.join([parts[0], '\n'.join(block)] + parts[1:]) if desc else '\n'.join(block)

def main():
    apply = '--apply' in sys.argv
    h = {'Authorization': 'Bearer ' + Y.access_token()}
    ch = requests.get(f'{Y.API}/youtube/v3/channels', params={'part': 'contentDetails', 'mine': 'true'}, headers=h, timeout=60).json()
    up = ch['items'][0]['contentDetails']['relatedPlaylists']['uploads']
    ids, tok = [], None
    while True:
        r = requests.get(f'{Y.API}/youtube/v3/playlistItems', params={'part': 'contentDetails', 'playlistId': up, 'maxResults': 50, **({'pageToken': tok} if tok else {})}, headers=h, timeout=60).json()
        ids += [i['contentDetails']['videoId'] for i in r.get('items', [])]; tok = r.get('nextPageToken')
        if not tok: break
    ids = list(dict.fromkeys(ids)); todo = []
    for k in range(0, len(ids), 50):
        r = requests.get(f'{Y.API}/youtube/v3/videos', params={'part': 'snippet,localizations,status', 'id': ','.join(ids[k:k + 50])}, headers=h, timeout=60).json()
        todo += [v for v in r['items'] if 'antrosphere.space' not in v['snippet'].get('description', '')]
    print('videos', len(ids), 'to change', len(todo))
    for v in todo:
        s = v['snippet']; print(' ', v['id'], v['status'].get('privacyStatus'), s['title'][:60])
    if not apply: return
    for v in todo:
        s = v['snippet']
        sn = {k: s[k] for k in ('title', 'description', 'categoryId', 'tags', 'defaultLanguage', 'defaultAudioLanguage') if k in s}
        sn['description'] = add(sn.get('description'), VI)
        body = {'id': v['id'], 'snippet': sn}; part = 'snippet'
        loc = v.get('localizations') or {}
        if 'en' in loc:
            loc['en']['description'] = add(loc['en'].get('description'), EN); body['localizations'] = loc; part = 'snippet,localizations'
        r = requests.put(f'{Y.API}/youtube/v3/videos', params={'part': part}, headers=h, json=body, timeout=60)
        if r.status_code == 403 and 'quota' in r.text.lower(): print('QUOTA EXCEEDED, stop'); sys.exit(2)
        print('ok' if r.ok else f'FAIL {r.status_code} {r.text[:200]}', v['id'], flush=True)

if __name__ == '__main__':
    main()
