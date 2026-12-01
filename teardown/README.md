# teardown/ — interactive 3D teardowns (skill `teardown`)

One page per machine you can take apart, plus a film recorded from the same code. Built with the kit in
`~/.claude/skills/teardown` (three.js, frame capture, procedural score).

| Folder | What |
|---|---|
| `voyager-shared/` | Both Voyagers (same hardware): `mission.js` (everything as a function of days since launch: Horizons track, Earth distance, light time, RTG power, link budget, instruments, boom deployment, scan platform), `craft.js` (the craft built from code in metres), `stage.js`, `console.js` (Vietnamese UI), `film.js` (script + `render(t)`), `live.js` (the page you drive), `gen_timeline.mjs` |
| `voyager1-shared/`, `voyager2-shared/` | one mission each: `profile.js` (launch, milestones, rates, instrument dates, scan aims, film clock, header text; sets `globalThis.VOYAGER`), `traj.json` + `make_traj.py`, `score.py`, `gen.mjs`, `FACTS.md` (sourced numbers) |
| `voyagerN-live/`, `voyagerN-film/` | entry points: import the profile **first**, then the shared code; `voyagerN-film/timeline.json` is generated |
| `titan-shared/` | Titan IIIE-Centaur TC-7 (launched Voyager 2): `flight.js` (everything as a function of seconds from SRM ignition: TC-7 event marks, thrust/mass/Isp from the flight data report, a planar point-mass flight integrated at load with pitch steering tuned to the real 167 km parking orbit, propellant left, separations), `rocket.js` (the stack in metres from the station drawing, Voyager 2 on top from `voyager-shared/craft.js`), `stage.js`, `console.js`, `film.js`, `live.js`, `score.py`, `gen.mjs`, `FACTS.md`; `exhaust.js` (ray-marched plumes: white-hot core, shock cells, afterburn sheath; the smoke as instanced puffs, a pure function of the flight clock), `pad.js` (LC-41 at T-0 from `PAD-FACTS.md`: transporter, umbilical masts and hoses, the Umbilical Tower, flame trench east, rails south, MST parked north; `buildPad()` stands alone, reusable for any launch shot) |
| `cassini-shared/` | Cassini-Huygens: `mission.js` (two clocks: Saturn Orbit Insertion in SCET minutes, rocket equation over ME-A's 96 min burn, tank levels; Huygens in seconds from the pilot mortar, entry and descent integrated at load through a hydrostatic HASI-shaped Titan atmosphere, one ballistic coefficient matching 268 s / ~400 m/s / 12.4 g, chute drag areas fitted to the landing at t0 + 2:27:50), `craft.js` (the orbiter and probe are Antrosphere's own builders from `scripts/crafts/`, plus the articulated engine cover, propellant levels, GPHS stacks, back cover, pilot chute, entry glow, ME-A's plume from `titan-shared/exhaust.js`), `stage.js` (studio blended to Titan's haze, ground with pebbles), `console.js`, `film.js`, `live.js`, `score.py`, `FACTS.md` |
| `cassini-live/`, `cassini-film/` | entry points |
| `v2-shared/` | V-2 (A-4): `flight.js` (one clock, X = liftoff: igniter X-8, gravity-fed Vorstufe ~3 t, Hauptstufe as the pump spools up, thrust = flow x (300 kN - p Ae), 8-t Vorendstufe for the last 35 m/s, Brennschluss at 1,600 m/s; point mass on a round Earth with Mach-dependent Cd, pitch program fitted to 315 km / 90 km apogee; matches FACTS.md's max-q and record-shot checks), `rocket.js` (Antrosphere's `scripts/crafts/v2.mjs` builder: skin per section, tanks with liquid levels, alcohol duct through the LOX tank, horizontal-shaft turbopump + steam plant, 18-cup chamber, graphite vanes and air rudders on the pitch program, LOX frost, two flames), `site.js` (pine clearing, Brennstand + deflector, umbilical mast), `stage.js` (sky darkening with altitude, the site sliding away, countryside under the arc), `console.js` (trajectory drawn to true scale), `film.js`, `live.js`, `score.py`, `FACTS.md` |
| `v2-live/`, `v2-film/` | entry points |
| `r7-shared/` | R-7 8K71PS + Sputnik 1 (PS-1): `flight.js` (clock T from liftoff 22:28:34; launch command T-16, preliminary stage T-15, strap-ons' intermediate stage T-5.5, core to main stage at 0, the SOB fault at T+16 and the M1-1PS steering upset modelled in `steerAt`; separation T+116.4, early cutoff T+295.4 when the kerosene ran out, PS-1 out at T+314.5; point mass on a round rotating Earth -> 226 x 961 km vs the published 228 x 947), `rocket.js` (Antrosphere `scripts/crafts/r7.mjs` + `sputnik.mjs`: sheared-lathe strap-ons, tanks with liquid levels, RD-107/108 with verniers and rudders, LOX frost + vapour, one plume per block, preliminary-stage torches, the Korolev cross, cap and PS-1 release with antennas springing to 35 deg), `site.js` (Gagarin's Start pit, Tulpan support trusses falling back, cable masts, floodlights = illustration), `stage.js` (night sky dome ray-casting the Earth, Moon at az 226 el 24, airglow), `console.js`, `film.js`, `live.js`, `score.py` (Sputnik beeps after release), `FACTS.md` |
| `r7-live/`, `r7-film/` | entry points |
| `saturnv-shared/` | Saturn V AS-506 (Apollo 11): `flight.js` (T-9 s to Eagle pulled out, all from seconds after range zero: AS-506 event marks, 1-2-2 start, five F-1 then four, J-2 and S-IVB burns, mass and thrust from the flight evaluation report, a planar point-mass ascent integrated at load with 4-term pitch steering tuned by Nelder-Mead, corrections pinning altitude/speed to the published marks, max q 35.2 kPa, insertion 191.1 km / 7,793 m/s, TLI 10,834 m/s), `rocket.js` (Antrosphere `scripts/crafts/saturn-v.mjs` with roll-pattern paint, flags, UNITED STATES; liquids to level, frost, plumes from `titan-shared/exhaust.js`, staging falls, ullage cases, LES jettison, SLA panels, CSM transposition pose, docking and LM extraction), `pad.js` (LC-39A from `PAD-FACTS.md`: mobile launcher, red LUT with 9 swing arms retracting on their real times, hold-down arms, tail service masts, trench and wedge deflector, LOX/LH2 spheres), `stage.js`, `console.js` (ascent profile then log-radius orbit plot), `film.js`, `live.js`, `score.py`, `FACTS.md`, `PAD-FACTS.md` |
| `vostok-shared/` | Vostok-K 8K72K + Vostok 1 (Gagarin, 12/04/1961): `flight.js` (T from lift-off 06:06:59.7 UTC, Moscow and Hà Nội clocks; strap-ons off T+119, fairing T+155, RUP fault T+156, core cut T+298.6 (0.46 s late), Block E lit in the truss T+299.2, cut T+676 (2.4 s late), craft off T+686; point-mass ascent with 6-term steering fitted by Nelder-Mead -> 181 x 327 km, 89.4 min; the way home: TDU-1 retro 10:25:04 for 40.1 s / 132 m/s, the joined craft tumbling ~30 deg/s until the straps let go at 10:35:50 with the cable mast still holding, a ballistic re-entry to ~9.6 g, hatch and seat at 7 km, SA 10:48 / Gagarin 10:53), `rocket.js` (Antrosphere `scripts/crafts/vostok-k.mjs` + `vostok.mjs`: open Warren truss, toroidal Block E tanks with RD-0109 in the kerosene torus hole, two-petal fairing with the boarding-hatch cover, the sphere cut open with Gagarin on his ejection seat, the instrument module with TDU-1, bottles, louvres; plasma, canopies, the cosmonaut under two canopies), `stage.js` (clear April morning over the steppe, sun shadows, R-7 `site.js` reused, Earth from orbit), `console.js` (true-scale climb over the curved Earth, the home altitude/g profile), `film.js` (3 sequences: PHÓNG / QUỸ ĐẠO / VỀ TRÁI ĐẤT), `live.js` (key H = way home), `score.py`, `FACTS.md` (lib3d Blender Vostok errors in §0b) |
| `mr3-shared/` | Mercury-Redstone 3 (Freedom 7, Shepard, 05/05/1961): `flight.js` (T from lift-off 14:34:13 UTC, Florida and Hà Nội clocks; point-mass ascent with a two-term pitch fit (ends ~51 deg) -> cutoff T+142 at 2,252 m/s inertial, tower fired off at cutoff, posigrade separation T+152, turnaround, apogee 187.5 km, retros T+314 (3 x 1000 lbf x 10 s, 5 s apart), pack off T+374, two-layer atmosphere entry to ~11 g, drogue 21,000 ft, main 10,000 ft, splash T+922 at 487 km with Earth's spin taken out of the ground range), `rocket.js` (Antrosphere `scripts/crafts/mercury-redstone.mjs` + `mercury.mjs`: SEDR-station capsule with Shepard on his couch, escape tower, retropack straps, the Redstone tanks, instrument compartment and A-7 with vanes; escape/retro/posigrade jets, entry glow + wake, ringsail main that lies on the water after release), `site.js` (LC-5: pedestal, cherry picker, gantry on rails, blockhouse), `stage.js` (Florida coast, Banana River, Atlantic, Bahamas banks, splash foam), `console.js`, `film.js` (PHÓNG / BAY LÊN / TRỞ VỀ), `live.js`, `score.py`, `FACTS.md` in `mercury-shared/` (MR-3 + MA-6 marks, SEDR 104 stations) |
| `mr3-live/`, `mr3-film/` | entry points |
| `ma6-shared/` | Mercury-Atlas 6 (Friendship 7, Glenn, 20/02/1962): `flight.js` (T from lift-off 14:47:39 UTC; one point-mass run from the pad through three orbits to the splash: five engines, BECO T+129.6, booster section 3,193 kg off at T+132.6, tower T+153.4, SECO T+301.4; FIT = thrust scale + pitch at BECO / SECO -> 161.0 km, 7,843 m/s, -0.047 deg (orbit 160 x 267 km, 88.6 min), retro scale 1.372 (delta-v ~136 m/s, design 137) -> drogue at 4:49:17; the ground track from the trajectory plane through LC-14 at 32.54 deg, bent onto the published splash in the entry; the Sun's elevation/azimuth at the sub-capsule point from the date and the hour -> real sunsets (T+35 min, Indian Ocean) and sunrises (T+1:20, Pacific)), `rocket.js` (Antrosphere `scripts/crafts/atlas-mercury.mjs` + `mercury.mjs`: frosted balloon tank with clipped liquid surfaces, booster section sliding off, sustainer + verniers, retropack kept on and burning off, fireflies), `site.js` (LC-14: stand 6.7 m on a ramp, mast 25.8 m, egress tower, 47 m service tower rolled back, blockhouse), `stage.js` (the Sun from the flight state: day, night, terminator), `console.js` (4 sequences PHÓNG / BAY LÊN / 3 VÒNG / TRỞ VỀ; the trajectory plane round the whole Earth to scale), `film.js`, `live.js` (key O = orbits), `score.py`; facts in `mercury-shared/FACTS.md` §3, §6 |
| `ma6-live/`, `ma6-film/` | entry points |
| `messenger-shared/` | MESSENGER (Mercury orbit 18/03/2011, impact 30/04/2015): `mission.js` (two clocks in seconds: MOI around the LEROS-1b's 870 s burn, integrated backwards from the published first orbit (206.8 km x 12.07 h) with the rocket equation, periapsis centred on mid-burn, oxidizer/fuel levels; END from the last periapsis to the 3.91 km/s impact at 54.4N 210.1E), `geom.js` (craft-centred world: Mercury centre, Sun and craft attitude per clock, Sun sub-points from Horizons), `craft.js` (the builder `scripts/crafts/messenger.mjs`, section through the tank diagonal, liquid levels, LVA and C-thruster plumes, thermal false colour), `stage.js` (Mercury ray-cast in the dome shader with a crater tile pinned to a ground point at 5 scales, impact crater, flash sprite, ejecta), `console.js`, `film.js`, `live.js`, `score.py`, `FACTS.md`, `mercury-map.js` (2k Mercury map as a data URL, Solar System Scope CC BY 4.0) |
| `messenger-live/`, `messenger-film/` | entry points |
| `n1-shared/` | N1-L3 + LK (four launches 1969–1972): `flight.js` (everything as a function of flight seconds per flight 3L/5L/6L/7L: each of the 30 NK-15s' story (KORD shut-offs, pump failures, planned inner cut-off), a 2-D point-mass climb fitted to 7L's 43.6 km at T+107 and 5L's fall back on the pad at T+23, tilt/roll, UTC/Moscow/Hà Nội clocks, events), `rocket.js` (the builder `scripts/crafts/n1.mjs`: Block A/B/V spheres in lattices, 12/8/4 outside lines, grid fins, L3 with Blok G/D, LOK, LK; section faces on the cut liquid, livery per flight, 30 plumes + merged column, tail fire, No. 4 burst, escape tower pull, breakups), `site.js` (Site 110: steppe, flame pit with three channels, table with 24 hold points, 145 m service tower, rails, lightning masts, floodlights), `fireball.js` (puffs as a pure function of time), `stage.js` (sky dome with night/twilight/stars, ground cameras, body-frame cameras), `console.js` (KORD board of all 30, the four flights' altitude curves), `film.js`, `live.js`, `gen_timeline.mjs`, `score.py`, `FACTS.md` |
| `n1-live/`, `n1-film/` | entry points |
| `gemini-shared/` | Titan II GLV-6 + Gemini 6A (12 and 15 Dec 1965): `flight.js` (three clocks: the 12/12 shutdown at 1.2 s, the climb as a 2-D point-mass fitted to SECO at 161 km and 7,834 m/s, the rendezvous range from sunrise to the 0.3 m pass, Florida/Hà Nội time), `rocket.js` (the builder `scripts/crafts/titan-gemini.mjs`: two stages with the oxidizer duct through the fuel tank, the interstage's fire-in-the-hole ports, LR87 + LR91, Gemini with seats, crew, retros, OAMS), `site.js` (LC-19: stand, deflector, the lowered erector, the 31 m umbilical tower), `stage.js` (sky dome, Sun for the date and hour, the two spacecraft alone in orbit), `console.js`, `film.js`, `live.js`, `gen_timeline.mjs`, `score.py`, `FACTS.md` |
| `gemini-live/`, `gemini-film/` | entry points |
| `bepi-shared/` | BepiColombo (2018–2027): `mission.js` (the 8/1/2025 flyby to scale at 295 km, the last ion arc, the 3/9/2026 MTM separation, the 21/11/2026 capture burn as an RK4 integration from the SPICE pre-orbit with a MODEL 79.7 N cut at 1,616 s → 75 h orbit, Mio's planned separation and spin-up), `geom.js` (Sun and Mercury from the craft, illustrative longitudes), `craft.js` (the builder `scripts/crafts/bepicolombo.mjs`: MTM with four T6 on gimbals and 15 m wings, MPO with radiator, HGA, MGA and 3-panel wing, MOSIF, Mio with despun HGA, wires and masts; ion beams, 22 N plumes, ghosting, section), `stage.js` (MESSENGER's Mercury dome + an orrery of the two final orbits), `console.js`, `film.js`, `live.js`, `gen_timeline.mjs`, `score.py`, `FACTS.md` |
| `bepi-live/`, `bepi-film/` | entry points |
| `apollo1-shared/` | Apollo 1 (AS-204, 27 Jan 1967): `mission.js` (clocks from the first call at 23:31:04.7 GMT: the cabin pressure through the Board's published points with a MODEL curve between, the fire's stages, the rescue with the sourced order and MODEL moments, the unified hatch), `site.js` (LC-34 at night: pedestal, umbilical tower, swing arm 4 + White Room at 67 m, service structure, floodlights), `craft.js` (the builder `scripts/crafts/apollo1.mjs`: Block I CM with heat shields, pressure vessel, couches, crew, MDC, bays, ECU, three-layer hatch, Block II hatch, SM, LES + BPC, Saturn IB; the fire as a schematic of glowing points + soot, crew never shown with it), `stage.js` (studio / pad at night / dark cabin), `console.js`, `film.js`, `live.js`, `gen_timeline.mjs`, `score.py`, `FACTS.md` |
| `apollo1-live/`, `apollo1-film/` | entry points |
| `solo-shared/` | Solar Orbiter (2020–): `mission.js` (the 7/2/2027 perihelion as a Kepler orbit from Horizons' elements, a 0.552 AU e 0.4912; flux, Sun size, MODEL shield temperature ∝ r^-1/2 from 500 °C and MODEL array tilt; Metis's 2026 door with a Horizons distance table; Venus flyby 5 on 24/12/2026 as a hyperbola through Horizons' closest approach, r_p 6,996.9 km, v_inf 18.46 km/s; the inclination steps by flyby), `geom.js` (the craft frame in ICRF at the flyby, Sun and Venus pole from the IAU), `craft.js` (the builder `scripts/crafts/solar-orbiter.mjs`: SRF-based bus, shield front/brackets/base/blades with 8 feedthroughs + doors, 2×3-panel wings, HGA on its gimbal, MGA, 4.4 m boom with MAG/SCM/EAS, three RPW stacers; shield apart, section, ghosting, thermal false colour only where a temperature is published), `stage.js` (limb-darkened Sun at the true angular size, ray-cast Venus with a hazy limb, an orrery of the tilting orbit), `console.js`, `film.js`, `live.js`, `gen_timeline.mjs`, `score.py`, `FACTS.md` |
| `solo-live/`, `solo-film/` | entry points |
| `atlas-lab/` | lab, not shipped: the Atlas builder beside the Redstone, cut open with the booster section dropped |
| `mercury-lab/` | lab, not shipped: the Mercury capsule (MR3/MA6 trims) and the Mercury-Redstone builder on a turntable |
| `lm-shared/` | Apollo 11 LM-5 "Eagle": `flight.js` (descent from PDI: 13 % for 26 s, P63 at FTP until the demand drops under 57 % (throttle recovery ~337 s), E-guidance to high gate 2,173 m / -38 m/s at 538 s, P64 to the P66 entry at 683 s, P66 a Hermite path through the ALSJ altitude/rate calls, contact light at 754.9 s at -0.52 m/s, 0.64 m/s left drift, 13 deg left yaw; DPS Isp 296 s effective [D] so it lands at 7,327 kg with 349 kg left; ascent 10 s vertical + E-guidance, cutoff when apolune reaches 88.9 km -> 434.3 s, 89 x 18 km, 2,671 kg vs the real 434.9 s, 88.9 x 17.4 km, 2,689 kg), `lm.js` (Antrosphere `scripts/crafts/apollo-lm.mjs`; quarter cut = two clip planes intersected per group (descent at z 0, ascent at z 1.1 so the cabin opens), liquids rebuilt to level, faint vacuum plumes, RCS puffs, probes folding as the pads come down), `site.js` (5 km regolith plate with the Moon's curvature, Little West + West crater + boulder field, flag knocked over at lift-off, PSEP, LRRR, radial dust sheet, foil flakes), `stage.js` (black sky, Sun az 88.8 el 10.65 -> 21.65 with GET, Earth az 272 el 59.4 lit for its phase, the Moon ray-cast with 6 crater octaves), `console.js` (GET + UTC clock, descent/ascent profile, throttle chart with alarm ticks, PROGRAM ALARM banner), `film.js`, `live.js`, `score.py`; facts in `saturnv-shared/FACTS.md` §4–7 |
| `lm-live/`, `lm-film/` | entry points; render with `teardown-out/_lm.sh [build|beats]` |
| `titan-fxtest/` | lab, not shipped: fixed shots of each plume and of the pad for tuning (t picks the shot) |
| `titan-live/`, `titan-film/` | entry points (import the Voyager 2 profile first: the craft reads it) |
| `voyager1-test/` | geometry check: eight angles, section, explode, launch pose |
| `voyager-ref/ref.py` | Blender stills of NASA's `public/models/voyager-detail.glb` to build against |

## Setup (once)

`node_modules/three` here must be a junction to the skill's copy, or the bundle carries two three.js builds:

    cmd /c mklink /J teardown\node_modules\three %USERPROFILE%\.claude\skills\teardown\node_modules\three

If `npx playwright install chromium` is stuck, set `CHROMIUM` to an installed headless shell
(`%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*\chrome-headless-shell-win64\chrome-headless-shell.exe`).

## Commands (from the repo root)

    set K=%USERPROFILE%/.claude/skills/teardown
    node $K/sims/build.mjs ./teardown/voyager1-live ./teardown/voyager1-film ./teardown/voyager2-live ./teardown/voyager2-film ./teardown/titan-live ./teardown/titan-film ./teardown/cassini-live ./teardown/cassini-film ./teardown/v2-live ./teardown/v2-film ./teardown/r7-live ./teardown/r7-film ./teardown/lm-live ./teardown/lm-film ./teardown/messenger-live ./teardown/messenger-film ./teardown/n1-live ./teardown/n1-film ./teardown/gemini-live ./teardown/gemini-film ./teardown/bepi-live ./teardown/bepi-film ./teardown/apollo1-live ./teardown/apollo1-film ./teardown/solo-live ./teardown/solo-film   # -> teardown-out/dist/*.html
    python teardown/voyagerN-shared/make_traj.py                                   # traj.json from data/probes
    # timeline.json from film.js (N = 1 or 2; same pattern for the capture/score lines below):
    NODE_PATH=$K/node_modules node $K/node_modules/esbuild/bin/esbuild teardown/voyagerN-shared/gen.mjs --bundle --platform=node --format=esm --alias:teardown-kit=$K/sims/kit --external:three* --loader:.woff2=empty --outfile=teardown-out/_gen.mjs && node teardown-out/_gen.mjs teardown/voyagerN-film/timeline.json
    node $K/sims/capture.mjs voyager1-film --size 1600x900 --dpr 1.2 --stills beats --timeline teardown/voyager1-film/timeline.json --cols 4 --out teardown-out/v1-beats.png
    node $K/sims/capture.mjs voyager1-film --size 1600x900 --dpr 1.2 --out teardown-out/voyager1-silent.mp4
    python $K/run_sfx.py teardown/voyager1-shared/score.py
    ffmpeg -y -i teardown-out/voyager1-silent.mp4 -i teardown-out/voyager1-score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart teardown-out/voyager1.mp4

## Gotchas

- Vietnamese glyphs: the build inlines only Latin fonts; `fonts.js` adds the Vietnamese subsets (unicode-range) and
  waits for them before the first frame.
- The boom deployment order/timing in the first hours is illustrative (no published hour-by-hour timeline); the UI
  says "THỨ TỰ MINH HOẠ". RTG boom length and tank diameter are from drawings, not a primary source (FACTS.md).
- Voyager 2: closest approaches are distances from the planet centre computed from the Horizons encounter tracks;
  the dish is silent 21/07–04/08/2023 (rate 0 bps); the 1 light-day tick is a forecast (~late 2035). Some
  instrument switch-off dates (ISS, IRIS, PPS) rest on secondary sources (FACTS.md).
- Titan: altitude and speed per event are not published, so they are a model (the console says so); the shroud mass
  (not found) was tuned with the steering to 5.65 t so MECO-1 lands at 167 km circular, 7.80 km/s; injection comes
  out at 14.0 km/s (report: 14.0-14.8). Whether the boattail leaves with the shroud is not stated; here it stays.
- Power is a model (Pu-238 decay × thermocouple ageing fitted to ~225 W in 2023, ~4 W/yr); NASA has published no
  2025–26 wattage.
- Cassini imports `scripts/spacecraft-parts.mjs` and `scripts/crafts/*.mjs` from the Antrosphere side; the kit's
  build.mjs resolves every `three` import to its own copy so the page carries one three.js. The SOI mass (4,535 kg)
  and the tank levels are a model; the cover's open/close times are estimates (no published time). Titan's sky colours
  are illustrative, after DISR imagery.
- V-2: a rocket that pitches over needs its clipping planes (section, liquid levels) carried to world space every frame
  (`plane.applyMatrix4(root.matrixWorld)`); a part cut open is seen from inside, so every cut material is DoubleSide.
- V-2: `makeSmoke` (titan-shared/exhaust.js) takes `scale`, `radial`, `start` and `density(tau)` for a small rocket on
  a deflector; the Titan's defaults are unchanged.
- R-7: one NaN pixel blanked whole frames (transparent canvas, the page showing through) -> the vernier flame shader's
  `pow(1 - a, k)` got a slightly negative base from interpolated UVs. Clamp every pow base, also in small torch shaders.
  Find such a culprit by hiding meshes with `layers.disableAll()` (update() resets `.visible` each frame) and reading
  one pixel back.
- R-7: on a night scene the overlay's ink text vanishes: header on a dark gradient band, callouts in light text with a
  dark shadow.
- Name clash: `teardown-out/v2-*` was used by Voyager 2's old renders; the V-2 rocket's review sheets are `a4-*`.
- LM: a normal map on flat PlaneGeometry blanket panels (no tangents) turned the Kapton into fire-like glitter under a
  low Sun; the foil uses a mottled colour + roughness map instead, metalness 0.45 (a mirror-metal foil reflects the
  black sky and reads as black).
- LM: a quarter cut is two clip planes with `material.clipIntersection = true`; the liquid level can't join that set
  (it would need a union), so liquids are rebuilt as a lathe up to the level each frame. GTAO is switched off while
  the cut is on (its normal pass can't carry per-group planes).
- LM: the regolith plate only shows near the landing point (|x| < 3 km, h < 3 km); the film cuts there (P64 view at
  c = 590 s) so the plate never pops in mid-shot. Vacuum plumes are kept faint on purpose (hypergolic exhaust is
  nearly invisible in sunlight).
- MESSENGER: a planet seen from 200 km and from 50 m in one film is ray-cast in the dome shader, its centre computed
  relative to the camera in JS doubles and the quadratic written as (L-R)(L+R); the relief tile must be pinned to a
  fixed ground point, or it slides with the craft. Cameras near a planet are `rel` (offset from the anti-planet
  direction) or `local` (frame of the local vertical): a camera framed in the site's frame looks above the horizon
  1,600 km out. A cut must not blend between camera kinds.
- MESSENGER: a cut tank half-shell looks whole from outside; give tanks a dark BackSide lining and show launch fill
  levels in the parts tour, or the section reads as nothing. Ghosting must yield to the thermal view (focusK x (1-thermal)).
- No CSS transitions on overlay elements: captured frames don't advance wall-clock time, so a fade shows up late or never.
- N1: a sphere cut by the section plane still looks whole (the far half shows through the cut); add a flat face of
  the liquid's profile on the plane (ShapeGeometry of the mirrored profile, shown when section > 0.97).
- N1: per-group material clones (for ghosting/clipping) don't follow a livery change on the source material; copy the
  colour from `userData.src` every frame. The state clamp must go below the ignition start (-10, not -3), or the
  engines light on the pad. A camera inside the merged plume column washes the frame orange: under/base views are
  body-frame cameras outside the column. The 5L fit can't meet both the ~200 m peak and the T+23 fall on the pad in a
  point-mass model; it keeps the fall time (peak ~345 m) and says so in `flight.js`.
- Gemini: two spacecraft metres apart with one of them 1 km away need a small near plane (0.1 m), not the
  distance-scaled one. In orbit the Sun's angle out of the orbit plane decides whether the near sides are lit: a Sun in
  the plane lights the far side of a side-on camera and the black re-entry modules vanish. The look-up shot past
  Gemini 6A's nose is a fixed `pos` camera (no orbit drag); view functions take seconds since the view began, so a
  drift of 0.6 per second moves a camera metres. Fire-in-the-hole jets swept aft read as staging; radial ones as a blast.
- Bepi: console button keys share one map (`btn`): a sequence and a part with the same key (`mio`) overwrite each
  other and the sequence button goes dead; sequence keys are `seq:<k>`. A 30 m-span stack needs studio cameras at
  d ≈ 40 and a shadow box of ±17 m; parts views come in close. The studio always resets the per-sequence states
  (MTM gone, Mio out), or a part tour after the capture burn shows the stack without its MTM.
- Camera blends must give every key a default (fov 30): a view with `fov` blended from one without gives NaN and a
  black frame (Apollo 1's live pad close-up). Floodlit night scenes: SpotLight decay 2 and ~14,000 cd at 80 m; bloom
  threshold 1.5 in the studio, or white SM skin and ablator bloom out.
- Apollo 1: a memorial subject. The fire is a schematic (points along the Board's path, soot), the crew is hidden in
  every fire and rescue shot, the score has no hits; the names close the film.
