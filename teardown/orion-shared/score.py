"""Score for the Orion (Artemis I) teardown film: a wide, slow bed in E major for the night launch and the trip out,
lifting to B for the return. Accents: the core stage's deep roar under the launch, the fairing panels' three pops, the
LAS jettison motor's short blast, the cut-off and the separation thud; a soft rising tone as the wings unfold; the RL10's
low burn through TLI; the separation click; the OMS-E's hum behind the Moon and a quiet chime at closest approach; a
still chord at 432,210 km; the CM/SM pyro, the entry rush that falls away over the skip and returns, the cover's pop, the
drogues' and mains' snaps, the splash and the bags' hiss; the studio chime and a blip per part.

    python run_sfx.py <repo>/teardown/orion-shared/score.py

Every time comes from orion-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../orion-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "orion-score.wav")
TARGET_LUFS = -14.0
SEED = 2022
SR = 48000

CHORDS = chords("Emaj9:E1 B1 D#2 F#2 G#2/E0", "C#m7:C#1 G#1 B1 E2 G#2/C#0", "Amaj7:A0 E1 G#1 C#2 E2/A0", "Bsus:B0 F#1 B1 E2 F#2/B0")
MOTIF = [(0.5, hz("B5")), (1.5, hz("D#6")), (2.5, hz("F#6")), (3.5, hz("G#6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 68, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2600)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.5 if k < s0 else 0.6
            if k < int(1.5 * SR):
                g *= k / (1.5 * SR)
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.15)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the launch: the core stage's roar, the fairing panels, the LAS jettison, the cut-off and the separation
    mix.put(0.0, rumble(ev["meco"] - 0.1, lambda t: 40.0 + 3.0 * min(1.0, t / 3.0), 1.0), 0.05)
    for k in range(3):
        mix.put(ev["saj"] + 0.09 * k, click(1000 - 90 * k, 0.03), 0.04)
    mix.put(ev["saj"] + 0.2, whoosh(1.0, 1400, 400, 0.4), 0.015)
    mix.put(ev["las"], thud(70, 0.2, 0.5), 0.05)
    mix.put(ev["las"], bandnoise(int(1.3 * SR), lambda k: 900.0 + 500.0 * max(0.0, 1.0 - k / (1.3 * SR)), q=0.7), 0.03)
    mix.put(ev["las"] + 0.2, whoosh(1.6, 2200, 500, 0.4), 0.02)
    mix.put(ev["meco"], click(700, 0.03), 0.04)
    mix.put(ev["coreSep"], click(1100, 0.03), 0.05)
    mix.put(ev["coreSep"] + 0.03, thud(85, 0.14, 0.4), 0.04)

    # the orbit: the wings, TLI, the separation
    mix.put(ev["wings"] + 0.4, chime([hz("E5"), hz("B5")], 3.0, 0.5), 0.012)
    mix.put(ev["tli"], thud(62, 0.25, 0.5), 0.035)
    mix.put(ev["tli"], rumble(ev["tliEnd"] - ev["tli"], lambda t: 46.0 + 4.0 * min(1.0, t / 3.0), 1.0), 0.035)
    mix.put(ev["oSep"], click(1200, 0.03), 0.05)
    mix.put(ev["oSep"] + 0.03, thud(95, 0.12, 0.4), 0.03)

    # the Moon: the OMS-E burn, closest approach, the farthest point
    mix.put(ev["opf"], rumble(ev["opfEnd"] - ev["opf"], lambda t: 52.0, 1.0), 0.025)
    mix.put(ev["ca"], chime([hz("G#5"), hz("D#6")], 2.6, 0.5), 0.016)
    mix.put(ev["maxd"], chime([hz("E6"), hz("G#6"), hz("B6")], 3.2, 0.7), 0.022)

    # the return: the separation, the entry and the skip, the chutes, the splash, the bags
    mix.put(ev["sep"], click(1100, 0.03), 0.06)
    mix.put(ev["sep"] + 0.02, thud(90, 0.12, 0.4), 0.04)
    a = ev["ei"]
    d1 = max(1.0, ev["apex"] - a)
    mix.put(a, bandnoise(int(d1 * SR), lambda k: 300 + 2200 * min(1.0, k / (d1 * 0.4 * SR)) * max(0.05, 1.0 - k / (d1 * SR)), q=0.6), 0.03)
    b = ev["apex"] + 0.6
    d2 = max(0.5, ev["fbc"] - b - 0.1)
    mix.put(b, bandnoise(int(d2 * SR), lambda k: 400 + 1600 * min(1.0, k / (d2 * 0.5 * SR)), q=0.6), 0.02)
    mix.put(ev["fbc"], click(950, 0.03), 0.05)
    mix.put(ev["drogue"], whoosh(0.5, 2400, 600, 0.2), 0.04)
    mix.put(ev["main"], whoosh(0.9, 1800, 400, 0.3), 0.045)
    mix.put(ev["main"] + 0.2, thud(80, 0.15, 0.4), 0.03)
    mix.put(ev["splash"], thud(52, 0.35, 0.6), 0.06)
    mix.put(ev["splash"], hiss(0.9, 3000, 0.5), 0.02)
    mix.put(ev["splash"] + 0.1, chime([hz("B5"), hz("D#6"), hz("F#6")], 2.6, 0.6), 0.03)
    mix.put(ev["bags"], hiss(2.2, 5200, 0.4), 0.008)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("E6"), hz("G#6"), hz("B6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("E7"), 0.08, 0.04), 0.02)
