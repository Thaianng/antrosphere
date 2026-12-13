# CURIOSITY / MARS SCIENCE LABORATORY (NASA/JPL, launch 26 Nov 2011, landing 6 Aug 2012, still driving): FACTS FOR THE 3D TEARDOWN + ~100 s FILM (CRUISE STAGE, AEROSHELL, GUIDED ENTRY, DGB PARACHUTE, POWERED DESCENT, SKY CRANE, ROVER, ARM + DRILL, CHEMCAM, GALE CRATER)

Research date 13/12/2026. Tags: **[S]** sourced (key in §10), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, envelope maths, a model, or memory / a secondary source; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Frame [M]: three.js +y up, metres, kilograms, seconds. Cruise stack axis = +y; top to bottom: **cruise stage (ring, solar array on top) → back shell (parachute cone at its apex, under the cruise-stage hole) → descent stage + rover inside → heat shield at −y**. In entry the heat shield leads, the capsule flies ~16° off the airflow (radial CG offset) [S SCH]. Rover frame: +z forward (arm side), +y up, mast on the front-left of the deck [E photos].
Time: UTC. "SCET" = when it happened at Mars; "ERT" = Earth-received time = SCET + **13 min 48.1 s** (828.1 s) on landing day [D JPL-TL]. PDT = UTC−7. "E+" / "EI+" = seconds after entry interface **2012-08-06 05:10:45.7 UTC SCET** [S JPL-TL]. Mars local: LMST = local mean solar time, LTST = local true solar time; 1 sol = 24 h 39 min 35.244 s [S PK].
Unit conversions are mine [D]: 1 ft = 0.3048 m, 1 lb = 0.4536 kg, 1 lbf = 4.448 N, 1 mph = 0.447 m/s. Mars g = 3.711 m/s² [E standard value].

---

## 1. The vehicle

### 1.1 Flight system mass budget (kg)
| Item | Value | Tag |
|---|---|---|
| Launch total | **3,839** (8,463 lb); PK prints "3,893 kg", a digit swap (8,463 lb = 3,838.8 kg) | [S PK] / [D]; [!] §8.1 |
| Rover | **899** (1,982 lb) incl. 75 kg (165 lb) of 10 science instruments | [S PK] |
| EDL system (aeroshell + fuelled descent stage) | **2,401** (5,293 lb) | [S PK] |
| Cruise stage, fuelled | **539** (1,188 lb) | [S PK] |
| Mass check | 899 + 2,401 + 539 = 3,839 | [D] |
| At cruise-stage separation | ≈ 3,300 = 899 + 2,401 | [D] |
| Cruise balance masses (CBM) | **2 × 75 kg** solid tungsten, ejected after turn-to-entry | [S PK], [KG] |
| **Entry mass** (at EI) | **3,152.5** (measured) | [S SCH]; [D] 3,300 − 150 = 3,150 ✓; PK EDL text "2,431 kg", see §8.2 |
| Entry balance masses (EBMD) | **6 × 25 kg**, ejected at 2 s intervals during SUFR, just before chute | [S PK], [WAY] |
| On parachute | ≈ 3,002 = 3,152.5 − 150 | [D] |
| Descent-stage propellant | **387 usable** (853 lb) / up to 390 loaded, hydrazine | [S PK], [WAY06] |
| Propellant used in powered flight (flown) | **270** (sim mean 288) | [S WAY] |
| Left at touchdown | ≈ 117 = 387 − 270 (UT quotes "100 kg of fuel" at impact) | [D] / [E] |
| Descent stage dry | **829** (2008 allocation) vs "≈ 800 kg incl. 100 kg fuel at impact" (Universe Today) | [E] §8.15 |
| Powered descent vehicle (rover + wet descent stage) at backshell sep | ≈ 2,118 = 899 + 829 + 390 | [D from allocations] |
| Heat shield + back shell + chute + structure | ≈ 882 = 2,401 − 829 − 390 − 300 (CBM + EBM) | [D] / [E] (no split found) |
| Ballistic coefficient | ≈ 140 kg/m² (design); 3,152.5 / (1.68 × 16.04 m²) = 117 kg/m² with CD 1.68 [E] | [S WAY06] / [D] |

### 1.2 Cruise stage
| Item | Value | Tag |
|---|---|---|
| Shape | "doughnut", ~5× wider than tall; hole sits over the parachute cone on the back shell | [S PK] |
| Cruise vehicle envelope | Ø **4.5 m** (14 ft 9 in), height **3 m** (9 ft 8 in) incl. aeroshell | [S PK] |
| Solar array | ring on the upper face, **6 panels, 12.8 m² active**, GaInP/GaAs/Ge triple-junction; ~2,500 W at Earth, ≥ 1,080 W at Mars | [S PK] |
| Radiators | **10** around the rim; pumped fluid loop carried MMRTG heat out | [S PK] |
| Propulsion | **8 × 5 N** (1.1 lbf) hydrazine thrusters in 2 clusters of 4; 2 spherical tanks Ø 48 cm | [S PK] |
| Attitude | spin-stabilised **2 rpm**; star scanner + sun sensors; medium-gain antenna | [S PK] |
| Separation | **E − 10:00 = 05:00:45.7 UTC SCET** | [S PK], [WAY] / [D] |
| Fate | cruise stage + 2 CBMs hit Mars ~80 km uprange; scars imaged by HiRISE (PIA16456) | [S search excerpt]; distance [E] |

### 1.3 Aeroshell (Lockheed Martin)
| Item | Value | Tag |
|---|---|---|
| Heat shield | **70° sphere-cone**, Ø **4.5 m** nominal, **4.519 m measured**; Sref 16.039 m²; nose radius 1.125 m, shoulder radius 0.126 m (nominal drawing) | [S SCH], [PK] |
| TPS | **PICA** (phenolic impregnated carbon ablator, NASA Ames; tiles by Fiber Materials Inc.); first tiled heat shield flown at Mars; **113 tiles**, gaps filled with RTV | [S PK], [SCH]; count [S TPS excerpt] |
| PICA thickness | **3.18 cm (1.25 in)** most tiles, 3.05 cm shoulder transition tiles | [S TPS excerpt] |
| Recession (flown) | < **2.54 mm** (all near-surface thermocouples survived) | [S MEDLI] |
| Surface temperature (pre-flight) | up to **~2,100 °C (3,800 °F)**; peak heating ~E+75 s | [S PK] |
| MEDLI | 7 pressure ports (MEADS) + 7 thermocouple plugs (MISP, 4 TCs each + recession sensor); turbulent heating seen on the leeside before peak | [S MEDLI], [PK] |
| Back shell | **3 truncated cones** (Viking-like + a 3rd cone for the chute); capsule height ≈ 3.0 m incl. chute cone | [S SCH]; height [E SCH Fig. 1 drawing, 3.001 m] |
| Back-shell parts | parachute cone + mortar at the apex; **8 RCS thrusters** (4 pairs, **68 lbf = 302 N** nominal) on the upper back shell; parachute LGA, tilted LGA (X-band), parachute UHF antenna; 2 sets of tungsten balance masses | [S PK], [SCH] |
| Hypersonic trim | angle of attack ≈ **−16°**, L/D ≈ **0.24** (design target at Mach 24) | [S SCH], [WAY] |
| Size record | largest entry vehicle flown at Mars (Apollo heat shield < 4 m; MER 2.65 m) | [S PK], [SCH] |

### 1.4 Parachute
| Item | Value | Tag |
|---|---|---|
| Type | **disk-gap-band (DGB)**, Pioneer Aerospace; largest flown on another planet | [S PK] |
| Size | **21.5 m nominal diameter** (D0, from reference area) [E secondary]; opens to **~16 m** (51 ft) visible canopy [S PK]; 2006 design 19.7 m [S WAY06] | [!] §8.4 |
| Lines | **80** suspension lines; overall length **50 m** (165 ft) | [S PK] |
| Fabric | mostly nylon, **orange and white**; small polyester disk near the apex vent | [S PK] |
| Rating | Mach 2.2, **65,000 lbf (289 kN)** | [S PK] |
| Flown peak inflation load | **34,587 lbf = 153.9 kN** ([D] conversion); peak decel on chute **6.07 g** | [S WAY] |
| Time on chute | 116.8 s, 406.3 → 78.9 m/s (97.5 % of remaining KE removed) | [S WAY] |

### 1.5 Descent stage ("rocket backpack", sky crane)
| Item | Value | Tag |
|---|---|---|
| Engines | **8 Mars Lander Engines (MLE)**, Aerojet MR-80B (Viking MR-80 heritage, single nozzle), Moog throttle valves; **4 pairs** around the perimeter, canted outward to keep plumes off the rover | [S PK], [WAY06] |
| Thrust each | up to **3,300 N (742 lbf)**; usable range **≈ 400–3,300 N** | [S PK], [S JPL excerpt]; [!] §8.13 |
| Propellant | hydrazine, **3 spherical fuel tanks**, **2 spherical helium tanks**, mechanical regulator | [S PK] |
| Radar | **Terminal Descent Sensor**, 6 disk antennas at different angles; altitude + 3-axis velocity | [S PK] |
| BUD | "bridle umbilical and descent rate limiter": cone ~**0.67 m** (2 ft) long; **3 nylon bridles** to 3 rover points + 1 slightly longer umbilical; **7.5 m** pay-out; brake = gearboxes + mechanical resistor banks (Starsys/SNC); springs retract the cut lines | [S PK], [WAY06] |
| Sky-crane throttle | 4 inboard MLEs cut to ~**1 %**, 4 at ~**50 %** | [S KG] |
| Thrust check during sky crane | (899 + 829 + 117 kg) × 3.711 = **6.85 kN** ≈ 4 × 50 % × 3.3 kN = 6.6 kN ✓ | [D] |
| Δv check | 2,118 → 1,848 kg, Isp ≈ 2,160 N·s/kg [E] → Δv ≈ 295 m/s ≈ 79 (BSS speed) + 206 (gravity loss 3.711 × 55.6 s) + ~10 divert | [D] |
| Flyaway | after touchdown: bridle + umbilical cut, 2 MLEs to 100 % → pitch **45°**, then all 4 at 100 %; design impact ≥ 150 m (PK) / ≥ 300 m (KG) | [S PK], [KG] |
| Flown impact | **~650 m** (2,100 ft) from the rover (HiRISE PIA16023) | [S] |

### 1.6 Rover body, mobility, power, comms
| Item | Value | Tag |
|---|---|---|
| Size | **L 3.0 m** (not counting arm), **W 2.8 m** (9 ft 1 in; "2.7 m" elsewhere in PK), **H 2.2 m** at mast top (PK quick facts says 2.1 m) | [S PK]; [!] §8.3 |
| Wheels | **6 × Ø 0.50 m × 0.40 m wide**, machined aluminium, skin **0.75 mm**, **19 chevron grousers**, curved titanium spokes (spring), Morse-code holes **".--- .--. .-.." = JPL** in the tread band | [S PK], [JPL-MORSE], [TPS-WHEEL]; 0.75 mm [S Planetary Society] |
| Suspension | **rocker-bogie**, passive, titanium tubing; front + rear wheels steer | [S PK]; steering [E photos] |
| Wheelbase / track | ≈ **2.2 m** front-to-rear wheel centres, ≈ **2.3–2.4 m** track (2.8 m − 0.4 m wheel width) | [E photos + D]; not found in sources |
| Speed | top **4 cm/s** on flat ground; < half that average with hazard avoidance; one wheel turn = **1.57 m** | [S PK] |
| Landing gear | the wheels/suspension pop into place just before touchdown and take the landing load | [S PK] |
| MMRTG | **4.8 kg plutonium dioxide** (≈ 69 % Pu-238 → **≈ 3.3 kg Pu-238** [D]); ~2,000 W heat; **> 110 W** electric at launch, **114 W** at landing (109–119 W over a sol), −1 W per ~80 sols; Ø 64 cm × 66 cm; 45 kg (PK) / 40 kg (EL); fuelled 28 Oct 2008 | [S PK], [EL] |
| MMRTG now (Dec 2026) | ≈ **50–55 W** (EL: designers predicted 54 W at 17 years after fuelling, i.e. 28 Oct 2025) | [E] |
| Batteries | 2 × Li-ion, **42 A·h** each | [S PK], [EL] |
| Power use | asleep 45–70 W; awake ≥ 150 W; driving up to 500 W | [S EL] |
| Computers | 2 × BAE RAD750, **200 MHz**, 2 GB flash, 256 MB DRAM, A/B sides (one in cold backup) | [S PK] |
| HGA | X-band, **hexagonal, ~0.3 m**, near the left edge of the deck, built in Spain; 15 W SSPA; ≥ 160 bit/s to a 34 m dish, ≥ 800 bit/s to 70 m | [S PK] |
| RLGA | X-band low-gain, mainly uplink | [S PK] |
| RUHF | helix cylinder high on the right-rear corner, Electra-Lite radios; main data path via MRO/Odyssey (~400 MHz) | [S PK] |
| Note on "RUAD" in the brief | no rover part of that name found; probably RUHF (UHF antenna) or the wheel story → both covered here | [E] |

### 1.7 Robotic arm and turret
| Item | Value | Tag |
|---|---|---|
| Arm | **2.1 m** (7 ft), **5 DOF**: shoulder azimuth, shoulder elevation, elbow, wrist, turret; MDA, Pasadena | [S PK] |
| Turret | **33 kg** (73 lb), Ø ~**0.60 m** with tools; centre **1.9 m** in front of the body at full forward reach | [S PK] |
| Tools on turret | **Drill (PADS)**, **CHIMRA** (scoop + sieves), **DRT** (metal-bristle brush), **APXS**, **MAHLI** | [S PK] |
| Spare drill bits | 2, in bit boxes on the rover front | [S PK] |

### 1.8 Drill (PADS) and sample path
| Item | Value | Tag |
|---|---|---|
| Type | **rotary-percussive**; powder travels up an auger in the bit | [S PK] |
| Bit / hole | Ø **1.6 cm** (0.63 in); samples from up to **5 cm** (PK); full-depth holes ≈ **6.4 cm** (John Klein) | [S PK], [NASA-JK]; [!] §8.19 |
| Original path | bit powder → **CHIMRA** chambers/labyrinths; sieve **< 150 µm** (or < 1 mm), vibrated, portioned; dropped into **inlets: 2 for SAM, 1 for CheMin**, each with a motor cover | [S PK] |
| Fault | **30 Nov 2016 (sol 1536)**: drill feed motor stalled after its brake released (suspected debris); drilling stopped ~18 months | [S NTRS-DRILL excerpt], [JPL] |
| Fix: FED | **feed-extended drilling**: bit locked extended, the **arm** pushes it into the rock (force sensor); first sample **"Duluth", sol 2057 (20 May 2018)** | [S excerpts]; date [D sol→date ≈ 20 May 2018] |
| Fix: delivery | **feed-extended sample transfer**: drill spins in reverse, powder trickles out of the bit straight into SAM/CheMin inlets; **no sieving since** | [S NASA via excerpt] |
| Count | **49th** successful hole: **"Nazca", 7 Nov 2026** | [S NASA-26] |
| CheMin | X-ray diffraction/fluorescence, cube ~25 cm, ~10 kg, inside the body | [S PK] |
| SAM | GC-MS + tunable laser spectrometer, **40 kg** (largest instrument), > 600 m of wire, inside the body | [S PK] |

### 1.9 Remote sensing and environment instruments
| Instrument | Key numbers | Tag |
|---|---|---|
| **ChemCam** (LANL + CNES) | mast unit: Thales laser + **110 mm** telescope + RMI camera (1024²); body unit: 3 spectrometers, **6,144 channels, 240–850 nm**, via ~6 m fibre down the mast | [S PK] |
| ChemCam laser | **1,067 nm** IR (invisible), **~5 ns** pulses, "> 1 million W" on the spot; energy ~30 mJ out of the laser (oscillator 10 mJ × 3 amp gain) | [S PK], [OPN]; "14 mJ on target" [!] §8.20 |
| ChemCam shots | range **≤ 7 m**; ablation spot **0.35–0.55 mm**; beam 2.5–3.5 mm at the optic; typically **30 shots per point** (first 5 discarded on bedrock); first target **"Coronation" 19 Aug 2012 (sol 13)** | [S OPN], [WP-CC] |
| **Mastcam** (MSSS) | 2 colour cameras, 1600×1200 Bayer CCD, 8 GB each; **M-34 (left) 18° × 15°**, **M-100 (right) 6° × 5°**; lens centres **2.0 m** above ground, **25 cm** apart; 720p video 4–7 fps; sun filter | [S PK]; f/8 and f/10 [E Malin 2017, unverified] |
| Navcams | 2 stereo pairs on the mast, **45° × 45°**, f/12, 1024², baseline **42 cm**; "A" pair **1.99 m** above ground | [S PK] |
| Hazcams | 4 pairs; fisheye **124°**; front pairs **0.68 m** above ground, baseline 16.6 cm; rear **0.78 m**, 10 cm | [S PK] |
| MAHLI | colour hand-lens on the turret, white + 365 nm UV LEDs; ~14 µm/px close up | [S PK]; scale [E] |
| APXS | Canadian; Cm-244 source (~700 µg); 1.7 cm spot | [S PK] |
| MARDI | descent video, 1600×1200, 90° lens, looking down from the front-left of the chassis; started at heat-shield separation | [S PK] |
| REMS (Spain) | 2 booms on the mast (wind, air T, humidity on Boom 2), ground-T IR sensor, pressure inside the body, **UV sensor on the deck (6 bands)** | [S PK] |
| RAD | radiation detector on the deck, also measured cruise radiation | [S PK] |
| DAN (Russia) | neutron generator on the right "hip", 2 detectors on the left; **10 million neutrons per pulse**; senses H to ~0.5 m | [S PK] |

---

## 2. Launch and cruise
| UTC | Event | Tag |
|---|---|---|
| **2011-11-26 15:02:00.211** | **Liftoff, Atlas V 541, SLC-41, Cape Canaveral** (10:02 a.m. EST); 4 SRBs, 5 m RUAG fairing, RD-180 + Centaur RL10A | [S ULA], [WP-MSL] |
| +4 min 21.5 s | Atlas booster cutoff | [S Register excerpt] |
| < 1 h | cruise stage/Centaur separation; first contact ~T+53 min | [S PK], [Register] |
| 2012-01-11 | TCM-1, ~59 min of firings, 5.5 m/s | [S PK] |
| cruise | **254 days**, ~567 million km path; spin 2 rpm; RAD measured cruise radiation | [S PK]; [D] 26 Nov → 6 Aug = 254 d ✓ |
| 2012-08-06 | arrival; Earth–Mars distance **248 million km**, one-way light time **13.8 min** | [S PK]; [D] 828.1 s × c = 248.3 Mkm ✓ |

---

## 3. EDL, 6 Aug 2012 (flown values unless tagged)

### 3.1 Master timeline (SCET at Mars; add 828.1 s for ERT)
| UTC SCET | E+ s | Event | Conditions | Tag |
|---|---|---|---|---|
| 05:00:45.7 | −600 | Cruise-stage separation | — | [S WAY] / [D] |
| 05:01:45.7 | −540 | "TZERO": EDL GN&C on; despin 2 rpm → 0; turn to entry | — | [S WAY] |
| 05:02:36.3 / 36.8 | −489.4 / −488.9 | **2 CBMs (75 kg) ejected** → CG offset for L/D 0.24 | — | [S WAY] / [D] |
| **05:10:45.7** | **0** | **Entry interface** (radius 3,522.2 km = 131.1 km above the Gale landing site) | **V = 5,845.4 m/s** planet-relative, **γ = −15.474°**, 631.98 km uprange, pre-bank 80.3° | [S WAY], [PK], [JPL-TL] |
| 05:11:31.6 | 45.9 | Range control starts (0.2 g sensed); early, decel ~20 % above model above 50 km | 58.6 km, 5,863.6 m/s | [S WAY] |
| ~05:12:01 | ~75 | **Peak heating** (pre-flight) | surface ~2,100 °C | [S PK] |
| ~05:12:11 | ~85 | **Peak deceleration 12.61 g** (sim 12.71) | model §3.2 | [S WAY]; time [S PK "10 s after peak heating"] |
| 05:11:58.6, 05:12:19.6, 05:12:49.1 | 72.9, 93.9, 123.4 | **3 bank reversals** (S-turns) | — | [S WAY] / [D] |
| 05:13:01.3 | 135.6 | Heading alignment (nav V = 1,100 m/s), near full lift-up | 83.2 km to go | [S WAY] |
| 05:14:45.6 | 239.9 | **SUFR**: 6 EBMs (25 kg) at 2 s intervals, AoA → ~0, 180° roll to point the radar down | 12.8 km to go | [S WAY] |
| **05:15:04.9** | **259.2** | **Parachute deploy** (mortar) | **Mach 1.757**, q 493.7 Pa, **406.3 m/s**, 7.54 km above areoid ≈ **12.0 km above ground**, γ −22.5°, AoA 3.5° | [S JPL-TL], [WAY]; AGL [D] §8.5 |
| **05:15:24.6** | **278.9** | **Heat-shield jettison** (springs ~2 m/s push-off); MARDI starts | **Mach 0.62**, q 75 Pa, 5.36 km areoid ≈ **9.9 km AGL** | [S JPL-TL], [WAY] |
| 05:15:42.8 | 297.1 | Radar nav solution | 8.35 km AGL | [S WAY] |
| ~05:16:43 | ~357 | heat shield hits the ground (~79 s after separation, MARDI) | — | [S excerpt] / [D] |
| **05:17:01.6** | **375.9** | **Back-shell separation**; MLEs light (primed 17.3 s) | **1,674 m AGL, 78.6 m/s**, Mach 0.32, γ −85.6° | [S WAY] / [D time] |
| 05:17:01.6 → | 376–~395 | Powered approach: **300 m divert** sideways from the falling back shell + chute, null horizontal speed, **32 m/s** vertical | — | [S WAY] |
| ~ | — | Constant-velocity "accordion" from **248 m** (flew 105.5 m; used 5.5 m of the 100 m terrain margin) | — | [S WAY] |
| ~ | — | Constant deceleration from **142.7 m**: 32 → 0.75 m/s | — | [S WAY] |
| **05:17:38.6** | **412.9** | **Rover separation** (pyro bolts), sky crane starts | descent stage **21.5 m** AGL, **0.77 m/s** | [S JPL-TL], [WAY] |
| ~05:17:44 | ~418 | bridles fully out (rover deployment **5.3 s**), mobility deployed | rover 7.5 m below | [S WAY] / [D] |
| **05:17:57.3** | **431.6** | **TOUCHDOWN** ("Tango Delta nominal") | **0.6 m/s vertical, 0.12 m/s horizontal** (limit 0.85) | [S JPL-TL], [WAY] |
| ~05:17:58–05:18:20 | ~432–455 | Bridle + umbilical cut, flyaway, impact ~650 m away | — | [S] / time [E] |
| **05:31:45.4** | ERT | **Touchdown signal reaches JPL** (22:31:45.4 PDT, 5 Aug), via Odyssey relay | — | [S JPL-TL] |
Powered descent flown **55.6 s** (BSS → TD) [S WAY]; whole EI → touchdown **431.6 s ≈ 7 min 12 s** [D]. Gravity-model error (450 µg) made the final descent slightly soft [S WAY].

### 3.2 Entry profile for a physical model [E]
Method: 2D point mass, m 3,152.5 kg, Sref 16.039 m², CD 1.68 [E], start at the flown EI state; Mars exponential atmosphere tied to the **695 Pa** surface pressure measured at Gale [S KG] (ρ0 0.0151 kg/m³, H 10 km below 40 km, 8 km above, ×1.2 density factor) [E]; vertical L/D 0.10 above 3 km/s, 0.24 below (stands in for the bank profile) [M]. Fitted to the flown PD time, PD speed and peak g. Checks: PD at E+260.7 s, 408 m/s, γ −22.9° (flown −22.5°), q 480 Pa (flown 494); peak 11.9 g at E+86 (flown 12.6 g at ~E+85); downrange 647 km (flown 632). Heat rate = Sutton–Graves laminar stagnation, R_n 1.125 m (real leeside turbulent heating is higher; shape only). Altitude = above the Gale landing ground (−4.5 km areoid). Mach ≈ V / 230 m/s below 40 km [E].
| E+ s | Alt km | V m/s | γ ° | g | q̇ W/cm² | q kPa |
|---|---|---|---|---|---|---|
| 0 | 131.1 | 5,845 | −15.5 | 0 | 0 | 0 |
| 20 | 101.0 | 5,863 | −14.3 | 0.00 | 1 | 0.00 |
| 40 | 73.3 | 5,876 | −13.1 | 0.08 | 8 | 0.09 |
| 50 | 60.3 | 5,864 | −12.4 | 0.40 | 19 | 0.45 |
| 60 | 48.1 | 5,782 | −11.8 | 1.8 | 38 | 2.0 |
| 70 | 37.0 | 5,439 | −10.8 | 5.9 | 61 | 6.6 |
| **75** | ~32 | ~5,100 | | ~8.5 | **64 (peak)** | ~9.5 |
| 80 | 28.0 | 4,644 | −9.5 | 10.7 | 60 | 11.9 |
| **86** | ~24 | ~3,900 | | **11.9 (peak)** | 45 | **13.2 (peak)** |
| 90 | 21.8 | 3,548 | −7.8 | 11.6 | 36 | 12.9 |
| 100 | 18.3 | 2,572 | −4.9 | 8.7 | 16 | 9.7 |
| 110 | 17.1 | 1,912 | −1.4 | 5.4 | 7 | 6.0 |
| 120 | 17.0 | 1,504 | +0.9 | 3.4 | 4 | 3.7 |
| 140 | 17.9 | 1,066 | +2.7 | 1.5 | 1 | 1.7 |
| 160 | 18.7 | 841 | +1.7 | 0.9 | 1 | 1.0 |
| 180 | 18.8 | 701 | −1.1 | 0.6 | 0 | 0.7 |
| 200 | 18.1 | 603 | −5.2 | 0.5 | 0 | 0.5 |
| 240 | 14.3 | 464 | −16.4 | 0.4 | 0 | 0.5 |
| 259 | ~12 | 406 | −22.5 | chute: spike **6.1 g** | 0 | 0.49 |
| 279 | 9.9 | ~140 | −38 [E] | heat shield off | | 0.075 |
| 376 | 1.67 | 78.6 | −85.6 | back shell off | | 0.042 |
| 431.6 | 0 | 0.6 | −90 | touchdown | | |
The model lofts ~2 km between E+110 and E+180 s (full lift-up); the guided flight was close to level there, so cap the loft in animation [M]. The flown vehicle was ~7 km lower than the model at E+46 s (denser upper air) [S WAY].

### 3.3 Landing site and light [S unless tagged]
| Item | Value | Tag |
|---|---|---|
| Landing point ("Bradbury Landing", named 22 Aug 2012) | **4.5895°S, 137.4417°E** (4°35′22″S 137°26′30″E) | [S WAY], [WP-MSL] |
| Target / miss | target 4.5965°S, 137.4019°E; landed **2.385 km** away (ellipse 7 × 20 km; 99 % footprint 18.6 × 6.4 km) | [S WAY-P], [WAY], [PK] |
| Ground elevation | ≈ **−4.50 km** (areoid): BSS at −2.833 km areoid and 1,674 m AGL → −4.507 km | [D WAY]; −4,501 m [E memory] |
| Local time at touchdown | **LMST 15:03, LTST 15:36** (PK: "about 3 p.m.") | [D Mars24 algorithm] |
| Season | **Ls 150.7°** (southern late winter); Sun–Mars 1.536 AU | [D] |
| Sun at touchdown | elevation **33.7°**, azimuth **288° (WNW)**; sunset ≈ 17:56 LTST | [D] spherical trig, declination +12.1° |
| Sun disc | **0.35°** wide (~⅔ of Earth's view), **577 W/m²** at the top of the air (42 % of Earth) | [D] 0.533° / 1.536, 1,361 / 1.536² |
| Surface pressure | **695 Pa** (measured after landing) | [S KG] |
| Air temperature (prime mission) | −90 °C to 0 °C | [S PK] |
| Gale crater | Ø **154 km**, > 3 Gyr old; named for Walter F. Gale (1991) | [S PK] |
| Mount Sharp (Aeolis Mons) | layered mound **~5 km** above the floor (PK) / ~5.5 km (common); named for Robert P. Sharp (2012) | [S PK]; [!] §8.22 |
| To the mountain base | straight line **5.5–6.6 km** to the layered base rocks; route via Glenelg (450 m) → 7.7 km to the base | [S JPL infographic] |
| EI location | ≈ 10.7° of longitude west of the landing site (~126.7°E), if the track ran due east | [D] 632 km / (3,389.5 km × cos 4.6°) |

---

## 4. On the surface
| Date (UTC) / sol | Event | Tag |
|---|---|---|
| 19 Aug 2012 / sol 13 | first ChemCam laser shots, rock **"Coronation"** | [S WP-CC] |
| 22 Aug 2012 / sol 16 | first drive; "Bradbury Landing" named | [E memory] |
| 7 Oct 2012 / sol 61 | **first scoop, "Rocknest"** sand patch (first scoops used to scrub CHIMRA, then discarded) | [S PIA16226], [JPL] |
| 6 Feb 2013 / sol 180 | "mini drill" test hole, 2 cm deep | [S NASA-JK] |
| **8 Feb 2013 / sol 182** | **first drilled sample, "John Klein", Yellowknife Bay**: hole Ø 1.6 cm, **6.4 cm deep**; showed an ancient habitable lake environment | [S NASA-JK] |
| 2013 | wheel holes and tears grow fast on sharp rocks | [S JPL-MORSE follow-up excerpt] |
| Sep 2014 / ~sol 750 | reaches the base of Mount Sharp (Pahrump Hills) | [E memory, unverified] |
| 15 Apr 2015 / sol 956 | **first colour sunset: blue glow around the Sun** (fine dust forward-scatters blue), Mastcam left, 6 min 51 s sequence | [S PIA19400] |
| 30 Nov 2016 / sol 1536 | drill feed stall | [S] §1.8 |
| Q1 2017 | **2 grousers broken on the left-middle wheel**; at 3 broken grousers a wheel is at ~60 % of life; by sol 3150: 3 broken LM + 1 RM | [S JPL-WHEEL], [JPL robotics papers excerpt] |
| 20 May 2018 / sol 2057 | first feed-extended drill sample, "Duluth" | [S] §1.8 |
| 30 May 2024 | wheel cracks a rock: **yellow crystals of pure elemental sulfur**, Gediz Vallis channel; field of such stones; parked by "Mammoth Lakes" | [S NASA-S] |
| 26 Aug 2026 | **1 km of elevation gained** on Mount Sharp | [S NASA-26] |
| 11 Oct 2026 | odometry **38.07 km (23.65 mi)** (Perseverance passed it: 45.22 km) | [S NASA-PERS] |
| 7 Nov 2026 | **49th drill hole, "Nazca"** | [S NASA-26] |
| 23 Dec 2026 | **sol 5,112**: passes Opportunity's record 5,111 sols | [S NASA-26] |
| Dec 2026 now | odometry ≈ **38.1–38.4 km** | [E] +0–0.3 km since 11 Oct at recent pace |
| Current terrain | wind-blown (former dune) layers; heading for the **yardang** band within ~18 months; nearby butte "Mishe Mokwa", boulder "Chiu Chiu" (rice-size crystal forms) | [S NASA-26] |
Other famous names [E memory]: Jake Matijevic (first APXS, ~sol 46), Hottah (conglomerate, stream gravels), Cumberland (2nd drill), Kimberley, Windjana, Vera Rubin Ridge, Glen Torridon (clay unit), Mont Mercou, the boxwork ridges (2025).

---

## 5. Visual references (for the model and the film)
| Item | Look | Tag |
|---|---|---|
| Rover body | off-white/cream painted warm-electronics box, dark deck clutter; mast white with the big round ChemCam eye (dark 110 mm aperture) above two small Mastcam "eyes" | [E photos] |
| MMRTG | dark-grey/black finned cylinder angled up at the rear | [E photos] |
| Wheels | **bare machined aluminium (silver-grey)**, chevron grousers, curved spokes; JPL Morse holes in 3 bands; after 2013 dented, holed, torn | [S PK], [JPL-MORSE]; colour [E photos], [!] §8.21 |
| Calibration targets | Mastcam colour chips with magnets; a 1909 Lincoln penny on the MAHLI target | [S PK]; penny [E memory] |
| Heat shield | charcoal-black PICA tiles, lighter RTV seams, 113 tiles | [S] count; colour [E photos] |
| Back shell | light grey/off-white cones, parachute cone on top | [E photos, check] |
| Parachute | **orange and white** nylon DGB, gap between disk and band clearly visible | [S PK]; gore layout [E photos HiRISE PIA15978] |
| Descent stage | silver-grey frame + spherical tanks, 8 dark engine bells in 4 pairs on the rim, gold/amber Kapton blanket patches | [E photos] |
| Gale at landing | flat gravelly plain (Aeolis Palus), Peace Vallis fan to the N, crater rim on the N horizon, **dark Bagnold dune band then layered tan/orange Mount Sharp to the S** | [S JPL infographic] / [E photos] |
| Sky | daytime **butterscotch/tan**, darker toward zenith; **bluish around a low Sun** at dawn/dusk | [S PIA19400] / [E] |
| Light | weak sun (577 W/m²), soft shadows from dust scattering, warm cast; natural light "redder than on Earth" | [S PK], [D] |
| Photo links | MARDI descent frames + heat shield (PIA15986, PIA16032 [E numbers]); HiRISE chute (PIA15978); DS crash (PIA16023); John Klein (photojournal "Curiosity's First Sample Drilling"); sunset PIA19400; Rocknest PIA16226 | [S where numbered above] |

---

## 6. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 26 Nov 2011 · 15:02 UTC · Atlas V 541 · 3.8 t |
| Cruise | 254 days · 567 million km |
| Entry | 05:10:46 UTC · 5.85 km/s · 15.5° down · 4.5 m heat shield |
| Hot + hard | ~2,100 °C · 12.6 g |
| Chute | Mach 1.76 · 406 m/s · ~12 km up · 21.5 m DGB, 80 lines |
| Heat shield off | Mach 0.62 · ~10 km |
| Back shell off | 1.67 km · 79 m/s · 8 engines |
| Sky crane | 21.5 m up · 7.5 m bridles · 0.75 m/s |
| Touchdown | 05:17:57 UTC · 0.6 m/s · 7 min 12 s after entry · news on Earth 13 min 48 s later |
| Rover | 899 kg · 3 m long · wheels 50 cm · MMRTG 110 W · arm 2.1 m |
| Drill | Ø 1.6 cm · 6.4 cm deep · John Klein, sol 182 |
| Laser | 1,067 nm · ≤ 7 m · 30 shots · spot ½ mm |
| Today | 38 km driven · 1 km climbed · 49 holes · sol 5,112 |

---

## 7. Animation clocks (~100 s film) [M]
| Film s | Sim event | Sim clock (UTC) |
|---|---|---|
| 0–6 | Atlas V 541 liftoff, fairing off | 2011-11-26 15:02:00 |
| 6–12 | cruise: spinning stack, solar ring, Mars growing | → 2012-08-06 05:00 |
| 12–18 | cruise stage off, 2 CBMs (75 kg) fly off, capsule tilts | 05:00:46 → 05:02:37 |
| 18–34 | EI, plasma, peak heat, 12.6 g, 3 bank reversals (S-turns) | 05:10:46 → 05:12:50 (×8 speed) |
| 34–40 | SUFR: 6 EBMs ejected one by one, roll 180° | 05:14:46 → 05:15:05 |
| 40–48 | mortar, orange-white DGB snaps open (6 g), wobble | 05:15:05 |
| 48–54 | heat shield drops (MARDI POV), radar locks on | 05:15:25 → 05:15:43 |
| 54–62 | back shell lets go, 8 MLEs light, divert 300 m | 05:17:02 |
| 62–74 | sky crane: rover drops on 3 bridles, wheels unfold | 05:17:39 → 05:17:44 |
| 74–80 | touchdown 0.6 m/s, cut, flyaway 45°, crash plume 650 m away | 05:17:57 → ~05:18:20 |
| 80–84 | "Tango Delta nominal" clock 05:31:45 ERT at JPL | ERT |
| 84–92 | drill into John Klein (section view), powder up the auger | 2013-02-08 |
| 92–97 | ChemCam spark on a rock, spectrum lines | any sol |
| 97–100 | Mount Sharp climb, blue sunset, odometer 38 km | 2026 |

---

## 8. Contradictions and choices
1. **Launch mass**: PK prints "8,463 pounds (3,893 kilograms)"; 8,463 lb = 3,839 kg and the parts sum to 3,839 kg; Wikipedia carries both → **3,839 kg**.
2. **Entry mass**: PK EDL text "5,359 lb, 2,431 kg after cruise-stage jettison" (does not match 3,300 − 150) vs **3,152.5 kg measured** [SCH] vs 3,257 kg (2006 design) [WAY06] → **3,152.5 kg**.
3. **Rover size**: width 9 ft 1 in = 2.8 m (quick facts) vs 2.7 m (rover section); mast height 7 ft "2.1 m" vs "2.2 m" → **3.0 × 2.8 × 2.2 m** (Mastcam centres are already at 2.0 m, the head sits above them).
4. **Parachute diameter**: 21.5 m nominal (constructed/reference diameter, secondary sources) vs "51 ft, nearly 16 m" open (PK) vs 19.7 m (2006 design) → **say 21.5 m; model the inflated canopy ~16 m across**.
5. **Chute deploy altitude/speed**: PK typical ~11 km, 405 m/s, E+254; Wikipedia ~10 km, "470 m/s"; flown **7.54 km above the areoid ≈ 12.0 km above ground, 406.3 m/s, Mach 1.757, E+259.2** [WAY, JPL-TL]. Altitudes in WAY are areoid-referenced (BSS −2.833 km = 1,674 m AGL), ground −4.50 km [D] → **flown values**.
6. **Heat-shield sep**: PK typical ~8 km, 125 m/s, E+278 vs flown Mach 0.62 at ≈ 9.9 km AGL, E+278.9 → **flown**. KG says trigger Mach 0.7 (navigated); reconstruction 0.62.
7. **Back-shell sep**: PK ~1.6 km, 80 m/s, E+364 vs flown **1,674 m, 78.6 m/s, E+375.9**.
8. **Rover separation height**: ~20 m (PK), 18.6 m (KG nominal), 17 m (2006 design) vs flown **21.5 m**.
9. **Touchdown**: PK typical E+416 s, 0.75 m/s vs flown **E+431.6 s, 0.6 m/s** (local-gravity estimate error made it softer).
10. **Entry speed**: 5,900 m/s / 13,200 mph (PK, rounded) vs **5,845.4 m/s planet-relative** [WAY] → show **5.8 km/s**.
11. **Entry altitude**: "~125 km" (PK graphic, over the areoid) vs **131.1 km above the Gale landing site** (PK text, radius 3,522.2 km) → both right; on screen say "~130 km".
12. **Peak deceleration**: PK "10–11 g likely, up to 15 g" vs flown **12.61 g**.
13. **MLE max thrust**: 3,300 N (PK, JPL paper "400–3,300 N") vs 3,000 N (2006) vs 3,100 N (Wikipedia) → **3.3 kN, throttle down to ~400 N (and ~1 % near shutdown in sky crane, KG)**.
14. **Descent propellant**: 387 kg usable (PK) vs 390 kg (WAY06, Wikipedia "390 kg of landing propellant") → **~390 kg loaded, 270 kg used**.
15. **Descent stage dry mass**: 829 kg (2008 allocation) vs "~800 kg incl. 100 kg fuel at impact" (Universe Today) → keep off screen; model **~830 kg dry**.
16. **Flyaway distance**: ≥ 150 m (PK), ≥ 300 m (KG design) vs flown **~650 m**.
17. **Bridle length**: **7.5 m** (PK, WAY06, KG) vs 7.6 m / 25 ft (Wikipedia, conversion).
18. **MMRTG**: brief "Pu-238 4.8 kg" = **4.8 kg PuO2 total, ≈ 3.3 kg Pu-238** [D EL 69 %]; mass 45 kg (PK) vs 40 kg (EL); "110 W" design vs **114 W at landing**.
19. **Drill depth**: PK "sample from up to 5 cm" vs John Klein hole **6.4 cm** vs brief "~6.5 cm" → **6.4 cm** for the first hole; the auger collects from the deeper part.
20. **ChemCam laser energy**: brief "14 mJ" (not found in what I could read; often quoted as on-target energy) vs **~30 mJ at the laser output** (OPN; "up to 35 mJ" LANL slide) → show no mJ; say "1,067 nm, 5 ns, > 1 MW on a ½ mm spot".
21. **Wheel colour**: brief "black wheels" vs photos: **bare aluminium**.
22. **Mount Sharp height**: "about 5 km" (PK) vs 5.5 km (common) → **~5 km above the floor**.
23. **Landing coordinates**: 4.6°S 137.4°E (PK, rounded target area) vs target 4.5965°S 137.4019°E vs **actual 4.5895°S 137.4417°E**.
24. **Drill fault date**: sol 1536 = 30 Nov 2016 (NTRS) vs "December 2016" (press) → **30 Nov 2016** (announced in December).
25. **Wheelbase/track**: not found in any source read → **[E] 2.2 m / 2.35 m**, check against a top-down photo before building.

Open items (not found): heat-shield and back-shell masses separately; flown peak heat rate and stagnation temperature; exact DGB gore colour layout; descent-stage outer dimensions; arm mass; current (Dec 2026) MMRTG output and odometry; exact EI latitude/longitude; Mastcam f-numbers (memory only).

---

## 9. Film beats and physical model suggestions [M]
**Sky crane cable dynamics**
- Rover (899 kg) on **3 bridles meeting at one confluence point** under the BUD, 7.5 m: pendulum period 2π√(7.5 / 3.711) = **8.9 s** [D]; the BUD brake keeps pay-out smooth, rover drops ~7.5 m in 5.3 s (≈ 1.4 m/s relative + 0.75 m/s descent) [D]. Simulate each bridle as a stiff spring–damper (nylon, slight stretch), umbilical as a slacker 4th line.
- Descent stage holds **0.75 m/s** down; thrust ≈ 6.6–6.9 kN on 4 engines at ~50 % [D]; small swing amplitude (< 0.5° visible) because guidance damps it; no visible tilt.
- Touchdown: when the rover's weight comes off the lines, the descent stage feels the load drop and **keeps descending slightly** ("touchdown accordion" 5.1 m flown) → cut → 45° pitch-away flyaway. Bridles snap back into the BUD on springs.
- Dust: engine plumes hit the ground from ~20 m: radial dust sheet, a few gravel pebbles thrown onto the deck (photos showed debris on the deck) [E].

**Entry and chute**
- Plasma: Mars CO2 entry glow is dimmer and more orange/violet than Earth's; peak brightness ~E+75 s; heat shield leading edge glows on the windward side (16° AoA) [E].
- Show the 6 EBMs as small tungsten slugs flying off in sequence (2 s apart) and the 180° roll.
- Chute: mortar puff, lines pay out (50 m), canopy opens in < 1 s, 6 g jolt, then wrist-mode wobble damped by RCS.
- Heat shield drop seen from MARDI (camera looks down-forward): black disk shrinking, 16 m away after 3 s.
- Back shell separation: descent stage falls free ~1 s before engine light, then **diverts 300 m sideways**; back shell + chute pass by and land ~600 m away [E].

**Drill cutaway**
- Section through the rock: bit Ø 1.6 cm, rotary + percussion (hammer pulses, tick-tick), auger flutes carry grey powder up; hole grows to 6.4 cm; tailings ring around the hole is grey, not red (red is only the surface dust) [S John Klein photos].
- Two delivery modes: (a) 2013 style via CHIMRA sieve (vibrate, < 150 µm) → inlet cover opens on the deck; (b) post-2018 feed-extended: arm presses the bit, then reverse spin drops powder straight into the SAM/CheMin inlet.

**ChemCam spark**
- Beam invisible (1,067 nm): show only a tiny white-blue plasma flash (~½ mm, lasts microseconds) on the rock, 30 flashes at ~3 Hz [E rate], a faint dust puff; inset: RMI close-up with a row of pits; spectrum 240–850 nm with labelled lines (Na, Ca, Fe, Si, H).
- Range ring ≤ 7 m from the mast.

**Rover rig**
- Rocker-bogie: rockers pivot via a differential so the body pitch = mean of the two sides [E]; 4 steerable corner wheels; arm 5 joints; mast pan/tilt.
- MMRTG: emissive warmth only, no glow; RHU heat keeps the box warm.
- Wheel damage toggle: pristine 2012 vs 2017 dented with 2 broken grousers on the left-middle wheel.

**Light and scene**
- Touchdown scene at **LTST 15:36**: Sun 33.7° high in the WNW (az 288°), long-ish shadows pointing ESE; butterscotch sky; Mount Sharp to the south (behind the rover if the camera looks south), rim to the north.
- Keep clouds out; Gale at Ls 150° = dusty late-winter haze, moderate.

**Keep off screen (doubtful or easily misread)**
- "3,893 kg" launch mass (typo); "2,431 kg" entry mass.
- "16 m parachute" next to "21.5 m": pick one wording (nominal 21.5 m).
- "14 mJ" laser energy; MMRTG "4.8 kg of Pu-238".
- Any heat-shield temperature other than PK's ~2,100 °C (my model heat rate is laminar and illustrative).
- Exact wheelbase/track, arm mass, descent-stage dimensions (estimates).
- "Black wheels"; "landed at Mount Sharp" (it landed on the plain ~6 km from the base).
- Odometry after Oct 2026 as a hard number (say "over 38 km").

---

## 10. Sources (key)
- [PK] NASA/JPL, *Mars Science Laboratory Landing* press kit, July 2012 (jpl.nasa.gov/news/press_kits/MSLLanding.pdf): quick facts, EDL narrative and typical-case graphic, spacecraft, rover, instruments, Gale crater. Text extracted with pdftotext.
- [WAY] D. Way et al., "Assessment of the Mars Science Laboratory Entry, Descent, and Landing Simulation", AAS 13-420 (NTRS 20130010129): EI state, GN&C mode times, EDL scorecard (Mach 1.757, 12.61 g, 34,587 lbf, BSS 1,674 m, 270 kg fuel, TD 0.6 m/s), landing 4.5895°S 137.4417°E. [WAY-P] D. Way, preliminary assessment (NTRS 20130011617): target coordinates.
- [KG] C. Karlgaard, P. Kutty, M. Schoenenberger, J. Shidner, "MSL Entry Atmospheric Data System Trajectory Reconstruction Algorithms and Flight Results", AIAA 2013 (NTRS 20130003188): EDL segment description, 2 × 75 kg CBM, 6 × 25 kg EBM, Mach 1.7 / 0.7 triggers, 32 m/s, sky-crane throttles, flyaway 45°, 695 Pa.
- [SCH] M. Schoenenberger et al., "Assessment of the Reconstructed Aerodynamics of the MSL Entry Vehicle", AAS 13-306 (NTRS 20130010088): 70° sphere-cone, 4.519 m, Sref 16.039 m², 3,152.5 kg, −16° trim, 8 × 68 lbf RCS.
- [MEDLI] A. Little et al., "MSL EDL Instrumentation (MEDLI): Hardware Performance and Data Reconstruction", AAS 13-078 (NTRS 20130009743): recession < 2.54 mm, turbulence onset.
- [WAY06] D. Way et al., "Mars Science Laboratory: Entry, Descent, and Landing System Performance", IEEE Aerospace 2006 (NTRS 20090007730): design values (19.7 m DGB, 400–3,000 N MLE, 390 kg, 7.5 m bridles, 140 kg/m²).
- [JPL-TL] JPL news, "Timeline of Major Mission Events During Curiosity's Landing", 9 Aug 2012: SCET and ERT for entry, chute, heat shield, rover separation, touchdown.
- [ULA] ULA release 26 Nov 2011 (Atlas V 541, SLC-41, 10:02 a.m. EST); [Register] The Register 26 Nov 2011 (booster cutoff 4:21.5, contact ~53 min) (search excerpts); [WP-MSL] en.wikipedia "Mars Science Laboratory" (15:02:00.211 UTC, 05:17:57.3, 650 m, read 13 Dec 2026).
- [EL] E. Lakdawalla, Curiosity book excerpt on the MMRTG, Planetary Society 14 May 2018 (114 W, 1 W/80 sols, 69 % Pu-238, 40 kg, 54 W at 17 years, power use).
- [OPN] Optics & Photonics News, Jan 2013, "Zapping Mars" (ChemCam ~30 mJ, 5 ns, 1,067 nm, 0.35–0.55 mm, 7 m); [WP-CC] en.wikipedia "ChemCam" (30 shots, Coronation 19 Aug 2012); Wiens et al. / Maurice et al. 2012, Space Sci. Rev. 170 (search excerpts only).
- [TPS excerpt] NASA TPS papers on MSL/M2020 heat shields (NTRS 20140000343 and M2020 TPS sizing, via search excerpts): 113 PICA tiles, 3.18 cm.
- [NASA-JK] NASA photojournal "Curiosity's First Sample Drilling" (sol 182, 1.6 × 6.4 cm); [PIA16226] first scoop sol 61; [PIA19400] sunset sol 956; [PIA16023] descent-stage crash ~650 m.
- [JPL-MORSE] JPL "Rover Leaves Tracks in Morse Code" (Aug 2012); [JPL-WHEEL] JPL "Breaks Observed in Rover Wheel Treads" (2017); [TPS-WHEEL] JPL robotics mobility papers (wheel 0.5 × 0.4 m, 19 grousers; sol 3150 grouser count, excerpts); Planetary Society "Curiosity wheel damage" (0.75 mm skin).
- Drill: NTRS 20230005798 (feed stall sol 1536), JPL "Curiosity rover team examining new drill hiatus", Planetary Society drill articles, PIA22326 "Duluth" (search excerpts).
- [NASA-S] NASA/JPL "Curiosity Rover Discovers a Surprise in a Martian Rock" (sulfur, 30 May 2024).
- [NASA-26] NASA "NASA's Mars Rovers Close Out Year of Records, New Science" (8 Dec 2026): 1 km climb 26 Aug, Nazca 49th hole 7 Nov, sol 5,112 on 23 Dec. [NASA-PERS] NASA/JPL Perseverance distance record (Oct 2026): Curiosity 38.07 km on 11 Oct 2026.
- JPL infographic "Curiosity's Journey Ahead" (5.5/6.6 km to the base, Glenelg 450 m, 7.7 km).
- My computations: §3.2 entry model (Python point-mass fit), Mars24-type sun/time at the landing site (Allison & McEwen 2000 algorithm), mass sums, unit conversions, sky-crane thrust and pendulum.
