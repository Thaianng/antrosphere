"""Score for the Soyuz 37 teardown film: a warm bed in F major-ish (a hopeful first flight), and the mission as sound.
The docking: a low night drone under the approach, a soft lamp hum, a heavy clunk at contact and three latch clicks.
The parts tour rides the bed with soft ticks; a sweep at the section. The week aboard: a chime when the hatch opens,
soft camera shutters over Vietnam on the globe, a warm hum for the Kristall furnace. The return: a puff at undocking,
the retro-burn's rumble for its 188 s of mission time, a thump at the separation, the rising roar of entry fading to the
hush of the landing card.

    python run_sfx.py <repo>/teardown/soyuz37-shared/score.py

Every time comes from s37-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../s37-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "s37-score.wav")
TARGET_LUFS = -14.0
SEED = 1980
SR = 48000

CHORDS = chords("Fmaj9:F2 C3 E3 G3 A3/F1", "Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7#11:Bb1 F2 A2 D3 E3/Bb0", "C6sus:C2 G2 A2 D3 F3/C1")
MOTIF = [(0.5, hz("C6")), (1.5, hz("A5")), (2.5, hz("G5")), (3.5, hz("F5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 76, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=3000)
    # the bed: quiet under the night docking, full from the studio, thinning to the landing
    s0 = int(ev["studio"] * SR)
    e0 = int(ev["entry"] * SR)
    e1 = int((ev["landed"] + 2.0) * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 1.0
            if k < s0:
                g = 0.18 + 0.2 * (k / s0) ** 2
            elif k > e0:
                g = max(0.25, 1 - 0.75 * (k - e0) / max(1, e1 - e0))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # the docking: a night drone, contact, the latches
    L = ev["studio"]
    mix.put(0, rumble(L, lambda t: 40.0, 1.0), 0.035)
    mix.put(0, hiss(ev["contact"], 2400, 1.0), 0.004)
    mix.put(ev["close"] - 0.3, whoosh(0.8, 1800, 400, 0.3), 0.02)
    mix.put(ev["contact"] - 0.04, thud(48, 0.35, 0.9), 0.08)
    mix.put(ev["contact"], click(700, 0.05), 0.05)
    for i in range(3):
        mix.put(ev["contact"] + 0.35 + i * 0.32, click(1100 + 120 * i, 0.03), 0.035)
    mix.put(ev["latched"], chime([hz("F5"), hz("A5"), hz("C6")], 1.6, 0.6), 0.035)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour; the section sweep
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["stayStart"]:
            mix.put(t, blip(hz("F6"), 0.08, 0.04), 0.02)
    mix.put(ev["section"], riser(1.4, 300, 2600), 0.02)
    mix.put(ev["stayStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the week: the hatch, shutters over Vietnam, the furnace
    mix.put(ev["hatch"], chime([hz("C5"), hz("F5"), hz("A5")], 1.8, 0.7), 0.04)
    mix.put(ev["globe"] - 0.3, whoosh(1.0, 2200, 400, 0.3), 0.03)
    t = ev["globe"] + 1.2
    while t < ev["kristall"] - 0.8:
        mix.put(t, click(2600, 0.02), 0.018)
        mix.put(t + 0.06, click(1800, 0.02), 0.012)
        t += 1.6
    mix.put(ev["kristall"], rumble(ev["homeStart"] - ev["kristall"] - 0.3, lambda x: 62.0, 1.0), 0.02)
    mix.put(ev["homeStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the return: the puff off the port, the burn, the separation, entry
    mix.put(ev["undock"], whoosh(0.6, 3200, 900, 0.2), 0.03)
    b0, b1 = ev["burn"], ev["burnEnd"]
    Lb = b1 - b0
    mix.put(b0, rush(Lb, lambda x: min(1, x / 0.12) * 0.8 * min(1, (Lb - x) / 0.12), 160, 0.4, 32), 0.08)
    mix.put(b1, click(1300, 0.04), 0.04)
    mix.put(ev["sep"], thud(60, 0.3, 0.8), 0.07)
    mix.put(ev["sep"] + 0.05, click(900, 0.05), 0.04)
    e, ld = ev["entry"], ev["landed"]
    Le = ld - e
    mix.put(e, rush(Le, lambda x: min(1, x / 0.9) * 0.7 * min(1, (Le - x) / 1.0), 700, 0.5, 40), 0.06)
    mix.put(ld, chime([hz("F4"), hz("C5"), hz("F5"), hz("A5")], 3.0, 0.9), 0.05)
