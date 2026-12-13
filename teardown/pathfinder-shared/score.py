"""Score for the Mars Pathfinder teardown film: an open bed in A minor, thin in space, darker through the night scenes,
warming at the dawn. Accents: the cruise stage's pyro pop; the entry's rising rumble to the peak; the mortar's crack and
the chute's whoosh, the heat shield let go, the bridle paying out; the airbags' bang, the RAD motors' roar, the cut; the
thud of each bounce (louder the faster); the petals' motor clicks; at the dawn a chime; the ramp, the rover's six wheels
as a soft ticking, the APXS touching down. Then the parts tour.

    python run_sfx.py <repo>/teardown/pathfinder-shared/score.py

Every time comes from pathfinder-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bang, bed, chords, hiss, hz, motor, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../pathfinder-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "pathfinder-score.wav")
TARGET_LUFS = -14.0
SEED = 1997
SR = 48000

CHORDS = chords("Am9:A0 E1 G1 B1 C2/A0", "Fmaj7:F0 C1 E1 A1 C2/F0", "Cadd9:C1 G1 D2 E2 G2/C1", "Gsus:G0 D1 G1 C2 D2/G0")
MOTIF = [(0.5, hz("E5")), (1.5, hz("C5")), (2.5, hz("D5")), (3.5, hz("A4"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 68, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2600)
    night0 = int(ev["entryStart"] * SR)
    dawn = int(ev["sunrise"] * SR)
    end = int((D - 2.5) * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.55
            if night0 <= k < dawn:
                g = 0.38  # the night: the bed steps back under the descent's sounds
            elif k >= dawn:
                g = min(0.6, 0.38 + 0.22 * (k - dawn) / (2.0 * SR))
            if k > end:
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.14)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the cruise stage leaves
    mix.put(ev["csSep"], click(900, 0.04), 0.06)
    mix.put(ev["csSep"] + 0.02, thud(85, 0.12, 0.4), 0.04)

    # the entry: the rumble growing to the peak and fading toward the mortar
    mix.put(ev["entryStart"] - 0.3, whoosh(0.9, 2400, 500, 0.3), 0.03)
    mix.put(ev["entry"], rumble(ev["chuteStart"] - ev["entry"], lambda t: 40.0 + 30 * min(1.0, t / 3.7), 1.0), 0.055)
    mix.put(ev["entry"], hiss(ev["chuteStart"] - ev["entry"], 3500, 1.0), 0.012)

    # the chute, the heat shield, the bridle
    mix.put(ev["mortar"], bang(0.7, seed=3), 0.05)
    mix.put(ev["mortar"] + 0.05, whoosh(0.9, 3000, 600, 0.3), 0.035)
    mix.put(ev["chute"], thud(62, 0.25, 0.7), 0.05)
    mix.put(ev["hs"], click(560, 0.06), 0.045)
    mix.put(ev["hs"] + 0.05, whoosh(1.2, 1500, 300, 0.3), 0.025)
    mix.put(ev["lander"], click(1200, 0.03), 0.04)
    mix.put(ev["lander"] + 0.05, bandnoise(int(1.4 * SR), lambda k: 1800 - 900 * k / (1.4 * SR), q=1.2), 0.012)
    # the thin air's wind under the canopy
    mix.put(ev["chuteStart"], bandnoise(int((ev["impact"] - ev["chuteStart"]) * SR), lambda k: 280, q=0.5), 0.011)

    # the airbags, the rockets, the cut
    mix.put(ev["bags"], bang(1.0, seed=7), 0.06)
    mix.put(ev["bags"] + 0.02, whoosh(0.6, 2200, 400, 0.25), 0.04)
    mix.put(ev["rad"], rumble(ev["cut"] - ev["rad"] + 0.8, lambda t: 62.0, 1.0), 0.06)
    mix.put(ev["rad"], whoosh(0.7, 3400, 900, 0.2), 0.045)
    mix.put(ev["cut"], click(1700, 0.02), 0.06)

    # the bounces: one thud per contact, scaled by the speed
    for t, vz in tl["hits"]:
        lvl = 0.02 + 0.045 * min(1.0, vz / 11.0)
        mix.put(t - 0.02, thud(46 + 20 * (1 - vz / 11.0), 0.3, 0.9), lvl)
        mix.put(t, bandnoise(int(0.25 * SR), lambda k: 900, q=0.6), 0.012 * min(1.0, vz / 11.0))

    # the first night: retraction motors, petals
    mix.put(ev["retract"], motor(1.6, 160, 900, 9), 0.012)
    for i in range(6):
        mix.put(ev["petals0"] + 0.15 + i * (ev["petals1"] - ev["petals0"]) / 6, click(700 + 60 * i, 0.03), 0.025)
    # dawn
    mix.put(ev["sunrise"], chime([hz("A4"), hz("C5"), hz("E5")], 3.0, 0.6), 0.03)
    mix.put(ev["imp"], motor(0.9, 240, 1500, 13), 0.012)

    # the rover
    mix.put(ev["ramp"] + 0.2, motor(1.2, 200, 1200, 11), 0.012)
    mix.put(ev["stand"], motor(1.0, 280, 1600, 15), 0.012)
    n = int((ev["drive1"] - ev["rover0"]) * 6)
    for i in range(n):
        mix.put(ev["rover0"] + i / 6.0, click(2400 + 200 * (i % 3), 0.012), 0.008)
    mix.put(ev["drive1"], blip(hz("E6"), 0.06, 0.03), 0.018)
    mix.put(ev["apxs"] + 0.6, thud(140, 0.06, 0.3), 0.03)

    # the studio
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("A4"), hz("E5"), hz("A5")], 2.6, 0.6), 0.03)
    for t in tl["parts"]:
        mix.put(t, blip(hz("A5"), 0.08, 0.04), 0.02)
