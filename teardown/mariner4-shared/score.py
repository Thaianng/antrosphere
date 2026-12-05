"""Score for the Mariner 4 teardown film: a 1960s-tinged bed in E minor (patient, a little lonely: a small craft going a
long way) and the mission as sound. Departure: near-silence in Earth's shadow, the pin-pullers' snap and the springs as
the panels swing out, a slow rising tone as the Sun clears the limb. Midcourse: the turns as a soft whir, the motor's
20 s hiss. The parts tour rides the bed with soft ticks; the section: a sweep. The flyby: a low drone as Mars grows,
one shutter click per recorded frame (22), a hush at closest approach, the carrier tone fading as the craft goes
behind Mars. Playback: slow bit ticks (8⅓ bit/s, sped up) as the pictures come in line by line, a chime when each is
whole; the closing card.

    python run_sfx.py <repo>/teardown/mariner4-shared/score.py

Every time comes from m4-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../m4-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "m4-score.wav")
TARGET_LUFS = -14.0
SEED = 1965
SR = 48000

CHORDS = chords("Em9:E2 B2 D3 F#3 G3/E1", "Cmaj7:C2 G2 B2 E3 G3/C1", "Am9:A1 E2 G2 B2 C3/A0", "B7sus:B1 F#2 A2 C#3 E3/B0")
MOTIF = [(0.5, hz("B5")), (1.5, hz("G5")), (2.5, hz("F#5"))]


def jet(dur, level_at, centre=1800, q=0.5):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    return [level_at(k / SR) * noise[k] for k in range(n)]


def tone(dur, f_at, level_at):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for k in range(n):
        t = k / SR
        ph += 2 * math.pi * f_at(t) / SR
        out[k] = level_at(t) * (math.sin(ph) + 0.25 * math.sin(2 * ph))
    return out


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 70, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    # the bed: very low in the shadow, up with the dawn, full in the studio, held under the flyby, out with the card
    dawn = int(ev["deploy"] * SR)
    s0 = int(ev["studio"] * SR)
    c0 = int(ev["card"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            if k < dawn:
                g = 0.12
            elif k < s0:
                g = 0.12 + 0.6 * min(1, (k - dawn) / (s0 - dawn))
            else:
                g = 1.0
            if k > c0:
                g *= max(0.0, 1 - (k - c0) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # departure: the shadow's hush, the pin-pullers, the springs, the dawn
    mix.put(0, rumble(ev["mccStart"], lambda t: 40.0, 1.0), 0.02)
    dp = ev["deploy"]
    mix.put(dp - 0.08, click(2400, 0.02), 0.05)
    mix.put(dp - 0.04, click(1800, 0.02), 0.04)
    mix.put(dp, whoosh(1.2, 900, 300, 0.4), 0.03)
    mix.put(dp + 1.2, thud(90, 0.12, 0.5), 0.04)
    sl = ev["sunLock"]
    L = sl - dp - 1.0
    mix.put(dp + 1.0, tone(L, lambda t: hz("E4") * (1 + 0.5 * t / L), lambda t: 0.4 * min(1, t / 1.5) * min(1, (L - t) / 0.4)), 0.012)
    mix.put(sl, chime([hz("E5"), hz("B5"), hz("E6")], 1.6, 0.6), 0.04)
    mix.put(ev["mccStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)

    # midcourse: the turns, the motor
    ig, cut = ev["ign"], ev["cut"]
    mix.put(ev["mccStart"] + 0.2, hiss(ig - ev["mccStart"] - 0.4, 3200, 1.0), 0.004)
    mix.put(ig - 0.04, click(1500, 0.03), 0.04)
    mix.put(ig, jet(cut - ig, lambda x: min(1, x / 0.1) * min(1, (cut - ig - x) / 0.1) * 0.8, 1400, 0.4), 0.05)
    mix.put(cut, click(1100, 0.03), 0.04)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour, the section sweep
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["encStart"]:
            mix.put(t, blip(hz("E6"), 0.08, 0.04), 0.02)
    mix.put(ev["section"], riser(1.4, 300, 2600), 0.022)
    mix.put(ev["encStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the flyby: Mars' drone, the 22 shutters, closest approach, the carrier going behind Mars
    e0, e1 = ev["encStart"], ev["playStart"]
    mix.put(e0, rumble(e1 - e0, lambda t: 36.0 + 3.0 * min(1, t / 8), 1.0), 0.03)
    mix.put(ev["gate"], blip(hz("B5"), 0.25, 0.1), 0.03)
    for p in ev["pics"]:
        mix.put(p, click(3200, 0.012), 0.035)
        mix.put(p + 0.02, blip(hz("E7"), 0.03, 0.05), 0.006)
    mix.put(ev["ca"], chime([hz("E5"), hz("G5"), hz("B5")], 2.0, 0.7), 0.035)
    oi = ev["occIn"]
    L = 1.6
    mix.put(oi - L, tone(L + 0.2, lambda t: hz("A5"), lambda t: 0.4 * min(1, t / 0.3) * max(0.0, 1 - max(0.0, t - L + 0.4) / 0.6)), 0.01)
    mix.put(ev["occOut"], blip(hz("A5"), 0.6, 0.18), 0.04)
    mix.put(e1 - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # playback: bit ticks while a picture builds, a chime when it is whole
    for a, b in (("pic1", "pic1Done"), ("pic11", "pic11Done")):
        t = ev[a]
        k = 0
        while t < ev[b]:
            mix.put(t, click(2600 if k % 2 else 2200, 0.006), 0.012)
            t += 0.09
            k += 1
        mix.put(ev[b], chime([hz("E5"), hz("B5"), hz("G6")], 1.8, 0.6), 0.04)
    mix.put(ev["card"], blip(hz("E5"), 2.5, 0.4), 0.035)
