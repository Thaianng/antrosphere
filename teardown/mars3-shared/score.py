"""Score for the Mars 3 teardown film: a dark open bed in D minor, thin in space, a low storm wind under the descent.
Accents: the pyro pop at separation, the solid motor's roar, the frame let go; the entry's rising rumble to the peak;
the pilot chute's mortar crack, the cut, the main chute's whoosh and the disreef thump, the cone dropping away; the
soft-landing motor's short roar, the snap of the ribbons, the thud on the ground; the cover's pop, the petals' clicks.
Then the signal: a hiss of noise, a scanning tone at 4 lines/s while the 78 lines come in, a fade to near nothing, and
silence: the bed stops dead with the signal and comes back only for the parts tour.

    python run_sfx.py <repo>/teardown/mars3-shared/score.py

Every time comes from mars3-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../mars3-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "mars3-score.wav")
TARGET_LUFS = -14.0
SEED = 1971
SR = 48000

CHORDS = chords("Dm9:D1 A1 C2 E2 F2/D0", "Bbmaj7:Bb0 F1 A1 D2 F2/Bb0", "Gm9:G0 D1 F1 A1 Bb1/G0", "Asus:A0 E1 A1 D2 E2/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5")), (3.5, hz("D5"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 64, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2400)
    s0 = int(ev["studio"] * SR)
    dead = int((ev["sig1"] + 0.05) * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            if k < dead:
                g = 0.5
            elif k < s0:
                g = 0.0  # the silence after the last signal
            else:
                g = min(1.0, 0.0 + 1.0 * (k - s0) / (2.0 * SR))
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.14)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the separation, the motor, the turn, the frame
    mix.put(ev["sep"], click(900, 0.04), 0.06)
    mix.put(ev["sep"] + 0.02, thud(80, 0.12, 0.4), 0.04)
    mix.put(ev["motor"], rumble(ev["motorEnd"] - ev["motor"] + 0.4, lambda t: 55.0 + 6 * t, 1.0), 0.045)
    mix.put(ev["motor"], whoosh(0.5, 2600, 600, 0.2), 0.03)
    for i in range(2):
        mix.put(ev["spin"] + i * 0.08, bandnoise(int(0.25 * SR), lambda k: 1400, q=0.7), 0.012)
    mix.put(ev["frame"], click(650, 0.05), 0.04)

    # the entry: the rumble growing to the peak and fading
    mix.put(ev["entryStart"] - 0.3, whoosh(0.9, 2400, 500, 0.3), 0.03)
    mix.put(ev["entry"], rumble(ev["chuteStart"] - ev["entry"], lambda t: 40.0 + 30 * min(1.0, t / 3.5), 1.0), 0.05)
    mix.put(ev["entry"], hiss(ev["chuteStart"] - ev["entry"], 3500, 1.0), 0.01)

    # the chutes
    mix.put(ev["pilot"], thud(95, 0.12, 0.5), 0.04)
    mix.put(ev["pilot"], click(1300, 0.03), 0.05)
    mix.put(ev["pilot"] + 0.05, whoosh(0.7, 3000, 700, 0.25), 0.03)
    mix.put(ev["cut"], click(1700, 0.02), 0.05)
    mix.put(ev["mainOut"] - 0.4, whoosh(1.2, 2200, 400, 0.4), 0.04)
    mix.put(ev["disreef"], thud(60, 0.25, 0.7), 0.04)
    mix.put(ev["cone"], click(520, 0.06), 0.04)
    mix.put(ev["cone"] + 0.05, whoosh(1.0, 1400, 300, 0.3), 0.02)
    # the storm's wind under the descent
    mix.put(ev["chuteStart"], bandnoise(int((ev["surfStart"] + 6 - ev["chuteStart"]) * SR), lambda k: 260, q=0.5), 0.012)

    # the landing
    mix.put(ev["motor2"], rumble(ev["release"] - ev["motor2"] + 0.5, lambda t: 70.0, 1.0), 0.045)
    mix.put(ev["motor2"], whoosh(0.6, 3200, 900, 0.2), 0.04)
    mix.put(ev["release"], click(1500, 0.02), 0.05)
    mix.put(ev["td"] - 0.03, thud(48, 0.4, 1.0), 0.05)

    # on the ground
    mix.put(ev["cover"], thud(110, 0.08, 0.4), 0.05)
    mix.put(ev["cover"], click(1100, 0.03), 0.04)
    for i in range(4):
        mix.put(ev["petals"] + 0.25 + i * 0.35, click(800 + 90 * i, 0.03), 0.03)
    # the signal: noise, the scan at 4 lines/s, the fade, then nothing
    mix.put(ev["sig0"], hiss(ev["vid0"] - ev["sig0"], 4200, 1.0), 0.02)
    n = int((ev["vid1"] - ev["vid0"]) * 4 * 2.4)
    step = (ev["vid1"] - ev["vid0"]) / max(1, n)
    for i in range(n):
        mix.put(ev["vid0"] + i * step, blip(hz("A6"), 0.03, 0.02), 0.012)
    mix.put(ev["vid1"], hiss(ev["sig1"] - ev["vid1"], 2200, 1.0), 0.006)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("D5"), hz("F5"), hz("A5")], 2.6, 0.6), 0.03)

    # the parts tour
    for t in tl["parts"]:
        mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
