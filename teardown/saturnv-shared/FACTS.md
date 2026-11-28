# Saturn V AS-506 + Apollo 11 spacecraft, focus on the Lunar Module LM-5 "Eagle": layout, propulsion, flight, landing

Facts for the Saturn V / LM teardown page and its 60 s film. The exterior of the Saturn V is already researched in `videos/_lab/saturn-launch/research/facts.json` + `summary.md` (geometry, paint, pad, liftoff light) and `videos/MO-XE/SATURN-V/research/ascent.md` (S-II ignition to parking orbit, with quoted table cells). Those numbers are reused here with their keys; only new or corrected ones are argued in full.

**Flags:** [S] sourced (key below) · [D] derived (arithmetic shown) · [E] estimate · [!] sources disagree (the choice is explained).

**Stations, launch vehicle:** `z` = metres above the **F-1 nozzle exit plane** (same frame as `lib3d/craft/saturn_v.py`, `livery.py` and facts.json: z = (Boeing station in + 115.36) × 0.0254). Stack top (LES tip) z = 110.65.
**Stations, LM:** `h` = metres above the **bottom of the footpads, gear deployed, struts not stroked**. LM body axes as Grumman uses them: **+X up** (thrust axis), **+Z forward** (front hatch, porch, ladder), **+Y to the right** of the crew (LM Pilot's side; the Commander stands on the left, −Y) [S NR-LV].

Unit conversions: 1 lb = 0.45359237 kg, 1 lbf = 4.44822 N, 1 ft = 0.3048 m, 1 in = 0.0254 m, 1 n mi = 1.852 km.

**Source key**
| Key | Source |
|---|---|
| FER | Saturn V Launch Vehicle Flight Evaluation Report AS-506, MPR-SAT-FE-69-9 https://www.ibiblio.org/apollo/Documents/lvfea-AS506-Apollo11.pdf (quoted cells in `videos/MO-XE/SATURN-V/research/ascent.md`) |
| FM504 | Saturn V Flight Manual SA-504, MSFC-MAN-504 https://www.ibiblio.org/apollo/Documents/Saturn_V_Flight_Manual_SA_504.pdf (pp. 1-3 ordnance summary, 2-1 sequence, 4-1, 5-1, 5-27/28, 6-1) |
| BOE | Boeing Saturn V configuration drawing, 1 Mar 1967 https://images.nasa.gov/details/9253429 (stations as converted in facts.json) |
| MR | Apollo 11 Mission Report MSC-00171 https://www.nasa.gov/wp-content/uploads/static/apollo50th/pdf/A11_MissionReport.pdf (Table 3-I events; §4.4 transposition; §5.4 landing dynamics; Table 5-I descent events; §9.8, 9.9, 9.13 propulsion and propellant; §16.2.5 alarms) |
| SP-A | NASA SP-4029 Apollo by the Numbers, Apollo 11 ascent table https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11d_Ascent_Phase.htm |
| SP-T | SP-4029 Apollo 11 timeline https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11i_Timeline.htm |
| SP-S | SP-4029 Apollo 11 summary https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_11a_Summary.htm |
| SP-W | SP-4029 Ground ignition weights https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-19_Ground_Ignition_Weights.htm |
| SP-MW | SP-4029 Selected mission weights https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-37_Selected_Mission_Weights.htm |
| SP-K1/K2/K3 | SP-4029 Launch vehicle/spacecraft key facts, pages 18-11 (S-IC, S-II), 18-12 (S-IVB, IU, SM, SLA, LM overall), 18-13 (LM stages, CM, LES) https://www.nasa.gov/wp-content/uploads/static/history/SP-4029/Apollo_18-11_Launch_Vehicle-Spacecraft_Key_Facts.htm (…18-12…, …18-13…) |
| NR-LV | Grumman, Apollo News Reference, "Lunar Module" pp. LV-1–17 https://www.apollojournals.org/alsj/LM04_Lunar_Module_ppLV1-17.pdf |
| NR-MP | Grumman, Apollo News Reference, "Main Propulsion" pp. MP-1–22 https://www.apollojournals.org/alsj/LM09_Main_Propulsion_ppMP1-22.pdf |
| NR-ANAT | Grumman LM Anatomy booklet insert (cutaway legend) https://www.apollojournals.org/alsj/LM25_LM_Anatomy_Booklet_Insert.pdf |
| CSM08 | Apollo News Reference "LM & SLA overview" pp. 61–68 https://www.apollojournals.org/alsj/CSM08_LM_&_SLA_Overview_pp61-68.pdf |
| LM5S | MSC training handout LSG 770-154-10, "Lunar Module Structures, LM-5", May 1969 https://www.apollojournals.org/alsj/a11/a11LM5structures.pdf (p. 1-1 structure, 1-3/1-4 struts, 2-1 descent-stage equipment plan) |
| ALSJ-L | Apollo Lunar Surface Journal, "The First Lunar Landing" https://www.apollojournals.org/alsj/a11/a11.landing.html |
| ALSJ-SE | ALSJ Sun/Earth altitude–azimuth table (Fjeld/Scotti) https://www.apollojournals.org/alsj/alsj-EarthSun_AltAz.html |
| WP-LM | en.wikipedia "Apollo Lunar Module" https://en.wikipedia.org/wiki/Apollo_Lunar_Module |
| WP-E | en.wikipedia "Lunar Module Eagle" https://en.wikipedia.org/wiki/Lunar_Module_Eagle |
| WP-F1 / WP-J2 / WP-SII / WP-SIVB | en.wikipedia "Rocketdyne F-1", "Rocketdyne J-2", "S-II", "S-IVB" |
| FJ | `videos/_lab/saturn-launch/research/facts.json` (own, sourced cell by cell) |
| ASC | `videos/MO-XE/SATURN-V/research/ascent.md` (own, quoted FER/SP-4029 cells) |
| NSSDC | NSSDC photo catalog: AS11-44-6574 (Eagle in landing configuration, lunar orbit) https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_44_6574.html · AS11-44-6642 (ascent stage returning) https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/a11_h_44_6642.html · AS11-40-5927 (LM at Tranquility, Aldrin with EASEP) https://www.nasa.gov/image-detail/amf-as11-40-5927/ |

---

## 0. Corrections and conflicts in our existing files

| File / item | Says | Better value | Why |
|---|---|---|---|
| `lib3d/craft/saturn_v.py` "S-II/S-IVB interstage ullage motors (4 small cylinders)" at r 4.35, z 67.6–70.3, Ø 0.44 | ullage motors | **These are the 4 S-II retrorockets**, not ullage motors [S FM504 p.5-28] | FM504: "four retrorockets … mounted 90 degrees apart in the aft end of S-II/S-IVB interstage between stations 2519 and 2633" = **z 66.91 → 69.81** [D]. Case Ø **9 in (0.229 m)** × 90.68 in, overall 104.68 in (2.66 m), 377.5 lb; body canted ≈3° out, nozzle 9.5° out; **34,810 lbf for 1.52 s**. They fire **forward** (exhaust towards the S-IVB) to back the S-II away; they stay with the S-II. Our station is right, the Ø 0.44 is about 2× the motor (acceptable only if it stands for the fairing), and the name is wrong. `stage2.py` already treats them as S-II retros ("RetroJets2"). |
| `saturn_v.py` comment "S-IC/S-II interstage: 8 S-II ullage motor fairings" | 8 | **4** on AS-504 and later [S FM504 p.1-3, p.5-27] | The code already builds 4. Only the comment is wrong. 89 in × 12.5 in, 22,700–23,000 lbf, 3.71–3.75 s, nozzles just above the first separation plane, canted out 10° [S]. Matches the code (z 42.95–45.21, 10°). |
| S-IVB ullage motors | not in `saturn_v.py` (present in `stage2.py` at az 0/180) | **2** on the aft skirt, **3,390 lbf, 3.87 s**, cases jettisoned at **T+561.0 s (9:21.0)** [S FM504, SP-T] | Add to the hero model for the TLI/ascent shots. |
| `saturn_v.py` LES stations: tower 101.9 → 105.0, skirt 105.0–105.6, motor 105.6 → 110.65 | | FJ (Boeing drawing): tower ≈101.0 → 103.5, **motor skirt bottom z 103.52**, canard base 109.63, tip 110.65 [S BOE via FJ]. SP-K3: LES **33.46 ft = 10.20 m** tall [S] → LES base ≈ **z 100.45** [D]. | The model's tower is ≈1.5 m too tall and the motor ≈2 m too short (motor+canard+nose should be ≈7.1 m, the model has 5.05 m). Re-read the drawing before the hero render [!]. SP-K3 lists LES "diameter 4.0 ft" (1.22 m); the motor case is ≈0.66 m (our 0.33 r), so 4 ft is probably the skirt/flare, not the case [!]. |
| `saturn_v.py` `OUTBOARD_R = 4.5` | "uncertain" | Still **no primary source found** [E] | J-2 circle on the S-II is sourced (17.5 ft Ø → r 2.667 m, FM504) and the code matches. For the F-1s keep 4.5 m and check against photo 0201422 / KSC-69P-168. |
| No LM inside the SLA | — | LM rides **upright** (descent stage down), **gear folded**, held at **4 outrigger-apex pads** to fittings at the **upper/lower SLA panel joint** (z ≈ 87.77 [D]), and the **SPS bell reaches down to the top of the LM** [S CSM08, NR-LV] | See §2b for the stack. |
| `unreal/tests/spacecraft_sizes.json` apollo-lm | mass 15,200 kg, "7.04 m tall" | LM-5 at transposition & docking **15,102 kg** (33,294.5 lb) [S SP-MW]; SP-4029 ground-ignition 33,278 lb = 15,095 kg [S SP-W] [!]. Height **22 ft 11 in = 6.985 m** (NR-LV, SP-K2) vs WP-LM 23 ft 1 in = 7.04 m [!] | Use 6.99 m and 15,102 kg for LM-5. The 15,200 kg is the generic WP figure for the early LMs. |
| WP-E "216 lb (98 kg) of usable fuel remaining" | 216 lb | That is only the **fuel in the tanks**. MR §9.13.1: remaining at engine cutoff, tanks **216 fuel + 458 oxidizer**, manifolds 35 + 61, **total 770 lb (349 kg)**, preflight prediction 957 lb [S MR] | WP misread the table. Use **≈45 s of firing time to depletion** (MR §9.8.3), see §5c. |
| User brief "DPS throttle 10–65 %" | 10–65 % | **Throttleable 10 % to ≈60 %, plus a fixed full-throttle position (FTP) ≈92.5 %**. The band **65 %–92.5 % is forbidden** (cavitating-venturi mixture-ratio errors → chamber erosion) [S NR-MP pp. MP-13/14] | NR-MP (J-mission LM): 9,900 lbf at FTP, throttleable 1,280–6,400 lbf. SP-K3 for LM-5: max 9,870 lbf. WP-LM: 10–60 %. MR: Apollo 11 started PDI at the **13 %** minimum setting [!]. |
| User brief "Sun elevation about 10.8°" | 10.8° | **10.65° at touchdown** (computed for 20:17:39 UTC) [S ALSJ-SE]; **10.8°** is the planning value the launch window was built around [S SP-S] [!] | Use 10.65° for lighting. |
| WP-LM ascent-stage height 2.832 m | 9 ft 3.5 in | NR-LV, CSM08, SP-K3: **12 ft 4 in (3.76 m)** [S] [!] | 10 ft 7 in (descent, gear out) + 12 ft 4 in = 22 ft 11 in exactly, so the Grumman 12'4" is measured from the descent-stage interface plane to the top of the docking tunnel/antenna. WP's 2.83 m is probably cabin structure only. Model the stack to 6.985 m total. |
| SP-K3 "LM ascent stage maximum rated thrust 3,218 lb" | 3,218 | **3,500 lbf (15.57 kN)** [S NR-MP, NR-ANAT, WP-LM] [!] | 3,218 is the ascent oxidizer load figure (NR-MP "3,217 pounds"); SP-4029 row error. |
| Transposition/docking and LM extraction times | | Docking **03:24:03.1** (MR Table 3-I) vs 03:24:03.7 (SP-S); extraction **04:16:59.1** (MR) vs 04:17:03.0 (SP-S) [!] | Seconds-level only; use MR for the film clock. |

---

## 1. Saturn V AS-506 station tables

Overall: 110.65 m (363.0 ft) to the LES tip [S BOE via FJ; SP-K3 363.013 ft]. Liftoff mass 2,938,315 kg at ground ignition (6,477,875 lb) [S SP-W] (FER 2,941,221 kg at S-IC ignition, 2,901,847 kg at first motion [S FER via FJ] [!], the 3 t difference is bookkeeping between the two documents).

### 1a. S-IC (Boeing), z 0 → 42.07, Ø 10.06 (33.0 ft), fin span 19.2 m [S FJ, SP-K1]

| Part | z bottom → top | Diameter | Flag / note |
|---|---|---|---|
| F-1 nozzle exits (5) | 0.0 | inner ≈3.55 (exit area ≈9.9 m²); 12.5 ft = 3.81 over stiffeners | [D] FJ from (F_vac − F_SL)/p₀; [S] NASA caption 12.5 ft |
| Nozzle extension joint + turbine-exhaust manifold torus (area ratio 10 → 16) | ≈2.35 | — | [S] FM504 construction · [E] station |
| Engine fairings (4) with 2 retros each; fins on the fairings | 4.16 → 12.12 | — | [S] BOE |
| F-1 gimbal plane | 5.47 | — | [S] BOE |
| Base heat shield (15-7PH honeycomb, 1 in) | 5.77–5.80 | 10.06 | [S] BOE, FM504 |
| Thrust structure (4 hold-down points on the lower thrust ring) | 5.88 → 11.71 | 10.06 | [S] BOE, FM504 |
| **RP-1 tank** aft dome apex | 8.65 | — | [S] BOE |
| RP-1 tank cylinder | ≈11.71 → 18.90 | 10.06 | [D] dome 3.06 m deep; 5 LOX tunnels pass through it [S FM504] |
| RP-1 forward dome (inside intertank) | 18.90 → ≈21.96 | — | [D] Volume check: 7.19 m cyl + 2 domes ≈ 885 m³ gross vs **216,000 gal = 818 m³** [S FM504] (ullage, tunnels) |
| Intertank (corrugated) | 18.90 → 25.41 | 10.06 | [S] BOE |
| **LOX tank** aft dome apex | 22.54 | — | [S] BOE |
| LOX tank cylinder (2219-T87, ring baffles, 4 He bottles on the baffles) | ≈25.6 → ≈39.0 | 10.06 | [D] Volume ≈1,370 m³ gross vs **345,000 gal = 1,306 m³** [S FM504]. Frosted white on the pad [S FJ]. |
| Forward skirt; LOX dome apex just below the top | 39.0 → 42.07 | 10.06 | [S] BOE |

Masses [S SP-W; kg D]: dry **130,422 kg** (287,531 lb) · LOX **1,499,479 kg** · RP-1 **646,319 kg** · other 2,468 kg · total **2,278,688 kg**.

### 1b. S-IC/S-II interstage, z 42.07 → 47.63 (5.56 m) [S BOE]

Two separation planes: (1) S-IC/interstage at z 42.07 (station 1564 [S FM504]); (2) interstage/S-II at **z 47.63** (station 1760) after 30.5 s. Carries the **4 S-II ullage motors** (§0). Mass at ignition 5,206 kg incl. 610 kg ullage propellant; large ring jettisoned 3,982 kg [S FER via ASC].

### 1c. S-II (North American), z 47.63 → 66.91, Ø 10.06; 81.5 ft (24.84 m) incl. interstage [S SP-K1, FM504]

Layout [S WP-SII, FM504]: aft skirt + conical thrust structure → **LOX tank: a single ellipsoid, 10 m Ø × 6.7 m tall**, no cylinder → its upper half is the **common bulkhead** (two Al sheets + phenolic honeycomb, insulates a 70 °C difference) → **LH2 tank: 6 cylinders (5 × 2.4 m + 1 × 0.69 m)** + ellipsoidal forward dome → forward skirt. LH2 tank volume 36,883 ft³ (1,044 m³) [S AFJ S-II construction page].

| Part | z bottom → top | Flag |
|---|---|---|
| J-2 exits (5; 4 outboard on a 17.5 ft circle = r 2.667, ±7° square; centre fixed) | ≈44.0 | [S] FM504 circle and gimbal · [E] station (model 43.97) |
| LOX aft dome apex (hangs into the thrust cone among the J-2 heads) | ≈47.2 | [D] solved from the stack below |
| LOX equator = bottom of LH2 cylinders | ≈50.55 | [D] |
| **Common bulkhead apex** (bulges up into the LH2 tank) | ≈53.9 | [D] half of 6.7 m |
| LH2 cylinder top (12.69 m of cylinder) | ≈63.25 | [D] |
| LH2 forward dome apex | ≈66.6 | [D] assumes the same 3.35 m dome depth. Volume check: π·5²·12.69 + 2/3·π·5²·3.35 − (common-bulkhead intrusion, same) = 997 m³ vs 984–1,044 m³ [S] ✓ |
| Forward skirt top / S-II-S-IVB plane | 66.91 | [S] BOE |
| Systems tunnel (cables, ≈60 ft long) on the outside | full length | [S] FM504 |

Masses [S SP-W]: dry **36,158 kg** · LOX **371,515 kg** · LH2 **71,720 kg** · total **479,964 kg**.

### 1d. S-II/S-IVB interstage (conical, corrugated), z 66.91 → 72.63, Ø 10.06 → 6.60 [S BOE]; 3,663 kg [S FER]

Holds the **4 S-II retrorockets** (§0) at z 66.91–69.81. Stays with the S-II at separation [S FM504].

### 1e. S-IVB (Douglas), Ø 6.60; 58.63 ft = 17.87 m incl. aft interstage [S SP-K2]

Layout [S FM504 §6]: forward skirt → one tank, **hemispherical domes**, **common bulkhead** (two hemispherical 2014-T6 domes on fiberglass-phenolic honeycomb) with **LOX aft, LH2 forward**, internal waffle with polyurethane blocks → conical thrust structure on the LOX aft dome → J-2. Aft skirt carries the **2 APS modules** and the **2 ullage motors**.

| Part | z | Flag |
|---|---|---|
| J-2 exit (one J-2, ±7° square) | ≈71.3 (inside the aft interstage) | [E] 72.63 − ≈1.3 |
| Aft skirt (APS + ullage) | 72.63 → 74.86 | [S] BOE |
| LH2 tank cylinder | 74.86 → 81.68 | [S] BOE (aft skirt top / forward skirt bottom) |
| LOX tank: lens between the aft dome (r ≈3.2) and the common bulkhead, at the bottom of the tank | ≈72.6 → ≈76.5 | [E]. Volumes **LOX 2,830 ft³ (80.1 m³)**, **LH2 10,418 ft³ (295 m³)** [S FM504 fig. 6-1]. LH2 check: 6.82 m cyl (219 m³) + fwd hemisphere (69 m³) ≈ 288 m³ ✓ |
| Forward skirt | 81.68 → 84.78 | [S] BOE |

Masses [S SP-W]: dry **11,273 kg** · LOX **87,315 kg** · LH2 **19,780 kg** · total **119,119 kg**.

### 1f. Instrument Unit, z 84.78 → 85.70 (3.0 ft), Ø 6.60, **1,939 kg** [S BOE, SP-K2, FER]

### 1g. Engines and solid motors

| Item | Value | Flag |
|---|---|---|
| **F-1** (×5) thrust | **6.77 MN SL** (1,522,000 lbf rated) / **7.77 MN vac**; AS-506 reconstructed 6.67–6.78 MN SL | [S] SP-K1, WP-F1, FER |
| F-1 Isp | 263 s SL / 304 s vac; O/F 2.27 (AS-506 2.24–2.28); Pc ≈70 bar; area ratio 16 (tube bundle to 10, film-cooled extension 10→16) | [S] WP-F1, FER, FM504 |
| F-1 flow | ≈2,590 kg/s each, 12,950 kg/s stage | [S] FER via FJ |
| F-1 gimbal | outboard **±5° square pattern, 5°/s**; centre fixed | [S] FM504 via FJ |
| S-IC thrust at 35–38 s | **7,552,000 lbf = 33.6 MN** | [S] SP-K1 |
| **J-2** S-II (×5) | 230,000 lbf = **1,023 kN** vac rated; stage total at ESC+61 s **5.14 MN** (1,155,859 lbf); Isp 421 s vac; O/F 5.5 → low-EMR shift at **T+498.0 s**; area ratio 27.5; length 3.38 m; exit Ø ≈1.96–2.0 [E: WP envelope 2.01] | [S] SP-K1, WP-J2, ASC |
| J-2 S-IVB | 1st burn **901 kN** (202,603 lbf), 2nd burn 894 kN; ±7° square | [S] SP-K2, FM504 |
| S-IC retros | **8**, 2 per fairing, **75,800 lbf (337 kN) for 0.541 s**, 278 lb grain, canted 7.5°; burn through the fairing nose; fire forward | [S] FM504 |
| S-II ullage | **4**, 22,700–23,000 lbf (≈101 kN), 3.71–3.75 s, 336 lb grain, 89 × 12.5 in, nozzles 10° out | [S] FM504 |
| S-II retros | **4**, 34,810 lbf (155 kN), 1.52 s | [S] FM504 |
| S-IVB ullage | **2**, 3,390 lbf (15.1 kN), 3.87 s, 58.8 lb grain | [S] FM504 |

### 1h. Profile for the modeller (z, radius m)
(0, nozzle exits) → body r 5.03 from z 5.80 to 66.91 → straight cone to r 3.30 at 72.63 → r 3.30 to 85.70 → SLA cone to r 1.955 at 94.23 → SM r 1.955 to 98.17 → CM under BPC to ≈101.7 → LES to 110.65 [S BOE via FJ; same as `saturn_v.py`].

---

## 2. Spacecraft: SLA, CSM, LES

### 2a. Parts
| Item | Value | Flag |
|---|---|---|
| **SLA** | 28.0 ft (**8.53 m**), Ø 12.833 → 21.667 ft (3.91 → 6.60 m); **4 upper panels 21.2 ft (6.46 m)** jettisoned, **4 lower panels 6.79 ft (2.07 m)** fixed; **1.7 in aluminium honeycomb**, covered in **cork 0.030 in**; 1,792 kg | [S] SP-K2, CSM08, SP-W |
| SLA panel hinge line | z 85.70 + 2.07 = **z ≈87.77** | [D] |
| SM | Ø 12.833 ft (3.91 m), 24.583 ft (7.49 m) with bell, SPS bell 9.75 ft (2.97 m); **23,243 kg** fuelled (51,243 lb); SPS **20,500 lbf = 91.2 kN** | [S] SP-K2 |
| SM inside | 6 sectors round a central cylinder (2 He tanks + SPS). SPS propellant (Aerozine 50 / N₂O₄) in 2 oxidizer + 2 fuel tanks (sump + storage each); fuel cells and cryo O₂/H₂ in one sector; sector 1 empty/ballast on A11 | [E] general Apollo CSM literature; verify sector numbers against the CSM News Reference before modelling the cutaway |
| SM RCS | 4 quads × 4 R-4D, 100 lbf each, at 90° | [E] standard Apollo |
| CM | Ø 12.833 ft (3.91 m); 11.417 ft (3.48 m) **incl. docking probe 2.583 ft**; main structure 6.75 ft; heat shield 2.083 ft; 5,557 kg (12,250 lb) | [S] SP-K3 |
| LES | **10.20 m** (33.46 ft); 4,042 kg; LES motor **147,000 lbf (654 kN)**, pitch-control motor 2,400 lbf, **tower-jettison motor 31,500 lbf (140 kN)** | [S] SP-K3, FER. Stations see §0. |

### 2b. LM in the SLA (for the cutaway)
| Item | z | Flag |
|---|---|---|
| LM attach: 4 outrigger-apex pads, tension tie-down straps (pyro), on the panel joint | ≈87.77 | [S] NR-LV ("pads at the apex of the descent stage outriggers mate with attachment fittings in the SLA"), CSM08 · [D] z |
| LM descent stage bottom (gear folded) | ≈85.9 | [D] top deck ≈87.6 minus 1.65 m deck spacing |
| LM top of docking tunnel | ≈91.3 | [D] +3.76 m ascent stage |
| SPS bell exit "down to the top of the LM" | ≈91.4 | [S] CSM08 wording · [D] z. The stack 85.9 → 91.3 fits the SLA with ≈0.2 m to spare: model it tight. |

### 2c. Transposition, docking and extraction (Apollo 11) [S MR §4.4, Table 3-I; SP-T]
| GET | Event |
|---|---|
| 002:44:16.2 | S-IVB second burn (TLI) ignition; 346.83 s |
| 002:50:03.03 | S-IVB cutoff; TLI at 002:50:13.03, **10,834 m/s** (35,545.6 ft/s) space-fixed [S SP-S] |
| 003:05:03.9 | S-IVB manoeuvres to the transposition attitude |
| **003:17:04.6** | **CSM separation** (SM RCS +X, 7.1 s to 003:17:11.7). The same explosive train (28 charge holders) cuts SM/SLA and the upper-panel splices; 4 pyro thrusters (2 pistons per panel) kick the panels for only 2° of rotation, they swing out at **33–60°/s**, the hinges disengage at **≈45°**, spring thrusters push them away [S CSM08]. |
| +20 s | Transposition: CSM drifts ≈70 ft planned (actual ≥100 ft because the autopilot kept stopping the pitch-up), **pitches 180° and rolls** [S MR] |
| **003:24:03.1** | **Docking**, contact ≈0.1 ft/s (3 cm/s), roll index error 2.0°; probe capture then 12 latches [S MR; SP-S 03:24:03.7 !] |
| **004:16:59.1** | **Spacecraft ejection**: SLA tie-down straps cut, preloaded springs push the CSM+LM off at **0.7 ft/s (0.21 m/s)** [S MR §7.4.2, NR-LV; SP-S 04:17:03.0 !] |
| 004:40:01.7 | SPS evasive burn (3 s) [S SP-T] |
| 005:37:47.6 | S-IVB "slingshot" (APS + LOX dump) [S SP-T] |

---

## 3. Saturn V flight timeline (Apollo 11, range zero 13:32:00 UTC, 16 Jul 1969)

Altitude and speed from the SP-A table [S], km and m/s [D]. EF = Earth-fixed, SF = space-fixed (inertial).

| T (s) | Event | Alt (km) | EF (m/s) | SF (m/s) | Flag |
|---|---|---|---|---|---|
| −8.9 / −6.4 | Start command / F-1 no. 5 (centre) ignites, then 1-2-2 | — | — | — | [S] FER via FJ |
| 0.63 | Liftoff (first motion 0.3; MR 0.6) | 0.06 | 0 | 409 | [S] SP-A [!] |
| 1.7 → 9.7 | Tower-clearance yaw | | | | [S] SP-T |
| 13.2 → 31.1 | Roll + pitch programme (roll 90° → 72° azimuth) | | | | [S] FER via FJ |
| **66.3** | **Mach 1** | **7.8** | 321 | 617 | [S] |
| **83.0** | **Max q 735.17 lb/ft² = 35.2 kPa** | **13.6** | 504 | 814 | [S] SP-T |
| **135.2** | **S-IC centre-engine cutoff** (limits accel to ≈4 g) | **44.0** | 1,622 | 1,979 | [S] SP-A, FM504 |
| **161.63** | **S-IC outboard cutoff** (LOX depletion) | **66.1** | 2,393 | 2,764 | [S] |
| 162.30 | S-IC/S-II separation; 8 retros + 4 ullage fire | 66.7 | 2,403 | 2,774 | [S] |
| 164.0 | S-II ignition | | | | [S] SP-T |
| **192.3** | **S-II aft interstage ("skirt") jettison** (≈91 km [E]) | | | | [S] SP-T |
| **197.9** | **LES jettison** (≈95 km [E]) | | | | [S] SP-T |
| 460.62 | S-II centre-engine cutoff (anti-pogo) | 180.2 | 5,305 | 5,708 | [S] |
| 498.0 | S-II mixture-ratio shift | | | | [S] FER |
| **548.22** | **S-II outboard cutoff** | **187.3** | 6,513 | 6,916 | [S] |
| 549.0 | S-II/S-IVB separation (4 S-II retros) | 187.4 | 6,516 | 6,919 | [S] |
| 552.2 | S-IVB 1st ignition | | | | [S] |
| 561.0 | S-IVB ullage cases jettisoned | | | | [S] SP-T |
| **699.33** | **S-IVB cutoff** | **191.1** | 7,388 | **7,791** | [S] |
| **709.33** | **Earth orbit insertion: 186.0 × 183.2 km, 32.521°, 88.18 min** | 191.1 | 7,390 | 7,793 | [S] ASC |
| **9,856.2** | **TLI ignition 002:44:16.2**, 346.83 s, cutoff 002:50:03.03 | | | 10,834 at TLI | [S] SP-S, SP-T |

Masses through ascent: S-IC sep 823,625 kg (before) → S-II ignition 658,363 kg → S-IVB ignition 166,571 kg → orbit ≈135,100 kg [S FER via ASC].

---

## 4. Lunar Module LM-5 "Eagle": structure

### 4a. Overall [S SP-K2/K3, NR-LV, CSM08]
| Item | Value | Flag |
|---|---|---|
| Height, gear deployed | **22 ft 11 in = 6.985 m** | [S] [!] WP 7.04 |
| Width across deployed gear (diagonal) | **31 ft = 9.45 m** | [S] |
| Descent stage height (footpad to interface, gear out) | **10 ft 7 in = 3.23 m** | [S] |
| Descent stage width | 13 ft 10 in (4.22 m) across the body; 14 ft 1 in (4.29 m) at the widest point | [S] NR-LV / CSM08 [!] (blankets vs structure) |
| Ascent stage | **12 ft 4 in (3.76 m)** tall, **14 ft 1 in (4.29 m)** wide incl. tank fairings | [S] see §0 |
| Footpad Ø | **37 in (0.94 m)**, Al honeycomb between spun-Al skins | [S] NR-LV, SP-K2 3.083 ft |
| Contact probes | **67.2 in (1.71 m)** (SP-K2 5.667 ft); probe head "approximately 5 feet below the footpad"; on **3 legs, none on the forward (+Z, ladder) leg** | [S] NR-LV; MR §5.4 names probes on −Y, −Z, +Y only ✓ |
| Masses LM-5 | at T&D **15,102 kg**; at undocking 15,279 kg; at landing **7,327 kg**; ascent stage at liftoff **4,888 kg**, at orbit insertion 2,689 kg, at docking 2,603 kg, after jettison 2,478 kg | [S] SP-MW |
| Dry masses | descent **2,033 kg** (4,483 lb), ascent **2,179 kg** (4,804 lb) | [S] SP-K3 |
| Propellant loaded | DPS **8,248 kg** (18,184 lb: 6,975 fuel + 11,209 oxidizer); APS **2,376 kg** (5,238 lb: 2,020 + 3,218); RCS **288 kg** (634 lb) | [S] MR §9.13 |

### 4b. Descent stage (h from the footpad bottoms)
Structure [S NR-LV, LM5S p.1-1]: **two pairs of parallel beams in a cross**, upper and lower decks **65 in (1.65 m) apart**, beam ends **81 in (2.06 m) from the centre** closed by end bulkheads → **5 equal compartments**: centre = DPS; forward/aft = **oxidizer tanks (fore & aft = ±Z)**; left/right = **fuel tanks (port & starboard = ±Y)** [S NR-ANAT items 102/103]. Struts across the beam ends make **4 triangular quadrants**, giving the **octagon** in plan.

| Part | h | Size | Flag |
|---|---|---|---|
| Upper deck (interstage plane; 4 interstage fittings: 2 on the forward-compartment beams, 2 on the aft beams of the side compartments) | ≈3.23 | octagon ≈4.1–4.2 across flats | [S] NR-LV fittings · [D] h |
| Lower deck | ≈1.58 | | [D] 3.23 − 1.65 |
| DPS tanks (4), titanium, cylindrical with spherical ends, **67.3 ft³ (1.906 m³) each** | inside the 4 arm bays, axis vertical | ≈Ø 1.3 × 1.9 m | [S] volume NR-MP, WP-LM · [E] shape fit (51 in Ø gives 1.88 m length [D]) |
| Supercritical He tank (double-walled sphere), ambient He tank | quadrants | — | [S] NR-MP |
| **DPS** in the centre compartment, on a gimbal ring at the throat plane | throat ≈2.3 [E]; exit ≈0.9–1.0 above the footpad plane [E] | exit Ø ≈1.5 m [E]; columbium radiation-cooled extension from area ratio 16 to **54** [S NR-MP; quick-data 47.4 !]; **crushable, 28 in** | [S] NR-MP |
| Base heat shield (titanium) + 25-layer H-film bellows round the nozzle | bottom | — | [S] NR-LV |
| Ascent-engine blast deflector (Teflon-coated titanium, under the blanket) on the centre compartment top | ≈3.2 | — | [S] NR-LV |
| Quadrant I (right of the ladder, seen from the front): **S-band erectable antenna** stowage | | | [S] LM5S p.2-1 |
| Quadrant II (aft right): **EASEP** (SEQ bay: seismometer + laser reflector) | | | [S] LM5S p.2-1 |
| Quadrant IV (left of the ladder): **MESA** (TV camera, sample boxes, tools), hinged down by a D-ring lanyard from the porch | | | [S] LM5S, NR-LV ("MESA in quad No. 4") |
| Landing radar (antenna under the descent stage) | bottom | — | [S] NR-ANAT 109 |
| Plaque on the forward (ladder) leg strut | | | [S] WP-E (general) |

**Landing gear** [S NR-LV, LM5S]: 4 cantilever assemblies (front, rear, both sides), each = **primary strut** (piston, crushable Al honeycomb, **32 in max stroke**, ball joint to the pad), **2 secondary struts** (compression −12 in at 4,500 lb, tension +16 in at 5,000 lb), deployment truss with **two clock springs** and a downlock, upper end on the **outrigger** truss at the beam ends. Folded at launch; deployed in lunar orbit by **pyro uplock cutters**. Design case 10 ft/s vertical. Footpad straps shear so the pad conforms.
Footpad centre radius from the axis ≈**4.25 m** [D: (9.45 − 0.94)/2].
**Ladder** on the +Z primary strut: **9 rungs, 9 in (0.23 m) apart, rails 20 in (0.51 m) apart**, top 18 in below the porch, bottom **30 in (0.76 m) above the footpad** (Armstrong's "jump") [S NR-LV]. **Porch** 32 × 45 in (0.81 × 1.14 m), corrugated top, over the forward outrigger [S].

### 4c. Ascent stage [S NR-LV unless noted]
| Part | Size | Flag |
|---|---|---|
| Crew compartment: **cylinder 92 in (2.34 m) Ø, 42 in (1.07 m) deep**, axis along Z; floor 36 × 55 in; stations 44 in apart, standing crew (no seats) | | [S] |
| Midsection: 54 in deep, ≈5 ft high, elliptical (minor axis 56 in); **APS engine** in it, its top under a cylindrical cover inside the cabin; 18 in step up | | [S] |
| Aft equipment bay: unpressurised rack cantilevered **33 in** aft; 2 GOX + 2 He tanks on the truss | | [S] |
| **Front hatch** ≈32 in square, swings inboard, below the panels | 0.81 m | [S] |
| **Overhead hatch** ≈33 in Ø; **docking tunnel 32 in Ø × 16 in** (CSM08: 18 in [!]) with drogue under the ring | | [S] |
| **Windows**: 2 **triangular** front windows ≈2 ft² each, canted down and out; **docking window** ≈80 in² above the Commander; double panes, outer coated blue-red (59 layers) | | [S] |
| **APS**: fixed (no gimbal), **3,500 lbf (15.57 kN)**, Pc 120 psia, O/F 1.6, **axis tilted 1.5° toward +Z**, length 47 in (1.19 m), exit Ø 31 in (0.79 m), area ratio 45.6, ablative | | [S] NR-MP, NR-ANAT. Isp ≈311 s [S WP-LM] |
| APS tanks: 1 fuel + 1 oxidizer, **36 ft³ (1.02 m³)** each, **outside the cabin on either side of the midsection** | sphere Ø ≈1.25 m [D] | [S] NR-LV, WP-LM. Side assignment: oxidizer right (+Y), fuel left (−Y) [E: check NR-ANAT poster items 30/71] |
| **RCS**: **4 quads × 4 thrusters, 100 lbf (445 N)** each, at the 4 corners (45° between the axes); 2 aft clusters on the equipment rack | | [S] WP-LM, NR-LV. Descent stage has 4 **plume deflectors** under the down-firing jets [S]. |
| **Rendezvous radar** dish ≈24 in (0.61 m) on the upper beams of the crew compartment (top front) | | [S] position NR-LV · [E] size |
| **S-band steerable** dish ≈26 in (0.66 m) on the side structure | | [S] position NR-LV ("sides of the midsection support … S-band steerable and VHF in-flight antennas") · [E] size/side |
| 2 VHF in-flight antennas, docking target (upper left of the midsection), tracking + docking lights | | [S] NR-LV, NR-ANAT |

### 4d. Thermal skin and colours (the look)
| Area | Material | Look | Flag |
|---|---|---|---|
| Descent stage sides, legs, outriggers | multilayer blanket, ≥25 layers of 0.00015 in aluminised Mylar / **H-film (Kapton)**, hand-crinkled; outer layer **amber Kapton, aluminised on the inside** | **crinkled gold/amber foil**, specular, with taped seams and grommets | [S] NR-LV · [E] colour from AS11-40-5927, AS11-44-6574 |
| Descent stage top deck and upper side panels | **nickel foil + Inconel mesh sandwich** outboard of the blankets (to 1,800 °F) | **dark grey to black, matte metallic** | [S] NR-LV · [E] colour |
| Base heat shield, nozzle area | titanium + nickel-foil/glass-wool blankets | black/dark | [S][E] |
| Footpads, primary struts | aluminium with blanket wrap | silver + gold | [E] photos |
| Ascent stage | micrometeoroid shield of **bare aluminium sheet 0.004–0.008 in** on standoffs over the blanket, with thermal-control coatings | **light grey / grey-beige panels with black areas** (black around the RCS quads and on the front face: Inconel/H-film and black paint) | [S] NR-LV · [E] colours from AS11-44-6574 and AS11-44-6642 (ascent stage in sunlight) |
| Windows | blue-red coated outer pane | blue-violet reflections | [S] NR-LV |
| Saturn V | white with black roll-pattern quarters on the S-IC base and S-IC forward skirt/interstage, black band below the SLA, red "USA" and "UNITED STATES", LOX-tank frost | see FJ | [S] FJ |

---

## 5. Landing (GET = time from range zero)

### 5a. Descent Propulsion System
| Item | Value | Flag |
|---|---|---|
| Thrust at FTP | **9,870 lbf = 43.9 kN** (LM-5) | [S] SP-K3 (NR-MP 9,900) |
| Throttle | continuous ≈10 %–60 %; fixed FTP ≈92.5 %; 65–92.5 % forbidden | [S] NR-MP, WP-LM |
| Gimbal | **±6° in Y and Z** (pitch, roll), trim only, to keep thrust through the c.g. | [S] NR-MP |
| Isp / O/F | ≈311 s / 1.6 | [S] WP-LM, NR-MP |
| Hover thrust at touchdown | 7,327 kg × 1.622 = **11.9 kN ≈ 27 % of FTP** | [D] |

### 5b. Powered descent timeline (Apollo 11)
| GET | Event | Flag |
|---|---|---|
| 100:12:00 | Undocking | [S] MR |
| 101:36:14 | Descent orbit insertion (DPS 30 s, 76.4 ft/s) | [S] MR §9.8.1 |
| 102:32:55 | Altitude 50,000 ft (15.2 km) | [S] MR Table 5-I |
| 102:32:58 | RCS ullage | [S] |
| **102:33:05.0** | **PDI**: DPS at 13 % for ≈26 s, then full throttle; burn **756.3 s** | [S] MR, SP-T |
| 102:36:57–102:38:22 | Yaw to windows-up (radar toward the surface) | [S] MR |
| **102:38:26** (crew call) / 102:38:45 (computer) | **First 1202** ("It's a 1202") | [S] ALSJ-L / MR [!] spoken vs logged; use ALSJ for audio |
| 102:38:50 | Landing-radar updates enabled (< 30,000 ft, < 2,000 ft/s) | [S] SP-T |
| 102:39:14 | Second 1202 (crew) | [S] ALSJ-L |
| ≈102:39:3x | Throttle down from FTP ("better than the simulator") | [S] ALSJ-L; MR logs "throttle recovery" 102:41:53 [!] |
| **102:42:03** | **High gate**: P64 at **7,129 ft (2.17 km), descending 125 ft/s (38 m/s)**; pitch-over, LPD shows the approach into **West crater's boulder field** | [S] MR §5.3, Table 5-I |
| 102:42:58 | **1201** | [S] MR (crew call ≈102:42:19 per ALSJ-L [!]) |
| 102:43:13, 102:43:20 | 1202, 1202 | [S] MR. **5 alarms in total**, Executive overflow: the rendezvous-radar CDUs sent ≈12.8 kpps of meaningless counter interrupts, stealing **≈15 %** of the computer on top of ≈90 % peak load [S MR §16.2.5] |
| 102:43:22 | Landing-point redesignation; Armstrong pitches nearly upright to fly long | [S] MR |
| ≈500 ft (152 m) | **Low gate** (end of approach phase) | [S] MR §5.3 (phase boundary) |
| **102:44:28** | **P66** (rate of descent), manual attitude | [S] MR |
| **102:44:30.4** | **Low-level light: 116 s** of firing left | [S] MR §9.8.3 |
| 102:45:02 | Duke: "60 seconds" (to Bingo = land within 20 s or abort) | [S] ALSJ-L |
| 102:45:17 | "40 feet, down 2½" | [S] ALSJ-L |
| 102:45:31 | Duke: "30 seconds" | [S] ALSJ-L |
| **102:45:39.9 / :40** | **Touchdown / "Contact light"** | [S] MR, ALSJ-L |
| 102:45:41.4 | DPS cutoff ("Shutdown … Engine stop" 102:45:43) | [S] SP-T, ALSJ-L |
| 102:45:58 | "Houston, Tranquility Base here. The Eagle has landed." | [S] ALSJ-L |

### 5c. Touchdown state
| Item | Value | Flag |
|---|---|---|
| Velocity | **1.7 ft/s (0.52 m/s) down, 2.1 ft/s (0.64 m/s) to the crew's left (−Y)**, forward ≈0 | [S] MR §5.4 |
| Gear | right (+Y) and forward (+Z) pads touched almost together → roll left, pitch up; max rock-up ≈2°; struts stroked **< 1 in**; pads sank **2.5–3.5 in (6–9 cm)**, slid 1–3 in | [S] MR §5.4 |
| Attitude | "yawed 13 degrees left" of the planned heading; LM faced roughly **west** (heading ≈257° [E]) with the Sun behind it, so the **ladder side was in the LM's own shadow** | [S] ALSJ-L quote · [E] heading |
| **Fuel left** | **770 lb (349 kg)** in tanks + lines; indicated **≈45 s to depletion** (postflight **50 s** to oxidizer tank 2 depletion); Bingo is 20 s before depletion, so ≈25 s before Bingo. The famous "≈17–20 s" comes from Duke's real-time calls (30 s call at :31, contact at :40 → ≈21 s) and **propellant slosh** that tripped the low-level sensor early | [S] MR §9.8.3, §9.13.1 · [D] |
| Site | **0.67408° N, 23.47297° E**, Mare Tranquillitatis; **6.7 km (21,990 ft) long and 1.4 km (4,440 ft) south** of the target | [S] SP-S, MR §5 |

---

## 6. Liftoff and rendezvous
| GET | Event | Flag |
|---|---|---|
| (prep) | Descent tanks vented after landing by 2 pyro vent valves [S NR-LV] | |
| 124:22:00.79 | **Staging + APS ignition ("fire in the hole")**: (1) **explosive circuit interrupters** cut power/signals between stages; (2) **explosive nuts and bolts** fire at the **4 interstage fittings**; (3) the **explosive guillotine** cuts all wires, cables and water lines; the APS fires while the stages still touch; exhaust hits the **blast deflector** and vents sideways between the stages, the H-film skins ablate and blow off as glittering debris; the descent stage stays as the launch pad | [S] NR-LV (sequence), SP-S (time) |
| — | Ascent stage at liftoff **4,888 kg**: F/W (lunar) = 15.57 kN / (4,888 × 1.622) = **1.96**; initial acceleration **3.2 m/s²**, net up **1.56 m/s²** | [D] |
| 124:29:15.67 | APS cutoff after **434.88 s**: orbit **48.0 × 9.4 n mi (88.9 × 17.4 km)**; 295 lb usable left (≈25 s) | [S] SP-S, MR §9.9 |
| 125:19:35 / 126:17:49.6 / 127:03:51.8 | CSI / CDH / TPI | [S] SP-T |
| **128:03:00** | **Docking** with Columbia (LM in AGS after gimbal lock; 15° excursions at capture) | [S] SP-S, MR §5.6 |
| 130:09:31.2 | Ascent stage jettisoned (left in lunar orbit; fate unknown) | [S] SP-T, WP-E |

---

## 7. Tranquility Base lighting and ground
| Item | Value | Flag |
|---|---|---|
| Sun at touchdown (20:17:39 UTC) | **altitude 10.65°, azimuth 88.8°** (east, behind the LM) | [S] ALSJ-SE (Scotti; Fjeld within 0.5°) |
| Sun at EVA start / end / liftoff | 13.84° / 15.17° / **21.65°**, az ≈88.9° | [S] ALSJ-SE |
| Earth | **altitude ≈59.4°, azimuth ≈272°** (high in the west, ahead of the LM), near first quarter seen from the Moon [E phase] | [S] ALSJ-SE |
| Shadows at touchdown | LM (6.99 m) **≈37 m** long, an astronaut (1.8 m) ≈9.6 m, pointing **west (az ≈269°)** | [D] h / tan 10.65° |
| Surface | fine grey to grey-brown mare regolith, low albedo (≈0.07–0.12), strong **opposition surge** (bright halo around the shadow of the camera/LM, "zero-phase" glow looking down-Sun), dark and contrasty looking up-Sun; small craters, scattered cobbles; boulder field round **West crater** (≈180 m) passed under during the final approach | [E] typical mare photometry · [S] West crater boulder field MR/ALSJ-L |
| Sky | black, no stars visible in sunlit exposures | [S] photos |
| Plume effects | dust blown radially from ≈30 m altitude, no billow (no air), streaks straight out and away; post-landing surface swept and lighter around the pads | [E] ALSJ-L crew comments |

---

## 8. What to model (priority order)

| # | Part | Size to model | Where |
|---|---|---|---|
| 1 | **LM descent stage**: octagon with cross beams, 2 oxidizer (±Z) + 2 fuel (±Y) tanks, DPS on a gimbal ring with the columbium extension, 4 legs with primary/secondary struts, 37 in pads, 3 probes (none at +Z), ladder (9 rungs), porch, MESA in quad IV, EASEP in quad II, S-band erectable in quad I | §4b | h 0 → 3.23 |
| 2 | **LM ascent stage**: 92 in crew cylinder, triangular windows, docking window, front hatch, midsection with the fixed APS (1.5° tilt), 2 APS tanks outside, aft equipment bay, 4 RCS quads, RR dish, S-band steerable, tunnel + drogue | §4c | h 3.23 → 6.99 |
| 3 | **Staging rig**: 4 explosive bolts, guillotine, blast deflector, FITH plume, ablating foil | §6 | — |
| 4 | **SLA + LM stowed**: 4 hinged upper panels (33–60°/s, release at 45°), LM gear folded on 4 outrigger pads at z 87.77, SPS bell down to the LM | §2 | z 85.70 → 94.23 |
| 5 | Saturn V cutaway: S-IC RP-1 below LOX, S-II single ellipsoid LOX + common bulkhead + 6-ring LH2, S-IVB common bulkhead with LOX aft | §1 | z 0 → 85.70 |
| 6 | Solid motors: 8 S-IC retros, 4 S-II ullage, 4 S-II retros, 2 S-IVB ullage | §1g | — |
| 7 | Tranquility ground plate with 10.65° Sun from the east and Earth high in the west | §7 | — |

**Open checks before the final render:** F-1 outboard radius; LES tower/motor split (§0); APS tank sides; S-II and S-IVB dome depths (§1c, §1e are volume fits); ascent-stage panel colours against AS11-44-6574 / 6642.

---

## 9. History (short)
| Item | Value | Flag |
|---|---|---|
| Crew | Neil Armstrong (CDR), Michael Collins (CMP, Columbia), Edwin "Buzz" Aldrin (LMP) | [S] |
| Builders | Saturn V: Boeing (S-IC), North American (S-II, CSM), Douglas (S-IVB), IBM (IU); LM: **Grumman**, Bethpage NY | [S] SP-K1/K2 |
| LM design life | 48 h separated from the CM, max 35 h on the Moon (early LMs) | [S] CSM08 |
| First steps | Hatch open 109:07:33; EVA ≈2 h 14 min (crew back in 111:39:13); 47 lb (≈21.5 kg) of samples | [S] MR |

---

### Con số lên màn hình (gợi ý, viết kiểu Việt)
1. **110,6 m**, **2.938 tấn**: Saturn V lúc đánh lửa (cao gần bằng tòa nhà 36 tầng)
2. **33,6 MN** (≈ 3.400 tấn lực): 5 động cơ F-1 cùng đẩy; mỗi giây đốt **12,9 tấn** nhiên liệu
3. **2 phút 41 giây**: tầng 1 tắt máy ở độ cao **66 km**, tốc độ **2,4 km/s**
4. **11 phút 49 giây**: vào quỹ đạo **186 × 183 km**, tốc độ **7,8 km/s**
5. **10,8 km/s**: tốc độ sau khi đốt đi Mặt Trăng (TLI)
6. **15,1 tấn**, **7 m**: tàu đổ bộ Eagle; vỏ chỉ dày như vài lớp giấy nhôm (**0,1–0,2 mm**)
7. **5 lần báo lỗi 1202/1201**; **12 phút 36 giây** đốt hãm (756 giây)
8. **0,5 m/s**: tốc độ chạm đất; còn **≈45 giây** nhiên liệu (349 kg)
9. **10,65°**: Mặt Trời thấp sau lưng tàu, bóng tàu dài **≈37 m**
10. **15,6 kN**, **435 giây**: động cơ tầng lên (không xoay, không điều tiết) đưa **4,9 tấn** về quỹ đạo **89 × 17 km**
