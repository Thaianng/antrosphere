"""Score for the V-2 teardown film: a darker bed than the space pages (D minor at 66 bpm: a weapon, not a probe), and
the launch as sound. Soft clicks as each part opens; the igniter's crackle; the Vorstufe as a low, uneven flutter;
the main stage as a rising roar when the pump comes up (with a riser into it), held under the climb and thinning as
the air thins; a sharp drop to the 8-t stage and silence at Brennschluss; wind in the coast; a high whistle growing
on re-entry. The film ends before the impact: no explosion.

    python run_sfx.py <repo>/teardown/v2-shared/score.py

Every time comes from v2-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../v2-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "v2-score.wav")
TARGET_LUFS = -14.0
SEED = 1944
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3/Bb0", "Gm9:G1 D2 F2 A2 Bb2/G0", "A7sus:A1 E2 G2 D3/A0")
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
    left, right, low, drums = bed(dur, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    # the bed ducks under the engine and comes back for the coast
    a, z = ev["main"], ev["arc"]

    def duck(t):
        if t < a - 0.5 or t > z + 1.0:
            return 1.0
        if t < a:
            return 1.0 - 0.7 * (t - (a - 0.5)) / 0.5
        if t > z:
            return 0.3 + 0.7 * (t - z) / 1.0
        return 0.3

    k = [duck(i / SR) for i in range(len(left))]
    mix.put_stereo(0, [x * g for x, g in zip(left, k)], [x * g for x, g in zip(right, k)], 0.1)
    mix.put(0, [x * g for x, g in zip(low, k)], 0.08)
    mix.put(0, drums, 0.02)

    # the parts opening
    for t in tl["parts"]:
        mix.put(t, blip(hz("D5"), 0.1, 0.04), 0.03)
    for t in tl["section"] + tl["exploded"]:
        mix.put(t, whoosh(0.7, 600, 2400, 0.25), 0.03)

    # the igniter crackles; the Vorstufe flutters
    mix.put(ev["igniter"], impact(0.5), 0.05)
    mix.put(ev["igniter"], hiss(1.0, 5000, 1.0), 0.03)
    p0, p1 = tl["pre"]
    L = p1 - p0
    mix.put(p0, rush(L, lambda x: 0.45 * min(1, x / 0.4) * (0.75 + 0.25 * ((x * 7.3) % 1.0)), 140, 0.5, 30), 0.08)
    # the main stage: a riser into the roar, the roar held under the climb, thinning with altitude
    b0, b1 = tl["burn"]
    mix.put(b0 - 1.0, riser(1.0, 120, 1800), 0.05)
    mix.put(b0 + 0.6, impact(1.4), 0.1)
    L = b1 - b0

    def roar(x):
        lift = min(1.0, x / 1.2)
        thin = 1.0 - 0.55 * min(1.0, max(0.0, (x - 6.0) / (L - 6.0)))
        tail = min(1.0, max(0.0, (L - x) / 0.25))
        return lift * thin * tail

    mix.put(b0, rush(L, roar, 120, 0.4, 32), 0.16)
    mix.put(b0, hiss(L, 2600, 1.0), 0.03)
    mix.put(ev["lift"], thud(60, 0.1, 0.5), 0.1)
    mix.put(ev["sonic"], thud(90, 0.04, 0.3), 0.06)
    # Brennschluss: the roar is gone; a single blip
    mix.put(ev["cutoff"], blip(hz("D5"), 0.6, 0.2), 0.05)
    # the coast: thin wind; re-entry: a whistle that rises to the end
    mix.put(ev["arc"], whoosh(2.0, 1600, 400, 0.4), 0.03)
    r0 = ev["reentry"]
    L = dur - r0
    mix.put(r0, rush(L, lambda x: (x / L) ** 1.6, 1800, 0.9, 60), 0.07)
    mix.put(r0, riser(L, 900, 3200), 0.03)
    mix.put(dur - 0.8, chime([hz("D5"), hz("F5"), hz("A5")], 1.0, 0.8), 0.04)
