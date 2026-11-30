"""Score for the MESSENGER teardown film: the teardown pages' open bed (here in D, warmer and brighter for a craft that
lives next to the Sun), and the mission as sound. A short hiss as the C thrusters settle the propellant; a riser into
ignition and the LEROS-1b as a thin hum with a hiss (a 670 N engine in vacuum: no roar); a blip when Mercury captures
the craft and one at cutoff. The parts tour rides the bed with soft ticks. The last arc: a long dark riser and a low
rush under the low passes, a held breath in the slow motion, the impact as one heavy hit, then near silence, a low
drone and a slow chime over the crater.

    python run_sfx.py <repo>/teardown/messenger-shared/score.py

Every time comes from messenger-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../messenger-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "messenger-score.wav")
TARGET_LUFS = -14.0
SEED = 2011
SR = 48000

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G2 D3 F#3 B3/G1", "A6sus:A2 D3 E3 F#3 B3/A1")
MOTIF = [(0.5, hz("F#5")), (1.5, hz("A5")), (2.5, hz("E5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def score(mix, tl):
    ev = tl["events"]
    end_start = ev["endStart"]
    imp = ev["impact"]
    # the bed runs to the impact and stops dead there; a drone carries the aftermath
    left, right, low, drums = bed(imp, 74, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.55, keys_lp=3000)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.025)

    # MOI
    mix.put(ev["settle"], hiss(ev["ignite"] - ev["settle"], 5000, 1.0), 0.02)
    a, z = tl["burn"]
    mix.put(a - 1.3, riser(1.3, 160, 2600), 0.045)
    mix.put(a, impact(1.0), 0.07)
    L = z - a
    mix.put(a, rush(L, lambda x: 0.45 * min(1, x / 0.25) * min(1, (L - x) / 0.3), 200, 0.5, 36), 0.06)
    mix.put(a, hiss(L, 3200, 1.0), 0.018)
    mix.put(ev["capture"], blip(hz("F#5"), 0.5, 0.16), 0.05)
    mix.put(z, blip(hz("D5"), 0.6, 0.18), 0.05)

    # the parts tour: a soft tick on each change
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < end_start:
            mix.put(t, blip(hz("A5"), 0.08, 0.04), 0.02)
    mix.put(end_start - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.04)

    # the last arc: a dark rush that grows to the impact, a riser that cuts at the slow motion
    L = ev["slow"] - end_start
    mix.put(end_start, rush(L, lambda x: 0.15 + 0.6 * (x / L) ** 2, 220, 0.4, 30), 0.09)
    mix.put(ev["slow"] - 3.0, riser(3.0, 90, 3200), 0.05)
    # the held breath, then the hit
    mix.put(imp - 0.04, impact(2.2), 0.2)
    mix.put(imp, thud(42, 0.3, 1.4), 0.22)
    mix.put(imp + 0.05, rush(2.5, lambda x: max(0.0, 1 - x / 2.5) ** 2, 140, 0.4, 28), 0.12)
    # aftermath: a drone and a slow chime over the crater
    D = tl["duration"] - imp
    mix.put(imp + 0.6, rumble(D - 0.6, lambda t: 36.7, 1.0), 0.05)
    mix.put(imp + 4.5, chime([hz("D5"), hz("F#5"), hz("A5"), hz("C#6")], 3.4, 0.9), 0.06)
