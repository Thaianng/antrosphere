"""Mix an English voice track with Cosmic Drift exactly as the original film's tools/mix.py did (voice -17, music -22.5,
same loop points and sidechain duck), master to -14 LUFS / -1 dBTP, and mux on the original picture.
Usage: python scripts/dub_mix_en.py <voice-en.wav> <original.mp4> <seconds> <out-prefix> [--preview]"""
import json, re, subprocess, sys

MUSIC = 'C:/space_web/Cosmic_Drift_2026-10-26T075526.wav'


def run(*a):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', *map(str, a)], check=True, capture_output=True, text=True).stderr


def lufs(path):
    err = run('-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-')
    tail = err[err.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+) LUFS', tail)[1]), float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', tail)[1])


voice, pic, seconds, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
v, _ = lufs(voice); m, _ = lufs(MUSIC)
A, B, END, XF = 40.0, 100.0, 120.0, 0.05
k = max(0, int(-(-(seconds - END) // (B - A))))
parts = [(0, B)] + [(A, B)] * k + [(B, END)] if seconds > END else [(0, END)]
total = sum(b - a for a, b in parts) - XF * (len(parts) - 1)
chains = ''.join(f'[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS[p{i}];' for i, (a, b) in enumerate(parts))
join = '[p0]'
for i in range(1, len(parts)):
    chains += f'{join}[p{i}]acrossfade=d={XF}:c1=qsin:c2=qsin[j{i}];'; join = f'[j{i}]'
loop = chains + f'{join}atrim=start={max(0, total - seconds):.3f},asetpts=PTS-STARTPTS[bed];'
graph = (loop + f'[0:a]volume={-17 - v:.2f}dB,apad,atrim=0:{seconds},asplit[v][key];'
         f'[bed]volume={-22.5 - m:.2f}dB,afade=t=in:d=1.2,afade=t=out:st={seconds - 1.5}:d=1.5[m];'
         '[m][key]sidechaincompress=threshold=0.05:ratio=3:attack=40:release=500:knee=2.5:detection=rms[duck];'
         '[v][duck]amix=inputs=2:normalize=0[mix]')
pre = out + '-pre.wav'
run('-y', '-i', voice, '-i', MUSIC, '-filter_complex', graph, '-map', '[mix]', '-ar', 48000, pre)
i, _ = lufs(pre)
master = out + '.wav'
run('-y', '-i', pre, '-af', f'volume={-14 - i:.2f}dB,alimiter=limit=0.84:level=false:attack=5:release=60', '-ar', 48000, master)
if '--preview' in sys.argv:
    run('-y', '-i', pic, '-i', master, '-map', '0:v', '-map', '1:a', '-t', float(sys.argv[sys.argv.index('--preview') + 1]), '-c:v', 'libx264', '-crf', '20', '-preset', 'fast',
        '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out + '.mp4')
else:
    run('-y', '-i', pic, '-i', master, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out + '.mp4')
    run('-y', '-i', master, '-c:a', 'aac', '-b:a', '256k', out + '-audio.m4a')
fi, fp = lufs(out + '.mp4')
print(json.dumps({'voiceLUFS': v, 'finalLUFS': fi, 'finalPeak': fp, 'out': out + '.mp4'}))
