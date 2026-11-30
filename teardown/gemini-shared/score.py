"""Score for the Gemini 6A teardown film: a brighter bed (F major, 76 bpm) for the first rendezvous, and the
rocket as sound. The roar follows the film's own level curves (stage I's two chambers, then stage II's single LR91,
thinner and higher, both quieter with height), so every cut is heard where it is seen. 12/12: a riser, 1.2 s of
roar, the MDS relay's click and silence (Schirra did not pull the ring). 15/12: a riser, one deep hit at lift-off;
fire in the hole as a short crack and rush, the bolts' thud at staging; SECO's click, the spacecraft's pyros and
OAMS hiss. Then near silence in orbit: a chime at sunrise on Gemini 7, a soft one at the 37 m stop, and the last
chord at the 30 cm pass.

    python run_sfx.py <repo>/teardown/gemini-shared/score.py

Every time comes from gemini-film/timeline.json, which mirrors film.js and flight.js.
"""

import os

from sfx.score_kit import bang, bed, chords, hz, rumble, thud
from sfx.synth import bandnoise, blip, chime, click, impact, riser, whoosh

TIMELINE = "../gemini-film/timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "gemini-score.wav")
TARGET_LUFS = -14.0
SEED = 1965
SR = 48000

CHORDS = chords("Fmaj9:F2 C3 E3 G3 A3/F1", "Dm9:D2 A2 C3 E3 F3/D1", "Bbmaj7:Bb1 F2 A2 D3/Bb0", "C6sus:C3 F3 G3 A3/C2")
MOTIF = [(0.5, hz("A5")), (1.5, hz("C6")), (2.5, hz("G5"))]


def lerp_curve(level):
    def lv(t):
        x = t * 20
        i = int(x)
        if i >= len(level) - 1:
            return level[-1]
        a, b = level[i], level[i + 1]
        return a + (b - a) * (x - i)

    return lv


def roar_curve(level, level2, dur):
    """Stage I: dark band noise and a low rumble; stage II: a thinner, higher hiss. Both from 20 Hz level samples."""
    n = int(dur * SR)
    lv = lerp_curve(level)
    lv2 = lerp_curve(level2)
    noise = bandnoise(n, lambda k: 220 + 140 * lv(k / SR), q=0.42)
    low = rumble(dur, lambda t: 32 + 10 * lv(t), 1.0)
    crack = bandnoise(n, lambda k: 2600, q=0.7)
    hiss = bandnoise(n, lambda k: 900, q=0.5)
    out = []
    for k in range(n):
        t = k / SR
        g = lv(t)
        g2 = lv2(t)
        out.append(g * (0.9 * noise[k] + 0.45 * low[k]) + g * g * 0.25 * crack[k] + g2 * 0.8 * hiss[k])
    return out


def score(mix, tl):
    dur = tl["duration"]
    ev = tl["events"]
    left, right, low, drums = bed(dur, 76, CHORDS, MOTIF, motif_voice="epiano", kicks=(0,), snares=(), hats=0, swing=0.0, keys_vel=0.5, keys_lp=2800)
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.02)

    # the parts tour on the pad: a soft tick on each change
    for t in tl["parts"]:
        if ev["studio"] - 0.1 <= t < ev["abort"] - 0.1:
            mix.put(t, blip(hz("C6"), 0.08, 0.04), 0.02)

    # every sequence change: a short whoosh across the cut
    for k in ("abort", "launch", "rdv"):
        mix.put(ev[k] - 0.35, whoosh(0.7, 2400, 400, 0.3), 0.035)

    # the roar, from the film's own level curves
    mix.put(0, roar_curve(tl["level"], tl["level2"], dur), 0.15)

    # 12/12: a riser into ignition, the MDS relay at 1.2 s, then silence
    mix.put(ev["abortIgn"] - 1.4, riser(1.4, 150, 3000), 0.05)
    mix.put(ev["abortCut"], click(1500, 0.04), 0.09)
    mix.put(ev["abortCut"] + 0.02, thud(46, 0.2, 0.9), 0.06)

    # 15/12: a riser into ignition, a deep hit as the bolts blow
    mix.put(ev["ign"] - 1.4, riser(1.4, 150, 3000), 0.05)
    mix.put(ev["lift"], impact(1.8), 0.15)

    # fire in the hole: stage II lights inside the interstage, a crack and a rush; the bolts cut stage I away
    mix.put(ev["fih"], bang(0.6, 7), 0.08)
    mix.put(ev["fih"] + 0.05, whoosh(1.0, 600, 3600, 0.35), 0.06)
    mix.put(ev["staging"], thud(52, 0.25, 1.0), 0.1)
    mix.put(ev["staging"] + 0.02, click(900, 0.05), 0.05)

    # SECO: the engine stops, the spacecraft fires its pyros and backs off on two OAMS jets
    mix.put(ev["seco"], click(1500, 0.04), 0.08)
    mix.put(ev["sep"], click(700, 0.06), 0.06)
    mix.put(ev["sep"] + 0.08, click(800, 0.05), 0.05)
    mix.put(ev["sep"] + 0.2, bandnoise(int(1.6 * SR), lambda k: 3200, q=0.6), 0.012)

    # orbit: near silence, a chime when the Sun comes up on Gemini 7, another at the stop, the last at the 30 cm pass
    mix.put(ev["sunrise"] + 0.3, chime([hz("F5"), hz("A5"), hz("C6")], 2.6, 0.8), 0.05)
    mix.put(ev["stop"], chime([hz("C5"), hz("G5"), hz("A5")], 2.4, 0.8), 0.045)
    mix.put(ev["close"], chime([hz("F4"), hz("C5"), hz("E5"), hz("A5"), hz("C6")], 3.0, 0.9), 0.065)
    mix.put(ev["close"] - 0.6, rumble(min(2.6, dur - ev["close"] + 0.6), lambda t: 30, 1.0), 0.02)
