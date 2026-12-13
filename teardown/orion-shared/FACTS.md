# ORION ON ARTEMIS I (NASA / ESA, 16 Nov – 11 Dec 2022): FACTS FOR THE 3D TEARDOWN + 85 s FILM (CREW MODULE, EUROPEAN SERVICE MODULE, LAUNCH ABORT SYSTEM, SPACECRAFT ADAPTER, SLS BLOCK 1, SKIP ENTRY)

Research date 13/12/2026. Tags: **[S]** sourced (key in §10), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, envelope maths, digitised plot or a secondary source; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Frame [M]: three.js +y up, metres, kilograms, seconds. Launch stack axis = +y; top to bottom: **LAS tip → ogive fairing over the CM → CM → crew module adapter (CMA) → ESM (inside 3 SAJ fairing panels) → spacecraft adapter cone (SA) → Orion stage adapter (OSA) → ICPS → LVSA → core stage + 2 SRBs**. CM body frame: +y = docking tunnel (apex), heat shield at −y; in the entry the heat shield leads, the axis tilted ~20° off the airflow by the offset centre of mass [E, from L/D ≈ 0.26].
Time: UTC. EST = UTC−5, CST = UTC−6, PST = UTC−8 (NASA used all three; several NASA pages mislabel the zone, see §8). "T+" = since launch 2022-11-16 06:47:44 UTC; "EI+" = since entry interface 2022-12-11 17:20:14 UTC.
Unit conversions are mine [D]: 1 ft = 0.3048 m, 1 mi = 1.609344 km, 1 lbf = 4.448 N, 1 nmi = 1.852 km.

---

## 1. The vehicle

### 1.1 Whole Orion stack [S unless tagged]
| Item | Value | Tag / source |
|---|---|---|
| Elements | crew module (CM, Lockheed Martin), European Service Module (ESM, ESA/Airbus) + crew module adapter (CMA, LM) = "service module", launch abort system (LAS), spacecraft adapter (SA cone + 3 SAJ fairing panels) | [S RG], [S PK] |
| Flight hardware names | CM S/N 002; ESM-1 (built in Bremen, assembled 26 Oct 2018); OMS-E S/N 111, first flew on STS-41G (1984) | [S JM], [S WP-ESM], [S RG] (OMS-E flight list) |
| Gross liftoff mass (Orion incl. LAS) | **32,650 kg** (72,000 lb) | [S RG] |
| Mass check | CM 9,350 + SM 14,000 + LAS 7,600 + SAJ 1,300 + SA 450 = 32,700 kg | [D] matches 32,650 |
| TLI mass / post-TLI | 24,050 kg (53,000 lb) / "51,500 lb (23,850 kg)" (lb and kg disagree) | [!] §8.6 |
| After ICPS separation | ≈ **23,300 kg** = 32,650 − LAS 7,600 − SAJ 1,300 − SA 450 | [D] |
| Height LAS tip → LAS/SM interface | **50 ft = 15.24 m** (with ogive panels) | [S RG] |
| Orion height incl. adapter | ≈ 20.0 m (McDowell build-up) | [E JM] |

### 1.2 Mass budget (kg)
| Piece | Value | Tag |
|---|---|---|
| CM at liftoff | **9,350** [RG]; 10,400 [WP-ORION infobox, JM]; "about 8.5 t" [WP body] | [!] §8.1 |
| CM at landing | **8,250** (18,200 lb) | [S RG] |
| Return payload | 100 kg | [S RG] |
| Service module (ESM + CMA) | **14,000** gross (30,900 lb) | [S RG]; ESM alone 13,500 lunar-mission gross [WP-ESM]; 15,461 "launch mass" [WP-ESM infobox] |
| ESM dry | ~6,185 [WP-ESM]; ~4,900 [JM] | [!] §8.2 |
| ESM propellant | **8,600 usable** (9,000 loaded), MMH + MON-3, 4 tanks × 2,000 L | [S WP-ESM]; Orion "usable propellant 7,250 kg" [RG] → §8.3 |
| ESM consumables (crewed flights) | water 240 kg (4 tanks), O2 90 kg (3), N2 30 kg (1) | [S WP-ESM] |
| LAS | **7,600** (16,700 lb) incl. 2,600 kg propellant [RG]; "7 t" with inert motors [JM] | [S RG] |
| Abort motor | 3,450 incl. 2,100 propellant | [S RG] |
| Attitude control motor | 750 incl. 300 propellant | [S RG] |
| Jettison motor | 400 incl. 150 propellant | [S RG] |
| LAS structure (tower, ogive) | ≈ 3,000 = 7,600 − 4,600 | [D] |
| SAJ fairings (3) | 1,300 total, ≈ 433 each | [S RG], [JM] |
| SA cone | 450 (stays on the OSA/ICPS) | [S RG], [JM] |
| Main parachute | 120 kg (270 lb) each | [S RG] |

### 1.3 Crew module (CM)
| Item | Value | Tag |
|---|---|---|
| Max diameter | **5.02 m** (16 ft 6 in); RG/heat shield "16.5 ft" = 5.03 m | [S WP-ORION], [RG] |
| Height | **3.3 m** (11 ft) | [S RG], [WP-ORION] |
| Shape | "57.5° frustum with a blunt spherical aft end" → sidewall at **32.5° to the +y axis** (57.5° to the heat-shield plane), Apollo-like | [S WP-ORION] / [D] 90 − 57.5 |
| Pressurised volume | **19.56 m³** (690.6 ft³) | [S RG], [WP-ORION] |
| Habitable volume | **9.0 m³** (316 ft³) [RG]; 330 ft³ = 9.3 m³ [NASA-CM] | [!] §8.4 |
| Pressure vessel | 7 friction-stir-welded Al-Li pieces: barrel, tunnel, forward + aft bulkheads, 3 cone panels; 7 welds (was 33), saved 700 lb | [S RG], [NASA-CM] |
| Floor | "backbone": 9-piece bolted aluminium beam grid carrying seats + lockers | [S RG] |
| Hatches | 3: side hatch (with window, counterbalanced), LAS hatch (in the ogive, with window), docking hatch on the top tunnel (window) | [S NASA-CM] |
| Docking system | **none on Artemis I** (rendezvous/docking system only "beyond Artemis II"); the top is the tunnel + docking hatch under the forward bay cover | [S RG] |
| Windows | **4 on the cone** (one cone panel), 3 panes each, inner pane acrylic; + side-hatch and docking-hatch windows = 6 | [S NASA-WIN] / [D] |
| Seats | Artemis I flew only seat 1 (commander, Moonikin); seat 2 = mass-simulator plates; lower seats = phantoms Helga + Zohar | [S RG] |
| RCS | **12 thrusters**, 2 redundant strings × 6 (roll L/R, pitch U/D, yaw L/R), **160 lbf = 712 N** each, Aerojet Rocketdyne | [S AAS], [RG]; hydrazine monoprop [E, not in these sources] |
| Controller | 40 Hz digital entry controller | [S AAS] |
| Uprighting (CMUS) | **5 bright-orange helium bags** on top; upright in < 4 min; Artemis I landed "Stable 1" (upright), all 5 deployed | [S NASA-CM], [IAC23] |
| Model proportions | heat-shield cap 0.55 m deep (sphere R 6.04 m), shoulder r ≈ 0.15 m, cone 2.3 m tall, top flat Ø ≈ 2.1 m, forward bay cover dome ≈ 0.45 m | [M]; cap depth [D] = 6.04 − √(6.04² − 2.51²); R 6.04 m [E, CEV outer-mould-line literature, not re-checked] |

### 1.4 Thermal protection
| Item | Value | Tag |
|---|---|---|
| Heat shield | **Ø 5.03 m (16.5 ft)**, "world's largest ablative heat shield"; Avcoat bonded to a titanium skeleton + composite skin | [S RG], [NASA-CM] |
| Block layout | **186 Avcoat blocks ("billets")**, each machined at KSC into one of 186 unique shapes; gaps filled with adhesive | [S RG], [NASA-HS] |
| Layout for the model | central block + concentric rings of trapezoid blocks, radial seams; 4 recessed CM/SM separation bolts near the rim | [E photos] / [S OIG] (4 bolts) |
| Finish (pre-flight) | **white epoxy paint + aluminised tape** (charge dissipation) → looks white/silver, block seams visible | [S RG] |
| EFT-1 (2014) contrast | monolithic honeycomb, 320,000 cells filled by hand; dropped after low strength | [S RG] |
| Back shell | **~1,300 tiles**, AETB-8 silica fibre, TUFI coating, average **8 × 8 in (20 × 20 cm)** | [S RG], [NASA-CM] |
| Back-shell colour | **silver, metallic-based thermal-control coating** (added after EFT-1, whose tiles were black) | [S UT15] → brief said "white", §8.5 |
| Forward bay cover (FBC) | same tiles as the back shell; jettisoned ~23,000 ft (7.0 km); flight: EI+950 s | [S RG], [AAS] |
| Entry temperature (headline) | "nearly 5,000 °F (2,760 °C)" [RG, OIG]; "about 5,000 °F (2,800 °C)" [PK] | [S] (see §9) |

### 1.5 European Service Module (ESM, ESA / Airbus)
| Item | Value | Tag |
|---|---|---|
| Body | cylinder, unpressurised; **Ø 4.1 m** (excl. arrays); **4 m long incl. main engine** (ESA also says the main body is "around 2 m" high; split not given) | [S WP-ESM], [ESA-ESM] |
| Launch housing | Ø 5.2 m (17 ft) inside 3 SAJ fairing panels | [S RG], [ESA-ESM] |
| Service module length (ESM + CMA) | 4.75 m (15.7 ft), Ø 5 m | [S RG] |
| Engines | **33**: 1 main + 8 auxiliary + 24 RCS | [S RG] |
| Main engine | OMS-E (AJ10-190, ex-Shuttle OMS), **26.6 kN (6,000 lbf)**; nozzle extends down into the SA cone | [S WP-ESM], [RG], [ESA-ESM] |
| Auxiliary | **8 × R-4D-11, 490 N (110 lbf)** = 3.92 kN; back up the main engine, do trajectory corrections | [S RG], [WP-ESM] |
| RCS | **24 × 220 N (50 lbf)**, Airbus (ATV heritage), **6 pods of 4**; usually 12 used, 12 backup | [S RG], [WP-ESM] |
| Solar arrays | **4 wings in an "X"**, each **3 panels of ~2 × 2 m**, wing length **~7 m** (7.375 m WP); span **19 m**; 15,000 GaAs cells; **11 kW** (11.2 kW WP); **2-axis** pointing | [S RG], [WP-ESM], [ESA-ESM] |
| Wing root position | on the ESM body, between the RCS pods; folded flat against the ESM under the fairings | [E photos; check root height against flight imagery] |
| Array deploy | T+18:09, ~12 min | [S PK] |
| Thrust/weight after TLI | 26.6 kN ÷ 23,300 kg = **1.14 m/s² (0.12 g)** | [D] |
| Other | water/gas tanks, radiators + heat exchangers, Kevlar micrometeoroid shield, ~7 mi (11 km) of cable | [S RG] |
| Fate | separated 11 Dec 17:00:10 UTC; burned up over the Pacific | [S PK] |

### 1.6 Crew module adapter (CMA) and spacecraft adapter (SA)
| Item | Value | Tag |
|---|---|---|
| CMA | ring between CM and ESM (LM built); avionics for comms, power, control; umbilical (electrical, data, fluid) to the CM | [S RG] |
| CMA markings | **NASA "worm" painted on the outboard wall** (visible on the pad and in space); worm + ESA logo on the underside (space only) | [S RG] |
| CMA cameras | 3: two looking at the ESM, one up at the CM (filmed CM/SM separation) | [S RG] |
| CMA size | Ø ≈ 5.0 m, height ≈ 0.7 m (= 4.75 SM − 4.0 ESM) | [D] / [E] |
| SAJ panels | 3 fairing panels around the ESM, 1,300 kg total; jettisoned T+3:11 (06:50:55) | [S RG], [PK] |
| SAJ markings | NASA "meatball" + ESA logo (visible on the pad) | [S RG] |
| SA cone | 450 kg, joins the ESM to the OSA; stays on the ICPS | [S RG], [JM] |
| Orion stage adapter (OSA) | Ø 5.5 m (18 ft) × 1.5 m (5 ft), 800 kg, aluminium; 14.6 m³; carried **10 CubeSats** | [S RG], [JM] |

### 1.7 Launch abort system (LAS)
| Item | Value | Tag |
|---|---|---|
| Layout | tower (3 solid motors) on top of a composite **ogive fairing** that covers the CM; puller type | [S RG] |
| Length | **15.24 m from tip to the LAS/SM interface** (incl. ogive); ≈ 11.9 m above the CM top = 15.24 − 3.3 | [S RG] / [D] |
| Diameter | 1 m (3 ft) at the tower; 5.2 m (17 ft) at the base | [S RG] |
| Abort motor | 5.2 m long, Ø 0.9 m (17 × 3 ft), **4 exhaust nozzles** angled out, Northrop Grumman; **400,000 lbf = 1,779 kN** peak; most propellant in the first 3 s; 0 → 400–500 mph in 2 s | [S RG] |
| Attitude control motor | gas generator + **8 valves** around the ring, **7,000 lbf = 31.1 kN** in any direction, Northrop Grumman | [S RG] |
| Jettison motor | top of the tower, Aerojet Rocketdyne, **40,000 lbf = 178 kN**; the only LAS motor that fires on every flight | [S RG] |
| Artemis I | abort + attitude motors **inert ("dummy")**; jettison motor live; LAS jettisoned **T+3:16 (06:51:00)** at ~90 km, ~2.0 km/s | [S RG], [JM] (altitude/speed "?") |

### 1.8 Parachutes (11 in total; nominal design values)
| Chute | Number, size, mass | Design deploy altitude / speed | Tag |
|---|---|---|---|
| FBC parachutes | 3, Ø 2.15 m (7 ft), 3.5 kg, all Kevlar | 26,500 ft (8.08 km), 475 ft/s (145 m/s) | [S RG] |
| Drogues | 2, Ø 7 m (23 ft), 27 kg; mortar-fired at 100 ft/s | 25,000 ft (7.6 km), 450 ft/s (137 m/s) | [S RG], [PK] |
| Pilots | 3, Ø 3 m (10 ft), 4 kg; mortar-fired at 112 ft/s | 9,500 ft (2.9 km), 190 ft/s (58 m/s) | [S RG] |
| Mains | 3, **Ø 35 m (116 ft)**, 120 kg each, Kevlar + nylon, **red-and-white** | 9,000 ft (2.74 km), 190 ft/s | [S RG] |
| Totals | 36,000 ft² canopy, 13 mi of Kevlar line; pyro riser cutters for reefing | — | [S RG] |
| Flown (Artemis I) | drogue deployed **22,274 ft (6.79 km)**; main deployed **6,352 ft (1.94 km)** | — | [S AAS] → §8.8 |

### 1.9 SLS Block 1 (Artemis I = SLS vehicle 1)
| Item | Value | Tag |
|---|---|---|
| Height | **98.3 m (322 ft)** | [S RG] |
| Liftoff mass | **2,603 t** fuelled (1,588 t empty) | [S RG]; McDowell build-up 2,625 t [E JM] |
| Max thrust | **39,144 kN (8.8 Mlbf)** | [S RG] |
| Core stage | **64.6 m × 8.4 m**, orange spray-on foam; 1,088 t fuelled w/o engines, 85.3 t dry w/o engines; LH2 2.03 ML (537,000 gal) 143.8 t; LOX 742 kL 843.7 t | [S RG] |
| Core sections (top→bottom) | forward skirt 3.2 m (10.4 ft); LOX tank 15.7 m (51.6 ft); intertank 6.6 m (21.8 ft); LH2 tank 39.9 m (130.8 ft); engine section | [S RG]; lengths sum to 65.4 m > 64.6 m because tank domes nest inside the skirts/intertank [D] |
| RS-25 × 4 | 4.3 m × 2.4 m, 3.5 t each; **1,852 kN SL / 2,279 kN vac at 109 %**; ~8 min; engines 2045, 2056, 2058, 2060 | [S RG], [JM] |
| SRBs × 2 | 5-segment PBAN, **54 m × 3.7 m**, 726 t loaded, 99.3 t empty; **16,014 kN vac** each; burn **126 s**; white with black/white photogrammetric marks | [S RG] |
| LVSA | 8.4 m tall, Ø 8.4 → 5 m, 4.5 t | [S RG] |
| ICPS | modified Delta IV DCSS, **13.7 m × 5.1 m** (13.7 incl. OSA per JM), 32.7 t fuelled; **1 × RL10B-2, 110 kN (24,750 lbf)** | [S RG], [JM] |
| Stack heights (y, from engine exit) [D/E] | core top 64.6; ICPS top ≈ 76.8; OSA top ≈ 78.3; LAS/SM interface ≈ 83.1 (= 98.3 − 15.24); CM top ≈ 86.4; LAS tip 98.3 | [E JM] / [D] |
| Payload | 95 t to LEO; > 27 t to TLI | [S RG] |

---

## 2. Timeline (UTC)

### 2.1 Master table
| UTC | T+ | Event | Source |
|---|---|---|---|
| **2022-11-16 06:47:44** | 0 | **Liftoff, LC-39B, KSC**, azimuth 78.5° (1:47:44 a.m. EST) | [S IAC23], [JM] |
| 06:49:56 | 2:12 | SRB separation (~48 km) | [S PK]; altitude [E JM] |
| 06:50:55 | 3:11 | 3 SAJ fairing panels jettisoned | [S PK] |
| 06:51:00 | 3:16 | **LAS jettison** | [S PK] |
| 06:55:47 | 8:03 | **Core stage MECO** (~157 km, Mach ~23) | [S PK]; [E JM], [RG] |
| 06:55:59 | 8:15 | Core stage/ICPS separation; orbit 16 × 972 nmi (30 × 1,800 km) | [S PK], [IAC23] |
| 07:05:53 | 18:09 | Solar array wings deploy (~12 min) | [S PK] |
| 07:40:40 | 52:56 | ICPS perigee raise, 22 s → 100 × 974.5 nmi (185 × 1,805 km) | [S PK], [IAC23] |
| ~08:17:11 | 1:29:27 | **TLI** (RL10), ~18 min [PK] / "20-minute" [IAC23]; 17,500 → 22,600 mph (7.82 → 10.10 km/s) | [S PK]; §8.9 |
| ~08:45:20 | 1:57:36 | **Orion/ICPS separation**; 08:46:42 upper-stage separation burn (aux engines) | [S PK] (planned METs, flown on time [E]) |
| ~10:09:20 | 3:21:36 | ICPS disposal burn; 10 CubeSats from the OSA afterwards | [S PK], [JM] |
| ~14:35 | 7:47:31 | OTC-1, first ESM burn | [S PK] |
| 11-20 19:09 | 4 d 12 h | Enters lunar sphere of influence | [S NASA-TL] (1:09 p.m. CST) |
| **11-21 12:44** | 5 d 5 h 56 m | **Outbound powered flyby burn**, OMS-E 2 min 30 s | [S NASA-OPF] (7:44 a.m. EST) |
| **11-21 12:57** | | **Closest approach 130 km (81 mi)** above the Moon, 5,102 mph (2.28 km/s) | [S NASA-OPF], [PK] |
| **11-25 21:52** | 9 d 15 h 4 m | **DRO insertion**, OMS-E 88 s, 363 ft/s (110.6 m/s) | [!] §8.10; [S PK], [NASA-FD10] |
| 11-26 ~13:42 | | Passes Apollo 13 record 400,171 km (248,655 mi) | [S PK] (planned 8:42 a.m. EST) |
| **11-28 ~21:06** | 12 d 14 h 18 m | **Max distance 432,210 km (268,563 mi)** from Earth | [S NASA-FD13], [JM] 21:06 (432,193 km) |
| 12-01 21:53 | 15 d 15 h 5 m | DRO departure burn (OMS-E) | [S NASA-TL] (3:53 p.m. CST), [PK] |
| **12-05 16:43** | 19 d 9 h 55 m | **Return powered flyby burn** 3 min 27 s, 961 ft/s (293 m/s); closest approach 80.6 mi (129.7 km) [NASA-TL] / 79.2 mi (128 km) [PK] | [S NASA-RPF], [NASA-TL] |
| **12-11 17:00:10** | 25 d 10 h 12 m | **CM/SM separation** (09:00 PST) | [S PK], [IAC23] |
| ~17:03:40 | | CM raise burn (CM RCS), ~3.5 min after separation, then heat shield turned forward | [S AAS]; time [D NASA-TL METs] |
| **17:20:14** | 25 d 10 h 32 m 30 s | **Entry interface**, 400,000 ft (121.9 km), 25.83°S 120.08°W, **10.99 km/s** inertial | [S PK], [AAS] |
| 17:36:04 | EI+950 | FBC pilot chutes, FBC jettison | [S AAS], [PK] |
| 17:36:06 | EI+952 | **2 drogues** (22,274 ft) | [S PK], [AAS] |
| 17:37:26 | EI+1,032 | Drogues cut, **3 pilots → 3 mains** (6,352 ft) | [S PK], [AAS] |
| **~17:40** | 25 d 10 h 53 m | **Splashdown** 27.3485°N 118.1018°W, off Baja California, west of Guadalupe I.; **17 mph (7.6 m/s)** | [S NASA-TL], [AAS], [IAC23]; §8.11 |
| 19:40 | | CM powered down (2 h thermal soak-back test) | [S IAC23] (11:40 PST) |
| 23:37 | | CM hard-down in USS Portland's well deck | [S IAC23] (15:37 PST) |
Mission: **25 d 10 h 53 min**, ~1.4 million mi (2.25 million km) [S NASA-TL], [AAS]; 6 days in DRO [S AAS].

### 2.2 Entry phases (PredGuid; times EI+ s, flight values)
| EI+ s | Event | Tag |
|---|---|---|
| 0 | EI, 121.9 km, γ = **−5.66°** inertial, azimuth 4.65° (flies almost due north), range to target 3,176.65 nmi (5,883 km) | [S AAS] |
| 1.5 | Initial Roll: lift-up, bank limited to 15° | [S AAS] |
| 83.5 | Energy Management (altitude rate > −700 ft/s) | [S AAS] |
| ~90 | peak heating, 1st dive (model) | [E] §2.3 |
| ~105 | **1st peak 4.05 g**, ~61 km | [S AAS] (plot) |
| 102.5 | Up Control (NPC steers to the exit) | [S AAS] |
| ~115 | lowest point of 1st dive, **~198 kft = 60.4 km** | [E AAS plot] |
| 115.5 | bank reversal 1 (6 in total: 115, 390, 713, 793, 827, 864 s) | [S AAS] |
| 256.5 | Ballistic (exo-atmospheric coast) | [S AAS] |
| ~400 | **skip apogee 287.4 kft = 87.6 km** (predicted 293.5 kft) | [S AAS] |
| 551.4 | Final (2nd entry, Apollo terminal-point controller) | [S AAS] |
| ~715 | **2nd peak 3.89 g**, ~160 kft (49 km) | [S AAS] (plot) |
| 882.4 | Terminal (v < 1,000 ft/s = 305 m/s) | [S AAS] |
| 950.1 | FBC pilot chutes = end of guided flight | [S AAS] |
| ~1,205 | splashdown spike in the accelerometer trace | [E AAS plot] |
Bank rate up to ±15°/s in reversals, ±10°/s otherwise; g-limiter never triggered; atmosphere ~10 % thinner than US-1976, L/D ~5 % below prediction [S AAS]. Landed 2.1 nmi from the guided target (requirement 5.4 nmi) [S IAC23], [AAS].

### 2.3 Entry profile for a physical model [E]
Method: altitude and sensed-acceleration curves digitised from AAS Fig. 10b/11a (flight trace); Earth-relative speed integrated from v0 = 10.966 km/s [D: EI inertial state minus Earth rotation 418.7 m/s at 25.8°S] with dv/dt = −D − g·sinγ, D = a_sensed/√(1+(L/D)²), L/D = 0.26 [E]; drag scaled ×0.968 so v = 305 m/s at EI+882 s (Terminal trigger) [D]. Density from drag with β = 9,000 kg / (1.30 × 19.9 m²) = 349 kg/m² [E]; stagnation convective heating Sutton–Graves, k = 1.74e−4, R_n = 6.04 m (radiative heating not included). Mach from US-1976 temperature. Check: model v at EI+950 s = 150 m/s vs design FBC/drogue speeds 145/137 m/s [RG].
| EI+ s | Alt km | V km/s | Mach | g | q̇ W/cm² | q kPa |
|---|---|---|---|---|---|---|
| 0 | 121.9 | 10.97 | 40 | 0.00 | 0 | 0.0 |
| 20 | 105.2 | 10.98 | 40 | 0.02 | 9 | 0.1 |
| 40 | 89.9 | 10.97 | 40 | 0.20 | 31 | 0.6 |
| 60 | 76.8 | 10.86 | 38 | 1.30 | 76 | 4.2 |
| 70 | 71.0 | 10.71 | 36.5 | 2.20 | 96 | 7.0 |
| 80 | 65.2 | 10.47 | 34 | 3.10 | 109 | 9.9 |
| **90** | 63.6 | 10.16 | 33 | 3.60 | **111 (peak)** | 11.5 |
| **105** | 61.4 | 9.64 | 31 | **4.05** | 106 | **13.0 (peak)** |
| 115 | 60.4 | 9.29 | 30 | 3.60 | 93 | 11.5 |
| 130 | 61.0 | 8.84 | 28 | 2.90 | 75 | 9.3 |
| 150 | 64.0 | 8.39 | 27 | 2.00 | 56 | 6.4 |
| 200 | 71.9 | 7.82 | 27 | 0.65 | 28 | 2.1 |
| 256 | 79.8 | 7.59 | 27 | 0.23 | 16 | 0.7 |
| 300 | 84.1 | 7.52 | 27 | 0.10 | 10 | 0.3 |
| **400** | **87.6** | 7.46 | 27 | 0.05 | 7 | 0.2 |
| 500 | 82.9 | 7.39 | 27 | 0.12 | 11 | 0.4 |
| 551 | 76.7 | 7.29 | 25.5 | 0.36 | 18 | 1.2 |
| 600 | 69.5 | 6.97 | 23.5 | 1.10 | 29 | 3.5 |
| 640 | 62.2 | 6.40 | 21 | 2.1 | 33 (2nd peak) | 6.6 |
| 680 | 55.6 | 5.47 | 17 | 3.10 | 30 | 9.9 |
| **715** | 50.1 | 4.37 | 13 | **3.89** | 21 | 12.4 |
| 750 | 45.7 | 3.18 | 9.7 | 3.65 | 11 | 11.7 |
| 800 | 37.2 | 1.66 | 5.3 | 3.00 | 3 | 9.6 |
| 850 | 25.9 | 0.62 | 2.1 | 2.00 | 0 | 6.4 |
| 882 | 19.5 | 0.30 | 1.0 | 1.2 | 0 | 3.8 |
| 950 | 7.0 | 0.15 | 0.5 | 1.1 (+ chute spike ~2) | 0 | 3.5 |
| 952 | 6.79 | ~0.14 | | drogues | | |
| 1,032 | 1.94 | ~0.05 | | mains (spike ~2.45 g) | | |
| ~1,205 | 0 | 0.0076 | | splash spike ~1.9 g | | |
Model numbers: heat load ≈ 21.6 kJ/cm² (63 % in the first dive) [E]; radiative-equilibrium wall at 111 W/cm², ε = 0.85: ≈ 2,190 K ≈ 1,900 °C [D] (NASA's "2,760 °C" is a headline figure, keep it as the quoted number, §9). For a smooth animation curve between table rows use cubic interpolation; the skip stays **below 100 km** (never leaves the atmosphere's top boundary at 121.9 km).

### 2.4 Light at the key moments [D]
| Moment | Sun | Method |
|---|---|---|
| Splashdown 17:40 UTC, 27.35°N 118.10°W | elevation **~31°**, azimuth **~146° (SE)**, local morning (9:40 PST) | declination −23.0°, equation of time +6.8 min, spherical trig |
| Entry 17:20 UTC, 25.8°S → 27°N along ~120°W | daylight the whole way (local solar time ~09:30–09:55) | [D] longitude 120°W = UTC−8 h, + EoT |

---

## 3. Heat shield after Artemis I (context, not a failure on this flight)
| Item | Value | Tag |
|---|---|---|
| Finding | **more than 100 locations** where Avcoat char "chipped away unexpectedly" / "wore away differently than expected"; cracked and broke off in fragments, leaving "a trail of debris" instead of ablating smoothly | [S OIG] (IG-24-011, 1 May 2024) |
| Risk stated | no evidence of impact with the CM, but debris could have damaged a parachute; "could lead to the loss of the vehicle or crew" if repeated | [S OIG] |
| Separation bolts | **3 of the 4** CM/SM separation bolts (embedded in the heat shield) showed unexpected melting and erosion; gap let heat in | [S OIG] |
| Power | 24 power-distribution anomalies (PCDU latching current limiters tripped; radiation cause) | [S OIG], [IAC23] |
| Root cause (NASA, 5 Dec 2024) | during the skip, between the two dives, heating rates dropped and heat built up inside the Avcoat; gases formed inside **could not vent**, internal pressure **cracked** the outer char and shed it unevenly | [S NASA-RC] |
| Investigation | ~200 Avcoat samples cut from the shield; 121 tests in 8 test campaigns; cabin stayed in the mid-70s °F | [S NASA-RC] |
| Way forward | Artemis II: same heat shield, "operational changes to entry" (a different entry trajectory); Artemis III on: more permeable Avcoat | [S NASA-RC], [APPEL] |
| Visual for the film [M] | post-flight shield: dark char overall, lighter pits/patches where char came off, block seams still traceable | [M from OIG Fig. 3 description] |

---

## 4. Visual details, passengers, cameras
| Item | Value | Tag |
|---|---|---|
| Heat shield (pre-flight) | white paint + aluminised tape, 186 blocks visible | [S RG] |
| Heat shield (post-flight) | charred dark brown/black, uneven | [S OIG] |
| Back shell + FBC | silver metallic tiles (≈ 20 cm grid), brown/tan heat streaks after entry | [S UT15] / [E photos] |
| CM livery | NASA meatball + US flag painted on the CM exterior (visible in space, may survive entry) | [S RG] |
| CMA | white band with the **red NASA "worm"** on the outboard wall; worm + ESA logo underneath | [S RG]; colours [E photos] |
| SAJ fairings | white, NASA meatball + ESA logo | [S RG] |
| ESM | white radiator panels and silver/gold-toned blankets, dark-blue GaAs arrays with light frames, OMS-E nozzle bell under the body | [E photos] |
| LAS | white tower + ogive, 4 canted abort nozzles, small jettison nozzles at the top | [S RG] layout; colour [E photos] |
| SLS | orange foam core, white SRBs and LVSA/ICPS area, black-and-white photogrammetric targets (24 × 130 in on the SRBs), NASA worm on the boosters | [S RG]; colours [E photos] |
| **Commander Moonikin Campos** | male-bodied manikin in the commander's seat (seat 1) wearing the orange **Orion Crew Survival System** suit; 2 seat sensors (under headrest, behind seat), 2 radiation sensors in the suit, 5 more accelerometers in the cabin; name chosen by public contest | [S PK], [RG] |
| Helga + Zohar | 2 female phantom torsos in the lower seat positions; > 5,600 passive + 34 active radiation sensors; Zohar wears the AstroRad vest (MARE experiment, DLR + ISA + NASA) | [S PK], [RG] |
| **Snoopy** | plush Snoopy in a custom orange suit (replica of the Artemis pressure suit) = **zero-g indicator**; filmed floating by the cabin cameras | [S NASA-SNOOPY], [search excerpts] |
| Others aboard | ESA's Shaun the Sheep, 4 LEGO minifigures, official flight kit, Callisto (Alexa + Webex) on the centre console | [S PK], [search excerpts] |
| **Solar-array cameras** | one commercial camera **at the tip of each of the 4 wings** (wireless, pointable); took the "selfies" and the Earth–Moon images, e.g. FD13 (28 Nov) shot at 432,210 km | [S RG], [NASA-SAW] |
| All Orion cameras | 7 external (4 wing tips + 3 on the CMA) + internal: docking-hatch window, pilot window, panel view; 2 facing the FBC | [S RG] |

---

## 5. Dimensions for the model (one table) [E/M unless tagged]
| Part | Size (m) | Basis |
|---|---|---|
| CM | Ø 5.02, h 3.3; sidewall 32.5° to axis | [S] §1.3 |
| Heat shield | Ø 5.03, sphere R ~6.04, cap depth 0.55; 186 blocks | [S RG] / [E] |
| Back-shell tiles | 0.20 × 0.20, ~1,300 | [S] |
| Cone windows | 4, ~0.3 m clear opening each, one cone panel, facing forward/up | count [S]; size [E photos] |
| Side hatch | ~1.0 × 1.0 opening on the cone | [E photos] |
| CMA | Ø 5.0 × 0.7 | [D] |
| ESM body | Ø 4.1 × ~2.5 cylinder + OMS-E bell (~1.5 long, exit Ø ~1.2) | [S] Ø; split [E] |
| Aux engines | 8 small bells in 4 pairs around the OMS-E on the aft face | [E photos] |
| RCS pods | 6 pods × 4 thrusters on the ESM side | [S WP-ESM] |
| Solar wings | 4 × (3 panels 2.0 × 2.0) + yoke; ~7.0–7.4 long; span 19 | [S] |
| SAJ panels | 3 × 120° shells, Ø 5.2 outside | [S] |
| SA cone | Ø 5.2 → 5.5 at the OSA, ~1.0 tall | [E] |
| OSA | Ø 5.5 × 1.5 | [S RG] |
| LAS | 15.24 tip-to-SM-interface; tower Ø 1.0; abort motor 5.2 × 0.9 with 4 nozzles | [S RG] |
| ICPS | Ø 5.1 × 12.2 (+ OSA = 13.7) | [S RG]/[JM] |
| LVSA | Ø 8.4 → 5.0 × 8.4 | [S RG] |
| Core stage | Ø 8.4 × 64.6 | [S RG] |
| RS-25 | 4.3 × 2.4 each, square pattern | [S RG] |
| SRB | Ø 3.7 × 54 | [S RG] |
| Mains | 3 × Ø 35 canopies, ~67 m lines | [S RG] |

---

## 6. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 16 Nov 2022 · 06:47 UTC · SLS 98 m · 39 MN thrust · Orion 32.7 t |
| Ascent | boosters off 2 min 12 s · abort tower off 3 min 16 s · core cut-off 8 min 3 s |
| To the Moon | TLI 10.1 km/s · solar wings 19 m |
| Moon | 130 km above the surface (21 Nov) · DRO · record 432,210 km (28 Nov) |
| Home | split from the ESM 17:00 UTC · enters 17:20 UTC at 122 km, 11 km/s |
| Skip | dive to 60 km at 4 g · back up to 88 km · second dive 3.9 g |
| Chutes | drogues 6.8 km · 3 mains Ø 35 m at 1.9 km · splash 7.6 m/s (17 mph) · 17:40 UTC |
| Shield | 5 m, 186 blocks · >100 spots of lost char (found after the flight) |

---

## 7. Animation clocks [M]
| Film time (85 s) | Sim event | Sim clock (UTC) |
|---|---|---|
| 0–7 s | stack on LC-39B, liftoff, SRB sep | 11-16 06:47:44 → 06:49:56 |
| 7–12 s | SAJ fairings + LAS jettison, MECO, ICPS sep | 06:50:55 → 06:55:59 |
| 12–18 s | wings unfold (12 min → 4 s), TLI burn | 07:05:53 → ~08:35 |
| 18–22 s | Orion/ICPS separation, SA cone stays | ~08:45:20 |
| 22–32 s | outbound flyby 130 km, OMS-E 2.5 min burn | 11-21 12:44 → 12:57 |
| 32–40 s | DRO, max distance, wing-tip camera selfie with Earth + Moon | 11-25 → 11-28 21:06 |
| 40–46 s | return flyby burn | 12-05 16:43 |
| 46–52 s | CM/SM separation, CMA camera view, raise burn, ESM tumbles away | 12-11 17:00:10 → 17:03:40 |
| 52–70 s | EI, plasma, dive 60 km / 4 g, skip to 88 km, second dive 3.9 g (1,200 s → 18 s, drive by §2.3) | 17:20:14 → 17:34:56 |
| 70–80 s | FBC off, 2 drogues, 3 pilots → 3 red-white mains | 17:36:02 → 17:37:26 |
| 80–85 s | splash 7.6 m/s, 5 orange uprighting bags, shield char close-up | ~17:40 |

---

## 8. Contradictions and choices
1. **CM mass**: 9,350 kg liftoff [RG] vs 10,400 kg [WP infobox, JM] vs "about 8.5 t" [WP body] → **9,350 kg launch, 8,250 kg landing** (NASA reference guide; the mass sum then matches 32,650 kg).
2. **ESM dry mass**: 6,185 kg [WP] vs ~4,900 kg [JM] → show none; model uses SM 14,000 kg gross.
3. **ESM propellant**: 8,600 kg usable / 9,000 kg loaded [WP] vs Orion "usable propellant 16,000 lb (7,250 kg)" [RG] → **8,600 kg capacity**; 7,250 kg may be the Artemis I load or an older figure; keep both off screen.
4. **Habitable volume**: 316 ft³ = 9.0 m³ [RG, WP] vs 330 ft³ = 9.3 m³ [NASA-CM] → **9 m³**; pressurised **19.56 m³** is a different number (do not mix).
5. **Back-shell colour**: brief says white tiles; sources say silver metallic thermal-control coating from EM-1 (= Artemis I) on, EFT-1 was black → **silver**.
6. **Post-TLI mass**: "51,500 lb (23,850 kg)" — 51,500 lb is 23,360 kg → use **23,300 kg after ICPS separation** [D].
7. **LAS abort-motor thrust**: 400,000 lbf [RG] vs 500,000 lbf [WP-ORION, test history] → **400,000 lbf (1,779 kN)**.
8. **Chute altitudes**: design 25,000 ft drogue / 9,500 ft pilot, 9,000 ft main [RG, PK]; NASA blog "main at 9,500 ft, 130 mph" vs flight 22,274 ft drogue / 6,352 ft main [AAS Table 4, consistent with the AAS altitude plot at EI+952 s and +1,032 s] → **flight values** for Artemis I; FBC "about 5 miles" (8 km) / "23,000 ft" both nominal.
9. **TLI burn**: "approximately 18 minutes" [PK, NASA blog] vs "20-minute TLI burn" [IAC23] → **~18 min**.
10. **DRO insertion time**: "4:52 p.m. CST" [NASA FD10 blog] vs 4:52 p.m. EST [PK]; McDowell's pre-flight estimate 21:43 UTC → **21:52 UTC** (EST reading). Same blogs give DRO departure "3:53 p.m. CST" = 21:53 UTC, matching PK "4:53 p.m. EST".
11. **Splashdown time**: NASA "12:40 p.m. EST / 9:40 PST" = 17:40; PK plan 17:39:41; AAS accelerometer spike ≈ EI+1,205 s = 17:40:19; launch + 25 d 10 h 53 min = 17:40:44 → **~17:40 UTC**, never show seconds.
12. **NASA blog clock labels**: FD26 blog prints "11:20:14 p.m. CST" for EI; it is 11:20:14 **a.m.** CST = 17:20:14 UTC. PK's ascent table assumed a 1:04 a.m. launch; real liftoff was 1:47:44 a.m. EST, so only its METs are used.
13. **Closest approach, return flyby**: 79.2 mi (128 km) [PK] vs 80.6 mi (129.7 km) [NASA-TL] → **~130 km** both flybys.
14. **Max distance**: 432,194 km / 268,553 mi (pre-flight, PK/space.com) vs **432,210 km / 268,563 mi** (flown, NASA FD13; conversion checks [D]).
15. **Entry speed**: "25,000 mph" (rounded) vs 24,581 mph = 10.989 km/s [IAC23] vs 36,062.7 ft/s = 10.992 km/s [AAS] → **10.99 km/s inertial** (≈ 10.97 km/s Earth-relative [D]).
16. **ESM length**: 4 m incl. engine [ESA, WP] vs "about three meters" [NASA Glenn] → **4 m**.
17. **SLS height**: brief 98 m; RG 322 ft = **98.3 m**.

Open items (not found): Avcoat thickness and block-size map; heat-shield sphere radius (6.04 m is from older CEV literature); exact window size; CMA height; solar-wing root height on the ESM; the exact DRO departure burn length and Δv; Orion trim angle and L/D for Artemis I (only "5 % below prediction"); actual (not planned) TLI start time.

---

## 9. Keep off screen (doubtful or easily misread)
- "**2,760 °C / 5,000 °F**": a NASA headline ("half as hot as the Sun's surface"), not a measured surface temperature; my wall estimate is ~1,900 °C. If used, say "nearly 2,800 °C" only in narration as NASA's figure.
- "**Skipped out into space**": the skip apogee was **87.6 km**, below the 121.9 km entry-interface line. Say "bounced back up".
- "**25,000 mph**" next to "11 km/s" — both are fine rounded; do not show 40,000 km/h and 11 km/s together (40,000 km/h = 11.1 km/s).
- Any **ESM dry mass**, **propellant load for this flight** (7,250 vs 8,600 kg) or **CM launch mass** other than 9.35 t.
- "**186 blocks**" is fine; "~180 blocks" (older NASA item) is not.
- **Main-chute deploy altitude** "9,500 ft": nominal design; the flight was 6,352 ft.
- **LAS "500,000 lbf"**: older test-era figure.
- "**Moonikin flew in the pilot seat**": he was in the commander's seat (seat 1).
- **Heat-shield damage size/depth**: OIG gives a count (> 100 locations), not sizes; do not invent crater depths.
- **Artemis II details** (flew April 2026 per news excerpts): not researched here; keep out of this film.
- McDowell's pre-flight timeline (`artemis1.txt`) for anything after TLI (its splashdown "NE of Hawaii" was a placeholder).
- **ICPS 13.7 m**: includes the OSA per McDowell; do not stack 13.7 + 1.5.

---

## 10. Sources (key)
- [AAS] J. Rea, L. McNamara, M. Kane, "Orion Artemis I Entry Performance", AAS 24-174 (NTRS 20240000024): EI state Table 1, phase times Table 2, bank reversals Table 3, chute/splash coordinates Table 4, Fig. 10–11 (altitude, sensed g; digitised by me).
- [PK] NASA, *Artemis I Press Kit* (PDF, nasa.gov/specials/artemis-i-press-kit): ascent METs, FD26 entry clock (EST), parachute summary, passengers.
- [RG] NASA, *Artemis I Reference Guide* (artemis-i-reference-guide-inter.pdf, 2023): SLS + Orion Quick Facts, CM/ESM/LAS text, parachute table, livery and cameras.
- [OIG] NASA OIG, *NASA's Readiness for the Artemis II Crewed Mission to Lunar Orbit*, IG-24-011, 1 May 2024.
- [NASA-RC] NASA, "NASA Identifies Cause of Artemis I Orion Heat Shield Char Loss", 5 Dec 2024; [APPEL] NASA APPEL summary (search excerpt).
- [IAC23] "Artemis I Mission Overview", IAC-23-B3.1 (NTRS 20230012789): azimuth 78.5°, orbits, 24,581 mph, 17 mph splash, 2.1 nmi, recovery times.
- [NASA-TL] NASA, "Artemis I Mission Timeline" (nasa.gov/reference/artemis-i-mission-timeline): durations, return flyby, splashdown.
- [NASA-OPF] NASA blogs 21 Nov 2022 (outbound powered flyby, 7:44/7:57 a.m. EST, 81 mi, 5,102 mph; via search excerpts); [NASA-FD10] blog 25 Nov 2022 (88 s, 363 ft/s); [NASA-FD13] blog 28 Nov 2022 (268,563 mi); [NASA-RPF] blog 5 Dec 2022 (3 min 27 s, 961 ft/s, via search excerpts); FD26 blog 11 Dec 2022 (entry clock).
- [NASA-CM] NASA, "Crew Module" reference page (tiles AETB-8/TUFI 8 × 8 in, hatches, CMUS); [NASA-HS] NASA heat-shield manufacturing article (186 billets); [NASA-WIN] NASA Orion windows articles (4 cone windows, 3 panes; search excerpts).
- [UT15] Universe Today / phys.org, "Orion gets beefed up, silver-metallic thermal protection coating for next flight on EM-1", Dec 2015 (NASA quote).
- [NASA-SNOOPY] NASA, "Snoopy to fly on NASA's Artemis I Moon mission" (search excerpt); [NASA-SAW] NASA FD14 image caption "camera on the tip of one of its solar arrays", NASA Earth Observatory 150699 (search excerpts).
- [ESA-ESM] ESA, "European Service Module" page (4 m long, 5.2 m housing, 19 m, 7 m wings).
- [WP-ESM] en.wikipedia "European Service Module"; [WP-ORION] en.wikipedia "Orion (spacecraft)" (57.5°, 5.02 m, 19.56 m³); both read 13 Dec 2026.
- [JM] J. McDowell, "Artemis I Launch" (planet4589.org/space/misc/artemis1.txt, updated 19 Nov 2022): launch 06:47:44 UTC, stage masses, stack heights, ascent altitudes (estimates).
- My computations: §2.3 entry model (Python, digitised AAS curves), §2.4 Sun angles, unit conversions.
