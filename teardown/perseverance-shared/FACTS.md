# MARS 2020: PERSEVERANCE + INGENUITY (NASA/JPL, launch 30 Jul 2020, landing 18 Feb 2021, rover still driving): FACTS FOR THE 3D TEARDOWN + ~100 s FILM (CRUISE STAGE, AEROSHELL, RANGE-TRIGGER CHUTE, TERRAIN-RELATIVE NAVIGATION, SKY CRANE, ROVER, ARM + CORING DRILL, BIT CAROUSEL, ADAPTIVE CACHING ASSEMBLY, 43 TUBES, THREE FORKS DEPOT, MOXIE, INGENUITY DEPLOYMENT + FLIGHT 1 + FLIGHT 72, JEZERO)

Research date 13/12/2026. Tags: **[S]** sourced (key in §11), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, envelope maths, secondary source or memory; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §9).
The page shows: the Mars 2020 stack taken apart (cruise stage → back shell → descent stage + rover with Ingenuity under the belly → heat shield), the flown EDL of 18 Feb 2021 with a live clock, the sky crane, then the rover with its sampling robots (arm/turret/corer → bit carousel → sample handling arm inside the belly → seal → storage → tube drop), MOXIE, and Ingenuity unfolding from the belly and flying.
Frame [M]: three.js +y up, metres, kilograms, seconds. Cruise stack axis = +y, same layout as MSL (the curiosity-shared stack can be reused at the same scale; Mars 2020 reused the MSL design). Rover frame: +z forward (arm side), +y up; mast near the front corner of the deck, same layout as Curiosity [E photos, check the side before modelling]; MMRTG at the rear; bit carousel at the front of the belly; Ingenuity + debris shield under the belly [S PK].
Time: UTC. "SCET" = when it happened at Mars; "ERT" = Earth-received = SCET + **11 min 22 s** (682 s) on landing day [S PK]. EST = UTC−5, PST = UTC−8, EDT = UTC−4. "E+" = seconds after entry interface **2021-02-18 20:36:50 UTC SCET** [S WONG]. Mars local: LMST/LTST; 1 sol = 24 h 39 min 35.244 s [S PK]. Sol 0 = landing day [S PK].
Unit conversions mine [D]: 1 ft = 0.3048 m, 1 lb = 0.4536 kg, 1 kip = 4.448 kN. Mars g = 3.711 m/s² [E standard].

---

## 1. The vehicle

### 1.1 Flight-system masses (kg)
| Item | Value | Tag |
|---|---|---|
| Launch total | **≈ 4,050** (Wikipedia 4,060.5 kg / 8,952 lb) | [E WP]; [D] 3,360 + 539 + 150 = 4,049 ✓ |
| Cruise stage (fuelled) | **539** | [E WP] (= MSL value) |
| Cruise balance masses | 2 × ~75 kg tungsten (MSL heritage; ejected before entry) | [E heritage, curiosity-shared §1.1] |
| **Entry mass** | **3,360** (MSL 3,150) | [S SEM] |
| Capsule ballistic coefficient | **141 kg/m²** (MSL 132) | [S SEM] |
| Back shell | 575 | [E WP] |
| Heat shield | 440 | [E WP] |
| Parachute | 81 | [E WP] |
| Descent stage, fuelled | **1,070** incl. **~400** hydrazine | [E WP] |
| Lander (powered descent vehicle) wet | **2,090** = rover + fuelled descent stage | [S SEM]; [D] 1,025 + 1,070 = 2,095 ✓ |
| Rover | **1,025** (2,260 lb) incl. 45 kg turret and 59 kg of 7 instruments; weighs **393 kg** on Mars | [S PK] |
| Rover vs Curiosity | +126 kg, chassis +3 cm | [S PK] |
| Ingenuity | **1.8** (Way paper rounds to "2 kg") | [S PK-I], [WAY] |
| Propellant used in powered flight | **298** (est.); **~77 left** at descent-stage impact | [S WAY] |
| Entry-mass check | 3,360 − 2,095 − 575 − 440 = **250** left for chute + entry balance masses (MSL: 6 × 25 kg) | [D]; split unknown |

### 1.2 Cruise stage and aeroshell
| Item | Value | Tag |
|---|---|---|
| Cruise stage | ring "doughnut", solar array on top, spin-stabilised, hole over the parachute cone; same design as MSL | [S PK]; details [E heritage] |
| Cruise | **203 days**, **471 million km**; 4 TCMs planned (2 in the last 45 days) | [S PK] |
| Aeroshell | **4.5 m, 70° sphere-cone** heat shield + biconic back shell + parachute closeout cone (PCC); flew at ~**16°** angle of attack | [S TPS], [MEADS] |
| Heat-shield TPS | **PICA tiles**, **3.18 cm** (1.25 in) thick, 3.05 cm transition tile; tile layout as MSL | [S TPS] |
| Back-shell TPS | **SLA-561V**, **1.27 cm**; Acusil-II on the PCC (1.74 cm nominal) | [S TPS] |
| MEDLI2 | 7 pressure sensors on the heat shield + 1 on the back shell, plus thermocouples and heat-flux sensors | [S MEADS], [PK] |
| Flown heating | peak heating **E+1:08**; peak surface **~1,600 °C**; max heat flux < **89 W/cm²**; recession < **1.9 mm** | [S WAY Fig. 1]; [!] §9.3 |

### 1.3 Parachute, descent stage, sky crane
| Item | Value | Tag |
|---|---|---|
| Parachute | **disk-gap-band, 21.5 m** (70.5 ft), Viking heritage, strengthened | [S PK] |
| Canopy code | red/white gores spell **"Dare Mighty Things"** in binary + JPL coordinates 34°11′58″N 118°10′31″W on the band | [E widely reported, NASA 22 Feb 2021 briefing; not re-read] |
| Peak inflation load | **34.2 kips = 152 kN**; **5.3 g** | [S WAY]; kN [D] |
| Parachute cameras | **3 up-looking** colour cameras on the back shell; 1 down-looking camera on the descent stage; 1 up- + 1 down-looking on the rover | [S PK] |
| Descent stage | **8 Mars Landing Engines** (throttleable, MSL heritage), radar, flyaway | [S PK] |
| TRN hardware | **LCAM** (Lander Vision System camera) + **Vision Compute Element** (RAD750 + Virtex-5 FPGA) | [S PK] |
| Sky crane | starts at **~20 m** (65 ft); nylon cords lower the rover **7.6 m** (25 ft); pyro blades cut them at touchdown | [S PK] |
| Flyaway | estimated **17–22 s**; impact **694 m** away | [S WAY] |

### 1.4 Rover body, mobility, power
| Item | Value | Tag |
|---|---|---|
| Size | **L 3.0 m** (not counting arm), **W 2.7 m**, **H 2.2 m** | [S PK]; WP "2.9 m" [!] §9.8 |
| Wheels | 6, machined aluminium, **Ø 52.5 cm** (Curiosity 50 cm), slightly narrower; **48 grousers**, nearly straight with a gentle curve; skin **2×** Curiosity's thickness | [S PK]; Ø [E WP]; width ≈ 0.38 m [E] |
| Suspension | rocker-bogie, 6-wheel | [S PK] |
| Drive goal | ~200 m per sol on average | [S PK] |
| MMRTG | **45 kg**, **4.8 kg plutonium dioxide**, **~110 W** at launch | [S PK] |
| MMRTG Pu-238 | ≈ 3.3–3.5 kg Pu-238 inside the 4.8 kg oxide | [E] (MSL ratio ~69 %); keep off screen |
| MMRTG now | ≈ 85–95 W | [E] ~4 %/yr decline; keep off screen |
| Batteries | 2 × Li-ion, ~**43 A·h** each, 26.5 kg together | [S PK] |
| Computers | 2 × RAD750 (RCE-A/B) + VCE (third RAD750 + FPGA, TRN, then AutoNav) | [S PK] |
| Cameras | **23** on the spacecraft (19 on the rover) + **2** on Ingenuity = **25** | [S PK] |
| Microphones | **2** (SuperCam + one on the port side for EDL) | [S PK] |

### 1.5 Sampling and Caching Subsystem (SCS): "three robots"
| Item | Value | Tag |
|---|---|---|
| Parts | **Robotic Arm (RA)**; **Turret + Corer**; **Adaptive Caching Assembly (ACA)** inside the front belly | [S SCS], [PK] |
| Robotic arm | **2.1 m** (7 ft; "2 m" in PK text), **5 joints**, bolted to the front | [S PK] |
| Turret | **45 kg** (Curiosity 30 kg): **Corer**, **SHERLOC** (+ WATSON camera), **PIXL**, **gDRT** (gas dust removal tool, small nitrogen tank), **Facility Contact Sensor** | [S PK], [SCS] |
| Corer | **rotary-percussive**; rotary-only or rotary + hammer mode; a **Launch Abrading Bit** sat in the corer at launch | [S PK], [SCS] |
| Core | **Ø 13 mm × 60 mm**, "chalk-size", **10–15 g** average, captured **inside a tube inside the bit** | [S PK] |
| Bit carousel | "flying saucer" at the front of the belly; **9 bits** (coring, regolith and abrading); swaps bits with the corer and passes filled tubes inside | [S PK]; split 7/1/1 [E memory] |
| Adaptive Caching Assembly | **Sample Handling Assembly** (the **0.5 m** internal arm + end effector), **Sample Tube Storage Assembly**, **Dispenser-Volume-Tube (DVT)** assembly (seals, volume probe, tubes), **Sealing Station**, **Vision Station** (CacheCam), **Cover Parking Lot**, all on the Caching Component Mounting Deck | [S SCS], [PK] |
| ACA job | measure volume → image (CacheCam) → install + activate a **hermetic seal** → store; later pull a tube out and **drop it** through the belly | [S PK] |
| Tubes | **43** total, incl. **5 witness tubes** (3 of these stay on the rover) | [S PK], [WP] |
| Tube | titanium, lab-test-tube size; **titanium nitride** (gold) + **alumina** coatings; **bare titanium near the open end** (seal area); serial number; **2 ball locks**; bearing-race flange that shears off the core | [S PIA24306] |
| Abrasion | abrading bit grinds a fresh patch for SHERLOC/PIXL; gDRT puffs dust off | [S PK], [SCS] |
| Cleanliness | sample path built and sealed in a cleanroom behind a belly door; "cleanest set of components" ever sent to Mars | [S PK] |

### 1.6 Science instruments (7, 59 kg)
Mastcam-Z (zoom stereo), SuperCam (laser, **≤ 7 m**, mic hears zaps to **4 m**), PIXL (X-ray, **10 s** per point), SHERLOC (UV Raman; cal target with 5 spacesuit materials + a Martian meteorite), RIMFAX (ground radar), MEDA (weather), **MOXIE** (§5) [S PK].

---

## 2. Launch and cruise
| UTC | Event | Tag |
|---|---|---|
| **2020-07-30 11:50:00** | **Liftoff, Atlas V 541 (AV-088), SLC-41, Cape Canaveral** (7:50 a.m. EDT) | [S WONG], [PK] |
| cruise | 203 days, 471 million km | [S PK] |
| 2021-02-18 | arrival; Earth–Mars **205 million km**, light time **11 min 22 s** | [S PK] |

---

## 3. EDL, 18 Feb 2021 (flown values unless tagged)

### 3.1 Master timeline (SCET at Mars; add 682 s for ERT)
Times: E+ from the flight reconstructions (GNC times minus the EI epoch, TZERO + 540.14 s) [S MEADS], [WAY]; SCET = 20:36:50 + E+ [D]. Altitudes **AGL above the Jezero map** from the GNC reconstruction [S WAY Table 7]; near the ground they are the **descent stage's** height (the rover hangs 7.6 m lower).
| UTC SCET | E+ s | Event | Conditions | Tag |
|---|---|---|---|---|
| ~20:26:50 | −600 | Cruise-stage separation | press kit: 3:38 p.m. EST ERT | [S PK] / [D] |
| **20:36:50** | **0** | **Entry interface** (radius 3,522.2 km) | **128.2 km**, **5,333.6 m/s** planet-relative, γ **−16.18°**, heading 100.3° | [S MEADS], [WONG] |
| 20:37:41 | 50.9 | Guidance start (0.2 g sensed, ~4 s early: thick upper air, up to +150 % density) | 58.9 km, 5,381 m/s, Mach 27.4 | [S MEADS], [WAY] |
| ~20:37:58 | ~68 | **Peak heating** | ~1,600 °C surface | [S WAY] |
| 20:38:12 | 81.7 | Bank reversal 1 (of **3**) | Mach 20.1 | [S MEADS] |
| **~20:38:13–18** | **~83–88** | **Peak deceleration 10.7 g** | Mach 17, q 14.3 kPa, ~22 km AGL | [S WAY]; [!] §9.4 |
| 20:38:32, 20:39:00 | 102.0, 130.0 | Bank reversals 2, 3 | Mach 11.0, 5.7 | [S MEADS] |
| 20:39:30 | 139.5 | Heading alignment | 14.8 km, 1,099 m/s, Mach 4.9 | [S WAY] |
| 20:40:34 | 223.6 | **SUFR**: entry balance masses jettisoned, turn for chute | 13.8 km, 488 m/s, Mach 2.07 | [S MEADS], [WAY] |
| **20:40:51** | **240.6** | **Parachute deploy**, fired by **Range Trigger** (distance-to-target, not speed) | **12.2 km AGL**, **434 m/s**, **Mach 1.81**, q 518 Pa | [S MEADS], [WAY] |
| 20:40:52 | 242.3 | Peak inflation | Mach 1.76, 504 Pa, 152 kN, 5.3 g | [S WAY] |
| **20:41:13** | **263.2** | **Heat-shield separation** (~23 s after chute) | **10.4 km**, **158 m/s**, **Mach 0.63** | [S MEADS], [WAY] |
| 20:41:47 | 297.5 | Radar ground solution | 7.4 km, 103 m/s | [S WAY] |
| **20:42:29** | **339.0** | **Lander Vision System valid** (TRN position fix; LVS works 4.2 → 2.2 km) | **3.7 km**, 87 m/s | [S WAY], [PK] |
| 20:42:37 | 347.3 | MLEs primed | 3.0 km | [S WAY] |
| **20:42:48** | **357.5** | **Back-shell separation** (free fall ~2 s); TRN picks the safest reachable spot | **2.16 km**, **81 m/s**, γ −81° | [S MEADS], [WAY] |
| 20:42:50 | 359.8 | **Powered approach** (8 MLEs, divert to the TRN target) | 1.97 km, 85 m/s | [S WAY] |
| 20:43:20 | 389.5 | Constant-velocity phase | 254 m, 32 m/s | [S WAY] |
| 20:43:24 | 393.8 | Constant deceleration | 119 m | [S WAY] |
| 20:43:30 | 399.7 | Throttle down | 21.7 m, 0.82 m/s | [S WAY] |
| **20:43:32** | **402.2** | **Rover deploy: sky crane starts** | descent stage **19.8 m** AGL, 0.65 m/s | [S WAY] |
| 20:43:41 | 411.2 | Ready for touchdown (rover hanging) | descent stage 13.4 m | [S WAY] |
| 20:43:48 | 417.9 | First wheel contact | descent stage 8.3 m (≈ 7.6 m bridles + rover) | [S WAY] / [D] |
| **20:43:49** | **418.7** | **TOUCHDOWN detected** | **0.77 m/s vertical, 0.04 m/s horizontal** (MEADS: 0.83 m/s total); landed **5 m** from the TRN safe target | [S WAY], [WONG], [MEADS] |
| ~20:43:50–20:44:10 | ~419–440 | Cords cut, flyaway, impact **694 m** away, ~77 kg fuel left | — | [S WAY]; time [E] |
| **20:55:11** | ERT | **Landing confirmed** at Goldstone/Madrid via **MRO** ("pseudo bent pipe"; 3:55 p.m. EST) | — | [S WONG], [PK] |
EI → touchdown **418.7 s ≈ 6 min 59 s** [D] ("seven minutes of terror"). Powered flight from back-shell separation **61 s** [D].

### 3.2 Press-kit "typical" values (pre-flight; use only as a cross-check)
Entry ~19,500 km/h (5.4 km/s); peak heating ~E+75 s at ~1,300 °C; chute ~E+240 s, ~11 km, ~1,512 km/h; heat shield off 20 s later; radar from 7–8 km; LVS 4.2–2.2 km; TRN divert up to **600 m**, fix to **40 m** in **< 10 s** (first fix from 3 images in 5 s, then 1 image/s); back-shell sep ~2.1 km at 306 km/h; 2.7 km/h at 20 m [S PK].

### 3.3 Landing site and light
| Item | Value | Tag |
|---|---|---|
| Landing point ("**Octavia E. Butler Landing**") | **18.4446°N, 77.4509°E** (GNC); NASA/WP **18.4447°N 77.4508°E** (18°26′41″N 77°27′03″E) | [S WAY], [WP]; agree to ~10 m ✓ |
| Ellipse | **7.7 × 6.6 km**; touchdown ~1 km from its centre | [S WP] |
| Ground elevation | ≈ **−2.57 km** (MOLA areoid) | [D] descent stage −2,560.6 m at 7.9 m AGL |
| Jezero | **45 km** crater, ancient river delta on its west side | [S PK] |
| Local time at touchdown | **LMST 15:53** (PK: "3:53 p.m. LMST" ✓), **LTST 15:16** | [D Mars24], [S PK] |
| Season | **Ls 5.6°** (northern spring just begun); Sun–Mars **1.571 AU** | [D] |
| Sun at touchdown | elevation **39.5°**, azimuth **257° (WSW)**; sunset ≈ 18:03 LTST | [D] spherical trig, declination +2.4° |
| Sun disc / irradiance | **0.34°**, **551 W/m²** at the top of the air | [D] 0.533°/1.571, 1,361/1.571² |
| Earth in the sky | **below the horizon** at landing (direct-to-Earth tones stopped ~1 min before touchdown); MRO and MAVEN overhead | [S PK] |
| Method check | the same Mars24 code gives Curiosity's LTST 15:36 / Sun 33.7° (matches curiosity-shared) and Ingenuity flight 1 at LMST 12:33 (matches JPL) | [D] |

---

## 4. On the surface: sampling and the depot

### 4.1 Sampling sequence (how one core is made) [S PK, SCS unless tagged]
1. Bit carousel hands a coring bit (empty tube inside) to the corer on the turret.
2. Arm places the turret on the rock; corer drills (rotary or rotary-percussive), core 13 × 60 mm slides into the tube.
3. Corer shears the core off at the bottom (tube flange), arm brings the bit back to the carousel.
4. Carousel turns, passes the bit inside the belly; the 0.5 m Sample Handling Arm pulls the tube out.
5. Volume probe → CacheCam image → seal dropped in → seal activated (hermetic) → tube to storage.
6. Later, at a depot: Sample Handling Arm takes a tube from storage and **drops it ~89 cm** to the ground through the belly; WATSON on the arm looks under the rover to check it did not roll into the wheel path [S NASA-DROP].

### 4.2 Milestones
| Date (UTC) / sol | Event | Tag |
|---|---|---|
| 6 Aug 2021 / sol 164 | first coring attempt **"Roubion"**: rock crumbled, tube kept only Mars air (later dropped at Three Forks as the "atmospheric" sample) | [S TF-LPSC] tube M2020-164-2; story [E memory] |
| 1 Sep 2021 / sol 190 | **first rock core, "Montdenier"** (rock "Rochette"); twin "Montagnac" ~sol 196 | [S TF-LPSC] tube ID M2020-190-3; [E] Montagnac |
| 29 Dec 2021 | core from South Séítah; **pebbles fell into the bit carousel**, cleared in Jan 2022 | [S PIA25067]; pebble story [E memory] |
| **21 Dec 2022 / sol 653** | **first tube dropped: "Malay"** (igneous core collected Jan 2022) | [S NASA-DROP] |
| **28 Jan 2023 / sol 690** | **Three Forks depot complete: 10 tubes**, the last a **witness tube**; zigzag, **5–15 m** apart; 42 sols, 207.9 m driven, ~4,000 images | [S NASA-TF], [TF-LPSC] |
| Jul 2024 | "Cheyava Falls" rock with "leopard spots"; core "Sapphire Canyon" (later called a potential biosignature, Nature Sep 2025) | [E memory]; keep wording "possible" |
| Jul 2025 | **33 of 43** tubes filled | [S WP] |
| Oct 2026 | Mars driving record: **45.22 km** on 11 Oct 2026 (past Opportunity's 45.16 km) | [S NASA-26] |
| Dec 2026 | **5 empty tubes left**; 3 filled tubes unsealed; latest core at **"Idubi"**, west of Jezero's rim on terrain > 3.7 Gyr old | [S NASA-26]; used ≈ 38 [D] 43 − 5 |
| 10–13 Dec 2026 | **sol 2,064** on 10 Dec → **≈ sol 2,067** on 13 Dec | [S WP] / [D] |
| Jan 2026 | first AI-planned drive (JPL with Anthropic Claude) | [S NASA-26 summary] |
| Jan 2026 | US FY2026 appropriations: **"does not support the existing Mars Sample Return program"**; $110 M kept for "Mars Future Missions"; no date for bringing the tubes home | [S Register 16 Jan 2026 and others] |

---

## 5. MOXIE (Mars Oxygen In-Situ Resource Utilization Experiment)
| Item | Value | Tag |
|---|---|---|
| Size / mass | car-battery size, **17 kg** | [S PK] |
| Process | solid-oxide electrolysis: takes one O atom from each CO2 | [S NASA-MOX]; ~800 °C [E memory] |
| Design rate | **10 g O2 per hour** | [S PK] |
| First run | **20 Apr 2021**, ~**5.4 g** in about an hour | [S WP] / [E] |
| Best | **12 g/h**, purity **≥ 98 %** (2× the original goal) | [S NASA-MOX] |
| Final (16th) run | **7 Aug 2023**, **9.8 g** | [S NASA-MOX] |
| Total | **122 g** in 16 runs (≈ a small dog breathing for 10 h) | [S NASA-MOX] |

---

## 6. Ingenuity

### 6.1 The helicopter [S PK-I unless tagged]
| Item | Value |
|---|---|
| Mass | **1.8 kg** (4.0 lb) on Earth = **0.68 kg** weight on Mars |
| Height | **0.49 m** |
| Rotors | **2 coaxial counter-rotating rotors, 4 carbon-fibre blades, Ø 1.2 m**; **~2,400 rpm** nominal (flight 1 plan **2,537 rpm** [S JPL-PREP]); later flights ran faster (~2,700 rpm [E memory]) |
| Fuselage | **13.6 × 19.5 × 16.3 cm** (tissue-box size) |
| Legs | 4 carbon-composite legs, **0.384 m** each, **0.13 m** ground clearance |
| Power | solar array on top of the rotor mast; **6 Li-ion cells**; ~**350 W** in flight |
| Radio | to Perseverance, up to 1,000 m; PK prints "250 kilobytes per second" [!] §9.10 |
| Cameras | 2 (colour 13 MP horizon camera + B/W downward navigation camera) [E memory for the split] |
| Builders | JPL; AeroVironment (rotor, legs, solar substrate); SolAero (solar panel) |
| Keepsake | postage-stamp swatch of Wright Flyer fabric under the solar panel [E widely reported, not re-read] |

### 6.2 Deployment from the belly (Mar–Apr 2021)
| Date / sol | Step | Tag |
|---|---|---|
| on the belly during landing | Ingenuity lies **horizontal, legs folded**, under a **debris shield**, on the **Mars Helicopter Delivery System** | [S PK-I] |
| **21 Mar 2021 / sol 30** | **debris shield dropped** | [S PIA debris shield] |
| ~26–27 Mar (deployment sol 1) | bolt-breaker releases the launch lock | [S JPL-PREP] plan; date [S excerpt, ±1 d] |
| **28 Mar / sol 37** | cable cutter fires, arm starts rotating Ingenuity down; **2 of 4 legs** snap out | [S JPL "Ingenuity swings down"] |
| **29 Mar** | small motor finishes the rotation, latches **vertical** | [S JPL "Ingenuity goes vertical"] |
| next sol | **last 2 legs** snap into place; batteries topped up from the rover | [S JPL-PREP] |
| **3 Apr 2021 / sol 43** | final link cut: drops ~**13 cm** to the ground; rover drives **~4 m** away so the solar panel sees the Sun | [S JPL first-flight], [deployment animation excerpt]; plan 5 m |
| 3–4 Apr | first night alone (heaters on its own battery) survived | [E] |
| 30-sol test window starts after deployment; airfield **10 × 10 m** | [S JPL-PREP] |

### 6.3 Flight 1, 19 Apr 2021 (sol 58)
| Item | Value | Tag |
|---|---|---|
| Time | **3:34 a.m. EDT = 07:34 UTC**, **12:33 LMST** at Jezero | [S JPL-F1]; UTC [D]; Mars24 check gives LMST 12:33 ✓ ; WP "07:15 UTC" [!] §9.9 |
| Profile | spin-up, climb **~1 m/s** to **3 m**, hover **~30 s** (with a turn per press reports), descend ~1 m/s | [S JPL-PREP], [JPL-F1]; turn [E] |
| Duration | **39.1 s** | [S JPL-F1] |
| Data on Earth | **6:46 a.m. EDT** (10:46 UTC), relayed by Perseverance → MRO | [S JPL-F1] |
| Name | airfield **"Wright Brothers Field"**, ICAO-style code **JZRO** | [S JPL-F1] |
| Sun | elevation ≈ **84°** (near noon) | [D] |

### 6.4 The rest and the end
| Item | Value | Tag |
|---|---|---|
| Plan | up to **5 flights in 30 days** | [S JPL-ACC], [PK-I] |
| Total | **72 flights**, **> 2 h** in the air (≈ 129 min); ~**17 km** flown (WP 17.242 km; NBC "18 km") | [S NASA-END], [JPL-ACC]; minutes + km [E secondary] |
| Longest flight | **704 m** (2,310 ft) | [S JPL-ACC] |
| Max height / speed | 24 m / 10 m/s | [E memory]; keep off screen |
| **Flight 72, 18 Jan 2024** | short vertical hop to **12 m**; descent from **19 s**; back on the ground by **32 s**, link lost; featureless sand fooled the navigation camera → high horizontal speed, hard landing on a ripple slope, pitched and rolled | [S JPL-ACC] |
| Damage | **all 4 blades snapped ~⅓ from the tip**, one torn off at the root; a blade piece lies **15 m west** | [S JPL-ACC] |
| End | announced **25 Jan 2024**, after almost 3 years / ~1,000 sols | [S NASA-END] |
| After | still sends weather + avionics data to Perseverance about **once a week** (Dec 2024) | [S JPL-ACC] |

---

## 7. Visual references (for the model and the film)
| Item | Look | Tag |
|---|---|---|
| Rover | white/cream body like Curiosity but heavier front; mast head with SuperCam's big round eye and the 2 Mastcam-Z zoom cameras | [E photos] |
| Wheels | bare aluminium, **48 straight-ish grousers**, slightly taller/narrower than Curiosity's | [S PK]; colour [E photos] |
| Bit carousel | silver disc ("flying saucer") low at the front of the chassis | [S PK] |
| Sample tubes | slim, shiny white/reflective outer surface, gold TiN, bare titanium rim at the mouth, serial number, a seal cap | [S PIA24306]; "white" look [E photos] |
| Turret | big, crowded: corer + bit, SHERLOC/WATSON, PIXL, gDRT | [S PK] |
| MMRTG | black finned cylinder angled at the rear | [E photos] |
| Ingenuity | grey carbon blades, gold/copper-foil body box, dark solar panel on top, 4 thin legs | [E photos] |
| Parachute | white + orange-red gores with the binary pattern | [E photos] |
| Jezero at landing | flat, rocky floor (Séítah ridges + dark sand to the SW, delta front ~2 km W) | [E photos/maps] |
| Sky | butterscotch, afternoon Sun 40° high in the WSW | [D] §3.3 |
| Photo links | parachute PIA24427 [E number]; sky-crane photo of the rover on cords (descent-stage camera, NASA 19 Feb 2021); depot PIA25340 (final tube); Ingenuity flight-1 shadow and Mastcam-Z video | [S where numbered by NASA pages read] |

---

## 8. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 30 Jul 2020 · 11:50 UTC · Atlas V 541 |
| Cruise | 203 days · 471 million km |
| Entry | 20:36:50 UTC · 5.3 km/s · 128 km · 4.5 m heat shield · 3.36 t |
| Hard | 10.7 g |
| Chute | Range Trigger · Mach 1.8 · 12 km · 21.5 m |
| Heat shield off | Mach 0.63 · 10 km |
| TRN | position fix at 3.7 km · can move the landing spot up to 600 m |
| Back shell off | 2.2 km · 81 m/s · 8 engines |
| Sky crane | ~20 m up · 7.6 m cords · 0.75 m/s |
| Touchdown | 20:43:49 UTC · 6 min 59 s after entry · 15:53 Mars time · news 11 min 22 s later |
| Rover | 1,025 kg · 3 m · arm 2.1 m · turret 45 kg · 110 W |
| Core | 13 mm × 6 cm · 10–15 g · 43 tubes |
| Depot | 10 tubes · 21 Dec 2022 → 28 Jan 2023 |
| MOXIE | 122 g of oxygen · up to 12 g/h |
| Ingenuity | 1.8 kg · rotors 1.2 m · ~2,400 rpm · 3 m · 39.1 s · 72 flights |
| Today | 45 km+ driven · 5 empty tubes left |

---

## 9. Contradictions and choices
1. **Launch mass**: WP 4,060.5 kg; parts sum 3,360 + 539 + ~150 = 4,049 → say **~4 t**; keep the decimal off screen.
2. **Component masses** (back shell 575, heat shield 440, descent stage 1,070, chute 81): Wikipedia only, no primary read → model inputs, not captions.
3. **Peak heating**: PK pre-flight ~1,300 °C at E+75 s vs **flown ~1,600 °C at E+1:08** (Way scorecard) → show **~1,600 °C** only if labelled "flight data"; safest: no temperature.
4. **Peak deceleration time**: scorecard E+1:23 vs reconstruction "peak load" E+87.6 s → **10.7 g at ~E+1:25**.
5. **Entry state**: Way scorecard 5.3247 km/s, γ −15.48° vs MEADS **5,333.6 m/s, −16.18°** at radius 3,522.2 km → **MEADS** (show "5.3 km/s").
6. **Chute speed**: planet-relative **434 m/s** vs air-relative 414 m/s; PK ~420 m/s → **~430 m/s, Mach 1.8**.
7. **Back-shell separation altitude**: PK ~2.1 km, WP "1.9 km", flown **2.16 km** → **2.2 km**.
8. **Rover length**: PK 3.0 m vs WP 2.9 m → **3.0 m**.
9. **Ingenuity flight-1 UTC**: WP 07:15 UTC vs JPL "3:34 a.m. EDT" (= 07:34 UTC) and LMST 12:33 (my Mars24 calc with 07:34 gives 12:33) → **07:34 UTC**.
10. **Ingenuity radio rate**: PK "250 kilobytes per second" (likely kilobits) → don't show.
11. **Sky-crane height**: PK "~20 m", flown descent stage 19.8 m at rover release → **~20 m**.
12. **Touchdown speed**: 0.77 m/s vertical (scorecard) vs 0.83 m/s total (MEADS) vs guidance target 0.75 → **0.75 m/s**.
13. **Ingenuity mass**: 1.8 kg (PK) vs "2 kg" (Way, rounded) → **1.8 kg**.
14. **Depot first drop**: one NASA summary says 20 Dec (sol 652); release body + JPL say **21 Dec 2022, sol 653**.
15. **Ingenuity drop height**: plan "~13 cm" (PK-I "5 inches"; landing PK "6 inches/15 cm") → **~13 cm**.
16. **Bit split**: PK only says 9 bits for coring and abrasion; 7 coring / 1 regolith / 1 abrading is my memory → show "9 bits".

Open items (not found or not read): exact cruise-stage and aeroshell part masses from a primary source; MLE thrust for M2020 (assumed = MSL 3.3 kN max); tube length and mass; SHA degrees of freedom; full Three Forks tube list in order; flight-72 location name; current MMRTG output; Ingenuity max altitude/speed records.

---

## 10. Film beats and physical model suggestions [M]
**EDL**
- Reuse the MSL stack; the cruise stage spins at 2 rpm until 10 min before entry (heritage) [E].
- Guided entry: 3 bank reversals (S-turns) between E+82 and E+130 s; plasma glow peaks ~E+68 s.
- Show a "Range Trigger" HUD: distance-to-target counting down, chute fires when it reaches the trigger value (not at a fixed speed).
- Heat shield drops at E+263 s; the LCAM view then shows the ground with matched landmarks (green dots) from E+339 s at 3.7 km; a map pin jumps from "ellipse" to "safe target" at back-shell separation.
- Back shell + chute fall away; descent stage free-falls ~2 s, lights 8 MLEs, diverts.
- Sky crane: rover on **3 cords + umbilical**, 7.6 m, pendulum period 2π√(7.6/3.711) = **9.0 s** [D]; descent stage holds 0.75 m/s; thrust ≈ (1,025 + ~780 kg) × 3.711 ≈ **6.7 kN** [D/E, descent-stage mass after 290 kg burnt]. Cut at 20:43:49, flyaway 694 m.
- Clock overlay: SCET and ERT (+11:22) side by side.

**Sampling cutaway**
- Core in section: bit with tube inside, percussion pulses, 6 cm core; shear-off; bit back into the carousel; inside the belly the 0.5 m arm moves tube → volume probe → CacheCam → seal → storage rack.
- Depot: tube falls 89 cm, rolls a little, WATSON peeks under the rover; zigzag 10-tube layout 5–15 m apart.

**MOXIE**
- A small box breathing CO2 in, O2 counter rising to 122 g; "12 g/h" peak.

**Ingenuity**
- Belly unfold: shield drop → swing down with 2 legs → vertical latch → 2 more legs → 13 cm drop → rover backs away 4 m.
- Flight 1: rotors spin up to 2,537 rpm, 1 m/s climb to 3 m, hover, land; total 39.1 s; Sun near overhead (84°), short shadow (the famous shadow photo).
- Flight 72 (optional epilogue): 12 m hop, featureless sand, hard landing, blade tips broken; "72 flights instead of 5".

**Light and scene**
- Touchdown at LTST 15:16: Sun 39.5° high, azimuth 257° (WSW), shadows pointing ENE; Ls 5.6°, clear-ish spring sky.

---

## 10a. Do NOT claim (keep off screen)
- Any exact launch mass decimal (4,060.5 kg) or the Wikipedia part masses as facts.
- "Samples will return to Earth in 20xx": MSR was not funded in FY2026; no return date exists (Dec 2026).
- "Perseverance found life": Cheyava Falls/Sapphire Canyon is a *potential* biosignature only.
- "MOXIE made enough oxygen for astronauts": 122 g in total is a tech demo.
- "Ingenuity crashed because of a dust storm" or "it is dead": it was a navigation/terrain failure, and it still transmitted data after the end.
- Ingenuity max altitude (24 m), max speed (10 m/s), total airtime decimal, exact km: memory/secondary only.
- Heat-shield temperature without saying "flight data" (1,600 °C flown vs 1,300 °C predicted).
- "First tiled heat shield" (that was MSL) or "new parachute design" (it is Viking-heritage DGB, strengthened).
- "4.8 kg of plutonium-238" (it is 4.8 kg of plutonium dioxide).
- MMRTG output today; current odometry as a hard number after 30 Oct 2026 (say "over 45 km").
- The 7/1/1 bit split; tube length/mass.
- "Landed on the delta" (it landed on the crater floor ~2 km from the delta front).
- Wikipedia's 07:15 UTC for flight 1.

---

## 11. Sources (key)
- [PK] NASA/JPL, *Mars 2020 Perseverance Landing* press kit, Jan 2021 (jpl.nasa.gov/news/press_kits/mars_2020/download/mars_2020_landing_press_kit.pdf), text extracted with pdftotext: quick facts, EDL narrative and milestones, rover, SCS, cameras, MMRTG, MOXIE. Also the *Launch* press kit (…/mars_2020_launch_press_kit.pdf).
- [PK-I] NASA/JPL, *Ingenuity Mars Helicopter Landing* press kit (jpl.nasa.gov/news/press_kits/ingenuity/download/ingenuity_landing_press_kit.pdf): mass, rotor, legs, power, deployment plan, flight plan.
- [WAY] D. Way et al., "Assessment of the Mars 2020 Entry, Descent, and Landing Simulation", AIAA 2022 (NTRS 20210024480, ntrs.nasa.gov/api/citations/20210024480/downloads/Mars2020_Flight_Mechanics_Simulation_Paper_v3.pdf): Fig. 1 as-flown scorecard (10.7 g, chute 12.2 km / 433 m/s, 34.2 kips, HS sep 10.4 km Mach 0.63, BSS 2.2 km 81 m/s, TD 0.77 m/s, flyaway 694 m, 298 kg / 77 kg), Table 7 GNC reconstruction (times, AGL, lat/long).
- [MEADS] C. Karlgaard et al., "Mars 2020 MEDLI2 / MEADS trajectory, aerodynamics and atmosphere reconstruction" (NTRS 20210024320, ntrs.nasa.gov/api/citations/20210024320/downloads/MEADSreconstruction.pdf): EI radius 3,522.2 km, 128.22 km, 5,333.6 m/s, −16.18°, event table with Mach and q, TD 0.828 m/s, upper-air density +150 %.
- [WONG] M. Wong et al., "Mars 2020 Perseverance Trajectory Reconstruction and Performance from Launch through Landing", AAS 21-518 (NTRS 20230006978, abstract): launch 11:50:00 UTC, EI 20:36:50 SCET, landing 20:43:49 SCET, confirmation 20:55:11 ERT.
- [SEM] J. Corliss & K. Edquist, "Mars Sample Return SRL and EEV", 2021 Summer EDL Seminar (NTRS 20210017965): MSL vs Mars 2020 table (entry mass 3,360 kg, β 141 kg/m², chute 21.5 m, wet lander 2,090 kg).
- [TPS] "Development and Sizing of the Mars 2020 Thermal Protection System", AIAA Aviation 2022 (NTRS 20220006688): 4.5 m 70° sphere-cone, PICA 3.18 cm, SLA-561V 1.27 cm, Acusil-II.
- [SCS] R. C. Moeller et al., "The Sampling and Caching Subsystem (SCS) for the Scientific Exploration of Jezero Crater by the Mars 2020 Perseverance Rover", Space Sci. Rev. 217, 5 (2021), doi 10.1007/s11214-020-00783-7 (abstract read): RA, turret, corer, Launch Abrading Bit, gDRT, FCS, ACA parts.
- [PIA24306] JPL "Anatomy of a Sample Tube" (jpl.nasa.gov/images/pia24306-anatomy-of-a-sample-tube/); [PIA25067] "Perseverance's Bit Carousel" (29 Dec 2021 core).
- [NASA-DROP] NASA/JPL "NASA's Perseverance Rover Deposits First Sample on Mars Surface" (Dec 2022): 21 Dec 2022, sol 653, Malay, 89 cm drop, WATSON check. [NASA-TF] NASA "NASA's Perseverance Rover Completes Mars Sample Depot" (28 Jan 2023, sol 690, witness tube, zigzag 5–15 m) + NASA blog excerpt (42 sols, 207.93 m, 4,000 images); [PIA25340] final tube.
- [TF-LPSC] J. R. Christian et al., "Mars Sample Return: Three Forks Depot Sample Record Inventory", LPSC 2024 #1284 (pds-geosciences.wustl.edu/workshops/LPSC2024/1284.pdf): tube names/IDs, Dec 2022–Jan 2023.
- [NASA-MOX] NASA/JPL "NASA's Oxygen-Generating Experiment MOXIE Completes Mars Mission" (6 Sep 2023): 122 g, 16 runs, 12 g/h, 98 %, 7 Aug 2023 9.8 g.
- [JPL-PREP] JPL "NASA Ingenuity Mars Helicopter Prepares for First Flight" (Mar 2021): 6-sol deployment, 13 cm, 2,537 rpm, 3 m, 30 s, 10 × 10 m airfield. JPL images "Ingenuity swings down" (28 Mar 2021, sol 37), "Ingenuity goes vertical" (29 Mar), "Ingenuity's complete deployment" (26 Mar–3 Apr, rover 4 m away); NASA photojournal "Perseverance rover drops its debris shield" (21 Mar 2021, sol 30).
- [JPL-F1] JPL "NASA's Ingenuity Mars Helicopter Succeeds in Historic First Flight" (19 Apr 2021): 3:34 a.m. EDT, 12:33 LMST, 3 m, 30 s hover, 39.1 s, data 6:46 a.m. EDT, Wright Brothers Field, JZRO.
- [NASA-END] NASA "After Three Years on Mars, NASA's Ingenuity Helicopter Mission Ends" (25 Jan 2024). [JPL-ACC] JPL "NASA Performs First Aircraft Accident Investigation on Another World" (11 Dec 2024): flight 72 profile, blades, 15 m, 704 m, weekly data.
- [NASA-26] NASA "NASA's Mars Rovers Close Out Year of Records, New Science" (8 Dec 2026): 45.22 km on 11 Oct 2026, 5 empty tubes, Idubi; NASA blog 12 Oct 2026 (distance record).
- [WP] en.wikipedia "Mars 2020" and "Perseverance (rover)" (read 13 Dec 2026): part masses, 4,060.5 kg, ellipse 7.7 × 6.6 km, coordinates, wheel 52.5 cm, 33/43 tubes (Jul 2025), sol 2,064 (10 Dec 2026), 45.25 km (30 Oct 2026), Ingenuity totals.
- MSR funding: The Register 16 Jan 2026 "Congress throws NASA a lifeline, leaves Mars sample mission to die in the dust"; Planetary Society FY2026 budget article (search excerpts).
- My computations: EDL SCET = 20:36:50 + (GNC time − 540.14 s); Mars24 (Allison & McEwen 2000) local time and Sun position at 18.4446°N 77.4509°E, 20:43:48.7 UTC (validated on the Curiosity landing and Ingenuity flight 1); mass sums; sky-crane pendulum and thrust.
