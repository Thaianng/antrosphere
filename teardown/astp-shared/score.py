"""Score for the Apollo-Soyuz teardown film: an open bed in G major-ish (two rivals meeting halfway), quiet in space and
fuller in the studio. The docking: a slide under the approach, a heavy clunk at contact, three capture clicks, a low
whir for the 35 s retraction, eight hook clicks and a chord at the hard dock. The airlock: a hatch clunk, the probe out,
a long soft hiss while nitrogen fills the DM, a chime when hatch 3 opens (the handshake). The eclipse: a puff at the
undocking, two short thruster bursts, a hush as the Sun goes behind the service module; the second docking's clunk and
hooks. The parts tour rides the bed with soft ticks.

    python run_sfx.py <repo>/teardown/astp-shared/score.py

Every time comes from astp-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../astp-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "astp-score.wav")
TARGET_LUFS = -14.0
SEED = 1975
SR = 48000

CHORDS = chords("Gmaj9:G1 D2 F#2 A2 B2/G0", "Em9:E1 B1 D2 F#2 G2/E0", "Cmaj7#11:C1 G1 B1 E2 F#2/C0", "Dsus:D1 A1 D2 G2 A2/D0")
MOTIF = [(0.5, hz("D6")), (1.5, hz("B5")), (2.5, hz("A5")), (3.5, hz("G5"))]


def slide(dur, f=480):
    return bandnoise(int(dur * SR), lambda k: f, q=0.9)


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2800)
    s0 = int(ev["studio"] * SR)
    w0 = int(ev["window"] * SR)
    w1 = int(ev["redock"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.3 if k < s0 else min(1.0, 0.3 + 0.7 * (k - s0) / (1.5 * SR))
            if w0 <= k < w1:
                g *= 0.55  # the hush behind the service module
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.09)
    mix.put(0, drums, 0.02)
    mix.put(0.0, hiss(ev["studio"], 4800, 1.0), 0.003)

    # the first docking
    mix.put(0.0, slide(ev["contact"] - 0.2, 360), 0.004)
    mix.put(ev["close"] - 0.3, whoosh(0.8, 1800, 400, 0.3), 0.02)
    mix.put(ev["contact"] - 0.04, thud(52, 0.35, 0.9), 0.08)
    mix.put(ev["contact"], click(700, 0.05), 0.05)
    for i in range(3):
        mix.put(ev["contact"] + 0.3 + i * 0.25, click(1150 + 120 * i, 0.03), 0.035)
    mix.put(ev["retract"], rumble(ev["retracted"] - ev["retract"], lambda t: 70.0 + 8 * t, 1.0), 0.03)
    for i in range(8):
        mix.put(ev["hooks"] + i * (ev["hard"] - ev["hooks"]) / 8, click(1600 + 60 * (i % 4), 0.02), 0.03)
    mix.put(ev["hard"], thud(70, 0.2, 0.6), 0.05)
    mix.put(ev["hard"] + 0.02, chime([hz("G5"), hz("B5"), hz("D6")], 2.0, 0.6), 0.04)

    # the airlock
    mix.put(ev["transferStart"] - 0.3, whoosh(0.9, 2400, 500, 0.3), 0.03)
    mix.put(ev["hatch1"], thud(90, 0.15, 0.5), 0.04)
    mix.put(ev["probe"], slide(0.8, 700), 0.012)
    mix.put(ev["hatch2"], thud(85, 0.15, 0.5), 0.045)
    mix.put(ev["n2"], hiss(ev["equal"] - ev["n2"] + 0.6, 5200, 1.0), 0.02)
    mix.put(ev["hatch3"], thud(80, 0.18, 0.5), 0.045)
    mix.put(ev["hatch3"] + 0.6, chime([hz("D5"), hz("G5"), hz("B5"), hz("D6")], 2.6, 0.7), 0.05)

    # the eclipse and the second docking
    mix.put(ev["eclipseStart"] - 0.3, whoosh(0.9, 2400, 500, 0.3), 0.03)
    mix.put(ev["undock"], whoosh(0.5, 3000, 900, 0.2), 0.03)
    for t in (ev["burn1"], ev["burn2"]):
        mix.put(t, bandnoise(int(0.35 * SR), lambda k: 900, q=0.6), 0.02)
    mix.put(ev["window"] - 0.2, chime([hz("G4"), hz("D5")], 3.0, 0.4), 0.02)
    mix.put(ev["dock2"] - 0.04, thud(55, 0.3, 0.8), 0.07)
    mix.put(ev["dock2"], click(760, 0.05), 0.04)
    for i in range(8):
        mix.put(ev["hooks2"] + i * 0.12, click(1600 + 60 * (i % 4), 0.02), 0.025)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        mix.put(t, blip(hz("G6"), 0.08, 0.04), 0.02)
