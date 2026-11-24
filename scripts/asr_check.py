#!/usr/bin/env python3
"""Voice QC with the in-house Vietnamese ASR (model_check_tts/tts_check, Zipformer ONNX on CPU), replacing Whisper.

Every sentence of the narration is cut from the audio by its ElevenLabs timestamps (assets/audio/scene-words.json),
transcribed on its own and compared with the exact text sent to TTS:
  * content (syllables, numbers spelt either way): what the voice really said -> TTS misreads or ASR mishearings
  * written form (the ASR's job, logged to improve the model): capitalisation, punctuation, spelling,
    proper names / English words written and capitalised correctly.
The voice track and, when found, the final mix with music (same timeline) are both checked.

    ~/.venvs/tts_check/Scripts/python.exe scripts/asr_check.py videos/SU-KIEN/R-057 [--range 30 45] [--no-mix] [--no-log]
    ~/.venvs/tts_check/Scripts/python.exe scripts/asr_check.py --all          # every project that still has its voice
Errors go to model_check_tts/log-loi/<date>/<project>/issues.jsonl with a 16 kHz clip of each sentence (verdict empty)."""
import argparse, datetime, json, re, subprocess, sys, unicodedata, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
TOOL = ROOT / 'model_check_tts/tts_check'
sys.path.insert(0, str(TOOL))
from tts_check import Checker, align, load_audio, words_with_times, fix_numbers, SR  # noqa: E402
from tts_text import norm_seq, _tone_style  # noqa: E402
sys.path.insert(0, str(ROOT / 'scripts'))
from asr_names import fix_record  # noqa: E402

LOG = ROOT / 'model_check_tts/log-loi'
ARCHIVE = Path('E:/MotChutVuTru/videos')
PUNCT = ',.?!:;…'
UNITS = re.compile(r'\d|%|°|\b(km|kg|m|cm|mm|s|h|K|AU|NASA|ESA|JPL)\b')


def core(w):
    return re.sub(r'^[\W_]+|[\W_]+$', '', unicodedata.normalize('NFC', w))


def trail(w):
    m = re.search(r'[' + re.escape(PUNCT) + r']+(?=[\W_]*$)', w)
    return m.group(0) if m else ''


def foreign(w):
    """Proper name or loan word that keeps its own spelling: capitalised mid-sentence, or not a Vietnamese syllable."""
    c = core(w)
    return bool(c) and (c[0].isupper() or bool(re.search(r'[fjwz]|[bcdghklmnpqrstvx]{3}', c.lower())))


def duration(p):
    try:
        return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(p)]))
    except Exception:
        return -1


def find_mix(proj, voice_len):
    """Final video on the voice timeline: top-level out/*.mp4 (here or in the E: archive) as long as the voice."""
    rel = proj.relative_to(ROOT / 'videos')
    cands = [p for d in (proj / 'out', ARCHIVE / rel / 'out') if d.is_dir() for p in d.glob('*.mp4') if 'picture' not in p.name]
    cands = [p for p in cands if abs(duration(p) - voice_len) < 2.5]
    return max(cands, key=lambda p: p.stat().st_mtime) if cands else None


def sentences(seg):
    """Split a scene into sentences with their ElevenLabs times (end at . ? ! … or at a line break)."""
    toks, words = seg['text'].split(), seg['words']
    if len(toks) != len(words):
        return [(seg['text'].replace('\n', ' '), words[0]['start'], words[-1]['end'])] if words else []
    ends, k = set(), 0
    for line in seg['text'].split('\n'):
        n = len(line.split())
        if n:
            k += n; ends.add(k - 1)
    out, cur = [], []
    for i, (t, w) in enumerate(zip(toks, words)):
        cur.append((t, w))
        if i in ends or re.search(r'[.?!…]["”)\]]*$', t):
            out.append((' '.join(x for x, _ in cur), cur[0][1]['start'], cur[-1][1]['end'])); cur = []
    if cur:
        out.append((' '.join(x for x, _ in cur), cur[0][1]['start'], cur[-1][1]['end']))
    return out


def compare_scene(ref, hyp_words):
    """Align the scene text with the ASR words. Returns content spans and written-form issues, each tagged with the
    reference word index it belongs to (for sentence grouping)."""
    rw, hw, ht = ref.split(), [w for w, _ in hyp_words], [t for _, t in hyp_words]
    rs, ro = norm_seq(rw)
    hs, ho = norm_seq(hw)
    ops = align(rs, hs)
    content, cur, last_i = [], None, 0
    for op, i, j in ops + [('=', None, None)]:
        if op == '=':
            if i is not None: last_i = ro[i]
            if cur:
                content.append(cur); cur = None
            continue
        if cur is None:
            cur = {'r': set(), 'h': set(), 'ops': set(), 'anchor': last_i}
        cur['ops'].add(op)
        if i is not None: cur['r'].add(ro[i])
        if j is not None: cur['h'].add(ho[j])
    spans = []
    for c in content:
        ri, hj = sorted(c['r']), sorted(c['h'])
        rtxt, htxt = ' '.join(rw[i] for i in ri), ' '.join(hw[j] for j in hj)
        kind = 'dinh_dang' if UNITS.search(htxt) else 'ten_rieng' if any(foreign(rw[i]) for i in ri) else 'nghe_sai'
        sp = 'missing' if c['ops'] == {'del'} else 'extra' if c['ops'] == {'ins'} else 'wrong'
        t0 = ht[hj[0]] if hj else None
        spans.append({'type': kind, 'span': sp, 'ref': rtxt, 'hyp': htxt, 't': t0, 'word': ri[0] if ri else c['anchor']})
    n_err = sum(op != '=' for op, _, _ in ops)
    pairs, bad_r, bad_h = {}, set(), set()
    for op, i, j in ops:
        if op == '=':
            pairs.setdefault(ro[i], set()).add(ho[j])
        else:
            if i is not None: bad_r.add(ro[i])
            if j is not None: bad_h.add(ho[j])
    back = {}
    for i, js in pairs.items():
        for j in js: back.setdefault(j, set()).add(i)
    written = []
    for i, js in sorted(pairs.items()):
        if len(js) != 1 or i in bad_r:
            continue
        j = next(iter(js))
        if j in bad_h or back[j] != {i}:
            continue
        r, h = rw[i], hw[j]
        if re.search(r'\d', h):          # the model writes numbers as digits: "hai mươi" -> 20 is the intended form
            continue
        cr, ch = core(r), core(h)
        if cr != ch:
            if cr.lower() == ch.lower():
                kind = 'ten_rieng' if foreign(r) and not re.search(r'[.?!…:]$', rw[i - 1] if i else '.') else 'hoa_thuong'
                written.append({'type': kind, 'ref': cr, 'hyp': ch, 'word': i, 't': ht[j]})
            elif _tone_style(cr.lower()) != _tone_style(ch.lower()):
                written.append({'type': 'ten_rieng' if foreign(r) else 'chinh_ta', 'ref': cr, 'hyp': ch, 'word': i, 't': ht[j]})
        tr, th = trail(r), trail(h)
        if tr.rstrip('…') != th.rstrip('…') and i < len(rw) - 1:   # the scene's last mark depends on the cut
            written.append({'type': 'dau_cau', 'ref': tr or '∅', 'hyp': th or '∅', 'word': i, 'at': cr, 't': ht[j]})
    owner, last = [None] * len(hw), 0          # hyp word -> reference word (insertions join the word before)
    for op, i, j in ops:
        if i is not None: last = ro[i]
        if j is not None and owner[ho[j]] is None: owner[ho[j]] = last
    return spans, written, n_err / max(1, len(rs)), owner


def write_clip(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def check_source(c, proj, segs, x, source, rng, logdir, verbose):
    """One audio (voice or mix) of one project: each scene is transcribed whole (the checker cuts long audio at pauses
    with context), aligned to its text, then issues are grouped by sentence (ElevenLabs times give the clip)."""
    recs = []
    for seg in segs:
        if not seg['words'] or (rng and (seg['words'][-1]['end'] < rng[0] or seg['words'][0]['start'] > rng[1])):
            continue
        a0, b0 = max(0, seg['words'][0]['start'] - .8), seg['words'][-1]['end'] + .8
        hyp_text, words, _ = c.transcribe(x[int(a0 * SR):int(b0 * SR)])
        words = [(w, t + a0) for w, t in words]
        spans, written, ser, owner = compare_scene(seg['text'], words)
        sents, k0 = sentences(seg), 0
        bounds = []
        for ref, a, b in sents:
            n = len(ref.split()); bounds.append((k0, k0 + n, ref, a, b)); k0 += n
        sid = lambda wi: next((q for q, (lo, hi, *_) in enumerate(bounds) if lo <= wi < hi), len(bounds) - 1)
        per = {}
        for it in spans + written:
            per.setdefault(sid(it['word']), []).append(it)
        for q, (lo, hi, ref, a, b) in enumerate(bounds):
            if rng and (b < rng[0] or a > rng[1]):
                continue
            iss = per.get(q, [])
            nxt = bounds[q + 1][3] if q + 1 < len(bounds) else b + .6
            prv = bounds[q - 1][4] if q else a - .3
            ca, cb = max(0, (a + prv) / 2 - .05), (b + nxt) / 2 + .05
            hyp = re.sub(r'\s+([,.?!:;)])', r'', fix_numbers(' '.join(w for (w, _), o in zip(words, owner) if o is not None and lo <= o < hi)))
            rec = {'project': proj.name, 'source': source, 'scene': seg['id'], 'sentence': q, 'start': round(ca, 2), 'end': round(cb, 2),
                   'ref': ref, 'hyp': hyp, 'issues': [{k: (round(v, 2) if k == 't' and v is not None else v) for k, v in i.items() if k != 'word'} for i in iss], 'verdict': ''}
            if iss:
                fixed = fix_record({'ref': ref, 'issues': rec['issues']})
                rec.update(fixed or {'issues': [], 'ref_tts': ref, 'ref': ref}); iss = rec['issues']
            if iss and logdir:
                clip = logdir / 'clips' / f"{proj.name}_{source}_{seg['id']}_{q:03d}.wav"
                write_clip(clip, x[int(ca * SR):int(cb * SR)]); rec['clip'] = clip.relative_to(logdir).as_posix()
            recs.append(rec)
        if verbose:
            print(f"== {proj.name} [{source}] {seg['id']}: lệch âm tiết {ser:.1%}")
            for sp in spans:
                print(f"   {sp['t'] if sp['t'] is not None else 0:7.2f} {sp['type']:9} «{sp['ref']}» → «{sp['hyp']}»")
    return recs


def projects():
    for v in sorted((ROOT / 'videos').glob('**/assets/audio/voice.wav')):
        p = v.parents[2]
        if (p / 'assets/audio/scene-words.json').exists():
            yield p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project', nargs='?')
    ap.add_argument('--all', action='store_true')
    ap.add_argument('--range', nargs=2, type=float)
    ap.add_argument('--mix', help='final video/audio on the voice timeline (default: found automatically)')
    ap.add_argument('--no-mix', action='store_true')
    ap.add_argument('--no-log', action='store_true')
    ap.add_argument('--threads', type=int, default=8)
    a = ap.parse_args()
    projs = list(projects()) if a.all else [Path(a.project).resolve()]
    c = Checker(str(TOOL / 'model'), threads=a.threads)
    day = LOG / datetime.date.today().isoformat()
    total = {}
    for proj in projs:
        segs = json.loads((proj / 'assets/audio/scene-words.json').read_text(encoding='utf-8'))['segments']
        voice = proj / 'assets/audio/voice.wav'
        logdir = None if a.no_log else day / proj.name
        recs = check_source(c, proj, segs, load_audio(str(voice)), 'voice', a.range, logdir, not a.all)
        mix = None if a.no_mix else Path(a.mix) if a.mix else find_mix(proj, duration(voice))
        if mix:
            recs += check_source(c, proj, segs, load_audio(str(mix)), 'mix', a.range, logdir, not a.all)
        bad = [r for r in recs if r['issues']]
        cnt = {}
        for r in bad:
            for s in r['issues']:
                k = (r['source'], s['type']); cnt[k] = cnt.get(k, 0) + 1
        total[proj.name] = {'sentences': len(recs), 'with_issues': len(bad), 'mix': str(mix) if mix else None,
                            'counts': {f'{s}:{t}': n for (s, t), n in sorted(cnt.items())}}
        print(json.dumps({proj.name: total[proj.name]}, ensure_ascii=False), flush=True)
        if logdir and bad:
            logdir.mkdir(parents=True, exist_ok=True)
            with (logdir / 'issues.jsonl').open('w', encoding='utf-8') as f:
                for r in bad:
                    f.write(json.dumps(r, ensure_ascii=False) + '\n')
    if not a.no_log:
        day.mkdir(parents=True, exist_ok=True)
        old = json.loads((day / 'summary.json').read_text(encoding='utf-8')) if (day / 'summary.json').exists() else {}
        old.update(total)
        (day / 'summary.json').write_text(json.dumps(old, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    main()
