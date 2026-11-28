"""Score for the Saturn V teardown film: a slow open Dmaj9 bed at 66 bpm, under it the flight as sound. A riser into
the 1-2-2 start, the F-1s building in three steps (centre, then the two pairs), one deep impact at the hold-down
release, the roar of five F-1s with the crackle of the near field, falling to four at the centre cutoff; a thud and a
pop at staging (retros, ullage motors); the J-2s as a hydrogen hiss over a soft hum; a metal ring as the interstage
drops, a whoosh for the tower; the S-IVB's two burns; a gentle blip at orbit; on the way to the Moon the panels'
release, the RCS ticks of the turn-round, a soft latch chord at docking and a chime as Eagle comes free.

    python run_sfx.py <repo>/teardown/saturnv-shared/score.py

Every time comes from saturnv-film/timeline.json, which mirrors film.js (SCRIPT, the two flight clocks).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../saturnv-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "saturnv-score.wav")
TARGET_LUFS = -14.0
SEED = 1969
SR = 48000

CHORDS = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Bm9:B1 F#2 A2 C#3 D3/B0", "Gmaj7:G2 D3 F#3 B3/G1", "A6sus:A2 D3 E3 F#3 B3/A1")
MOTIF = [(0.5, hz("F#5")), (1.5, hz("A5")), (2.5, hz("E5"))]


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


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b = tl["burns"]
    left, right, low, drums = bed(dur, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # the start: a riser, then the five F-1 coming up centre first (1-2-2)
    ign = ev["ign5"]
    mix.put(ign - 1.6, riser(1.6, 160, 3400), 0.05)
    lift = ev["liftoff"]
    a, z = b["f1"]
    L = z - a + 0.4
    ceco = ev["ceco"] - a

    def f1(t):
        build = min(1, max(0, t / 0.8)) * 0.35 + min(1, max(0, (t - 0.4) / 0.8)) * 0.3 + min(1, max(0, (t - 0.8) / 0.8)) * 0.35
        four = 0.85 if t > ceco else 1.0
        fade = min(1, max(0, (L - t) / 0.4))
        # quieter as the rocket climbs away from the near field
        far = 1 - 0.45 * min(1, max(0, (t - (lift - a) - 4) / 10))
        return build * four * fade * far

    mix.put(a, roar(L, f1), 0.14)
    mix.put(lift, impact(1.8), 0.17)
    mix.put(ev["ceco"], thud(66, 0.08, 0.4), 0.06)
    # staging: the retros' pop, the stage falling back, the J-2s on
    mix.put(ev["sicSep"], thud(58, 0.11, 0.55), 0.13)
    mix.put(ev["sicSep"] + 0.05, whoosh(1.5, 1600, 260, 0.3), 0.05)
    a, z = b["j2"]
    mix.put(a, hiss(z - a, 3800, 1.0), 0.03)
    mix.put(a, roar(z - a, lambda t, L=z - a: 0.3 * min(1, t / 0.6) * min(1, (L - t) / 0.3), centre=320, base=46), 0.06)
    # the ring sliding off over the engines: a metallic note; the tower: a whoosh up
    mix.put(ev["ring"], blip(hz("D6"), 0.3, 0.06), 0.05)
    mix.put(ev["ring"] + 0.05, whoosh(1.2, 900, 300, 0.3), 0.04)
    mix.put(ev["les"], whoosh(1.4, 400, 3600, 0.35), 0.06)
    mix.put(ev["siiSep"], thud(76, 0.09, 0.45), 0.11)
    # the S-IVB's burns: a thinner hum
    for k in ("s4a", "s4b"):
        a, z = b[k]
        mix.put(a, hiss(z - a, 4200, 0.9), 0.025)
        mix.put(a, roar(z - a, lambda t, L=z - a: 0.22 * min(1, t / 0.4) * min(1, (L - t) / 0.3), centre=360, base=52), 0.06)
    mix.put(ev["orbit"], blip(hz("A5"), 0.5, 0.16), 0.05)
    # the panels go, the CSM turns (RCS ticks), the latches close, Eagle comes free
    mix.put(ev["csmSep"], blip(hz("E6"), 0.25, 0.05), 0.05)
    mix.put(ev["csmSep"] + 0.05, whoosh(1.2, 700, 3000, 0.4), 0.04)
    for i in range(6):
        mix.put(ev["csmSep"] + 0.9 + i * 0.55, click(3200, 0.02), 0.03)
    mix.put(ev["dock"], chime([hz("D5"), hz("F#5"), hz("A5")], 1.6, 0.7), 0.05)
    mix.put(ev["dock"], click(1800, 0.03), 0.06)
    mix.put(ev["lmExt"], chime([hz("D5"), hz("F#5"), hz("A5"), hz("C#6")], 2.6, 0.9), 0.07)
    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)
