#!/usr/bin/env python3
"""Insert original archival voices (phóng sự) into a finished film without re-rendering it.

    python lib3d/post/archive_insert.py videos/CDKG/CDKG-01            # reads <ep>/archive.json
    python lib3d/post/archive_insert.py videos/CDKG/CDKG-01 --preview  # also cut ±6 s around each insert -> out/arch_preview_<i>.mp4

The film is split at each insert point (old film time, chosen in a pause between sentences, from scene-words.json).
An optional `replace` range [t0, t1] of the old film (a Vietnamese paraphrase of the same quote) is dropped.
Inserted: `pre` s of silence, the clip, `post` s of silence. Picture for the insert: the archive film itself
(`video` + `vss`, synced with the audio), a still (`image`) or the film's frame at the cut held with a slow push-in
(`hold`), plus a "TƯ LIỆU GỐC" label and burned Vietnamese subtitles. Everything after shifts by the net length.

Audio: voice (+ optional SFX bed) are cut/padded the same way; each clip is cleaned (high-pass, light denoise) and
levelled to the voice level; the Cosmic Drift bed is re-mixed with the same ducking as tools/mix.py and is FULLY
MUTED while a clip plays (fade out 0.5 s before, back 0.6 s after), as the user asked on 06/12/2026.
Captions (.srt) shift too, with the subtitle lines added. The old outputs are kept once as *-v1.*.

archive.json:
  {"ep": "CDKG-01", "label_font": ..., "inserts": [
     {"at": 430.85, "clip": "../_archive_audio/CDKG-01/clips/01A_….wav", "pre": 0.4, "post": 0.5,
      "replace": null, "video": "../_archive_audio/CDKG-01/universal_….mp4", "vss": 25.0,
      "label": "Universal Newsreel · 9/12/1957",
      "subs": [[0.0, 3.4, "Chuyện vừa xảy ra…"], [3.4, 7.6, "…"]]}]}
`subs` times are relative to the clip start."""
import json, os, re, shutil, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SR = 48000; FPS = 24; W, H = 1920, 1080
ROOT = 'C:/space_web'
FONT = f'{ROOT}/videos/SAO-THO/TT-09/assets/fonts/SpaceGrotesk.ttf'
MUSIC = f'{ROOT}/Cosmic_Drift_2026-10-26T075526.wav'


def ff(*a, capture=False):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-v', 'error', '-y', *map(str, a)], check=True,
                       capture_output=True)
    return r


def load(path, ss=None, t=None):
    a = (['-ss', f'{ss}'] if ss is not None else []) + ['-i', path] + (['-t', f'{t}'] if t is not None else [])
    r = subprocess.run(['ffmpeg', '-v', 'error', *a, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], check=True, capture_output=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def save(x, path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'pcm_s24le', path],
                   input=x.astype(np.float32).tobytes(), check=True)


def lufs(path, filt='anull'):
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-i', path, '-af', f'{filt},ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    tail = err[err.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail)[1])


def font(size, weight='Bold'):
    f = ImageFont.truetype(FONT, size)
    try: f.set_variation_by_name(weight)
    except Exception: pass
    return f


def sub_png(text, path):
    """Subtitle card: up to two lines, bottom centre, soft dark box."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); f = font(50, 'Medium')
    lines = text.split('\n'); lh = 66; y0 = H - 110 - lh * len(lines)
    wmax = max(d.textlength(l, font=f) for l in lines)
    d.rounded_rectangle((W / 2 - wmax / 2 - 30, y0 - 18, W / 2 + wmax / 2 + 30, y0 + lh * len(lines) + 8), 16, fill=(0, 0, 0, 150))
    for i, l in enumerate(lines):
        x = W / 2 - d.textlength(l, font=f) / 2
        d.text((x + 2, y0 + i * lh + 3), l, font=f, fill=(0, 0, 0, 220)); d.text((x, y0 + i * lh), l, font=f, fill=(255, 255, 255, 255))
    im.save(path)


def label_png(text, path):
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f1, f2 = font(26, 'Bold'), font(26, 'Regular')
    d.rounded_rectangle((56, 50, 56 + 30 + d.textlength('TƯ LIỆU GỐC', font=f1) + 24 + d.textlength(text, font=f2) + 20, 98), 10, fill=(0, 0, 0, 140))
    d.ellipse((72, 66, 86, 80), fill=(230, 60, 50, 255))
    d.text((98, 58), 'TƯ LIỆU GỐC', font=f1, fill=(255, 255, 255, 255))
    d.text((98 + d.textlength('TƯ LIỆU GỐC', font=f1) + 24, 58), text, font=f2, fill=(210, 210, 210, 255))
    im.save(path)


class Plan:
    def __init__(self, ep, cfg, end):
        self.ev = []
        for k, e in enumerate(sorted(cfg['inserts'], key=lambda e: e['at'])):
            clip = os.path.normpath(os.path.join(ep, e['clip']))
            n = len(load(clip))
            rem = (e['replace'][1] - e['replace'][0]) if e.get('replace') else 0.0
            at = e['replace'][0] if e.get('replace') else e['at']
            pre, post = e.get('pre', 0.4), e.get('post', 0.5)
            self.ev.append(dict(e, k=k, clipf=clip, clen=n / SR, at=at, rem=rem, pre=pre, post=post, dur=pre + n / SR + post))
        self.seq = []; cur = 0.0  # ('keep', a, b) | ('ins', ev)
        for e in self.ev:
            self.seq.append(('keep', cur, e['at'])); self.seq.append(('ins', e)); cur = e['at'] + e['rem']
        self.seq.append(('keep', cur, end))
        t = 0.0
        for s in self.seq:
            if s[0] == 'ins': s[1]['new0'] = t; t += s[1]['dur']
            else: t += s[2] - s[1]
        self.total = t

    def map(self, x):
        """old film time -> new film time (None inside a dropped range)."""
        t = 0.0
        for s in self.seq:
            if s[0] == 'ins': t += s[1]['dur']; continue
            a, b = s[1], s[2]
            if a <= x < b or (x == b and s is self.seq[-1]): return t + x - a
            t += b - a
        return None


def build_audio(ep, plan, src):
    x = load(src); out = []
    for s in plan.seq:
        if s[0] == 'ins': out.append(np.zeros(int(round(s[1]['dur'] * SR)), np.float32))
        else: out.append(x[int(round(s[1] * SR)):int(round(s[2] * SR))])
    return np.concatenate(out)


def clip_track(ep, plan, voice_lufs, tmp):
    tr = np.zeros(int(round(plan.total * SR)) + SR, np.float32)
    for e in plan.ev:
        c = os.path.join(tmp, f'clip{e["k"]}.wav')
        ff('-i', e['clipf'], '-af', 'highpass=f=90,lowpass=f=9000,afftdn=nr=10:nf=-30', '-ar', SR, '-ac', 1, c)
        g = 10 ** ((voice_lufs - lufs(c)) / 20)
        y = load(c) * g; n = len(y); r = int(0.015 * SR)
        y[:r] *= np.linspace(0, 1, r); y[-r:] *= np.linspace(1, 0, r)
        i0 = int(round((e['new0'] + e['pre']) * SR)); tr[i0:i0 + n] += y
    return tr[:int(round(plan.total * SR))]


def mix(ep, plan, voice, sfx, clips, tmp, out_wav):
    cfg = json.load(open(f'{ROOT}/content-plan/audio-defaults.json', encoding='utf-8'))['mixStartingPoint']; dk = cfg['ducking']
    vpath, cpath = os.path.join(tmp, 'voice.wav'), os.path.join(tmp, 'clips.wav'); save(voice, vpath); save(clips, cpath)
    v, m = lufs(vpath), lufs(MUSIC); seconds = plan.total
    A, B, END, XF = 40.0, 100.0, 120.0, 0.05
    k = max(0, int(-(-(seconds - END) // (B - A))))
    parts = [(0, B)] + [(A, B)] * k + [(B, END)] if seconds > END else [(0, END)]
    total = sum(b - a for a, b in parts) - XF * (len(parts) - 1)
    g = ''.join(f'[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS[p{i}];' for i, (a, b) in enumerate(parts)); j = '[p0]'
    for i in range(1, len(parts)):
        g += f'{j}[p{i}]acrossfade=d={XF}:c1=qsin:c2=qsin[j{i}];'; j = f'[j{i}]'
    g += f'{j}atrim=start={max(0, total - seconds):.3f},asetpts=PTS-STARTPTS[bed];'
    la = dk.get('lookaheadMs', 0) / 1000
    key = f'[key]atrim=start={la},asetpts=PTS-STARTPTS,apad=pad_dur={la}[k];' if la else '[key]anull[k];'
    wins = [(e['new0'] + e['pre'], e['new0'] + e['pre'] + e['clen']) for e in plan.ev]
    expr = '1'
    for s, e in wins:  # 1 outside, 0 inside, 0.5 s ramp down before, 0.6 s ramp up after
        expr = f'min({expr},clip(max(({s:.3f}-t)/0.5,(t-{e:.3f})/0.6),0,1))'
    voff = cfg['voiceIntegratedLUFS'] - v
    g += (f'[0:a]volume={voff:.2f}dB,asplit[v][key];' + key +
          f'[bed]volume={cfg["musicBeforeDuckingIntegratedLUFS"] - m:.2f}dB,afade=t=in:d=1.2,afade=t=out:st={seconds - 1.5}:d=1.5[m];'
          f'[m][k]sidechaincompress=threshold={dk["threshold"]}:ratio={dk["ratio"]}:attack={dk["attackMs"]}:release={dk["releaseMs"]}:knee={dk["knee"]}:detection={dk["detection"]}[d0];'
          f"[d0]volume='{expr}':eval=frame[duck];[2:a]volume={voff:.2f}dB[c];")
    ins = ['-i', vpath, '-i', MUSIC, '-i', cpath]; n = 3
    if sfx is not None:
        spath = os.path.join(tmp, 'sfx.wav'); save(sfx, spath); ins += ['-i', spath]
        g += f'[3:a]volume={voff - 4:.2f}dB[fx];[v][duck][c][fx]amix=inputs=4:normalize=0[mix]'
    else:
        g += '[v][duck][c]amix=inputs=3:normalize=0[mix]'
    pre = os.path.join(tmp, 'mix-pre.wav')
    ff(*ins, '-filter_complex', g, '-map', '[mix]', '-ar', SR, pre)
    gain = -14 - lufs(pre)
    for _ in range(3):  # the limiter eats loudness on peaky archive clips: correct the static gain until −14 ± 0.2
        ff('-i', pre, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:level=false:attack=5:release=60', '-ar', SR, out_wav)
        err = -14 - lufs(out_wav)
        if abs(err) < 0.2: break
        gain += err


def insert_video(ep, e, pic, tmp, path):
    d = e['dur']; lab = os.path.join(tmp, f'lab{e["k"]}.png'); label_png(e.get('label', ''), lab)
    subs = []
    for j, (a, b, text) in enumerate(e.get('subs', [])):
        p = os.path.join(tmp, f'sub{e["k"]}_{j}.png'); sub_png(text, p); subs.append((e['pre'] + a, e['pre'] + b, p))
    if e.get('video'):
        src = os.path.normpath(os.path.join(ep, e['video'])); ss = e['vss'] - e['pre']
        base = (f'[0:v]split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=30,eq=brightness=-0.25[bg];'
                f'[b]scale=-2:{H},eq=contrast=1.05[fg];[bg][fg]overlay=(W-w)/2:0,fps={FPS},format=yuv420p[base]')
        inp = ['-ss', f'{max(0, ss):.3f}', '-t', f'{d:.3f}', '-i', src]
    else:
        still = os.path.join(tmp, f'still{e["k"]}.png')
        if e.get('image'):  # cover-crop the photo to 16:9 (no stretching)
            im = Image.open(os.path.normpath(os.path.join(ep, e['image']))).convert('RGB'); s = max(W / im.width, H / im.height)
            im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
            x, y = (im.width - W) // 2, (im.height - H) // 2; im.crop((x, y, x + W, y + H)).save(still)
        else: ff('-ss', f'{max(0, e["at"] - 1 / FPS):.3f}', '-i', pic, '-frames:v', 1, still)
        n = int(round(d * FPS))
        base = (f'[0:v]scale={W * 2}:{H * 2},zoompan=z=\'1+0.04*on/{n}\':x=\'iw/2-(iw/zoom/2)\':y=\'ih/2-(ih/zoom/2)\':d={n}:s={W}x{H}:fps={FPS},'
                f'eq=brightness=-0.12:saturation=0.8,format=yuv420p[base]')
        inp = ['-loop', '1', '-t', f'{d:.3f}', '-i', still]
    g = base; cur = '[base]'; ins = inp + ['-i', lab]
    g += f';{cur}[1:v]overlay=0:0:enable=\'between(t,0,{d - 0.05:.3f})\'[l]'; cur = '[l]'
    for j, (a, b, p) in enumerate(subs):
        ins += ['-i', p]; g += f';{cur}[{j + 2}:v]overlay=0:0:enable=\'between(t,{a:.3f},{b:.3f})\'[s{j}]'; cur = f'[s{j}]'
    g += f';{cur}fade=t=in:d=0.25,fade=t=out:st={d - 0.25:.3f}:d=0.25[o]'
    ff(*ins, '-filter_complex', g, '-map', '[o]', '-t', f'{d:.3f}', '-r', FPS, '-c:v', 'libx264', '-crf', 17, '-preset', 'medium', '-pix_fmt', 'yuv420p', path)


def picture(ep, plan, pic, tmp, out, only=None):
    parts = []
    for i, s in enumerate(plan.seq):
        p = os.path.join(tmp, f'seg{i:02d}.mp4')
        if s[0] == 'ins':
            if only is None or s[1]['k'] in only: insert_video(ep, s[1], pic, tmp, p); parts.append(p)
        elif s[2] - s[1] > 1 / FPS and only is None:
            ff('-ss', f'{s[1]:.4f}', '-i', pic, '-t', f'{s[2] - s[1]:.4f}', '-an', '-r', FPS, '-c:v', 'libx264', '-crf', 17,
               '-preset', 'medium', '-pix_fmt', 'yuv420p', p); parts.append(p)
    lst = os.path.join(tmp, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    ff('-f', 'concat', '-safe', 0, '-i', lst, '-c', 'copy', out)


def srt(path, plan, out):
    def ts(x): h, r = divmod(x, 3600); m, s = divmod(r, 60); return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)) % 1000:03d}'
    def pt(s): h, m, r = s.split(':'); sec, ms = r.split(','); return int(h) * 3600 + int(m) * 60 + int(sec) + int(ms) / 1000
    cues = []
    for blk in open(path, encoding='utf-8').read().strip().split('\n\n'):
        ln = blk.strip().split('\n'); a, b = ln[1].split(' --> '); na, nb = plan.map(pt(a)), plan.map(pt(b) - 0.001)
        if na is None or nb is None: continue
        cues.append((na, nb, '\n'.join(ln[2:])))
    for e in plan.ev:
        for a, b, text in e.get('subs', []):
            cues.append((e['new0'] + e['pre'] + a, e['new0'] + e['pre'] + b, text))
    cues.sort()
    open(out, 'w', encoding='utf-8').write('\n\n'.join(f'{i + 1}\n{ts(a)} --> {ts(b)}\n{t}' for i, (a, b, t) in enumerate(cues)) + '\n')


def main():
    ep = os.path.abspath(sys.argv[1]).replace('\\', '/'); preview = '--preview' in sys.argv
    cfg = json.load(open(f'{ep}/archive.json', encoding='utf-8')); name = cfg['ep']
    out = f'{ep}/out'; tmp = f'{out}/_arch'; os.makedirs(tmp, exist_ok=True)
    for f in (f'{name}.mp4', f'{name}.srt', 'picture.mp4'):  # keep the pre-archive versions once
        a, b = f'{out}/{f}', f'{out}/' + f.replace('.', '-v1.', 1)
        if os.path.exists(a) and not os.path.exists(b): shutil.copy2(a, b)
    pic = f'{out}/picture-v1.mp4'
    end = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', pic]))
    plan = Plan(ep, cfg, end)
    voice = build_audio(ep, plan, f'{ep}/assets/audio/voice.wav')
    sfx = build_audio(ep, plan, f'{out}/sfx_bed.wav') if os.path.exists(f'{out}/sfx_bed.wav') else None
    cfg_a = json.load(open(f'{ROOT}/content-plan/audio-defaults.json', encoding='utf-8'))['mixStartingPoint']
    clips = clip_track(ep, plan, cfg_a['voiceIntegratedLUFS'], tmp)
    n = int(round(plan.total * SR)); voice, clips = np.pad(voice, (0, max(0, n - len(voice))))[:n], clips[:n]
    if sfx is not None: sfx = np.pad(sfx, (0, max(0, n - len(sfx))))[:n]
    mixw = f'{out}/mix-arch.wav'; mix(ep, plan, voice, sfx, clips, tmp, mixw)
    pnew = f'{out}/picture-arch.mp4'; picture(ep, plan, pic, tmp, pnew)
    final = f'{out}/{name}.mp4'
    ff('-i', pnew, '-i', mixw, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', final)
    srt(f'{out}/{name}-v1.srt', plan, f'{out}/{name}.srt')
    if preview:
        for e in plan.ev:
            a = max(0, e['new0'] - 6); d = e['dur'] + 12
            ff('-ss', f'{a:.3f}', '-i', final, '-t', f'{d:.3f}', '-c:v', 'libx264', '-crf', 20, '-c:a', 'aac', f'{out}/arch_preview_{e["k"]}.mp4')
    shift = [{'k': e['k'], 'old_at': e['at'], 'new_start': round(e['new0'], 2), 'dur': round(e['dur'], 2), 'net': round(e['dur'] - e['rem'], 2)} for e in plan.ev]
    json.dump({'total': plan.total, 'inserts': shift}, open(f'{out}/archive-map.json', 'w'), indent=1)
    print(json.dumps({'final': final, 'total': round(plan.total, 2), 'inserts': shift, 'LUFS': lufs(final)}, ensure_ascii=False))


if __name__ == '__main__':
    main()
