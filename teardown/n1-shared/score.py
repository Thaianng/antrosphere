"""Score for the N1 teardown film: a slow, darker bed (D minor, 62 bpm) for a rocket that never made it, and the four
flights as sound. The roar follows the film's own level curve (engines lit, quieter with height, silent in the studio),
so every cut, every shutdown and every dead engine is heard where it is seen. KORD's relays click as it shuts engines
(a sharper, lower pop for a failure); a riser into each ignition and one deep hit at lift-off; the 7L pump burst and
the tail fireball; the escape tower's whoosh; 5L falling back on its pad at night (the heaviest hit, a long rumble);
6L's top tearing off; then near silence and a slow chime over the LK that flew only in Earth orbit.

    python run_sfx.py <repo>/teardown/n1-shared/score.py

Every time comes from n1-film/timeline.json, which mirrors film.js and flight.js.
"""

import os

from sfx.score_kit import bang, bed, chords, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../n1-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "n1-score.wav")
TARGET_LUFS = -14.0
SEED = 1972
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3/Bb0", "Gm9:G2 D3 F3 A3 Bb3/G1", "A7sus:A2 D3 E3 G3/A1")
MOTIF = [(0.5, hz("F5")), (1.5, hz("A5")), (2.5, hz("E5"))]


def roar_curve(level, dur):
    """The flight's roar from the 20 Hz level samples: dark band noise plus a low rumble whose pitch rises with it."""
    n = int(dur * SR)

    def lv(t):
        x = t * 20
        i = int(x)
        if i >= len(level) - 1:
            return level[-1]
        a, b = level[i], level[i + 1]
        return a + (b - a) * (x - i)

    noise = bandnoise(n, lambda k: 200 + 120 * lv(k / SR), q=0.42)
    low = rumble(dur, lambda t: 30 + 9 * lv(t), 1.0)
    crack = bandnoise(n, lambda k: 2400, q=0.7)
    out = []
    for k in range(n):
        g = lv(k / SR)
        out.append(g * (0.9 * noise[k] + 0.45 * low[k]) + g * g * 0.25 * crack[k])
    return out


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 62, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # the parts tour on the pad: a soft tick on each change
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["7Lstart"] - 0.1:
            mix.put(t, blip(hz("A5"), 0.08, 0.04), 0.02)

    # the roar for every flight, from the film's own level curve
    mix.put(0, roar_curve(tl["level"], dur), 0.15)

    # 7L: a riser into ignition, one deep hit as it leaves the table
    mix.put(ev["7Lign"] - 1.4, riser(1.4, 150, 3000), 0.05)
    mix.put(ev["7Llift"], impact(1.8), 0.15)
    # cuts into the other flights: a short whoosh across the cut
    for k in ("3L", "5L", "6L"):
        mix.put(ev[k + "start"] - 0.35, whoosh(0.7, 2400, 400, 0.3), 0.035)
    mix.put(ev["5Llift"], impact(1.2), 0.1)

    # KORD: one relay click per moment it acts (several engines at once is still one relay bank)
    seen = []
    for t, kind in tl["clicks"]:
        if any(abs(t - s) < 0.03 for s in seen):
            continue
        seen.append(t)
        if kind == "fail":
            mix.put(t, bang(0.5, int(t * 100)), 0.05)
        else:
            mix.put(t, click(1500, 0.04), 0.07)

    # 7L: No. 4's pump bursts, the tail goes up, the tower pulls the LOK's descent module away
    mix.put(ev["7Lpump4"], bang(1.0, 4), 0.1)
    mix.put(ev["7Lboom"] - 0.02, impact(2.4), 0.2)
    mix.put(ev["7Lboom"], thud(40, 0.35, 1.6), 0.18)
    mix.put(ev["7Lsas"], whoosh(1.6, 500, 4200, 0.4), 0.07)
    # 3L: KORD shuts all 28 (the clicks above), the tower fires
    mix.put(ev["3Lsas"], whoosh(1.4, 500, 4000, 0.4), 0.05)
    # 5L: the tower fires while it still climbs, then it falls back on the pad: the heaviest hit, a long low rumble
    mix.put(ev["5Lsas"], whoosh(1.4, 500, 4000, 0.4), 0.05)
    mix.put(ev["5Lboom"] - 0.03, impact(3.0), 0.26)
    mix.put(ev["5Lboom"], thud(34, 0.5, 2.2), 0.24)
    mix.put(ev["5Lboom"] + 0.1, rumble(ev["5Lend"] - ev["5Lboom"], lambda t: 28 + 6 * max(0.0, 1 - t / 2), 1.0), 0.05)
    # 6L: the top tears off at the B/V lattice
    mix.put(ev["6Lboom"], impact(1.6), 0.13)
    mix.put(ev["6Lboom"], thud(52, 0.2, 0.8), 0.1)

    # the LK: near silence, a slow chime
    mix.put(ev["lk"] - 0.4, whoosh(1.0, 2400, 400, 0.3), 0.035)
    mix.put(ev["lk"] + 1.6, chime([hz("D5"), hz("F5"), hz("A5"), hz("C6")], 3.4, 0.9), 0.06)
