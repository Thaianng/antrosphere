"""Score for the Crew Dragon Demo-2 teardown film: an open Emaj9 bed at 70 bpm, under it the flight as sound. Soft
clicks on the studio parts; the crew arm's hydraulic sigh; 9 Merlins building into one deep impact as the clamps let go;
MECO as a sudden quiet, the separation's thud and the vacuum Merlin's thin hum; the spring push off stage 2 and the
nose cone's latch; the docking: a held breath of air, the soft-capture's metal touch and the 12 hooks clicking in turn
with a wide chord; the trunk's release; the forward Dracos' rasp in the night; the plasma's rising roar and its fade;
the drogue and main mortars, the canopies' whoosh; the splash; the ship's winch.

    python run_sfx.py <repo>/teardown/dragon-shared/score.py

Every time comes from dragon-film/timeline.json, which mirrors film.js (SCRIPT and the flight clock).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, chime, click, impact, riser, whoosh

TIMELINE = "../dragon-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "dragon-score.wav")
TARGET_LUFS = -14.0
SEED = 2020
SR = 48000

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]


def roar(dur, level_at, centre=230, base=34):
    """A rocket's roar: dark band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=0.45)
    low = rumble(dur, lambda t: base + 5 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.45 * low[k]) for k in range(n)]


def env(L, a=0.3, r=0.4, g=1.0):
    return lambda t: g * min(1, max(0, t / a)) * min(1, max(0, (L - t) / r))


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b = tl["burns"]
    left, right, low, drums = bed(dur, 70, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)

    # the crew access arm swinging back
    mix.put(ev["arm"] + 0.3, hiss(2.4, 1300, 0.8), 0.025)

    # 9 Merlins, the clamps, the climb
    a, z = b["ascent"]
    mix.put(a - 1.0, riser(1.0, 160, 3400), 0.05)
    L = z - a + 0.1
    lift = ev["liftoff"] - a

    def merlins(t):
        return min(1, max(0, t / 0.8)) * min(1, max(0, (L - t) / 0.15)) * (1 - 0.45 * min(1, max(0, (t - lift - 2) / 3)))

    mix.put(a, roar(L, merlins), 0.15)
    mix.put(ev["liftoff"], impact(1.8), 0.17)

    # staging: the roar stops at MECO, the separation's thud, the vacuum Merlin's thin hum
    m = ev["meco"]
    mix.put(ev["climbEnd"], roar(m - ev["climbEnd"] + 0.1, env(m - ev["climbEnd"] + 0.1, 0.15, 0.1, 0.5), centre=320, base=46), 0.07)
    mix.put(ev["sep"], thud(88, 0.05, 0.45), 0.09)
    mix.put(ev["sep"], click(1800, 0.03), 0.05)
    a, z = b["s2"]
    mix.put(a, roar(z - a, env(z - a, 0.3, 0.2, 0.35), centre=400, base=54), 0.06)

    # Dragon's spring push, the nose cone's latch
    mix.put(ev["dragonSep"], thud(120, 0.04, 0.3), 0.07)
    mix.put(ev["dragonSep"] + 0.02, click(2600, 0.02), 0.05)
    mix.put(ev["noseOpen"], click(1600, 0.03), 0.06)
    mix.put(ev["noseOpen"] + 0.05, hiss(1.2, 900, 0.6), 0.015)

    # the docking: soft capture's touch, then the 12 hooks in turn and a wide chord
    mix.put(ev["contact"] - 2.0, riser(2.0, 300, 1800), 0.025)
    mix.put(ev["contact"], thud(70, 0.06, 0.5), 0.1)
    mix.put(ev["contact"], click(3000, 0.02), 0.06)
    for i in range(12):
        mix.put(ev["hard"] - 1.6 + i * 0.12, click(2100 + 40 * (i % 3), 0.02), 0.045)
    mix.put(ev["hard"] + 0.1, chime([hz("E4"), hz("B4"), hz("G#5")], 2.8, 0.9), 0.07)

    # the return: the trunk let go; the forward Dracos' rasp
    mix.put(ev["trunk"] + 0.1, thud(110, 0.04, 0.35), 0.07)
    mix.put(ev["trunk"] + 0.1, click(2200, 0.02), 0.04)
    a, z = b["deorbit"]
    mix.put(a, roar(z - a, env(z - a, 0.4, 0.4, 0.45), centre=900, base=70), 0.05)
    mix.put(ev["noseClose"], click(1500, 0.03), 0.06)

    # the plasma: a roar that rises to peak heating and fades as the capsule slows
    p0, p1 = ev["plasma"], ev["plasmaEnd"]
    P = p1 - p0
    mix.put(p0, roar(P, lambda t: min(1, t / (0.45 * P)) * max(0, min(1, (P - t) / (0.5 * P))), centre=180, base=30), 0.15)
    mix.put(p0, whoosh(P, 300, 1800, 0.5), 0.03)

    # the chutes: the mortars' bang and the canopies filling
    mix.put(ev["drogue"], impact(1.0), 0.09)
    mix.put(ev["drogue"] + 0.3, whoosh(1.6, 500, 2600, 0.5), 0.05)
    mix.put(ev["main"], impact(1.2), 0.1)
    mix.put(ev["main"] + 0.4, whoosh(2.4, 300, 2000, 0.6), 0.06)
    mix.put(ev["main"] + 0.6, hiss(3.0, 1600, 0.7), 0.02)

    # the splash
    z = ev["splash"]
    mix.put(z, impact(1.4), 0.11)
    sp = bandnoise(int(2.6 * SR), lambda k: 650, q=0.5)
    mix.put(z + 0.03, [v * min(1, k / 300) * (1 - k / len(sp)) ** 2 for k, v in enumerate(sp)], 0.08)
    mix.put(z + 0.3, chime([hz("C#4"), hz("G#4"), hz("E5")], 2.6, 0.8), 0.05)

    # the ship's winch, the capsule settling into the nest, the last chord
    mix.put(ev["lift"] + 0.5, rumble(3.6, lambda t: 60 + 8 * min(1, t / 3), 0.8), 0.05)
    mix.put(ev["nest"] - 0.4, thud(80, 0.06, 0.4), 0.06)
    mix.put(ev["nest"] + 0.2, chime([hz("E3"), hz("B3"), hz("G#4"), hz("D#5")], 3.6, 0.9), 0.06)
