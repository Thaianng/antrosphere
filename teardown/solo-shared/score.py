"""Score for the Solar Orbiter teardown film: the teardown bed in A (warm, bright, a little tense for the heat), and the
mission as sound. The telephoto Sun: a deep, slow roar of plasma (filtered noise) that swells to perihelion. The parts
tour rides the bed with soft ticks; the shield pulled apart: three soft thuds; the thermal view: a rising shimmer.
Metis: a servo whine that fails, a click where the door sticks, a long held note while the craft waits, a release when
it opens at 0.9 AU. Venus: a rush swelling to closest approach. The poles: a slow rising arpeggio, one note per flyby
that tilts the orbit.

    python run_sfx.py <repo>/teardown/solo-shared/score.py

Every time comes from solo-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../solo-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "solo-score.wav")
TARGET_LUFS = -14.0
SEED = 2020
SR = 48000

CHORDS = chords("Amaj9:A1 E2 G#2 B2 C#3/A0", "F#m9:F#1 C#2 E2 G#2 A2/F#0", "Dmaj7#11:D2 A2 C#3 G#3/D1", "E6sus:E2 A2 B2 C#3 F#3/E1")
MOTIF = [(0.5, hz("C#6")), (1.5, hz("E6")), (2.5, hz("B5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def tone(dur, f_at, level_at):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for k in range(n):
        t = k / SR
        ph += 2 * math.pi * f_at(t) / SR
        out[k] = level_at(t) * (math.sin(ph) + 0.3 * math.sin(2 * ph))
    return out


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 76, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.55, keys_lp=3200)
    # the bed enters after the Sun's opening roar
    s0 = int(ev["side"] * SR)
    for sig in (left, right, low, drums):
        for k in range(min(len(sig), s0)):
            sig[k] *= (k / s0) ** 2
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.025)

    # the Sun: a deep roar swelling to perihelion, then gone into the studio
    L = ev["studio"]
    p = ev["peri"]
    mix.put(0, rush(L, lambda x: min(1, x / 1.2) * (0.35 + 0.5 * max(0.0, 1 - abs(x - p) / 6.0)) * min(1, (L - x) / 0.6), 110, 0.35, 30), 0.09)
    mix.put(0, hiss(L, 2400, 1.0), 0.006)
    mix.put(p, blip(hz("A5"), 0.7, 0.2), 0.04)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour: soft ticks; the shield apart: three soft thuds; thermal: a shimmer
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["metisStart"]:
            mix.put(t, blip(hz("E6"), 0.08, 0.04), 0.02)
    for i in range(3):
        mix.put(ev["exploded"] + 0.15 + 0.22 * i, thud(70 - 8 * i, 0.12, 0.5), 0.04)
    mix.put(ev["thermal"], riser(1.6, 400, 3200), 0.025)
    mix.put(ev["metisStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # Metis: the door's motor tries and fails; sticks with a click; a long wait; opens
    f = ev["fail"]
    mix.put(f, tone(0.9, lambda t: 520 + 80 * math.sin(t * 9), lambda t: min(1, t / 0.05) * max(0.0, 1 - t / 0.9)), 0.012)
    mix.put(f + 0.9, click(1800, 0.03), 0.04)
    s = ev["stuck"]
    mix.put(s, tone(0.35, lambda t: 600 - 200 * t, lambda t: max(0.0, 1 - t / 0.35)), 0.012)
    mix.put(s + 0.35, click(), 0.06)
    mix.put(s + 0.4, thud(90, 0.08, 0.3), 0.04)
    L = ev["reopen"] - s
    mix.put(s + 0.5, tone(L - 0.5, lambda t: hz("E3"), lambda t: 0.6 * min(1, t / 1.0) * min(1, (L - 0.5 - t) / 0.4)), 0.012)
    r = ev["reopen"]
    mix.put(r, tone(1.2, lambda t: 440 + 300 * t, lambda t: min(1, t / 0.05) * max(0.0, 1 - t / 1.2)), 0.012)
    mix.put(r + 1.2, chime([hz("A5"), hz("C#6"), hz("E6")], 1.8, 0.7), 0.05)
    mix.put(ev["venusStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # Venus: a rush to closest approach
    L = ev["polesStart"] - ev["venusStart"]
    ca = ev["ca"] - ev["venusStart"]
    mix.put(ev["venusStart"], rush(L, lambda x: 0.12 + 0.6 * max(0.0, 1 - abs(x - ca) / 4.5) ** 2, 220, 0.45, 32), 0.08)
    mix.put(ev["ca"], blip(hz("A5"), 0.5, 0.16), 0.05)
    mix.put(ev["polesStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the poles: one rising note per tilting flyby, a held chord at the end
    for t, n in ((ev["v4"], "A5"), (ev["v5"], "C#6"), (ev["v7"], "E6")):
        mix.put(t, blip(hz(n), 0.9, 0.3), 0.05)
    mix.put(ev["v7"] + 1.2, chime([hz("A5"), hz("C#6"), hz("E6"), hz("G#6")], 4.0, 1.0), 0.06)
    mix.put(ev["polesStart"], rumble(D - ev["polesStart"], lambda t: 55.0, 1.0), 0.035)
