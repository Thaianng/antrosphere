#!/usr/bin/env python3
"""Old-TV look for historical scenes: black & white, grain, scanlines, flicker, gate weave, a slow rolling bar,
rounded CRT mask, and an optional burst of static ("xẹt xẹt") at the start (+ a matching static SFX wav).

    python scripts/vintage_tv.py in.mp4 out.mp4 [--static 0.5] [--strength 1.0] [--no-crt] [--sfx out_static.wav]
    python scripts/vintage_tv.py photo.jpg out.mp4 --dur 6 [--kenburns]        # still image -> clip

The video keeps the input size/fps and has no audio; the static SFX (if asked) is a separate wav for the mixer,
starting at 0 s, so place it where the clip starts. Physics/explainer scenes stay in colour: use this only on
archival material and reconstructions of past events."""
import argparse, os, subprocess, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def probe(f):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate',
                                   '-show_entries', 'format=duration', '-of', 'default=nw=1', f], text=True)
    d = dict(l.split('=', 1) for l in out.split())
    n, m = d['r_frame_rate'].split('/')
    return int(d['width']), int(d['height']), float(n) / float(m), float(d.get('duration', 0) or 0)

def overlays(W, H, tmp, crt):
    # scanlines (multiply): every 3rd row darker
    a = np.full((H, W), 255, np.uint8); a[::3] = 200; a[1::3] = 235
    Image.fromarray(a).convert('RGB').save(os.path.join(tmp, 'scan.png'))
    # rolling bar (screen): soft bright band
    hb = H // 5; g = (np.exp(-((np.arange(hb) - hb / 2) / (hb / 5)) ** 2) * 38).astype(np.uint8)
    Image.fromarray(np.repeat(g[:, None], W, 1)).convert('RGB').save(os.path.join(tmp, 'bar.png'))
    # CRT mask: rounded rectangle + vignette, black outside
    m = Image.new('L', (W, H), 0); r = int(H * 0.07); pad = int(H * 0.025)
    ImageDraw.Draw(m).rounded_rectangle([pad, pad, W - pad, H - pad], r, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(H * 0.006))
    yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.38 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) ** 1.4
    mm = (np.asarray(m, np.float32) / 255 * np.clip(v, 0, 1) * 255) if crt else (np.clip(v, 0, 1) * 255)
    Image.fromarray(mm.astype(np.uint8)).convert('RGB').save(os.path.join(tmp, 'mask.png'))
    return hb

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--static', type=float, default=0.5, help='seconds of static at the start (0 = none)')
    ap.add_argument('--strength', type=float, default=1.0)
    ap.add_argument('--gamma', type=float, default=1.0, help='lift shadows before the TV contrast (dark night/forest footage: 1.4-1.8)')
    ap.add_argument('--no-crt', action='store_true')
    ap.add_argument('--sfx', help='write a static-noise wav matching the burst')
    ap.add_argument('--dur', type=float, default=6.0, help='clip length for a still image')
    ap.add_argument('--kenburns', action='store_true', help='slow push-in on a still image')
    ap.add_argument('--size', default='1920x1080')
    a = ap.parse_args()
    still = a.src.lower().endswith(('.jpg', '.jpeg', '.png', '.webp', '.tif'))
    tmp = tempfile.mkdtemp(prefix='vtv-')
    if still:
        W, H = map(int, a.size.split('x')); fps, dur = 24.0, a.dur
        z = "zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=%dx%d:fps=24" % (W, H) if a.kenburns else f'fps=24'
        src_chain = f"[0:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,{z},trim=duration={dur},setpts=PTS-STARTPTS"
        inp = ['-loop', '1', '-i', a.src]
    else:
        W, H, fps, dur = probe(a.src); src_chain = '[0:v]setpts=PTS-STARTPTS'; inp = ['-i', a.src]
    hb = overlays(W, H, tmp, not a.no_crt); k = a.strength; S = a.static
    grain = int(14 * k)
    # weave: crop a few px with slow sinusoids, scale back; flicker on brightness; soft TV blur
    look = (f"{src_chain},format=yuv420p,hue=s=0,eq=gamma={a.gamma}:contrast={1 + 0.18 * k}:brightness='{0.025 * k}*sin(2*PI*t*7.3)+{0.015 * k}*sin(2*PI*t*13.1)':eval=frame,"
            f"crop=w=iw-12:h=ih-12:x='6+{3 * k}*sin(2*PI*t*1.7)':y='6+{2 * k}*sin(2*PI*t*2.9)',scale={W}:{H},gblur=sigma={0.7 * k},"
            f"noise=alls={grain}:allf=t,format=gbrp[v0]")
    chain = [look,
             f"[1:v]loop=-1:1:0,trim=duration={dur},fps={fps},format=gbrp[scan]",
             f"[v0][scan]blend=all_mode=multiply[v1]",
             f"[2:v]loop=-1:1:0,trim=duration={dur},fps={fps},format=gbrp[bar]",
             f"color=black:s={W}x{H}:r={fps}:d={dur},format=gbrp[blk]",
             f"[blk][bar]overlay=x=0:y='mod(t*{H * 0.11},{H + hb})-{hb}'[barf]",
             f"[v1][barf]blend=all_mode=screen[v2]",
             f"[3:v]loop=-1:1:0,trim=duration={dur},fps={fps},format=gbrp[mask]",
             f"[v2]null[v3]"]
    if S > 0:   # static burst: full noise + horizontal tearing, crossfading into the picture over 0.3 s
        chain[1] = chain[1].replace('[scan]', ',split[scan][scan2]')
        # snow (fine noise) + horizontal streaks (noise stretched sideways) with tearing, high contrast
        chain += [f"color=gray:s={W}x{H}:r={fps}:d={dur},noise=alls=100:allf=t+u,format=gray[sn]",
                  f"color=gray:s=24x{H // 3}:r={fps}:d={dur},noise=alls=100:allf=t+u,format=gray,scale={W}:{H}:flags=bilinear[sk]",
                  f"[sn][sk]blend=all_expr='A*0.6+B*0.4',eq=contrast=1.9,"
                  f"crop=w=iw*0.8:h=ih:x='iw*0.1+iw*0.08*sin(2*PI*t*23)':y=0,scale={W}:{H},format=gbrp[st0]",
                  f"[st0][scan2]blend=all_mode=multiply[st]",
                  f"[v3][st]blend=all_expr='A+(B-A)*clip(({S}+0.3-T)/0.3\\,0\\,1)'[v4]",
                  "[v4][mask]blend=all_mode=multiply,format=yuv420p[v]"]
    else:
        chain += ["[v3][mask]blend=all_mode=multiply,format=yuv420p[v]"]
    cmd = ['ffmpeg', '-v', 'error', '-y', *inp, '-i', os.path.join(tmp, 'scan.png'), '-i', os.path.join(tmp, 'bar.png'), '-i', os.path.join(tmp, 'mask.png'),
           '-filter_complex', ';'.join(chain), '-map', '[v]', '-t', str(dur), '-r', str(fps), '-c:v', 'libx264', '-crf', '17', '-pix_fmt', 'yuv420p', a.out]
    subprocess.check_call(cmd)
    if a.sfx and S > 0:   # band-limited hiss with crackle, decaying as the picture comes in
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'anoisesrc=d={S + 0.4}:c=white:a=0.5:r=48000',
                               '-af', f'highpass=f=900,lowpass=f=7000,tremolo=f=31:d=0.6,afade=t=out:st={S}:d=0.4,volume=-6dB', '-ac', '2', a.sfx])
    print(a.out)

if __name__ == '__main__':
    main()
