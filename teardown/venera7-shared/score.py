"""Score for the Venera 7 teardown film: the teardown bed in D minor, held low and dark through the night descent, and
the mission as sound. Arrival: near-silence, a faint tone as the stack slips into Venus's shadow, a soft clunk at the
separation. Entry: a roar swelling to the 350 g peak, the bus's burn-up as a crackle behind it. The chute: the covers'
pop, the reefed canopy as a thin flutter, a whoosh when the cord melts and it opens, a tear and a rising rush as it
fails, the collapse; touchdown: one hard thud and the bounce. On the ground: the carrier tone drops to a whisper (3 %),
comes back for a second, then holds, faint, until it stops at 23 minutes. The parts tour rides the bed with soft ticks.

    python run_sfx.py <repo>/teardown/venera7-shared/score.py

Every time comes from v7-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, riser, whoosh

TIMELINE = "../v7-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "v7-score.wav")
TARGET_LUFS = -14.0
SEED = 1970
SR = 48000

CHORDS = chords("Dm9:D1 A1 F2 C3 E3/D0", "Bbmaj7:Bb0 F1 D2 A2 C3/Bb-1", "Gm9:G1 D2 F2 Bb2 A2/G0", "A7sus:A1 E2 G2 D3 E3/A0")
MOTIF = [(0.5, hz("A5")), (1.5, hz("F5")), (2.5, hz("E5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def tone(dur, f, level_at):
    n = int(dur * SR)
    return [level_at(k / SR) * (math.sin(2 * math.pi * f * k / SR) + 0.2 * math.sin(4 * math.pi * f * k / SR)) for k in range(n)]


def crackle(dur, seed=7, rate=60):
    n = int(dur * SR)
    out = [0.0] * n
    x = seed
    for k in range(n):
        x = (x * 1103515245 + 12345) % 2147483648
        if x % int(SR / rate) == 0:
            for j in range(min(200, n - k)):
                out[k + j] += math.exp(-j / 30) * (1 if j % 2 else -1) * 0.8
    return out


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 66, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    # the bed: low under the night descent, opens on the ground, full in the studio
    s1 = int(ev["surfStart"] * SR)
    s0 = int(ev["studio"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            if k < s1:
                g = 0.16
            elif k < s0:
                g = 0.16 + 0.6 * min(1, (k - s1) / (s0 - s1))
            else:
                g = 1.0
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.09)
    mix.put(0, drums, 0.02)

    # arrival: into the shadow, the separation
    sh = ev["shadow"]
    mix.put(sh - 0.6, tone(2.2, hz("A4"), lambda t: 0.35 * min(1, t / 0.5) * max(0.0, 1 - t / 2.2)), 0.012)
    mix.put(ev["sep"], thud(80, 0.1, 0.4), 0.05)
    mix.put(ev["sep"] + 0.02, click(1400, 0.02), 0.03)

    # entry: the roar to the peak; the bus crackling as it burns
    L = ev["chuteStart"] - ev["entryStart"]
    q = ev["peak"] - ev["entryStart"]
    mix.put(ev["entryStart"], rush(L, lambda x: 0.12 + 0.88 * max(0.0, 1 - abs(x - q) / 2.4) ** 1.5, 180, 0.35, 30), 0.12)
    mix.put(ev["entryStart"] + 0.6, crackle(2.2), 0.01)
    mix.put(ev["peak"], hiss(2.0, 3000, 1.0), 0.01)
    mix.put(ev["chuteStart"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.03)

    # the chute: covers, reefed flutter, the opening, the tear, the collapse, the ground
    mix.put(ev["chute"], click(1800, 0.02), 0.05)
    mix.put(ev["chute"] + 0.05, click(1500, 0.02), 0.04)
    mix.put(ev["chute"] + 0.12, whoosh(0.6, 1800, 400, 0.4), 0.035)
    mix.put(ev["chute"] + 0.4, hiss(ev["reef"] - ev["chute"] - 0.4, 2400, 1.0), 0.006)
    mix.put(ev["reef"], whoosh(1.0, 900, 220, 0.5), 0.045)
    mix.put(ev["reef"] + 0.3, thud(110, 0.08, 0.4), 0.03)
    mix.put(ev["tear"], bandnoise(int(0.35 * SR), lambda k: 2200, q=1.2), 0.03)
    mix.put(ev["tear"] + 0.1, click(900, 0.03), 0.03)
    L = ev["touch"] - ev["tear"]
    mix.put(ev["tear"], rush(L, lambda x: 0.25 + 0.6 * x / L, 420, 0.5, 40), 0.05)
    mix.put(ev["collapse"], whoosh(0.8, 1200, 300, 0.4), 0.03)
    mix.put(ev["touch"], thud(55, 0.3, 0.9), 0.1)
    mix.put(ev["touch"] + 0.04, bandnoise(int(0.5 * SR), lambda k: 400, q=0.6), 0.015)
    mix.put(ev["touch"] + 0.9, thud(75, 0.15, 0.6), 0.04)

    # the ground: the carrier, full for a second after the bounce, then a whisper until it stops
    t0 = ev["surfStart"]
    sp = ev["spike"]
    end = ev["signalEnd"]
    mix.put(t0 - 3.0, tone(3.0, hz("A5"), lambda t: 0.25 * min(1, t / 0.5)), 0.012)
    mix.put(sp, tone(0.6, hz("A5"), lambda t: 0.25 * min(1, t / 0.05) * min(1, (0.6 - t) / 0.1)), 0.012)
    mix.put(sp + 0.6, tone(end - sp - 0.6, hz("A5"), lambda t: 0.06), 0.012)
    mix.put(end, blip(hz("D5"), 1.4, 0.3), 0.03)
    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)

    # the parts tour
    for t in tl["parts"]:
        if t >= ev["studio"] - 0.1:
            mix.put(t, blip(hz("D6"), 0.08, 0.04), 0.02)
    mix.put(ev["card"], chime([hz("D5"), hz("A5"), hz("F6")], 2.2, 0.6), 0.035)
