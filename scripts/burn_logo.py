#!/usr/bin/env python3
"""Burn the channel logo into a finished video without re-rendering it; audio is copied.

Usage: python scripts/burn_logo.py <in.mp4> <out.mp4>
Vertical video: top left, clear of the right button column and the bottom of the frame. Landscape: bottom right.
Long YouTube films stay clean: they get the channel watermark instead (scripts/channel_branding.py).
"""
import json, subprocess, sys
from pathlib import Path

LOGO = Path(__file__).resolve().parents[1] / 'brand/logo.png'


def main(src, dst):
    probe = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'json', src], check=True, capture_output=True, text=True)
    s = json.loads(probe.stdout)['streams'][0]
    w, h = s['width'], s['height']
    size = round(min(w, h) * .075)
    margin = round(min(w, h) * .05)
    where = f'{margin}:{round(h * .05)}' if h > w else f'W-w-{margin}:H-h-{margin}'
    graph = f'[1:v]scale={size}:{size},format=rgba,colorchannelmixer=aa=0.7[l];[0:v][l]overlay={where}:format=auto,format=yuv420p[v]'
    subprocess.run(['ffmpeg', '-hide_banner', '-nostdin', '-v', 'error', '-y', '-i', src, '-i', str(LOGO), '-filter_complex', graph, '-map', '[v]', '-map', '0:a?',
                    '-c:v', 'h264_nvenc', '-preset', 'p7', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-c:a', 'copy', '-movflags', '+faststart', dst], check=True)
    print('wrote', dst)


if __name__ == '__main__':
    main(*sys.argv[1:3])
