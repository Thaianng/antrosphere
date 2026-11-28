"""Score for the Freedom 7 (Mercury-Redstone 3) teardown film: a bright bed in F major at 66 bpm. Soft clicks as each
part opens; a riser into the Redstone's A-7 roar, held through the climb and thinning with the air; a hard bang for the
tower's escape motor at cutoff and the posigrade pop at separation; a chime at the top of the arc. On the way home:
the three retros, each its own short rush, 5 s apart on the clock; the pack's straps letting go; the plasma as a deep
rumble peaking at 11 g; the drogue's crack, the main's long whoosh, the splash; the bed resolves on F major.

    TEARDOWN_OUT=<repo>/teardown-out python run_sfx.py <repo>/teardown/mr3-shared/score.py

Every time comes from mr3-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../mr3-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "mr3-score.wav")
TARGET_LUFS = -14.0
SEED = 1961
SR = 48000

CHORDS = chords("Fmaj9:F2 C3 E3 G3 A3/F1", "Dm7:D2 A2 C3 F3/D1", "A#maj7:A#1 F2 A2 D3/A#0", "C7sus:C2 G2 A#2 F3/C1")
MOTIF = [(0.5, hz("C5")), (1.5, hz("A4")), (2.5, hz("G4"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    """Band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b0, b1 = tl["burn"]
    left, right, low, drums = bed(dur, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    p0 = ev["gmax"] - 2.0  # the plasma: from the glow's onset to the drogue
    spans = [(b0, b1), (ev["retro1"], ev["retroEnd"]), (p0, ev["drogue"])]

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
        mix.put(t, blip(hz("F5"), 0.1, 0.04), 0.03)
    for t in tl["section"] + tl["exploded"]:
        mix.put(t, whoosh(0.7, 600, 2400, 0.25), 0.03)

    # ignition to cutoff: the A-7 (alcohol and LOX, one chamber) roar
    mix.put(b0 - 1.0, riser(1.0, 120, 1800), 0.05)
    mix.put(b0, impact(1.2), 0.09)
    L = b1 - b0

    def roar(x):
        lift = min(1.0, x / 1.0)
        thin = 1.0 - 0.55 * min(1.0, max(0.0, (x - 6.0) / (L - 6.0)))
        tail = min(1.0, max(0.0, (L - x) / 0.15))
        return lift * thin * tail

    mix.put(b0, rush(L, roar, 140, 0.4, 34), 0.16)
    mix.put(b0, hiss(L, 2600, 1.0), 0.03)
    mix.put(ev["lift"], thud(60, 0.1, 0.5), 0.1)
    mix.put(ev["maxq"], thud(90, 0.04, 0.3), 0.05)
    # cutoff, the escape tower fired away, the posigrade pop at separation
    mix.put(ev["cutoff"], blip(hz("C6"), 0.4, 0.15), 0.04)
    mix.put(ev["tower"], impact(0.9), 0.1)
    mix.put(ev["tower"], whoosh(1.4, 2600, 500, 0.4), 0.06)
    mix.put(ev["sep"], impact(0.4), 0.07)
    mix.put(ev["sep"], whoosh(1.2, 900, 250, 0.35), 0.04)
    mix.put(ev["turn"], whoosh(1.6, 300, 700, 0.3), 0.02)
    mix.put(ev["arc"] + 14.4, chime([hz("F5"), hz("A5"), hz("C6")], 1.6, 0.8), 0.035)

    # the way home: three retros, each 10 s, 5 s apart (compressed by the film's clock)
    for key in ("retro1", "retro2", "retro3"):
        mix.put(ev[key], impact(0.5), 0.05)
    r0, r1 = ev["retro1"], ev["retroEnd"]
    starts = [ev["retro1"], ev["retro2"], ev["retro3"]]

    def retro(x):
        t = r0 + x
        n = sum(1 for s in starts if t >= s)
        return min(1.0, x / 0.1) * (0.5 + 0.25 * n) * min(1.0, max(0.0, (r1 - r0 - x) / 0.15))

    mix.put(r0, rush(r1 - r0, retro, 650, 0.5, 58), 0.08)
    mix.put(ev["pack"], impact(0.6), 0.07)
    mix.put(ev["pack"] + 0.1, whoosh(1.0, 1400, 400, 0.3), 0.04)
    pl = ev["drogue"] - p0
    peak = ev["gmax"] - p0
    mix.put(p0, rush(pl, lambda x: min(1.0, x / 0.6) * (0.5 + 0.5 * max(0.0, 1.0 - abs(x - peak) / (0.6 * pl))) * min(1.0, max(0.0, (pl - x) / 0.3)), 170, 0.4, 30), 0.14)
    mix.put(p0, hiss(pl, 3200, 1.0), 0.02)
    mix.put(ev["drogue"], impact(0.5), 0.07)
    mix.put(ev["drogue"], whoosh(0.7, 1600, 3200, 0.25), 0.03)
    mix.put(ev["main"], whoosh(1.4, 200, 1400, 0.4), 0.05)
    mix.put(ev["main"] + 0.6, thud(80, 0.05, 0.3), 0.06)
    mix.put(ev["splash"], thud(55, 0.1, 0.6), 0.1)
    mix.put(ev["splash"], whoosh(1.6, 2400, 500, 0.45), 0.06)
    mix.put(dur - 2.6, chime([hz("F5"), hz("A5"), hz("C6")], 1.5, 0.9), 0.05)
