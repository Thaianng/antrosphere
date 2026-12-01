"""Score for the Magellan teardown film: the teardown bed in D minor-ish (dark, patient: a radar mapper under clouds),
and the mission as sound. VOI: the craft falls in silent behind Venus (a low drone), the Star 48B lights with a roar
for 84 s of mission time, a click at cutoff, a bright blip when the signal comes back. The parts tour rides the bed
with soft ticks; the section: a sweep. Mapping: a radar ping per strip, softly, under the bed; three chimes as the
cycles close. Aerobraking: a long airy hiss swelling at each dip. The end: the bed thins out; a falling tone as the
voltage sinks, a long hush after the last signal.

    python run_sfx.py <repo>/teardown/magellan-shared/score.py

Every time comes from mgn-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../mgn-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "mgn-score.wav")
TARGET_LUFS = -14.0
SEED = 1990
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7#11:Bb1 F2 A2 D3 E3/Bb0", "Gm9:G1 D2 F2 A2 Bb2/G0", "A7sus:A1 E2 G2 B2 D3/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5"))]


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
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2800)
    # the bed enters at the studio, and thins away at the end
    s0 = int(ev["studio"] * SR)
    e0 = int(ev["dive"] * SR)
    e1 = int(ev["lastSignal"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 1.0
            if k < s0:
                g = 0.25 * (k / s0) ** 2
            elif k > e0:
                g = max(0.0, 1 - (k - e0) / max(1, e1 + int(1.5 * SR) - e0)) ** 1.5
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # VOI: a low drone behind Venus; the Star 48B's roar from ignition to cutoff; the signal back
    L = ev["studio"]
    mix.put(0, rumble(L, lambda t: 42.0, 1.0), 0.03)
    mix.put(ev["los"], click(900, 0.03), 0.03)
    ig, cut = ev["ign"], ev["cut"]
    mix.put(ig - 0.05, thud(55, 0.25, 0.8), 0.06)
    mix.put(ig, rush(cut - ig, lambda x: min(1, x / 0.15) * (0.75 + 0.1 * math.sin(x * 7)) * min(1, (cut - ig - x) / 0.12), 180, 0.4, 34), 0.1)
    mix.put(cut, click(1400, 0.04), 0.05)
    mix.put(ev["aos"], blip(hz("A5"), 0.6, 0.18), 0.05)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour; the section sweep
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["mapStart"]:
            mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
    mix.put(ev["section"], riser(1.4, 300, 2600), 0.022)
    mix.put(ev["mapStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # mapping: radar pings while the strips paint, three chimes for the three cycles
    t = ev["globe"]
    while t < ev["aeroStart"] - 0.5:
        mix.put(t, blip(hz("A6"), 0.05, 0.12), 0.008)
        t += 0.5
    for e, notes in (("c1", ("D5", "F5", "A5")), ("c2", ("F5", "A5", "C6")), ("c3", ("A5", "C6", "E6"))):
        mix.put(ev[e], chime([hz(n) for n in notes], 1.8, 0.7), 0.045)
    mix.put(ev["aeroStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # aerobraking: an airy hiss swelling through the 70 days
    a0, a1 = ev["aeroIn"], ev["aeroEnd"]
    L = a1 - a0
    mix.put(a0, rush(L, lambda x: min(1, x / 0.8) * (0.25 + 0.35 * (0.5 + 0.5 * math.sin(x * 5.0)) ** 3) * min(1, (L - x) / 0.6), 900, 0.6, 46), 0.05)
    mix.put(a1, chime([hz("D5"), hz("A5"), hz("D6")], 1.6, 0.6), 0.04)
    mix.put(ev["endStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the end: a falling tone as the craft dives, then a hush after the last signal
    d, ls = ev["dive"], ev["lastSignal"]
    L = ls - d
    mix.put(d, tone(L, lambda t: hz("A4") * (1 - 0.35 * t / L), lambda t: 0.5 * min(1, t / 0.6) * min(1, (L - t) / 0.2)), 0.01)
    mix.put(d, hiss(L, 1800, 1.0), 0.008)
    mix.put(ls, blip(hz("D5"), 2.5, 0.4), 0.04)
    mix.put(ls + 0.6, rumble(D - ls - 0.6, lambda t: 38.0, 1.0), 0.015)
