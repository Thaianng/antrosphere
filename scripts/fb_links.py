#!/usr/bin/env python3
"""Link comments on every published Page video/Reel: Shopee book link + the channel's sites (antrosphere.space, teardown).

    python scripts/fb_links.py            # dry run: list gaps (no link comment) and old comments without the site links
    python scripts/fb_links.py --apply    # post missing comments (pinned) and edit old ones; 30 s between writes

A link comment = a Page comment containing 'shopee'. New/edited comments follow content-plan/AFFI.md (no formal
disclosure line; ends "Một cú click…"). Log: content-plan/AFFI-LOG.csv (new rows appended via a temp file + os.replace)."""
import csv, json, os, shutil, sys, time
from datetime import datetime
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
G = 'https://graph.facebook.com/v21.0'
LOG = ROOT / 'content-plan' / 'AFFI-LOG.csv'
BOOK = ('10 Vạn Câu Hỏi Vì Sao', 'https://s.shopee.vn/3qOQSRkqnT')
SITES = ['🪐 Bay quanh vũ trụ 3D, miễn phí trên web: https://antrosphere.space',
         '🛰️ Mổ xẻ tên lửa, tàu vũ trụ (bấm tách từng bộ phận): https://teardown.antrosphere.space']
TAIL = 'Một cú click của bạn là động lực để kênh ra thêm nhiều video hơn 💛'


def env():
    e = {}
    for line in (ROOT / '.env').read_text(encoding='utf-8').splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=', 1); e[k.strip()] = v.strip().strip('"\'')
    return e


E = env(); TOK, PAGE = E['FB_PAGE_TOKEN'], E['PAGE_ID']


def get(path, **params):
    params['access_token'] = TOK
    r = requests.get(f'{G}/{path}', params=params, timeout=60).json()
    if 'error' in r: raise RuntimeError(f"{path}: {r['error'].get('message')}")
    return r


def pages(path, **params):
    r = get(path, **params)
    while True:
        yield from r.get('data', [])
        nxt = r.get('paging', {}).get('next')
        if not nxt: return
        r = requests.get(nxt, timeout=60).json()


def with_sites(msg):
    lines = [l for l in msg.strip().splitlines() if l.strip()]
    body = [l for l in lines if TAIL not in l]
    return '\n'.join(body + SITES + [TAIL])


def new_message():
    return '\n'.join([f'📚 Muốn đọc thêm về vũ trụ, kênh gợi ý bộ {BOOK[0]}: {BOOK[1]}'] + SITES + [TAIL])


def main():
    apply = '--apply' in sys.argv
    vids = {}
    for edge, fields in (('videos', 'id,post_id,title,description,created_time,published'), ('video_reels', 'id,post_id,description,created_time,status')):
        for v in pages(f'{PAGE}/{edge}', fields=fields, limit=100):
            if v.get('post_id'): vids.setdefault(v['post_id'], v)
    gaps, stale, ok = [], [], 0
    for pid, v in sorted(vids.items(), key=lambda kv: kv[1].get('created_time', '')):
        post = f'{PAGE}_{pid}'
        try:
            p = get(post, fields='is_published')
            if not p.get('is_published'): continue
            cs = list(pages(f'{post}/comments', fields='id,message,from', limit=100, filter='stream'))
        except RuntimeError as ex:
            print('SKIP', post, ex); continue
        mine = [c for c in cs if c.get('from', {}).get('id') == PAGE and 'shopee' in c.get('message', '')]
        name = (v.get('title') or v.get('description') or '').strip().replace('\n', ' ')[:40]
        if not mine: gaps.append((post, pid, name))
        elif not any('antrosphere.space' in c['message'] for c in mine): stale.append((post, pid, name, mine[0]))
        else: ok += 1
    print(json.dumps({'published_checked': len(gaps) + len(stale) + ok, 'gaps': len(gaps), 'need_sites': len(stale), 'done': ok}, ensure_ascii=False))
    for g in gaps: print('GAP', g[0], g[2])
    if not apply: return
    rows = []
    for post, pid, name in gaps:
        c = requests.post(f'{G}/{post}/comments', data={'message': new_message(), 'access_token': TOK}, timeout=60).json()
        pin = False
        if 'id' in c:
            pin = requests.post(f'{G}/{c["id"]}', data={'is_pinned': 'true', 'access_token': TOK}, timeout=60).json().get('success', False)
            rows.append([datetime.now().strftime('%Y-%m-%d %H:%M'), name, pid, c['id'], BOOK[1] + ' + sites', pin])
        print('NEW', post, c.get('id') or c, 'pinned' if pin else '', flush=True); time.sleep(60)
    for post, pid, name, c in stale:
        r = requests.post(f'{G}/{c["id"]}', data={'message': with_sites(c['message']), 'access_token': TOK}, timeout=60).json()
        print('EDIT', c['id'], r, flush=True); time.sleep(30)
    if rows:
        shutil.copy(LOG, str(LOG) + '.bak'); tmp = str(LOG) + '.tmp'
        old = LOG.read_text(encoding='utf-8')
        with open(tmp, 'w', encoding='utf-8', newline='') as f:
            f.write(old if old.endswith('\n') else old + '\n'); csv.writer(f, lineterminator='\n').writerows(rows)
        os.replace(tmp, LOG)


if __name__ == '__main__':
    main()
