"""English dub voice track from an English SRT whose timings follow the original Vietnamese voice.
Usage: python scripts/dub_en.py <en.srt> <workdir> <seconds> [--until T] [--plan]
Blocks = sentences (cues merged until . ? ! or a gap > 0.6 s). Each block is voiced once (cached by hash),
placed at its first cue's start; a block longer than its slot is sped up with atempo (<= 1.15), else reported.
Writes <workdir>/voice-en.wav (48 kHz stereo) and report.json. Key: ELEVENLAB_API2 only (key 1 is pay-as-you-go)."""
import base64, hashlib, json, re, subprocess, sys, os
from pathlib import Path
import requests

VOICE, MODEL, RATE = 'cgSgspJ2msm6clMCkdW9', 'eleven_v4_turbo', 48000  # Jessica = the films' original narrator
SETTINGS = {'stability': 0.5, 'similarity_boost': 0.75, 'speed': 1.0}
MAXTEMPO = 1.15


def key():
    for line in Path('C:/space_web/.env').read_text(encoding='utf-8').splitlines():
        m = re.match(r'^\s*(?:export\s+)?ELEVENLAB_API2\s*=\s*["\']?(.*?)["\']?\s*$', line)
        if m and m[1]:
            return m[1]
    sys.exit('ELEVENLAB_API2 missing')


def ts(s):
    h, m, r = s.split(':'); sec, ms = r.split(',')
    return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000


def cues(path):
    out = []
    for c in Path(path).read_text(encoding='utf-8-sig').replace('\r\n', '\n').strip().split('\n\n'):
        L = c.split('\n'); a, b = L[1].split(' --> ')
        out.append((ts(a), ts(b), ' '.join(x.strip() for x in L[2:])))
    return out


def blocks(cs):
    out, cur = [], None
    for i, (a, b, t) in enumerate(cs):
        if cur is None:
            cur = {'start': a, 'end': b, 'text': t}
        else:
            cur['end'] = b; cur['text'] += ' ' + t
        nxt = cs[i + 1][0] if i + 1 < len(cs) else None
        if re.search(r'[.?!…]["”’)]?$', t) or nxt is None or nxt - b > 0.6:
            out.append(cur); cur = None
    return out


def synth(text, prev, nxt, work):
    body = {'text': text, 'model_id': MODEL, 'language_code': 'en', 'apply_text_normalization': 'auto', 'voice_settings': SETTINGS, 'seed': 2025}
    if prev: body['previous_text'] = prev
    if nxt: body['next_text'] = nxt
    h = hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()[:16]
    mp3 = work / 'takes' / f'{h}.mp3'
    if not mp3.exists():
        r = requests.post(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128',
                          headers={'xi-api-key': key(), 'Content-Type': 'application/json'}, json=body, timeout=300)
        if r.status_code != 200:
            sys.exit(f'ElevenLabs {r.status_code}: {r.text[:300]}')
        mp3.parent.mkdir(parents=True, exist_ok=True); mp3.write_bytes(r.content)
    return mp3


def pcm(mp3, tempo=1.0):
    af = ['-af', f'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse' + (f',atempo={tempo:.4f}' if tempo > 1.001 else '')]
    return subprocess.run(['ffmpeg', '-v', 'error', '-i', str(mp3), *af, '-ac', '2', '-ar', str(RATE), '-f', 's16le', '-'], check=True, capture_output=True).stdout


def main():
    srt, work, seconds = sys.argv[1], Path(sys.argv[2]), float(sys.argv[3])
    until = float(sys.argv[sys.argv.index('--until') + 1]) if '--until' in sys.argv else 1e9
    work.mkdir(parents=True, exist_ok=True)
    bs = [b for b in blocks(cues(srt)) if b['start'] < until]
    if '--plan' in sys.argv:
        n = sum(len(b['text']) for b in bs)
        tight = [(round(b['start'], 1), round(len(b['text']) / max(.1, (bs[i + 1]['start'] if i + 1 < len(bs) else seconds) - b['start'] - .08), 1), b['text'][:60]) for i, b in enumerate(bs)]
        print(json.dumps({'blocks': len(bs), 'chars': n, 'tightest_cps': sorted(tight, key=lambda x: -x[1])[:12]}, ensure_ascii=False, indent=1)); return
    import numpy as np
    seconds = min(seconds, until + 3)
    track = np.zeros((int(seconds * RATE) + RATE * 5, 2), np.int32)
    rep, cursor = [], 0.0
    for i, b in enumerate(bs):
        prev = bs[i - 1]['text'] if i else None
        nxt = bs[i + 1]['text'] if i + 1 < len(bs) else None
        ov = json.load(open(work / 'override.json', encoding='utf-8')) if (work / 'override.json').exists() else {}
        mp3 = synth(ov.get(str(i), b['text']), prev, nxt, work)
        raw = pcm(mp3); dur = len(raw) / 4 / RATE
        nstart = bs[i + 1]['start'] if i + 1 < len(bs) else seconds
        start = max(b['start'], cursor + 0.12)          # never overlap the previous line; small drift allowed
        tempo = 1.0
        if start + dur > nstart + 0.35:                 # would push the next line late by > 0.35 s: speed up a little
            tempo = min(MAXTEMPO, dur / max(0.3, nstart + 0.35 - start))
            if tempo > 1.001: raw = pcm(mp3, tempo); dur = len(raw) / 4 / RATE
        x = np.frombuffer(raw, np.int16).reshape(-1, 2).astype(np.int32)
        p = int(start * RATE); q = min(len(track), p + len(x))
        track[p:q] += x[:q - p]
        cursor = start + dur
        rep.append({'i': i, 'cue': round(b['start'], 2), 'start': round(start, 2), 'late': round(start - b['start'], 2), 'dur': round(dur, 2),
                    'tempo': round(tempo, 3), 'over': round(cursor - nstart, 2), 'text': ov.get(str(i), b['text'])})
    track = np.clip(track[:int(seconds * RATE)], -32768, 32767).astype(np.int16)
    import wave
    with wave.open(str(work / 'voice-en.wav'), 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(track.tobytes())
    json.dump(rep, open(work / 'report.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bad = [r for r in rep if r['late'] > 0.6 or r['over'] > 0.6]
    print(json.dumps({'blocks': len(rep), 'sped': sum(r['tempo'] > 1 for r in rep), 'overruns': [(r['i'], r['cue'], r['late'], r['over'], r['text'][:50]) for r in bad]}, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
