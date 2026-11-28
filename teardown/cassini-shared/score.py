"""Score for the Cassini-Huygens teardown film: the Voyager pages' open Emaj9 bed at 72 bpm, and the mission as sound.
A soft whoosh at the ring-plane crossing; a servo whirr as the engine cover folds back and again as it closes; a riser
into ignition and ME-A's burn as a thin low hum with a hiss (a 445 N engine in vacuum: no roar); a blip when Saturn
captures the craft and one at cutoff; a pyro pop and a spring when Huygens leaves; the entry as a swelling dark rush
that peaks with the heating; the pilot mortar's crack, the main chute's snap, the shield's release, the stabiliser's
smaller snap; a wind bed under the chutes thinning toward the ground; a soft thud at touchdown and the chime.

    python run_sfx.py <repo>/teardown/cassini-shared/score.py

Every time comes from cassini-film/timeline.json, which mirrors film.js.
"""

import os

from sfx.score_kit import bed, chords, hiss, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, impact, riser, whoosh

TIMELINE = "../cassini-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "cassini-score.wav")
TARGET_LUFS = -14.0
SEED = 2004
SR = 48000

CHORDS = chords("Emaj9:E2 B2 D#3 F#3 G#3/E1", "C#m9:C#2 G#2 B2 D#3 E3/C#1", "Amaj7:A2 E3 G#3 C#4/A1", "B6sus:B2 E3 F#3 G#3 C#4/B1")
MOTIF = [(0.5, hz("G#5")), (1.5, hz("B5")), (2.5, hz("F#5"))]


def rush(dur, level_at, centre=260, q=0.45, low_hz=38):
    """Band noise plus a low rumble, shaped by level_at(t) 0..1."""
    n = int(dur * SR)
    noise = bandnoise(n, lambda k: centre, q=q)
    low = rumble(dur, lambda t: low_hz + 4 * level_at(t), 1.0)
    return [level_at(k / SR) * (0.9 * noise[k] + 0.35 * low[k]) for k in range(n)]


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 72, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.55, keys_lp=2800)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.025)

    # Saturn Orbit Insertion
    mix.put(ev["ring"] - 0.5, whoosh(1.4, 500, 2600, 0.35), 0.05)
    for t in (ev["coverOpen"], ev["coverClose"]):
        mix.put(t, rush(1.0, lambda x: 0.2 * min(1, x / 0.15) * min(1, (1.0 - x) / 0.2), 900, 0.6, 60), 0.05)
        mix.put(t + 0.95, blip(hz("B5"), 0.12, 0.05), 0.035)
    a, z = tl["burn"]
    mix.put(a - 1.4, riser(1.4, 160, 2600), 0.045)
    mix.put(a, impact(1.0), 0.08)
    L = z - a
    mix.put(a, rush(L, lambda x: 0.5 * min(1, x / 0.25) * min(1, (L - x) / 0.3), 180, 0.5, 34), 0.07)
    mix.put(a, hiss(L, 3000, 1.0), 0.02)
    mix.put(ev["capture"], blip(hz("G#5"), 0.5, 0.16), 0.05)
    mix.put(ev["cutoff"], blip(hz("E5"), 0.6, 0.18), 0.05)

    # Huygens leaves
    mix.put(ev["release"], thud(110, 0.06, 0.3), 0.09)
    mix.put(ev["release"] + 0.03, whoosh(0.9, 2400, 700, 0.3), 0.03)
    # entry: a dark rush that swells to the heating peak and fades by the mortar
    a, z = tl["entry"]
    pk = ev["entryPeak"] - a
    L = z - a
    mix.put(a, rush(L, lambda x: (x / pk) ** 2 if x < pk else max(0.0, 1 - (x - pk) / (L - pk)) ** 1.5, 320, 0.4, 30), 0.12)
    # the chutes
    mix.put(ev["pilot"], impact(0.9), 0.1)
    mix.put(ev["main"], whoosh(0.8, 300, 1800, 0.25), 0.08)
    mix.put(ev["main"] + 0.25, thud(70, 0.08, 0.4), 0.1)
    mix.put(ev["shield"], thud(95, 0.06, 0.3), 0.07)
    mix.put(ev["shield"] + 0.05, whoosh(1.2, 1600, 300, 0.3), 0.04)
    mix.put(ev["swap"], thud(85, 0.06, 0.3), 0.07)
    mix.put(ev["swap"] + 0.15, whoosh(0.6, 400, 2000, 0.25), 0.05)
    # wind under the chutes, thinning toward the ground
    a = ev["main"]
    L = ev["land"] - a
    mix.put(a, hiss(L, 900, 1.0), 0.025)
    mix.put(ev["lamp"], blip(hz("D#6"), 0.2, 0.06), 0.03)
    # touchdown
    mix.put(ev["land"], thud(55, 0.12, 0.6), 0.14)
    mix.put(ev["land"] + 0.4, chime([hz("E5"), hz("G#5"), hz("B5"), hz("D#6")], 2.6, 0.9), 0.07)
