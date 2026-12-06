# LUNA 16 (Ye-8-5 No. 406), MISSION TIMELINE & PHYSICS FACTS (teardown page + 80–90 s film)

Research date 06/12/2026. Hardware (sizes, KTDU-417 thrusts, drill, capsule build) lives in `scripts/crafts/LUNA16-FACTS.md` and is not repeated here.
Tags: **[S]** sourced (read this session, key given), **[D]** derived (my arithmetic or JPL Horizons, method shown), **[E]** estimate or secondary/uncited source, **[M]** MODEL (no source; a modelling choice, never shown on screen as fact), **[!]** sources conflict (values listed, the one to use in bold).
Time: UT = UTC. MSK in Sep 1970 = **UT+3** (the USSR had no summer time until 1981), so the ru.wikipedia times (from the Academy of Sciences 1970 report) are MSK. LOI = lunar orbit insertion, TD = touchdown.

## Sources (short keys)
| Key | Source |
|---|---|
| [SID] | A. Siddiqi, *Beyond Earth*, NASA SP-2018-4041, entry 120 "Luna 16", pp. 94–96 (PDF text read): https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf |
| [NSSDC] | NASA NSSDCA "Luna 16" 1970-072A (Wayback copy read; live site timed out): https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1970-072A |
| [RUWP] | ru.wikipedia "Луна-16" (raw text read); timeline cites АН СССР 1970 (the Academy's flight report): https://ru.wikipedia.org/wiki/Луна-16 |
| [ZR] | znanierussia "Луна-16" (descent sequence with altitudes, MSK times, 315 g): https://znanierussia.ru/articles/Луна-16 . Uncited encyclopedia text, so [E] unless another source agrees |
| [DEM] | A. LePage, "Luna 16: The First Robotic Sample Return", Drew Ex Machina, 12/09/2020 (cites Harvey 2007, Huntress & Marov 2011, Johnson 1979, Siddiqi 2003): https://www.drewexmachina.com/2020/09/12/luna-16-the-first-robotic-sample-return/ |
| [OF] | Orbital Focus, Luna 16 diary (UT): https://www.orbitalfocus.uk/Diaries/Luna/Luna16.php |
| [ENWP] | en.wikipedia "Luna 16" (drill 06:03 cites Wilson, *Solar System Log* 1987): https://en.wikipedia.org/wiki/Luna_16 |
| [HZ] | JPL Horizons API, queried 06/12/2026: Sun and Earth seen from a site at 0.5137° S, 56.3638° E (Moon, geodetic, h = 0); sub-solar/sub-Earth points of the Moon (east-positive longitudes) |
| Not reached | mentallandscape.com (Mitchell) and epizodsspace (Alekseev & Lebedev, *За лунным камнем*, 1972): no answer. DTIC AD0714428 (1970 translation): 403. Huntress & Marov and Harvey were only seen through [DEM]. RussianSpaceWeb has no Luna 16 page (404). |

## 1. Launch → Moon
| Event | Value | Tag |
|---|---|---|
| Launch | **12 Sep 1970, 13:25:52 UT**, Proton-K + Blok D (8K82K No. 248-01 + 11S824 No. 203L), Baikonur **Site 81/23** | [S] [SID]; [RUWP], [DEM] 13:25:53 (1 s rounding) |
| Parking orbit | 185 × 241 km, 51.5° | [S] [OF], [DEM] |
| TLI (Blok D 2nd burn) | **14:34 UT** (~70 min coast) | [S] [OF]; "after a 70-min coast" [DEM] |
| Midcourse correction | **13 Sep 1970**, KTDU-417 fired **6.4 s**; only one (2nd cancelled) | [S] [RUWP] (АН СССР), [DEM], [SID] "one"; [!] [ZR] says 14 Sep → use 13 Sep |
| Midcourse Δv | not published. ≤ ~21 m/s: 1,920 kgf full thrust / ~5,600 kg × 6.4 s | [D] upper bound (throttle setting unknown) |
| Coast | ~107 h launch → LOI | [S] [DEM]; [D] 13:25 12 Sep → 23:38 16 Sep = 106.2 h |

## 2. Lunar orbit
| Event | Value | Tag |
|---|---|---|
| LOI | **16 Sep 1970, 23:38:14 UT** (= 17 Sep 02:38:14 MSK, hence "17 Sep" everywhere); burn **236 s** | [S] [OF] 23:38 UT, [RUWP] 2:38 MSK; s and 236 s from [ZR] [E]; [!] [DEM] "about 01:52 GMT 17 Sep" → use 23:38 UT (two sources agree) |
| LOI Δv | ~0.8–0.9 km/s (arrival ~2.4 km/s at 110 km periselene → 1.63 km/s circular) | [E] (no source; v∞ assumed ~0.8 km/s) |
| Initial orbit | **102.6 × 118.6 km, 70°, period 1 h 58 min 53 s** | [S] [SID] "118.6 × 102.6", [ZR] period; [D] Kepler check 118.8 min ✓ (GM 4,902.8, R 1,737.4 km). [RUWP] "110 km, 119 min", [NSSDC] "circular 111 km" = rounded |
| Gravity study | lunar gravity field mapped from this orbit | [S] [NSSDC] |
| Change 1 | **18 Sep**: perilune lowered, orbit **15.1 × 110 km**, 70°; Δv **−20 m/s** | [S] [DEM] 20 m/s, [OF]; [D] Hohmann check 21.6 m/s ✓ |
| Change 2 | **19 Sep**: apolune 106 km, plane turned to **71°** → **15.1 × 106 km, 71°**, period 114.0 min [D] | [S] [OF], [NSSDC] 15.1 km, [RUWP] "plane rotated"; [!] [DEM] puts both on 18 Sep; [ZR] 20.8 then 11.86 km → use 15.1 × 106 (3 sources) |
| Perilune location | not published. Burn starts "close to perilune" at 13.28 km; 250 km ground track from burn start to TD → perilune ≈ 250 km uprange (north or south along the 71° track) of the site | [S] [SID] 13.28 km; [ZR] 250 km [E]; placement [M] |
| Speed at perilune | 1.694 km/s (15.1 × 106 km); 1.695 km/s at 13.28 km | [D] vis-viva |
| Last pass | 03:06 UT computer takes over; 03:41–04:31 UT behind the Moon (LOS) | [S] [OF] |

## 3. Descent, 20 Sep 1970 (≈ 6 min)
| Step | Value | Tag |
|---|---|---|
| Braking burn start | **05:12 UT**, at **13.28 km**, KTDU-417 main chamber, guidance DA-018 Doppler + Vega radar altimeter | [S] [SID] (altitude, sensors), [OF], [DEM], [ENWP] (time) |
| Braking burn | **~270 s**, kills ~1.7 km/s horizontal; ~¾ of propellant | [S] [SID] 270 s; [DEM] 1,700 m/s and ¾ |
| Cut-off 1 | at **2.45 km** altitude → free fall **43 s** | [S] [SID] 2.45 km; [ZR] 43 s [E] |
| Re-ignition | at **600 m**, throttled main engine, thrust set from altitude + vertical/horizontal speed | [S] [SID], [ZR] |
| Speed at 600 m | [!] [SID] "700 m/s" (impossible), [DEM] 215 m/s, **[D] ≈ 78 m/s** from 2.45 km → 0.6 km in 43 s at g 1.62 (start 8 m/s down). Use **~78 m/s**: the only value consistent with [SID]'s own altitudes and [ZR]'s 43 s. Needs ~1,360 kgf to stop by 20 m (inside the throttle range) | [D] |
| Main engine cut | **20 m**, ~2–2.5 m/s | [S] [SID], [NSSDC], [RUWP] 2.5 m/s |
| Verniers (2 low-thrust) | 20 m → **2 m**; cut by the **gamma-ray altimeter** at ~2 m, < 2.4 m/s, then free fall | [S] [NSSDC] 2 m / 2.4 m/s; gamma trigger [ZR] [E] |
| Touchdown | **05:18 UT** (08:18 MSK), ~280 h after launch | [S] [SID], [RUWP], [NSSDC] |
| TD speed | [!] [SID] "9 km/h" (= 2.5 m/s); [DEM], [ZR] **4.8 m/s** vertical; [D] free fall from 2 m at 2.4 m/s → 3.5 m/s. Use **~3.5 m/s** in the sim (matches [NSSDC] cut-off physics); quote "under 5 m/s" on screen | [!] |
| Site | **0.5137° S, 56.3638° E** (LRO 2009–10); announced 1970: 0°41′ S, 56°18′ E; 1.5 km from aim; NE Mare Fecunditatis, ~100 km W of Webb | [S] [SID], [NSSDC], [RUWP] |
| Landed mass | 1,880 kg | [S] [SID], [NSSDC] |
| Descent timing | 270 + 43 s to 600 m; ~15 s to 20 m, ~10 s on verniers → TD ≈ 05:17:40 (rounded "05:18") | [D] (≈ [SID] "roughly 6 minutes") |

## 4. On the surface: light and sky (renderer)
| Item | At TD 20 Sep 05:18 UT | At liftoff 21 Sep 07:43 UT | Tag |
|---|---|---|---|
| Sun elevation / azimuth | **−22.5°** / 269° (below W horizon) | **−35.9°** / 269° | [D] [HZ] |
| Sub-solar point | 56.03° W, 0.69° S | 69.44° W, 0.72° S | [D] [HZ] |
| Local solar time | ≈ 19:30 (hour angle 112°): **lunar night** | ≈ 20:25 | [D] |
| Sunset at site | 18 Sep ≈ 09:00 UT (centre), elev. falls 0.507°/h → **~44 h before TD**; [!] [NSSDC] "about 60 hours" → use 44 h ([HZ]) | [D] [HZ] |
| Earth elevation / azimuth | **40.8° / 261.4°** (WSW, az from N clockwise) | 40.9° / 261.7° | [D] [HZ] |
| Earth phase from site | **28 % lit** (phase angle 116°, waxing crescent) | 39 % (103°) | [D] [HZ] |
| Earth distance | 379,700 km (apparent Ø ≈ 1.92°) | 386,500 km | [D] [HZ] |
| Sub-Earth point (libration) | 7.65° E, 6.79° S | 7.68° E, 6.62° S | [D] [HZ] |
| Scene light | no sunlight: the site is lit only by earthshine (28 % Earth) + the lander's lamps; first landing in the dark | [S] [NSSDC] "first landing made in the dark"; [SID] "poor lighting" |

## 5. Drilling and sample
| Item | Value | Tag |
|---|---|---|
| Start | [!] **06:03 UT** [SID], [ENWP] (Wilson 1987) vs 06:30 UT [OF] → use 06:03 (primary + Wilson) | [S] |
| Duration | **7 min**, under ground control | [S] [SID], [OF], [RUWP] |
| Depth / stop | **35 cm**, stopped by hard rock or large fragments ("reached a stop"); drilled with no azimuth turn | [S] [SID], [NSSDC]; azimuth [ZR] [E] |
| Rate | ≈ 5 cm/min average | [D] 35 cm / 7 min |
| Transfer | drill withdrawn, arm swung the core up in an arc over the top into the capsule's container, which was sealed; some soil fell out | [S] [SID], [RUWP] |
| Sample mass | [!] **101 g** [SID], [NSSDC], [RUWP] vs 105 g (Kosmonavtika, walkinspace.ru) → use 101 g | [S] |
| Material | dark grey loose regolith, mature mare soil, basalt like Apollo 12; fused soil + glass | [S] [SID] |
| Surface stay | **26 h 25 min**; lower stage kept sending temperature/radiation data | [S] [NSSDC]; [D] 05:18 → 07:43 ✓ |

## 6. Ascent and return
| Event | Value | Tag |
|---|---|---|
| Liftoff | **21 Sep 1970, 07:43:21 UT** (10:43:21 MSK), by ground command | [S] [SID], [RUWP], [ZR] |
| Ascent stage mass | [!] **512 kg** [SID], [RUWP] vs 520 kg [NSSDC] ("245 kg propellant"; [DEM] calls 520 the design limit) → use 512 | [S] |
| Engine | S5.61 (KRD-61), single firing, 1,917 kgf, 42 kg, burn **~53 s** ([SID]: guaranteed 60 s) | [S] [SID], [NSSDC] 53 s |
| Cut-off speed | **2.708 km/s**, straight up the local vertical | [S] [RUWP] (АН СССР); ~2.7 [SID]-era sources, [ZR] |
| Why no guidance | site chosen where the start of the return path = local vertical; no orbit, no corrections | [S] [RUWP], [SID], [NSSDC] |
| Escape check | lunar surface escape 2.376 km/s < 2.708 ✓ | [D] |
| Note | [NSSDC] 520 kg / 245 kg prop / Isp 313 s gives only ~1.96 km/s by the rocket equation: those numbers do not close; do not show them together | [D] |
| Capsule separation | **24 Sep 01:50 UT** (04:50 MSK), ~48,000–50,000 km from Earth | [S] [RUWP], [OF]; distance [DEM] 48k, [OF] 50k; [!] [ZR] "~8 h before entry" → use 01:50 |
| Entry interface | **05:10 UT** (08:10 MSK), **10.95 km/s**, ballistic | [S] [RUWP], [OF] time; [SID] speed |
| Peak load | [!] **350 g** [SID], [DEM] vs 315 g [ZR] → use 350 | [S] |
| Flight Moon → entry | 69 h 27 min | [D] 07:43:21 21 Sep → 05:10 24 Sep |
| Parachutes | top cover off, drogue at **14.5 km**, drogue off + main at **11 km**; radio beacon heard 12 min before landing (≈ 05:14 UT, = [OF] chute 05:14); helicopter watched the descent | [S] [RUWP], [DEM], [OF] |
| Landing | **05:26 UT** 24 Sep (08:26 MSK); [!] [NSSDC], [DEM] "03:26 UT" (2 h slip) and [ENWP] 05:25 → use 05:26 | [S] [SID], [RUWP], [OF] |
| Place | ~80 km SE of Dzhezkazgan, Kazakh SSR; 30 km from aim centre | [S] [SID], [DEM] (30 km) |
| Coordinates | ≈ 47.27° N, 68.46° E (80 km at 135° from Dzhezkazgan 47.78° N, 67.71° E); local time ~10:26, daylight | [D] (no published fix) |

## 7. Masses (mission view)
| Item | Value | Tag |
|---|---|---|
| Launch (spacecraft) | [!] **5,725 kg** [SID]; 5,727 [DEM], Kosmonavtika; 5,600 [NSSDC] facts/[RUWP] infobox → use 5,725 | [S] |
| On the Moon | 1,880 kg | [S] |
| Ascent stage | 512 kg (see §6) | [S] |
| Capsule | [!] 34 kg [SID] / 35 [RUWP], [DEM] / 36 [ZR] / 39 [NSSDC]; Ø 0.50 m → use **35 kg** (median, two sources) | [S] |
| Sample | 101 g | [S] |

## Unknown (do not invent)
Midcourse and LOI Δv (only bounds/estimates above); perilune lat/long; descent pitch profile; exact drill end time and sample-transfer duration; capsule landing coordinates; TV images from the surface (Bochum claim unconfirmed [NSSDC]).
