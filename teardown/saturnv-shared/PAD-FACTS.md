# LC-39A + Mobile Launcher 1 (ML-1/LUT) for Apollo 11 (AS-506, 16 Jul 1969): pad facts

Companion to `FACTS.md`. **z** = metres above the F-1 nozzle exit plane, z = (Boeing station in + 115.36) × 0.0254 (same frame as FACTS.md and `lib3d/craft/saturn_v.py`). Pad compass: **pad north = true north**. The pad long axis and the flame trench run N–S [S FM].
Confidence: **verified** = stated in a primary source · **derived** = arithmetic from verified numbers or measured from a NASA photo (method given) · **UNCERTAIN** = best estimate.

**Sources:** FM = Saturn V Flight Manual SA-504, MSFC-MAN-504, §8 "Ground Support" pp. 8-4…8-15, figs 8-6…8-13 (https://www.ibiblio.org/apollo/Documents/Saturn_V_Flight_Manual_SA_504.pdf; the SA-506 manual uses the same ML/pad section). MP = Moonport, NASA SP-4204, App. B "Launch Complex 39" + ch. 13 (https://www.nasa.gov/wp-content/uploads/2023/06/moonport.pdf). FER = AS-506 Flight Evaluation Report MPR-SAT-FE-69-9 (https://ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf): Table 2-2 p. 2-4…2-6, Tables 4-1/4-2 p. 4-7/4-8, Fig. 4-2, Table 11-1, §3/§6. KSC = NASA Facts "Launch Complex 39" (Shuttle era) (https://www3.nasa.gov/centers/kennedy/pdf/167416main_LC39-08.pdf). AM = apollomaniacs.com mobile-launcher page (secondary, compiled from KSC docs) (https://apollomaniacs.com/apollo/mobile_launcher_en.htm). PH = NASA photos read for this file: rollout 624109main_1969-05-20-2 (https://images.nasa.gov/details/624109main_1969-05-20-2_full), S69-39961 (liftoff from LUT top), S69-39526 (liftoff from the west), KSC-69PC-0238.
HAER FL-8-11-D (Library of Congress, https://www.loc.gov/item/fl0710) has measured drawings, but loc.gov blocked automated access, so it was **not read**. Use it to check every derived/UNCERTAIN line below.

## 1. Mobile Launcher base and placement on the pad
| item | value (SI / original) | source | confidence |
|---|---|---|---|
| Base size L × W × H | 48.8 × 41.1 × 7.62 m / 160 × 135 × 25 ft (AM: 160 ft 4 in long) | FM p.8-4 "25 feet high, 160 feet long, and 135 feet wide"; MP 49 × 41 × 7.6 m | verified |
| Levels | deck = "level 0"; internal levels A (upper, 21 rooms) and B (lower, 22 rooms) | FM p.8-4 | verified |
| Exhaust opening | 13.7 m square / 45 ft square, one opening for all 5 F-1s | FM p.8-4; MP "14 m square" | verified |
| F-1 thrust chambers vs deck | the 5 nozzles hang **down into** the 45 ft hole; exits below the deck surface | FM fig. 8-5 photo; NASA KSC image captions | verified (qualitative) |
| Deck height on the F-1 frame | deck ≈ **z 1.0–2.5 m** (best 1.9): nozzle exits ≈1–2.5 m below the deck top. Two checks: (a) hold-down die at vehicle sta 113.31 (z 5.81) [FM fig 8-7] sits on an arm ≈3.35 m tall [AM] → deck ≈ z 2.5; (b) arm 9 level 320 ft vs CM hatch sta 3797.5 (z 99.39) → deck ≈ z 1–1.9 | derived | UNCERTAIN |
| Mounting | 6 mount mechanisms (pedestals) 6.7 m / 22 ft tall, same at VAB and pad, + 4 extensible columns near the corners of the exhaust chamber (pad only) | FM p.8-12; MP "6 steel pedestals 7 m high … 4 additional extensible columns" | verified |
| Pad hardstand top | 14.6 m / 48 ft above **sea level** = 12.8 m / **42 ft above grade** (not 48 ft above grade) | FM p.8-9 | verified |
| ML deck height | 47 ft (14.3 m) above the hardstand = **≈89 ft (27.1 m) above grade**, ≈95 ft (29.0 m) MSL | derived (22 + 25 + 42) | derived |
| ML orientation | LUT on the **north** side of the vehicle; long axis of ML N–S (UNCERTAIN, from the tower offset) | FM fig. 8-7 ("N" arrow beside "TOWER") | verified (LUT north) |
| Vehicle axis → tower centreline | ≈24.4 m / 80 ft | FM p.8-6 | verified |
| Vehicle axis → nearest tower column (near face) | ≈18.3 m / 60 ft | FM p.8-6 | verified |
| Vehicle axis on the ML | ≈60 ft (18 m) from the south edge, ≈100 ft (30.5 m) from the north edge (tower far face = 80 + 20 ft) | derived | UNCERTAIN |
| Position clocking on the pad | **I = east** (downrange on the 90° pad azimuth), **II = north (faces the LUT)**, III = west, IV = south. Hold-down arms on I, II, III, IV. F-1 #1 NE, #2 NW, #3 SW, #4 SE, #5 centre. The 4 fins sit on the outboard-engine fairings, on the 45° lines (NE, NW, SW, SE) | FM fig. 8-7 plan | verified (fins on the engine lines: derived from vehicle geometry) |
| Colour | base grey (mid/dark grey steel) | PH rollout | verified (photo) |

## 2. Launch Umbilical Tower (LUT)
| item | value | source | confidence |
|---|---|---|---|
| Height of structure | 115.8 m / **380 ft above the ML deck** ("open steel structure 380 feet high") | FM p.8-6 | verified |
| Footprint | ≈12.2 m / 40 ft square (60 ft near face, 80 ft centreline → 20 ft half-width) | derived from FM p.8-6 | derived |
| Top of hammerhead crane | 136 m / ≈446 ft "height (on pedestals) to top of crane" → ≈399 ft (121.6 m) above deck, i.e. crane ≈19 ft above the 380 ft roof | MP App. B; derived | derived |
| Crane | 25 short tons at ≤50 ft radius, 10 t at 50–85 ft (boom reach ≈85 ft = 26 m), hook travel 468 ft, 360° slew; boom 19 t | FM p.8-6; MP ch.13 | verified |
| Mast above crane | a lightning mast/pole above the crane cab (seen in PH rollout); AM gives the rod tip at 490 ft 6 in "from ground" | PH; AM | UNCERTAIN (height) |
| Levels | 18 work/access platforms; AM: level 0 (deck), then 30, 60, then every 20 ft to 360; roof 380 | FM p.8-6 (18 platforms); AM (spacing) | verified count / UNCERTAIN spacing |
| Elevators | 2 high-speed, 600 ft/min, level A of the base → 340 ft level | FM p.8-6, 8-13 | verified |
| Colour 1969 | **red-orange ("international orange")** steel; crane cab **yellow**, boom red-orange | PH rollout + KSC-69PC-0238; AM | verified (photo) |
| Slide-wire escape | from the 320 ft level, west to a terminal ≈2,500 ft away; blast room 40 ft (12 m) below the pad, west side | FM p.8-13; MP | verified |
| [!] Height check | FM says the 320 ft level is "443 feet above ground level"; 89 + 320 = 409 ft. The 34 ft gap is unresolved | FM | UNCERTAIN |

## 3. Service arms, hold-down arms, tail service masts
Arm heights: "level" = AM floor level, ft above deck; "z" = vehicle station of the umbilical/hatch on the F-1 frame. Arms weigh 15.9–23.6 t, length **13.7–18.3 m (45–60 ft)** overall [MP App. B]. Clear span from tower face to skin ≈60 ft − body radius: S-IC/S-II 43.5 ft (13.3 m), S-IVB 49.2 ft (15.0 m), SM 53.6 ft (16.3 m) [derived]. **4 arms retracted before liftoff (1, 2, 3, 9), 5 at T-0 (4–8)** [MP]. Inflight arms are unlocked at T-15 s. Carrier ejection starts at ¾ in of rise (liftoff switches in the hold-down arms), then carrier withdrawal and swing-back [FM p.8-9].
| # | name / serves | level (ft above deck) | station → z (m) | retraction | confidence |
|---|---|---|---|---|---|
| 1 | S-IC intertank (LOX fill/drain) | 60 | 772 → 22.5 | preflight; 8 s swing; reconnectable from LCC (~5 min); AM: "T-10 s" | verified (FM) / time UNCERTAIN |
| 2 | S-IC forward (pneumatic, electrical, air-conditioning) | 120 | 1516.6 → 41.5 | preflight; **T-20 s** (SA-504 manual; AM says T-19 s); 8 s | verified (FM) |
| 3 | S-II aft (personnel access) | 120–140 | 1606.2 → 43.7 | preflight; retracted earlier in the count "as required" | verified (FM) / time UNCERTAIN |
| 4 | S-II intermediate (LH2 + LOX fill, vents) | 140–160 | 1767–1905 → 47.8–51.3 | inflight; ≤6.4 s | verified |
| 5 | S-II forward (GH2 vent, electrical, pneumatic) | 200–220 | 2506 → 66.6 | inflight; ≤7.4 s | verified |
| 6 | S-IVB aft (LH2 + LOX fill, line-handling device) | 220 | 2760 → 73.0 | inflight; ≤7.7 s | verified |
| 7 | S-IVB forward + IU (vent, IU air-conditioning) | 260–280 | 3203.6–3215.0 → 84.3–84.6 | inflight; ≤8.4 s | verified |
| 8 | Service Module (air-conditioning, vent, coolant) | 300–320 | 3721.6 → 97.5 | inflight; ≤9.0 s | verified |
| 9 | CM access arm + white room (crew) | 320 | 3797.5 → 99.4 | parked at **12°** (≈5 ft off the hatch) from ≈T-43 min; **fully retracted at T-5 min** (09:27 EDT); can re-extend in 12 s | verified (FM, EP-72 log, PAO) / T-43 UNCERTAIN |
| HDA | 4 hold-down arms on deck at I, II, III, IV (E, N, W, S); preload 700,000 lbf (3.11 MN) each; 18,100 kg each; ≈3.35 m (11 ft) tall | FM p.8-9; MP; AM (height) | verified / height UNCERTAIN |
| HDA release | pneumatic separators, all 4 within 0.050 s (backup: explosive nut at 0.180 s). AS-506 released at **range time 0.3 s**, after "all engines thrust OK" at −1.6 s (ignition sequence started at −8.9 s). Controlled-release tapered pins drawn through dies over the first **6 in (15 cm)** of rise (12 pins on SA-504); AS-506 peak ≈400 kN per rod | FM p.8-9; FER Table 2-2, 11-1 | verified |
| TSM | 3 tail service masts on the deck: **TSM 1-2 between I and II (NE side)**, **3-2 between II and III (NW)**, **3-4 between III and IV (SW)**. Counterbalanced towers. At liftoff the umbilical carrier pulls back while the mast rotates upward/away into a protective hood (≈3 s per AM). All hoods closed normally on AS-506 | FM fig. 8-7, p.8-9; FER §6; AM | verified (positions) / timing UNCERTAIN |

## 4. Flame trench and deflector (Pad A)
| item | value | source | confidence |
|---|---|---|---|
| Trench | **58 ft (17.7 m) wide × 450 ft (137 m) long**, N–S, bisects the pad; opens to grade at the **north end**. Depth **42 ft (12.8 m)** = floor at about grade, under the 42 ft-high hardstand. (Shuttle-era KSC sheet: 490 ft long, 58 wide, 42 deep) | FM p.8-9; MP App. B (13 × 18 × 137 m); KSC | verified |
| Deflector | mobile two-way **inverted-V wedge** on rails in the trench, ceramic-coated (4 in / 10 cm). **12 m high, 15 m wide, 23 m long (≈39 × 49 × 75 ft)**, 635 t. [!] FM says 700,000 lb (317 t); MP ch.11 says 13 m high | MP App. B and p.297; FM p.8-9 | verified shape / [!] size |
| Spare deflector | 2 per pad; one in use, one parked north of the launch structure inside the pad area | FM p.8-15 | verified |
| Exhaust direction | split **north and south** along the trench; the clouds roll out from both trench ends | FM; PH S69-39526 (seen from the west, clouds left and right) | verified |
| Water | deflector cooling and quench, ML deck cooling and quench, LUT tower fogging and service-arm quench (1,000,000 gal reservoir). No Shuttle-type sound-suppression system in 1969. NASA caption: ≈28,000 gal/min (106 m³/min) for the deflector and trench. AM: ML water curtain starts 2 s after liftoff | FM p.8-15; NASA caption (facts.json); AM | verified (systems) / flow and timing UNCERTAIN |

## 5. Other big features of LC-39A in 1969
| item | value | source | confidence |
|---|---|---|---|
| No fixed tower | the only tower at launch was the LUT on the ML. The FSS and RSS were added for Shuttle | KSC | verified |
| Mobile Service Structure | 402 ft (122.5 m) high, 135 × 135 ft base. Removed hours before launch to a parking site beside the crawlerway, **≈7,000 ft (2.1 km)** from the pad (it stands on the **south** side of the vehicle when at the pad, opposite the LUT). Out of frame in pad photos | FM p.8-15; MP "Parking position during launch: 2100 m from pad A"; MP ch.13 | verified (distance) / park direction UNCERTAIN (≈W–SW along the crawlerway) |
| Pad shape | eight-sided polygon ≈3,000 ft (914 m) across, ≈¼ sq mi. Concrete hardstand ≈390 × 325 ft (119 × 99 m) at the centre (KSC Shuttle-era figure, same structure) | FM p.8-9; KSC | verified / hardstand size derived |
| Crawlerway ramp | approach **from the south** at a **5 % grade** (42 ft rise → ≈840 ft / 256 m of ramp, derived). Azimuth alignment building in the ramp median ≈700 ft south of the ML pedestals | FM p.8-9, 8-13 | verified |
| LOX sphere | 900,000 gal, **NW quadrant ≈1,450 ft (442 m) from pad centre**; outer Ø ≈69 ft (21 m) | FM p.8-13; KSC (NW corner); DOE/CB&I workshop slide (Ø) | verified / Ø UNCERTAIN |
| LH2 sphere | 850,000 gal, **NE quadrant ≈1,450 ft from pad centre**; outer Ø 70 ft (21.3 m), inner Ø 61.5 ft (18.7 m). RP-1: 3 × 86,000 gal tanks, also NE. 100 ft square burn pond for LH2 boil-off | FM p.8-13; NASA LH2-sphere papers (NTRS 20190028305) | verified |
| Below-pad buildings | PTCR (2 floors, 136 × 56 ft) and ECS room in the fill on the **west** side; high-pressure gas battery on the **east** side | FM p.8-12 | verified |
| Camera sites | 6 sites ≈1,300 ft (400 m) from the vehicle | FM p.8-15 | verified |
| Press site / LCC | ≈3.5 mi (5.6 km) west-southwest | facts.json | verified |

## 6. Apollo 11 ascent cross-check (FER; range zero = 13:32:00 GMT; times are range time, s)
| event | value | source | confidence |
|---|---|---|---|
| Launch azimuth / flight azimuth | pad azimuth **90°**, rolled to **72.058°** east of north (roll ≈ −17.94°) | FER summary | verified |
| Ignition / thrust OK / first motion | −8.9 (start command), −6.4…−5.9 (engines start 5, 1, 3, 4, 2), −1.6 (all thrust OK), **0.3 hold-down release (first motion)**, 0.6 IU umbilical disconnect (T1) | FER Tab 2-2 | verified |
| Tower-clearance yaw | **1.7 → 9.7 s** (yaw away from the LUT, ≈1.25° per the planning literature) | FER Tab 2-2; FM | verified (times) |
| Tower cleared | ≈**T+11–12 s** (≈450 ft of vertical rise, FM). The callout comes just after the yaw | FM p.2-1; facts.json | derived |
| Pitch + roll programme | starts **13.2 s**, roll ends **31.1 s**; outboard engine cant 20.6 s | FER Tab 2-2 | verified |
| T+60 s | altitude ≈6.3 km (derived from Mach 1 at 7.8 km and 66.3 s); space-fixed velocity ≈0.6 km/s (read off FER Fig. 4-2) | derived | UNCERTAIN |
| Mach 1 | **66.3 s**, 7.8 km (4.2 n mi) | FER Tab 4-1 | verified |
| Max q | **83.0 s**, 3.52 N/cm² (735.2 lbf/ft²), 13.6 km (7.3 n mi) | FER Tab 4-1 | verified |
| S-IC CECO | **135.20 s**: 44.0 km, 1,979.0 m/s space-fixed, flight-path angle **22.957°** | FER Tab 2-2, 4-2 | verified |
| Tilt arrest | 160.0 s | FER Tab 2-2 | verified |
| S-IC OECO | **161.63 s**: 66.1 km, 2,764.1 m/s space-fixed, space-fixed FPA **19.114°**, heading 75.439°. Peak acceleration 3.94 g at 161.7 s | FER Tab 2-2, 4-1, 4-2 | verified |
| Pitch at OECO | not tabulated in FER. Earth-relative FPA ≈22° (from the 2,402.7 m/s earth-fixed speed); with α≈0 the nose is ≈22–24° above local horizontal | derived | UNCERTAIN |
| Separation / LET jettison | S-IC/S-II separation 162.3 s; interstage 192.3 s; **LET jettison 197.9 s** | FER Tab 2-2 | verified |
| S-II CECO | **460.62 s** (table cell 460.6): 180.2 km, 5,707.5 m/s, FPA 0.897° | FER Tab 2-2, 4-2 | verified |
| S-II OECO | **548.22 s**: 187.3 km, 6,916.1 m/s, FPA **0.608°**, heading 82.389° | FER Tab 2-2, 4-2 | verified |
| S-IVB 1st cutoff | **699.33 s** (Tab 2-2: 699.34 command): 191.1 km, 7,791.2 m/s, FPA 0.015°; parking-orbit insertion 709.33 s | FER Tab 2-2, 4-2 | verified |

## 7. AS-506 exterior paint (frame z as above; read mainly off PH rollout ~orig 2617 px; vehicle radius used as the ruler)
| zone (z, m) | colour / markings | source | confidence |
|---|---|---|---|
| S-IC base / lower section, z ≈1 → ≈11 | alternating black/white sectors. In the photo a black panel faces the camera, centred on what should be position I, with red vertical "**USA**" on white either side at ±45° (fin lines). Measured black width ≈45° of arc → suggests 4 black (centred I–IV) + 4 white (fin lines). [!] `videos/_lab/saturn-launch/research/summary.md` says 90° sectors, 2 of each | PH | derived [!] |
| S-IC RP-1 tank + intertank | white (the intertank was white on AS-506; black on early vehicles) | PH; summary.md | verified (photo) |
| US flags on S-IC | 2 visible, on adjacent fin lines, at **z ≈24–26** (mid S-IC, LOX-tank area). The far side was not seen, so 2 or 4 flags | PH | derived / count UNCERTAIN |
| S-IC upper (LOX tank top + forward skirt), z ≈32 → 42 | black panel ≈45° wide on the same clocking as the base panel, ≈10 m tall, topped by a **full black ring ≈1–1.5 m** at about z 41–43 (S-IC forward-skirt top or interstage bottom) | PH | derived / exact limits UNCERTAIN |
| S-IC LOX tank | white, frosted on the pad | facts.json | verified |
| S-IC/S-II interstage 42.07→47.63 + S-II 47.63→66.91 | white; red vertical "**UNITED STATES**" on the S-II, z ≈46 → 57, one line near the camera-facing (position I?) side and a second one near the LUT limb; no "USA" on the S-II or S-IVB of AS-506 | PH | verified (lettering) / position UNCERTAIN |
| S-II/S-IVB interstage 66.91→72.63 (corrugated cone) | white with **black quadrant panel(s) ≈90° wide** facing the camera (looks white from the LUT side in S69-39961 → black on I and III?) | PH; S69-39961 | derived / clocking UNCERTAIN |
| S-IVB aft skirt 72.63→74.86 | light grey/silver band | PH | UNCERTAIN |
| S-IVB tank | white | PH | verified |
| Top of S-IVB + IU, up to 85.70 | **black band ≈2.4 m tall** right under the SLA (≈z 83.3 → 85.7); whether the black is the IU alone (0.92 m) or the IU + S-IVB forward skirt is unresolved | PH | derived / UNCERTAIN split |
| SLA 85.70→94.23 | white (the panels had a cork insulation layer, painted white) | PH; S69-39961 | verified colour / cork UNCERTAIN |
| SM | bare aluminium (silver), with lighter radiator areas | PH S69-39961 | verified (photo) |
| BPC over the CM | white | PH S69-39961 | verified (photo) |
| LES tower truss + motor | **white** truss (not red-orange) and white motor case | PH S69-39961 | derived (photo) |
| LUT / crane / ML base | red-orange (international orange) / yellow cab / grey | PH | verified (photo) |

## Summary: the numbers that matter most
- ML base 160 × 135 × 25 ft (48.8 × 41.1 × 7.6 m) with a 45 ft (13.7 m) square hole. It sits on six 22 ft (6.7 m) pedestals plus 4 extensible columns at the pad. Deck ≈47 ft above the hardstand, ≈89 ft (27 m) above grade. The hardstand top is **42 ft above grade (48 ft MSL)**.
- The F-1 nozzles hang into the hole, exits ≈1–2.5 m below the deck (UNCERTAIN).
- The LUT stands **north** of the vehicle and faces **position II**; I = east, III = west, IV = south. Fins and engines 1–4 sit at NE/NW/SW/SE.
- Tower: 40 ft square, 380 ft above the deck, crane top ≈399 ft. Near face **60 ft** and centreline 80 ft from the vehicle axis. Painted red-orange, crane cab yellow.
- Service arms by deck level: 1@60, 2@120, 3@120–140, 4@140–160, 5@200–220, 6@220, 7@260–280, 8@300–320, 9@320 ft. Arms 1, 2, 3, 9 retract before liftoff (9 to 12° from ≈T-43 min, fully back at T-5 min; 2 at T-20 s). Arms 4–8 swing away at liftoff in ≤6.4–9.0 s.
- Hold-down arms at I–IV; release at range time 0.3 s. Tail service masts at NE (1-2), NW (3-2) and SW (3-4).
- Flame trench N–S, 58 ft wide × 450 ft long × 42 ft deep (floor at grade). Two-way wedge deflector ≈39 ft high; exhaust goes north and south.
- LOX sphere NW, LH2 sphere NE, each ≈1,450 ft from pad centre and ≈70 ft in diameter. Ramp from the south at 5 %. The MSS was ≈2.1 km away during launch.
- Ascent: hold-down release 0.3 s, yaw 1.7–9.7 s, tower clear ≈11–12 s, roll 13.2–31.1 s (90° → 72.058°), Mach 1 66.3 s, max q 83.0 s, CECO 135.20 s, OECO 161.63 s (66.1 km, 2,764 m/s, FPA 19.1°), LET jettison 197.9 s, S-II CECO 460.62 s, S-II OECO 548.22 s (FPA 0.61°), S-IVB cutoff 699.33 s.
