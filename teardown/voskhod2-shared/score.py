"""Score for the Voskhod 2 teardown film: a held, cold bed in D minor that opens when Leonov is outside.
Accents: the air hissing into the 36 booms as the airlock unfolds; the inner hatch's thunk; the airlock's air going (a
long falling hiss to 08:28:13); the outer hatch; a high chime as he leaves (08:34:51); a slow breath of noise for each
trip on the tether; the suit's bleed (a hiss, 0.40 -> 0.27 atm); the chime back in (08:47:00); the outer hatch shut and
the air back; the pyro pop of the jettison; the TDU-1's low roar for the manual retrofire; the studio chime and a blip
per part.

    python run_sfx.py <repo>/teardown/voskhod2-shared/score.py

Every time comes from voskhod2-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../voskhod2-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "voskhod2-score.wav")
TARGET_LUFS = -14.0
SEED = 1965
SR = 48000

CHORDS = chords("Dm9:D1 A1 C2 E2 F2/D0", "Bbmaj7:Bb0 F1 A1 D2 F2/Bb0", "Fadd9:F1 C2 G2 A2 C3/F0", "Csus:C1 G1 C2 F2 G2/C1")
MOTIF = [(0.5, hz("A5")), (1.5, hz("C6")), (2.5, hz("D6")), (3.5, hz("F6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2400)
    a = int(ev["out"] * SR)
    b = int(ev["back"] * SR)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.5
            if a <= k < b:
                g = 0.62
            elif k >= s0:
                g = 0.6
            if k < int(1.5 * SR):
                g *= k / (1.5 * SR)
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.15)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the booms fill
    mix.put(ev["inflate0"], hiss(ev["inflate1"] - ev["inflate0"], 2600, 1.0), 0.006)
    # into the airlock, the inner hatch
    mix.put(ev["innerShut"], thud(85, 0.18, 0.5), 0.04)
    mix.put(ev["innerShut"], click(900, 0.03), 0.03)
    # the air goes: a falling hiss to zero
    d = ev["dep1"] - ev["innerShut"]
    mix.put(ev["innerShut"] + 0.3, bandnoise(int(d * SR), lambda k: 3200 - 2600 * min(1.0, k / (d * SR)), q=0.8), 0.008)
    # the outer hatch, and out
    mix.put(ev["hatchOpen"] - 0.4, whoosh(0.6, 1200, 400, 0.25), 0.02)
    mix.put(ev["hatchOpen"], thud(70, 0.2, 0.5), 0.03)
    mix.put(ev["out"], chime([hz("D6"), hz("F6"), hz("A6")], 3.0, 0.6), 0.035)
    # the tether trips: a slow breath each
    for t0, t1 in ev["trips"]:
        mix.put(t0, whoosh(max(0.6, t1 - t0) + 0.6, 700, 250, 0.6), 0.012)
    # the suit's bleed
    mix.put(ev["bleed0"], hiss(1.4, 4200, 1.0), 0.012)
    # back in
    mix.put(ev["back"], chime([hz("A5"), hz("D6"), hz("F6")], 2.4, 0.6), 0.03)
    mix.put(ev["hatchShut"], thud(75, 0.2, 0.5), 0.04)
    mix.put(ev["hatchShut"], click(800, 0.03), 0.03)
    mix.put(ev["rep0"], hiss(1.8, 2200, 1.0), 0.01)
    # the jettison
    mix.put(ev["jett"], click(1100, 0.03), 0.06)
    mix.put(ev["jett"] + 0.02, thud(90, 0.12, 0.4), 0.045)
    mix.put(ev["jett"] + 0.05, whoosh(1.0, 1500, 400, 0.3), 0.02)
    # the retrofire
    mix.put(ev["retro"] - 0.05, thud(60, 0.25, 0.5), 0.045)
    mix.put(ev["retro"], rumble(ev["retroEnd"] - ev["retro"], lambda t: 44.0 + 4.0 * min(1.0, t / 1.5), 1.0), 0.045)
    mix.put(ev["retroEnd"], click(700, 0.04), 0.04)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("D6"), hz("F6"), hz("A6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("D7"), 0.08, 0.04), 0.02)
