"""Score for the Curiosity teardown film: an open bed in D minor, thin in space, a held breath through the descent,
opening up at the touchdown. Accents: the cruise stage's pyro pop and the two balance masses; the entry's rumble to the
peak, a whoosh at each bank reversal, six clicks for the entry masses; the mortar's crack and the chute's snap, the
heat shield let go; the back shell's release, the engines' roar under the divert; the bridles' zip, the touchdown thud,
the cut and the flyaway's roar, the far impact; the drill's hammer ticks; thirty laser zaps. Then the parts tour.

    python run_sfx.py <repo>/teardown/curiosity-shared/score.py

Every time comes from curiosity-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bang, bed, chords, hiss, hz, motor, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../curiosity-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "curiosity-score.wav")
TARGET_LUFS = -14.0
SEED = 2012
SR = 48000

CHORDS = chords("Dm9:D1 A1 C2 E2 F2/D0", "Bbmaj7:Bb0 F1 A1 D2 F2/Bb0", "Fadd9:F1 C2 G2 A2 C3/F0", "Csus:C1 G1 C2 F2 G2/C1")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("G5")), (3.5, hz("D5"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2600)
    d0 = int(ev["entryStart"] * SR)
    td = int(ev["td"] * SR)
    end = int((D - 2.5) * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.55
            if d0 <= k < td:
                g = 0.36  # the descent: the bed steps back under the sounds
            elif k >= td:
                g = min(0.6, 0.36 + 0.24 * (k - td) / (2.0 * SR))
            if k > end:
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.14)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the cruise stage leaves, the two masses
    mix.put(ev["csSep"], click(900, 0.04), 0.06)
    mix.put(ev["csSep"] + 0.02, thud(85, 0.12, 0.4), 0.04)
    for i in range(2):
        mix.put(ev["cbm"] + i * 0.18, click(700 - 80 * i, 0.03), 0.045)

    # the entry: the rumble to the peak, whooshes at the bank reversals, six clicks at SUFR
    mix.put(ev["entryStart"] - 0.3, whoosh(0.9, 2400, 500, 0.3), 0.03)
    mix.put(ev["entry"], rumble(ev["chuteStart"] - ev["entry"], lambda t: 38.0 + 30 * min(1.0, t / 5.5), 1.0), 0.055)
    mix.put(ev["entry"], hiss(ev["chuteStart"] - ev["entry"], 3500, 1.0), 0.012)
    for b in ("bank1", "bank2"):
        mix.put(ev[b] - 0.2, whoosh(0.8, 1800, 500, 0.3), 0.03)
    for t in tl["ebms"]:
        mix.put(t, click(1100, 0.025), 0.04)

    # the chute, the heat shield
    mix.put(ev["mortar"], bang(0.7, seed=3), 0.05)
    mix.put(ev["mortar"] + 0.05, whoosh(0.9, 3000, 600, 0.3), 0.035)
    mix.put(ev["chute"], thud(58, 0.28, 0.7), 0.055)
    mix.put(ev["hs"], click(560, 0.06), 0.045)
    mix.put(ev["hs"] + 0.05, whoosh(1.2, 1500, 300, 0.3), 0.025)
    mix.put(ev["chuteStart"], bandnoise(int((ev["bss"] - ev["chuteStart"]) * SR), lambda k: 280, q=0.5), 0.011)

    # the back shell lets go, the engines
    mix.put(ev["bss"], click(1300, 0.03), 0.05)
    mix.put(ev["bss"] + 0.02, thud(120, 0.1, 0.4), 0.03)
    mix.put(ev["light"], whoosh(0.6, 3400, 900, 0.2), 0.04)
    mix.put(ev["light"], rumble(ev["td"] - ev["light"] + 1.2, lambda t: 58.0, 1.0), 0.05)
    mix.put(ev["light"], hiss(ev["td"] - ev["light"] + 1.2, 2600, 1.0), 0.01)

    # the sky crane: the bridles pay out, the touchdown, the cut, the flyaway, the far impact
    mix.put(ev["rsep"], click(1700, 0.02), 0.05)
    mix.put(ev["rsep"] + 0.05, bandnoise(int((ev["bridle"] - ev["rsep"]) * SR), lambda k: 2200 - 1200 * k / ((ev["bridle"] - ev["rsep"]) * SR), q=1.4), 0.012)
    mix.put(ev["bridle"], thud(160, 0.08, 0.3), 0.03)
    mix.put(ev["td"], thud(52, 0.32, 0.9), 0.06)
    mix.put(ev["td"] + 0.3, chime([hz("D5"), hz("F5"), hz("A5")], 3.0, 0.6), 0.03)
    mix.put(ev["cut"], click(2000, 0.02), 0.06)
    mix.put(ev["pitch"], rumble(ev["burnEnd"] - ev["pitch"] + 0.8, lambda t: 70.0, 1.0), 0.06)
    mix.put(ev["pitch"], whoosh(1.4, 3000, 700, 0.3), 0.04)
    mix.put(ev["crash"] + 0.4, thud(40, 0.6, 1.0), 0.04)
    mix.put(ev["crash"] + 0.4, bandnoise(int(1.2 * SR), lambda k: 500, q=0.5), 0.014)

    # the drill: the arm's motor, then the hammer ticks
    mix.put(ev["drillStart"] + 0.4, motor(2.2, 200, 1100, 9), 0.012)
    n = int((ev["drill1"] - ev["drill0"]) * 9)
    for i in range(n):
        mix.put(ev["drill0"] + i / 9.0, click(2600 + 300 * (i % 2), 0.01), 0.012)
    mix.put(ev["drill0"], motor(ev["drill1"] - ev["drill0"], 420, 2400, 21), 0.008)

    # the laser: one zap a shot
    mix.put(ev["laserStart"] + 0.5, motor(1.6, 260, 1400, 12), 0.01)
    for t in tl["shots"]:
        mix.put(t, blip(hz("E7"), 0.03, 0.01), 0.012)
        mix.put(t, click(5200, 0.008), 0.02)

    # the studio
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("D5"), hz("A5"), hz("D6")], 2.6, 0.6), 0.03)
    for t in tl["parts"]:
        mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
