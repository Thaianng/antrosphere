# Falcon 9 Block 5 (first stage + stack, ground and recovery machinery), builder `falcon9.mjs`

Research date 06/12/2026. Mission timeline (Starlink Group 5-12, 23/06/2023, B1069.8, SLC-40 → JRTI; webcast telemetry read frame by frame) lives in `teardown/falcon9-shared/FACTS.md`. Demo-2 (B1058.1, LC-39A → OCISLY) rows are kept below where they describe hardware.
Tags: **[S]** sourced (key below), **[D]** derived (method shown), **[E]** estimate / secondary or uncited source / read off a photo, **[M]** MODEL (no source; drawn to look right, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).

## Sources (short keys)
| Key | Source |
|---|---|
| [FUG] | SpaceX, *Falcon User's Guide*, May 2025 (PDF text read): https://www.spacex.com/assets/media/falcon-users-guide-2025-05-09.pdf |
| [KIT] | NASA/SpaceX *Demo-2 press kit* (PDF read, copy on elonx.cz): https://www.elonx.cz/docs/press_kits/DM-2_NASA_press_kit.pdf ; same Falcon 9 / LC-39A pages repeat in the NASA CCP kit https://www.nasa.gov/specials/ccp-press-kit/main.html |
| [WFT] | en.wikipedia "Falcon 9 Full Thrust" (spec table cites *Espace & Exploration* No. 39, 2017, and Falcon User's Guide 2019): https://en.wikipedia.org/wiki/Falcon_9_Full_Thrust |
| [WB5] | en.wikipedia "Falcon 9 Block 5": https://en.wikipedia.org/wiki/Falcon_9_Block_5 |
| [WM] | en.wikipedia "Merlin (rocket engine)": https://en.wikipedia.org/wiki/Merlin_(rocket_engine) |
| [WRLS] | en.wikipedia "SpaceX reusable launch system development program": https://en.wikipedia.org/wiki/SpaceX_reusable_launch_system_development_program |
| [WASDS] | en.wikipedia "Autonomous spaceport drone ship": https://en.wikipedia.org/wiki/Autonomous_spaceport_drone_ship |
| [WFR] | en.wikipedia "SpaceX fairing recovery program": https://en.wikipedia.org/wiki/SpaceX_fairing_recovery_program |
| [SPC] | Space.com, "SpaceX adds new astronaut walkway to historic NASA launch pad" (Aug 2018): https://www.space.com/41631-spacex-new-astronaut-walkway-launch-pad.html ; Space.com "SpaceX retires giant net boats": https://www.space.com/spacex-retires-rocket-payload-fairing-net-boats |
| [ELX] | elonx.net "Octagrabber" compendium: https://elonx.net/octagrabber/ ; orbitalradar.com fleet card: https://orbitalradar.com/recovery-fleet/octagrabber |
| [CRS5] | Musk posts after CRS-5 (Jan 2015) as reported by Space.com: https://www.space.com/28236-spacex-rocket-landing-hydraulic-fluid.html and Planetary Society: https://www.planetary.org/articles/20150112-reconstructing-sea-dragon |
| [TSL] | Teslarati on grid fins (titanium → steel article): https://www.teslarati.com/spacex-starship-super-heavy-grid-fins-titanium-to-steel/ |
| [MUSK17] | Musk post 25/06/2017, "single piece cast & cut titanium" grid fins: https://twitter.com/elonmusk/status/878821062326198272 (via [WB5]) |
| webcast | SpaceX webcast "Starlink Mission" 23/06/2023 (Starlink Group 5-12, B1069.8): https://www.youtube.com/watch?v=9lwAP91Y7Cs (frames read this session) |
| Not reached | spaceflight101.com Falcon pages (404), Spaceflight Now (403), Teslarati leg-retraction article (403), web.archive.org (blocked). No public SpaceX drawing gives leg, grid-fin or Octaweb dimensions: those are photo estimates or models below. |

## 1. Stack (metres)
| Item | Value | Tag |
|---|---|---|
| Height with standard fairing | **70.0 m** | [S] [FUG] "70 m (229.6 ft) including both stages, interstage and standard fairing"; [KIT] 70 m. (75.2 m with extended fairing [FUG]) |
| Height with Crew Dragon | **~65.7 m** | [S] [WFT]/[WB5] infobox; [D] check 47.1 + ~10 + 8.1 Dragon ≈ 65 m ✓ |
| Diameter (both stages) | **3.66 m** (12 ft) | [S] [FUG] |
| First stage length (tank + engine section, no interstage) | [!] 41.2 m (WP infobox) vs **42.6 m** (WP spec table, *Espace & Exploration*) → use **42.6 m**: with the 4.5 m interstage it gives the widely quoted ~47 m landed booster ([ELX] "47-metre-tall") | [!] |
| Interstage | **4.5 m**, aluminium-honeycomb core with carbon-fibre face sheets; fixed to the top of S1; carries the separation system | [S] [FUG] (build), [WFT] (length) |
| Landed booster height | **~47.1 m** (42.6 + 4.5) | [D] |
| Second stage length | [!] 12.6 m (spec table) vs 13.8 m (infobox) → use **12.6 m tank-to-nozzle-exit**, the MVac bell sits inside the interstage | [!] [WFT] |
| S2 exposed above interstage (incl. PAF) | ~9.7 m (70 − 47.1 − 13.2) | [D] |
| Standard fairing | **Ø 5.2 m, 13.2 m tall**, carbon-fibre composite halves, ~1,700 kg | [S] [FUG] (Ø, 13.2 m); mass [WFT]. [!] task brief said 13.1 → use **13.2** ([FUG]) |
| Extended fairing | Ø 5.2 m, 18.7 m | [S] [FUG] |
| Crew Dragon (Demo-2 payload) | ~8.1 m with trunk, Ø ~4 m | [E] (SpaceX site figures, not re-read this session) |

## 2. First stage structure and tanks (cutaway)
| Item | Value | Tag |
|---|---|---|
| Tank material | aluminium-lithium skin, aluminium domes; LOX tank monocoque, RP-1 tank skin-and-stringer; friction-stir welded | [S] [FUG]; alloy 2195-T8 [WFT] (Light Metal Age) |
| Tank order | **LOX on top, RP-1 below**, common dome between them | [S] [FUG] "a common dome separates the LOX and RP-1 tanks" |
| LOX downcomer | **double-wall transfer tube carries LOX through the centre of the RP-1 tank** to the engine section | [S] [FUG] |
| Propellant (S1) | LOX **287,400 kg**, RP-1 **123,500 kg** (total 410.9 t) | [S] [WFT] |
| Densified propellant | LOX subcooled to **66.5 K** (−206.7 °C), RP-1 chilled to **266.5 K** (−6.6 °C) | [S] [WFT] (Musk) |
| Mixture ratio | 2.33 (287.4 / 123.5) | [D] |
| Tank split for cutaway | LOX ρ ≈ 1,230 kg/m³ subcooled → ~234 m³; RP-1 ρ ≈ 820 kg/m³ chilled → ~151 m³; area of Ø 3.66 m = 10.5 m² → LOX ~22 m, RP-1 ~14 m of barrel (+ domes, ullage) | [D] (densities [E]) |
| Pressurisation | heated helium; helium COPVs (carbon overwrapped bottles) mounted **inside the LOX tank**; Block 5 flies "COPV 2.0" | [S] [FUG] heated He; [WB5] COPV 2.0; in-LOX placement [E] (AMOS-6 investigation reports) |
| S1 dry mass | [!] 22,200 kg ([WFT], 2017 FT figure) vs ~25,600 kg (common Block 5 estimate with legs/fins, no primary source) → use **~25.6 t landed** in the sim, label "≈" | [!] |
| S1 gross | 433,100 kg | [S] [WFT] |
| S2 | dry 4,000 kg, gross 111,500 kg; LOX 75,200 kg, RP-1 32,300 kg | [S] [WFT] |
| Liftoff mass | **549,054 kg** | [S] [KIT] |
| Separation | 3 mechanical latches between interstage top and S2 fuel tank base; He releases them, He preloads **4 pneumatic pushers + a redundant centre pusher** | [S] [FUG] |

## 3. Engines
| Item | Value | Tag |
|---|---|---|
| Merlin 1D (S1) | gas generator, single-shaft turbopump, pintle injector, regen-cooled milled copper-alloy chamber | [S] [FUG] |
| Thrust per engine | **845 kN SL** (190,000 lbf), **981 kN vac** | [S] [FUG] SL; [WM] vac |
| Stage thrust at liftoff | [!] [FUG] text **7,605 kN** vs [FUG] table 7,686 kN; 9 × 845 = 7,605 → use **7,605 kN** | [!] [D] |
| Throttle (per engine) | **190,000 → 108,300 lbf SL (≈ 57 %)** | [S] [FUG] table; [WM] "later refinements allow 40 %" [E] |
| Isp | 282 s SL / 311 s vac (WP flags "needs update") | [S] [WM], [WFT] |
| Chamber pressure | 9.7 MPa | [S] [WM] |
| Expansion ratio | 16 | [S] [WFT] |
| Dry mass | 470 kg (Quora answer by T. Mueller, weak) | [E] [WM] |
| Nozzle exit Ø | **0.92 m** | [S] [WM] infobox "diameter 0.92 m" |
| Engine length | ~2.9 m (Merlin 1C infobox 2.92 m; 1D not given) | [E] |
| Ignition | TEA-TEB pyrophoric (green flash); ground-supplied at liftoff, onboard for the 3 relight engines | [S] [FUG] lists TEA-TEB for MVac; S1 use [E] (visible green flash on webcasts) |
| Relight engines | centre + two opposite outer engines (3) for boostback/entry; **centre engine alone** for a 1-engine landing burn | [S] [WRLS] ("3 engines", centre engine 4 burns on RTLS); which outer pair [E] |
| Octaweb layout | **8 around 1**, circular ring | [S] [FUG] "eight engines surrounding a center engine" |
| Octaweb radii | outer engine centres on **r ≈ 1.32 m**, 45° apart (clocking relative to fins/legs not sourced); nozzle chord gap 2·1.32·sin 22.5° − 0.92 = 0.09 m | [M] (derived to fit Ø 0.92 bells inside Ø 3.66) |
| Octaweb build | Block 5: bolted, not welded; reusable heat shield over engine plumbing at the base | [S] [WB5] |
| MVac | 1 engine, **981 kN vac** (220,500 lbf), **348 s**, **165:1** fixed nozzle, throttle to 140,679 lbf (≈ 64 %) [FUG] / 39 % [WM], nozzle exit **Ø ~3.3 m** | [S] [FUG], [WM]; [!] throttle → use [FUG] |
| MVac nozzle length | not published; radiatively cooled niobium extension (1C-era 2.7 m) | [E] |
| S2 attitude | cold GN2 thrusters | [S] [FUG] |

## 4. Grid fins
| Item | Value | Tag |
|---|---|---|
| Count, place | **4**, near the top of the first stage (on the interstage), X configuration, stowed flat against the body during ascent | [S] [FUG], [WRLS] |
| Material | **cast and machined titanium**, unpainted ("single piece cast & cut titanium"), first flown 25/06/2017 (Iridium NEXT 2), standard on all Block 5; earlier fins aluminium | [S] [WB5], [MUSK17], [WRLS] |
| Size | ~**1.5 × 1.2 m** lattice, ~0.25 m deep (photo estimate; Teslarati "perhaps 2 m by 1.2 m") | [E] [TSL] / [M] |
| Hinge | one hinge on the lower edge of each fin, axis horizontal and tangent to the body; fin folds down flat against the interstage, deploys up to ~perpendicular | [E] (photos) |
| Hinge height | ~1.5 m below the stage top (upper part of the interstage) | [M] |
| Actuation | hydraulic. 2015: **open-loop** system (fluid used once, vented) to save weight; CRS-5 ran out of fluid "right before landing", next flight carried **50 % more fluid** | [S] [CRS5] |
| Block 5 hydraulics | a **pressure-relief valve** was added after a 2018 grid-fin hydraulic pump stall (CRS-16, Dec 2018); whether today's loop is open or closed is not published | [S] [WB5]; loop type unknown |
| Steering | fins roll/twist for pitch, yaw, roll authority from hypersonic to subsonic | [S] [WRLS] (general) |

## 5. Landing legs (mechanism in depth)
| Item | Value | Tag |
|---|---|---|
| Count | **4**, at the base, 90° apart, clocked 45° from the grid fins in photos | [S] [FUG] (4); clocking [E] |
| Material | **carbon-fibre skin on aluminium-honeycomb core** | [S] [WRLS], [KIT] "carbon fiber landing legs"; honeycomb [WRLS] |
| Span (deployed, foot to foot) | **~18 m** (Musk, "~60 ft span", v1.1 era) | [S] [WRLS] |
| Mass (all four) | **< 2,100 kg** | [S] [WRLS] |
| Working fluid | **high-pressure helium** | [S] [WRLS] |
| Mechanism | each leg is an A-frame hinged at the base of the stage; a **telescoping pneumatic piston (pusher)** runs from the stage wall to the leg; helium drives it out, the leg swings down and out and **latches ("lock-out")**; Jan 2016 JRTI loss: "leg 3 didn't lockout" | [S] [WRLS] (He, lockout); telescoping piston on A-frame [E] (secondary sources) |
| Block 5 change | legs retractable (can be folded back on the drone ship / at port for transport, ~40 min in 2018 test) instead of removed; 2022+: "self-leveling" legs on much of the fleet (B1058 too old for the retrofit) | [S] [WB5]; 40 min [E] (Ken Kremer via search) |
| Crush core | aluminium-honeycomb **crush core in the tip of each leg boom (piston)**, absorbs a hard landing; replaced after a crush (27 May 2016 JCSAT-14 tilt) | [S] [WRLS]; location "tip of the cylindrical leg booms" [E] |
| Feet | round footpads; **steel hold-down fittings welded to the feet** (used to chain/clamp on deck) | [S] [WASDS] |
| Leg length | ~**7.8 m** pivot → foot | [M] (span 18 m → foot radius 9.0 m; pivot r 1.9 m → horizontal 7.1 m; at ~24° below horizontal → L ≈ 7.8 m, pivot ~3.2 m above deck) |
| Stowed | lies flat on the lower RP-1 tank, foot uppermost, ~7.8 m up the side | [M] |
| Deploy time | a few seconds, ~10–15 s before touchdown, after landing-burn start | [E] (webcasts) |
| Finish | black thermal-protection layer on legs, raceway, interstage | [S] [WB5] |

## 6. Cold-gas thrusters (S1)
| Item | Value | Tag |
|---|---|---|
| Fluid | **nitrogen** gas thrusters, "recovery only" on S1 (attitude after MECO: flip, coast) | [S] [FUG] table |
| Location | two pods at the top of the interstage, 180° apart, between grid fins | [E] (photos) |
| Count per pod | not published (pods show several nozzles, ~4 per pod) | [M] |

## 7. Finish (look)
| Item | Value | Tag |
|---|---|---|
| Tanks | white paint | [S] (all photos) |
| Interstage, legs, raceway | **black** thermal-protection layer (Block 5) | [S] [WB5] |
| Grid fins | bare titanium, heat-tinted grey/brown after flight | [S] [WRLS] "left unpainted"; tint [E] |
| Reuse soot | RP-1 soot streaks from the entry burn plume, darkest on the upper tank and interstage, the lower part shielded by the base; first-flight boosters land lightly sooted | [E] (photos) |
| B1069 look at landing (23/06/2023, 8th flight) | upper tank and interstage soot-black, lower tank grey-streaked; legs light grey/white on their outer faces with dark edges; titanium fins grey; deck rust-orange around the X | [S] webcast frame T+08:34 (Starlink 5-12) |
| B1058 marks | the only Falcon booster with the NASA **"worm"** logo + meatball (Demo-2) | [S] en.wikipedia "Falcon 9 B1058": https://en.wikipedia.org/wiki/Falcon_9_B1058 |

## 8. Drone ship (landing scene) — JRTI (mission ship) and OCISLY (Demo-2)
| Item | Value | Tag |
|---|---|---|
| Hull (mission) | **JRTI (II) = barge Marmac 303**, refitted 2019–20 with **four new, much larger positioning thrusters**, Atlantic / Port Canaveral since 2020 | [S] [WASDS] |
| Hull (Demo-2) | **Marmac 304** (OCISLY), Port Canaveral-based Dec 2015 → June 2021 (then Long Beach) | [S] [WASDS] |
| Deck | **91 m × 52 m** (300 × 170 ft) incl. side wings (Marmac 300 figures; OCISLY "nearly identical"); JRTI (II) deck not published, use the same | [S] [WASDS] / [E] for JRTI II |
| Thrusters | 2015 ships: **4 × 300 hp azimuth thrusters**, diesel-hydraulic, 1.0 m nozzles; JRTI (II): 4 larger units, power not published | [S] [WASDS] |
| Station keeping | GPS, held within **3 m** even in storm | [S] [WASDS] |
| Crew | none aboard during landing; tug and support ship stand off | [S] [WASDS] |
| Blast wall | OCISLY has a steel blast wall (equipment shelter on the aft deck) | [S] [WASDS] (uncited) |
| Deck mark | concentric yellow/white rings with a target circle, rust-orange scorch in the centre; aft equipment shelter (blast wall) with antenna masts at the stern | [S] webcast frames (JRTI, 23/06/2023) |
| Tow | tug **Hawk** towed OCISLY into Port Canaveral after Demo-2 (02/06/2020, ~3 days after launch) | [S] Ken Kremer blog: https://kenkremer.blogspot.com/2020/06/1st-spacex-booster-that-launched-humans.html |

## 9. Octagrabber ("Roomba")
| Item | Value | Tag |
|---|---|---|
| Role | robot that drives out of its blast-protected garage, **under the landed booster**, and clamps it to the deck so it cannot slide in rough sea | [S] [WASDS], [ELX] |
| Grip | grabs the **Octaweb / hold-down clamps at the base** of the stage (the same points the launch pad hydraulic clamps hold); four arms raise and latch onto the base | [S] [WASDS] "grabs the hold-down clamps on the outside of the structure"; arm count [E] [ELX] |
| Size | ~**3 × 3 m** footprint, low (~1 m) | [E] orbitalradar (no primary) / [M] height |
| Power, control | remote-driven; power/cable assumed | [E] [ELX] |
| In service | [!] OCISLY from **June 2017** [WASDS] vs "2018" (orbitalradar) → use June 2017 | [!] |
| Before it | crews boarded and welded/chained 4 stands under the legs | [S] [ELX] |

## 10. Launch pads: SLC-40 (mission) and LC-39A (Demo-2 / crew)
| Item | Value | Tag |
|---|---|---|
| SLC-40 position | **28.5620° N, 80.5772° W** (28° 33.72′ N, 80° 34.630′ W) | [S] [FUG] |
| SLC-40 look (June 2023) | four tall lattice lightning towers around the pad, the TE/strongback beside the vehicle, integration hangar at the end of the rail ramp; low scrub and lagoons around | [S] webcast frames |
| SLC-40 strongback retract | the webcast timeline arc marks **"STRONGBACK RETRACT"** between "ENGINE CHILL" and "STARTUP" (T-1:00); position on the arc ≈ **T-4 to T-5 min** | [S] marker / [E] time |
| LC-39A position | **28.6082° N, 80.6041° W** | [S] [FUG] |
| Transporter-erector (TE / "strongback") | **212 ft (64.6 m)** tall; carries the vehicle up the ramp from the hangar and lifts it vertical over the flame trench; bigger version of the SLC-40 erector | [S] [KIT] |
| Strongback retract | "retracted just prior to launch" (no time given) | [S] [FUG] |
| Hold-down | **hydraulic clamps at the base**; engines ignite, the computer checks full power during the hold-down, **hydraulic release at T-0**; webcast caption at liftoff: "THE HOLDDOWN CLAMPS HAVE RELEASED FALCON 9 AND WE HAVE BEGUN OUR FLIGHT" | [S] [FUG], webcast |
| Ramp | max incline of the rolling vehicle 2.9° | [S] [FUG] |
| Hangar | HIF 55,000 sq ft, cranes 90/50/30 t | [S] [FUG] |
| Flame trench | Apollo/Shuttle-era trench under the pad, reused | [S] [KIT] "over the flame trench"; dimensions not read |
| Crew access tower | the former Shuttle Fixed Service Structure | [S] Wikipedia LC-39A (via search) |
| Crew access arm | **85 ft (25 m)** walkway with windows, mounted Aug 2018 at **265 ft (80 m) above sea level**, 70 ft higher than the old orbiter arm; retracts at **T-42 min** for crew flights | [S] [SPC] (size), [KIT] (T-42) |
| SLC-40 crew tower | SLC-40 got its own crew access tower and arm (first crew use 2024, after this mission) | [E] (not checked) |

## 11. Fairing recovery (not on Demo-2, which flew Dragon)
| Item | Value | Tag |
|---|---|---|
| Separation | He releases latches along the seam, 4 pneumatic pushers | [S] [FUG] |
| Descent | each half steers with **attitude-control (cold-gas) thrusters** and a **steerable parachute (parafoil)** | [S] [WFR] (SES-10) |
| Net ships | Ms. Tree / Ms. Chief caught halves 2019–2020; last catch Oct 2020; arms removed Feb 2021; left Port Canaveral 06/04/2021 | [S] [WFR], [SPC] |
| Current method | halves **splash down and are lifted from the water by crane** onto a recovery ship (2021 →) | [S] [WFR] (Ars Technica, Apr 2021) |
| Ships | Bob and Doug (bought 2021, Port Canaveral), also GO Beyond and others; which ship serves a given flight varies | [S] [WFR] (Bob/Doug); current roster [E] |
| Reuse | halves reflown > 300 times, one half 36+ times (Jan 2024); later halves at 40 flights | [S] [WFR] |
| Cost | ~US$6 M per fairing | [S] [WFR] |

## 12. Second stage / Crew Dragon (brief)
| Item | Value | Tag |
|---|---|---|
| S2 | shorter version of the S1 tank, same materials; one MVac; dual TEA-TEB igniters; GN2 ACS | [S] [FUG] |
| Dragon (Demo-2) | Crew Dragon *Endeavour*, 2 crew (Behnken, Hurley); nose cone opens after separation | [S] [KIT] |

## Pivots (GLB) suggested
`gridfin_1..4` (hinge on lower edge, axis tangent), `leg_1..4` (pivot at base) + `leg_piston_1..4` (telescoping, translate), `stage2` (sep at interstage top), `octagrabber` (deck), `te_strongback` (pivot at pad, retract ~1.5°), `fairing_L/R`.

## Unknown (do not invent)
Exact leg length, grid-fin size and hinge height, Octaweb clocking and radius, cold-gas pod nozzle count, Octagrabber dimensions and arm geometry, Block 5 dry mass (official), MVac nozzle length, current grid-fin hydraulic loop type.
