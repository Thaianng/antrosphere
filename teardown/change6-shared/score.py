"""Score for the Chang'e 6 teardown film: a bright, patient bed in D major (a sunlit far-side day), lifting to A for the
return. Accents: the 7,500 N engine's low roar through the descent, quieter as it throttles, a soft tone under the
100 m hover, the cut-off click and the touchdown thud; the drill as a soft rhythmic grind; a scrape per scoop and a
trickle per pour; the seal's latch; the flag's flutter; the ascender's roar; the claws' 3 clicks, the ratchet's 4
strokes and the release; the returner's pyro pop, the entry rush that falls away over the skip and returns, the chutes'
snaps, a soft thump on the grass; the studio chime and a blip per part.

    python run_sfx.py <repo>/teardown/change6-shared/score.py

Every time comes from change6-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../change6-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "change6-score.wav")
TARGET_LUFS = -14.0
SEED = 2024
SR = 48000

CHORDS = chords("Dmaj9:D1 A1 C#2 E2 F#2/D0", "Bm7:B0 F#1 A1 D2 F#2/B0", "Gmaj7:G1 D2 F#2 B2 D3/G0", "Asus:A0 E1 A1 D2 E2/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("C#6")), (2.5, hz("E6")), (3.5, hz("F#6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 70, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2600)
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

    # the descent: the full-thrust braking, the throttled approach, the hover, the cut-off, touchdown
    mix.put(ev["pdi"], thud(62, 0.25, 0.5), 0.04)
    mix.put(ev["pdi"], rumble(ev["pitch"] - ev["pdi"], lambda t: 44.0 + 4.0 * min(1.0, t / 2.0), 1.0), 0.04)
    mix.put(ev["pitch"], whoosh(1.0, 700, 250, 0.4), 0.015)
    mix.put(ev["pitch"], rumble(ev["cut"] - ev["pitch"], lambda t: 50.0, 1.0), 0.022)
    mix.put(ev["hover"], chime([hz("A5"), hz("E6")], 2.4, 0.4), 0.012)
    mix.put(ev["cut"], click(760, 0.03), 0.035)
    mix.put(ev["td"], thud(55, 0.3, 0.6), 0.06)
    mix.put(ev["td"] + 0.1, chime([hz("D6"), hz("F#6"), hz("A6")], 2.6, 0.6), 0.03)

    # the drill, the scoops and pours, the seal, Jinchan, the flag
    t = ev["drill0"]
    while t < ev["drill1"]:
        mix.put(t, bandnoise(int(0.09 * SR), lambda k: 900.0, q=1.2), 0.012)
        t += 0.18
    for s in ev["scoops"]:
        mix.put(s, bandnoise(int(0.22 * SR), lambda k: 1500.0, q=0.9), 0.016)
    for p in ev["pours"]:
        mix.put(p, hiss(0.3, 4200, 0.6), 0.006)
    mix.put(ev["seal"], click(1200, 0.03), 0.04)
    mix.put(ev["seal"] + 0.03, thud(90, 0.12, 0.4), 0.03)
    mix.put(ev["jinchan"], blip(hz("E6"), 0.08, 0.04), 0.02)
    mix.put(ev["flag"], whoosh(0.7, 2000, 700, 0.3), 0.015)

    # the lift-off
    mix.put(ev["lift"] - 0.05, thud(60, 0.3, 0.5), 0.05)
    mix.put(ev["lift"], rumble(ev["dockStart"] - ev["lift"] - 0.2, lambda t: 46.0 + 6.0 * min(1.0, t / 3.0), 1.0), 0.05)

    # the docking: the claws, the 4 ratchet strokes, the release
    for k in range(3):
        mix.put(ev["dock"] + 0.12 * k, click(1300 - 120 * k, 0.025), 0.04)
    mix.put(ev["clawsShut"], thud(95, 0.12, 0.4), 0.035)
    for s in ev["strokes"]:
        mix.put(s, click(900, 0.03), 0.04)
        mix.put(s + 0.05, bandnoise(int(0.12 * SR), lambda k: 600.0, q=1.4), 0.01)
    mix.put(ev["drop"], click(1100, 0.03), 0.04)
    mix.put(ev["drop"] + 0.05, whoosh(1.2, 900, 300, 0.4), 0.012)

    # the separation, the entry and the skip, the chutes, the landing
    mix.put(ev["sep"], click(1100, 0.03), 0.06)
    mix.put(ev["sep"] + 0.02, thud(90, 0.12, 0.4), 0.04)
    a = ev["entry"]
    d1 = max(1.0, ev["apex"] - a)
    mix.put(a, bandnoise(int(d1 * SR), lambda k: 300 + 2200 * min(1.0, k / (d1 * 0.4 * SR)) * max(0.05, 1.0 - k / (d1 * SR)), q=0.6), 0.03)
    b = ev["entry2"]
    d2 = max(0.5, ev["drogue"] - b - 0.1)
    mix.put(b, bandnoise(int(d2 * SR), lambda k: 400 + 1600 * min(1.0, k / (d2 * 0.5 * SR)), q=0.6), 0.02)
    mix.put(ev["drogue"], whoosh(0.5, 2400, 600, 0.2), 0.04)
    mix.put(ev["drogue"], click(900, 0.03), 0.04)
    mix.put(ev["main"], whoosh(0.8, 1800, 400, 0.3), 0.04)
    mix.put(ev["main"] + 0.2, thud(80, 0.15, 0.4), 0.03)
    mix.put(ev["land"], thud(58, 0.3, 0.6), 0.06)
    mix.put(ev["land"] + 0.1, chime([hz("A5"), hz("C#6"), hz("E6")], 2.6, 0.6), 0.03)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("D6"), hz("F#6"), hz("A6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("D7"), 0.08, 0.04), 0.02)
