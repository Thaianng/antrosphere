"""Score for the Starship IFT-5 teardown film: an open Emaj9 bed at 70 bpm, under it the flight as sound. Soft clicks on
the studio parts; the deluge as a rush of water; 33 Raptors building, one deep impact as the clamps let go and the roar
of the near field falling away; at hot staging a bright crack and the ship's thinner hum; the boostback as a second
roar; a metal note as the ring is dropped; the fall as wind; the landing burn (13, then 3) and a heavy latch chord at
the catch; on the walk round the tower, a quiet motor for the drawworks; the ship's entry as a long hiss, its flip and
3-engine burn, a splash and, 16 s later, a low boom.

    python run_sfx.py <repo>/teardown/starship-shared/score.py

Every time comes from starship-film/timeline.json, which mirrors film.js (SCRIPT and the three flight clocks).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../starship-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "starship-score.wav")
TARGET_LUFS = -14.0
SEED = 2024
SR = 48000

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]


def roar(dur, level_at, centre=230, base=34):
    """A rocket's roar: dark band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=0.45)
    low = rumble(dur, lambda t: base + 5 * level_at(t), 1.0)
    out = []
    for k in range(n):
        t = k / SR
        g = level_at(t)
        out.append(g * (0.9 * noise[k] + 0.45 * low[k]))
    return out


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

    # the studio: a soft click as each part opens
    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)

    # the deluge: water forced up through the steel plate
    a = ev["deluge"]
    mix.put(a, hiss(ev["liftoff"] + 3 - a, 2600, 0.9), 0.035)

    # 33 Raptors: a riser into ignition, the roar building, the clamps letting go
    ign = ev["ign"]
    mix.put(ign - 1.4, riser(1.4, 160, 3400), 0.05)
    a, z = b["ascent"]
    L = z - a + 0.3
    lift = ev["liftoff"] - a

    def raptors(t):
        build = min(1, max(0, t / 1.0))
        fade = min(1, max(0, (L - t) / 0.3))
        far = 1 - 0.5 * min(1, max(0, (t - lift - 3) / 4))
        return build * fade * far

    mix.put(a, roar(L, raptors), 0.15)
    mix.put(ev["liftoff"], impact(1.8), 0.17)
    mix.put(ev["meco1"], thud(66, 0.08, 0.4), 0.05)

    # hot staging: a crack as the ship lights against the ring, its thinner hum
    mix.put(ev["hot"], thud(80, 0.07, 0.5), 0.12)
    mix.put(ev["hot"], whoosh(0.9, 3000, 600, 0.3), 0.05)
    a, z = b["ship"]
    mix.put(a, roar(z - a, env(z - a, 0.2, 0.3, 0.35), centre=340, base=48), 0.06)

    # the boostback: 13 engines, then 3
    a, z = b["bb"]
    mix.put(a, roar(z - a, lambda t, L=z - a, k=ev["bb3"] - a: (0.7 if t < k else 0.35) * min(1, t / 0.3) * min(1, (L - t) / 0.3), centre=260, base=40), 0.11)
    mix.put(ev["hsr"], blip(hz("E6"), 0.35, 0.06), 0.05)
    mix.put(ev["hsr"] + 0.05, whoosh(1.2, 900, 300, 0.3), 0.04)
    # the fall: wind building as the air thickens
    mix.put(ev["apo"] + 1.0, whoosh(ev["land"] - ev["apo"] - 1.0, 300, 2400, 0.5), 0.04)

    # the landing burn: 13, then 3, then the arms; the catch is the heaviest accent in the film
    a, z = b["land"]
    k3 = ev["land3"] - a
    mix.put(a, roar(z - a, lambda t, L=z - a: (0.85 if t < k3 else 0.5) * min(1, t / 0.25) * min(1, (L - t) / 0.25), centre=240, base=38), 0.14)
    mix.put(ev["catch"], thud(48, 0.14, 0.7), 0.16)
    mix.put(ev["catch"], click(1600, 0.04), 0.07)
    mix.put(ev["catch"] + 0.1, chime([hz("E4"), hz("B4"), hz("G#5")], 2.6, 0.9), 0.07)

    # the tower: the drawworks, a low motor under the pulley shot
    mix.put(ev["catch"] + 6.0, rumble(5.0, lambda t: 55 + 3 * min(1, t), 1.0), 0.025)

    # the ship comes home: plasma as a long hiss, the flip, 3 Raptors, the splash and the boom
    a = ev["plateau"] - 2.0
    mix.put(a, hiss(ev["subsonic"] - a, 4200, 1.0), 0.03)
    mix.put(ev["flip"], whoosh(1.0, 400, 2200, 0.3), 0.05)
    a, z = b["flip"]
    mix.put(a, roar(z - a, env(z - a, 0.3, 0.2, 0.6), centre=300, base=44), 0.10)
    sp = bandnoise(int(1.2 * SR), lambda k: 900, q=0.6)
    mix.put(ev["splash"], [v * min(1, k / 480) * (1 - k / len(sp)) ** 2 for k, v in enumerate(sp)], 0.05)
    mix.put(ev["splash"], thud(62, 0.1, 0.5), 0.08)
    if "boom" in ev:
        mix.put(ev["boom"], impact(2.4), 0.14)
        mix.put(ev["boom"], thud(40, 0.2, 0.8), 0.1)
