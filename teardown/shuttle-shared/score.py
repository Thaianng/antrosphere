"""Score for the Space Shuttle (STS-71) teardown film: an open Emaj9 bed at 64 bpm, under it the flight as sound. A riser
into the main-engine start (three SSMEs 120 ms apart, a hydrogen whine), one deep impact as the SRBs light and the
bolts fire, the roar of two boosters and three engines falling away with the climb; a crack and a whoosh as the 16
separation motors push the boosters off; the SSMEs' thinner roar to MECO; a soft thud as the ET goes. At Mir: RCS ticks
on the approach, a latch chord at contact. On the way home: the OMS hum, the plasma's low wind, two sonic booms, the
tyres' chirp at touchdown, the chute's pop, a last chord as the wheels stop.

    python run_sfx.py <repo>/teardown/shuttle-shared/score.py

Every time comes from shuttle-film/timeline.json, which mirrors film.js (SCRIPT, the three flight clocks).
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../shuttle-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "shuttle-score.wav")
TARGET_LUFS = -14.0
SEED = 1995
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


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    b = tl["burns"]
    sq = tl["seqs"]
    left, right, low, drums = bed(dur, 64, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # the SSME start: a riser, the hydrogen whine and a thinner roar, three steps
    a, z = b["ssme"]
    mix.put(a - 1.4, riser(1.4, 180, 3600), 0.05)
    mix.put(a, hiss(z - a, 4200, 1.0), 0.025)
    lift = ev["liftoff"]
    L = z - a + 0.4

    def ssme(t):
        build = sum(min(1, max(0, (t - k * 0.12) / 0.9)) for k in range(3)) / 3
        fade = min(1, max(0, (L - t) / 0.4))
        far = 1 - 0.5 * min(1, max(0, (t - (lift - a) - 4) / 10))
        return 0.45 * build * fade * far

    mix.put(a, roar(L, ssme, centre=330, base=44), 0.08)
    # the SRBs: the impact at T-0 and the big crackling roar until separation
    s0, s1 = b["srb"]
    mix.put(s0, impact(2.0), 0.18)
    LS = s1 - s0 + 0.3

    def srb(t):
        fade = min(1, max(0, (LS - t) / 0.5))
        far = 1 - 0.5 * min(1, max(0, (t - 3) / 8))
        return min(1, t / 0.3) * fade * far

    mix.put(s0, roar(LS, srb, centre=200, base=30), 0.15)
    # separation: the motors' crack and the boosters falling away
    mix.put(ev["srbSep"], thud(58, 0.11, 0.55), 0.12)
    mix.put(ev["srbSep"] + 0.05, whoosh(1.6, 1800, 240, 0.3), 0.05)
    mix.put(ev["meco"], blip(hz("B5"), 0.5, 0.16), 0.05)
    mix.put(ev["etSep"], thud(70, 0.08, 0.45), 0.07)
    mix.put(ev["etSep"] + 0.05, whoosh(1.4, 700, 2400, 0.3), 0.03)

    # Mir: the approach (RCS ticks), contact (latches), the two craft as one
    d0, d1 = sq["dock"]
    mix.put(d0, chime([hz("E5"), hz("B5")], 2.0, 0.5), 0.03)
    for i in range(8):
        mix.put(d0 + 1.2 + i * 0.9, click(3200, 0.02), 0.025)
    mix.put(ev["dock"], click(1800, 0.03), 0.07)
    mix.put(ev["dock"] + 0.05, thud(90, 0.05, 0.3), 0.05)
    mix.put(ev["dock"] + 0.3, chime([hz("E5"), hz("G#5"), hz("B5"), hz("D#6")], 2.4, 0.8), 0.06)

    # home: the OMS hum, the plasma's wind, the sonic booms, touchdown, the chute, the stop
    a, z = b["oms"]
    mix.put(a, roar(z - a, lambda t, L=z - a: 0.25 * min(1, t / 0.3) * min(1, (L - t) / 0.3), centre=380, base=56), 0.05)
    e0 = ev["ei"]
    e1 = ev["taem"]
    mix.put(e0, roar(e1 - e0, lambda t, L=e1 - e0: 0.35 * min(1, t / 1.5) * min(1, (L - t) / 1.5), centre=150, base=28), 0.07)
    mix.put(e0 + 0.5, whoosh(e1 - e0 - 1.0, 300, 900, 0.5), 0.04)
    for k in (0.0, 0.45):
        mix.put(ev["mach1"] + k, thud(52, 0.1, 0.5), 0.1)
    mix.put(ev["td"], click(900, 0.06), 0.08)
    mix.put(ev["td"] + 0.04, whoosh(0.5, 2600, 600, 0.2), 0.05)
    mix.put(ev["chute"], thud(120, 0.04, 0.25), 0.06)
    mix.put(ev["chute"] + 0.02, whoosh(0.9, 1200, 400, 0.3), 0.05)
    mix.put(ev["nose"], click(700, 0.05), 0.05)
    mix.put(ev["stop"] - 2.8, chime([hz("E5"), hz("G#5"), hz("B5"), hz("E6")], 2.6, 0.9), 0.07)
    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)
