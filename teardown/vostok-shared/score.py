"""Score for the Vostok 1 teardown film: a morning bed in D minor at 64 bpm. Soft clicks as each part opens; the
igniters' crackle at the command; the preliminary flutter; a riser into the roar, held through the climb and thinning
with the air; a thud for the Korolev cross and a pop for the fairing; a blip at core cutoff and Block E's thinner,
higher rush to orbit; silence and a chime when the craft is let go. On the way home: the TDU's short hard burn, the
tumble as a slow whoosh, the straps' pyro bang, the plasma as a deep rumble, two pops at 7 km (the hatch, the seat)
and the canopy snap; the bed resolves to D major.

    TEARDOWN_OUT=<repo>/teardown-out python run_sfx.py <repo>/teardown/vostok-shared/score.py

Every time comes from vostok-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../vostok-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "vostok-score.wav")
TARGET_LUFS = -14.0
SEED = 1961
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "A#maj7:A#1 F2 A2 D3/A#0", "Gm9:G1 D2 F2 A2 A#2/G0", "A7sus:A1 E2 G2 D3/A0")
MOTIF = [(0.5, hz("A4")), (1.5, hz("F4")), (2.5, hz("E4"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    """Band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 64, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    # the bed ducks under the engines (command to orbit) and under the plasma (entry to the ejection)
    spans = [(ev["command"], ev["ecut"]), (ev["retro"], ev["retroEnd"]), (ev["entry"] - 0.3, ev["eject"])]

    def duck(t):
        g = 1.0
        for a, z in spans:
            if a - 0.5 < t < a:
                g = min(g, 1.0 - 0.7 * (t - (a - 0.5)) / 0.5)
            elif a <= t <= z:
                g = min(g, 0.3)
            elif z < t < z + 1.5:
                g = min(g, 0.3 + 0.7 * (t - z) / 1.5)
        return g

    k = [duck(i / SR) for i in range(len(left))]
    mix.put_stereo(0, [x * g for x, g in zip(left, k)], [x * g for x, g in zip(right, k)], 0.1)
    mix.put(0, [x * g for x, g in zip(low, k)], 0.08)
    mix.put(0, drums, 0.02)

    for t in tl["parts"]:
        mix.put(t, blip(hz("D5"), 0.1, 0.04), 0.03)
    for t in tl["section"] + tl["exploded"]:
        mix.put(t, whoosh(0.7, 600, 2400, 0.25), 0.03)

    # the command, the preliminary flutter
    mix.put(ev["command"], impact(0.5), 0.05)
    mix.put(ev["command"], hiss(1.0, 5000, 1.0), 0.03)
    p0, p1 = tl["pre"]
    mix.put(p0, rush(p1 - p0, lambda x: 0.45 * min(1, x / 0.4) * (0.75 + 0.25 * ((x * 7.3) % 1.0)), 140, 0.5, 30), 0.08)
    # the roar to core cutoff
    b0, b1 = tl["burn"]
    mix.put(b0 - 1.0, riser(1.0, 120, 1800), 0.05)
    mix.put(b0 + 0.4, impact(1.4), 0.1)
    L = b1 - b0
    sep = ev["sep"] - b0

    def roar(x):
        lift = min(1.0, x / 1.2)
        thin = 1.0 - 0.6 * min(1.0, max(0.0, (x - 8.0) / (L - 8.0)))
        after = 0.7 if x > sep else 1.0
        tail = min(1.0, max(0.0, (L - x) / 0.2))
        return lift * thin * after * tail

    mix.put(b0, rush(L, roar, 120, 0.4, 32), 0.16)
    mix.put(b0, hiss(L, 2600, 1.0), 0.03)
    mix.put(ev["lift"], thud(60, 0.1, 0.5), 0.1)
    mix.put(ev["supports"], impact(0.9), 0.05)
    mix.put(ev["mainstage"], whoosh(1.0, 300, 1200, 0.3), 0.04)
    mix.put(ev["maxq"], thud(90, 0.04, 0.3), 0.05)
    mix.put(ev["sep"], thud(48, 0.12, 0.7), 0.12)
    mix.put(ev["sep"], whoosh(1.6, 1800, 300, 0.4), 0.05)
    mix.put(ev["fairing"], impact(0.5), 0.05)
    mix.put(ev["fairing"], whoosh(1.0, 2200, 600, 0.3), 0.03)
    # hot staging: Block E lights in the truss, the core falls away; Block E's rush to orbit
    mix.put(ev["cutoff"], blip(hz("D5"), 0.4, 0.15), 0.04)
    mix.put(ev["eign"], impact(0.8), 0.07)
    mix.put(ev["coresep"], whoosh(1.4, 900, 200, 0.4), 0.05)
    e0, e1 = ev["eign"], ev["ecut"]
    mix.put(e0, rush(e1 - e0, lambda x: min(1.0, x / 0.4) * min(1.0, max(0.0, (e1 - e0 - x) / 0.2)), 420, 0.5, 46), 0.09)
    mix.put(ev["ecut"], blip(hz("A5"), 0.5, 0.2), 0.04)
    mix.put(ev["release"], impact(0.4), 0.04)
    mix.put(ev["release"] + 0.3, chime([hz("D5"), hz("F5"), hz("A5")], 1.6, 0.8), 0.04)

    # the way home
    r0, r1 = ev["retro"], ev["retroEnd"]
    mix.put(r0, impact(0.6), 0.06)
    mix.put(r0, rush(r1 - r0, lambda x: min(1.0, x / 0.15) * min(1.0, max(0.0, (r1 - r0 - x) / 0.15)), 700, 0.5, 60), 0.08)
    for i in range(3):
        mix.put(r1 + 0.8 + i * 1.1, whoosh(1.0, 400, 900, 0.3), 0.025)
    mix.put(ev["split"], impact(0.9), 0.09)
    mix.put(ev["split"], thud(70, 0.08, 0.4), 0.06)
    p0 = ev["entry"] - 0.3
    pl = ev["eject"] - p0
    mix.put(p0, rush(pl, lambda x: min(1.0, x / 0.6) * (0.6 + 0.4 * min(1.0, x / (0.5 * pl))) * min(1.0, max(0.0, (pl - x) / 0.4)), 180, 0.4, 30), 0.13)
    mix.put(p0, hiss(pl, 3200, 1.0), 0.02)
    mix.put(ev["eject"], impact(0.4), 0.07)
    mix.put(ev["seat"], impact(0.6), 0.08)
    mix.put(ev["seat"], whoosh(0.8, 1200, 3000, 0.25), 0.04)
    mix.put(ev["chute"], whoosh(0.9, 200, 1400, 0.3), 0.05)
    mix.put(ev["chute"] + 0.4, thud(80, 0.05, 0.3), 0.06)
    mix.put(dur - 2.4, chime([hz("D5"), hz("F#5"), hz("A5")], 1.8, 0.9), 0.05)
