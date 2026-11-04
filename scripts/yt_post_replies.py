#!/usr/bin/env python3
"""Post prepared replies to YouTube comments.

Usage: python scripts/yt_post_replies.py replies.json [posted.json]
  replies.json: {"<comment_id>": "reply text", ...}; comments left out are skipped.
posted.json (default beside replies.json) records what was sent, so a rerun never answers twice. Each reply costs 50 quota units; stops on a quota or rate error.
"""
import json, sys, time
from pathlib import Path
import requests

sys.path.insert(0, str(Path(__file__).parent))
from yt_upload import access_token, API

rp = Path(sys.argv[1]); replies = json.loads(rp.read_text(encoding='utf8'))
pp = Path(sys.argv[2]) if len(sys.argv) > 2 else rp.with_name('posted.json')
done = json.loads(pp.read_text(encoding='utf8')) if pp.exists() else {}
h = {'Authorization': 'Bearer ' + access_token()}
for cid, text in replies.items():
    if cid in done or not text.strip():
        continue
    r = requests.post(f'{API}/youtube/v3/comments', params={'part': 'snippet'}, headers=h, timeout=60, json={'snippet': {'parentId': cid, 'textOriginal': text}})
    if r.ok:
        done[cid] = r.json()['id']; print(cid, 'ok', flush=True)
        pp.write_text(json.dumps(done, ensure_ascii=False), encoding='utf8')
    else:
        print(cid, 'ERROR', r.status_code, r.text[:200], flush=True)
        if r.status_code in (403, 429):
            break
    time.sleep(3)
print('sent', len(done))
