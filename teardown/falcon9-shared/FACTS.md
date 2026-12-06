# FALCON 9 BLOCK 5 FIRST STAGE, MISSION TIMELINE & PHYSICS FACTS (teardown page + 85 s film)

Research date 06/12/2026. Hardware (sizes, engines, grid fins, legs, drone ship, Octagrabber, pads, fairing recovery) lives in `scripts/crafts/FALCON9-FACTS.md` and is not repeated here.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic, method shown), **[E]** estimate or secondary/uncited source, **[M]** MODEL (no source; a modelling choice, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).
Time: UTC. Local = EDT = UTC−4. T+ is from the webcast clock (T+00:00:00 = liftoff).

## Chosen mission and why
**Starlink Group 5-12, Friday 23 June 2023, Falcon 9 B1069 (8th flight), SLC-40 → drone ship *Just Read the Instructions* (JRTI), Atlantic.**
- The SpaceX webcast shows **Stage 1 and Stage 2 telemetry side by side** for the whole flight, so the booster's speed and altitude can be read **every second from T−3 s to touchdown (T+8:28)** without a gap except one 6 s data freeze. I read 520 frames (1 fps) from the 720p webcast; the readings below are the on-screen numbers ([S] webcast), not a community extraction.
- Daylight landing, booster camera looking down at the deck, deck camera watching touchdown: good references for the film.
- Candidates rejected:
  - **Crew Demo-2** (30/05/2020, B1058.1, LC-39A → OCISLY, 510 km [E] thespacedevs): best known, but the webcast **switches to Stage 2 telemetry at separation** (checked frame by frame), so no booster speed/altitude after T+2:40. The NASA press kit gives only planned times ("entry burn" +7:15, a mislabelled second "entry burn" +8:52, landing +9:22).
  - **Crew-5** (05/10/2022 16:00:57, B1077.1, LC-39A → JRTI, 547 km [E]): same problem, Stage 2 telemetry only after separation (checked).
  - **ORBCOMM-2** (21/12/2015, LZ-1): first landing, but not Block 5, and the shahar603 Telemetry-Data set has `stage1: null` for it.
  - **Bangabandhu-1** (11/05/2018, first Block 5): shahar603 analysed Stage 2 only.
  - Launch Dashboard API (shahar603) is offline (no answer 06/12/2026).

## Sources (short keys)
| Key | Source |
|---|---|
| [WC] | SpaceX webcast "Starlink Mission", 23/06/2023: https://www.youtube.com/watch?v=9lwAP91Y7Cs (720p frames read at 1 fps, T−6:08 → T+9:35; captions, timeline arc, both telemetry pairs) |
| [WCD] | the same video's description: "On Friday, June 23 at 11:35 a.m. ET, Falcon 9 launched 56 Starlink satellites ... from SLC-40 ... eighth launch and landing for this Falcon 9 first stage booster, which previously launched CRS-24, Eutelsat HOTBIRD 13F, OneWeb 1, SES-18 and SES-19, and now four Starlink missions." |
| [LL2] | The Space Devs Launch Library 2 API, launch "Starlink Group 5-12" (net 2023-06-23T15:35:10Z, B1069 flight 8, landing id 1175 on JRTI, downrange 640 km): https://ll.thespacedevs.com/2.3.0/launches/?net__gte=2023-06-23T15:00:00Z&net__lte=2023-06-23T16:30:00Z&mode=detailed |
| [FUG] | SpaceX *Falcon User's Guide*, May 2025: https://www.spacex.com/assets/media/falcon-users-guide-2025-05-09.pdf (pad coordinates, hold-down, strongback) |
| [HZ] | Sun positions: Skyfield 1.55 + JPL DE440s, computed 06/12/2026 (WGS84 sites below) |

## 1. Identity
| Item | Value | Tag |
|---|---|---|
| Mission | Starlink Group 5-12, 56 satellites, LEO | [S] [WCD], [LL2] |
| Booster | **B1069.8** (8th flight); earlier: CRS-24, Eutelsat Hotbird 13F, OneWeb 1, SES-18/19, 3 Starlinks | [S] [WCD], [LL2] "flight 8"; previous flight 04/05/2023 (turnaround 50 d 8 h) [LL2] |
| Pad | **SLC-40**, Cape Canaveral SFS, 28.5620° N, 80.5772° W | [S] [FUG]; [LL2] 28.56194, −80.57736 |
| Drone ship | **Just Read the Instructions** (JRTI, Marmac 303) | [S] [WC] (deck frames), [LL2] |
| Landing outcome | success, upright on the legs | [S] [WC] |

## 2. Countdown and pad
| Event | T | UTC | Tag |
|---|---|---|---|
| Engine chill | before strongback retract (arc label "ENGINE CHILL") | — | [S] [WC] arc |
| Strongback retract | arc label "STRONGBACK RETRACT" between engine chill and startup; by arc position **≈ T−4 to −5 min**; the TE stands back from the vehicle in all frames after T−1:06 | ≈ 15:30–15:31 | [S] label / [E] time |
| Startup | **T−1:00**, caption "STARTUP — the Falcon 9 flight computers have taken control of the countdown" | 15:34:10 | [S] [WC] |
| Engine ignition | ~T−3 s (TEA-TEB green flash, not resolved at 1 fps) | ~15:35:07 | [E] |
| Hold-down release / liftoff | **T+0**, caption "LIFTOFF — the holddown clamps have released Falcon 9 and we have begun our flight"; hydraulic release at T−0 [FUG] | **15:35:10** (11:35:10 EDT) | [S] [LL2] time, [WC] caption; [WCD] "11:35 a.m. ET" |
| Weather at pad | overcast, low grey cloud, light haze, wet pad; no numbers published | — | [S] [WC] frames (qualitative) |

## 3. Ascent (booster readouts, [S] [WC])
| Event | T | UTC | Speed km/h | Alt km | Tag |
|---|---|---|---|---|---|
| First motion | T+0:02 | 15:35:12 | 5 | 0.0 | [S] |
| Max-Q | **≈ T+1:07**, q ≈ **32 kPa** | ≈ 15:36:17 | 1,502 | 10.8 | [D] q = ½ρv² with US Std Atm 1976 on the readouts (peak 32.5 kPa at T+1:07, ±5 s; speed growth slows T+0:50–1:00 = throttle bucket); "MAX-Q" caption on screen ~T+1:12–1:17 [S] |
| MECO | **T+2:31** (caption "MECO — main engine cutoff") | 15:37:41 | **8,181** (peak) | 64.0 | [S] |
| Stage separation | caption "STAGE SEP — stage 1 has separated from stage 2" at T+2:36 → sep ≈ **T+2:34–2:35** | 15:37:45 | 8,091 | 69.2 | [S] caption / [E] exact second |
| S2 ignition (SES-1) | caption at **T+2:42–2:43** | 15:37:53 | — | — | [S] |
| Grid fins out | already deployed in the first top-camera frame, **T+2:54** | — | 7,855 | 84.4 | [S] (deploy instant not seen) |
| Boostback | **none** (drone-ship mission): speed falls smoothly by gravity only, 8,181 → 7,300 km/h | — | — | — | [S] readouts; [D] ballistic check below |
| Apogee | **118 km**, T+4:11 → 4:35 on the display; min speed **7,300 km/h at T+4:24** | ≈ 15:39:34 | 7,300 | 118 | [S] |
| Ballistic check | from MECO, vertical speed v_z needed to coast 112 s to apogee ≈ g·t ≈ 1.1 km/s; rise ½g t² ≈ 61 km → 64 + 61 = 125 km vs 118 shown (drag, g falling) ✓ | | | | [D] |

## 4. Descent (booster)
| Event | T | UTC | Speed km/h | Alt km | Tag |
|---|---|---|---|---|---|
| Entry burn start | **T+6:18** (flame first in frame T+6:18; speed peaks 8,170 at T+6:17) | **15:41:28** | 8,170 | 63.7 | [S] |
| Entry burn end | **T+6:34** (no flame at T+6:35; speed minimum 6,074 at T+6:35) | **15:41:44** | 6,093 | 48.2 | [S] |
| Entry burn length / Δv | **~16 s**; speed −2,096 km/h = **−582 m/s** (includes gravity) | | | | [D] |
| Engines in entry burn | **3**. Mean deceleration T+6:23–6:33 = 160 km/h per s = **44 m/s²**; with gravity along the path ~+8 m/s² thrust ≈ 52 m/s² × ~30 t ≈ 1.6 MN, more than one Merlin (0.85 MN max), fits 3 at ~60 % | [D] (mass [E] ~25.6 t dry + ~4–5 t propellant) |
| After the burn | speed **rises again** to 6,178 km/h at T+6:47 (falling, air still thin) | | 6,178 | 36.5 | [S] |
| Telemetry freeze | T+7:03 → 7:09 the display holds **5,661 km/h / 23.4 km**, then jumps to 4,698 / 18.2 at T+7:10 (data dropout during peak heating/plasma) | | | | [S]; cause [E] |
| Peak aero deceleration | T+7:10 → 7:20: 4,698 → 2,403 km/h = **64 m/s² ≈ 6.5 g** mean (single seconds up to ~100 m/s², partly the freeze catch-up) | | | | [D] |
| Grid-fin steering phase | T+6:35 → 8:07, fins visibly twisting in the top camera | | | | [S] frames |
| Subsonic | ~1,200 km/h (≈ Mach 1 at ~7 km) at **≈ T+7:38** | ≈ 15:42:48 | 1,214 | 7.5 | [D] (sound speed ~1,130–1,180 km/h at 5–8 km) |
| Landing burn start | **T+8:07** (deceleration jumps from ~3 m/s² to ~13 m/s² between T+8:06 and 8:08; flame in frame T+8:08) | **15:43:17** | 851 | 1.8 | [S] frames / [D] onset |
| Engines in landing burn | **1** (centre). T+8:08 → 8:20: 806 → 232 km/h = **13.3 m/s²** net; thrust ≈ (13.3 + 9.8) × ~27 t ≈ 0.62 MN, inside one Merlin's 0.48–0.85 MN throttle range; 3 engines would give ≥ 50 m/s² | [D] |
| Leg deploy | legs swing out into the top camera at **≈ T+8:22–8:23** (speed 129 → 99 km/h), fully out by 92 km/h; ~5 s before touchdown | ≈ 15:43:33 | ~110 | ~0.0 | [S] frames / [E] start (the deploy start may be hidden by the body) |
| Touchdown | **T+8:28 ±1 s** (speed 15 → 6 → 1 km/h at T+8:26/8:27/8:29, 0 from 8:30); deck camera shows the flame on the deck at T+8:26–8:28 | **15:43:38** (11:43:38 EDT) | 0 | −0.0 | [S] [WC]; second [E] |
| Touchdown speed | < 6 km/h (< 1.7 m/s) on the last readouts | | | | [S] |
| Flight time | 8 min 28 s | | | | [D] |

## 5. Booster speed/altitude pairs ([S] [WC], 1 fps readouts; km/h, km)
T+ (m:ss) — speed — altitude
| T+ | km/h | km | | T+ | km/h | km | | T+ | km/h | km |
|---|---|---|---|---|---|---|---|---|---|---|
| 0:05 | 31 | 0.0 | | 3:30 | 7,499 | 106 | | 6:45 | 6,174 | 38.4 |
| 0:10 | 114 | 0.1 | | 3:45 | 7,408 | 112 | | 6:50 | 6,173 | 34.7 |
| 0:20 | 277 | 0.6 | | 4:00 | 7,338 | 116 | | 6:55 | 6,096 | 30.2 |
| 0:30 | 480 | 1.7 | | 4:24 | **7,300** | **118** | | 7:00 | 5,863 | 25.6 |
| 0:40 | 722 | 3.2 | | 4:45 | 7,332 | 116 | | 7:10 | 4,698 | 18.2 |
| 0:50 | 1,018 | 5.6 | | 5:00 | 7,393 | 113 | | 7:15 | 3,247 | 13.5 |
| 1:00 | 1,256 | 8.5 | | 5:15 | 7,486 | 107 | | 7:20 | 2,403 | 11.3 |
| 1:10 | 1,614 | 11.8 | | 5:30 | 7,608 | 99.9 | | 7:30 | 1,550 | 9.1 |
| 1:20 | 2,053 | 15.9 | | 5:45 | 7,760 | 90.4 | | 7:40 | 1,166 | 7.2 |
| 1:30 | 2,588 | 20.3 | | 6:00 | 7,938 | 79.0 | | 7:50 | 1,016 | 5.1 |
| 1:40 | 3,231 | 25.4 | | 6:10 | 8,086 | 69.4 | | 8:00 | 919 | 3.2 |
| 1:50 | 3,982 | 31.1 | | 6:17 | **8,170** | 63.7 | | 8:05 | 873 | 2.2 |
| 2:00 | 4,861 | 37.6 | | 6:20 | 8,093 | 60.9 | | 8:07 | 851 | 1.8 |
| 2:10 | 5,862 | 45.1 | | 6:25 | 7,477 | 56.0 | | 8:10 | 716 | 1.3 |
| 2:20 | 7,014 | 53.5 | | 6:30 | 6,650 | 51.4 | | 8:15 | 476 | 0.6 |
| 2:31 | **8,181** | 64.0 | | 6:35 | **6,074** | 47.4 | | 8:20 | 232 | 0.1 |
| 2:45 | 7,974 | 76.7 | | 6:40 | 6,130 | 43.4 | | 8:25 | 40 | −0.0 |
| 3:00 | 7,791 | 88.5 | | | | | | 8:28 | ~3 | −0.0 |
| 3:15 | 7,634 | 98.3 | | | | | | 8:30 | 0 | −0.0 |
The full 1 s list was read from the frames; re-extract from [WC] at video time = 585 s + T (the clock confirms). The display's frame of reference is not stated; it reads 0 on the pad, so it is Earth-relative [E].

## 6. Where it landed
| Item | Value | Tag |
|---|---|---|
| Downrange | [!] **640 km** [LL2] vs **649 km** integrated from the readouts (horizontal speed = √(v² − (dh/dt)²), trapezoid, 5 s steps) → use **640 km** on screen ("~640 km"), the 1.4 % gap is within the method | [!] [LL2] / [D] |
| Downrange at entry burn start | ~547 km; at landing burn start ~647 km on the same integration (scale ×0.986 to fit 640) | [D] |
| Ground track azimuth | **~55°** (NE): orbit inclination 43° (Group 5) → inertial azimuth asin(cos 43° / cos 28.56°) = 56.4°, Earth-rotation correction → 54.6° | [D] (43° for Group 5 [E]) |
| JRTI position | ≈ **31.78° N, 75.06° W** (great circle 640 km at 54.6° from SLC-40); ±~20 km | [D]/[M] (no published fix) |
| Sea | grey, moderate swell with small whitecaps, haze, overcast; rain drops on the deck camera | [S] [WC] frames (qualitative); no sea-state numbers |

## 7. Light (renderer)
| Item | Launch (SLC-40, 15:35:10 UTC) | Landing (JRTI, 15:43:38 UTC) | Tag |
|---|---|---|---|
| Sun elevation / azimuth | **64.9° / 95.5°** (high, east) | **70.7° / 110.7°** (high, ESE) | [D] [HZ] |
| Local time | 11:35 EDT | 11:43 EDT; local mean solar ≈ 10:43 (lon 75.06° W) | [D] |
| Sky | overcast: diffuse light, sun disc hidden, no hard shadows in the frames | overcast, haze | [S] [WC] |

## 8. Second stage (context)
| Item | Value | Tag |
|---|---|---|
| S2 at landing | 25,230 km/h, 152 km at T+8:28 | [S] [WC] |
| S2 at T+9:12 | 27,067 km/h, 151 km (SECO-1 shortly before, arc label "SECO-1") | [S] [WC] |
| Fairing | arc label "FAIRING" shortly after MECO; halves recovered from the water by ship (method, not this flight's report) | [S] arc / [E] |

## 9. After touchdown
| Item | Value | Tag |
|---|---|---|
| Deck view | booster upright on 4 legs, steam/smoke round the base, legs on the scorched centre of the ring | [S] [WC] T+8:34 |
| Octagrabber engage | not shown on this webcast; standard practice: the robot drives out of its garage at the stern shelter, under the Octaweb, clamps the base to the deck | [E] (see hardware file §9) |
| Tow to port | JRTI towed back to Port Canaveral by tug, ~3 days typical (Demo-2: OCISLY in on day 3, 02/06/2020); this flight's arrival date not found | [E] |
| Leg retraction / lift | legs folded at port, booster craned off the deck (Block 5 legs retract) | [E] |

## 10. Demo-2 for comparison (kept because the hardware file uses its pad and drone ship)
| Item | Value | Tag |
|---|---|---|
| Launch | 30/05/2020 **19:22:45 UTC**, LC-39A, B1058.1 | [S] en.wikipedia "Crew Dragon Demo-2"; [LL2] |
| Press-kit plan | Max-Q +0:58, MECO +2:33, sep +2:36, S2 start +2:44, entry burn +7:15, (landing) burn +8:52, landing +9:22; crew access arm retracts T−42 min | [S] NASA press kit https://www.elonx.cz/docs/press_kits/DM-2_NASA_press_kit.pdf ; [!] the kit labels the +8:52 burn "entry burn" twice: it is the landing burn |
| Webcast | OCISLY deck image at ~T+9:07, then "OCISLY loss of signal" card at T+9:23 | [S] SpaceX webcast https://www.youtube.com/watch?v=xY96v0OIcK4 (frames) |
| Downrange | 510 km | [E] [LL2] |
| Sun at launch / landing | 61.6° / 263° (W) ; ≈ 56.0° / 262° at 31.9° N, 76.9° W | [D] [HZ] |
| Port | OCISLY towed in by tug Hawk 02/06/2020 | [S] Ken Kremer blog |

## Unknown (do not invent)
Exact strongback retract time; ignition second; grid-fin deploy instant; whether the entry burn starts on 1 engine and adds 2 (the 2 s ramp T+6:18–6:21 hints at it [E]); landing-burn engine count by direct statement (only derived); exact touchdown second (±1 s); JRTI coordinates; sea state numbers; Octagrabber engage time and JRTI port arrival date for this flight; booster landed mass.
