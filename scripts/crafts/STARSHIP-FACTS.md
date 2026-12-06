# Starship IFT-5 stack: Super Heavy B12 (Block 1) + Ship S30 (Block 1), and Starbase Pad A / OLIT-1, builder `starship.mjs`

Research date 06/12/2026. Mission timeline lives in `teardown/starship-shared/FACTS.md`.
Tags: **[S]** sourced (key given), **[D]** derived (method shown), **[E]** estimate: fan measurement, photo read-off, or secondary/uncited source, **[M]** MODEL (no source; drawn to look right, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).
Units: metres, tonnes (t), z measured up from the booster engine exit plane unless stated. 1 tf = 9.80665 kN.

## Sources (short keys)
| Key | Source |
|---|---|
| [WP-SH] | en.wikipedia "SpaceX Super Heavy" (Block 1 infobox cites Berger/Ars Technica 2024 + SpaceX site; ring data cites NSF 2023 "Building Super Heavy one ring at a time"): https://en.wikipedia.org/wiki/SpaceX_Super_Heavy |
| [WP-SS] | en.wikipedia "SpaceX Starship (spacecraft)" (Block 1 height, tiles via CNBC, heat-shield mass via Everyday Astronaut, flaps via NSF 06/2024): https://en.wikipedia.org/wiki/SpaceX_Starship_(spacecraft) |
| [WP-R] | en.wikipedia "SpaceX Raptor" (Raptor 2 mass/thrust cite NSF 08/2024 https://www.nasaspaceflight.com/2024/08/flight-5-6-preparations-raptor-3/ ; general 1.3 m / 3.1 m cite SpaceX site 2020): https://en.wikipedia.org/wiki/SpaceX_Raptor |
| [WP-SB] | en.wikipedia "SpaceX Starbase" (OLP-1 tower, OLM, deluge, tank farm): https://en.wikipedia.org/wiki/SpaceX_Starbase |
| [FAA-WR] | FAA Written Re-evaluation of the 2022 PEA, Nov 2023 (deluge system): https://www.faa.gov/media/72816 (numbers read via search excerpt) |
| [EA] | Everyday Astronaut, "Starship/Super Heavy Flight #5" (SpaceX countdown + engine layout): https://everydayastronaut.com/starship-super-heavy-flight-5 |
| [WEB] | SpaceX Flight 5 webcast (re-upload https://www.youtube.com/watch?v=1vWLQ-QtKQ0), HUD engine icons and frames read by me this session |
| [GH] | spacecraft-models/starship `dimensions.md` (fan compilation, mostly V3, each value tagged Published/Reported/Estimated): https://github.com/spacecraft-models/starship/blob/main/dimensions.md |
| [SB] | The Space Bucket, "Why does Super Heavy have grid fins?" (grid-fin size): https://thespacebucket.com/why-does-super-heavy-have-grid-fins/ |
| [NSF25] | NSF 11/2025 "SpaceX progress on Starship pad realignment" (drawworks, chopstick landing-rail damping, six-legged mount; read via search excerpt): https://www.nasaspaceflight.com/2025/11/spacex-starship-pad-realignment-future/ |
| [TO] | Tesla Oracle 30/08/2024 "SpaceX upgrades Starship launch tower Chopsticks to catch Flight 5 booster": https://www.teslaoracle.com/2024/08/30/spacex-upgrades-starship-launch-tower-chopsticks-to-catch-flight-5-booster-completes-2nd-tower-stacking-starbase-updates/ |
| [NSF-F5] | NSF "SpaceX aces Flight 5" (Cloudflare blocked; quotes read via search excerpts only): https://www.nasaspaceflight.com/2024/10/spacex-aces-flight-5-flight-6/ |
| Not reached | spacex.com (JS-only page, no text), starship-spacex.fandom.com (HTTP 402), nasaspaceflight.com direct (403), Ringwatchers (no hits). No primary SpaceX drawing exists for any dimension below except overall height/diameter/propellant. |

## 1. Super Heavy B12 (Block 1)
| Item | Value | Tag |
|---|---|---|
| Height | **71 m** with the vented interstage (hot-stage ring), 69 m without | [S] [WP-SH] |
| Diameter | 9 m | [S] [WP-SH] |
| Hot-stage ring (vented interstage) | **~1.8 m** tall, Ø 9 m, open truss/vent slots all round, sits on top of the CH4 tank forward dome; jettisoned after boostback (T+3:43). Mass not published | [E] (1.8 m from secondary; [D] 71 − 69 = 2 m agrees) |
| Steel | stainless (301/304L family), wall **3.97 mm**; standard ring 1.83 m tall × Ø 9 m, ~1,600 kg; 33 rings, the 4 aft rings 1.4 m; ~74 stringers per tank | [S] [WP-SH] (NSF 2023) |
| Empty (dry) mass | **~275 t** | [S] [WP-SH] infobox (Berger) |
| Propellant | [!] **3,400 t** (SpaceX site, Block 1 infobox) vs 3,650 t = 2,860 t LOX + 790 t CH4 (WP body, likely later blocks) → use 3,400 t for B12 | [!] |
| LOX / CH4 split | O/F ≈ 3.6 → **2,661 t LOX / 739 t CH4** | [D] 3,400 × 3.6/4.6 and × 1/4.6 |
| Tank lengths (cutaway) | LOX ~2,218 m³ (ρ ≈ 1.20 t/m³ subcooled) → **~35 m** of barrel; CH4 ~1,642 m³ (ρ ≈ 0.45 t/m³ subcooled) → **~26 m**; area of Ø 9 m = 63.6 m² | [D] (densities are [E] subcooled values) |
| Tank layout | LOX tank aft (lower), CH4 tank forward (upper), shared **common dome** (more elliptical than fore/aft domes); single **CH4 downcomer** runs down the centre of the LOX tank to the engine manifolds; dedicated **header tanks** for the landing burn; LOX header built from a 1 m + a 1.7 m ring of smaller diameter | [S] [WP-SH]; header position (inside the LOX tank, on the axis above the thrust puck) [M] |
| Engines | **33 Raptor 2**: 3 centre + 10 inner ring gimballed (electric TVC), **20 outer ring fixed** | [S] [WP-SH], [EA]; layout seen on [WEB] HUD icon (3 / 10 / 20 rings) |
| Ring radii (pitch circles) | centre 3: **~1.1 m**; inner 10: **~2.5 m**; outer 20: **~4.4 m** (fan values for the V3 booster, same 33-engine plate geometry) | [E] [GH]; check: 2π·2.5/10 = 1.57 m and 2π·4.4/20 = 1.38 m spacing > 1.3 m exit Ø ✓ [D] |
| Outer engines | the 20 fixed engines sit under individual shielded skirts/"RSE" covers in the aft skirt; the 13 gimballing engines are behind a common heat shield | [E] |
| Max thrust | **73.5 MN** (Musk, 11/2024) | [S] [WP-SH]; [D] 33 × 2.256 MN = 74.4 MN ✓ |
| Isp | 327 s SL / 347 s vac (booster engine) | [S] [WP-SH] |
| Grid fins | [!] Block 1 (B7–B15) has **4** electrically actuated steel grid fins (3 is the V3 layout) → use 4 for B12; each **~4.9 m tall × 2.4 m wide** (16 × 8 ft), **~0.5 m** deep, **~3 t** | count [S] [WEB] frames (four fins visible) + [!] [WP-SH]; size [E] [SB]; depth [E] [GH]; mass [E] (uncited secondary) |
| Grid-fin positions | on the forward end of the CH4 tank just below the hot-stage ring, hinge axis ≈ z 66 m; arranged as two pairs, the two catch hardpoints between them | [S] [WP-SH] "hardpoints located between grid fins"; z and angles [M] |
| Catch pins (hardpoints) | **2**, protruding from the top barrel, ~180° apart on the tower-facing axis, used for lifting by the chopsticks and for the catch; NSF: "the lifting pins landed on the landing rails"; tapered stringers just below the pins painted black for Flight 5 imaging | [S] [WP-SH], [NSF-F5] (excerpt); size ~0.6 × 0.6 × 0.8 m box with a round pin, z ≈ 65 m [M] |
| Chines | added after primary tankage assembly; on the LOX tank (fan: four, taller pair and shorter pair) | [S] [WP-SH]; positions/size [E] [GH] |
| Raceway | one conduit along the barrel, tower side | [E] [GH] |
| Aft skirt | engine section below the LOX aft dome with vent panels, ~1.4 m rings ×4 | [S] ring heights [WP-SH]; look [M] |
| Colours | bare stainless steel, darkened/sooty aft skirt; frost bands over the propellant levels during loading; black paint stripe under the pins (Flight 5) | [S] stripe [NSF-F5]; rest [WEB] frames |

## 2. Ship S30 (Block 1)
| Item | Value | Tag |
|---|---|---|
| Height | **50.3 m** | [S] [WP-SS] (Block 2 = 52.1 m) |
| Diameter | 9 m | [S] [WP-SS] |
| Stack | 71 + 50.3 = **121.3 m** | [D] |
| Rings | 21 × 1.83 m, 3.97 mm wall, 301 stainless | [S] [WP-SS] (cites 2020 source; generic) |
| Dry mass | ~100 t (Musk 2021) | [S] [WP-SS]; Block 1 actual probably higher [E] |
| Gross / propellant | **~1,300 t / 1,200 t** | [S] [WP-SS] Block 1 infobox; [!] body text 1,500 t (1,170 LOX + 330 CH4) is a later spec |
| LOX / CH4 | 1,200 t at O/F 3.6 → **939 t / 261 t**; ~783 m³ → **~12 m** of barrel; ~580 m³ → **~9 m** | [D] (same densities as §1) |
| Tank layout | aft LOX tank above the engine bay, forward CH4 tank, common dome; CH4 downcomer through the LOX tank; **LOX header tank in the nose tip, CH4 header tank directly below it** (Block 1) | [S] [WP-SS]; dome shapes [M] |
| Payload bay | nosecone + PEZ slot (Starlink-dispenser door), sealed on S30 | [S] [WP-SS]; door ~8.8 m arc × 0.85 m [E] [GH] (V3 value) |
| Engines | **6 Raptor 2**: 3 sea-level gimballed in the centre + 3 RVac fixed outside them, both triangles interleaved | [S] [WP-SS], [EA]; [WEB] HUD icon: 3 small circles centre, 3 large circles at 120° |
| Ship thrust | 12.25 MN (Block 1) | [S] [WP-SS] |
| Flaps | **4**: 2 forward on the nosecone, 2 aft on the engine bay/LOX tank sides; Block 1 pairs 180° apart (both pairs lie in one plane through the axis); span tip-to-tip **~17 m** [S] [WP-SS]. Forward flap ~2 m tip edge [E] [GH], ~9 m root along the nose [M]; aft flap ~4 m out × ~11 m long [M], 0.7 → 0.35 m thick [E] [GH] | [S]/[E]/[M] |
| Heat shield | **~18,000 hexagonal** black silica tiles, pinned to studs, small gaps; **~480 mm** across corners, sides ~240 mm; heat shield + ablative backup layer **10.5 t** (Block 1) | count [S] [WP-SS] (CNBC); size [E] (forum calculation); mass [S] [WP-SS] (Everyday Astronaut) |
| Tile coverage line | windward half plus margins: ~105° from windward centre on the barrel, ~128° on the nose (fan, V3) | [E] [GH] |
| Colours | windward side black tiles; leeward bare stainless (bright, slightly heat-tinted after flight); S30 flight showed flap-edge damage | [S] [WEB]; [WP] "minor damage to the control flaps" |
| Catch pins (ship) | none needed on S30 (not caught); later ships have 2 pins at z ≈ 39 m | [E] [GH] |

## 3. Raptor 2 (as flown on B12/S30)
| Item | Value | Tag |
|---|---|---|
| Sea-level engine | length **~3.1 m**, nozzle exit Ø **1.3 m** | [S] [WP-R] (SpaceX 2020 family figures) |
| RVac | nozzle exit Ø [!] **2.3 m** measured vs 2.4 m reported → use 2.3 m; length ~4.5 m | [E] [GH] |
| Mass | 1,630 kg | [S] [WP-R] (NSF 08/2024) |
| Thrust | **230 tf = 2.256 MN** SL; 258 tf vac | [S] [WP-R] |
| Isp | SL engine 327 s SL / 347 s vac; RVac ~380 s | [S] [WP-SH]; RVac [E] [GH] |
| Gimbal / throttle | ±15° / ~40–100 % | [E] [GH] (Raptor 3 values, assumed similar) |
| Mixture ratio | ~3.6 | [S] [WP-SH] note |
| Look | Raptor 2 is "naked" compared with Raptor 1 but still plumbed; bell is bare metal with a regenerative-cooled upper nozzle and a darker extension | [E] |

## 4. Starbase Pad A (OLP-1): tower, chopsticks, launch mount
| Item | Value | Tag |
|---|---|---|
| Tower (OLIT-1) height | **146 m** (479 ft FAA no-hazard determination, 03/2021, includes lightning mast); FAA filings give 143–146 m for standard OLITs | [S] [WP-SB]; [NSF25] "146-m Tower 1" |
| Tower build | **9** large stacked steel lattice sections (last lifted 07/2021); square lattice with four corner legs | [S] [WP-SB]; plan size ~12 × 12 m [M] |
| Lightning mast | on top of the tower | [S] (FAA height includes it) |
| Carriage | one carriage carries both arms; wheeled "skates" run in tracks built into the tower legs | [S] search excerpt (Universe Today/Teslarati), [WP-SB] |
| Hoist | cable from a **drawworks** winch (spool) at the tower base, over a **pulley at the top** of the tower | [S] [WP-SB], [NSF25] |
| Arm drive | arms swing horizontally on pivots at the carriage, driven by **linear hydraulic actuators** | [S] [WP-SB]; actuator count/size [M] |
| Arm length | **~36 m** from tower to tip; OLIT-1 arms are the long version that reaches past the OLM (OLIT-2/Pad B arms are shorter) | [E] (several secondary pages agree on 36 m); long-arm note [S] search excerpt |
| Arm height / mass | each arm a ~triangular truss, with triangular stabilisers on the lower arm; "over 700 t" quoted for the arms + carriage | [E] (low-quality, mass ambiguous: do not show) |
| Arm spacing / opening | not published. Must clear a 9 m booster with pins: open gap at the tips ≥ ~12 m, closed gap ~9.5–10 m at the pin rails; opening angle ~20–25° per arm | [M] |
| Closing speed | not published; seen on [WEB] to close in ~2–4 s during the final descent | [E] [WEB] |
| Catch rails | each arm has a **landing rail** on top where the booster pin lands, with a **damping (shock-absorber) system** under the rails; padding added for Flight 5 | [S] [NSF25] (damping), [NSF-F5] "pins landed on the landing rails", [TO] padding |
| Flight-5 arm mods | stoppers removed, reinforcement welds across the arms, padding added, two arm tanks swapped | [S] [TO] |
| Ship QD arm | swinging arm from the tower that supplies propellant, gas and electrics to the ship and stays connected until shortly before launch; covered "hood" at the tip | [S] [WP-SB], [TO]; height on the tower ~ at the ship's aft section, ≈ z 75–80 m above the pad deck [M] |
| Booster stabiliser arm | a third arm used to steady Super Heavy during ship stacking | [S] search excerpt (Universe Today) |
| Booster QD (BQD) | quick-disconnect plate on the launch mount that mates to the booster aft skirt (LOX, CH4, gas, power); retracts and is shielded at launch | [S] (BQD brackets on the mount, search excerpt); geometry [M] |
| Orbital Launch Mount (OLM) | "**six-legged stool**": six large circular steel columns carry a **370 t launch table** (ring) | [S] [WP-SB], [NSF25] |
| OLM table | ring with a central opening for the 33 engines; inner Ø ~9 m, outer ~16 m; table top ~20 m above ground | [M] (not published; scale from photos) |
| Hold-down clamps | **20** clamps round the ring, holding the booster aft skirt | [S] [WP-SB] |
| Flame deflector | **water-cooled perforated steel plate** under the OLM ("steel pancake"); water forced up through the perforations by compressed gas from a deluge tank farm | [S] [WP-SB], [FAA-WR] |
| Deluge water | max **~358,000 gal (1,355 m³)** per launch from ground tanks; plus **~3,000 gal** sprayed down from the mount ring to suppress methane | [S] [FAA-WR] |
| Deluge flow rate | not published. If the full 358,000 gal ran from T−10 s (flame-deflector activation) to ~T+20 s: ~12,000 gal/s ≈ **45 m³/s** | [M] (timing [S] [EA] T−00:00:10 "flame deflector activation") |
| Tank farm (brief) | horizontal and vertical LOX, LN2, CH4 tanks south of the pad; first 95,000-gal LOX and 80,000-gal CH4 tanks in 2018; propellant arrives through pipes to the BQD and ship QD | [S] [WP-SB]; current layout [M] |
| Pad coordinates | ~25.9967° N, 97.1541° W (OLP-1) | [E] (map read-off) |

## Pivots (GLB) suggested
`booster`, `ship`, `hsr` (jettison), `gridfin_1..4` (hinge axis tangential), `flap_fwd_L/R`, `flap_aft_L/R`, `raptor_c1..3 / r1..10 / o1..20` (gimbal on 13), `ship_sl1..3`, `ship_rvac1..3`, `carriage` (translate y), `arm_L/R` (rotate about vertical pivot), `rail_L/R` (damper compress), `ship_qd` (swing), `bqd` (retract), `clamp_1..20`.

## Unknown (do not invent on screen)
B12/S30 as-flown dry masses; propellant loaded on Flight 5; exact grid-fin and pin positions; arm length, opening angle, closing and carriage speeds; damper stroke; OLM table height and ring diameters; deluge flow rate; tile thickness.
