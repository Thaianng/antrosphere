#!/usr/bin/env python3
"""Local voice QC with faster-whisper on the GPU (replaces ElevenLabs Scribe, no API credit).
Usage: ~/.local/venvs/whisper/bin/python tools/whisper_check.py audio.(wav|mp3) [start_s end_s]"""
import os, sys, glob
# cuBLAS/cuDNN come from the venv's nvidia-* wheels; ctranslate2 needs them on the loader path
libs = glob.glob(os.path.join(sys.prefix, 'lib/python3*/site-packages/nvidia/*/lib'))
if libs and os.environ.get('WHISPER_LIBS') != '1':
    os.environ['LD_LIBRARY_PATH'] = ':'.join(libs + [os.environ.get('LD_LIBRARY_PATH', '')])
    os.environ['WHISPER_LIBS'] = '1'
    os.execv(sys.executable, [sys.executable] + sys.argv)
import subprocess, numpy as np
from faster_whisper import WhisperModel
FFMPEG = os.path.expanduser('~/.local/share/tt-ffmpeg/usr/bin/ffmpeg')
cut = ['-ss', sys.argv[2], '-to', sys.argv[3]] if len(sys.argv) > 3 else []
raw = subprocess.run([FFMPEG, '-v', 'error', *cut, '-i', sys.argv[1], '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(raw, np.float32)  # decoded with ffmpeg: the venv's PyAV build rejects faster-whisper's open() call
model = WhisperModel('large-v3-turbo', device='cuda', compute_type='int8_float16')
segs, _ = model.transcribe(audio, language='vi', beam_size=5, vad_filter=True)
print(' '.join(s.text.strip() for s in segs))
