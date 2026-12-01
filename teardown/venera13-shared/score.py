"""Score for the Venera 13 teardown film: the teardown bed in D minor (darker, heavier: going down into Venus), and the
mission as sound. The separation: a soft clunk, the bus's burn as a low hiss. Entry: a roar swelling to the peak
heating, cut by the chute's pop and the hemispheres' clank. The parts tour rides the bed with soft ticks. The fall: a
deep wind that thickens toward the ground; touchdown: one heavy thud and a small bounce. On the ground: two pyro pops
(the caps), the drill's grind, the camera's scan as a fine ticking, and a held chord at 127 minutes.

    python run_sfx.py <repo>/teardown/venera13-shared/score.py

Every time comes from v13-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../v13-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "v13-score.wav")
TARGET_LUFS = -14.0
SEED = 1982
SR = 48000

CHORDS = chords("Dm9:D1 A1 F2 C3 E3/D0", "Bbmaj7:Bb0 F1 D2 A2 C3/Bb-1", "Gm9:G1 D2 F2 Bb2 A2/G0", "A7sus:A1 E2 G2 D3 E3/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def grind(dur):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: 900 + 300 * math.sin(k / SR * 23), q=2.0)
    return [noise[k] * (0.6 + 0.4 * math.sin(k / SR * 2 * math.pi * 31)) * min(1, k / (0.1 * SR)) * min(1, (n - k) / (0.2 * SR)) for k in range(n)]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.09)
    mix.put(0, drums, 0.02)

    # separation: a clunk, the bus's turn, its burn
    mix.put(0.3, thud(80, 0.1, 0.4), 0.05)
    mix.put(0.32, click(1400, 0.02), 0.03)
    L = ev["burnEnd"] - ev["burn"]
    mix.put(ev["burn"], rush(L, lambda x: min(1, x / 0.3) * min(1, (L - x) / 0.4), 520, 0.6, 45), 0.05)
    mix.put(ev["entryStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # entry: a roar to the peak heating, then the chute, the hemispheres
    L = ev["chute"] - ev["entryStart"]
    q = ev["qmax"] - ev["entryStart"]
    mix.put(ev["entryStart"], rush(L, lambda x: 0.1 + 0.9 * max(0.0, 1 - abs(x - q) / 2.6) ** 1.5, 180, 0.35, 30), 0.12)
    mix.put(ev["qmax"], hiss(2.4, 3000, 1.0), 0.01)
    mix.put(ev["chute"], thud(110, 0.08, 0.3), 0.06)
    mix.put(ev["chute"] + 0.02, whoosh(0.6, 900, 3000, 0.2), 0.04)
    mix.put(ev["split"], click(900, 0.05), 0.06)
    mix.put(ev["split"] + 0.03, thud(60, 0.12, 0.5), 0.05)
    mix.put(ev["lower"], click(700, 0.04), 0.04)
    mix.put(ev["lower"], blip(hz("D6"), 0.5, 0.12), 0.03)
    L = ev["studio"] - ev["chute"]
    mix.put(ev["chute"], hiss(L, 1200, 1.0), 0.006)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        if ev["studio"] <= t < ev["fallStart"]:
            mix.put(t, blip(hz("A5"), 0.08, 0.04), 0.02)
    mix.put(ev["fallStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the fall: deep wind thickening, touchdown thud and one bounce
    L = ev["touch"] - ev["fallStart"]
    mix.put(ev["fallStart"], rush(L, lambda x: 0.15 + 0.35 * (x / L) ** 1.5, 140, 0.4, 28), 0.08)
    mix.put(ev["touch"] - 1.6, riser(1.6, 200, 900), 0.015)
    mix.put(ev["touch"], thud(48, 0.25, 1.0), 0.12)
    mix.put(ev["touch"] + 0.02, click(500, 0.05), 0.05)
    mix.put(ev["touch"] + 0.55, thud(70, 0.1, 0.4), 0.05)

    # the ground: caps, drill, scan, the end
    mix.put(ev["caps"], click(2200, 0.03), 0.07)
    mix.put(ev["caps"] + 0.04, thud(120, 0.05, 0.2), 0.04)
    mix.put(ev["caps"] + 0.12, click(2000, 0.03), 0.06)
    mix.put(ev["drill0"], grind(ev["drill1"] - ev["drill0"]), 0.02)
    t = ev["cam0"]
    while t < ev["sweepEnd"]:
        mix.put(t, click(3200, 0.008), 0.008)
        t += 0.12
    mix.put(ev["sweepEnd"], chime([hz("D5"), hz("F5"), hz("A5")], 1.6, 0.6), 0.04)
    mix.put(ev["design"], blip(hz("E6"), 0.6, 0.2), 0.04)
    mix.put(ev["end"], chime([hz("D5"), hz("A5"), hz("E6"), hz("F6")], 3.5, 1.0), 0.06)
    mix.put(ev["touch"], rumble(D - ev["touch"], lambda t: 42.0, 1.0), 0.03)
