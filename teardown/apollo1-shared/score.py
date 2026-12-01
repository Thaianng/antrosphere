"""Score for the Apollo 1 teardown film. Restrained: three men died. The teardown bed in D minor, slow and quiet, under
the pad at night and the parts tour, with an evening hum. The fire gets no music and no hits: the bed thins out before
the call, a soft click at the voltage transient, one low note at the call, a thin tone rising with the cabin pressure,
a muffled thump at the rupture, then near silence over a low drone. The rescue: a slow, quiet tick, one per second of
film. After: the bed returns, resolved to major, and a slow chime under the names.

    python run_sfx.py <repo>/teardown/apollo1-shared/score.py

Every time comes from apollo1-film/timeline.json, which mirrors film.js.
"""

import math
import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../apollo1-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "apollo1-score.wav")
TARGET_LUFS = -16.0
SEED = 1967
SR = 48000

CHORDS_MIN = chords("Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3/Bb0", "Gm9:G1 D2 F2 A2 Bb2/G0", "A7sus:A1 E2 G2 D3/A0")
CHORDS_MAJ = chords("Dmaj9:D2 A2 C#3 E3 F#3/D1", "Gmaj7:G1 D2 F#2 B2/G0", "Bm9:B1 F#2 A2 C#3 D3/B0", "A6sus:A1 D2 E2 F#2 B2/A0")
MOTIF = [(0.5, hz("A4")), (1.5, hz("F4")), (2.5, hz("E4"))]
MOTIF_MAJ = [(0.5, hz("A4")), (1.5, hz("F#4")), (2.5, hz("E4"))]


def tone(dur, f_at, level_at):
    n = int(dur * SR)
    out = [0.0] * n
    ph = 0.0
    for k in range(n):
        t = k / SR
        ph += 2 * math.pi * f_at(t) / SR
        out[k] = level_at(t) * (math.sin(ph) + 0.25 * math.sin(2 * ph))
    return out


def fade(sig, t_in, t_out):
    n = len(sig)
    a = int(t_in * SR)
    b = int(t_out * SR)
    for k in range(n):
        g = 1.0
        if a and k < a:
            g = k / a
        if b and k > n - b:
            g = min(g, max(0.0, (n - k) / b))
        sig[k] *= g
    return sig


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    # the bed, from the start to just before the call, fading out over the cabin's first shots
    L1 = ev["call"] - 1.0
    left, right, low, drums = bed(L1, 64, CHORDS_MIN, MOTIF, motif_voice="epiano", kicks=(), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2400)
    fl = ev["fireStart"]
    k0 = int(fl * SR)
    for sig in (left, right, low):
        n = len(sig)
        for k in range(k0, n):
            sig[k] *= max(0.0, 1 - (k - k0) / max(1, n - k0)) ** 1.5
    mix.put_stereo(0, left, right, 0.09)
    mix.put(0, low, 0.07)
    # the pad at night: an evening hum and a little wind
    n = int((ev["studio"] + 0.5) * SR)
    wind = bandnoise(n, lambda k: 320, q=0.5)
    mix.put(0, fade(wind, 1.5, 1.0), 0.02)
    mix.put(0, fade(tone(ev["studio"] + 0.5, lambda t: 60.0, lambda t: 1.0), 1.5, 1.0), 0.012)
    # the parts tour: soft ticks
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["fireStart"]:
            mix.put(t, blip(hz("A5"), 0.08, 0.04), 0.014)
    mix.put(ev["fireStart"] - 0.3, whoosh(0.9, 1800, 400, 0.3), 0.02)

    # the fire: no music, no hits
    mix.put(ev["transient"], click(2400, 0.03), 0.03)
    mix.put(ev["call"], tone(2.6, lambda t: hz("D3"), lambda t: math.exp(-t / 1.0) * min(1, t / 0.02)), 0.05)
    L = ev["rupture"] - ev["leave"]
    mix.put(ev["leave"], tone(L, lambda t: 180 + 260 * (t / L) ** 2, lambda t: 0.25 + 0.75 * (t / L)), 0.012)
    mix.put(ev["rupture"], thud(48, 0.3, 1.2), 0.08)
    mix.put(ev["rupture"], hiss(1.2, 1800, 1.0), 0.01)
    # near silence: a low drone through the smoke and the rescue
    L = ev["after"] - ev["rupture"]
    mix.put(ev["rupture"] + 0.4, fade(rumble(L, lambda t: 36.7, 1.0), 2.0, 1.5), 0.04)
    # the rescue: one quiet tick per second of film, a soft blip as each layer comes off
    t = ev["rescue"] + 0.5
    while t < ev["after"] - 0.5:
        mix.put(t, click(1500, 0.02), 0.012)
        t += 1.0
    for x in ev["layers"]:
        mix.put(x, blip(hz("D4"), 0.6, 0.2), 0.025)

    # after: the bed returns in major; a chime under the names
    L2 = D - ev["after"]
    left, right, low, drums = bed(L2, 64, CHORDS_MAJ, MOTIF_MAJ, motif_voice="epiano", kicks=(), snares=(), hats=0, swing=0.0, keys_vel=0.45, keys_lp=2600)
    for sig in (left, right, low):
        fade(sig, 2.5, 3.0)
    mix.put_stereo(ev["after"], left, right, 0.09)
    mix.put(ev["after"], low, 0.06)
    mix.put(ev["open"], blip(hz("F#5"), 0.6, 0.18), 0.03)
    mix.put(ev["memo"] + 0.4, chime([hz("D5"), hz("F#5"), hz("A5")], 4.0, 1.2), 0.05)
