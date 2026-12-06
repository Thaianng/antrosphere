"""Score for the James Webb teardown film: the teardown bed in D major-ish open voicings (patience, then wonder), quiet in
space and fuller in the studio. The unfolding: a soft mechanical latch tick for each deployment (array, HGA, pallets,
tower, flap, covers, booms, each layer, the tripod, the wings), a low slide under the long moves, and a bright chord as
the last wing latches; a swell into L2. The sunshield: a warm low tone at layer 1 cooling step by step to a glassy high
one at layer 5. The alignment: 18 scattered plucks that gather, then one clear chord when the mirror is phased.

    python run_sfx.py <repo>/teardown/jwst-shared/score.py

Every time comes from jwst-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../jwst-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "jwst-score.wav")
TARGET_LUFS = -14.0
SEED = 2021
SR = 48000

CHORDS = chords("Dmaj9:D1 A1 F#2 C#3 E3/D0", "Bm9:B0 F#1 D2 A2 C#3/B-1", "Gmaj7:G0 D1 B1 F#2 A2/G-1", "Asus:A0 E1 D2 G2 B2/A-1")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F#5")), (2.5, hz("E5"))]


def slide(dur, f=520):
    return bandnoise(int(dur * SR), lambda k: f, q=0.9)


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.32 if k < s0 else min(1.0, 0.32 + 0.68 * (k - s0) / (1.5 * SR))
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.09)
    mix.put(0, drums, 0.02)
    mix.put(0.0, hiss(ev["shieldStart"], 5200, 1.0), 0.004)

    # the unfolding: the cut into the folded craft, then a latch for each move
    mix.put(ev["fold"] - 0.25, whoosh(0.8, 2400, 500, 0.3), 0.03)
    latches = ["array", "hga", "palletF", "palletA", "dta", "flap", "boomS", "boomP", "t1", "t2", "t3", "t4", "t5", "smss", "wingS"]
    for i, k in enumerate(latches):
        mix.put(ev[k], click(1800 + 90 * (i % 5), 0.02), 0.035)
        mix.put(ev[k] + 0.02, blip(hz(["D6", "E6", "F#6", "A6", "B6"][i % 5]), 0.1, 0.05), 0.012)
    for k, dur in (("palletF", 0.8), ("palletA", 0.7), ("dta", 0.9), ("boomS", 1.0), ("boomP", 1.0), ("smss", 1.1), ("wingS", 0.9), ("wingP", 1.0)):
        mix.put(ev[k] + 0.05, slide(dur), 0.005)
    mix.put(ev["latched"], thud(80, 0.16, 0.5), 0.05)
    mix.put(ev["latched"] + 0.01, chime([hz("D5"), hz("A5"), hz("F#6")], 2.4, 0.6), 0.045)
    mix.put(ev["l2"] - 0.6, whoosh(1.4, 1800, 400, 0.25), 0.025)
    mix.put(ev["l2"], rumble(1.6, lambda t: 48, 1.0), 0.03)

    # the sunshield: warm at layer 1, cooler and higher up to layer 5
    notes = ["D4", "A4", "D5", "A5", "E6"]
    for i in range(5):
        t = ev[f"layer{i + 1}"]
        mix.put(t, chime([hz(notes[i])], 1.6, 0.45), 0.028 if i else 0.034)

    # the alignment: 18 plucks scattered, gathering; then the phased chord
    a0 = ev["alignStart"] + 0.6
    for j in range(18):
        mix.put(a0 + 0.17 * j, blip(hz(["D6", "E6", "F#6", "A6", "B6", "C#7"][j % 6]), 0.07, 0.04), 0.012)
    mix.put(ev["stacked"], chime([hz("A5"), hz("D6")], 1.6, 0.5), 0.03)
    mix.put(ev["phased"], chime([hz("D5"), hz("F#5"), hz("A5"), hz("D6")], 2.8, 0.7), 0.05)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
