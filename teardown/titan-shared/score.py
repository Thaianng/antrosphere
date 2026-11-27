"""Score for the Titan IIIE-Centaur teardown film: the Voyager pages' open Emaj9 bed at 72 bpm, under it the flight as
sound. A riser into ignition and one impact when the solid motors light; their roar (low rumble + dark noise) falling
away with the regressive thrust; a pop and a whoosh as the staging rockets push them off; a thud at each staging;
the hypergolic stages as a lighter hum; a metallic release and an air sweep when the shroud halves swing open; the
Centaur's hydrogen burns as a thin hiss; the spacecraft's solid motor as a short rumble; a chime when Voyager 2 is on
its own; a quiet click on every button the operator presses.

    python run_sfx.py <repo>/teardown/titan-shared/score.py

Every time comes from titan-film/timeline.json, which mirrors film.js (SCRIPT, the two flight clocks).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../titan-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "titan-score.wav")
TARGET_LUFS = -14.0
SEED = 1977
SR = 48000

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]


def roar(dur, level_at):
    """A rocket's roar: dark band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: 260, q=0.45)
    low = rumble(dur, lambda t: 38 + 4 * level_at(t), 1.0)
    out = []
    for k in range(n):
        t = k / SR
        g = level_at(t)
        out.append(g * (0.9 * noise[k] + 0.35 * low[k]))
    return out


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b = tl["burns"]
    left, right, low, drums = bed(dur, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.55, keys_lp=2800)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.025)

    # ignition: one riser into it, one impact on it
    ign = b["srm"][0]
    mix.put(ign - 1.6, riser(1.6, 180, 3800), 0.05)
    mix.put(ign, impact(1.4), 0.16)
    # the solid motors: loud at first, regressive, cut at jettison
    d = b["srm"][1] - ign + 0.4
    mix.put(ign, roar(d, lambda t: min(1, t / 0.15) * (1 - 0.35 * t / d) * min(1, (d - t) / 0.35)), 0.11)
    # jettison: staging rockets pop, the pair whooshes away
    mix.put(b["srm"][1], thud(60, 0.1, 0.5), 0.12)
    mix.put(b["srm"][1] + 0.05, whoosh(1.3, 1800, 300, 0.25), 0.05)
    # the hypergolic stages: a lighter, higher hum
    for k in ("s1", "s2"):
        a, z = b[k]
        mix.put(a, roar(z - a, lambda t, L=z - a: 0.45 * min(1, t / 0.2) * min(1, (L - t) / 0.3)), 0.08)
    # staging: Stage I off, Stage II on, a thud
    mix.put(ev["s1Sep"], thud(72, 0.09, 0.45), 0.12)
    # the shroud: a metallic release and air
    mix.put(ev["cssSep"], blip(hz("E6"), 0.25, 0.05), 0.05)
    mix.put(ev["cssSep"] + 0.04, whoosh(1.1, 600, 3200, 0.4), 0.05)
    # Titan/Centaur separation
    mix.put(ev["tcSep"], thud(80, 0.08, 0.4), 0.1)
    # the Centaur's two hydrogen burns: a thin hiss over a soft hum
    for k in ("cen1", "cen2"):
        a, z = b[k]
        mix.put(a, hiss(z - a, 3600, 1.0), 0.03)
        mix.put(a, roar(z - a, lambda t, L=z - a: 0.25 * min(1, t / 0.2) * min(1, (L - t) / 0.3)), 0.06)
    # the parking orbit: a soft blip as the first burn ends
    mix.put(ev["meco1"], blip(hz("B5"), 0.5, 0.16), 0.05)
    # Voyager leaves the Centaur, its own motor burns
    mix.put(ev["scSep"], thud(90, 0.07, 0.35), 0.08)
    a, z = b["pm"]
    mix.put(a, roar(z - a, lambda t, L=z - a: 0.6 * min(1, t / 0.1) * min(1, (L - t) / 0.25)), 0.08)
    # on its own: the chime
    mix.put(ev["pmSep"], chime([hz("E5"), hz("G#5"), hz("B5"), hz("D#6")], 2.6, 0.9), 0.07)
    # the booms: a low servo whirr for each unfolding, a soft latch click when it locks
    for a, z in tl["booms"]:
        L = max(0.3, z - a)
        mix.put(a, roar(L, lambda t, L=L: 0.18 * min(1, t / 0.15) * min(1, (L - t) / 0.15)), 0.05)
        mix.put(a, hiss(L, 1400, 0.6), 0.015)
        mix.put(z, blip(hz("B5"), 0.12, 0.05), 0.04)
    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)
