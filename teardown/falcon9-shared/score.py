"""Score for the Falcon 9 (Starlink 5-12) teardown film: an open Dmaj9 bed at 72 bpm, under it the flight as sound. Soft
clicks on the studio parts; a hydraulic sigh as the strongback tips back; 9 Merlins building and one deep impact as the
clamps let go, the roar thinning through the clouds; MECO as silence, the pneumatic pushers' clack at separation and the
vacuum Merlin's thinner hum; the fairing's pyro crack; the fall as wind; the entry burn on 3 engines; the landing burn on
1, the legs' clunk and a heavy chord at touchdown; on the deck the Octagrabber's motor and the clamp; the parafoil's
rustle and a splash.

    python run_sfx.py <repo>/teardown/falcon9-shared/score.py

Every time comes from falcon9-film/timeline.json, which mirrors film.js (SCRIPT and the flight clock).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, chime, click, impact, riser, whoosh

TIMELINE = "../falcon9-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "falcon9-score.wav")
TARGET_LUFS = -14.0
SEED = 2023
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

    # the strongback tipping back: a long hydraulic sigh
    mix.put(ev["teRetract"], hiss(2.0, 1400, 0.8), 0.025)

    # 9 Merlins: a riser into ignition, the roar building, the clamps letting go, fading with distance
    ign = ev["ign"]
    mix.put(ign - 1.2, riser(1.2, 160, 3400), 0.05)
    a, z = b["ascent"]
    L = z - a + 0.2
    lift = ev["liftoff"] - a

    def merlins(t):
        build = min(1, max(0, t / 0.8))
        fade = min(1, max(0, (L - t) / 0.2))
        far = 1 - 0.55 * min(1, max(0, (t - lift - 2) / 4))
        return build * fade * far

    mix.put(a, roar(L, merlins), 0.15)
    mix.put(ev["liftoff"], impact(1.6), 0.16)

    # separation: the pushers' clack, the MVac's thinner hum
    mix.put(ev["sep"], thud(90, 0.05, 0.4), 0.09)
    mix.put(ev["sep"], click(1800, 0.03), 0.06)
    s2 = ev["s2ign"]
    mix.put(s2, roar(39.0 - s2, env(39.0 - s2, 0.3, 0.4, 0.35), centre=380, base=52), 0.06)
    # the fairing: a pyro crack and the halves drifting off
    mix.put(ev["fairing"], click(3200, 0.02), 0.08)
    mix.put(ev["fairing"] + 0.05, whoosh(0.8, 2600, 700, 0.3), 0.035)

    # the entry burn on 3 engines, then the fall as wind as the air thickens
    a, z = b["entry"]
    mix.put(a, roar(z - a, env(z - a, 0.25, 0.3, 0.7), centre=260, base=40), 0.12)
    mix.put(z, whoosh(b["land"][0] - z, 300, 2200, 0.5), 0.04)

    # the landing burn on 1, the legs, touchdown
    a, z = b["land"]
    mix.put(a, roar(z - a + 0.2, env(z - a + 0.2, 0.25, 0.25, 0.75), centre=240, base=38), 0.13)
    mix.put(ev["legs"], thud(70, 0.06, 0.4), 0.07)
    mix.put(ev["legs"], click(1500, 0.03), 0.05)
    mix.put(ev["touch"], thud(46, 0.14, 0.7), 0.15)
    mix.put(ev["touch"] + 0.1, chime([hz("D4"), hz("A4"), hz("F#5")], 2.6, 0.9), 0.07)
    mix.put(ev["touch"] + 0.2, hiss(5.0, 2200, 0.7), 0.02)

    # the Octagrabber: an electric motor driving out, then the clamp
    og = ev["ogOut"]
    mix.put(og, rumble(ev["ogClamp"] - og, lambda t: 70 + 4 * min(1, t), 1.0), 0.03)
    mix.put(ev["ogClamp"], thud(80, 0.06, 0.4), 0.08)
    mix.put(ev["ogClamp"], click(1200, 0.04), 0.06)

    # the parafoil: fabric in the wind, then the splash
    f = ev["foil"]
    mix.put(f, hiss(5.0, 900, 0.6), 0.025)
    sp = bandnoise(int(1.2 * SR), lambda k: 900, q=0.6)
    mix.put(f + 5.2, [v * min(1, k / 480) * (1 - k / len(sp)) ** 2 for k, v in enumerate(sp)], 0.05)
