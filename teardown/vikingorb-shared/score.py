"""Score for the Viking 1 Orbiter teardown film: an open, patient bed in A minor that brightens to C over the relay.
Accents: the engine's long low roar through the 37-minute burn (and its cut-off), MOT-1's short push; a soft shutter tick
for each of the 24 Chryse frames; the separation's pyro pop and the springs; the UHF link as a thin pulse from entry to
touchdown, a chime at 11:53:06; the 35A72 frame's shutter and its line-by-line readout; Phobos as a slow swell of
noise peaking at closest approach; the studio chime and a blip per part.

    python run_sfx.py <repo>/teardown/vikingorb-shared/score.py

Every time comes from vikingorb-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../vikingorb-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "vikingorb-score.wav")
TARGET_LUFS = -14.0
SEED = 1976
SR = 48000

CHORDS = chords("Am9:A0 E1 G1 B1 C2/A0", "Fmaj7:F0 C1 E1 A1 C2/F0", "Cadd9:C1 G1 D2 E2 G2/C1", "Gsus:G0 D1 G1 C2 D2/G0")
MOTIF = [(0.5, hz("E5")), (1.5, hz("G5")), (2.5, hz("A5")), (3.5, hz("C6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2600)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.55 if k < s0 else 0.62
            if k < int(1.5 * SR):
                g *= k / (1.5 * SR)
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.15)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the orbit insertion: the long low roar, the cut-off
    mix.put(ev["moiIgn"] - 0.05, thud(70, 0.2, 0.5), 0.04)
    mix.put(ev["moiIgn"], rumble(ev["moiEnd"] - ev["moiIgn"], lambda t: 46.0 + 3.0 * min(1.0, t / 2.0), 1.0), 0.04)
    mix.put(ev["moiIgn"], whoosh(0.8, 2200, 500, 0.3), 0.025)
    mix.put(ev["moiEnd"], click(700, 0.04), 0.04)
    # MOT-1
    mix.put(ev["mot1"] - 0.1, whoosh(0.7, 1800, 500, 0.25), 0.03)
    mix.put(ev["mot1"], rumble(0.6, lambda t: 52.0, 1.0), 0.03)

    # the Chryse frames: one soft tick each
    n = 24
    step = (ev["frame1"] - ev["frame0"]) / n
    for i in range(n):
        mix.put(ev["frame0"] + i * step, click(1900 if i % 2 else 1700, 0.012), 0.018)

    # the separation
    mix.put(ev["sep"], click(1100, 0.03), 0.06)
    mix.put(ev["sep"] + 0.02, thud(90, 0.12, 0.4), 0.045)
    mix.put(ev["sep"] + 0.06, whoosh(0.9, 1500, 400, 0.3), 0.02)

    # the relay: a thin pulse from entry to touchdown, then the chime
    t = ev["entry"] - 0.4
    while t < ev["td"]:
        mix.put(t, blip(hz("E6"), 0.05, 0.02), 0.012)
        t += 0.25
    mix.put(ev["td"], chime([hz("A5"), hz("C6"), hz("E6")], 2.4, 0.6), 0.035)

    # 35A72: the shutter and the readout
    mix.put(ev["face"], click(1600, 0.02), 0.05)
    mix.put(ev["face"] + 0.05, hiss(0.9, 3800, 1.0), 0.008)

    # Phobos: a slow swell peaking at closest approach
    a = ev["phobosStart"] + 0.3
    mix.put(a, bandnoise(int((ev["phobos"] - a + 1.8) * SR), lambda k: 180 + 120 * min(1.0, k / ((ev["phobos"] - a) * SR)), q=0.6), 0.01)
    mix.put(ev["phobos"] - 0.6, whoosh(1.6, 900, 200, 0.6), 0.04)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("A5"), hz("C6"), hz("E6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("A6"), 0.08, 0.04), 0.02)
