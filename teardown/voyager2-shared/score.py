"""Score for the Voyager 2 teardown film: a slow, open bed (Emaj9 colours, 72 bpm, no snare) at one level, the solid
motor's low roar for its burn and a thud when it falls away, a short servo whirr as each boom swings out, a soft blip
at every milestone the voyage clock passes (Jupiter, Saturn, Uranus, the termination shock, the heliopause), a
rising bell at Neptune, the last world it visited, a low dropout when the dish slips 2° off Earth in 2023, and a quiet click on every button the operator presses.

    python run_sfx.py <repo>/teardown/voyager2-shared/score.py

Every time comes from voyager1-film/timeline.json, which mirrors film.js (SCRIPT, SEQ.cruise keyframes).
"""

import os

from sfx.score_kit import bed, chords, hz, motor, rumble, thud
from sfx.synth import blip, chime, click

TIMELINE = "../voyager2-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "voyager2-score.wav")
TARGET_LUFS = -14.0
SEED = 1989

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]
BLIPS = {"jupiter": "B5", "saturn": "G#5", "uranus": "E5", "shock": "F#5", "helio": "C#6"}


def score(mix, tl):
    dur = tl["duration"]
    left, right, low, drums = bed(dur, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.6, keys_lp=3000)
    mix.put_stereo(0, left, right, 0.12)
    mix.put(0, low, 0.1)
    mix.put(0, drums, 0.03)
    # the propulsion module's solid motor: a low roar for its 42 s burn, then the module falling away
    sep = tl["sep"]
    a, z = tl["pm"]
    mix.put(a, rumble(z - a + 0.2, lambda t: 46 + 6 * t, 0.9), 0.07)
    mix.put(sep, thud(70, 0.08, 0.5), 0.1)
    # each boom out: a short servo whirr (the Astromast's is the long one)
    for i, t in enumerate(tl["booms"]):
        mix.put(t, motor(1.6 if i == 2 else 0.5, 210 + 30 * i, 1200, 12), 0.018)
    ev = tl["events"]
    for k, note in BLIPS.items():
        mix.put(ev[k], blip(hz(note), 0.5, 0.16), 0.05)
    mix.put(ev["neptune"], chime([hz("E5"), hz("G#5"), hz("B5"), hz("D#6")], 2.6, 0.9), 0.07)
    # 2023: two weeks of silence, then the shout; a low falling blip, then the answer
    mix.put(ev["shout"], blip(hz("E4"), 0.6, 0.2), 0.04)
    mix.put(ev["shout"] + 0.45, blip(hz("B5"), 0.4, 0.14), 0.04)
    for t in tl["clicks"]:
        mix.put(t, click(2400, 0.025), 0.05)
