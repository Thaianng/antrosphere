# Crew Dragon (C206 *Endeavour*, Demo-2) + LC-39A crew tower + GO Navigator, builder `dragon.mjs` (to come)

Research date 06/12/2026. Mission timeline (launch 30/05/2020 → docking 31/05 → splashdown 02/08/2020) lives in `teardown/dragon-shared/FACTS.md` and is not repeated here. Falcon 9 hardware (booster, OCISLY, LC-39A pad, TE) lives in `scripts/crafts/FALCON9-FACTS.md`; only crew-specific rows are kept below.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic, method shown), **[E]** estimate, secondary/uncited source, or read off a photo, **[M]** MODEL (no source; drawn to look right, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).

## Sources (short keys)
| Key | Source |
|---|---|
| [SX20] | SpaceX Dragon page as live on 29/05/2020 (the eve of Demo-2), read from the Wayback copy (spacex.com itself is JS-only and returns no text): https://web.archive.org/web/20200529152626/https://www.spacex.com/vehicles/dragon/ |
| [KIT] | NASA/SpaceX *Demo-2 press kit* (PDF text read): https://www.elonx.cz/docs/press_kits/DM-2_NASA_press_kit.pdf ; same Crew Dragon pages repeat in the later NASA CCP kit https://www.nasa.gov/specials/ccp-press-kit/main.html |
| [N10] | NASA, "Top 10 Things to Know for NASA's SpaceX Demo-2 Return" (July 2020): https://www.nasa.gov/feature/top-10-things-to-know-for-nasa-s-spacex-demo-2-return |
| [CCB] | NASA Commercial Crew blog, Demo-2 posts (30/05–02/08/2020), read from Wayback month pages: https://web.archive.org/web/2020/https://blogs.nasa.gov/commercialcrew/2020/05/ and .../2020/08/ , .../2020/08/page/2/ |
| [ISSB] | NASA Space Station blog 31/05/2020 "Crew Dragon docks to space station": https://www.nasa.gov/blogs/spacestation/2020/05/31/crew-dragon-docks-to-space-station/ |
| [WD2] | en.wikipedia "SpaceX Dragon 2" (index only; infobox cites SpaceX site, Orbital Velocity, StarshipToMars): https://en.wikipedia.org/wiki/SpaceX_Dragon_2 |
| [WSD] | en.wikipedia "SuperDraco" (cites SpaceX releases 27/05/2014 and 31/07/2014, NSF 05/2014, FAA DragonFly EA 2014, NASA): https://en.wikipedia.org/wiki/SuperDraco |
| [WDR] | en.wikipedia "SpaceX Draco": https://en.wikipedia.org/wiki/SpaceX_Draco |
| [WIDSS] | en.wikipedia "International Docking System Standard" + NASA IDSS IDD Rev F (2022): https://en.wikipedia.org/wiki/International_Docking_System_Standard , https://ntrs.nasa.gov/api/citations/20220011643/downloads/IDSS%20IDD%20Rev%20F%20Final_07262022.pdf (PDF not opened; values via the article) |
| [CCP19] | NASA Commercial Crew blog 17/09/2019, "Commercial Crew Program Testing Fosters Improvements in Parachute Safety" (2 drogues + 4 ring-sail mains), via search excerpt: https://blogs.nasa.gov/commercialcrew/2019/09/17/commercial-crew-program-testing-fosters-improvements-in-parachute-safety/ |
| [TC19] | TechCrunch 03/11/2019, Mk3 parachutes with Zylon lines (via search excerpt): https://techcrunch.com/2019/11/03/spacex-achieves-key-milestone-in-safety-testing-of-crew-dragon-spacecraft |
| [SFNR] | Spaceflight Now 04/08/2020, "Relive the final descent of SpaceX's Crew Dragon spacecraft" (Wayback copy read): https://spaceflightnow.com/2020/08/04/relive-the-final-descent-of-spacexs-crew-dragon-spacecraft/ |
| [SFNS] | Spaceflight Now 03/04/2020, "Video: Slidewire basket crew egress system tested at pad 39A" (Wayback copy read): https://spaceflightnow.com/2020/04/03/video-slidewire-basket-crew-egress-system-tested-at-pad-39a/ |
| [SPC] | Space.com/collectSPACE, "SpaceX adds new astronaut walkway to historic NASA launch pad" (Aug 2018, Wayback copy read): https://www.space.com/41631-spacex-new-astronaut-walkway-launch-pad.html |
| [CS] | collectSPACE 02/08/2020 splashdown report: https://www.collectspace.com/news/news-080220a-spacex-demo2-endeavour-splashdown.html |
| [WGO] | en.wikipedia "Shannon (2009 ship)" (ex-GO Navigator; infobox cites VesselTracker/VesselFinder): https://en.wikipedia.org/wiki/Shannon_(2009_ship) |
| [JSR] | J. McDowell, Jonathan's Space Report No. 779 (14/06/2020) and No. 782 (29/08/2020): https://planet4589.org/space/jsr/back/news.779.txt , https://planet4589.org/space/jsr/back/news.782.txt |
| [PH] | NASA photos read this session: iss063e021460 (Endeavour on approach, nosecone open, 31/05/2020) https://images-assets.nasa.gov/image/iss063e021460/iss063e021460~large.jpg ; iss063e026772 (docked to Harmony, 08/06/2020) https://images-assets.nasa.gov/image/iss063e026772/iss063e026772~large.jpg |
| [SXC2] | SpaceX Crew-2 return page ("touches down at a velocity of 25 feet per second"), via search excerpt: https://spacex.com/launches/crew-2-return |
| Not reached | spacex.com live pages (JS-only, no text), new.spacex.com (HTTP 522), spaceflightnow.com direct (403; Wayback copies used), nasaspaceflight.com direct (403; Wayback copy used for one article), spacenews.com (excluded from Wayback). No public SpaceX drawing gives SuperDraco cant angles, pod azimuths, Draco positions, parachute canopy sizes, hatch or window sizes: those rows are photo estimates or models. |

## 1. Identity
| Item | Value | Tag |
|---|---|---|
| Vehicle | Crew Dragon capsule **C206**, named *Endeavour* by the crew after reaching orbit (both had flown on Shuttle *Endeavour*) | [S] [JSR] 779; [CCB] |
| Crew | Doug Hurley (spacecraft commander), Bob Behnken (joint operations commander) | [S] [JSR] 779 |
| Flight-test life | this Demo-2 capsule rated ~110 days in orbit; operational Dragons ≥ 210 days (NASA requirement) | [S] [KIT] |
| Capacity | "up to 7 passengers"; NASA missions carry up to 4 | [S] [SX20], [KIT] |

## 2. Overall dimensions and mass
| Item | Value | Tag |
|---|---|---|
| Height, capsule + trunk | **8.1 m** (26.7 ft) | [S] [SX20] |
| Diameter | **4.0 m** (13 ft) | [S] [SX20] |
| Width / heat-shield diameter | 3.7 m (12 ft) | [E] [WD2] infobox "width", cites Orbital Velocity. [!] 4.0 m [SX20] vs 3.7 m: **use 4.0 m as the largest outer diameter (trunk / capsule base incl. pod bulges) and 3.7 m for the heat shield [M] until a drawing is found** |
| Capsule height | ~4.4–4.5 m (WD2 "4.5 m capsule only") | [E] [WD2] |
| Trunk height | **≈ 3.6–3.7 m** | [D] 8.1 − 4.4…4.5 |
| Pressurised (capsule) volume | **9.3 m³** (328 ft³) | [S] [SX20] |
| Trunk (unpressurised) volume | **37 m³** (1,300 ft³) | [S] [SX20] |
| Payload up / down | 6,000 kg / 3,000 kg | [S] [SX20] |
| Mass at undocking, capsule + trunk | **≈ 12,519 kg** ("approximately 27,600 pounds") | [S] [N10]; [D] 27,600 lb × 0.45359 |
| Capsule after trunk jettison | **≈ 9,616 kg** ("approximately 21,200 pounds") | [S] [N10]; [D] |
| Trunk mass | **≈ 2,900 kg** | [D] 12,519 − 9,616 = 2,903 kg (includes whatever cargo the trunk held: none on Demo-2 [E]) |
| Dry mass / propellant | 7,700 kg / 2,562 kg | [E] [WD2] (cites a fan site, StarshipToMars) |
| Cabin temperature | crew-selectable 65–80 °F (18–27 °C) | [S] [KIT] |

## 3. Capsule layout (top → bottom)
| Item | Value | Tag |
|---|---|---|
| Sections | capsule = **pressurised section + service section + nose cone**; trunk = unpressurised service module | [S] [KIT] |
| Nose cone | hinged cover over the docking system, forward Dracos and GNC sensors; **opens once in orbit (T+12:46 planned) and closes before re-entry** | [S] [KIT], [CCB] |
| Nose-cone hinge | single hinge on one side; the cone swings up and back like a lid, ending roughly 90–110° from closed, on the side away from the hatch | [E] [PH] iss063e021460 / [M] angle |
| Forward bulkhead (under the cone) | docking adapter ring + **4 forward-firing Draco thrusters** (used for the deorbit burn) + GNC sensors | [S] [CCB] "four forward-bulkhead Draco thrusters have ignited for the deorbit burn"; [KIT] |
| Side hatch | one side hatch for ground entry and exit (opened on the recovery ship) | [S] [CCB] "The Crew Dragon spacecraft's side hatch was opened at 3:59 p.m. EDT"; size not published [M] |
| Windows | [!] **4** [E] (several outlets via search) vs "three windows" [S] [KIT]. **Use 4: two side windows, one in the side hatch, one forward under the nose cone** [E] — check against photos before building |
| Service section | the ring between the pressure vessel and the outer mould line: holds the Draco/SuperDraco tanks and plumbing; it was purged of hypergol vapour before the hatch was opened on the ship | [S] [CCB] 02/08/2020 ("The service section is located between the pressure vessel … and the outer surface of the spacecraft") |
| Heat shield | **PICA-X** family, 3rd generation (WD2 calls it "PICA-3") | [E] [WD2] |
| Peak heat-shield temperature on entry | ~3,500 °F (≈ 1,930 °C) | [S] [N10]; [D] (3500 − 32)/1.8 |

## 4. SuperDraco launch-escape engines
| Item | Value | Tag |
|---|---|---|
| Number | **8**, "coupled together as a Launch Escape System" | [S] [SX20] |
| Arrangement | **4 pods × 2 engines** (redundant pairs) built into the capsule sidewall | [S] [WSD] (SpaceX video post); [SX20] |
| Thrust per engine | [!] [SX20] gives both **71 kN (16,000 lbf)** ("escape thrust", capsule tab) and 73 kN (16,400 lbf) (engines tab); [WSD] says 73,000 N capability, throttled to 68,170 N for DragonFly. **Use 71 kN** (NASA-era flight number) |
| Total, 8 engines | ≈ 568 kN | [D] 8 × 71 |
| Chamber pressure | **6.9 MPa** (1,000 psi) | [E] [WSD] citing NSF 05/2014 |
| Isp (sea level) | 235 s | [E] [WSD] citing FAA DragonFly EA |
| Throttle | 100 % → 20 % | [S] [WSD] citing SpaceX 31/07/2014 |
| Start | ignition to full thrust 100 ms | [E] [WSD] citing NASA |
| Propellants | MMH + N₂O₄ (NTO), hypergolic, shared tanks with the Dracos | [S] [WSD] citing NASA; shared tanks [E] |
| Chamber | **printed in Inconel** (direct metal laser sintering), regeneratively cooled | [S] [WSD] citing SpaceX 31/07/2014 |
| Performance | "can power Dragon half a mile from the launch vehicle in less than 8 seconds" | [S] [SX20] |
| Abort keeps the trunk | Dragon keeps the trunk on during an abort for aerodynamic stability (fins) | [S] en.wikipedia "Crew Dragon Launch Abort System" (Design) |
| Armed | from T−37 min (after the crew arm retracts) until orbit | [S] [KIT] ("−00:37:00 Dragon launch escape system is armed"; "from the moment they are armed on the launch pad all the way through orbital insertion") |
| Pod azimuths | 4 pods at **90° spacing** around the capsule, clocked between the hatch and the windows | [M] (photos show 4 bulges; exact clocking not published) |
| Pod height | upper part of the conical sidewall, below the nose-cone ring | [E] [PH] |
| Cant angle | nozzles exit through the sidewall, pointing aft and outward; **model 15–20° from the capsule axis**, each pair's thrust line aimed near the stack CG | [M] (no source; rationale: line through CG so an abort does not tumble the capsule) |

## 5. Draco thrusters (RCS / orbital manoeuvring)
| Item | Value | Tag |
|---|---|---|
| Number | **16** | [S] [SX20] |
| Thrust | **400 N (90 lbf)** each, vacuum | [S] [SX20] |
| Isp | 300 s (vacuum) | [E] [WDR] infobox, uncited |
| Jobs | "orient the spacecraft during the mission, including apogee/perigee maneuvers, orbit adjustment and attitude control" | [S] [SX20] |
| Location | "Near the base of the capsule, but outside the pressurized structure, are the Draco thrusters … Additional Draco thrusters are housed under the nose cone" | [S] [KIT] |
| Split | [!] **4 forward (under nose cone) [S] [CCB] + 12 on the sidewall in 4 clusters of 3 [E]**; an unvetted Wikipedia sandbox says "each pod also contains four Draco" (= 16 in the pods, leaving none for the nose): reject. Count the side nozzles on a close-up photo before building |
| Deorbit check | Demo-2 deorbit burn 682 s for ~70 m/s on 9,616 kg ⇒ mean thrust ≈ 990 N ⇒ ≈ 250 N per forward Draco | [D] F = m·Δv/t = 9,616 × 70 / 682; below the 400 N rating, so expect pulsing or cosine loss (thrusters canted) [E] |

## 6. Docking system (forward)
| Item | Value | Tag |
|---|---|---|
| Standard | **IDSS-compatible, SpaceX-built, active role only** (the ISS side, IDA-2, is passive) | [S] [WIDSS], [WD2] |
| Soft capture | the active side extends its **soft-capture ring with 3 equally spaced guide petals**; passive side stays retracted | [S] [WIDSS] |
| Hard capture | **12 hooks** closed on Demo-2 (IDSS: 12 hook pairs, active + passive) | [S] [ISSB] "12 hooks were closed to complete a hard capture at 10:27 a.m."; [WIDSS] |
| Passage diameter | **0.8 m** (31 in) | [S] [WIDSS] |
| Colour | red ring round the adapter face, black/silver hardware inside | [E] [PH] |
| Target on ISS | IDA-2 on PMA-2, Harmony forward | [S] [JSR] 779 |

## 7. Trunk
| Item | Value | Tag |
|---|---|---|
| Role | carries unpressurised cargo, supports Dragon during ascent, mating interface to Falcon 9 | [S] [SX20], [KIT] |
| Solar / radiator | **one half solar cells (body-mounted), the other half radiator** | [S] [KIT] "half of the trunk contains a solar array … the other half contains a radiator"; [SX20] |
| Solar power | 1.5–2 kW | [E] [WD2] infobox |
| Radiator look | white panels in horizontal strips (photo) | [E] [PH] iss063e026772 |
| Fins | swept fins on the trunk for aerodynamic stability in an abort; **4 fins at ~90° spacing, in an X (none on the solar/radiator seam centre lines)** | [S] fins exist: [WD2] (cites SpaceX 27/02/2015); count [S] SpaceX Demo-2 launch webcast https://www.youtube.com/watch?v=xY96v0OIcK4 , second-stage camera at T+12:13–12:20 shows the departing trunk from below with 4 fins (read this session); clocking vs solar half [E] |
| Fin shape | swept leading edge, square tip, root ~1 m, height ~0.6 m | [E] [PH] iss063e026772 (scaled against the 4 m trunk) |
| Jettison | just before the deorbit burn (Demo-2: 17:52 UTC 02/08/2020), burns up later | [S] [JSR] 782 |
| Capsule–trunk umbilical | electrical/fluid umbilical across the capsule–trunk joint, cut at trunk separation | [M] (exists on all Dragons; no source read this session) |

## 8. Cabin
| Item | Value | Tag |
|---|---|---|
| Seats | **4** crew seats (S1–S4) in one row (Demo-2 used 2: Hurley left-centre commander seat, Behnken right-centre) | [S] [WD2] figure caption "four standard crew seats (S1-S4)"; seat assignment [E] |
| Seat rotation | seats rotate after ingress ("Verify ready for seat rotation" T−2:15) | [S] [KIT] |
| Displays | **3 large touchscreens** side by side above the two centre seats, with a row of physical buttons below; blue-themed UI with an Earth/ISS view in the centre screen during ascent | [S] [WD2] "a three-screen control panel"; look [S] Demo-2 launch webcast cabin camera T+5:33 and T+13:10 (frames read); buttons [E] |
| Cabin look | white interior panels, black seats with white suits, round side windows; crew lie on their backs facing the screens | [S] Demo-2 launch webcast cabin cameras (frames read) |
| Suits | SpaceX one-piece suits, touchscreen-sensitive gloves | [S] [KIT] |

## 9. Parachutes
| Item | Value | Tag |
|---|---|---|
| Set | **2 drogues + 4 mains** | [S] [SX20], [KIT], [CCP19] |
| Main type | ring-sail, **Mk3** (third generation, Zylon lines instead of nylon) | [S] [CCP19] ring-sail; [E] [TC19] Mk3/Zylon |
| Main colours | orange and white | [S] [SFNR] |
| Deploy | fired from mortars on the capsule side under the nose-cone ring | [S] [SFNR] "fired out of mortars on the side"; position [E] |
| Drogue deploy | **~18,000 ft (5.5 km), ~350 mph (≈ 563 km/h)** | [S] [N10], [CS], [SFNR] |
| Main deploy | **~6,000 ft (1.8 km), ~119 mph (≈ 191 km/h)**; [!] collectSPACE 6,500 ft (1,980 m). Use **6,000 ft** (NASA) |
| At splash | [!] ~15 mph (24 km/h) [S] [SFNR]; SpaceX nominal 25 ft/s (7.6 m/s, 27 km/h) [S] [SXC2]. Use **~7 m/s** |
| Main canopy diameter | **not found for Crew Dragon.** Cargo Dragon 1 mains were 116 ft (35 m) [E] (2010/2013 SpaceX test reports via search) | [M] use ~35 m |
| Drogue diameter | not found | [M] ~5–6 m |

## 10. LC-39A crew systems (Demo-2)
| Item | Value | Tag |
|---|---|---|
| Tower | the Shuttle-era Fixed Service Structure (FSS) | [S] [SPC] |
| Crew access arm | **85 ft (25 m)** long, enclosed, white, windows along the walls; hoisted Aug 2018 to **265 ft (80 m) above sea level**, 70 ft higher than the Shuttle orbiter arm | [S] [SPC] |
| White room | at the end of the arm, mates to the Dragon side hatch | [E] NASA Commercial Crew blog 27/09/2019 "NASA, SpaceX Test Pad Emergency Egress System" (search excerpt only: crews "started at the end of the crew access arm, called the white room"): https://blogs.nasa.gov/commercialcrew/2019/09/27/nasa-spacex-test-pad-emergency-egress-system/ |
| Arm retract | T−42 min | [S] [KIT] |
| Slide-wire baskets | Shuttle baskets, modified; **3 people per basket**; at the **265-ft level** on the west side of the tower, ride down a cable to an armoured MRAP at the western pad perimeter | [S] [SFNS] |
| Escape times | crew out of Dragon < 90 s; whole escape to the MRAP ≈ 3.5 min | [S] [SFNS] |
| Number of baskets | not found for 39A in 2020 (Shuttle era had 7) | [E] |
| Transporter-erector | 212 ft high | [S] [KIT] |

## 11. Recovery ship GO Navigator
| Item | Value | Tag |
|---|---|---|
| Ship | MV **GO Navigator** (renamed *Shannon* 2022), platform supply vessel built 2009–10 by Master Boat Builders, Coden, Alabama | [S] [WGO] |
| Size | **49.85 m (163 ft 7 in)** long, **11 m** beam, 498 GT | [S] [WGO] |
| Fit | stern lifting frame ("retractable arch recovery device"), medical treatment facility, **helipad in the centre** of the vessel | [S] [KIT] (medical, helipad "in the center of the vessel", crane); [WGO] |
| "Dragon's nest" | the cradle on the aft deck the capsule is set into after the lift | [E] (NASA Crew-1 post and press via search: "place it inside the Dragon nest aboard … Go Navigator") |
| Fast boats | 2 fast boats: one checks for hypergol vapour and rigs the capsule, the other recovers the parachutes | [S] [CCB] 02/08/2020 |

## 12. Falcon 9 for crew (brief)
| Item | Value | Tag |
|---|---|---|
| Booster | **B1058.1**, new Block 5, NASA "worm" logo | [S] see `FALCON9-FACTS.md` |
| Fuelling | "load and go": propellant loading starts T−35 min, after the crew is strapped in and the arm is back | [S] [KIT], [SFNS] |
| No fairing | Dragon sits directly on the second stage (trunk = adapter) | [S] [KIT] |
| Height with Dragon | ~65.7 m (vs 70 m with fairing) | [E] see `FALCON9-FACTS.md` |
| Crew-rating changes | redesigned COPVs, extra abort sensing | [E] (general knowledge, not read this session) |

## Unknown (do not invent)
Exact capsule and trunk heights from a drawing; SuperDraco pod azimuths and cant angles; positions of the 12 side Dracos; window and hatch sizes; parachute canopy sizes; drogue and main mortar positions; number of slide-wire baskets at 39A in 2020; capsule–trunk umbilical shape.
