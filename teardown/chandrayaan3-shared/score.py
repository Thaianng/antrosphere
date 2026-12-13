"""Score for the Chandrayaan-3 teardown film: a warm, patient bed in E major (a long low-sun day near the pole), darker
and thinner at the end for the lunar night. Accents: the separation's click, the 4 x 800 N engines' low roar through
the descent, a step down when 2 of them shut off at 800 m, a soft tone under the 150 m hover, the touchdown thud; the
ramp's hinge, the rover's soft motor as it rolls down; the ChaSTE probe's slow grind; ILSA's tap; the LIBS laser's
ticks; the hop's short burn and the double thud; a low fading chord at sunset; the studio chime and a blip per part.

    python run_sfx.py <repo>/teardown/chandrayaan3-shared/score.py

Every time comes from chandrayaan3-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, whoosh

TIMELINE = "../chandrayaan3-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "chandrayaan3-score.wav")
TARGET_LUFS = -14.0
SEED = 2023
SR = 48000

CHORDS = chords("Emaj9:E1 B1 D#2 F#2 G#2/E0", "C#m7:C#1 G#1 B1 E2 G#2/C#0", "Amaj7:A0 E1 G#1 C#2 E2/A0", "Bsus:B0 F#1 B1 E2 F#2/B0")
MOTIF = [(0.5, hz("B5")), (1.5, hz("D#6")), (2.5, hz("F#6")), (3.5, hz("G#6"))]


def score(mix, tl):
    ev = tl["events"]
    D = tl["duration"]
    left, right, low, drums = bed(D, 68, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.42, keys_lp=2600)
    s0 = int(ev["studio"] * SR)
    n0 = int(ev["sunset"] * SR)
    for sig in (left, right, low, drums):
        for k in range(len(sig)):
            g = 0.5 if k < s0 else 0.6
            if n0 < k < s0:
                g *= 0.55
            if k < int(1.5 * SR):
                g *= k / (1.5 * SR)
            if k > int((D - 2.5) * SR):
                g *= max(0.0, (D * SR - k) / (2.5 * SR))
            sig[k] *= g
    mix.put_stereo(0, left, right, 0.15)
    mix.put(0, low, 0.12)
    mix.put(0, drums, 0.02)

    # the separation
    mix.put(ev["sep"], click(1100, 0.03), 0.06)
    mix.put(ev["sep"] + 0.02, thud(90, 0.12, 0.4), 0.04)
    mix.put(ev["sep"] + 0.05, whoosh(1.0, 1400, 400, 0.3), 0.012)

    # the descent: 4 engines braking, 2 after 800 m, the hover, touchdown
    mix.put(ev["pdi"], thud(62, 0.25, 0.5), 0.04)
    mix.put(ev["pdi"], rumble(ev["twoOff"] - ev["pdi"], lambda t: 44.0 + 4.0 * min(1.0, t / 2.0), 1.0), 0.04)
    mix.put(ev["brakeEnd"], whoosh(1.0, 700, 250, 0.4), 0.012)
    mix.put(ev["twoOff"], click(760, 0.03), 0.035)
    mix.put(ev["twoOff"], rumble(ev["td"] - ev["twoOff"], lambda t: 52.0, 1.0), 0.024)
    mix.put(ev["hover"], chime([hz("B5"), hz("F#6")], 2.4, 0.4), 0.012)
    mix.put(ev["td"], thud(55, 0.3, 0.6), 0.06)
    mix.put(ev["td"] + 0.1, chime([hz("E6"), hz("G#6"), hz("B6")], 2.6, 0.6), 0.03)

    # the ramp, the roll-out, the payloads
    mix.put(ev["rampOpen"], click(900, 0.03), 0.03)
    mix.put(ev["rampDown"] - 0.05, thud(85, 0.14, 0.4), 0.03)
    d = max(0.5, ev["rollEnd"] - ev["roll"])
    mix.put(ev["roll"], bandnoise(int(d * SR), lambda k: 520.0, q=2.0), 0.004)
    mix.put(ev["chaste"], click(1200, 0.03), 0.03)
    t = ev["probe0"]
    while t < ev["probe1"]:
        mix.put(t, bandnoise(int(0.1 * SR), lambda k: 800.0, q=1.2), 0.008)
        t += 0.32
    mix.put(ev["ilsa"], thud(110, 0.1, 0.4), 0.03)
    mix.put(ev["rambha"], blip(hz("E6"), 0.08, 0.04), 0.015)

    # the drive: the crater stop, the laser
    mix.put(ev["crater"], chime([hz("C#6"), hz("G#6")], 1.6, 0.4), 0.012)
    for k in range(6):
        mix.put(ev["libs"] - 0.6 + 0.2 * k, click(3200, 0.012), 0.02)
    mix.put(ev["libs"] + 0.6, hiss(0.4, 5200, 0.6), 0.006)

    # the hop, sleep and sunset
    hd = max(0.5, ev["hopLand"] - ev["hop"])
    mix.put(ev["hop"] - 0.05, thud(64, 0.2, 0.5), 0.04)
    mix.put(ev["hop"], rumble(hd, lambda t: 50.0, 1.0), 0.03)
    mix.put(ev["hopLand"], thud(58, 0.25, 0.5), 0.05)
    mix.put(ev["sleep"], blip(hz("B5"), 0.12, 0.08), 0.015)
    mix.put(ev["sunset"], chime([hz("E5"), hz("B5")], 3.6, 0.5), 0.015)

    mix.put(ev["studio"] - 0.3, whoosh(0.9, 2600, 500, 0.3), 0.035)
    mix.put(ev["studio"] + 0.1, chime([hz("E6"), hz("G#6"), hz("B6")], 2.6, 0.6), 0.03)
    for p in tl["parts"]:
        mix.put(p, blip(hz("E7"), 0.08, 0.04), 0.02)
