"""Score for the Falcon Heavy (Demo, 06/02/2018) teardown film: an open Dmaj9 bed at 72 bpm, under it the flight as
sound. Soft clicks on the studio parts; a hydraulic sigh as the strongback backs off; the side boosters lighting 2 s
before the core and 27 Merlins building into one deep impact as the clamps let go; the side boosters cutting off and
the pushers' double clack; the boostback's roar; the core's MECO as silence and the vacuum Merlin's thinner hum; the
fairing's pyro crack; the side boosters' entry burns; their landing burns, the two sonic booms and a wide chord at the
double touchdown; the core's single engine and the dull hit of the sea; the car in silence over the bed.

    python run_sfx.py <repo>/teardown/falconheavy-shared/score.py

Every time comes from falconheavy-film/timeline.json, which mirrors film.js (SCRIPT and the flight clock).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, chime, click, impact, riser, whoosh

TIMELINE = "../falconheavy-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "falconheavy-score.wav")
TARGET_LUFS = -14.0
SEED = 2018
SR = 48000

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G2 D3 F#3 B3/G1", "A6sus:A2 D3 E3 F#3 B3/A1")
MOTIF = [(0.5, hz("F#5")), (1.5, hz("A5")), (2.5, hz("E5"))]


def roar(dur, level_at, centre=230, base=34):
    """A rocket's roar: dark band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=0.45)
    low = rumble(dur, lambda t: base + 5 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.45 * low[k]) for k in range(n)]


def env(L, a=0.3, r=0.4, g=1.0):
    return lambda t: g * min(1, max(0, t / a)) * min(1, max(0, (L - t) / r))


def boom(level=1.0):
    """A sonic boom: two sharp low thumps ~0.15 s apart (the N-wave's two shocks)."""
    a = thud(52, 0.05, 0.5)
    b = thud(48, 0.05, 0.5)
    k = int(0.15 * SR)
    out = [0.0] * (len(b) + k)
    for i, v in enumerate(a):
        out[i] += v
    for i, v in enumerate(b):
        out[i + k] += 0.85 * v
    return [level * v for v in out]


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b = tl["burns"]
    left, right, low, drums = bed(dur, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)

    # the strongback backing off: a long hydraulic sigh
    mix.put(ev["teRetract"], hiss(2.0, 1400, 0.8), 0.025)

    # 27 Merlins: the sides first, the core 2 s later, the clamps letting go
    a, z = b["ascent"]
    mix.put(a - 1.2, riser(1.2, 160, 3400), 0.05)
    L = z - a + 0.2
    lift = ev["liftoff"] - a
    core = ev["ignCore"] - a

    def sides(t):
        return min(1, max(0, t / 0.8)) * min(1, max(0, (L - t) / 0.2)) * (1 - 0.5 * min(1, max(0, (t - lift - 2) / 4)))

    def centre(t):
        return min(1, max(0, (t - core) / 0.6)) * min(1, max(0, (L - t) / 0.2)) * (1 - 0.5 * min(1, max(0, (t - lift - 2) / 4)))

    mix.put(a, roar(L, sides), 0.13)
    mix.put(a, roar(L, centre, centre=200, base=30), 0.08)
    mix.put(ev["liftoff"], impact(1.8), 0.17)

    # the cut to T+2:31: the core alone, thinner, until the side boosters are pushed off
    c0 = z + 0.2
    c1 = ev["meco"]
    mix.put(c0, roar(c1 - c0, env(c1 - c0, 0.2, 0.15, 0.4), centre=300, base=44), 0.06)
    for dt in (0.0, 0.09):
        mix.put(ev["sideSep"] + dt, thud(90, 0.05, 0.4), 0.08)
        mix.put(ev["sideSep"] + dt, click(1800, 0.03), 0.05)

    # the boostback on 3 engines each
    a, z = b["boostback"]
    mix.put(a, roar(z - a, env(z - a, 0.3, 0.3, 0.6), centre=250, base=40), 0.1)

    # core separation, the MVac, the fairing
    mix.put(ev["coreSep"], thud(85, 0.05, 0.4), 0.08)
    a, z = b["s2"]
    mix.put(a, roar(z - a, env(z - a, 0.3, 0.4, 0.35), centre=380, base=52), 0.06)
    mix.put(ev["fairing"], click(3200, 0.02), 0.08)
    mix.put(ev["fairing"] + 0.05, whoosh(0.8, 2600, 700, 0.3), 0.035)

    # the side boosters' entry burns, then wind
    a, z = b["sideEntry"]
    mix.put(a, roar(z - a, env(z - a, 0.25, 0.3, 0.7), centre=260, base=40), 0.11)
    a2 = b["sideLand"][0]
    mix.put(z, whoosh(a2 - z, 300, 2200, 0.5), 0.04)

    # the landing burns, the double touchdown, the two sonic booms rolling in afterwards
    a, z = b["sideLand"]
    mix.put(a, roar(z - a + 0.2, env(z - a + 0.2, 0.25, 0.25, 0.75), centre=240, base=38), 0.13)
    mix.put(z, thud(46, 0.14, 0.7), 0.15)
    mix.put(z + 0.18, thud(44, 0.12, 0.6), 0.11)
    mix.put(z + 0.1, chime([hz("D4"), hz("A4"), hz("F#5")], 2.6, 0.9), 0.07)
    mix.put(z + 0.3, hiss(4.0, 2200, 0.7), 0.02)
    mix.put(z + 1.4, boom(), 0.12)
    mix.put(z + 2.0, boom(0.8), 0.1)

    # the core: entry burn, wind, one engine, the sea
    a, z = b["coreEntry"]
    mix.put(a, roar(z - a, env(z - a, 0.25, 0.25, 0.6), centre=260, base=40), 0.1)
    mix.put(z, whoosh(1.6, 400, 2000, 0.4), 0.03)
    a, z = b["coreLand"]
    mix.put(a, roar(z - a, env(z - a, 0.2, 0.05, 0.5), centre=300, base=46), 0.09)
    mix.put(z, impact(1.4), 0.12)
    sp = bandnoise(int(2.4 * SR), lambda k: 700, q=0.5)
    mix.put(z + 0.05, [v * min(1, k / 300) * (1 - k / len(sp)) ** 2 for k, v in enumerate(sp)], 0.07)
    mix.put(z + 0.2, chime([hz("B3"), hz("F#4"), hz("D5")], 2.4, 0.8), 0.04)
