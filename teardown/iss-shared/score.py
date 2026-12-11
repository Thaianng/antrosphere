"""Score for the ISS teardown film: a wide, calm bed in D major (a home in orbit), and the station as sound.
The orbit: a low air-handling hum under the day pass, a soft swell at sunset and a hush through the night. The parts tour
rides the bed with soft ticks; a sweep for the section. The walk: the cabin's fans (a steady pink hum that the station
never switches off), a soft hatch clunk at each module boundary. The Cupola: the hum thins, a chime as the windows open on
Vietnam; the end card settles on the tonic.

    python run_sfx.py <repo>/teardown/iss-shared/score.py

Every time comes from iss-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import blip, chime, click, riser, whoosh

TIMELINE = "../iss-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "iss-score.wav")
TARGET_LUFS = -14.0
SEED = 2025
SR = 48000

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm11:B1 F#2 A2 D3 E3/B0", "Gmaj7#11:G1 D2 F#2 B2 C#3/G0", "A6sus:A1 E2 F#2 B2 D3/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F#5")), (2.5, hz("E5")), (3.5, hz("D5"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=3200)
    # the bed: open over the orbit, thinner through the night, full in the studio, soft inside, settling at the card
    n0 = int(ev["sunset"] * SR)
    n1 = int(ev["studio"] * SR)
    w0 = int(ev["tourStart"] * SR)
    w1 = int(ev["cupolaStart"] * SR)
    c0 = int(ev["card"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 1.0
            if n0 <= k < n1:
                g = 0.55
            elif w0 <= k < w1:
                g = 0.7
            elif k >= c0:
                g = max(0.0, 1 - (k - c0) / (2.6 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.015)

    # the orbit: the station's hum, a swell into sunset
    mix.put(0, rumble(ev["studio"], lambda t: 58.0, 1.0), 0.02)
    mix.put(ev["side"] - 0.3, whoosh(0.9, 2200, 500, 0.3), 0.025)
    mix.put(ev["sunset"] - 1.2, riser(1.4, 220, 1400), 0.02)
    mix.put(ev["sunset"], chime([hz("D5"), hz("A5")], 2.4, 0.8), 0.02)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour; the section sweep
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["tourStart"]:
            mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
    mix.put(ev["section"], riser(1.4, 300, 2600), 0.02)
    mix.put(ev["tourStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the walk: the fans that never stop, a hatch clunk at each module
    L = ev["cupolaStart"] - ev["tourStart"]
    mix.put(ev["tourStart"], hiss(L, 1800, 1.0), 0.006)
    mix.put(ev["tourStart"], rumble(L, lambda t: 96.0, 1.0), 0.012)
    for k in ("zarya", "unity", "destiny", "harmony", "kibo"):
        mix.put(ev[k], thud(70, 0.25, 0.6), 0.03)
        mix.put(ev[k] + 0.04, click(900, 0.03), 0.02)

    # the Cupola: the windows open on Vietnam; the station from outside; the card
    mix.put(ev["cupolaOut"] - 0.2, whoosh(1.0, 1800, 400, 0.3), 0.025)
    mix.put(ev["cupolaOut"] + 0.2, chime([hz("D5"), hz("F#5"), hz("A5")], 2.2, 0.8), 0.035)
    mix.put(ev["vn"], chime([hz("A5"), hz("D6")], 1.8, 0.7), 0.025)
    mix.put(ev["ext"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)
    mix.put(ev["card"], chime([hz("D4"), hz("A4"), hz("D5"), hz("F#5")], 3.0, 0.9), 0.045)
