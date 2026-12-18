#!/usr/bin/env python3
"""Gom phản hồi KHÔNG tag Page/kênh nằm sau câu trả lời cuối của Page trong luồng.

Dùng sau fb_unreplied.py / yt_unreplied.py (đọc file *.threads.json + *.scan.json của chúng):
  python scripts/untagged_replies.py <batch_dir> [--since 2026-12-10]
Ghi <batch_dir>/fb-untagged.json và yt-untagged.json, cùng dạng với file của collector
(id, time, text, post, kind='untagged_reply', reply_to_id, root_id, thread = vài dòng ngữ cảnh).
- Facebook: reply_to_id = chính phản hồi đó (Graph tự gộp vào luồng).
- YouTube: reply_to_id = comment gốc (YouTube chỉ cho trả lời comment gốc), nên câu trả lời
  phải tự ghi @handle người nhận (có trong author_handle).
Chỉ lấy phản hồi đến SAU câu trả lời cuối của Page/kênh, chưa có trong lịch sử gửi, không phải
của chính Page; những cái đã tag Page thì collector chính đã lấy rồi.
"""
import argparse, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from comment_rules import facebook_mention, posted_replies, youtube_mention, youtube_text

ROOT = Path(__file__).resolve().parents[1]


def fb_rows(d, since, known):
    threads = json.loads((d / 'fb.threads.json').read_text(encoding='utf8'))
    ident = json.loads((d / 'fb.scan.json').read_text(encoding='utf8'))['identity']
    page, name = ident['id'], ident['name']
    who = lambda c: 'PAGE' if (c.get('from') or {}).get('id') == page else (c.get('from') or {}).get('name', '?')
    out = []
    for rid, t in threads.items():
        reps = sorted(t['replies'], key=lambda r: r['created_time'])
        mine = [r['created_time'] for r in reps if (r.get('from') or {}).get('id') == page]
        if not mine:
            continue
        for r in reps:
            if (r['created_time'] <= max(mine) or r['created_time'] < since or r['id'] in known
                    or (r.get('from') or {}).get('id') == page or facebook_mention(r, page, name)):
                continue
            ctx = [t['root']] + [x for x in reps if x['created_time'] <= r['created_time']]
            out.append({'id': r['id'], 'time': r['created_time'], 'text': r.get('message', ''),
                        'author_name': (r.get('from') or {}).get('name', ''), 'post': t['post'],
                        'kind': 'untagged_reply', 'reply_to_id': r['id'], 'root_id': rid,
                        'attachment': r.get('attachment'),
                        'thread': [f"{who(x)}: {x.get('message', '')[:240]}" for x in ctx[-6:-1]]})
    return out


def yt_rows(d, since, known):
    threads = json.loads((d / 'yt.threads.json').read_text(encoding='utf8'))
    ident = json.loads((d / 'yt.scan.json').read_text(encoding='utf8'))['identity']
    me, handle = ident['id'], ident['snippet'].get('customUrl', '')
    aid = lambda c: (c['snippet'].get('authorChannelId') or {}).get('value')
    at = lambda c: c['snippet']['publishedAt']
    who = lambda c: 'KÊNH' if aid(c) == me else c['snippet'].get('authorDisplayName', '?')
    out = []
    for rid, t in threads.items():
        reps = sorted(t['replies'], key=at)
        mine = [at(r) for r in reps if aid(r) == me]
        if not mine:
            continue
        for r in reps:
            if (at(r) <= max(mine) or at(r) < since or r['id'] in known or aid(r) == me
                    or youtube_mention(r, me, handle, True)):
                continue
            ctx = [t['root']] + [x for x in reps if at(x) <= at(r)]
            out.append({'id': r['id'], 'time': at(r), 'text': youtube_text(r),
                        'author_name': r['snippet'].get('authorDisplayName', ''),
                        'author_channel_id': aid(r), 'post': (t.get('video') or {}).get('title', t['video_id']),
                        'video_id': t['video_id'], 'kind': 'untagged_reply', 'reply_to_id': rid,
                        'root_id': rid, 'thread': [f"{who(x)}: {youtube_text(x)[:240]}" for x in ctx[-6:-1]]})
    return out


def main():
    a = argparse.ArgumentParser()
    a.add_argument('batch'); a.add_argument('--since', default='')
    o = a.parse_args()
    d = Path(o.batch)
    for name, fn, platform in (('fb', fb_rows, 'fb'), ('yt', yt_rows, 'yt')):
        if not (d / f'{name}.threads.json').exists():
            continue
        rows = sorted(fn(d, o.since, posted_replies(ROOT, platform)), key=lambda r: r['time'])
        (d / f'{name}-untagged.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf8')
        print(f'{name}: {len(rows)} phản hồi không tag sau câu trả lời cuối của Page -> {d / (name + "-untagged.json")}')


if __name__ == '__main__':
    main()
