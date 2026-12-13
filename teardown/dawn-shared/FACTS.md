# DAWN (NASA / JPL / Orbital Sciences, launch 27 Sep 2007, Vesta 2011–2012, Ceres 2015–2018, ended 1 Nov 2018): FACTS FOR THE 3D TEARDOWN + ~100 s FILM (3 NSTAR ION ENGINES, XENON TANK, 19.7 m SOLAR WINGS, REACTION WHEELS + HYDRAZINE, FRAMING CAMERA / VIR / GRaND, SPIRAL ORBITS AT VESTA AND CERES, RHEASILVIA, OCCATOR, AHUNA MONS)

What the page shows: the bus taken apart (graphite cylinder with the xenon and hydrazine tanks inside, 3 gimballed ion thrusters on one face, HGA on another, instrument deck, 4 reaction wheels, 12 small hydrazine thrusters); the ion engine in section (xenon in, plasma, grids, blue beam) with a live thrust/power/Isp panel; the solar wings unfolding to 19.7 m; the trajectory Earth → Mars flyby → Vesta → Ceres with a thrust-time and Δv counter; the spiral-down orbit ladders at Vesta and Ceres; the wheel failures and the hydrazine running out; three discoveries (Rheasilvia, Occator bright spots, Ahuna Mons).

Research date 13/12/2026. Tags: **[S]** sourced (key in §11), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, envelope maths, secondary source or memory; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §9).
Frame [M]: three.js +y up, metres, kg, s. Spacecraft axes of the papers [S RAY06]: instruments look along **+z**; HGA on **+x**; solar wings on the **±y** panels, turned about their long axis (y) to face the Sun; ion thrusters on the panel opposite the HGA, i.e. firing out of **−x** (push toward +x) [E photos]. Map spacecraft +z → model −y (camera deck looks down at the body) [M].
Time: UTC. PDT = UTC−7, PST = UTC−8, EDT = UTC−4. Ceres GM ≈ 62.6 km³/s², mean radius ≈ 470 km; Vesta GM ≈ 17.29 km³/s², mean radius ≈ 263 km [E memory of Park 2016 / Russell 2012 values, used only for the orbit checks].
Unit conversions are mine [D]: 1 mi = 1.609 km, 1 lb = 0.4536 kg, 1 mph = 0.447 m/s, g0 = 9.80665 m/s².

---

## 1. The vehicle

### 1.1 Mass budget (kg)
| Item | Value | Tag |
|---|---|---|
| Launch total | **1,217.7** (2,684.6 lb) | [S PK07], [PK11], [PK15]; "1218 kg" [S RG18] |
| Dry spacecraft | **747.1** (1,647.1 lb) | [S PK07] |
| Xenon loaded | **425** (937 lb); tank capacity **450 kg** (titanium-lined, composite-overwrapped) | [S PK07], [RAY06] |
| Hydrazine loaded | **45.6** (100.5 lb); tank capacity 45.4 kg in the 2006 design | [S PK07] / [S RAY06]; [!] §9.6 |
| Mass check | 747.1 + 425 + 45.6 = 1,217.7 | [D] ✓ |
| Design breakdown (2006, before growth) | structure 108, IPS 129, power 204, ACS 37, RCS 14, thermal 44, CDHS 21, telecom 28, harness 82, balance 13 → dry spacecraft 680; FC 11, GRaND 10, VIR 24 → dry flight system 725 | [S RAY06 Table 2]; sums [D] ✓ |
| Each solar wing | **~63** (139 lb) | [S PK07] |
| Each ion thruster | **8.9** (20 lb) | [S PK07] |
| Xenon used | ~401 kg by Jun 2016; **~416 kg by Jun 2018** (≈ 9 kg left near the end) | [S GR16], [RG18]; left [D] |
| Xenon at Vesta approach / at Ceres capture | 189 kg (May 2011) / 40 kg (Mar 2015) | [S PK11], [PK15]; [!] §9.7 |

### 1.2 Bus and structure
| Item | Value | Tag |
|---|---|---|
| Bus | **1.64 m long × 1.27 m wide × 1.77 m high** | [S PK07] |
| Stowed length (wings folded) | **2.36 m** | [S PK07] |
| Wingspan deployed | **19.7 m** (64 ft 9 in) tip to tip; quick facts round it to "20 m (65 ft)" | [S PK07], [PK11]; [!] §9.1 |
| Core | **graphite-composite cylinder**; xenon tank + hydrazine tank inside it; load path straight to the launch adapter | [S PK07], [RAY06] |
| Panels | aluminium honeycomb with aluminium (or composite) face sheets; most boxes on the ±y panels; ammonia heat pipes, louvres, MLI blankets | [S RAY06] |
| Builder | Orbital Sciences (bus, integration; STAR-2 / LEOStar-2 heritage); JPL supplied the ion propulsion system | [S RAY06] |
| HGA | **1.52 m** parabolic, fixed (not articulated), on +x; X-band, 100 W TWTA; 3 low-gain antennas on +x, +z, −z; one antenna at a time | [S PK07], [RAY06] |
| Computer | RAD6000, 8 Gbit memory; downlink 10 b/s – 124 kb/s | [S PK07], [RAY06] |

### 1.3 Ion propulsion system (IPS)
| Item | Value | Tag |
|---|---|---|
| Engines | **3 × NSTAR-type** 30 cm xenon gridded ion thrusters (Deep Space 1 heritage); **only one fires at a time**; 3 needed for lifetime + spare | [S PK07], [RAY06] |
| Size each | **33 cm long, 41 cm Ø** (incl. mount); 30 cm beam diameter; 8.9 kg | [S PK07]; [!] §9.3 (Ceres kit says 30 cm Ø) |
| Mounting | each on a **2-axis gimbal**, to follow the centre-of-mass shift and to steer attitude while thrusting | [S PK07], [RAY06] |
| Electronics | 2 power-processing units + 2 control interface units, cross-strapped | [S RAY06] |
| Throttle range | **0.5 kW → 19 mN** up to **2.6 kW → 92 mN** (PPU input power) | [S RAY06]; press kits "19 to 91 mN" [!] §9.2 |
| Specific impulse | **≈ 1,900 s (low throttle) to ≈ 3,100–3,200 s (full)** | [S RAY06 "3200 to 1900 s"]; DS1 full-power point ≈ 3,100 s [E memory]; [!] §9.2 |
| Exhaust speed | ≈ **30 km/s** at full power (3,100 s × g0) — "7 to 10 times a chemical rocket" | [D] / [S PK15] |
| Xenon flow at full thrust | **3.25 mg/s** (~10 oz per day) | [S PK07]; check: 0.092 N / 3.25 mg/s = 28.3 km/s ≈ Isp 2,890 s incl. cathode flow [D] |
| Acceleration | full thrust on 1,218 kg = **7.6 × 10⁻⁵ m/s²**; **0 → 60 mph (97 km/h) in ~4 days** | [S PK07]; [D] 26.8 m/s ÷ 7.6e-5 = 4.1 d ✓ |
| Xenon density in the tank | **1.5 × water** (supercritical, ~1.5 g/cm³) | [S PK15] |
| Thrust time, whole mission | **51,385 h = 5.9 years**, ≈ **54 %** of its time in space | [S NASA-H], [BYN]; [D] 51,385 h = 2,141 d; to Sep 2018 ≈ 53.6 % ✓ |
| Thrust time milestones | 979 days by Vesta orbit start (Aug 2011); 1,885 days by Ceres orbit | [S PK11], [PK15] |
| Total Δv from the IPS | **≈ 11.5 km/s** ("almost 11.5 km/s", Jun 2018) — a record for on-board propulsion | [S RG18]; [!] §9.4 |
| Δv check | 11.5 km/s from 1,218 → ~800 kg means average exhaust ≈ 27.5 km/s (Isp_avg ≈ 2,800 s), inside the throttle range | [D] ln(1,217.7 / 801.7) = 0.418 |
| Δv milestones | 4.3 km/s by 5 Jun 2010 (passed DS1's record); 6.4 km/s by 3 May 2011 (Vesta approach); > 11.0 km/s by Jun 2016 | [S PK11], [GR16] |
| Mars gravity assist | **+2.6 km/s** (heliocentric), free | [S GR16], [RG18]; PK11 "9,330 km/h" = 2.59 km/s [D] ✓ |
| Comparison | total ion Δv ≈ what the whole Delta II gave it (9 boosters + 3 stages) | [S PK07] |

### 1.4 Power
| Item | Value | Tag |
|---|---|---|
| Wings | **2 × (8.3 m × 2.3 m)**; **18 m² active** each; **5,740 cells** per wing (11,480 total [D]); InGaP/InGaAs/Ge triple-junction, ~28 % | [S PK07], [RAY06] |
| Output | **10.3 kW at 1 AU** (">10 kW"); **1.3 kW at 3 AU** (end of life) — sunlight at Ceres ~1/9 of Earth's | [S RAY06], [PK07] |
| Buses | 80–140 V for the IPS, 22–35 V for everything else | [S RAY06] |
| Battery | **35 A·h NiH2** | [S PK07] |
| Wing geometry check | 2 × 8.3 + 1.27 (bus) = 17.9 m → ≈ 0.9 m per yoke/gimbal stand-off to reach 19.7 m | [D] / yoke [M] |
| Full-throttle limit | below max throttle beyond ~2 AU (planned) | [S RAY06] |

### 1.5 Attitude control
| Item | Value | Tag |
|---|---|---|
| Reaction wheels | **4** reaction-wheel assemblies (3 needed for full 3-axis control) | [S PK07] |
| RCS | **12 × 0.9 N hydrazine thrusters**, 2 strings of 6, pairs along +x, −x, −z | [S PK07], [RAY06] |
| Sensors | 2 star trackers, 3 two-axis IRUs (gyros), 16 coarse sun sensors | [S PK07] |
| Wheel failures | **#1 17 Jun 2010** (cruise); **#2 8 Aug 2012** (Vesta, delayed departure ~9 days); **#3 23 Apr 2017** (Ceres) | [S NASA-H], [JPL-RW12], [JPL-RW17] |
| Workarounds | "hybrid" control (2 wheels + hydrazine) tested 13 Nov 2013; hydrazine-only modes; low-orbit plans redesigned to save hydrazine | [E WP], [JPL-RW17] |

### 1.6 Instruments (all boresighted along +z)
| Instrument | Key numbers | Tag |
|---|---|---|
| **Framing Camera (FC) × 2** (MPS Göttingen + DLR Berlin + TU Braunschweig; Germany) | 2 identical separate cameras (one in use, one spare); **150 mm, f/7.9** refractor; clear + **7 colour filters** (visible to near-IR); 8 Gbit each; 1024 × 1024 CCD, ~5.5° field, ~93.7 µrad/pixel (= 20 m/px at 210 km) | [S PK07], [PK15]; CCD/FOV [E memory, Sierks 2011]; m/px [D] |
| **VIR** (ASI, built by Galileo Avionica / Selex, INAF) | visible + IR imaging spectrometer, **> 400 bands**, ~0.25–5 µm; Rosetta VIRTIS heritage; 6 Gbit | [S PK07], [RAY06] |
| **GRaND** (Los Alamos; ops/team at PSI Tucson) | gamma-ray + neutron detector, **21 sensors**, BGO crystal + CdZnTe array + borated plastic / Li-glass scintillators; senses the top **~1 m**; footprint FWHM ≈ 1.5 × altitude; no internal storage | [S PK07], [RAY06] |
| Gravity science | X-band Doppler/range to the DSN; maps mass inside Vesta and Ceres | [S PK07] |

---

## 2. Launch and cruise
| UTC | Event | Tag |
|---|---|---|
| **2007-09-27 11:34** | **Launch**, Delta II **7925H-9.5** (9 GEM-46 boosters, 6 lit on the pad), Star 48 third stage, **SLC-17B Cape Canaveral** (07:34 EDT); third stage spun to ~50 rpm before separation | [S PK11], [RG18], [RAY06]; spin [S PK07]; [!] §9.5 |
| +54 min 14 s | 2nd-stage cutoff #2 (planned), parking orbit 184 km before the Star 48 burn | [S PK07] |
| 2007-12-17 | cruise starts; full-power thrusting Dec 2007 – Oct 2008 (~270 days nearly continuous) | [S PK11], [RG18], [NASA-H] |
| **2009-02-18 00:28** | **Mars flyby**, closest approach **542 km** (337 mi); FC + GRaND calibration; +2.6 km/s | [S NASA-H], [E WP time]; [!] §9.8 |
| 2009-06 | thrusting toward Vesta resumes | [S RG18] |
| 2010-06-05 | passes DS1's ion-Δv record (4.3 km/s) | [S PK11] |
| 2010-06-17 | reaction wheel #1 fails | [S NASA-H] |
| 2011-05-03 | Vesta approach begins at 1.21 million km; 189 kg xenon left | [S PK11] |

---

## 3. Vesta (16 Jul 2011 – 5 Sep 2012)

### 3.1 Body
| Item | Value | Tag |
|---|---|---|
| Size | **572.6 × 557.2 × 446.4 km** (Dawn); pre-Dawn 578 × 560 × 458 km; "525 km diameter" | [E memory Russell 2012] / [S PK11], [PK15] |
| Rotation | **5.34 h** | [S PK11] |
| Interior | differentiated: iron core **107–113 km** average radius | [S RUS12 abstract] |
| Bulk density | ≈ **3.46 g/cm³** | [E memory Russell 2012] |
| Surface gravity | ≈ **0.25 m/s²** (1/40 g) | [D] GM / r² |
| HED meteorites | Dawn's spectra (pyroxene) confirm Vesta as the parent body of the **howardite–eucrite–diogenite** meteorites | [S RAY06 hypothesis], [RUS12] / [E] |

### 3.2 Arrival, orbits, departure
| Phase | Dates | Altitude | Period | Tag |
|---|---|---|---|---|
| **Capture** | **2011-07-16 ≈ 04:48 UTC** (9:48 p.m. PDT 15 Jul), ~16,000 km from Vesta; confirmed 25 h later | — | — | [S JPL-VB 2011-08], [PK11] |
| Survey | reached 2 Aug, science **11–31 Aug 2011** | **2,700 km** (2,750 planned) | ~69 h | [S JPL-V0801], [E WP]; period [D] 67.7 h ✓ |
| HAMO | late Sep – early Nov 2011 | **680 km** | ~12.3 h | [S PK11]; [D] 12.2 h ✓ |
| **LAMO** | **12 Dec 2011 – ~May 2012** | **210 km average** (images from ~190–200 km) | **4 h 21 min** | [S JPL-LAMO], [JPL blog]; [D] 4.3 h ✓, v ≈ 0.19 km/s |
| HAMO-2 | Jun – Jul 2012 | 680 km | ~12 h | [S PK11 plan] |
| Wheel #2 fault | 8 Aug 2012 (found 9 Aug); escape slips from 26 Aug | — | — | [S JPL-RW12] |
| **Escape** | **2012-09-05 ≈ 06:26 UTC** (4 Sep 11:26 p.m. PDT) | — | — | [S NASA-H date], [E WP time] |
Vesta to Ceres: ~1.5 billion km, ~2.5 years of cruise, mostly thrusting [S PK15].

### 3.3 Findings
| Finding | Numbers | Tag |
|---|---|---|
| **Rheasilvia** basin (south pole) | **~500 km** across (≈ 90 % of Vesta's diameter), **19 km deep**, excavated ~1 % of Vesta's volume; age ~1 Gyr | [S SCH12 abstract], [SD12]; age [S JPL summary via search] |
| Rheasilvia central complex | **~200 km** wide, **~20–22 km** relief (≈ 2.5 × Everest; one of the tallest peaks in the Solar System) | [S JPL PIA15322 "~20 km"], [NG11 "22 km"]; [!] §9.10 |
| **Veneneia** | older basin **~400 km**, half erased by Rheasilvia; ≥ 2 Gyr | [S SCH12 via search] |
| Equatorial troughs | Divalia Fossa etc., ring Vesta, linked to the giant impacts | [E memory] |
| HED link | mineralogy matches HED meteorites → "a piece of Vesta in museum drawers" | [S RUS12] / [E] |

---

## 4. Ceres (6 Mar 2015 – 31 Oct 2018)

### 4.1 Body
| Item | Value | Tag |
|---|---|---|
| Size | mean Ø ≈ **940 km** (press kit "about 950 km"); largest body in the main belt, ~⅓ of its mass (PK11 "one-third of the asteroids' mass"); dwarf planet | [S PK15], [PK11] |
| Rotation | **9.07 h** | [S RAY06 9.08 h] |
| Bulk density | ≈ **2.16 g/cm³**; partly differentiated (rocky core, volatile-rich shell) | [S PARK16 conclusion]; number [E memory] |
| Surface gravity | ≈ **0.28 m/s²** | [D] |
| First | **first spacecraft to orbit a dwarf planet** (4 months before New Horizons flew past Pluto); **first to orbit two extraterrestrial bodies** | [S PK15], [JPL-END] |

### 4.2 Orbits (prime mission + extensions; altitude above the mean surface)
| Phase | Dates | Altitude km | Period | Tag |
|---|---|---|---|---|
| **Capture** | **2015-03-06 ≈ 12:39 UTC** (4:39 a.m. PST), at **61,000 km** | — | — | [S NASA-C] |
| RC3 | 23 Apr – 9 May 2015 | **13,500** | 15 d | [S PK15]; [D] 15.2 d ✓ |
| Survey | 6 – 30 Jun 2015 | **4,400** | 3.1 d | [S PK15]; [D] 3.1 d ✓ |
| HAMO | 17 Aug – 23 Oct 2015 | **~1,470** (PK table; text 1,480; WP 1,450) | 19 h | [S PK15]; [D] 18.8 h ✓; [!] §9.9 |
| **LAMO** | reached **13 Dec 2015** → Sep 2016 (prime mission ended **30 Jun 2016**, XMO1 stayed here) | **≈ 385 mean** (planned 375) | 5.5 h | [S GR16], [RG18]; [D] 5.5 h ✓, v ≈ 0.27 km/s |
| XMO2 | Oct – Nov 2016 | ~1,460–1,480 | ~19 h | [E WP] |
| XMO3 | Dec 2016 – Feb 2017 | ~7,500–9,350 | ~8 d | [E WP] |
| XMO4 (opposition) | Apr – Jun 2017; **29 Apr 2017 opposition view** from ~20,000 km | ~13,800–52,800 | ~29 d | [S JPL-OPP] altitude of the view; orbit [E WP]; [!] §9.11 |
| XMO5 | Jun 2017 – Apr 2018 | ~4,400–39,100 | ~30 d | [E WP] |
| XMO6 | May 2018 (transfer) | ~440–4,700 | ~37 h | [E WP] |
| **XMO7 (final)** | from **6 Jun 2018** | **35 km periapsis × ~4,000 km apoapsis** | **27 h** | [S RAY-END], [RG18]; [D] a = 2,487 km → T = 27.4 h ✓, v_peri ≈ 0.47 km/s (= 1,690 km/h ✓); [!] §9.12 |
Totals: **3,052 orbits** of Vesta + Ceres, **> 100,000 images**, **172 GB** of science data, **6.9 billion km** travelled [S BYN], [JPL-END].

### 4.3 Findings
| Finding | Numbers | Tag |
|---|---|---|
| **Occator** crater | **92 km**; ~20–22 Myr old | [S JPL-OCC2020], [RAY-END] |
| **Cerealia Facula** (centre) + **Vinalia Faculae** | the "bright spots": mostly **sodium carbonate (natrite, Na₂CO₃)** — the most concentrated carbonate seen outside Earth on km scales; plus ammonium salts; fresh chlorides at Cerealia | [S DS16], [JPL-OCC2020] |
| Source | brine reservoir **~40 km deep, hundreds of km wide** (regional, not proven global); Cerealia fed partly by impact melt + deep brine, Vinalia by deep brine | [S JPL-OCC2020] (Raymond et al. 2020, Nat. Astron.) |
| **Ahuna Mons** | isolated dome **~4 km high, ~17 km wide**; best explained as a **cryovolcano** (salty mud/ice), young (≤ ~200 Myr – 1 Gyr) | [S RUE16]; NASA "three-mile-high" [!] §9.13 |
| More domes | > 20 other likely old cryovolcanoes | [S RAY-END] |
| Ammoniated clays | surface carries **ammonia-bearing phyllosilicates** → Ceres may have formed farther out, or gathered outer-system material | [S JPL citing De Sanctis 2015, Nature 528]; details [E] |
| Water | GRaND: hydrogen-rich (ice) regolith at high latitudes; ice in shadowed polar craters | [E memory, Prettyman 2017] |

---

## 5. The end
| Date (UTC unless said) | Event | Tag |
|---|---|---|
| 2018-06-06 | enters XMO7, dives to 35 km every 27 h | [S RAY-END], [E WP date] |
| 2018-09-01/02 | last Ceres views (3,370–3,770 km range) | [S JPL-END], [RAY-END] |
| 2018-09-28/29 | final calibrations | [S RAY-END] |
| 2018-10-31 ~12:00 UTC (5:00 a.m. PDT) | last periapsis pass; ~20 min later the hydrazine thrusters can no longer hold attitude | [S RAY-END] |
| 2018-10-31 and 11-01 | **missed DSN sessions** | [S JPL-END] |
| **2018-11-01** | **NASA declares the mission over** (hydrazine depleted) | [S JPL-END] |
| after | silent orbit; required ≥ 20 years before any impact, **> 99 % confidence of ≥ 50 years**; "decades, possibly centuries" | [S JPL-END], [RAY-END] |
| Dec 2026 | still circling Ceres, silent | [E] |
Why hydrazine ends it: without hydrazine (3 wheels dead) Dawn cannot point the HGA at Earth or the wings at the Sun; the battery drains in hours [S PK15]. Xenon was **not** the limit (~9 kg left) [D].
Program cost: $472 M total (build/launch $373 M + ops $99 M) [S PK15].

---

## 6. Visual references (for the model and the film)
| Item | Look | Tag |
|---|---|---|
| Bus | boxy, mostly **black and gold/amber MLI** blankets with silver-grey radiator patches; white HGA dish on one side | [E photos, check] |
| Solar wings | 5 panels per wing [E photos, count to check], **dark blue-black cells**, light frame; long thin wings on yokes | [E photos] |
| Ion thrusters | 3 round grey grids (perforated molybdenum) in a row/triangle on one face, each in a gimbal ring | [E photos] |
| Ion beam | faint **blue** glow (xenon plasma) — true colour in vacuum is invisible to a camera far away; show as a soft blue cone | [E] / [M] |
| Vesta | grey-brown, lumpy, giant south basin with central mound, bright/dark streaks, "snowman" craters, equatorial grooves | [E photos] |
| Ceres | dark grey (albedo ~0.09), round, craters, **white Occator spots**, lone steep-sided Ahuna Mons | [E photos] |

---

## 7. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 27 Sep 2007 · 11:34 UTC · Delta II · 1,218 kg |
| Ion engine | 3 engines, 1 at a time · 92 mN = the weight of a sheet of paper · 0 → 100 km/h in 4 days |
| Fuel | 425 kg xenon |
| Wings | 19.7 m · 10 kW at Earth, 1.3 kW at Ceres |
| Mars | 18 Feb 2009 · 542 km · +2.6 km/s free |
| Vesta | orbit 16 Jul 2011 · 2,700 → 680 → 210 km · Rheasilvia 500 km wide, peak ~20 km |
| Ceres | orbit 6 Mar 2015 · 13,500 → 4,400 → 1,470 → 385 km · last: 35 km |
| Totals | 5.9 years of thrust · 11.5 km/s · 3,052 orbits · 6.9 billion km |
| End | 31 Oct 2018 hydrazine gone · 1 Nov 2018 mission over |

---

## 8. Animation clocks (~100 s film) [M]
| Film s | Sim event | Sim clock (UTC) |
|---|---|---|
| 0–6 | Delta II 7925H, 9 boosters, liftoff | 2007-09-27 11:34 |
| 6–12 | Star 48 spin, separation, wings unfold to 19.7 m | ~12:30 |
| 12–22 | ion engine section: xenon in, plasma, grids, blue beam; HUD 19 → 92 mN | cruise |
| 22–28 | Mars flyby, trajectory bends | 2009-02-18 00:28 |
| 28–34 | wheel #1 fails (icon), thrust counter runs | 2010-06-17 |
| 34–40 | Vesta grows, capture | 2011-07-16 04:48 |
| 40–50 | spiral ladder 2,700 → 680 → 210 km; Rheasilvia + central peak flyover | 2011-08 → 2012-05 |
| 50–54 | wheel #2, escape, cruise 2.5 years | 2012-09-05 |
| 54–60 | Ceres capture 61,000 km, bright spots appear | 2015-03-06 12:39 |
| 60–72 | ladder 13,500 → 4,400 → 1,470 → 385 km; Occator close-up, natrite label | 2015-04 → 2016 |
| 72–78 | Ahuna Mons; wheel #3 | 2017-04-23 |
| 78–88 | XMO7 ellipse, dives to 35 km, Cerealia close-up | 2018-06 → 10 |
| 88–95 | hydrazine gauge 0, slow tumble, Earth link lost | 2018-10-31 |
| 95–100 | silent orbit; totals card | 2018-11-01 |

---

## 9. Contradictions and choices
1. **Wingspan**: 19.7 m / 64 ft 9 in (PK07 body text, PK11, PK15) vs "20 m (65 ft)" (PK07 quick facts) → **19.7 m**.
2. **Max thrust**: 92 mN at 2.6 kW (RAY06) vs **91 mN** (all press kits) vs 90 mN (Wikipedia) → say **"about 90 mN"** on screen, model 92 mN at max throttle. **Isp**: RAY06 "3,200 to 1,900 s"; DS1 full-power ≈ 3,100 s [E memory]; Wikipedia 3,100 s → show **"up to ~3,100 s"**.
3. **Thruster size**: PK07 "33 cm long, 41 cm Ø" (assembly incl. mount) vs PK15 "33 cm long, 30 cm Ø" (beam/grid) → model **30 cm grids inside a ~41 cm housing** [M].
4. **Total Δv**: "over 11.0 km/s" (Jun 2016, GR16), **"almost 11.5 km/s"** (Jun 2018, RG18), Wikipedia "about 11 km/s" → **11.5 km/s**. The brief's "~11 km/s" is the 2016 value.
5. **Launch vehicle**: all three press kits print **"Delta II Heavy 2925H-9.5"**, an apparent typo; Rayman papers (2006, 2018) and Wikipedia: **7925H-9.5** → **7925H** (the 7000 series with 9 GEM-46).
6. **Hydrazine**: 45.6 kg loaded (PK07) vs 45.4 kg tank capacity (RAY06 design) → **45.6 kg**.
7. **Xenon budget**: 189 kg left at Vesta approach (PK11) and 40 kg at Ceres capture (PK15) vs 401 kg used by Jun 2016 / 416 kg by Jun 2018 (GR16, RG18): 425 − 40 = 385 used by Mar 2015, then +16 to LAMO and +15 later — consistent [D]. Wikipedia's "247 kg to Vesta + 112 kg to Ceres" is a pre-launch plan → not used.
8. **Mars flyby**: PK11 "17 Feb 2009, 549 km (341 mi)" (US date, pre-reconstruction) vs NASA history "18 Feb 2009, 337 mi" = **542 km**, 00:27:58 UTC (Wikipedia infobox) → **18 Feb 2009 UTC, 542 km**. PK07 had planned "4 Feb, ~500 km".
9. **Ceres HAMO altitude**: 1,470 km (PK15 table) vs 1,480 km (PK15 text) vs 1,450 km (Wikipedia) → **~1,470 km**. Ceres LAMO: 375 km planned (PK15) vs **385 km mean flown** (GR16) → **385 km**. Dates: LAMO reached 13 Dec 2015 (GR16) vs science start 16 Dec (Wikipedia).
10. **Rheasilvia central peak**: ~20 km relief (JPL PIA15322) vs 22 km (National Geographic 2011) vs 19–22 / 20–25 km (Wikipedia) → say **"about 20 km"**. Basin: ~500 km (SCH12) vs 460 km (pre-Dawn Hubble value in PK07/PK11) → **~500 km**.
11. **XMO numbering/altitudes** (XMO2–XMO6) come only from Wikipedia's table; RG18 says the highest extended-mission orbit reached "about 38,000 km", Wikipedia lists XMO4 up to 52,800 km → keep XMO2–6 off screen.
12. **XMO7 apoapsis**: ~4,000 km (Rayman blog, Nov 2018; Wikipedia 35–4,000 km) vs "35 km perigee to 4,800 km apogee" (RG18 abstract) → **~4,000 km**: only 4,000 km reproduces the 27 h period (4,800 km gives ~34 h) [D].
13. **Ahuna Mons height**: ~4 km (RUE16, Science) vs NASA history "three-mile-high" (4.8 km) → **~4 km**.
14. **Last contact / end**: missed DSN sessions 31 Oct and 1 Nov (JPL-END); Wikipedia "last contact 30 Oct"; Rayman: hydrazine thrusters became ineffective ~20 min after periapsis ~05:00 PDT 31 Oct → **ran out 31 Oct 2018, declared 1 Nov 2018**.
15. **Thrust fraction**: NASA "54 % of its time in space"; 51,385 h over launch → 31 Oct 2018 = 52.8 %, over launch → 7 Sep 2018 = 53.6 % [D] → quote **"more than half of its life"**.
16. **Vesta capture time**: "about 10 p.m. PDT 15 Jul" (pre-arrival) → 9:47 then **9:48 p.m. PDT** (refined) = **04:48 UTC 16 Jul**; Wikipedia 04:47.
17. **Bus vs wing panel count, colours**: not in sources; check photos before building.

Open items (not found / not verified): per-thruster hours and throughput (FT1/FT2/FT3); exact thruster layout on the bus face; HAMO dates at Vesta; Vesta size/density and Ceres density/GM (memory values); FC/VIR detailed specs (memory of Space Sci. Rev. 2011 instrument papers); exact time of the Mars closest approach (Wikipedia only).

---

## 10. Do NOT claim (keep off screen)
- "Dawn launched on a Delta II 2925H" (press-kit typo).
- "Ion engines are faster than chemical rockets" without saying **exhaust** speed; Dawn's thrust is tiny; it wins only by firing for years.
- "All three engines fire together" — **one at a time**.
- "Dawn ran out of xenon" — it ran out of **hydrazine** (xenon ~9 kg left).
- "Dawn crashed into Ceres" / "will crash soon" — it is in a silent orbit, ≥ 20 years guaranteed, likely ≥ 50.
- "Dawn landed" on anything.
- "The bright spots are ice" or "magnesium sulfate (hexahydrite)" — the 2015 idea was replaced by **sodium carbonate** (2016).
- "Ceres has a global ocean" — the brine reservoir is **regional**, ~40 km down.
- "Ahuna Mons is an active volcano" — cryovolcanic origin, not erupting now; "lava" wording only as "salty mud/ice".
- "Rheasilvia peak is the tallest mountain in the Solar System" — it rivals Olympus Mons; height estimates differ (§9.10).
- "Vesta is an asteroid like any other" — it is a differentiated protoplanet with an iron core.
- "Dawn found life / organics prove life" — organics were detected (Ernutet area, 2017) [E memory], no life claim.
- XMO2–XMO6 altitudes as hard numbers; FC/VIR detailed specs; Vesta/Ceres densities beyond 2 significant figures.
- "First spacecraft to use ion propulsion" (that was Deep Space 1, 1998; and SERT before it).
- Thrust "91 mN" next to "92 mN": choose one wording ("about 90 mN").
- Show the ion beam as a bright flame or the engines as "rockets that roar".

---

## 11. Sources (key)
- [PK07] NASA/JPL, *Dawn Launch* press kit, Sep 2007, https://www.jpl.nasa.gov/news/press_kits/dawn-launch.pdf (quick facts: masses, bus, wings, IPS 19–91 mN, 3.25 mg/s; launch sequence; spacecraft and instrument descriptions). Text extracted with pdftotext.
- [PK11] NASA/JPL, *Dawn at Vesta* press kit, Jul 2011, https://www.jpl.nasa.gov/news/press_kits/dawnatVesta.pdf (launch 7:34 a.m. EDT, Mars 17 Feb 2009 / 549 km, +9,330 km/h, 6.4 km/s by 3 May 2011, 189 kg Xe left, capture ~16,000 km, Vesta orbit plan 2,750 / 680 / <180 km).
- [PK15] NASA/JPL, *Dawn at Ceres* press kit, Mar 2015, https://www.jpl.nasa.gov/news/press_kits/dawnatCeres2015.pdf (40 kg Xe at Ceres orbit entry, 1,885 thrust days, capture at 61,000 km, Ceres timeline RC3/Survey/HAMO/LAMO, planetary protection, cost).
- [RAY06] M. D. Rayman, T. C. Fraschetti, C. A. Raymond, C. T. Russell, "Dawn: A mission in development for exploration of main belt asteroids Vesta and Ceres", Acta Astronautica 58 (2006) 605–616, https://science.nasa.gov/wp-content/uploads/2023/09/Dawn_overview.pdf (IPS 19–92 mN at 0.5–2.6 kW, Isp 3,200–1,900 s, 450 kg Xe tank, 45.4 kg N2H4 tank, 10.3 kW at 1 AU / 1.3 kW at 3 AU, axes, mass table, Delta II 7925H-9.5).
- [GR16] C. E. Garner, M. D. Rayman, "In-Flight Operation of the Dawn Ion Propulsion System Through the Low Altitude Mapping Orbit at Ceres", AIAA 2016, https://ntrs.nasa.gov/citations/20190002063 (abstract: Mars +2.6 km/s, LAMO 13 Dec 2015 at ~385 km, 48,458 h, 401 kg Xe, >11.0 km/s).
- [RG18] M. D. Rayman, C. E. Garner, "In-Flight Operation of the Dawn Ion Propulsion System Through Completion of the Final Orbit Around Dwarf Planet Ceres", 2018, https://ntrs.nasa.gov/citations/20210008613 (abstract: 7925H-9.5, ~51,250 h, ~416 kg Xe, almost 11.5 km/s, XM2 35 × 4,800 km, highest XM1 orbit ~38,000 km).
- [NASA-H] NASA History, "15 Years Ago: Dawn Begins Voyage to Asteroid Vesta and Dwarf Planet Ceres", https://www.nasa.gov/history/15-years-ago-dawn-begins-voyage-to-asteroid-vesta-and-dwarf-planet-ceres/ (Mars 18 Feb 2009 / 337 mi, wheel failure 17 Jun 2010, escape 5 Sep 2012, 51,385 h / 5.9 yr / 54 %, Ahuna "three-mile-high").
- [BYN] NASA, "Dawn by the Numbers" infographic, Nov 2018, https://science.nasa.gov/resource/dawn-by-the-numbers (51,385 h, 3,052 orbits, 100,000 images, 172 GB, 6.9 billion km).
- [JPL-END] NASA/JPL, "NASA's Dawn Mission to Asteroid Belt Comes to End", 1 Nov 2018, https://www.jpl.nasa.gov/news/nasas-dawn-mission-to-asteroid-belt-comes-to-end (missed sessions 31 Oct and 1 Nov, ≥20 / ≥50 years).
- [RAY-END] M. Rayman, Dawn Journal "Dear Dawntasmagorias", 11 Nov 2018, https://www.jpl.nasa.gov/blog/2018/11/dear-dawntasmagorias (XMO7 35 × 4,000 km, 27 h, 1,690 km/h, last periapsis ~05:00 PDT 31 Oct, LAMO 385 km, Occator 92 km, >20 cryovolcanoes).
- [JPL-RW12] JPL, "Dawn Engineers Assess Reaction Wheel", Aug 2012, https://www.jpl.nasa.gov/news/dawn-engineers-assess-reaction-wheel (wheel off 8 Aug 2012). [JPL-RW17] JPL, "Dawn Observing Ceres; 3rd Reaction Wheel Malfunctions", Apr 2017, https://www.jpl.nasa.gov/news/dawn-observing-ceres-3rd-reaction-wheel-malfunctions/ (23 Apr 2017).
- [JPL-VB] Rayman Dawn Journals Jul/Aug 2011, https://www.jpl.nasa.gov/blog/2011/8/dear-dawncredibles (capture 9:48 p.m. PDT 15 Jul); [JPL-V0801] JPL, "NASA's Dawn Spacecraft Begins Science Orbits of Vesta", Aug 2011, https://www.jpl.nasa.gov/news/nasas-dawn-spacecraft-begins-science-orbits-of-vesta/ (2,700 km); [JPL-LAMO] JPL, "NASA's Dawn Spirals Down to Lowest Orbit", 12 Dec 2011, https://www.jpl.nasa.gov/news/nasas-dawn-spirals-down-to-lowest-orbit/ (210 km average).
- [NASA-C] NASA, "Dawn Becomes First Spacecraft to Orbit a Dwarf Planet", 6 Mar 2015 (4:39 a.m. PST, 61,000 km), via https://www.jpl.nasa.gov/news/ (search excerpt).
- [JPL-OPP] JPL Dawn Journal May 2017, https://www.jpl.nasa.gov/blog/2017/5/dawnt-be-despondawnt-dear-readers (opposition 29 Apr 2017 from ~20,000 km).
- [RUS12] C. T. Russell et al., "Dawn at Vesta: Testing the Protoplanetary Paradigm", Science 336, 684 (2012), https://pubs.usgs.gov/publication/70039457 (core radius 107–113 km).
- [SCH12] P. Schenk et al., "The Geologically Recent Giant Impact Basins at Vesta's South Pole", Science 336, 694 (2012), https://ui.adsabs.harvard.edu/abs/2012Sci...336..694S (Rheasilvia ~500 km, 19 km deep; Veneneia ~400 km); [SD12] ScienceDaily 10 May 2012, https://www.sciencedaily.com/releases/2012/05/120510224448.htm (90 % of Vesta's diameter, 1 % volume); JPL PIA15322 (central complex ~200 km, ~20 km relief), https://www.jpl.nasa.gov/images/pia15322-3-d-image-of-the-central-complex-in-vestas-rheasilvia-impact-basin/; [NG11] National Geographic, Oct 2011 (22 km).
- [DS16] M. C. De Sanctis et al., "Bright carbonate deposits as evidence of aqueous alteration on (1) Ceres", Nature 536, 54–57 (2016), https://authors.library.caltech.edu/records/rg78j-p3107 (sodium carbonate in Occator). De Sanctis et al., "Ammoniated phyllosilicates with a likely outer Solar System origin on (1) Ceres", Nature 528 (2015) (cited via JPL; not read).
- [RUE16] O. Ruesch et al., "Cryovolcanism on Ceres", Science 353 (2016), https://pubs.usgs.gov/publication/70178875 (Ahuna Mons ~4 km high, ~17 km wide).
- [PARK16] R. S. Park et al., "A partially differentiated interior for (1) Ceres deduced from its gravity field and shape", Nature 537, 515–517 (2016), https://ui.adsabs.harvard.edu/abs/2016Natur.537..515P/abstract.
- [JPL-OCC2020] JPL, "Mystery Solved: Bright Areas on Ceres Come From Salty Water Below", Aug 2020, https://www.jpl.nasa.gov/news/mystery-solved-bright-areas-on-ceres-come-from-salty-water-below/ (92 km Occator, ~20 Myr, brine ~40 km deep, Cerealia/Vinalia sources).
- [WP] en.wikipedia "Dawn (spacecraft)", read 13 Dec 2026 (launch 11:34 UTC, Mars 00:27:58 UTC 542 km, Vesta orbit periods, Ceres XMO table, escape 06:26 UTC, hybrid mode 13 Nov 2013). Secondary; used only where tagged [E WP].
- My computations: mass sums, Kepler periods and speeds (GM values [E]), Δv/Isp check, acceleration, thrust-time fraction, XMO7 ellipse check, unit conversions.
