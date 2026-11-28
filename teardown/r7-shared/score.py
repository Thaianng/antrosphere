"""Score for the R-7 + Sputnik 1 teardown film: a night bed in E minor at 62 bpm that turns to E major for the orbit.
Soft clicks as each part opens; the igniters' crackle at the launch command; the preliminary stage as a low, uneven
flutter; the intermediate stage as a riser into the roar; the roar held through the climb, thinning with the air; a
thud for the Korolev cross; a blip and silence at cutoff; then Sputnik's beeps: 0.3 s pulses with 0.3 s gaps, the two
transmitters (20 and 40 MHz) heard as two alternating pitches, as on the 1957 ham recordings (pitch stylised).

    python run_sfx.py <repo>/teardown/r7-shared/score.py

Every time comes from r7-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../r7-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "r7-score.wav")
TARGET_LUFS = -14.0
SEED = 1957
SR = 48000

CHORDS = chords("Em9:E2 B2 D3 F#3 G3/E1", "Cmaj7:C2 G2 B2 E3/C1", "Am9:A1 E2 G2 B2 C3/A0", "B7sus:B1 F#2 A2 E3/B0")
MOTIF = [(0.5, hz("B4")), (1.5, hz("G4")), (2.5, hz("F#4"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    """Band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def beep(f, dur=0.3):
    """One Sputnik pulse: a soft-edged tone with a touch of second harmonic (the receiver's beat note)."""
    n = int(dur * SR)
    out = []
    for k in range(n):
        t = k / SR
        env = min(1.0, t / 0.012) * min(1.0, (dur - t) / 0.02)
        out.append(env * (0.8 * math.sin(2 * math.pi * f * t) + 0.2 * math.sin(4 * math.pi * f * t)))
    return out


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 62, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2400)
    # the bed ducks under the engines and comes back once the core shuts down
    a, z = ev["command"], ev["cutoff"]

    def duck(t):
        if t < a - 0.5 or t > z + 1.5:
            return 1.0
        if t < a:
            return 1.0 - 0.7 * (t - (a - 0.5)) / 0.5
        if t > z:
            return 0.3 + 0.7 * (t - z) / 1.5
        return 0.3

    k = [duck(i / SR) for i in range(len(left))]
    mix.put_stereo(0, [x * g for x, g in zip(left, k)], [x * g for x, g in zip(right, k)], 0.1)
    mix.put(0, [x * g for x, g in zip(low, k)], 0.08)
    mix.put(0, drums, 0.02)

    # the parts opening
    for t in tl["parts"]:
        mix.put(t, blip(hz("E5"), 0.1, 0.04), 0.03)
    for t in tl["section"] + tl["exploded"]:
        mix.put(t, whoosh(0.7, 600, 2400, 0.25), 0.03)

    # the launch command: 32 igniters crackle; the preliminary stage flutters
    mix.put(ev["command"], impact(0.5), 0.05)
    mix.put(ev["command"], hiss(1.0, 5000, 1.0), 0.03)
    p0, p1 = tl["pre"]
    L = p1 - p0
    mix.put(p0, rush(L, lambda x: 0.45 * min(1, x / 0.4) * (0.75 + 0.25 * ((x * 7.3) % 1.0)), 140, 0.5, 30), 0.08)
    # the intermediate and main stages: a riser into the roar, held under the climb, thinning with altitude
    b0, b1 = tl["burn"]
    mix.put(b0 - 1.0, riser(1.0, 120, 1800), 0.05)
    mix.put(b0 + 0.4, impact(1.4), 0.1)
    L = b1 - b0
    sep = ev["sep"] - b0

    def roar(x):
        lift = min(1.0, x / 1.2)
        thin = 1.0 - 0.6 * min(1.0, max(0.0, (x - 8.0) / (L - 8.0)))
        after = 0.7 if x > sep else 1.0  # four of the five engines gone after the cross
        tail = min(1.0, max(0.0, (L - x) / 0.2))
        return lift * thin * after * tail

    mix.put(b0, rush(L, roar, 120, 0.4, 32), 0.16)
    mix.put(b0, hiss(L, 2600, 1.0), 0.03)
    mix.put(ev["lift"], thud(60, 0.1, 0.5), 0.1)
    mix.put(ev["supports"], impact(0.9), 0.05)
    mix.put(ev["mainstage"], whoosh(1.0, 300, 1200, 0.3), 0.04)
    mix.put(ev["maxq"], thud(90, 0.04, 0.3), 0.05)
    # the Korolev cross: a deep thud and the strap-ons tumbling away
    mix.put(ev["sep"], thud(48, 0.12, 0.7), 0.12)
    mix.put(ev["sep"], whoosh(1.6, 1800, 300, 0.4), 0.05)
    # cutoff: the roar is gone; a single blip
    mix.put(ev["cutoff"], blip(hz("E5"), 0.6, 0.2), 0.05)
    # the release: the cap pops, then the beeps to the end, alternating pitches
    r0 = ev["release"]
    mix.put(r0, impact(0.4), 0.04)
    t, i = r0 + 0.8, 0
    while t < dur - 0.4:
        mix.put(t, beep(hz("B5") if i % 2 == 0 else hz("E6")), 0.05)
        t += 0.6
        i += 1
    mix.put(dur - 1.2, chime([hz("E5"), hz("G#5"), hz("B5")], 1.2, 0.8), 0.04)
