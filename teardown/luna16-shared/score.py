"""Score for the Luna 16 teardown film: a dark, patient bed in E minor for the night landing and the drill, opening to G
for the return. Accents: the KTDU-417's low roar through the braking burn, silence for the free fall, the restart, the
verniers' thin hiss, a thud at touchdown; the lamps' click; the drill as a soft rhythmic grind for 7 minutes (time-
lapsed); the hatch's latch; the return rocket's roar for 53 s; the capsule's pyro pop at separation; a rising rush of
noise for the entry; the chutes' snaps; a soft thump on the steppe; the studio chime and a blip per part.

    python run_sfx.py <repo>/teardown/luna16-shared/score.py

Every time comes from luna16-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../luna16-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "luna16-score.wav")
TARGET_LUFS = -14.0
SEED = 1970
SR = 48000

CHORDS = chords("Em9:E1 B1 D2 F#2 G2/E0", "Cmaj7:C1 G1 B1 E2 G2/C0", "Gadd9:G1 D2 A2 B2 D3/G0", "Dsus:D1 A1 D2 G2 A2/D1")
MOTIF = [(0.5, hz("B5")), (1.5, hz("D6")), (2.5, hz("E6")), (3.5, hz("G6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 64, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2400)
    h0 = int(ev["homeStart"] * SR)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.5
            if h0 <= k < s0:
                g = 0.6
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

    # the braking burn, the cut-off
    mix.put(ev["brake"] - 0.05, thud(62, 0.25, 0.5), 0.04)
    mix.put(ev["brake"], rumble(ev["cut1"] - ev["brake"], lambda t: 44.0 + 4.0 * min(1.0, t / 2.0), 1.0), 0.04)
    mix.put(ev["cut1"], click(700, 0.04), 0.04)
    # the restart at 600 m, the verniers, touchdown
    mix.put(ev["relight"] - 0.05, thud(66, 0.2, 0.5), 0.04)
    mix.put(ev["relight"], rumble(ev["mainOff"] - ev["relight"], lambda t: 48.0, 1.0), 0.04)
    mix.put(ev["mainOff"], click(760, 0.03), 0.03)
    mix.put(ev["mainOff"], hiss(ev["vernOff"] - ev["mainOff"], 3000, 1.0), 0.008)
    mix.put(ev["td"], thud(55, 0.3, 0.6), 0.06)
    mix.put(ev["td"] + 0.1, chime([hz("E6"), hz("G6"), hz("B6")], 2.6, 0.6), 0.03)

    # the lamps, the drill
    mix.put(ev["lamps"], click(1400, 0.02), 0.04)
    mix.put(ev["swing0"], whoosh(1.2, 900, 300, 0.5), 0.015)
    t = ev["drill0"]
    while t < ev["drill1"]:
        mix.put(t, bandnoise(int(0.09 * SR), lambda k: 900.0, q=1.2), 0.012)
        t += 0.18
    mix.put(ev["back0"], whoosh(1.6, 800, 300, 0.6), 0.015)
    mix.put(ev["insert1"], click(1000, 0.03), 0.04)
    mix.put(ev["shut"], thud(90, 0.15, 0.4), 0.04)
    mix.put(ev["shut"], click(1200, 0.02), 0.03)

    # the lift-off
    mix.put(ev["lift"] - 0.05, thud(60, 0.3, 0.5), 0.05)
    mix.put(ev["lift"], rumble(ev["burnEnd"] - ev["lift"], lambda t: 46.0 + 6.0 * min(1.0, t / 3.0), 1.0), 0.05)
    mix.put(ev["burnEnd"], click(700, 0.04), 0.035)

    # the separation, the entry, the chutes, the landing
    mix.put(ev["capSep"], click(1100, 0.03), 0.06)
    mix.put(ev["capSep"] + 0.02, thud(90, 0.12, 0.4), 0.04)
    a = ev["entry"]
    d = max(1.0, ev["drogue"] - a - 0.5)
    mix.put(a, bandnoise(int(d * SR), lambda k: 300 + 2200 * min(1.0, k / (d * 0.5 * SR)) * max(0.2, 1.0 - k / (d * SR)), q=0.6), 0.03)
    mix.put(ev["drogue"], whoosh(0.5, 2400, 600, 0.2), 0.04)
    mix.put(ev["drogue"], click(900, 0.03), 0.04)
    mix.put(ev["main"], whoosh(0.8, 1800, 400, 0.3), 0.04)
    mix.put(ev["main"] + 0.2, thud(80, 0.15, 0.4), 0.03)
    mix.put(ev["land"], thud(58, 0.3, 0.6), 0.06)
    mix.put(ev["land"] + 0.1, chime([hz("G5"), hz("B5"), hz("D6")], 2.6, 0.6), 0.03)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("E6"), hz("G6"), hz("B6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("E7"), 0.08, 0.04), 0.02)
