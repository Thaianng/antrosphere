"""Score for the Mir teardown film: a slow, wide bed in D minor (an old station, a long stay), and the station as sound.
The orbit: the air-handling hum under the pass over Vietnam. The build: a soft docking thud and latch click each time a
module arrives, a low motor whirr while the Lyappa arm swings it to its side port. The section: a sweep. The walk: the
Core's fans, a clunk at each zone. The collision: the bed drops out, a low tension rises as Progress M-34 closes in, a
heavy hit with a metal scrape, then the hiss of air leaking from Spektr that stops when the hatch is shut; the station
from outside; the end card settles on the tonic.

    python run_sfx.py <repo>/teardown/mir-shared/score.py

Every time comes from mir-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import blip, chime, click, riser, whoosh

TIMELINE = "../mir-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "mir-score.wav")
TARGET_LUFS = -14.0
SEED = 1986
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3/Bb0", "Fmaj9:F1 C2 E2 G2 A2/F0", "C6sus:C2 G2 A2 D3/C1")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5")), (3.5, hz("D5"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 68, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=3000)
    # the bed: open over the orbit and the build, soft inside, gone for the collision, back for the outside and the card
    w0 = int(ev["walk"] * SR)
    x0 = int(ev["crashStart"] * SR)
    x1 = int(ev["ext"] * SR)
    c0 = int(ev["card"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 1.0
            if w0 <= k < x0:
                g = 0.7
            elif x0 <= k < x1:
                g = max(0.08, 1 - (k - x0) / (1.5 * SR)) if k < x0 + 1.5 * SR else 0.08
            elif x1 <= k < c0:
                g = min(1.0, 0.08 + (k - x1) / (1.5 * SR))
            elif k >= c0:
                g = max(0.0, 1 - (k - c0) / (2.6 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.015)

    # the orbit: the station's hum
    mix.put(0, rumble(ev["buildStart"], lambda t: 58.0, 1.0), 0.02)
    mix.put(ev["side"] - 0.3, whoosh(0.9, 2200, 500, 0.3), 0.025)
    mix.put(ev["buildStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the build: a thud and latch at every docking, a motor whirr through every Lyappa swing
    for d in tl["docks"]:
        mix.put(d["t"], thud(62, 0.32, 0.7), 0.045)
        mix.put(d["t"] + 0.05, click(1100, 0.03), 0.025)
    mix.put(ev["dockingModule"], thud(70, 0.25, 0.6), 0.03)
    for s in tl["swings"]:
        L = max(0.3, s["end"] - s["t"])
        mix.put(s["t"], rumble(L, lambda t, L=L: 120.0 + 60.0 * t / L, 1.0), 0.02)
        mix.put(s["end"], click(800, 0.03), 0.02)

    # the section sweep; the walk: the fans, a clunk at each zone
    mix.put(ev["plan"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["sectionOn"], riser(1.4, 300, 2600), 0.02)
    L = ev["crashStart"] - ev["walk"]
    mix.put(ev["walk"], hiss(L, 1800, 1.0), 0.006)
    mix.put(ev["walk"], rumble(L, lambda t: 96.0, 1.0), 0.012)
    for k in ("wardroom", "post", "node"):
        mix.put(ev[k], thud(80, 0.2, 0.5), 0.022)
        mix.put(ev[k] + 0.03, blip(hz("D6"), 0.07, 0.04), 0.012)

    # the collision: tension, the hit, the scrape, the leak until the hatch closes
    mix.put(ev["crashStart"] - 0.3, whoosh(1.0, 1800, 300, 0.3), 0.03)
    T = ev["impact"] - ev["crashStart"]
    mix.put(ev["crashStart"], rumble(T, lambda t, T=T: 40.0 + 25.0 * t / T, 1.0), 0.03)
    mix.put(ev["impact"] - 1.6, riser(1.6, 120, 900), 0.025)
    mix.put(ev["impact"], thud(45, 0.9, 1.0), 0.11)
    mix.put(ev["impact"], hiss(0.35, 5000, 1.0), 0.04)
    mix.put(ev["impact"] + 0.08, click(420, 0.06), 0.04)
    mix.put(ev["scrape"], rumble(0.9, lambda t: 210.0 - 80.0 * t, 1.0), 0.03)
    leak = ev["hatch"] - ev["impact"] - 0.2
    mix.put(ev["impact"] + 0.2, hiss(leak, 4200, 1.0), 0.016)
    mix.put(ev["hatch"], thud(75, 0.35, 0.7), 0.05)
    mix.put(ev["hatch"] + 0.04, click(700, 0.04), 0.03)

    # outside; the card
    mix.put(ev["ext"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)
    mix.put(ev["ext"] + 0.2, chime([hz("D5"), hz("F5"), hz("A5")], 2.4, 0.8), 0.03)
    mix.put(ev["card"], chime([hz("D4"), hz("A4"), hz("D5"), hz("F5")], 3.0, 0.9), 0.045)
