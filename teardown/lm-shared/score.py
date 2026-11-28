"""Score for the Apollo 11 LM "Eagle" teardown film: a quiet bed in D major at 64 bpm. There is no sound in vacuum:
the engines are heard as the crew heard them, a low rumble through the structure (the DPS through the descent, the APS
on the way up). The program alarms as the LM's two-tone master alarm (stylised); a blip at contact light, a thud at
engine stop, a resolving chime for "The Eagle has landed"; soft clicks as the parts open; at lift-off the pyros (the
circuit interrupters, the four explosive nuts, the guillotine) as a crack, then the APS; a blip at cutoff.

    python run_sfx.py <repo>/teardown/lm-shared/score.py

Every time comes from lm-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, whoosh

TIMELINE = "../lm-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "lm-score.wav")
TARGET_LUFS = -14.0
SEED = 1969
SR = 48000

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G1 D2 F#2 B2/G0", "Asus:A1 E2 A2 D3 E3/A0")
MOTIF = [(0.5, hz("F#4")), (1.5, hz("A4")), (2.5, hz("E4"))]


def through_hull(dur, level_at, centre=110, low_hz=34):
    """An engine heard through the structure: a low band of noise and a rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=0.5)
    low = rumble(dur, lambda t: low_hz + 3 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.6 * noise[k] + 0.5 * low[k]) for k in range(n)]


def tone(f, dur, level=1.0):
    n = int(dur * SR)
    out = []
    for k in range(n):
        t = k / SR
        env = min(1.0, t / 0.008) * min(1.0, (dur - t) / 0.015)
        out.append(level * env * (0.75 * math.sin(2 * math.pi * f * t) + 0.25 * math.sin(6 * math.pi * f * t)))
    return out


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 64, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2200)

    def duck(t):
        # under the engines a little, never gone
        for a, b in (tl["dps"], tl["aps"]):
            if a - 0.4 < t < b + 1.0:
                return 0.55
        return 1.0

    k = [duck(i / SR) for i in range(len(left))]
    mix.put_stereo(0, [x * g for x, g in zip(left, k)], [x * g for x, g in zip(right, k)], 0.1)
    mix.put(0, [x * g for x, g in zip(low, k)], 0.08)
    mix.put(0, drums, 0.02)

    # the descent engine, as heard in the cabin; louder as the throttle sits at FTP, softer once it throttles down
    d0, d1 = tl["dps"]
    hg = ev["highgate"] - d0

    def dps(x):
        on = min(1.0, x / 0.5) * min(1.0, max(0.0, (d1 - d0 - x) / 0.12))
        return on * (0.75 if x < hg else 0.5)

    mix.put(d0, through_hull(d1 - d0, dps), 0.09)
    mix.put(ev["pdi"], thud(70, 0.1, 0.4), 0.06)
    mix.put(ev["yaw"], whoosh(1.2, 400, 900, 0.3), 0.02)
    # the program alarms: the master alarm's two tones, three times
    for a in ev["alarms"]:
        for i in range(3):
            mix.put(a + i * 0.26, tone(hz("A5") if i % 2 == 0 else hz("E5"), 0.2), 0.035)
    mix.put(ev["highgate"], whoosh(1.4, 300, 1100, 0.35), 0.03)
    # the dust: a faint hiss under the last metres
    mix.put(ev["dust"], hiss(ev["contact"] - ev["dust"], 3400, 0.6), 0.02)
    mix.put(ev["contact"], blip(hz("D6"), 0.35, 0.12), 0.05)
    mix.put(ev["stop"], thud(55, 0.12, 0.6), 0.1)
    mix.put(ev["landed"], chime([hz("D5"), hz("F#5"), hz("A5")], 1.8, 0.9), 0.04)

    # the parts opening
    for t in tl["parts"]:
        mix.put(t, blip(hz("A5"), 0.1, 0.04), 0.03)
    for t in tl["section"] + tl["exploded"]:
        mix.put(t, whoosh(0.7, 600, 2400, 0.25), 0.03)

    # lift-off: the pyros, the APS into the blast deflector, the climb
    mix.put(ev["ignite"] - 0.02, impact(0.6), 0.09)
    mix.put(ev["ignite"], whoosh(1.0, 2400, 400, 0.4), 0.05)
    a0, a1 = tl["aps"]

    def aps(x):
        return min(1.0, x / 0.2) * (1.0 if x < 1.5 else 0.6) * min(1.0, max(0.0, (a1 - a0 - x) / 0.12))

    mix.put(a0, through_hull(a1 - a0, aps, 150, 40), 0.08)
    mix.put(ev["pitch"], whoosh(1.0, 500, 1000, 0.3), 0.02)
    mix.put(ev["cutoff"], blip(hz("D6"), 0.6, 0.2), 0.05)
    mix.put(dur - 1.2, chime([hz("D5"), hz("A5"), hz("E6")], 1.2, 0.8), 0.03)
