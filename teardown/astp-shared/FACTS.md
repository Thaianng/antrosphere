# Apollo–Soyuz (ASTP, July 1975): mission timeline, operations and ground track

Hardware numbers (Soyuz 7K-TM, APAS-75, DM sizes and masses) are **not** repeated here. See `scripts/crafts/ASTP-FACTS.md`.
Tags: **[S]** sourced, **[D]** derived (arithmetic shown), **[E]** estimate.
All times are UTC (G.m.t.). The GET in MER is **Soyuz elapsed time from 15 Jul 12:20:00**. SP-4209 times are CDT, so add 5 h for UTC.

## Sources
- **[MER]** JSC-10607 *Apollo Soyuz Mission Evaluation Report* (Dec 1975), NTRS 19760023154 (PDF read). The primary "as flown" source.
- **[5D]** JSC-09835 *Apollo Soyuz Mission 5-Day Report* (Aug 1975), NTRS 19760006056. Preliminary values.
- **[PK]** NASA ASTP press kit (July 1975). Gives **planned** times in EDT (add 4 h for UTC). https://www.nasa.gov/wp-content/uploads/static/history/astp/documents/astp%20press%20kit%20(us).pdf
- **[SP]** Ezell & Ezell, *The Partnership*, NASA SP-4209, ch. XI (PDF https://www.nasa.gov/wp-content/uploads/2023/04/sp-4209.pdf).
- **[SW]** W.L. Swan, "Apollo-Soyuz Test Project Docking System", 10th Aerospace Mech. Symp., JPL TM 33-777, NTRS 19760021187.
- **[SY]** V.S. Syromyatnikov, "Docking system of androgynous and peripheral type", NTRS 19730010142.
- **[IZ]** IZMIRAN, "Эксперимент «Искусственное солнечное затмение»" (after R.A. Gulyaev, *Zemlya i Vselennaya* 2002 no. 3), https://www.izmiran.ru/soyuz-apollo.pdf
- **[GI]** Giuli et al., "Artificial solar eclipse experiment MA-148" (NTRS 19760015992, abstract only; no PDF online).
- **[WP]** Wikipedia "Apollo–Soyuz" (secondary; used only to flag conflicts).
- **[GT]** My own ground-track reconstruction (see the last section). It is an [E] method, but it is checked against three independent anchors.

## 1. Launches and orbit
| item | value | tag |
|---|---|---|
| Soyuz 19 launch | **15 Jul 1975 12:20:00**, Baikonur | S [MER] |
| Soyuz insertion orbit | 221.5 × 186.3 km, incl. 0.90 rad (51.8°) | S [MER] |
| Soyuz manoeuvres | 3.1 m/s at GET 5:31:40 (rev 4); circularisation 11.6 m/s at 24:23:35 (16 Jul 12:43:35), giving **223.0 × 222.2 km** | S [MER] |
| Soyuz cabin pressure lowered to 500 mm Hg | 16 Jul, after the ~28 h TV session ("in preparation for the docking") | S [SP]; hour E (~16 Jul 16–20 UTC) |
| Apollo (Saturn IB SA-210, LC-39B) launch | **15 Jul 19:50:00.6** (range zero 19:50:00), i.e. Soyuz GET 7:30:00.6 | S [MER] |
| Apollo insertion | 19:59:56, 168.2 × 148.9 km, i = 0.904 rad, period 87.7 min | S [MER Tab. 3-I] |
| CSM/S-IVB separation; DM extraction | about 1 h 14 min after liftoff; extraction on rev 2 (probe removal hindered by a misrouted pyro cable, fixed on 16 Jul) | S [MER, SP] |
| orbit after first docking | **223.5 × 222.8 km**; at first undocking 220.9 × 219.1 km | S [MER] |
| inclination | **51.8°** | S [MER, PK] |
| period | **88.96 min** (a = 6378.14 + 223.15 = 6601.3 km; T = 2π√(a³/μ)) | D |
| period, other values | 88.91 min [WP]; Soyuz's first orbit 88.6 min [SP] | S |
| docking on | Soyuz rev 36, Apollo rev 29 | S [PK plan; MER confirms rev 36] |

## 2. Rendezvous and first docking (17 Jul)
| item | value | tag |
|---|---|---|
| TPI | GET 50:54 planned [PK]. Line of sight 27°, Apollo trailing by 35 km, ΔH 18.5 km | S [PK] |
| final approach | Apollo flew around over Soyuz and stationkept. Soyuz rolled 60° to the docking attitude. Both crews closed their hatches (Soyuz crew in the descent module) | S [SP] |
| **contact + capture** | **16:09:09** (GET 51:49:09), about 6 min ahead of the plan (16:15) | S [MER] |
| active vehicle | **Apollo**: DM APAS guide ring extended, Soyuz passive. Apollo was the manoeuvring vehicle for both dockings | S [MER 4.1.1] |
| closing speed at contact | **≈0.25 m/s** (Stafford estimated "somewhat in excess of 0.1"). Lateral miss ≈ **82 mm**, essentially no angular error | S [MER] |
| planned contact speed | not found as a number; [SY]: impact speeds "several hundred mm/s" by design | — |
| guide ring retraction | manually started, auto-stopped **35 s** later; retraction complete at **16:11:51** (GET 51:51:51) | S [MER] |
| structural latches (8 hooks) | manually started, closed in **8 s**, motor auto-off. **Hard dock ≈ 16:12** | S duration [MER] / D time |
| Soyuz attitude control | switched off automatically at capture, off for the whole docked phase. The Apollo docked DAP held the stack | S [MER] |
| where (capture) | about **45.2°N, 9.8°W**, Atlantic off NW Spain/Portugal, heading NE. Retraction finished over NE France/Belgium (**≈49.6°N, 4.3°E**) | E [GT] |
| plan said | "over Germany"/"over Europe" at 12:15 EDT = 16:15 UTC | S [PK] |
| day or night | **daylight**. Orbital sunrise ≈15:31:30, so docking was ~38 min into the day | E [GT] |
| radio call | Leonov: "We have capture… Soyuz and Apollo are shaking hands now." Stafford: "Tell Professor Bushuyev it was a soft docking." | S [SP] |

## 3. APAS-75 sequence (numbers only; hardware is in ASTP-FACTS.md)
| step | value | tag |
|---|---|---|
| 1 extend the guide ring (active side) | by springs inside the 6 attenuators (US). The passive ring is drawn down below body-latch reach | S [SW] |
| guide-ring stroke | **not found in any source**. [SY]: drive stroke "several hundreds of millimetres", drive speed "several mm/s" | S qualitative / value stays M (0.30 m) |
| 2 contact, capture = "soft dock" | 3 capture latches (2 hooks each) on the active ring grip 3 body latches. 600 kg load per hook | S [SW] |
| 3 attenuate | 6 hydraulic attenuators in pairs under each guide (US). Soviet unit: electromechanical | S [SW, ASTP-FACTS] |
| 4 retract | drum-and-cable drive, 1950 kg pull; **35 s** on the first docking | S [SW, MER] |
| 5 align | pin and socket on each structural ring in the last part of retraction | S [SW] |
| 6 hard dock | **8** active hooks close on 8 passive hooks (1361 kg drive) in **8 s**; preload checked on load cells; 2 concentric seals per ring | S [SW, MER] |
| 7 undock | open the 8 hooks (**8 s**), release the capture latches, spring push rods separate the craft | S [MER, SW] |
| Soyuz-active (2nd docking) | retraction started **automatically**, and the hooks started closing as retraction ended | S [MER] |
| Soyuz-active undock | ring extended a little to unload the capture latches, latches released automatically, then the hooks opened. "4-minute exercise" | S [MER, SP] |
| note | [SW]: guides set at **45°**; base forging OD 1530 mm, ID 760 mm (ASTP-FACTS modelled 40°) | S |

## 4. Atmospheres and transfer
| item | value | tag |
|---|---|---|
| Apollo cabin | 100 % O2 at **258 mm Hg = 5 psi = 34.4 kPa** ([MER] 3.44 N/cm²) | S [PK, MER] |
| Soyuz normal | O2/N2 at **760 mm Hg (14.7 psi, 101 kPa)** [PK]. [MER] gives "≈40 % O2 / 60 % N2 at 10.1 N/cm²" as the Soyuz norm | S (see conflicts) |
| Soyuz for ASTP | lowered to **≈500–520 mm Hg ≈ 10 psi ≈ 68.9 kPa**, O2 partial pressure ≈ 2.3 N/cm² (~170 mm Hg) | S [PK 518 mm; SP 500 mm; MER 6.9 N/cm²] |
| O2 fraction at 10 psi | ≈ **33 %** (2.3/6.9); design limit "not more than 40 %" (pO2 2.0–2.8 N/cm² at 6.5–7.3 N/cm²) | D / S [MER App. A] |
| why no prebreathe | dropping N2 from ~0.8 atm to ~0.47 atm (10 psi) keeps the N2 ratio for the 10→5 psi step low enough that no denitrogenation is needed. At 14.7 psi the cosmonauts would have needed hours of O2 prebreathe | S claim [PK]; ratio D: pN2 ≈ 6.9 − 2.3 = 4.6 N/cm² against a 3.44 N/cm² cabin, ratio ≈ 1.3 |
| DM launch gas | 60 % O2 / 40 % N2 | S [MER] |
| DM gas stores | see ASTP-FACTS (4 spheres) | — |
| transfer Apollo→Soyuz (1st) | hatch 1 (CM tunnel) opened about 16:31 (GET 52:11; "burnt glue" smell, masks) → the 2 crewmen enter the DM, **close hatch 2** → raise DM pressure **255 → 490 mm Hg with N2** (≈78 % O2 before) → tunnel 3–4 pressurised from 0 to the DM pressure (integrity check) → equalise DM/Soyuz at **≈510 mm Hg** → open hatch 3 (DM) / hatch 4 (Soyuz) | S [SP, MER] |
| return Soyuz→Apollo | close hatches 3/4 → tunnel vented → **O2 purge** of the DM to pO2 4.27 N/cm² (320 mm Hg) → depressurise the DM to ~260 mm Hg → equalise DM/CM → open hatch 2 | S [MER, 5D, SP]; press-kit steps: "DM O2 enrichment, DM depressurization, DM/CM equalization" |
| DM pressure step | 3.32 → 6.56 N/cm² with N2 (typical) | S [MER] |
| gas used, all transfers | 8.34 kg O2, 5.96 kg N2 | S [MER] |
| time to change pressure | not given in sources | — |
| **hatch 3 opened** | **19:17:26** (2:17:26 pm CDT, 17 Jul); the Soviets opened hatch 4 first | S [SP] |
| **handshake** | about 19:17–19:19, **over Metz, France (49°10′12″N 5°47′37″E)**; planned over Bognor Regis, UK [WP] | S [SP] |
| handshake, light | in sunlight, on a southbound pass | E [GT] |
| 1st visit ends | Stafford and Slayton say goodbye at 22:47 (5:47 pm CDT); hatches 3/4 then fail an integrity check (thermal effect, not a leak) | S [SP, MER] |

## 5. Joint days, transfers, symbols
| item | value | tag |
|---|---|---|
| crew | Apollo: **Thomas P. Stafford** (Commander), **Vance D. Brand** (CM Pilot), **Donald K. "Deke" Slayton** (DM Pilot). Soyuz: **Alexei A. Leonov** (Commander), **Valeri N. Kubasov** (Flight Engineer) | S [MER] |
| transfers | **4** (1: Stafford + Slayton to Soyuz, 17 Jul; 2: Brand ↔ Leonov, 18 Jul; 3: Stafford + Leonov to Soyuz, Kubasov to Apollo, press conference; 4: everyone returns) | S [PK, SP, MER] |
| crew rules | always ≥1 host per craft; ≤3 men in Apollo and ≤2 in Soyuz; shirtsleeves; 2 men in the DM per transfer | S [PK] |
| time aboard the other craft | Stafford 7 h 10 min in Soyuz, Brand 6:30, Slayton 1:35; Leonov 5:43 in Apollo, Kubasov 4:57 | S [SP] |
| exchanges | 5 US flags given by Stafford ↔ Soviet flags; UN flag (launched in Soyuz, returned on Apollo); FAI certificates signed; **medallion halves joined** (Slayton, Brand, Kubasov); **tree seeds** exchanged; joint meals | S [SP, MER] |
| last hatch closing | 18 Jul ≈21:00 (4:00 pm CDT); Stafford's farewell 20:49 | S [SP] |
| joint experiments while docked | AR-002 microbial exchange, MA-147 zone-forming fungi, MA-150 multiple materials melting | S [PK] |

## 6. Undocking, artificial eclipse (MA-148), redocking (19 Jul)
| item | value | tag |
|---|---|---|
| attitude | stack turned with the **SM engine bell toward the Sun** and Soyuz away from it | S [PK] |
| **first undocking** | **12:03:20** (GET 95:43:20), Apollo-active, "about a minute after sunrise" (planned 75 s after); out of radio contact | S [MER] |
| first docked phase | **43 h 54 min 11 s** | S [MER] |
| where | ≈ **49.8°S, 80°W** (off southern Chile, Pacific side) heading NE | E [GT] |
| eclipse manoeuvres | coast 15 s → −X thrust 3 s → coast 12 s → thrust 4 s → coast 206 s at **≈1 m/s** | S [MER 6.1.9] |
| shadow on Soyuz | Apollo's shadow edge crosses the Soyuz docking ring at **≈120 s** and the hatch-window baffle at **≈170 s** after undocking | S [MER] |
| **eclipse distance** | end at GET ≈95:48 (**≈12:08**) at **220 m**. Design: at **225 m** the 3.9 m SM covers **2× the Sun's disc**, so the corona is open from ~2 R☉ | S [MER, IZ] |
| check | 3.9 m / 225 m = 0.99° ≈ 2 × 0.53° | D |
| duration | ≈ 4–5 min (12:03:20 → ~12:08) | D |
| Soyuz camera | **70 mm automatic camera** with a programme unit in the **orbital-module docking-hatch window**, looking along +X; field **30° × 30°**, exposures **0.16–11 s**, Kodak HS-2485 film; operated by Kubasov. Apollo filmed with the 16 mm DAC | S [IZ, MER] |
| result | 55 frames analysed [GI]. Exposures of 1–11 s fogged by cabin-panel light scattered in the window; good frames at 0.16/0.33 s show a **bright diffraction ring around Apollo** (ring diameter ≈ 6 solar diameters at **58 m**, 0.16 s) and a glow from Apollo's own "atmosphere" (thruster and vent gas); **F-corona** seen as a diffuse glow along the ecliptic; **no coronal streamers** (background too bright) | S [IZ, GI] |
| ground | simultaneous coronagraph on **Mt Elbrus, 4200 m** (Nikolsky, IZMIRAN) | S [IZ] |
| **second docking** | **12:33:39** (GET 96:13:39), **Soyuz APAS active**, flown by **Slayton**; 0.15–0.18 m/s, lateral miss 70–100 mm; ~3 s of unintended roll thrust caused the stack to sway, but within limits | S [MER, SP] |
| where | ≈ 35°N, 14°E (Mediterranean, near Malta/Sicily), daylight | E [GT] |
| **final undocking** | **15:26:12** (GET 99:06:12), Soyuz-active; second docked phase **2 h 52 min 33 s** | S [MER] |
| where | ≈ 20°N, 47°W (central Atlantic), daylight | E [GT] |
| **MA-059 UV absorption** | Apollo stationkept at ~20–40 m, then from ≈99:22 (≈15:42) out-of-plane arcs at **150 m and 500 m**; 0.6 m/s separation at **18:42:27** (102:22:27); in-plane pass directly above Soyuz at **19:09** (102:49) for the **1000 m** data-take; O 130.4 nm / N 120.0 nm lamps → Soyuz retroreflector → Apollo spectrometer; 150 m poor, 500 m excellent, 1000 m satisfactory | S [MER, PK, SP] |
| after | Apollo trailing at ~9 km per rev; Soyuz 1.5 m/s test burn at 118:21 | S [MER] |

## 7. Landings
| item | value | tag |
|---|---|---|
| Soyuz deorbit | 21 Jul **10:10:30** (141:50:30) | S [MER] |
| **Soyuz landing** | **21 Jul 10:50:54**, ≈ **50°15′N 67°36′E**, Kazakhstan (Arkalyk area; plan "near Karaganda" [PK]); flight 142 h 30 min 54 s | S [MER] |
| DM jettison | 23 Jul 19:47 (199:27); MA-089 Doppler at 300 km range | S [MER] |
| Apollo deorbit | 24 Jul 20:37:47, 57.9 m/s; entry interface +21 min 13 s | S [MER] |
| **Apollo splashdown** | **24 Jul 21:18:24**, **22°00′36″N 163°00′54″W**, Pacific, 1.3 km from the target (≈555 km W of Honolulu [PK]); USS *New Orleans*; stable II for ~4.5 min | S [MER] |
| N2O4 incident | the ELS auto-arm switches were missed, so the RCS kept firing on the chutes and the cabin-pressure relief valve drew N2O4/MMH fumes in; Brand briefly unconscious, masks used, 2 weeks in hospital in Honolulu | S [MER 9.5, 14.1] |

## 8. Mass and size of the docked stack
| item | value | tag |
|---|---|---|
| mass at first docking | **20 920.5 kg** = CSM+DM 14 183.2 + Soyuz 6 737.3 | S [MER Table D-I] |
| at final undocking | 20 562.1 kg | S [MER] |
| CSM+DM at orbit insertion | 14 872.6 kg [MER]; planned 14 737 kg [PK] | S |
| length docked | ≈ **21.5 m** ≈ CSM 11.0 (WP, incl. SPS bell) + DM 3.15 (between the docking interfaces, [MER]) + Soyuz 7.48 [MHH], minus probe/drogue overlap | E ±0.5 m |

## 9. Ground track and Vietnam
Method [GT]: SGP4 circular orbit (i = 51.8°). The plane was fixed by the Soyuz liftoff at Baikonur (45.92°N 63.34°E, northbound, 12:20:00), and the phase by the SP-4209 Metz point at 19:17:26 (southbound). The mean motion, **16.176 rev/day**, was tuned so that orbital sunrise on 19 Jul falls at 12:02:04 (MER: undocking 12:03:20 "about a minute after sunrise").
Checks: the same plane passes 0.9° from LC-39B at Apollo's 19:50 liftoff, and Metz lies 0.3° from the descending branch. Expected error is ≤1° on 17 Jul and ~2° on 19 Jul. Script: scratchpad, not kept.

| event | sub-satellite point | light |
|---|---|---|
| capture 17 Jul 16:09:09 | 45.2°N 9.8°W (Atlantic, off Galicia/Portugal) | day |
| hard dock ~16:12 | 49.6°N 4.3°E (NE France/Belgium) | day |
| hatch open / handshake 19:17:26 | 49.2°N 5.8°E Metz (anchor) | day |
| 1st undocking 19 Jul 12:03:20 | ≈49.8°S 80°W | day (sunrise) |
| 2nd docking 12:33:39 | ≈35°N 14°E | day |
| final undocking 15:26:12 | ≈20°N 47°W | day |

**Vietnam / East Sea:** none of the key events happened over Vietnam. The **docked stack** crossed it:
- **18 Jul ≈05:16:30–05:19:30 UTC (≈12:17 local), sunlit:** Cà Mau/Mekong Delta (9.7°N 105.5°E) → near Ho Chi Minh City (11.3°N 106.7°E) → Central Highlands (12.9°N 107.9°E) → Quảng Ngãi coast (14.5°N 109.1°E) → East Sea, passing ~1° west of the **Hoàng Sa (Paracels)** (16.5°N ≈110.7°E), toward Hong Kong. [E, ±1–2°]
- **19 Jul ≈05:00–05:03 UTC, sunlit:** Phú Quốc/Gulf of Thailand (10.2°N 103.6°E) → Cambodia → Kon Tum (14.9°N 107.2°E) → Đà Nẵng area (16.5°N 108.4°E) → south of Hainan. [E]
- 17 Jul 16:34–16:36 UTC (25 min after docking): a night pass from Cambodia → off Cà Mau (8.8°N 104.8°E).
A map label rule should show Hoàng Sa and Trường Sa on any frame covering these passes.

## Conflicts between sources
1. **First undocking:** MER **12:03:20** (GET 95:43:20, "about a minute after sunrise") versus SP-4209 and WP **12:12** (7:12 am CDT). Use MER. 12:12 fits neither the sunrise phrasing nor the end of the eclipse at ~95:48.
2. **Eclipse distance:** SP-4209 says Apollo was stationkeeping at "**50 m**" after undocking. MER says the experiment ended at **220 m** (design 225 m, [IZ]). The IZMIRAN example frame was taken at **58 m**. So ~50 m is early in the separation. The eclipse geometry needs ~220 m.
3. **Total docked time:** MER 43:54:11 + 2:52:33 = **46 h 46 min 44 s** [D]. WP gives 44:02:51 and also 47:07:03. Neither matches MER.
4. **Docking place:** press kit planned "over Germany/Europe" (16:15). The actual capture at 16:09 was ≈ over the Atlantic off NW Iberia [GT]; the hard dock came ≈ over NE France/Belgium. **No source supports Amsterdam or Bordeaux**: the handshake was over **Metz** (SP-4209 gives coordinates), and WP says it was planned over Bognor Regis.
5. **Soyuz pressure:** 518 mm [PK], 500 mm [SP], 510 mm during transfers [SP], 6.9 N/cm² = 518 mm [MER]. MER also calls the "normal" Soyuz atmosphere 10.1 N/cm² (≈760 mm) at "≈40 % O2", while PK just says 14.7 psi O2/N2 mix (normally ~21 % O2). Treat "40 %" as the ASTP upper limit, not the normal mix.
6. **Soyuz landing second:** 10:50:54 [MER] versus 10:50:51 [WP].
7. **Docking speed:** MER 0.25 m/s versus Stafford's own estimate ">0.1 m/s". Second docking 0.15–0.18 [MER] versus 0.18 [SP].
8. **Hardware note for ASTP-FACTS:** Swan gives the guides at **45°** (modelled 40°) and the base forging as 1530/760 mm.
9. **Not found:** APAS guide-ring stroke, the planned contact speed, the duration of the DM pressure change, and the exact handshake second (hatch opening 19:17:26 is the closest).
