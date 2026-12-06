# FALCON HEAVY DEMO FLIGHT (FH-1), MISSION TIMELINE & PHYSICS FACTS (teardown page + ~80 s film)

Research date 06/12/2026. Hardware (cores, nose cones, struts/pushers, grid fins, Roadster mount, LC-39A TEL, LZ-1/LZ-2, OCISLY) lives in `scripts/crafts/FALCONHEAVY-FACTS.md`; Falcon 9 hardware in `scripts/crafts/FALCON9-FACTS.md`. Not repeated here.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic, method shown), **[E]** estimate or secondary/uncited source/search snippet, **[M]** MODEL (no source; a modelling choice, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in **bold**).
Time: UTC. Local = EST = UTC−5. T+ is from the webcast clock (T+00:00:00 = liftoff).

## Sources (short keys)
| Key | Source |
|---|---|
| [KIT] | SpaceX *Falcon Heavy Demonstration Mission* press kit, Feb 2018 (PDF read; mirror): https://mail.nbbd.com/events/spacex/180206-falcon-heavy-presskit.pdf . Original URL (dead): http://www.spacex.com/sites/spacex/files/falconheavypresskit_v1.pdf |
| [WC] | SpaceX webcast "Falcon Heavy Test Flight", 06/02/2018: https://www.youtube.com/watch?v=wbSwFU6tY1c (720p downloaded; HUD read frame by frame at 1 fps T−0 → T+3:19 and every 5 s to T+9:57; landing and drone-ship views at 1–2 fps). **The HUD shows only "STAGE 2 TELEMETRY" for the whole flight** (= the whole stack until T+3:07, then S2). No side-booster or centre-core speed/altitude after separation is shown. |
| [JSR] | J. McDowell, *Jonathan's Space Report* No. 745, 08/02/2018: https://planet4589.org/space/jsr/back/news.745.txt |
| [GCAT] | McDowell GCAT launch list (2018-017, "2018 Feb 6 2045", B1033.1, B1023.2/B1025.2) and satcat (S43205, orbit 180 × 6939 km × 29.02°, "2018 Feb 7 1113" left Earth orbit): https://planet4589.org/space/gcat/tsv/launch/launch.tsv , https://planet4589.org/space/gcat/tsv/cat/satcat.tsv |
| [HZ] | JPL Horizons −143205, solution #11 (header + osculating heliocentric elements, API read 06/12/2026): https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND='-143205'&CENTER='500@10'&MAKE_EPHEM=YES&EPHEM_TYPE=ELEMENTS&START_TIME='2018-03-01'&STOP_TIME='2018-03-02'&STEP_SIZE='1d'&OUT_UNITS='AU-D'&REF_PLANE=ECLIPTIC&REF_SYSTEM=J2000&OBJ_DATA=YES |
| [LL2] | The Space Devs Launch Library 2 (net 20:45:00Z, window 18:30Z, landings, centre-core description): https://ll.thespacedevs.com/2.3.0/launches/?net__gte=2018-02-06T20:00:00Z&net__lte=2018-02-06T21:30:00Z&mode=detailed |
| [TPS] | Planetary Society rolling updates (J. Davis), 06/02/2018: https://www.planetary.org/articles/20180206-fh-rolling-updates |
| [SPC1] | Space.com, "Success! SpaceX Launches Falcon Heavy…": https://www.space.com/39607-spacex-falcon-heavy-first-test-flight-launch.html |
| [SPC2] | Space.com, "Elon Musk Explains Why SpaceX's Falcon Heavy Core Booster Crashed" (Musk posts 12/02/2018): https://www.space.com/39690-elon-musk-explains-falcon-heavy-core-booster-crash.html |
| [NASA5] | NASA History, "5 Years Ago: First Flight of the Falcon Heavy Rocket": https://www.nasa.gov/history/5-years-ago-first-flight-of-the-falcon-heavy-rocket/ |
| [WFHT] | en.wikipedia "Falcon Heavy test flight" (index; its timeline = [KIT]) |
| [WRD] | en.wikipedia "Elon Musk's Tesla Roadster": https://en.wikipedia.org/wiki/Elon_Musk%27s_Tesla_Roadster |
| [IEM] | Iowa Environmental Mesonet METAR archive, KTTS (Shuttle Landing Facility) and KXMR (Cape Canaveral SFS), 06/02/2018 19–22Z: https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=TTS&station=XMR&data=metar&year1=2018&month1=2&day1=6&hour1=19&year2=2018&month2=2&day2=6&hour2=22&tz=Etc/UTC&format=onlycomma |
| [SUN] | Sun positions: Skyfield 1.55 + JPL DE440s (`out/bazi-audit/de440s.bsp`), refraction for 24 °C / 1024 hPa; cross-checked with the NOAA/Meeus spreadsheet algorithm (agrees to 0.03°) |
| Refused / not reached | spaceflightnow.com (403: mission status centre, launch timeline, "SpaceX debuts…"), nasaspaceflight.com (403), teslarati.com (403), spaceflight101.com (403; search snippet gives liftoff "20:45:00.49 UTC", unverified), engadget (empty page), web.archive.org (blocked for the fetcher). |

## 1. Identity
| Item | Value | Tag |
|---|---|---|
| Flight | Falcon Heavy demonstration flight (FH-1), COSPAR 2018-017A, NORAD 43205 | [S] [GCAT] |
| Date / pad | **Tuesday 06/02/2018, LC-39A, Kennedy Space Center** | [S] [KIT], [GCAT] |
| Cores | centre **B1033.1** (new), side **B1023.2** (→ LZ-1) and **B1025.2** (→ LZ-2) | [S] [JSR], [GCAT], [LL2] |
| Payload | Tesla Roadster + Starman, attached to S2 (never separated) | [S] [KIT], [HZ], [NASA5] |
| Outcome | Roadster on escape/heliocentric orbit; side boosters landed; centre core lost ~100 m from OCISLY | [S] [JSR] |

## 2. Countdown, liftoff and weather
| Event | T | UTC | Tag |
|---|---|---|---|
| Window | 18:30–21:00 UTC (13:30–16:00 EST); backup 07/02 same hours | — | [S] [KIT] |
| Delays | T−0 moved to 19:20 UTC "due to upper level wind shear", then set to 20:45 (15:45 EST); "more than two hours of delays due to upper level winds" | — | [S] [TPS] (SpaceX post quoted), [SPC1] |
| Go for propellant load | T−1:28:00 | 19:17 | [S] [KIT] |
| RP-1 loading | T−1:25:00 | 19:20 | [S] [KIT] |
| LOX loading | T−0:45:00 | 20:00 | [S] [KIT] |
| Engine chill | T−0:07:00 | 20:38 | [S] [KIT] |
| Strongback | at the vehicle at T−7:55 (arm at fairing), back by T−3:34 | 20:37–20:41 | [S] [WC] frames (exact retract time not shown) |
| Startup / final checks / tank press | T−0:01:00 (webcast caption "STARTUP — the Falcon Heavy flight computers have taken control of the countdown" from ~T−0:54) | 20:44:00 | [S] [KIT], [WC] |
| Launch director go | T−0:00:45 | 20:44:15 | [S] [KIT] |
| Side-booster ignition sequence | **T−0:00:05** | 20:44:55 | [S] [KIT] |
| Centre-core ignition sequence | **T−0:00:03** | 20:44:57 | [S] [KIT] |
| Liftoff | **T+0** | [!] **20:45:00** ([GCAT]/[JSR] "2045", [LL2] 20:45:00Z, [HZ] 20:45; spaceflight101 snippet 20:45:00.49 [E]) | [S] |
| First motion on HUD | speed 00001 km/h at T+0:02, 00008 at T+0:03 | — | [S] [WC] |
| Surface weather 20:56Z | KTTS (SLF, ~8 km W of 39A): wind **110° 7 kt**, vis 10 mi, **FEW 2,300 ft**, **24 °C**, dew point 20 °C, 30.25 inHg (1024.8 hPa SLP); KXMR (Cape): 090° 6 kt, clear, 24/18 °C | — | [S] [IEM] |
| Sky look | bright blue sky with scattered cumulus, cirrus streaks, sun in the SW; strong white vapour plumes from the vents at the pad | — | [S] [WC] |

## 3. Ascent of the stack ([S] [WC] HUD, "STAGE 2 TELEMETRY" = the whole vehicle until separation; speed is Earth-relative, see §7 check)
| Event | Kit T | HUD-observed | Speed km/h | Alt km | Tag |
|---|---|---|---|---|---|
| Max-Q | **T+1:06** | q peaks ≈ **23 kPa** at T+1:04–1:06 | 1,187–1,231 | 9.8–10.4 | [S] [KIT]; [D] q = ½ρv² with US Std Atm 1976 on the HUD numbers (HUD speed ≈ airspeed only roughly; ±10 %) |
| BECO (side boosters) | **T+2:29** | acceleration drops between T+2:31 and 2:33 (Δv per s 86 → 74 → 36 → 23 km/h) | 6,740 (T+2:31) | 58.4 | [S] [KIT] / [S] [WC] (HUD ≈ 2 s behind the kit) |
| Side boosters separate | **T+2:33** | stack accel recovers from T+2:35 (core throttling up: +30, +45, +47, +53, +59 … +100 km/h per s by T+2:58) | 6,850 (T+2:33) | 60.0 | [S] [KIT]; [WC] |
| Side boostback start | **T+2:50** | not shown (onboard views only) | — | — | [S] [KIT] |
| Centre core MECO | **T+3:04** | speed peaks **9,539 km/h at T+3:07** (9,538 at 3:06), then falls | **9,539** | 86.8 | [S] [KIT]; [S] [WC] |
| Core / S2 separation | **T+3:07** | coast: 9,539 → 9,462 km/h (T+3:16) | — | 86.8 → 93.7 | [S] [KIT]; [S] [WC] |
| S2 ignition (SES-1) | **T+3:15** | speed rising again from **T+3:17** (9,473) | 9,473 | 94.4 | [S] [KIT]; [WC] |
| Centre boostback start | **T+3:24** | not shown | — | — | [S] [KIT] |
| Fairing deploy | **T+3:49** | first open Roadster view already at T+3:47 | 10,139 | 114 | [S] [KIT]; [WC] |

Derived physics:
- Early acceleration T+5 → T+10 s: (127 − 31) km/h / 5 s = **5.3 m/s²** → apparent T/W ≈ 1.54 (nominal 1.64, FH hardware §2; difference = drag/steering/throttle) [D].
- Before BECO: ≈ 86 km/h per s = **24 m/s² (2.4 g)** along the path [D] from HUD T+2:28–2:31.
- Centre core after BECO: ~100 km/h per s ≈ **28 m/s² (2.8 g)** at T+2:58–3:00 [D].
- HUD data glitch T+1:46–1:56 and a jump T+1:56 → T+2:03 (stream stutter). Values in that window not usable [S] [WC].

## 4. HUD readouts (speed km/h, altitude km), [S] [WC]
| T | v | h | T | v | h | T | v | h |
|---|---|---|---|---|---|---|---|---|
| 0:05 | 31 | 0.0 | 1:00 | 1,101 | 8.7 | 2:20 | 5,711 | 50.0 |
| 0:10 | 127 | 0.2 | 1:06 | 1,231 | 10.4 | 2:25 | 6,189 | 53.9 |
| 0:15 | 226 | 0.4 | 1:10 | 1,325 | 11.7 | 2:29 | 6,563 | 56.8 |
| 0:20 | 336 | 0.8 | 1:15 | 1,483 | 13.4 | 2:31 | 6,740 | 58.4 |
| 0:25 | 444 | 1.3 | 1:20 | 1,678 | 15.2 | 2:33 | 6,850 | 60.0 |
| 0:30 | 551 | 2.0 | 1:25 | 1,889 | 17.2 | 2:40 | 7,186 | 65.4 |
| 0:35 | 666 | 2.8 | 1:30 | 2,119 | 19.3 | 2:50 | 8,030 | 73.2 |
| 0:40 | 776 | 3.8 | 1:35 | 2,380 | 21.8 | 3:00 | 8,990 | 81.1 |
| 0:45 | 844 | 4.9 | 1:40 | 2,658 | 24.3 | 3:07 | 9,539 | 86.8 |
| 0:50 | 919 | 6.1 | 1:45 | 2,969 | 27.0 | 3:16 | 9,462 | 93.7 |
| 0:55 | 1,006 | 7.3 | 2:05 | 4,429 | 39.2 | 3:22 | 9,572 | 98.1 |
S2 only after T+3:07: 4:02 10,537 / 122; 5:02 12,471 / 147; 6:02 15,003 / 160; 7:02 18,301 / 170; 8:02 23,163 / 178; 8:32 26,528 / 179; **8:36 → 26,603 / 179 (held)**. Full 1 fps list T0–3:19 can be regenerated from the video (T0 = 22:00.0 into it).

## 5. Side boosters (descent)
| Event | T | UTC | Tag |
|---|---|---|---|
| BECO / separation | 2:29 / 2:33 (state ≈ 6,750–6,850 km/h, 58–60 km, from the stack HUD) | 20:47:29 / 20:47:33 | [S] [KIT]; [S] [WC] |
| Boostback (both) | start **T+2:50** | 20:47:50 | [S] [KIT] |
| Apogee | **not published** (no booster HUD). | — | gap; [M] ~ 100–130 km if modelled |
| Entry burn (both) | start **T+6:41** | 20:51:41 | [S] [KIT]; onboard views show entry/landing flames T+6:41–7:10 [WC] |
| Landing burn | single-engine light visible on both boosters from ~T+7:57 on the LZ camera; booster onboard cameras show the burn from T+7:50 | — | [S] [WC] |
| Touchdown | [!] kit **T+7:58** (planned) vs webcast LZ camera: the nearer booster's flame stops and dust cloud rises at **≈ T+8:05–8:06**, the farther one within ~1 s ("in unison" [LL2]). The camera feed may lag the clock → **use T+7:58 (20:52:58) for the timeline, keep the visual "almost together, ≤1 s apart"** | [!] |
| Landing sites | B1023 → LZ-1, B1025 → LZ-2; 14.9 / 14.6 km SSE of 39A; pads ≈ 0.30 km apart | [S] [LL2]; [D] (hardware §8) |
| Sonic booms | double booms heard on the Space Coast during the return | [E] widely reported for this and every FH RTLS; no 2018 primary source read (SpaceX boom advisories for later FH flights: "one or more sonic booms", Brevard most likely) |
| Plume | thick orange-brown dust/exhaust cloud drifting left (≈ west, with the 110° wind) for > 30 s after touchdown | [S] [WC] T+8:05–8:32 |

## 6. Centre core B1033 (lost)
| Item | Value | Tag |
|---|---|---|
| MECO / sep | T+3:04 / 3:07, ≈ 9,539 km/h, ≈ 86–87 km (stack HUD) | [S] [KIT], [WC] |
| Boostback | **T+3:24** (a partial burn; core still lands far downrange) | [S] [KIT] |
| Entry burn | **T+6:47** | [S] [KIT] |
| Planned landing | **T+8:19** (20:53:19) on OCISLY | [S] [KIT] |
| What failed | "Not enough ignition fluid [TEA-TEB] to light the outer two engines after several three engine relights" — **only the centre engine lit for the landing burn** | [S] [SPC2] (Musk post 12/02/2018); [LL2] same |
| Impact | [!] **≈ 480 km/h (300 mph)** ([SPC1]/[SPC2] "300 mph (484 km/h)", [LL2] "over 480 km/h") vs "about 500 kph" ([TPS] quoting Musk) → **use ~480 km/h** | [!] |
| Miss distance | **~100 m** from the ship | [S] [JSR], [SPC2], [TPS] |
| Ship damage | **two thrusters** taken out, deck showered with shrapnel | [S] Musk quote via search of press-conference reports [E]; [WFHT] "two of the drone ship's station-keeping thrusters were damaged" |
| Webcast | deck camera shows the empty X-circle, calm sea, T+8:33–8:39; the view goes white (spray/mist) from **T+8:40**; feed then cut to the studio ~T+8:52 | [S] [WC]; interpretation of the white-out as impact spray [E] |
| Ship position | not published (hardware §9) | gap |

## 7. Second stage and the Roadster's way out
| Event | T | UTC | Tag |
|---|---|---|---|
| SECO-1 | kit **T+8:31**; HUD speed stops rising at **T+8:35–8:36** at **26,603 km/h, 179 km** | 20:53:31 | [S] [KIT], [WC] |
| Check: HUD speed is Earth-relative | v_circ at 179 km = √(398,600/6,557) = 7.797 km/s; minus Earth rotation at 28.6° (0.465 × cos 28.6° = 0.408 km/s) = 7.39 km/s = **26,600 km/h** ✓ | — | [D] |
| Parking orbit | "probably around 185 × 185 km × 29.0°" | — | [S] [JSR] |
| SES-2 / SECO-2 | **T+28:22 / T+28:52** (≈ 30 s burn) near the equator | 21:13:22 / 21:13:52 | [S] [KIT]; [JSR] "second burn at 2113 UTC" |
| Elliptical orbit | **180 × 6,939 km × 29.02°** ([GCAT]) / 184 × 6,953 km × 29.0° ([JSR]) — into the Van Allen belts | — | [S] |
| Period of that orbit | a = 6,378 + (180 + 6,939)/2 = 9,938 km; P = 2π√(a³/μ) = **9,860 s = 2 h 44 min**; two orbits = 5 h 29 min → second perigee ≈ 02:43 UTC, matching the third burn | — | [D] |
| Live video | Roadster cameras streamed ~4 h; ended before the final burn | — | [S] [WRD], [NASA5] |
| Third burn (escape) | [!] **≈ 02:30 UTC 07/02** (≈ T+5:45), over Los Angeles on the approach to second perigee ([JSR]; [HZ] "after orbiting the Earth for 5 hours … approximately 02:30 UTC Feb 7"); [KIT] says only "experimental long coast and third … burn"; [SPC1] "coast for about 6 hours"; [NASA5] "about two hours after launch" (wrong) → **use 02:30 UTC** | [!] |
| Coast SECO-2 → burn 3 | 21:13:52 → ~02:30 = **≈ 5 h 16 min** | — | [D] |
| Musk after burn 3 | "Third burn successful. Exceeded Mars orbit and kept going to the Asteroid Belt" (that was the nominal-plan exaggeration; the fitted orbit reaches only 1.66 AU) | 07/02 ~02:00 UTC (21:00 EST post) | [S] [TPS]; [HZ] |
| Sun at the third burn | from Los Angeles the Sun was 13° below the horizon (night on the ground below; the stage itself at a few hundred km may still be sunlit) | 02:30 | [D] [SUN] |
| Escape hyperbola | **717 × −79,898 km × 28.9°, C3 = 12.0 km²/s²** → v∞ = √12 = **3.46 km/s** | — | [S] [JSR]; [D] |
| Passes Moon's orbit | 04:19 UTC 08/02 (Horizons: Moon CA 0.000936 AU = 140,000 km on 2018-02-08.097 TDB) | — | [S] [JSR], [HZ] |
| Leaves Earth's Hill sphere | 18:00 UTC 11/02 | — | [S] [JSR] |
| Left Earth orbit (catalogue) | 07/02/2018 11:13 | — | [S] [GCAT] |
| Optical tracking | JPL s11 fit to 374 ground-based observations, 08/02 → 19/03/2018 | — | [S] [HZ] |

## 8. Final heliocentric orbit (ecliptic J2000)
| Element | Value | Tag |
|---|---|---|
| Perihelion q | **0.98606 AU** (147.5 million km); osculating perihelion time Tp = JD 2458153.55 = 2018-02-05.05 TDB (a formal value one day before launch: the car left Earth near perihelion) | [S] [HZ] 2018-03-01 epoch |
| Aphelion Q | **1.66616 AU** (249.3 million km) | [S] [HZ]; [!] [JSR] 1.71 (pre-fit, 08/02) vs [WRD] 1.6637 (s10, May 2018) vs **[HZ] s11 1.666** → use 1.666 AU, say "≈ 1.67 AU" |
| Semi-major axis a | 1.32611 AU | [S] [HZ] |
| Eccentricity e | 0.25643 | [S] [HZ] |
| Inclination i | **1.080°** | [S] [HZ] |
| Ω / ω | 317.24° / 177.38° | [S] [HZ] |
| Period | **557.8 d = 1.527 yr** | [S] [HZ] |
| Speed at perihelion | v_p = √(μ☉(2/q − 1/a)) = 29.785 km/s × √(2/0.98606 − 1/1.32611) = 29.785 × 1.1288 = **33.6 km/s ≈ 121,000 km/h** | [D]; [WRD] tracker ~121,000 km/h ✓ |
| First aphelion | 09/11/2018 12:48 UTC, 1.664 AU | [S] [WRD] |
| Mars close approach | 07/10/2020, **0.0495 AU ≈ 7.4 million km** | [S] [HZ] encounter table |
| Next Earth approach | 2047-01-11, 0.032 AU (4.8 million km) | [S] [HZ] |
| Spin (tumble) | 4.7589 ± 0.0060 min (light curve) | [S] [WRD] |

## 9. Light (renderer)
| Place / time | Sun elevation | Sun azimuth | Tag |
|---|---|---|---|
| LC-39A (28.6082 N, 80.6041 W) at liftoff 20:45:00 | **26.7°** | **232.2°** (SW) | [D] [SUN]; NOAA/Meeus 26.65°, 232.21° |
| LZ-1 (28.4857 N, 80.5430 W) at 20:52:58 (kit touchdown) | **25.3°** | **233.8°** | [D] [SUN]; NOAA 25.28°, 233.77° |
| LZ-2 at 20:52:58 | 25.3° | 233.8° (identical to 0.01°) | [D] |
| Sunset at 39A | 23:05:53 UTC (18:05 EST) | — | [D] [SUN] |
| Moon | below the horizon (−56°), 58 % lit, waning | — | [D] [SUN] |
- Solar declination −15.43°, equation of time −14.1 min [D].
- From the LZ camera (looking roughly east/south-east toward the pads, based on the scrub-and-sea background) the Sun is behind-left of the camera: boosters lit from the SW, shadows toward the NE [E] (camera bearing not published).
- Liftoff: rocket lit from the SW-W at 27°; shadow of the stack falls to the NE across the pad [D].

## 10. Film-ready summary (what can be shown as fact)
- 20:45:00 UTC, 06/02/2018, LC-39A; 27 Merlins, 22.8 MN, 1,420 t.
- Side boosters off at T+2:29 (≈ 6,750 km/h, 58 km), boostback T+2:50, entry T+6:41, landed together T+7:58 on LZ-1 and LZ-2, 300 m apart, 15 km from the pad.
- Centre core MECO T+3:04 at ≈ 9,540 km/h, 87 km; only 1 of 3 engines relit; hit the sea at ≈ 480 km/h, ~100 m from OCISLY, two thrusters damaged.
- S2: 179 km parking orbit at 26,600 km/h (Earth-relative), 180 × 6,939 km through the Van Allen belts, ~5 h 16 min coast, third burn ~02:30 UTC 07/02, C3 12 km²/s², final orbit 0.986 × 1.666 AU, i 1.08°, 1.53 yr.

## Unknown (do not invent)
Side-booster and centre-core speed/altitude after separation (no HUD; no public telemetry extraction found); booster apogees; OCISLY position; boostback/entry/landing burn durations; exact LZ touchdown second (kit vs camera differ by ~7 s); the precise hold-down release second beyond "20:45" (the .49 s figure is an unverified snippet); upper-air wind profile (45th Weather Squadron forecast not found).
