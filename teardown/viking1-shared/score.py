"""Score for the Viking 1 teardown film: a warm, patient bed in D minor (a long fall onto an unknown world, then the
first look around) and the landing as sound. Entry: a low rumble that swells into the plasma roar at peak heating and
fades as the capsule slows. Chute: the mortar's crack, the canopy's snap, the aeroshell falling away, the legs locking.
Landing: the three terminal engines (18 nozzles each) as a filtered roar from ignition to touchdown, a soft thud on
contact, the hush. Surface: the facsimile camera's column ticks while the first picture builds, a chime when it is
whole; the meteo boom's click. The parts tour rides the bed with soft blips; the closing card.

    python run_sfx.py <repo>/teardown/viking1-shared/score.py

Every time comes from vk-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../vk-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "vk-score.wav")
TARGET_LUFS = -14.0
SEED = 1976
SR = 48000

CHORDS = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3 F3/Bb0", "Gm9:G1 D2 F2 A2 Bb2/G0", "A7sus:A1 E2 G2 B2 D3/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5"))]


def jet(dur, level_at, centre=1800, q=0.5):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    return [level_at(k / SR) * noise[k] for k in range(n)]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2600)
    # the bed: held low under the fall, opens on the surface, full in the studio, out with the card
    s1 = int(ev["surfStart"] * SR)
    s0 = int(ev["studio"] * SR)
    c0 = int(ev["card"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            if k < s1:
                g = 0.14
            elif k < s0:
                g = 0.14 + 0.66 * min(1, (k - s1) / (s0 - s1))
            else:
                g = 1.0
            if k > c0:
                g *= max(0.0, 1 - (k - c0) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # entry: rumble rising to the peak, the plasma roar, then thinning
    e1 = ev["chuteStart"]
    pk = ev["peak"]
    mix.put(0, rumble(e1, lambda t: 32.0 + 8.0 * math.exp(-((t - pk) / 3.0) ** 2), 1.0), 0.04)
    mix.put(0.3, jet(e1 - 0.6, lambda t: 0.85 * math.exp(-((t + 0.3 - pk) / 2.6) ** 2), 700, 0.35), 0.05)
    mix.put(e1 - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)

    # chute: the mortar, the canopy, the shell, the legs
    mo = ev["mortar"]
    mix.put(mo, thud(70, 0.18, 0.9), 0.07)
    mix.put(mo, click(1200, 0.03), 0.05)
    mix.put(mo + 0.35, whoosh(0.7, 1800, 300, 0.5), 0.04)
    mix.put(mo + 0.2, hiss(ev["landStart"] - mo - 0.4, 2200, 1.0), 0.006)
    mix.put(ev["shell"], click(1600, 0.02), 0.04)
    mix.put(ev["shell"] + 0.05, whoosh(1.4, 900, 200, 0.4), 0.03)
    for i in range(3):
        mix.put(ev["legs"] + 0.12 * i, click(2000 - 200 * i, 0.015), 0.035)
    mix.put(ev["landStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)

    # landing: the engines from ignition to touchdown, the release, the thud, the hush
    ig, td = ev["ign"], ev["td"]
    mix.put(ig - 0.04, click(1500, 0.03), 0.04)
    L = td - ig
    mix.put(ig, jet(L, lambda x: min(1, x / 0.15) * min(1, (L - x) / 0.08) * (0.9 if x < ev["cv"] - ig else 0.6), 1100, 0.4), 0.06)
    mix.put(ig, rumble(L, lambda t: 45.0, 1.0), 0.03)
    mix.put(ev["release"], click(1300, 0.03), 0.04)
    mix.put(td, thud(60, 0.25, 0.8), 0.08)
    mix.put(td + 0.05, bandnoise(int(0.6 * SR), lambda k: 500, q=0.6), 0.01)
    mix.put(ev["surfStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)

    # surface: the first picture's column ticks, its chime, the meteo boom
    t = ev["pic1"]
    k = 0
    while t < ev["pic1Done"]:
        mix.put(t, click(2600 if k % 2 else 2200, 0.006), 0.012)
        t += 0.09
        k += 1
    mix.put(ev["pic1Done"], chime([hz("D5"), hz("A5"), hz("F6")], 1.8, 0.6), 0.04)
    mix.put(ev["meteo"], click(1800, 0.02), 0.03)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["card"]:
            mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
    mix.put(ev["card"], blip(hz("D5"), 2.5, 0.4), 0.035)
