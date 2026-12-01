"""Score for the BepiColombo teardown film: the teardown pages' open bed (here in E, cool and patient for an eight-year
cruise), and the mission as sound. The flyby: a low rush that swells to closest approach and a blip there. The ion
engines: a thin high hum that fades with the beams. The parts tour rides the bed with soft ticks. The MTM leaving: a
soft release (a click and a sigh). The capture burn: a riser into ignition, four 22 N thrusters as a thin hiss and hum,
cut short with a falling tone (the software fault). Mio: a spring release, a rising whirr as it spins up; the final
orbits under a slow chime.

    python run_sfx.py <repo>/teardown/bepi-shared/score.py

Every time comes from bepi-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../bepi-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "bepi-score.wav")
TARGET_LUFS = -14.0
SEED = 2018
SR = 48000

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def tone(dur, f_at, level_at):
    import math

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
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.55, keys_lp=3000)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.025)

    # the flyby: a rush that swells to closest approach and dies away
    L = ev["cruise"] - ev["flyStart"]
    ca = ev["ca"]
    mix.put(0, rush(L, lambda x: 0.12 + 0.55 * max(0.0, 1 - abs(x - ca) / 5.5) ** 2, 220, 0.45, 32), 0.07)
    mix.put(ca, blip(hz("G#5"), 0.5, 0.16), 0.05)
    mix.put(ev["cruise"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the ion engines: a thin high hum, gone with the beams
    a, z = ev["cruise"], ev["ionOff"]
    L = z - a + 1.4
    mix.put(a, tone(L, lambda t: 1760 + 6 * (t % 0.5), lambda t: min(1, t / 0.4) * (1 if t < z - a else max(0.0, 1 - (t - (z - a)) / 1.2))), 0.006)
    mix.put(a, hiss(L, 6000, 1.0), 0.008)
    mix.put(z, blip(hz("E5"), 0.6, 0.18), 0.04)

    # the parts tour: a soft tick on each change
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["sepStart"]:
            mix.put(t, blip(hz("B5"), 0.08, 0.04), 0.02)
    mix.put(ev["sepStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the MTM lets go
    mix.put(ev["sep"], click(), 0.06)
    mix.put(ev["sep"], thud(55, 0.2, 0.8), 0.07)
    mix.put(ev["sep"] + 0.05, whoosh(1.6, 900, 200, 0.6), 0.03)

    # the capture burn
    a, z = tl["burn"]
    mix.put(ev["moiStart"], rush(a - ev["moiStart"], lambda x: 0.1, 200, 0.5, 34), 0.05)
    mix.put(a - 1.3, riser(1.3, 160, 2600), 0.045)
    mix.put(a, thud(48, 0.25, 1.0), 0.08)
    L = z - a
    mix.put(a, rush(L, lambda x: 0.4 * min(1, x / 0.3) * min(1, (L - x) / 0.08), 240, 0.5, 40), 0.06)
    mix.put(a, hiss(L, 3600, 1.0), 0.016)
    # the fault: cut dead, a falling tone
    mix.put(z, tone(1.4, lambda t: 880 * (1 - 0.45 * t / 1.4), lambda t: max(0.0, 1 - t / 1.4)), 0.02)
    mix.put(z + 0.1, blip(hz("C5"), 0.6, 0.18), 0.04)
    mix.put(ev["mioStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # Mio leaves, spinning up
    m = ev["mio"]
    mix.put(m, click(), 0.06)
    mix.put(m, thud(70, 0.15, 0.6), 0.05)
    L = ev["orbits"] - m
    mix.put(m, tone(L, lambda t: 220 + 260 * min(1, t / L), lambda t: 0.5 * min(1, t / 0.5) * min(1, (L - t) / 0.8)), 0.006)

    # the final orbits
    mix.put(ev["orbits"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["orbits"] + 0.8, chime([hz("E5"), hz("G#5"), hz("B5"), hz("D#6")], 3.4, 0.9), 0.06)
    mix.put(ev["orbits"], rumble(D - ev["orbits"], lambda t: 41.2, 1.0), 0.04)
