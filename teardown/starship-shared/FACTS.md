# STARSHIP INTEGRATED FLIGHT TEST 5 (B12 + S30, 13 Oct 2024), MISSION TIMELINE & PHYSICS FACTS (teardown page + 85 s film)

Research date 06/12/2026. Hardware (sizes, engines, tower, chopsticks, OLM) lives in `scripts/crafts/STARSHIP-FACTS.md` and is not repeated here.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic, method shown), **[E]** estimate or secondary/uncited source, **[M]** MODEL (no source; a modelling choice, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).
Time: UTC. Starbase local = CDT = UTC−5. "T+" = the SpaceX webcast clock. **[WEB]** values were read by me frame by frame off the HUD of the SpaceX webcast (speed km/h and altitude km, both rounded by SpaceX: altitude to 1 km, so "0 km" means < 0.5 km). HUD speed is the magnitude of the vehicle's velocity (frame not stated by SpaceX; it is 0 on the pad, so Earth-relative).

## Sources (short keys)
| Key | Source |
|---|---|
| [WEB] | SpaceX Flight 5 webcast, full re-upload (TheSpaceEngineer): https://www.youtube.com/watch?v=1vWLQ-QtKQ0 ; downloaded 720p, HUD cropped at 1 s steps (event windows) and 5–90 s steps (rest), read by eye. The re-upload has small gaps (~10 s total), so only the on-screen T+ clock is used, never file time |
| [SX-TL] | SpaceX Flight 5 mission page timeline, as reproduced by en.wikipedia (spacex.com itself is JS-only and returned no text): https://www.spacex.com/launches/mission/?missionId=starship-flight-5 |
| [WP] | en.wikipedia "Starship flight test 5" (infobox times cite [SX-TL]; trajectory cites McDowell): https://en.wikipedia.org/wiki/Starship_flight_test_5 |
| [JSR] | J. McDowell, Jonathan's Space Report No. 838: https://planet4589.org/space/jsr/back/news.838.txt |
| [EA] | Everyday Astronaut Flight 5 preview (SpaceX countdown and pre-flight "best case" timeline): https://everydayastronaut.com/starship-super-heavy-flight-5 |
| [SPC] | Space.com launch report ("8:25 a.m. EDT (1225 GMT; 7:25 a.m. local Texas time)"): https://www.space.com/spacex-starship-flight-5-launch-super-heavy-booster-catch-success-video |
| [NSF-F5] | NASASpaceflight "SpaceX aces Flight 5" (site blocked; quotes via search excerpts only): https://www.nasaspaceflight.com/2024/10/spacex-aces-flight-5-flight-6/ |
| [TC] | TechCrunch 25/10/2024, leaked review audio: booster "one second away" from an abort: https://techcrunch.com/2024/10/25/yikes-while-gaming-musk-inadvertently-broadcasts-scary-near-abort-of-starship-booster-landing |
| [TSB] | The Space Bucket, "What exactly happened on Starship's fifth launch attempt?" (secondary): https://thespacebucket.com/what-exactly-happened-on-starships-fifth-launch-attempt/ |
| [SUN] | My NOAA/Meeus solar-position script (scratch), site 25.9967° N, 97.1541° W |
| Not reached | spacex.com text, nasaspaceflight.com direct (403/Cloudflare), Spaceflight Now article (403), starship-spacex.fandom (402). No published launch time to the second found. |

## 1. Launch
| Event | Value | Tag |
|---|---|---|
| Date / site | 13 Oct 2024, Starbase TX, Orbital Launch Pad A (OLP-1); B12 + S30 | [S] [WP] |
| T0 | **12:25:00 UTC** = 07:25:00 CDT (window opened 12:00 UTC). Seconds not published anywhere I could read; [WP] infobox gives 12:25:00, [JSR] "1225" | [S] [WP], [JSR], [SPC]; seconds [E] |
| Engine start | HUD icon: first engines lit at **T−2 s**, all 33 lit by **T−1 s** ([EA] countdown: "Raptor ignition sequence begins T−00:00:03") | [WEB], [S] [EA] |
| Flame deflector (deluge) on | T−00:00:10 | [S] [EA] |
| Liftoff | **T+2 s** (≈ 12:25:02 UTC): HUD speed 1 km/h at T+2, 12 km/h at T+3, 37 km/h at T+4.5; matches [SX-TL] "Liftoff 00:00:02" | [WEB], [S] [SX-TL]; UTC [D] |
| Mission duration | 1 h 05 min 40 s | [S] [WP] |

## 2. Ascent (booster + ship stacked), HUD pairs
| T+ | Speed km/h | Alt km | Note | Tag |
|---|---|---|---|---|
| 0:12 | 187 | 0 | | [WEB] |
| 0:22 | 376 | 1 | | [WEB] |
| 0:32 | 581 | 2 | | [WEB] |
| 0:42 | 800 | 4 | | [WEB] |
| 0:52 | 988 | 6 | | [WEB] |
| 1:02 | 1,160 | 9 | [SX-TL] Max-Q 00:01:02 | [WEB] |
| 1:07 | 1,266 | 11 | HUD caption "MAXQ" shown T+1:06–1:08 | [WEB] |
| 1:17 | 1,520 | 14 | | [WEB] |
| 1:32 | 2,025 | 21 | | [WEB] |
| 1:47 | 2,688 | 29 | | [WEB] |
| 2:02 | 3,458 | 39 | | [WEB] |
| 2:17 | 4,273 | 50 | | [WEB] |
| 2:27 | 4,833 | 58 | | [WEB] |
| 2:33 | 5,181 | 62 | last frame with all 33 lit | [WEB] |
| 2:35 | **5,273** | 64 | MECO, peak booster speed (1,465 m/s) | [WEB]; m/s [D] |
- Max-Q [!]: [SX-TL] **T+1:02** (use for narration) vs webcast caption at T+1:06–1:08.

## 3. MECO and hot staging
| Event | Value | Tag |
|---|---|---|
| Outer 20 off | T+2:34 (outer ring going dark) | [WEB] |
| Middle 10 off | T+2:35 → **3 centre engines only** from T+2:36 | [WEB] |
| MECO | [!] [SX-TL] **2:35**, [WEB] 2:34–2:35, [EA] pre-flight 2:33, [TSB] 2:34 → use 2:35 | [!] |
| Hot staging | [SX-TL] **2:40** "Starship engine ignition and stage separation"; ship telemetry block appears on the HUD at T+2:45–2:46 with full tanks; HUD caption "STAGE SEPARATION" T+2:46–2:49 | [S] [SX-TL]; [WEB] |
| Booster during staging | 3 centre engines running T+2:36 → 2:44 (holding the stack, cushioning the ship plumes in the vented ring); speed sags 5,273 → 5,173 km/h, alt 64 → 70 km | [WEB] |
| Separation state | ~5,180 km/h (1,440 m/s), ~69–70 km | [WEB]; [S] [WP] "about 69 km" |
| Ship at T+2:47 | 5,300 km/h, 73 km (6 Raptors) | [WEB] |

## 4. Booster B12: boostback, coast, return
| T+ | Speed km/h | Alt km | Engines / note | Tag |
|---|---|---|---|---|
| 2:45 | 5,166 | 71 | **boostback start, 13 engines** (icon 3 → 13 between 2:44 and 2:45); [SX-TL] 2:45 | [WEB], [S] |
| 2:52 | 4,836 | 76 | 13 | [WEB] |
| 3:02 | 3,326 | 82 | 13 | [WEB] |
| 3:12 | 1,864 | 87 | 13 | [WEB] |
| 3:22 | **1,206** | 91 | speed minimum (horizontal velocity reversing) | [WEB] |
| 3:30 | 1,668 | 93 | last frame with 13 | [WEB] |
| 3:31–3:40 | 1,732 → 1,883 | 93–95 | **3 engines** (trim) | [WEB] |
| 3:41 | 1,900 | 95 | **boostback shutdown** (all dark); [SX-TL] 3:41; tower "go for catch" around here ([TSB]) | [WEB], [S] [SX-TL], [E] [TSB] |
| 3:43 | | | hot-stage ring jettison | [S] [SX-TL] |
| 3:47–4:02 | 1,867–1,871 | **96** | apogee ~96 km | [WEB]; [S] secondary "apogee of 96 km" |
| 4:32 | 2,260 | 89 | falling | [WEB] |
| 5:02 | 2,966 | 74 | | [WEB] |
| 5:32 | 3,819 | 51 | | [WEB] |
| 5:56 | **4,395** | 26 | peak descent speed (1,221 m/s) | [WEB]; [D] |
| 6:04 | 4,056 | 17 | air braking (grid fins) | [WEB] |
| 6:12 | 2,856 | 10 | | [WEB] |
| 6:20 | 1,856 | 5 | | [WEB] |
| 6:29 | 1,281 | 2 | | [WEB] |
- Boostback burn: 13 engines ≈ 45 s + 3 engines ≈ 10 s; total **~56 s** (2:45 → 3:41) [D].
- [!] [SX-TL] "Booster supersonic/transonic 6:08" vs HUD: 3,669 km/h at 14 km at 6:07 (≈ Mach 3.4); the booster only falls to ~Mach 1 (1,242 km/h at ~1 km, a ≈ 336 m/s) at **6:30** [D]. Do not show "transonic 6:08".

## 5. Booster landing burn and catch
| T+ | Speed km/h | Alt km | Engines / view | Tag |
|---|---|---|---|---|
| 6:30 | 1,242 | 1 | **landing burn start, 13 engines** (icon ramping); [SX-TL] 6:30; [NSF-F5] "once at 1 km or so the 13 center engines started" | [WEB], [S] |
| 6:31 | 1,158 | 1 | 13 | [WEB] |
| 6:32 | 1,020 | 1 | 13 | [WEB] |
| 6:33 | 842 | 0 | 13 | [WEB] |
| 6:34 | 652 | 0 | 13; fire visible at the engine section | [WEB] |
| 6:35 | 472 | 0 | 13 | [WEB] |
| 6:36 | 294 | 0 | last frame with 13 | [WEB] |
| 6:37 | 230 | 0 | **3 centre engines** from here | [WEB] |
| 6:40 | 183 | 0 | 3 | [WEB] |
| 6:43 | 136 | 0 | 3; booster tilted, diverting sideways toward the tower | [WEB] |
| 6:46 | 85 | 0 | 3 | [WEB] |
| 6:48 | 55 | 0 | 3; booster now beside the tower, top level with the open arms | [WEB] |
| 6:50 | 27 | 0 | 3; vertical, between the arms | [WEB] |
| 6:52 | 9 | 0 | 3 | [WEB] |
| 6:53 | 9 | 0 | 3 (last lit frame) | [WEB] |
| 6:54 | 2 | 0 | **engines off on the HUD**; [SX-TL] "landing burn shutdown and catch 00:06:54" | [WEB], [S] |
| 6:56 | 0 | 0 | HUD speed 0 from here | [WEB] |
| Booster "landing" time | **12:31:56 UTC** ([WP] infobox) = T+6:56 if T0 = 12:25:00 | [S] [WP]; [D] |
- 13-engine phase: 1,242 → 294 km/h in 6 s = −263 m/s → mean deceleration **≈ 44 m/s² (4.5 g)** net; thrust acceleration ≈ 54 m/s² (5.5 g) adding gravity on a near-vertical path [D]. Secondary "peaked at approximately 5.5 g" [E] (Medium/aeroz) agrees.
- 3-engine phase: 230 → 9 km/h in 16 s (6:37 → 6:53) = **≈ 3.8 m/s²** net [D].
- Speed at capture: **~9 km/h (2.5 m/s) → 2 km/h (0.6 m/s)** in the last second of the burn (HUD 6:52–6:54) [WEB].
- Arms: OLIT-1 arms were open and waiting; the booster translated in (6:43–6:50), descended between them, and the arms **closed around the booster during the final ~2–4 s of descent, before engine shutdown** ([WP] "The arms then closed around the booster before the engines shut down"; [NSF-F5] "The arms bounced on the booster as it made its final descent into the waiting arms of the tower, which fully closed in. The lifting pins then landed on the landing rails"). Exact arm-close time not readable on the webcast angles [S]/[E].
- Settle/slide on the rails after pin contact: **not published**; the tower-top camera (T+6:59 → 7:07) shows the booster top nearly static [WEB]. Use a small damper settle (~0.3–0.5 m, ~1 s) [M].
- Visible plume: the 3 engines' flame is still visible on the long shot until ~T+6:57 (HUD icon off at 6:54): shutdown transient/burning residuals [WEB].
- Anomalies: during the landing burn a cover near single-point-failure valves ripped off (no damage) [S] [NSF-F5] (excerpt); small fire at the engine section after the catch [E] [TSB]; leaked review audio: B12 was **one second** from triggering an abort away from the tower (a misconfigured spin-gas ramp) [S] [TC].
- Catch decision: "thousands of distinct vehicle and pad criteria" had to be met; flight director's manual call [S] (SpaceX via search excerpts).
- Post-catch: booster hung in the arms by its two pins; tower-top camera shows the open forward dome (hot-stage ring gone) [WEB]. Detanking, venting and lowering onto the OLM: **times not found**.

## 6. Ship S30: ascent to SECO
| T+ | Speed km/h | Alt km | Note | Tag |
|---|---|---|---|---|
| 3:02 | 5,574 | 83 | 6 engines | [WEB] |
| 3:32 | 6,281 | 94 | | [WEB] |
| 4:02 | 7,189 | 115 | | [WEB] |
| 4:32 | 8,299 | 126 | | [WEB] |
| 5:02 | 9,630 | 134 | | [WEB] |
| 5:32 | 11,199 | 140 | | [WEB] |
| 6:02 | 13,069 | 143 | | [WEB] |
| 6:32 | 15,313 | 144 | | [WEB] |
| 7:02 | 18,080 | 144 | | [WEB] |
| 7:32 | 21,543 | 145 | | [WEB] |
| 7:58 | 24,770 | 146 | last frame with all 6 | [WEB] |
| 7:59 | 24,861 | 147 | **3 RVacs off** (3 SL continue) | [WEB] |
| 8:26 | 26,427 | 149 | 3 SL lit | [WEB] |
| 8:27 | 26,486 | 149 | 1 SL still lit | [WEB] |
| 8:28 | **26,501** | 150 | **SECO** ([SX-TL] 8:27); 7,362 m/s | [WEB], [S]; [D] |
| 8:29–8:34 | 26,502 → 26,500 | 150 | coast | [WEB] |

## 7. Coast (suborbital, no burns)
| Item | Value | Tag |
|---|---|---|
| Trajectory | **−15 × 212 km × 26.2°** (perigee below the surface) | [S] [JSR], [WP]; [!] table apogee 213 km [JSR] |
| HUD samples | 9:50 26,464 / 159; 12:50 26,379 / 178; 15:50 26,308 / 194; 18:50 26,258 / 205; 21:50 26,229 / 211 | [WEB] |
| Apogee | **212 km** at ~T+23:20–24:50 (HUD 212 km, speed minimum 26,223 km/h) | [WEB], [S] [WP] |
| Descent | 27:50 26,240 / 208; 30:50 26,279 / 199; 33:50 26,339 / 186; 36:50 26,419 / 169; 39:50 26,514 / 148; 42:50 26,622 / 124; 44:20 26,677 / 112 | [WEB] |
| Telemetry | via Starlink ("POWERED BY STARLINK" on the onboard feed) | [WEB] |

## 8. Ship entry, flip, splashdown
| T+ | Speed km/h | Alt km | Note | Tag |
|---|---|---|---|---|
| 45:45 | 26,728 | **100** | Kármán line, entry interface (my definition) | [WEB] |
| 46:25 | 26,748 | 95 | first pink plasma glow on cameras | [WEB] |
| 47:05 | **26,755** | 89 | peak speed (7,432 m/s) | [WEB]; [D] |
| 48:03 | ~26,690 | ~81 | [SX-TL] "Starship atmospheric reentry 00:48:03" | [S]; HUD interpolated [D] |
| 49:05 | 26,390 | 74 | | [WEB] |
| 50:05 | 25,602 | 70 | | [WEB] |
| 50:25–53:25 | 25,252 → 22,587 | **69** | long level plateau at 69 km (lift-supported glide) | [WEB] |
| 54:25 | 21,710 | 66 | | [WEB] |
| 56:05 | 19,196 | 59 | | [WEB] |
| 58:05 | 15,228 | 55 | flap-edge burn-through seen ~58:38 ([TSB]) | [WEB]; [E] |
| 59:05 | 12,756 | 50 | | [WEB] |
| 1:00:05 | 9,803 | 46 | | [WEB] |
| 1:01:05 | 6,634 | 40 | | [WEB] |
| 1:02:05 | 3,384 | 32 | | [WEB] |
| 1:02:45 | 1,485 | 24 | | [WEB] |
| 1:03:05 | 980 | 20 | | [WEB] |
| 1:03:45 | 631 | 12 | [SX-TL] subsonic 1:03:43 | [WEB], [S] |
| 1:04:00 | 553 | 10 | belly-flop | [WEB] |
| 1:04:30 | 444 | 6 | | [WEB] |
| 1:05:00 | 370 | 2 | | [WEB] |
| 1:05:20 | 335 | 0 | terminal belly-flop speed ~93 m/s | [WEB]; [D] |
| 1:05:23–24 | 332 → 338 | 0 | **flip + landing-burn ignition** seen on the aft camera; HUD attitude icon swings to vertical | [WEB] |
| 1:05:26 | 313 | 0 | burn | [WEB] |
| 1:05:29 | 190 | 0 | | [WEB] |
| 1:05:31 | 115 | 0 | | [WEB] |
| 1:05:33 | 56 | 0 | buoy camera: ship vertical over the water | [WEB] |
| 1:05:36 | 52 | 0 | | [WEB] |
| 1:05:40 | 43 | 0 | | [WEB] |
| 1:05:41 | 22 | 0 | | [WEB] |
| 1:05:42 | 8 | 0 | **water contact** | [WEB] |
| Splashdown | **13:30:40 UTC**, T+1:05:40, Indian Ocean (west of Australia), near a pre-positioned camera buoy, "high accuracy" | [S] [WP], [SX-TL]; [D] T+ |
| After | tipped over; fireball **~16 s** after water contact (transfer tube likely snapped, LOX/CH4 mixed) | [S] [JSR], [WP]; cause [E] [NSF-F5] excerpt |
- Max-heating window: SpaceX gives no "peak heating" time. Plasma from T+46:25 [WEB]; highest speed T+47:05 at 89 km; the 69 km plateau T+50–53 is where speed × density are high: peak heating ≈ **T+50–55 min, 69–63 km** [E] (no source; physics estimate).
- Peak deceleration: speed loss per minute 2,472 km/h (58:05→59:05), 2,953 (→1:00:05), 3,169 (→1:01:05), 3,250 (→1:02:05) → **≈ 15 m/s² ≈ 1.5 g at T+1:01–1:02, 40–32 km** [D].
- Transonic [!]: [SX-TL] 1:02:34; Mach 1 (a ≈ 298 m/s ≈ 1,073 km/h near 22 km) is crossed at ≈ **T+1:02:55** on the HUD [D]. Keep SpaceX's 1:02:34 label only as "transonic region".
- Landing burn [!]: [SX-TL] flip 1:05:15, burn 1:05:20, splash 1:05:40; webcast shows ignition/flip at **1:05:23–24**, braking 334 → 56 km/h by 1:05:33 (≈ 9.6 m/s² net), water at ~1:05:41–42. Use SpaceX times for labels, webcast profile for motion.
- Landing-burn engines: the 3 sea-level Raptors ([TSB] "three engines"; the HUD ship icon did not update during the burn) [E].
- Speeds "352 km/h at 1 km, T+1:05:10" in [TSB] ≈ HUD 351 km/h at 1:05:10 ✓.

## 9. Sky and light
| Item | Value | Tag |
|---|---|---|
| Starbase at T0 12:25:00 UTC (07:25 CDT) | Sun **−1.24°** (geometric) / **az 98.4°** (just south of east, over the Gulf): pre-sunrise, sky orange on the eastern horizon | [D] [SUN] |
| Civil dawn | 12:03:40 UTC (Sun −6°) | [D] [SUN] |
| Sunrise (upper limb, −0.833°) | **12:26:50 UTC** (07:26:50 CDT), az 98.6°: about 1 min 50 s after liftoff | [D] [SUN] |
| At the catch (12:31:56 UTC) | Sun **+0.30° geometric, +0.74° apparent**, az 99.1°: the Sun is on the sea horizon behind the tower in the webcast frames | [D] [SUN]; matches [WEB] |
| Solar declination / eq. of time | −8.07° / +13.9 min | [D] [SUN] |
| Weather | not reported in any source read. Webcast: light winds (low smoke drift), thin scattered low cumulus, calm sea, HUD "WEATHER" go | [E] [WEB] |
| Ship splashdown | local **night** ("nighttime splashdown"); site coordinates unpublished, so Sun/Moon angles cannot be derived | [S] Space.com splashdown story; [!] coordinates unknown |
| Ship on-orbit light | cameras show the ship in sunlight over Earth for most of the coast, then entry over night side | [WEB] |

## 10. Key numbers for the film (all from the rows above)
Liftoff T+2 s; MECO 2:35 at 5,273 km/h / 64 km; hot staging 2:40; boostback 2:45–3:41 (13 → 3 engines); booster apogee 96 km; peak fall speed 4,395 km/h; landing burn 6:30 at ~1 km, 1,242 km/h, 13 engines for 6 s then 3; caught T+6:54 at < 10 km/h; ship SECO 8:28 at 26,501 km/h / 150 km; apogee 212 km; peak 26,755 km/h at 89 km; splashdown 1:05:40.

## Unknown (do not invent)
Launch time to the second (12:25:00 is the published minute); exact arm-closing start/end times and closing speed; pin-to-rail slide distance and damper stroke; booster mass at catch and propellant left; detanking and set-down times after the catch; ship landing-burn exact ignition (SpaceX 1:05:20 vs webcast ~1:05:23); splashdown coordinates and local Sun/Moon; peak-heating time and temperature; any weather observations.
