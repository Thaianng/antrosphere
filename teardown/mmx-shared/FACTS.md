# MMX / MARTIAN MOONS eXPLORATION (JAXA/ISAS, launched 20 Oct 2026 JST, now in cruise to Mars): FACTS FOR THE 3D TEARDOWN + ~100 s FILM (H3-24L LAUNCH, THREE-MODULE STACK, MARS ORBIT INSERTION, QUASI-SATELLITE ORBIT AROUND PHOBOS, IDEFIX ROVER DROP, LANDING, C-SMP CORER ON THE ARM, P-SMP PNEUMATIC SAMPLER IN THE FOOTPAD, DEIMOS FLYBYS, 60 cm CAPSULE TO WOOMERA)

Research date 13/12/2026. Tags: **[S]** sourced (key in §10), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, renders, secondary source, older design document, envelope maths; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
**[P] = PLANNED / FUTURE.** Everything after the launch and the first checkout (Oct–Dec 2026) has NOT happened yet. On screen, every [P] beat needs a future-tense label ("dự kiến", "sẽ") and an "artist's impression / mô phỏng" tag. JAXA gives only years (often Japanese fiscal years, JFY = 1 Apr–31 Mar) for later events; never show day-level dates for them.
Frame [M]: three.js +y up, metres, kilograms, seconds. Launch stack axis = +y; in the press-kit render the order bottom to top is **propulsion module (bottom, against the launch adapter) → exploration module (middle, carries the landing legs, samplers, robotic arm) → return module (top, carries the capsule, the big solar wings and the high-gain antenna)** [E PK p. 24/26 renders]. Phobos frame: +x toward Mars (sub-Mars point), +z north (orbit normal) [M].
Time: UTC. JST = UTC+9. Launch **2026-10-19 19:41:03 UTC = 2026-10-20 04:41:03 JST** [S JAXA-PR], [D].

---

## 1. Status as of 13 Dec 2026 (DONE vs PLANNED)
| Date | Event | Status / Tag |
|---|---|---|
| Feb 2020 | Project phase B (JAXA "Project") | done [S PK] |
| Mar 2023 | H3 test flight 1 failure → launch slips from JFY2024 to JFY2026 | done [E memory; PK only says "change in the launch schedule"] |
| May 2024 | budget revised 46.4 → **55.3 billion yen** | done [S PK] |
| 14 Mar 2024 | IDEFIX handover to JAXA completed | done [S ISAS] |
| Jun–Aug 2024 | capsule (SRC) flight model passes pre-shipment review, handed over at MELCO Kamakura | done [S MMX-SRC] |
| 2025 | system proto-flight tests at Mitsubishi Electric Kamakura | done [S PK] |
| end Mar / 1 Apr 2026 | spacecraft arrives at Tanegashima Space Center | done [S PK], [ISAS] |
| **2026-10-20 04:41:03 JST** | **Launch, H3 flight No. 10 (H3-24L), Tanegashima (Yoshinobu LA-Y2)**; separation confirmed **71 min 13 s** after liftoff, injected into the planned (Earth-escape) trajectory | **done** [S JAXA-PR], [PK]; pad [S WP]; "escape" [E] |
| 26 Oct 2026 | news of the first signal ("first cry") after launch | done [S MMX-HP] |
| 8 Nov 2026 | OROCHI first-light image taken (released 9 Dec 2026) | done [S MMX-NEWS], date taken [S WP] |
| 8 Dec 2026 | "Initial checkout and performance verification" under way | **current phase** [S MMX-NEWS] |
| ~Aug 2027 ("summer 2027", JFY2027) | **[P] Mars orbit insertion** by the propulsion module | [S MMX-HP "2027"], [IDX-KIT "summer 2027"], [WP "August 2027"]; month [E] |
| ~1 month after MOI | [P] propulsion module jettisoned, transfer to QSO around Phobos; chance of a first distant Deimos look on the way | [S KUR], [WP] |
| 2027–2029 | [P] QSO-H → QSO-M → QSO-L mapping, landing-site selection, rehearsal descents | [S KUR] |
| late 2028 / 2029 | [P] **IDEFIX dropped** onto Phobos, 100 days of surface science | [S IDX-KIT "2028/2029"], [DLR-FF "2029"]; [!] §8.6 |
| 2029–2030 | [P] **main spacecraft lands on Phobos and samples** (2 landings planned in most sources) | [S PK], [MMX-HP]; [!] §8.5, §8.6 |
| 2030 (JFY2030) | [P] Deimos flybys (≈ 4 months, kit), then **departure from the Martian sphere** in one main-engine burn; exploration module left behind | [S PK], [IDX-KIT]; module drop [E] |
| 2031 (JFY2031) | [P] **capsule separates, re-enters, lands in Woomera, South Australia**; return module goes on into a solar orbit | [S MMX-HP], [S AUS], [IDX-KIT] |
| total | ~5 years launch → return; ~1 year each way; ~3 years at Mars | [S PK] |

---

## 2. The vehicle

### 2.1 Mass and overall size
| Item | Value | Tag |
|---|---|---|
| Launch mass (wet) | **~4,480 kg** | [S PK p. 4, 24]; older 4,200 kg [S LEAF], 4,000 kg [S KUR], [USUI]; [!] §8.1 |
| Propellant, propulsion module | **1,840 kg** (leaflet 1,750) | [S PK] / [LEAF] |
| Propellant, return module | **1,190 kg** (leaflet 1,100) | [S PK] / [LEAF] |
| Dry mass, whole stack | ≈ **1,450 kg** = 4,480 − 1,840 − 1,190 (incl. ~25 kg rover, capsule, all payload) | [D] |
| Module masses (old allocation) | propulsion 1,800, exploration 150, return 1,050 kg (2019-era, sum 3,000 ≠ 4,000; unclear dry/wet) | [E WP older revision, no primary]; keep off screen |
| Envelope, deployed | **H 5.3 m × D 4.5 m × W 9.0 m** (9.0 m = tip-to-tip across the solar wings [E]) | [S PK p. 34] ([!] axis labels differ on the JAXA site, §8.2) |
| Solar panel | each panel **2.4 m × 4.4 m** ("high-efficiency thin-film solar cells") | [S KUR Fig. 1 caption], [PK] |
| Solar wings | 2 wings on the return module (count from renders) | [E PK renders] |
| Propulsion | chemical (bipropellant [E]), "three-stage configuration" = drop modules as they empty | [S PK], [KUR] |
| Main-engine thrust, Δv | **not found** | open item |
| Comms | X-band 32 kbit/s, Ka-band 128 kbit/s at max Earth distance 2.5 AU (round trip ~40 min; mission page "up to 44 min") | [S PK], [MMX-MISSION] |
| Ground | Misasa MDSS 54 m (Ka 32 GHz + X 8 GHz), Usuda UDSC 64 m, Uchinoura 34 m, NASA DSN, ESA ESTRACK; ESA also provides a transponder + power amplifier | [S PK], [WP] |
| Landing navigation | image-matching navigation, SLIM heritage | [S PK] |
| Builder | **Mitsubishi Electric (MELCO)**, Kamakura Works | [S PK] |
| Cost | 55.3 billion yen | [S PK] |

### 2.2 The three modules [S unless tagged]
| Module | Job | Carries | Fate |
|---|---|---|---|
| **Propulsion module** (bottom) | outbound cruise corrections + **Mars orbit insertion** | big propellant tanks (1,840 kg) | [P] jettisoned after MOI, before the move to Phobos [S KUR], [MMX-MISSION] |
| **Exploration module** (middle) | Phobos proximity ops, landing, sampling | landing gear (shock-absorbing legs), C-SMP on the robotic arm, P-SMP in a leg, LIDAR, MSA, OROCHI, TENGOO, MEGANE, MIRS | [P] stays in Mars space when the return module departs [S MMX-MISSION configuration captions]; exact moment [E] |
| **Return module** (top) | Mars departure + 1-year trip home | **SRC capsule**, solar wings, CMDM, IREM, SHV cameras, 1,190 kg propellant | [P] releases the capsule near Earth (2031), then a final burn into a heliocentric orbit [S IDX-KIT] |
Instrument-to-module split from DLR facts page [S DLR-FF]. Rover location on the stack: not stated; on a side face of the exploration module in renders [E].

### 2.3 Science and technology payload (13 items: 11 science incl. samplers/SRC/rover + 2 technology)
| Name | What | Key numbers | Provider | Tag |
|---|---|---|---|---|
| **TENGOO** | telescopic nadir camera (panchromatic) | 40 cm/px at 20 km; FOV 1.1° × 0.82° ([E] column alignment in KUR Table 4 is garbled) | JAXA | [S KUR], [USUI] |
| **OROCHI** | wide-angle multiband camera, 7 bands 390–950 nm + mono | FOV 66° × 53°; 20 m/px at 20 km; 1 mm/px over 1 × 1 m at the sampling point; designed to see the ~0.7 µm OH band | JAXA | [S KUR] |
| **MIRS** | near-IR imaging spectrometer **0.9–3.6 µm**, 10 nm sampling | < 20 m at 20 km; OH band ~2.7 µm | **CNES** (+ Paris Observatory) | [S KUR], [USUI] |
| **MEGANE** | gamma-ray + neutron spectrometer | gamma 0.4–8 MeV, < 5.1 keV FWHM @ 1,454 keV; Si/Fe, K, H in top tens of cm | **NASA** (JHU APL, LLNL) | [S KUR] |
| **LIDAR** | laser altimeter **1,064 nm** | ranging 100 m – 100 km; shape, rotation, gravity | JAXA | [S KUR] |
| **CMDM** | dust counter on the MLI top film | dust > 10–20 µm, > 0.16 km/s; looks for a Phobos/Deimos dust ring | JAXA | [S KUR] |
| **MSA** | ion mass spectrometer | ~5 eV/q – 30 keV/q, 1–100 amu | JAXA (+ IRAP/CNES [E]) | [S KUR] |
| **IREM** | radiation monitor (solar energetic particles, crew-dose method) | — | JAXA | [S PK], [LEAF] |
| **SHV** | NHK Super Hi-Vision 8K/4K cameras (outreach) | — | NHK/JAXA | [S PK], [LEAF] |
| **C-SMP**, **P-SMP**, **SRC** | sampling and return, §3 | | JAXA / NASA (Honeybee) / JAXA | [S PK] |
| **IDEFIX** | rover, §4 | | CNES + DLR | [S PK] |

---

## 3. Phobos landing and sampling [P: none of this has happened]

### 3.1 Getting there: quasi-satellite orbits [S KUR unless tagged]
| Item | Value | Tag |
|---|---|---|
| Why QSO | Phobos's Hill sphere is barely above its surface, so MMX orbits **Mars** on a path almost identical to Phobos's; seen from Phobos it circles the moon in a retrograde ellipse (long axis ⟂ to the Mars direction, ≈ 2 × the short axis) | [S KUR], [PK] |
| QSO-H | semi-major axis **200 km** | [S KUR] |
| QSO-M | **100 km**, period **7.1 h** | [S KUR] |
| QSO-L series | **≤ 50 km**, period **5.7 h** | [S KUR] |
| 3D-QSO | tilted, ≤ 30 km off the equatorial plane, to see the poles | [S KUR] |
| Phobos orbital period (reference) | 7.65 h | [S KUR] |
| Constraints | solar conjunctions, Mars occultations, long eclipses near equinoxes → landings timed near closest Earth distance | [S PK], [KUR] |

### 3.2 Descent and touchdown
| Item | Value | Tag |
|---|---|---|
| Descent | from low QSO: **ballistic descent to ~2 km** above the site, then final vertical descent; last part **free fall without thruster firing** (keeps plume products off the sample) | [S KUR], [USUI] |
| Hazard avoidance | autonomous hazard detection and avoidance | [S KUR] |
| Rehearsals | rehearsal descents/ascents with close-up imaging before the real landing | [S KUR] |
| Landing gear | legs with a mechanism that absorbs momentum so the craft does not bounce | [S KUR]; **4 legs** [E renders] |
| Time on the surface | "several hours"; each landing+sampling op **2.5 h**; ~**1.5 h usable for sampling**; one-way light delay ~15 min | [S PK], [USUI], [WP]; 1.5 h [E C-SMP paper excerpt via search] |
| Number of landings | **2 planned** (PK: "Two landings are planned"; JAXA home: "two soft-landing operations") vs mission page "two landings: one for the rover, one for the main spacecraft" vs Wikipedia "once or twice" | [!] §8.5 |
| Plan per landing | both C- and P-sampling at each site | [S USUI] |

### 3.3 C-SMP coring sampler (JAXA) on the robotic arm
| Item | Value | Tag |
|---|---|---|
| Arm | joint-arm **manipulator** mounted **under** the lander, with camera and sensors; images the ground, sends live images + 3D terrain, avoids pebbles/hard spots near the ground-chosen point | [S KUR], [MMX-CSMP], [PSMP-NTRS] |
| Arm length, joints | **not found** | open item; [M] ~1.5 m, 5 joints for animation only |
| Corer | **inner Ø 2 cm**, penetrates **> 2 cm** deep; corer is shot into the ground (projectile-like), not drilled | [S KUR]; "fired" [E WP] |
| Tubes | "more than two core soil tubes" | [S USUI] |
| Sample mass | **≥ 10 g** per core (each core volume sized for > 10 g) | [S KUR], [USUI] |
| Transfer | inner sample holder → **SSTM** (sample transfer mechanism) → container inside the SRC; container vacuum-sealed | [S MMX-CSMP], [KUR] |
| Autonomy | must decide on its own because of the light delay and limited surface time | [S MMX-CSMP] |

### 3.4 P-SMP pneumatic sampler (NASA / Honeybee Robotics)
| Item | Value | Tag |
|---|---|---|
| Where | **on a lander leg / in a footpad**; sampling funnel at the foot, control box at the top of the sub-leg | [S PSMP-NTRS], [HB] |
| How | ultra-pure **nitrogen** jets: excavation nozzles kick regolith up, transport nozzles blow it up the tube into the **sample canister** higher up the leg; no moving parts in the collection path; PlanetVac heritage | [S PSMP-NTRS] |
| Gas | tank rated **5,000 psi** (34.5 MPa [D]) | [S PSMP-NTRS] |
| Speed | can sample **as soon as ~5 s after touchdown** | [E search excerpt of HB/NASA text] |
| Sample | surface veneer, "small amount" (~10 g in WP) | [S LEAF]; mass [E WP] |
| Retrieval | the robotic arm pulls out the canister and puts it in the capsule | [S PSMP-NTRS], [KUR] |
| Delivered | shipped to JAXA Feb 2023 | [S HB] |

### 3.5 Sample return capsule (SRC)
| Item | Value | Tag |
|---|---|---|
| Diameter | **60 cm** (Hayabusa/Hayabusa2: 40 cm) | [S MMX-SRC] |
| Mass | **41 kg** (2018 design target; same deck also shows 50 kg) | [E YAMADA-2018]; [!] §8.4 |
| Design | Hayabusa SRC concept scaled up: ablative front heat shield (arc-jet tested at NASA Ames, Feb 2022), parachute, beacon | [S MMX-SRC]; beacon [E Monoist] |
| Status | flight model done 2024, integrated in the return module | [S MMX-SRC] |
| Landing | **Woomera Prohibited Area, South Australia, 2031** [P] | [S AUS], [MMX-HP] |
| Planetary protection | "unrestricted Earth return" (Category V unrestricted, as Hayabusa2) | [S IDX-KIT], [PK] |
| Sample target | **≥ 10 g** (Hayabusa2 aimed for 0.1 g, got 5.4 g) | [S PK] |

---

## 4. IDEFIX rover (CNES + DLR) [P on Phobos]
| Item | Value | Tag |
|---|---|---|
| Mass | **~25 kg** (DLR facts) / **23 kg** (2026 launch kit) / "< 30 kg" | [!] §8.3 |
| Size (stowed) | **41 × 37 × 23 cm** (DLR: 415 × 376 × 231 mm) | [S IDX-KIT], [DLR-FF] |
| Payload mass | 2.5 kg | [S DLR-FF] |
| Weight on Phobos | 25 kg × 0.0057 m/s² = **0.14 N** ≈ weight of ~15 g on Earth ("a grape") | [D], [S IDX-KIT] |
| Locomotion | **4 legs + 4 wheels**, legs rotate 360° at the "shoulders"; non-steerable wheels, **skid steering** or "inching" crawl | [S IDX-KIT], [BARTH] |
| Wheels | **Ø 214 mm × 53 mm wide, 190 g each**, high-strength aluminium, wall < 1 mm, **9 curved grousers** | [S DLR-WHEEL] |
| Speed | **~1 mm/s** | [S DLR-FF], [IDX-KIT] |
| Power | solar panels **415 × 363 mm**, ≥ 60 Wh per Phobos day (~7 h); body tilts to point panels at the Sun | [S DLR-FF], [IDX-KIT] |
| Instruments | **RAX** Raman spectrometer (DLR, INTA/UVA, JAXA/U. Tokyo [E]); **miniRAD** 6-band IR radiometer (DLR); **NavCams** stereo pair on the front, tilted down (CNES), 1 mm/px at 1 m; **WheelCams** 2 cameras on the belly watching the wheels (CNES), ~100 µm/px, LED lighting | [S IDX-KIT], [MICHEL], [DLR-FF] |
| Body | carbon-fibre panels | [S IDX-KIT] |
| Drop | released **40–100 m** above the surface (< 100 m in Michel), pushed off by the separation system (MECS) at a controlled speed; free fall "about a minute", bounces, comes to rest, then **uprights itself autonomously** and deploys its solar panels | [S IDX-KIT], [MICHEL] |
| Free-fall check | from 40 m with zero push: t = √(2·40/0.0057) = **118 s**, impact 0.68 m/s; from 100 m: 187 s, 1.07 m/s | [D]; the "~1 min" in the kit implies a push of a few dm/s [E] |
| Life | **100 days** of science; left on Phobos; no link after MMX departs (relay only through MMX) | [S IDX-KIT], [DLR-FF] |
| Jobs | scout the landing site (regolith strength, sinkage), mineralogy, thermal inertia, first wheeled driving in milli-g | [S IDX-KIT], [MICHEL] |
| Control | DLR LCC Cologne + CNES Toulouse | [S IDX-KIT] |
| Name | Idefix ("Dogmatix"), name registered ® | [S IDX-KIT] |

---

## 5. Phobos and Deimos (reference) [S unless tagged]
| Item | Phobos | Deimos | Tag |
|---|---|---|---|
| Triaxial semi-axes | **13.3 × 11.1 × 9.1 km** → **26.6 × 22.2 × 18.2 km** | 7.5 × 6.1 × 5.2 km → 15.0 × 12.2 × 10.4 km | [S KUR Tab. 1] / [D] |
| Mass | **1.0626 × 10¹⁶ kg** | 1.51 × 10¹⁵ kg | [S KUR] |
| Volume / density | 5,621 km³ / **1.89 g/cm³** (1.86–1.88 also common) | 997 km³ / 1.51 g/cm³ | [S KUR] |
| Mean radius | ≈ 11.0 km (equal volume) | ≈ 6.2 km | [D] |
| Semi-major axis | **9,376 km** (2.76 R_Mars) | 23,463 km (6.92 R_Mars) | [S KUR] / [E JPL SSD standard values] |
| Height above Mars surface | ≈ **5,980 km** (9,376 − 3,396) | ≈ 20,070 km | [D] |
| Period | **7 h 39 min** (7.65 h), faster than Mars rotates → rises in the west, ~2×/sol | 30.3 h | [S KUR], [IDX-KIT] / [E] |
| Orbital speed | ≈ 2.14 km/s | ≈ 1.35 km/s | [D] |
| e / i (Laplace plane) | 0.0151 / 1.09° | 0.0003 / 1.79° | [S KUR] |
| Surface gravity | **~0.0057 m/s²** (≈ 1/1,700 g; varies ~2× over the surface with shape + Mars tide) | ~0.003 m/s² | [S IDX-KIT], [WP-PH]; Deimos [E] |
| Escape speed | **11.4 m/s** | ~5.6 m/s | [S IDX-KIT] / [E] |
| Albedo | **0.07** (one of the darkest bodies) | 0.068 | [S KUR] |
| Surface temperature | −170 °C to +70 °C | — | [S IDX-KIT] |
| Rotation | synchronous (same face to Mars) | synchronous | [S standard] |
| Stickney crater | **~9 km** across (≈ 40 % of the moon's width), centred near the equator ~49°W, i.e. between the sub-Mars point (0°) and the leading apex (90°W) | — | [S WP-ST]; position [E memory, check against a shape model before placing it] |
| Grooves | parallel grooves/fractures, possibly tidal or from rolling ejecta | — | [S IDX-KIT] |
| Tidal decay | orbit shrinks **~1.8 cm/yr** (≈ 1.8 m per century); ring or impact in tens of Myr | — | [S WP-PH], [IDX-KIT] |
| Colour units | "red" and "blue" units (blue around Stickney) | red only | [S PK], [MICHEL] |
| Spectral type | D/T-type-like, carbonaceous-looking | same | [S KUR] |
| Origin | captured asteroid **or** giant-impact debris: **MMX is built to decide** | | [S PK] |

---

## 6. Launch details
| Item | Value | Tag |
|---|---|---|
| Rocket | **H3-24L** (2 × LE-9 first-stage engines, 4 × SRB-3, long fairing) = the most powerful H3 configuration; flight No. 10; first H3 interplanetary launch | [S PK], [JAXA-PR], [WP] |
| H3-24L | length **63 m**, mass without payload **574 t** | [S PK] |
| Liftoff | 2026-10-20 04:41:03 JST = 2026-10-19 19:41:03 UTC | [S JAXA-PR] / [D] |
| Spacecraft separation | T + **71 min 13 s** ≈ 20:52:16 UTC | [S JAXA-PR] / [D] |
| Earth–Mars cruise | just under 1 year → Mars ~Aug 2027 | [S PK] / [E] |

---

## 7. Numbers worth showing in the film (all [S] or [D]; [P] beats in future tense)
| Beat | On-screen number |
|---|---|
| Launch | 20/10/2026 · 04:41 JST · H3-24L · 63 m · 4.48 t spacecraft |
| Stack | 3 modules · 9 m across the wings · 5.3 m tall |
| Cruise | ~1 year · Mars in 2027 (dự kiến) |
| Phobos | 26 × 22 × 18 km · 6,000 km above Mars · one lap 7 h 39 min · gravity 1/1,700 of Earth |
| QSO | 200 → 100 → 50 km |
| IDEFIX | 25 kg · 4 wheels Ø 21 cm · 1 mm/s · 100 days |
| Landing | 2 landings planned · free-fall last metres · ~2.5 h on the ground |
| Samples | corer Ø 2 cm, > 2 cm deep · nitrogen jets in the footpad · ≥ 10 g |
| Home | capsule 60 cm · Woomera, Australia · 2031 (dự kiến) |

---

## 8. Contradictions and choices
1. **Launch mass**: 4,000 kg (KUR 2021, USUI 2020) → 4,200 kg (JAXA leaflet) → **4,480 kg (press kit, Aug/Sep 2026, current)**. Propellant 1,750/1,100 (leaflet) vs **1,840/1,190 (PK)**.
2. **Envelope axes**: PK labels "Height 5.3 m, Depth 4.5 m, Width 9.0 m"; a JAXA web page (via search) labels 9.0 m as "length". Same three numbers → use **5.3 × 4.5 × 9.0 m, 9 m across the solar wings** [E for the wing attribution].
3. **IDEFIX mass**: 25 kg (DLR facts) vs **23 kg** (DLR/CNES launch kit, 2026) vs "< 30 kg" (WP). Flight rover likely ended at ~23–25 kg → say **"about 25 kg"** or "23–25 kg"; never "30 kg".
4. **Capsule mass**: 41 kg vs 50 kg in the same 2018 JAXA slide deck; no current number → keep the mass off screen, show **60 cm**.
5. **Number of landings**: PK + JAXA home: 2 soft landings by the main spacecraft; JAXA mission page: "Two landings: one for the rover, one for the main spacecraft"; WP: "once or twice in 2030"; USUI/KUR: two sites. → say **"up to 2 landings planned"**; never "landed twice".
6. **Dates after MOI**: rover drop 2028/2029 (kit), 2029 (DLR facts), "late 2028 or early 2029" (press); main landing/sampling 2029 (DLR facts) vs 2030 (WP). → show **years only, "2029–2030"**, labelled dự kiến.
7. **Return year**: "return to Earth 2031" everywhere current; PK table uses JFY2031 (Apr 2031–Mar 2032) → **"2031"**. Old papers say 2029: outdated.
8. **Corer depth wording**: KUR/USUI "penetrate > 2 cm"; JAXA blog "up to 2 cm"; leaflet "to a depth of 2 cm" → **"deeper than 2 cm"** (the requirement), or just "a few cm".
9. **Phobos density**: 1.89 (KUR, Thomas 1989 volume) vs 1.86–1.88 (newer shape models) → say **"~1.9 g/cm³"** or skip.
10. **Phobos size**: PK says "diameter 23 km"; triaxial **26.6 × 22.2 × 18.2 km** (KUR) → show the triaxial numbers, or "~22 km average".
11. **Rover drop height/time**: 40–100 m (kit) vs < 100 m (Michel); kit's "about a minute" of free fall is shorter than pure free fall from 40 m (118 s) → don't show a fall time; animate ~1–3 min at film speed-up.

Open items (not found): main-engine thrust and Δv budget; real module dry masses; landing-leg count (4 from renders); robotic-arm length and joint count; exact rover mounting point; P-SMP canister mass; Mars arrival day; any TCM dates; exploration-module release moment.

---

## 9. Film beats and physical model suggestions [M]
**Launch and stack**
- H3-24L: white core, 4 SRB-3 boosters peel off, long fairing splits; spacecraft separation at T+71 min over the ocean (night launch, 04:41 local: dark sky, Tanegashima lights).
- Teardown order (explode +y): propulsion module (tanks), exploration module (legs folded, arm stowed under the deck, P-SMP funnel in one footpad, rover on a side), return module (capsule cone on top/side, wings 2 × 2.4 × 4.4 m panels, HGA).

**Mars and QSO**
- MOI burn: propulsion module main engine glow, then propulsion module drifts away (show as a separate tumbling body).
- QSO: draw the orbit **in the Phobos-fixed frame** (retrograde ellipse 2:1, Mars direction along the short axis) and, as a toggle, in the Mars-centred frame (two almost identical circles). Illustrative line only (see no-orbit-lines rule: a needed orbit = designed illustrative line).
- Phobos lit by a 0.36° Sun disc at ~1.52 AU (~590 W/m² [D]); Mars fills ~42° of sky from Phobos (2 × atan(3,396/5,980)) [D] → huge Mars in the background.

**IDEFIX drop**
- Push-off from 40–100 m, slow fall, 2–3 low bounces (restitution ~0.3 [M]), comes to rest on its side → legs swing through 360° to stand on 4 wheels, panels open, body tilts toward the Sun; drive at 1 mm/s (speed up 100× with an on-screen ×100 label).
- Dust: in 0.0057 m/s² grains kicked at 0.1 m/s hang ~35 s and travel ~1.8 m ([D] t = 2v/g) → slow, high, lazy arcs.

**Landing and sampling**
- Ballistic descent to ~2 km, final vertical descent, thrusters off for the last part, legs touch, shock absorbers stroke, no bounce.
- P-SMP: puff of nitrogen at the footpad, regolith blown up the leg tube within seconds.
- Arm unfolds from under the deck, camera scans the ground, corer shot into the regolith (> 2 cm, Ø 2 cm), arm lifts the core and hands it into the transfer mechanism → capsule container closes.
- Ascent: modest thrust; Phobos escape speed is only 11 m/s.

**Return**
- Deimos flyby (small, smoother, dusty), Mars departure burn, exploration module left behind, return module cruise, capsule release, blazing entry over South Australia at night/dusk [M], parachute, beacon, recovery in Woomera desert.

**Keep off screen (doubtful or not yet happened)**
- Any day-level date after Dec 2026; "landed", "collected", "returned" in past tense.
- 4,000 kg / 4,200 kg launch mass (old); capsule mass; module dry masses.
- "IDEFIX 30 kg"; free-fall time; arm length; engine thrust.
- "MMX lands twice" as a fact; "10 cm deep core".
- "First mission to Phobos" (Phobos 1/2 and Phobos-Grunt tried; say "first sample return from the Martian system" and "first rover on a Martian moon (if it works)").
- "Phobos will crash next century" (tens of millions of years).
- JAXA images presented as NASA public domain.

---

## 10. Sources (key)
- [PK] JAXA/ISAS MMX Project Team, *Martian Moons eXploration (MMX) Mission Press Kit*, Aug 2026 (rev. NC2 16 Sep 2026): fanfun.jaxa.jp/countdown/mmx_h3f10/files/mmx_press-kit_en_20260917.pdf (4,480 kg, 1,840/1,190 kg, H3-24L 63 m / 574 t, 5.3 × 4.5 × 9.0 m, X 32 / Ka 128 kbit/s, 13 instruments, 55.3 bn yen, profile 2026/2027/2030/2031 JFY, two landings). Text via pdftotext.
- [JAXA-PR] JAXA press release, 20 Oct 2026, "Launch result of H3 F10 / MMX": global.jaxa.jp/press/2026/10/20261020-1_e.html (04:41:03 JST, separation 71 min 13 s).
- [MMX-HP] MMX project home: www.mmx.jaxa.jp/en/ (launch success, first-signal news 26 Oct 2026, 2027 arrival, 2 soft landings, 10 g, 2030 departure, 2031 Australia).
- [MMX-MISSION] www.mmx.jaxa.jp/en/mission/ (module configurations per phase, "two landings: one for the rover, one for the main spacecraft", 44 min round trip).
- [MMX-NEWS] mmx-news.isas.jaxa.jp: 8 Dec 2026 initial checkout; 9 Dec 2026 OROCHI first light. [MMX-SRC] ?p=2356 (2 Aug 2024: SRC 60 cm, 1.5 × Hayabusa, Ames arc-jet Feb 2022, FM done). [MMX-CSMP] ?p=2433 (21 Nov 2024: C-SMP arm, SSTM, autonomy).
- [ISAS] www.isas.jaxa.jp/en/missions/spacecraft/current/mmx.html (schedule, IDEFIX handover 14 Mar 2024, arrival at TNSC 1 Apr 2026).
- [KUR] K. Kuramoto et al., "Martian moons exploration MMX: sample return mission to Phobos elucidating formation processes of habitable planets", *Earth Planets Space* 74:12 (2022), doi:10.1186/s40623-021-01545-7 (Table 1 moon properties, Table 4 instruments, 4,000 kg, panel 2.4 × 4.4 m, corer Ø 2 cm > 2 cm, P-sampler on a landing pad, QSO 200/100/50 km, 7.1/5.7 h, ballistic descent to ~2 km, shock-absorbing landing gear). Full text via pdftotext.
- [USUI] T. Usui et al., "The Importance of Phobos Sample Return for Understanding the Mars-Moon System", *Space Sci. Rev.* 216:49 (2020), doi:10.1007/s11214-020-00668-9 (> 2 core tubes on a robotic arm, 2.5 h per landing op, free-fall final descent, > 10 g).
- [LEAF] JAXA leaflet "MMX Martian Moons eXploration" (exploration.jaxa.jp/assets/img/program/Leaflet_MMX-e_A4.pdf): 4,200 kg, 1,750/1,100 kg, C-SMP 2 cm, P-SMP nitrogen.
- [PSMP-NTRS] Honeybee Robotics / NASA, "MMX Pneumatic Sampler (P-SMP)", AIAA ASCEND 2021 (NTRS 20210022478): leg-mounted, nozzles, 5,000 psi N2, canister + arm. [HB] Honeybee Robotics "Ships Phobos Mining System to JAXA" (Feb 2023, via search excerpt).
- [MICHEL] P. Michel et al., "The MMX rover: performing in situ surface investigations on Phobos", *Earth Planets Space* 74:2 (2022), doi:10.1186/s40623-021-01464-7 (release < 100 m, self-uprighting, NavCam/WheelCam/miniRAD/RAX specs).
- [IDX-KIT] DLR/CNES "Idefix interactive launch kit" (2026), dlr.de/en/media/publications/miscellaneous/idefix_launch_kit_en_links.pdf (23 kg, 41 × 37 × 23 cm, 40–100 m drop, 1 mm/s, 100 days, Phobos 0.0057 m/s², 11.4 m/s, −170/+70 °C, Deimos 4 months, timeline).
- [DLR-FF] DLR "MMX – Facts and figures": dlr.de/en/research-and-transfer/projects-and-missions/mmx/facts-and-figures (25 kg, 231 × 376 × 415 mm, 2.5 kg payload, 60 Wh/Phobos day, panel 415 × 363 mm, instruments by module, 2029 rover + sampling).
- [DLR-WHEEL] DLR "Intelligent wheels – safe locomotion on unknown terrain" (Ø 214 mm, 53 mm, 190 g, 9 grousers). [BARTH] Barthelmes et al., ASTRA 2023, "Driving in Milli-G: the flight model of the MMX rover locomotion subsystem" (4 legs, 360° rotatable, via search excerpt).
- [YAMADA-2018] T. Yamada (JAXA), "Future plans of Hayabusa SRC heritage technology", IPPW-15, 2018 (SRC 60 cm, 41 kg; 50 kg in a table), via search excerpt.
- [AUS] Australian Space Agency (space.gov.au) and ISAS topic 24 Oct 2022: MMX capsule landing in Australia (Woomera), via search excerpt.
- [WP] en.wikipedia "Martian Moons eXploration" (read 13 Dec 2026; last edited 9 Dec 2026): 19 Oct 2026 19:41:03 UTC, LA-Y2, H3-24L, MOI Aug 2027, OROCHI first light taken 8 Nov 2026, old module allocations. [WP-PH] en.wikipedia "Phobos (moon)" (0.0057 m/s², 11.39 m/s, 1.8 cm/yr). [WP-ST] en.wikipedia "Stickney (crater)" (9 km).
- [ESA] ESA "MMX lifts off to Mars's moon Phobos" (Oct 2026): arrival "next summer", ESA Mission of Opportunity (transponder, amplifier, ESTRACK).
- My computations: dry-mass difference, UTC conversions, Phobos height/speed/mean radius, free-fall times and impact speeds, rover weight on Phobos, dust hang time, Mars angular size from Phobos, sunlight at 1.52 AU.
