"""Score for the Hubble teardown film: the teardown bed in E major-ish open voicings (wonder, not threat), quiet in
orbit and fuller in the studio, and the telescope as sound. Orbit: a high airy pad, one soft glint as the camera swings
to the polished aft shroud. The light: a glassy pluck as the wavefront crosses the aperture, a chime on each mirror
(primary, secondary) and a bright one at the focus. The flaw: the same focus chime detuned and smeared (the blur),
then, at the December 1993 fix, the clean chime again. The eyelid: a low motor hum for the reaction wheels while the
telescope turns, a tick as the Sun crosses 35 deg, a soft mechanical slide for the door and a muffled clunk as it
shuts. The parts tour rides the bed with soft ticks.

    python run_sfx.py <repo>/teardown/hubble-shared/score.py

Every time comes from hst-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../hst-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "hst-score.wav")
TARGET_LUFS = -14.0
SEED = 1990
SR = 48000

CHORDS = chords("Emaj9:E1 B1 G#2 D#3 F#3/E0", "C#m9:C#1 G#1 E2 B2 D#3/C#0", "Amaj7:A0 E1 C#2 G#2 B2/A-1", "Bsus:B0 F#1 E2 A2 C#3/B-1")
MOTIF = [(0.5, hz("B5")), (1.5, hz("G#5")), (2.5, hz("F#5"))]


def tone(dur, f, level_at, detune=0.0):
    n = int(dur * SR)
    out = []
    for k in range(n):
        t = k / SR
        s = math.sin(2 * math.pi * f * t) + 0.3 * math.sin(2 * math.pi * f * 2 * t)
        if detune:
            s += 0.8 * math.sin(2 * math.pi * f * (1 + detune) * t) + 0.6 * math.sin(2 * math.pi * f * (1 - detune * 1.3) * t)
        out.append(level_at(t) * s)
    return out


def hum(dur, level_at, f0=46):
    n = int(dur * SR)
    low = rumble(dur, lambda t: f0 + 10 * level_at(t), 1.0)
    return [level_at(k / SR) * low[k] for k in range(n)]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 70, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2800)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.3 if k < s0 else min(1.0, 0.3 + 0.7 * (k - s0) / (1.5 * SR))
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.09)
    mix.put(0, drums, 0.02)

    # orbit: air, the glint on the polished shroud
    mix.put(0.0, hiss(ev["lightStart"], 5200, 1.0), 0.004)
    mix.put(ev["aft"] + 0.4, chime([hz("E6"), hz("B6")], 1.6, 0.4), 0.02)

    # the light: aperture, primary, secondary, focus
    mix.put(ev["lightStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)
    mix.put(ev["aperture"], blip(hz("E6"), 0.25, 0.2), 0.025)
    mix.put(ev["primary"], chime([hz("E5"), hz("B5")], 1.4, 0.5), 0.035)
    mix.put(ev["secondary"], chime([hz("G#5"), hz("D#6")], 1.4, 0.5), 0.035)
    mix.put(ev["focus"], chime([hz("B5"), hz("E6"), hz("G#6")], 2.2, 0.6), 0.04)

    # the flaw: the blurred focus, then the fix
    mix.put(ev["first"], tone(3.2, hz("B5"), lambda t: 0.35 * min(1, t / 0.2) * max(0.0, 1 - t / 3.2), detune=0.018), 0.02)
    mix.put(ev["fix"] - 0.15, whoosh(0.5, 3000, 800, 0.3), 0.02)
    mix.put(ev["fix"], chime([hz("B5"), hz("E6"), hz("G#6"), hz("B6")], 2.4, 0.6), 0.045)

    # the eyelid: the wheels' hum through the slew, the 35 deg tick, the door's slide, the shut
    a = ev["sunStart"]
    b = ev["stop"]
    L = b - a
    mix.put(a, hum(L, lambda t: 0.25 + 0.75 * min(1, t / 1.5) * min(1, max(0.0, (L - t) / 1.5))), 0.05)
    mix.put(ev["door35"], click(2200, 0.02), 0.05)
    mix.put(ev["door35"] + 0.05, blip(hz("E6"), 0.12, 0.05), 0.02)
    sl = ev["shut"] - ev["door35"]
    mix.put(ev["door35"] + 0.1, bandnoise(int(sl * SR), lambda k: 700, q=0.8), 0.006)
    mix.put(ev["shut"], thud(70, 0.18, 0.6), 0.07)
    mix.put(ev["shut"] + 0.01, click(900, 0.03), 0.03)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        mix.put(t, blip(hz("E6"), 0.08, 0.04), 0.02)
