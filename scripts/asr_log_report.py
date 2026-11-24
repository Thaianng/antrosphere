#!/usr/bin/env python3
"""Readable summary of an ASR error-log day: model_check_tts/log-loi/<date>/BAO-CAO.md + loi-lap-lai.csv.
    python scripts/asr_log_report.py [date]"""
import collections, csv, datetime, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
day = ROOT / 'model_check_tts/log-loi' / (sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().isoformat())
NAMES = {'ten_rieng': 'Tên riêng / tiếng Anh (viết sai hoặc sai hoa)', 'hoa_thuong': 'Chữ hoa đầu câu / hoa thường',
         'dau_cau': 'Dấu câu', 'chinh_ta': 'Chính tả', 'nghe_sai': 'Nghe sai âm tiết (TTS đọc sai hoặc ASR nghe nhầm)',
         'dinh_dang': 'Định dạng số / đơn vị (thường không phải lỗi)'}
sys.path.insert(0, str(ROOT / 'scripts'))
from asr_names import fix_record  # noqa: E402
recs = []
for f in sorted(day.glob('*/issues.jsonl')):      # re-score against real spellings (idempotent), drop clips with nothing left
    kept = []
    for l in f.read_text(encoding='utf-8').splitlines():
        r = fix_record(json.loads(l))
        if r:
            kept.append(r)
        else:
            c = json.loads(l).get('clip')
            if c and (f.parent / c).exists(): (f.parent / c).unlink()
    f.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in kept), encoding='utf-8')
    recs += kept
by_type, pairs, src = collections.Counter(), collections.Counter(), collections.Counter()
examples = collections.defaultdict(list)
for r in recs:
    for i in r['issues']:
        t = i['type']; by_type[t] += 1; src[(r['source'], t)] += 1
        key = (t, i['ref'] if t != 'dau_cau' else f"{i['ref']} → {i['hyp']}", i['hyp'] if t != 'dau_cau' else '')
        pairs[key] += 1
        if len(examples[key]) < 2:
            examples[key].append(f"{r['project']}/{r.get('clip', '')}".replace('\\', '/'))
sm = day / 'summary.json'
sentences = sum(v['sentences'] for v in json.loads(sm.read_text(encoding='utf-8')).values()) if sm.exists() else '?'
L = [f'# Lỗi chữ viết của model ASR, {day.name}', '',
     f'- {len(set(r["project"] for r in recs))} dự án, {sentences} câu (cả bản giọng riêng lẫn bản đã ghép nhạc), {len(recs)} câu có ít nhất một lỗi.',
     '- Mỗi dự án: `<mã>/issues.jsonl` (mỗi dòng một câu: `ref` đúng chữ đã gửi TTS, `hyp` model viết, `issues`, `verdict` để bạn điền) và `<mã>/clips/` (audio 16 kHz của câu).',
     '- `ref` là câu viết đúng: kịch bản của kênh, tên nước ngoài đã đổi từ phiên âm cho TTS (`ref_tts`, ví dụ "Pác cơ") về tên gốc ("Parker"); viết hoa tên thiên thể theo quy ước của kênh (Mặt Trời, Sao Hỏa…). Model viết số bằng chữ số thì không tính lỗi; viết đúng tên gốc thì không tính lỗi.', '',
     '| Loại | Giọng riêng | Đã ghép nhạc |', '|---|---|---|']
for t, _ in by_type.most_common():
    L.append(f"| {NAMES.get(t, t)} | {src[('voice', t)]} | {src[('mix', t)]} |")
for t, _ in by_type.most_common():
    L += ['', f'## {NAMES.get(t, t)}: lặp lại nhiều nhất', '', '| Đúng | Model viết | Số lần | Ví dụ clip |', '|---|---|---|---|']
    for (tt, ref, hyp), n in [x for x in pairs.most_common() if x[0][0] == t][:25]:
        L.append(f'| {ref} | {hyp} | {n} | {examples[(tt, ref, hyp)][0]} |')
# whole names written lowercase (the word-level table splits "Mặt Trời" into "Mặt" + "Trời")
PHRASES = ['Hệ Mặt Trời', 'Mặt Trời', 'Mặt Trăng', 'Trái Đất', 'Sao Thủy', 'Sao Kim', 'Sao Hỏa', 'Sao Mộc', 'Sao Thổ', 'Sao Thiên Vương',
           'Sao Hải Vương', 'Sao Diêm Vương', 'Ngân Hà', 'Một Chút Vũ Trụ', 'Sao Bắc Cực', 'Bọ Cạp', 'Nhân Mã']
ph = collections.Counter()
for r in recs:
    for n in PHRASES:
        c = r['ref'].count(n)
        if c and n not in r['hyp'] and n.lower() in r['hyp'].lower():
            ph[n] += c
L += ['', '## Tên thiên thể viết thường (đếm cả cụm)', '', '| Đúng | Số câu model viết thường |', '|---|---|'] + [f'| {n} | {c} |' for n, c in ph.most_common()]
(day / 'BAO-CAO.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
with (day / 'loi-lap-lai.csv').open('w', newline='', encoding='utf-8-sig') as f:
    w = csv.writer(f); w.writerow(['loai', 'dung', 'model_viet', 'so_lan', 'vi_du'])
    for (t, ref, hyp), n in pairs.most_common():
        w.writerow([t, ref, hyp, n, examples[(t, ref, hyp)][0]])
print(day / 'BAO-CAO.md', dict(by_type))
