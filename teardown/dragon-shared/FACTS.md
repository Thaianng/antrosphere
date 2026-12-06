# CREW DRAGON DEMO-2 (C206 *Endeavour*, 30 May – 2 Aug 2020), MISSION TIMELINE & PHYSICS FACTS (teardown page + ~80 s film)

Research date 06/12/2026. Hardware (capsule, trunk, SuperDraco/Draco, docking ring, parachutes, LC-39A crew arm and baskets, GO Navigator) lives in `scripts/crafts/DRAGON-FACTS.md`; Falcon 9 / OCISLY hardware in `scripts/crafts/FALCON9-FACTS.md`. Not repeated here.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic, method shown), **[E]** estimate or secondary/uncited source, **[M]** MODEL (no source; a modelling choice, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).
Time: UTC. KSC local = EDT = UTC−4; Pensacola local = CDT = UTC−5 (NASA quoted EDT for both). "T+" = the SpaceX webcast clock (T+00:00:00 = liftoff). **[WC]** values were read by me off the webcast HUD, frame by frame (speed km/h and altitude km; the HUD shows **"STAGE 2 TELEMETRY" from liftoff on**, so these numbers are the upper stack = second stage + Dragon, never the booster; speed is Earth-relative: 0 on the pad).

## Sources (short keys)
| Key | Source |
|---|---|
| [WC] | SpaceX webcast "Crew Demo-2 \| Launch" (NASA/SpaceX "Launch America" feed): https://www.youtube.com/watch?v=xY96v0OIcK4 ; 720p frames grabbed one by one (file time = 15,767 s + T; checked against the T− clock at T−19:26 and T+0:29). HUD crops at 1–2 s steps round MECO, S2 start and SECO; 30–60 s steps elsewhere |
| [WCD] | SpaceX webcast "Crew Demo-2 \| Approach and Docking": https://www.youtube.com/watch?v=AIyonw6LEOs ; mission-clock ground-track panel ("MISSION TIME / VELOCITY / ALTITUDE / RANGE TO ISS") read at two frames (file time = T − 44,318 s) |
| [KIT] | NASA/SpaceX *Demo-2 press kit* (PDF text read; countdown and ascent timeline): https://www.elonx.cz/docs/press_kits/DM-2_NASA_press_kit.pdf |
| [CCB] | NASA Commercial Crew blog, Demo-2 live posts, read from Wayback month pages (the old blogs.nasa.gov URLs now redirect to the nasa.gov blog index): https://web.archive.org/web/2020/https://blogs.nasa.gov/commercialcrew/2020/05/ , .../2020/05/page/2/ , .../2020/08/ , .../2020/08/page/2/ |
| [ISSB] | NASA Space Station blog 31/05/2020: https://www.nasa.gov/blogs/spacestation/2020/05/31/crew-dragon-docks-to-space-station/ |
| [N10] | NASA "Top 10 Things to Know for NASA's SpaceX Demo-2 Return": https://www.nasa.gov/feature/top-10-things-to-know-for-nasa-s-spacex-demo-2-return |
| [NREL] | NASA release "NASA Astronauts Safely Splash Down after First Commercial Crew Flight to Space Station": https://www.nasa.gov/news-release/nasa-astronauts-safely-splash-down-after-first-commercial-crew-flight-to-space-station/ |
| [JSR] | J. McDowell, Jonathan's Space Report No. 779 (14/06/2020, launch + docking + launch table) and No. 782 (29/08/2020, return): https://planet4589.org/space/jsr/back/news.779.txt , https://planet4589.org/space/jsr/back/news.782.txt |
| [NSF] | NASASpaceflight, "Dragon Endeavour Docks to the ISS, Bob and Doug Capture the Flag" (31/05/2020; direct site 403, Wayback copy read): https://www.nasaspaceflight.com/2020/05/dragon-endeavour-docks-bob-doug-capture-flag/ |
| [AS] | AmericaSpace, "Demo-2 Docks at Space Station, Expedition 63 Expands to Five Crew": https://www.americaspace.com/2020/05/31/demo-2-docks-at-space-station-expedition-63-expands-to-five-crew/ |
| [CS] | collectSPACE 02/08/2020 splashdown report: https://www.collectspace.com/news/news-080220a-spacex-demo2-endeavour-splashdown.html |
| [SFNR] | Spaceflight Now 04/08/2020, "Relive the final descent of SpaceX's Crew Dragon spacecraft" (direct 403, Wayback copy read): https://spaceflightnow.com/2020/08/04/relive-the-final-descent-of-spacexs-crew-dragon-spacecraft/ |
| [WDM] | en.wikipedia "Crew Dragon Demo-2" (index only; launch second cites spacefacts.de / nextspaceflight; splash second and coordinates cite CNBC / spacefacts.de): https://en.wikipedia.org/wiki/Crew_Dragon_Demo-2 |
| [ME] | Iowa Environmental Mesonet METAR archive: KTTS (Shuttle Landing Facility, ~6 km from 39A) and KXMR (Cape Canaveral SFS) 30/05/2020; KPNS (Pensacola) 02/08/2020: https://mesonet.agron.iastate.edu/request/download.phtml |
| [NDBC] | NOAA NDBC buoy **42012** (Orange Beach, 30.065° N 87.555° W, ~30 km N of the splash point), standard met 2020: https://www.ndbc.noaa.gov/view_text_file.php?filename=42012h2020.txt.gz&dir=data/historical/stdmet/ |
| [SUN] | my NOAA/Meeus solar-position script (scratchpad `sun_dragon.py`), Bennett refraction; cross-checks the Skyfield value already in `falcon9-shared/FACTS.md` §10 (61.6°/263°) to 0.1° |
| Not reached | spacex.com (JS-only, no text), spaceflightnow.com and nasaspaceflight.com direct (403; Wayback copies used where archived; the SFN launch-day and splashdown-day articles are not archived), spacenews.com (excluded from Wayback), old blogs.nasa.gov post URLs (301 to index). No SpaceX post-flight trajectory data or deorbit-burn targeting published; the Demo-2 docking webcast shows no closing-rate readout in the frames sampled. |

## 1. Identity
| Item | Value | Tag |
|---|---|---|
| Mission | NASA SpaceX **Demo-2** (DM-2), final crewed flight test of Crew Dragon + Falcon 9 | [S] [KIT] |
| Spacecraft | Crew Dragon **C206**, named *Endeavour* in orbit | [S] [JSR] 779 |
| Crew | Doug Hurley (spacecraft commander), Bob Behnken (joint operations commander) | [S] [JSR] 779 |
| Launcher | Falcon 9 Block 5, booster **B1058.1** → drone ship OCISLY | [S] [JSR] 779; booster id: `FALCON9-FACTS.md` |
| COSPAR / object | 2020-033A, S45623 | [S] [JSR] 779 launch table |
| Duration | **63 d 23 h 25 min** (JSR: 63 d 23 h 25 m 3 s; WDM 63 d 23 h 25 m 21 s) | [S] [JSR] 782 / [!] seconds differ with the splash second (see §8) |
| Orbits / distance | 1,024 orbits, 27,147,284 statute miles (43.7 million km) | [S] [NREL]; [D] × 1.609344 |
| First attempt | 27/05/2020 scrubbed (weather: lightning, cloud) about 17 min before launch | [S] [CCB] ("rescheduled due to unfavorable weather conditions"); "17 min" [E] (search excerpt) |

## 2. Countdown and pad (30/05/2020)
| Event | T | UTC | Tag |
|---|---|---|---|
| Crew walk-out (O&C building) | −3:22:00 planned | ~16:01 | [S] [KIT] plan |
| Crew ingress | −2:35:00 planned | ~16:48 | [S] [KIT] plan |
| Hatch close | −1:55:00 planned | ~17:28 | [S] [KIT] plan |
| Go for propellant load | −0:45:00 | 18:37:45 | [S] [KIT] plan |
| **Crew access arm retracts** | **−0:42:00** | 18:40:45 | [S] [KIT] plan; [CCB] post "The crew access arm has been retracted" (before LES armed) |
| **Launch escape system armed** | **−0:37:00** | 18:45:45 | [S] [KIT] plan; [CCB] "go to close their visors and arm the … launch escape system (LES)" |
| RP-1 and stage-1 LOX loading | −0:35:00 | 18:47:45 | [S] [KIT] |
| Stage-2 LOX loading | −0:16:00 | 19:06:45 | [S] [KIT] |
| Engine chill | −0:07:00 | 19:15:45 | [S] [KIT] |
| Dragon on internal power | −0:05:00 | 19:17:45 | [S] [KIT] |
| Launch director go | −0:00:45 | 19:22:00 | [S] [KIT] |
| Ignition sequence | −0:00:03 | 19:22:42 | [S] [KIT] |
| **Liftoff** | 0 | **19:22:45** (3:22:45 p.m. EDT), instantaneous window | [S] [WDM] (cites spacefacts.de, nextspaceflight); [JSR] 779 "May 30 1922"; [CCB] "3:22 p.m. EDT", "instantaneous launch window" |
| Weather (forecast) | upgraded to **70 % go** on the day | — | [S] [CCB] |
| Weather (obs.) | KTTS 18:56Z: wind 170°/9 kt, few clouds 2,400 ft and 20,000 ft, 31 °C, dew pt 24 °C, 10 SM; 19:56Z: clear, 180°/8 kt, 31 °C; lightning distant S. KXMR 18:56Z: 160°/9 kt, few 13,000 ft, scattered 19,000 ft, 30 °C | — | [S] [ME] |
| Sky in webcast | towering cumulus inland, blue sky over the pad, haze offshore | — | [S] [WC] frames T−19:26, T−4:26 |
| **Sun at liftoff** (LC-39A, 28.6084° N 80.6043° W) | elevation **61.6°**, azimuth **263.5°** (W, slightly S) | — | [D] [SUN] |

## 3. Ascent (Stage 2 / Dragon HUD readouts, [S] [WC])
| Event | T | UTC | Speed km/h | Alt km | Tag |
|---|---|---|---|---|---|
| HUD first shown | T+0:29 | 19:23:14 | 452 | 1.6 | [S] |
| — | T+0:44 | 19:23:29 | 788 | 4.2 | [S] |
| **Max-Q** | plan **T+0:58**; HUD T+0:57 | 19:23:42 | 959 | 7.3 | [S] [KIT] plan, arc label "MAX-Q"; [D] q = ½ρv² (US Std Atm 1976): 19.2 kPa (0:44), **20.2 kPa (0:57)**, 19.7 kPa (1:09), 15.3 kPa (1:29) ⇒ flat ~20 kPa plateau T+0:44–1:09 (throttle bucket), peak ≈ 20 kPa |
| — | T+1:09 | 19:23:54 | 1,162 | 10.7 | [S] |
| — | T+1:29 | 19:24:14 | 1,917 | 18.7 | [S] |
| — | T+1:59 | 19:24:44 | 3,652 | 38.8 | [S] |
| — | T+2:17 | 19:25:02 | 5,114 | 55.8 | [S] |
| — | T+2:27 → 2:32 | — | 5,964 → 6,432 | 66.7 → 72.5 | [S]; [D] ≈ 26 m/s² (2.7 g) along the path just before MECO |
| **MECO** | plan T+2:33; HUD: speed stops rising **T+2:36–2:38**, arc "MECO" dot reaches the centre mark T+2:36–2:38 | ≈ 19:25:22 | **6,780 (peak, T+2:38)** | 79.8 | [S] [KIT] plan; [WC]. [!] plan 2:33 vs HUD ≈ 2:36–2:37: **use T+2:36** |
| Stage separation | plan **T+2:36**; not resolvable on the HUD | ≈ 19:25:21–25 | ~6,780 | ~78 | [S] [KIT] plan / [E] |
| Coast | T+2:40 → 2:48 | — | 6,744 → **6,602 (min, T+2:48)** | 82.3 → 91.6 | [S]; [D] −17.6 km/h/s ≈ −4.9 m/s² = gravity component on a ~30° climb |
| **S2 engine start (SES-1)** | plan **T+2:44**; HUD speed rises again from **T+2:48–2:50** (6,602 → 6,613) | ≈ 19:25:33 | 6,613 | 93.8 | [S] [KIT] plan; [!] plan 2:44 vs HUD ≈ 2:48 (thrust build-up while gravity still wins): **use T+2:44 for the event, show speed rising after 2:48** |
| — | T+2:59 | 19:25:44 | 6,690 | 104 | [S] |
| — | T+3:29 | 19:26:14 | 7,060 | 134 | [S] |
| — | T+3:59 | 19:26:44 | 7,623 | 158 | [S]; NASA blog ~T+4:00: "5600 miles per hour and 200 miles downrange" (9,012 km/h, 322 km) [S] [CCB] — [!] the NASA mph is not the HUD number; **use the HUD** |
| — | T+4:59 | 19:27:44 | 9,426 | 189 | [S] |
| — | T+5:59 | 19:28:44 | 12,012 | 201 | [S] |
| — | T+6:59 | 19:29:44 | 15,453 | 200 | [S] |
| Booster entry burn | plan T+7:15 (booster, not on HUD) | 19:30:00 | — | — | [S] [KIT] plan |
| — | T+7:59 | 19:30:44 | 20,376 | 198 | [S] |
| End of S2 burn | T+8:40 → 8:52: 25,254 → 26,957 | — | — | 197 | [S]; [D] 39.4 m/s² = **4.0 g** at the end of the S2 burn (crew's peak ascent load) |
| **SECO-1** | plan **T+8:47**; HUD: 26,957 (8:52) → 26,996 (8:53) → 27,007 (8:54) → **27,012 constant from 8:56** ⇒ cut-off **≈ T+8:53** | ≈ 19:31:38 | **27,012** | 198 | [S] [KIT] plan; [WC]. [!] plan 8:47 vs HUD 8:53: **use T+8:53** |
| Booster landing burn / landing on OCISLY | plan +8:52 burn (mislabelled "entry burn"), landing **+9:22**; "OCISLY loss of signal" card at T+9:23 | ≈ 19:32:07 | — | — | [S] [KIT]; [WC] per `falcon9-shared/FACTS.md` §10; downrange ≈ **510 km** [E] (Launch Library 2) |
| Coast in orbit | T+9:59 / 10:59 / 11:59 | — | 27,008 / 27,003 / 26,998 | 199 / 200 / 201 | [S] |
| **Dragon separation** | plan **T+12:00**; HUD arc "DEPLOY" at centre T+12:00; S2 camera shows the trunk still attached at T+12:00–12:02 and Dragon clear (trunk base and **4 fins** seen from below) by T+12:15 | **≈ 19:34:45** | 26,998 | 201 | [S] [KIT], [WC]; [CCB] "Twelve minutes into the flight … separated" |
| **Nose cone opens** | plan **T+12:46** | ≈ 19:35:31 | — | — | [S] [KIT]; [CCB] "The Crew Dragon's nosecone is opening" |
| Initial orbit (Dragon) | **190 × 211 km × 51.6°** | — | — | — | [S] [JSR] 779 launch table |
| Orbit check | HUD 27,012 km/h is Earth-relative; inertial ≈ 27,012 + ~1,000 km/h (Earth rotation projected on a 51.6° posigrade track at ~28–35° N) ≈ 28,000 km/h; circular speed at 198 km = 28,028 km/h ✓ | — | — | — | [D] vis-viva √(μ/r), μ = 398,600 km³/s², r = 6,576 km; rotation term [E] |
| Second stage | deorbited on the first orbit, into the ocean near Australia | — | — | — | [S] [JSR] 779 |

## 4. Rendezvous (30–31/05/2020)
| Event | UTC | Detail | Tag |
|---|---|---|---|
| Phase burn (1 of 5) | planned 20:09 (4:09 p.m. EDT) 30/05 | first of five Draco burns over ~19 h | [S] [CCB] plan; [NSF] |
| Manual flight test 1 ("far-field", attitude) | planned 20:55 30/05 | crew flew attitude on the touchscreens, then back to auto | [S] [CCB] plan; [NSF] |
| Boost burn | 30/05 evening | raised apogee to ~10 km below the ISS altitude | [S] [NSF] |
| Close Elliptic burn | 30/05 evening | raised perigee, circularised | [S] [NSF] |
| Transfer burn | **08:27** 31/05 | apogee to ~2.5 km below the ISS | [S] [NSF] |
| Wake-up | 08:45 (4:45 a.m. EDT) 31/05, "Planet Caravan" | — | [S] [CCB] ([NSF] says ~09:00) |
| Final coelliptic burn | **09:14** 31/05 | circularised again | [S] [NSF] |
| Approach Initiation | **12:11** 31/05 | ~90 s burn from **7.5 km behind and below** the ISS, into the 4 × 2 × 2 km Approach Ellipsoid | [S] [NSF]; "~90 s" [AS] |
| Range at T+16:38:38 (12:01:23) | **9.40 km**; Dragon 7.657 km/s, alt 425.4 km | — | [S] [WCD] |
| **Waypoint 0** | **12:57** | **400 m directly below** the ISS | [S] [NSF], [AS] |
| **Waypoint 1** | **13:22** | **220 m in front** of the ISS, on the docking axis; manual flight test 2 ("near-field" translations) | [S] [NSF], [AS] |
| Range at T+18:03:38 (13:26:23) | **0.20 km**; 7.651 km/s, alt 435.0 km | — | [S] [WCD] |
| **Waypoint 2** | **14:10** | **20 m** from IDA-2, hold for the go/no-go poll | [S] [NSF], [AS] |
| Leave waypoint 2 | **14:12** | final approach | [S] [NSF] |
| **Soft capture (docking)** | **14:16** (10:16 a.m. EDT) 31/05 | to **IDA-2 on PMA-2, Harmony forward**; ~19 h after launch; 13 min early vs the 10:29 plan | [S] [ISSB], [JSR] 779, [NSF] |
| Where | 262 mi (≈ 422 km) above the northern border of China and Mongolia | — | [S] [ISSB] |
| **Hard capture** | **14:27** (12 hooks closed) | — | [S] [ISSB] |
| Closing speed, final 20 m | **≈ 0.08 m/s** average | — | [D] 20 m / 240 s (14:12 → 14:16); [M] use 0.1 m/s at the start of the run-in, ~0.05 m/s at contact |
| Closing speed, 220 m → 20 m | ≈ 0.07 m/s average (200 m in 48 min incl. holds) | — | [D] 13:22 → 14:10; holds included, so cruise speed higher [E] |
| IDA-2 hatch open (Cassidy) | 16:37 (12:37 p.m. EDT) | — | [S] [AS] |
| **Dragon hatch open** | **17:02** (1:02 p.m. EDT) | — | [S] [CCB], [AS] |
| Crew enters ISS | 17:22 | — | [S] [JSR] 779 |

## 5. Docked period
| Item | Value | Tag |
|---|---|---|
| Docked time | 62 d 9 h 8 min | [E] [WDM] infobox |
| Days aboard ISS | 62 | [S] [NREL] |
| Expedition | 63 (with Cassidy, Ivanishin, Vagner) | [S] [CCB] |

## 6. Return: undock to entry (01–02/08/2020)
| Event | UTC | Detail | Tag |
|---|---|---|---|
| **Undock** from IDA-2 | **23:35** 01/08 (7:35 p.m. EDT) | four autonomous departure burns, then a ~6 min departure phasing burn | [S] [JSR] 782, [CCB]; burns [S] [N10] |
| Mass at undock | ≈ 12,519 kg (27,600 lb) capsule + trunk | — | [S] [N10] |
| Phasing burn | **05:49** 02/08 | ~37 m/s, perigee lowered to ~280 km | [S] [JSR] 782 |
| **Trunk jettison** | **17:52** 02/08 | capsule now ≈ 9,616 kg (21,200 lb); trunk later catalogued in a 279 × 407 km orbit | [S] [JSR] 782, [CS] (1:52 p.m. EDT), [N10] |
| **Deorbit burn** | **17:56 → ~18:07:22** | **11 min 22 s**, **~70 m/s**, the **4 forward-bulkhead Dracos** under the open nose cone; perigee lowered to ~42 km | [S] [JSR] 782; [CS] "11 minutes and 22 seconds", 1:56 p.m. EDT; thrusters [S] [CCB]; end time [D] 17:56:00 + 11:22 |
| Deorbit thrust check | mean ≈ 990 N total, ≈ 250 N per forward Draco (rating 400 N) | — | [D] 9,616 kg × 70 m/s / 682 s |
| **Nose cone closed** | **18:10** | covers the docking ring for entry | [S] [JSR] 782; [CCB] |
| Ground track before entry | "132 miles above the Pacific Ocean and will soon cross Central America" | — | [S] [CCB] (≈ 212 km) |
| **Entry interface** | **18:36** | — | [S] [JSR] 782 |
| Speed before entry | ~17,500 mph (≈ 28,200 km/h, 7.8 km/s) | — | [S] [N10]; [D] |
| Peak heat-shield temperature | ~3,500 °F (≈ 1,930 °C) | — | [S] [N10] |
| **Plasma blackout** | **~6 min** | — | [S] [N10] "expected to last approximately six minutes"; [CS] "about six minutes" |
| Peak heating / peak g | not published; model peak heating ~18:39–18:40 and peak deceleration ~4–4.5 g | — | [M] (typical ballistic-lift capsule entry from a 42 km perigee; no SpaceX number found) |

## 7. Parachutes and splashdown (02/08/2020)
| Event | UTC | Value | Tag |
|---|---|---|---|
| **Drogues (2)** | ≈ 18:43 | **~18,000 ft (5.5 km)**, **~350 mph (≈ 563 km/h, 156 m/s)** | [S] [N10], [CS], [SFNR]; time [D]/[E]: mains "moments later" [SFNR], "a minute later" (CBS via search), and ~4 min under mains (below) |
| **Mains (4)** | ≈ 18:44 | **~6,000 ft (1.8 km)**, **~119 mph (≈ 191 km/h, 53 m/s)**; [!] collectSPACE 6,500 ft (1,980 m): **use 6,000 ft** (NASA) | [S] [N10], [SFNR]; time [D] 1,800 m / ~7.6 m/s ≈ 240 s before splash |
| **Splashdown** | [!] **18:48** (2:48 p.m. EDT) [S] [NREL], [CCB]; 18:48:06 [E] [WDM]; "about 1847:48" [S] [JSR] 782; "1841 GMT" [CS] = typo (its own EDT is 2:48). **Use 18:48 (≈ 18:47:50 ± 20 s)** |
| Speed at splash | ~15 mph (24 km/h, 6.7 m/s) [S] [SFNR]; SpaceX nominal 25 ft/s (7.6 m/s) for Crew-2 [E] | **use ~7 m/s** |
| **Where** | Gulf of Mexico, "Pensacola" zone: [!] **29.795° N 87.530° W** (29°47′43″N 87°31′47″W) [E] [WDM] infobox, cites spacefacts.de; 29.8° N 87.6° W [S] [JSR] 782 (rounded). **Use 29.795 N, 87.530 W** |
| Distance off shore | [!] 63 km (39 mi) south of Pensacola [CS]; 54 km (34 mi) [SFNR]; ~70 km (SpaceNews via search). From the coordinates: **≈ 60 km S of Pensacola Beach (30.33 N, 87.14 W) and ≈ 76 km from Pensacola city** | [D] haversine |
| Why the Gulf | Tropical Storm/Hurricane **Isaias** on Florida's Atlantic coast; near-ideal Gulf weather forecast | [E] (CBS News via search) |
| **Sun at splash** (29.795 N, 87.530 W, 18:48:06) | elevation **72.9°**, azimuth **226.7°** (SW) — high midday sun | [D] [SUN] |
| Weather at splash | KPNS 18:53Z: **clear**, wind 150°/6 kt, 33 °C / dew pt 23 °C, 10 SM, 1014.3 hPa (SLP) | [S] [ME] |
| Sea state (buoy 42012, 18:40Z) | significant wave height **0.31 m**, dominant period 7.7 s, wind 166° 1.7 m/s gust 3.4, air 29.2 °C, **water 29.7 °C**, 1015.0 hPa | [S] [NDBC] |

## 8. Recovery
| Event | UTC | Detail | Tag |
|---|---|---|---|
| Fast boats | minutes after splash | 2 fast boats from the ship: one checks for hypergolic vapour and rigs the capsule, one picks up the parachutes | [S] [CCB] |
| Private boats | after splash | numerous private vessels came close to the capsule despite the Coast Guard zone; NASA and SpaceX promised to review the clearance rules (later a ~16 km keep-out) | [S] [SFNR]; 16 km [E] [WDM] |
| GO Navigator arrives | ~20 min after splash | "expected to reach the Crew Dragon spacecraft in about 20 minutes" | [S] [CCB] |
| **Hoisted aboard** | **19:17** (≈ 3:17 p.m. EDT) | lifted by the stern frame onto the deck "nest" | [S] [JSR] 782 ("retrieved by the SpaceX ship Go Navigator at 1917 UTC"); TechCrunch ~3:18 p.m. EDT [E] |
| Wait | ~40 min | service section purged to bring hypergol (NTO) vapour readings to zero before opening the side hatch | [S] [CCB] ("trace readings of remaining hypergol vapors"); [D] 19:17 → 19:59 |
| **Side hatch open** | **19:59** (3:59 p.m. EDT) | crew helped out, medical checks on the ship, then helicopter to NAS Pensacola and a NASA jet to Ellington Field | [S] [CCB] |
| **Sun at hatch open** | elevation 59.5°, azimuth 253° | — | [D] [SUN] |

## 9. Numbers for the film (summary, all from the rows above)
- Liftoff 19:22:45 UTC; Max-Q ~T+0:58 at ~20 kPa; MECO T+2:36 at 6,780 km/h, 80 km; SECO T+8:53 at 27,012 km/h, 198 km; peak ascent load ~4.0 g; Dragon sep T+12:00; nose cone T+12:46.
- 19 h chase: 9.4 km at 12:01 UTC → 400 m below (12:57) → 220 m ahead (13:22) → 20 m hold (14:10) → contact 14:16 UTC at ~0.1 m/s → 12 hooks 14:27.
- Home: trunk off 17:52 → 4 forward Dracos 11 min 22 s (~70 m/s) from 17:56 → nose cone shut 18:10 → entry 18:36 (~7.8 km/s, ~1,930 °C, ~6 min blackout) → 2 drogues at 5.5 km / 563 km/h → 4 mains at 1.8 km / 191 km/h → splash 18:48 at ~7 m/s, 29.80 N 87.53 W → lifted aboard 19:17 → hatch 19:59.

## Unknown (do not invent)
Exact MECO, separation and S2-ignition seconds (only plan times + HUD-derived ±1–2 s); booster landing second and position; burn-by-burn Δv of the five phasing burns; closing speeds as measured (only derived averages); exact entry-interface altitude/speed; peak heating time and peak g; drogue and main deploy seconds; splash second (±20 s between sources); number of private boats.
