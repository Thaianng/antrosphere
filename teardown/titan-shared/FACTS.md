# Titan IIIE / Centaur D-1T (TC-6 Voyager 1, TC-7 Voyager 2): facts for the teardown model

Flags: **OK** = read in a primary NASA/contractor document · **~** = derived by me from primary numbers, read off a drawing or photo, or not fully consistent between sources · **!** = secondary only (Wikipedia/Astronautix etc.) or not found, so treat as a placeholder.

## Sources (short keys)

| Key | Document | URL |
|---|---|---|
| FDR6 | Lewis Research Center, *Titan/Centaur D-1T TC-6 Voyager Flight Data Report* (1977). Primary; the best single source. | https://www1.grc.nasa.gov/wp-content/uploads/TC-6-Voyager-Flight-Data-Report-1976.pdf |
| TC1 | NASA TM X-71692, *Titan/Centaur D-1T TC-1 Proof Flight post-flight evaluation* (1974). Same vehicle family. | https://ntrs.nasa.gov/api/citations/19750013258/downloads/19750013258.pdf |
| SYS | General Dynamics/Convair CASD-LVP73-007, *Titan IIIE/Centaur D-1T Systems Summary* (Sept 1973) | https://ntrs.nasa.gov/api/citations/19750004937/downloads/19750004937.pdf |
| PK | NASA Press Kit Release 77-136, *Voyagers 1 and 2* (4 Aug 1977) | https://ntrs.nasa.gov/api/citations/19770079866/downloads/19770079866.pdf |
| JPL | JPL Publication 83-53 / NASA CR-174571, *Telecommunications and Data Acquisition Support for Voyager*, Tables 3-1 and 3-2 (actual GMT launch mark events) | https://ntrs.nasa.gov/api/citations/19840003118/downloads/19840003118.pdf |
| WIKI | Wikipedia, Titan IIIE (secondary) | https://en.wikipedia.org/wiki/Titan_IIIE |
| AX | Astronautix UA1205 (secondary) | http://www.astronautix.com/u/ua1205.html |

Units: 1 in = 0.0254 m, 1 lb = 0.45359 kg, 1 lbf = 4.448 N, 1 ft/s = 0.3048 m/s.

---

## A. Geometry

### A0. Station system and stack heights

FDR6 Fig 3-3 ("Overall TC-6, -7 vehicle configuration") and TC1 Figs V-1A-1, VIII-1-2 and VII-1A-1 give the station numbers. **Titan stations increase downward**, from 220.151 at the Titan/Centaur interface to **1375.80 at the base** (the Stage I engine exit plane). **Centaur stations increase upward**: the same interface is Centaur 2127.43 and the CSS nose tip is 2882.25. Total length is **1910.47 in = 159.21 ft = 48.53 m** (FDR6 Fig 3-3, OK).

In the table, h is the height above the vehicle base in metres. The base is the Stage I nozzle exit, and the SRM nozzle exits sit in practically the same plane (~). I worked out h from the stations: h = (1375.8 − Titan sta)·0.0254, or h = 29.354 + (Centaur sta − 2127.43)·0.0254.

| Station | h (m) | What | Flag / src |
|---|---|---|---|
| Titan 1375.8 | 0.00 | Stage I LR87 nozzle exits (vehicle base) | OK FDR6 Fig 3-3, TC1 Fig VIII-1-2 |
| Titan 936.4 | 11.16 | Stage I tension splice between the fuel tank (lower) and oxidizer tank (upper) | OK TC1 Fig VIII-1-2 |
| Titan 617.5 | 19.26 | Bottom of the Stage I interstage structure (blast ports) | OK TC1 Fig VIII-1-2 |
| Titan 500 | 22.25 | Stage I top / Stage II aft skirt (separation plane) | OK TC1 Fig VIII-1-2 |
| Titan 361.5 | 25.76 | Stage II retro-rocket nozzle exit plane (4 recessed retros) | OK TC1 Fig VIII-2-1 |
| Titan 220.151 = Centaur 2127.43 | 29.35 | Top of the Titan Stage II forward skirt (thermal barrier); aft ring of the Centaur interstage adapter (ISA) | OK |
| Centaur 2180.48 | 30.70 | ISA ring that the CSS bolts to (bottom of the CSS boattail) | OK TC1 Fig VII-1A-1, SYS |
| Centaur 2209.0 | 31.43 | CSS circumferential Super-Zip joint (top of the boattail) | OK SYS |
| Centaur 2240.78 / 2241.78 | 32.23 / 32.26 | ISA forward ring = Centaur tank aft ring; also the CSS aft field joint | OK SYS, TC1 |
| Centaur ~2438.7 / 2434.6 | ~37.2 | Centaur tank / stub adapter joint (forward end of the tank cylinder) | OK SYS |
| Centaur 2514.0 | 39.17 | CSS payload-section field joint | OK SYS |
| Centaur 2489.60 | 38.55 | Centaur forward interface = Voyager adapter base; the top of the "Centaur D-1T" bracket in Fig 3-3 | OK FDR6 Fig 3-3 |
| Centaur 2882.25 | 48.53 | CSS nose tip | OK FDR6 |

Other overall dimensions:
- Titan IIIE without Centaur: 98 ft (29.9 m), "slightly more than 30 ft across at the extreme" (SYS §1.1.1, OK).
- Core diameter 10 ft = 3.05 m (SYS, OK).

### A1. UA1205 solid rocket motors (Stage 0), x2

| Item | Value | Flag / src |
|---|---|---|
| Diameter | 120 in = 3.05 m | OK SYS, TC1 |
| Height incl. nose fairing | 85 ft (SYS) / 85.5 ft = 26.06 m (TC1 Fig V-1A-1, nose tip to nozzle exit) | OK |
| Base | Nozzle exit is about level with the core base. TC1 draws 96 ft from the Titan interface down to the SRM exit; the core is 96.3 ft. So the SRM nose tip is at h ≈ 26.0 m, about 3.3 m below the top of the Titan. | ~ |
| Case build | Forward closure (95 in, star grain, carries the igniter) + 5 identical segments (each 10 ft dia × 10 ft; SYS lists "center 129 in", probably with joint hardware) + aft closure (projects 64 in, ends in a 57 in boss for the nozzle). D6aC steel, pin-and-clevis joints (240 pins). | OK SYS §6.2.1, TC1 |
| Nose | Aluminium nose fairing on an aluminium nose support skirt. Drawn as a cone with a rounded tip, about 1.5–2 diameters long. No dimension given. | ~ drawings |
| Nozzle | ~11.5 ft (3.5 m) long assembly (throat + 2-piece exit cone), expansion ratio 8:1, 17° half-angle, canted **6°** outward so the thrust lines pass near the vehicle CG | OK SYS, TC1 |
| Nozzle exit diameter | **≈2.5–2.6 m**. Not stated anywhere. I derived it from 8:1 and a throat of ~0.9 m (F ≈ 1.2 Mlbf, Pc ≈ 750 psia). | ~ derived |
| TVC | N2O4 liquid injection through 24 valves at area ratio 3.5. Side tank ~22 ft long × 3.5 ft dia (6.7 × 1.07 m) strapped along each SRM. | OK SYS |
| Attachments | Core-support longerons with ball joints at the aft support skirt (carry thrust into the core); forward outriggers / core-SRM support ring at the forward closure. 8 staging rockets per SRM (4 in the nose support skirt, 4 aft), each 4,800 lbf for ~2.6 s, push the SRMs away. | OK TC1, SYS |

### A2. Titan core Stage I (LR87-AJ-11)

| Item | Value | Flag / src |
|---|---|---|
| Diameter | 3.05 m | OK |
| Length | 63 ft (SYS), from the bottom of the interstage to the engine exit (sta 617.5 to 1375.8 = 19.26 m). With the interstage structure: sta 500 to 1375.8 = 22.25 m (73 ft). | OK / ~ |
| Tank order | **Oxidizer (N2O4) tank on top, Aerozine-50 fuel tank below**. Ox tank: sta 617.5 to 936.4 (8.1 m, incl. skirts); fuel tank: 936.4 to engine area (~10 m). | OK TC1 Figs V-1A-1, VIII-1-2 |
| Engine | 2 thrust chambers on one frame, each gimbaled; expansion 15:1; engine heat shield and lace-on nozzle jackets against SRM radiation | OK TC1, SYS |
| Nozzle exit diameter | ~1.14 m each; engine length ~3.1–3.8 m | ! WIKI Aerojet LR87 |

### A3. Titan core Stage II (LR91-AJ-11)

| Item | Value | Flag / src |
|---|---|---|
| Length | 23 ft (SYS); sta 220.15 to 500 = 7.11 m | OK |
| Tank order | **Oxidizer on top, fuel below** (same as Stage I) | OK TC1 Fig V-1A-1 |
| Engine | 1 chamber, expansion 49.2:1, gimbaled in pitch/yaw. Roll comes from a swivelling turbine-exhaust (roll-control) nozzle. The nozzle hangs down inside the Stage I interstage ("fire in the hole" start). | OK TC1 |
| Nozzle size | Exit ~1.6 m dia, engine length ~2.8 m | ! WIKI LR91 |
| Extras | Forward skirt carries an internal truss with the Titan electronics, a 10 ft Dacron thermal barrier on top, and 4 retro-rockets for Titan/Centaur separation | OK FDR6, TC1 |

### A4. Interstage / Centaur-Titan adapter

- **Stage I interstage:** sta 500 to 617.5 (2.98 m). Skin-stringer cylinder with blast ports and SRM outrigger fittings. It belongs to Stage I and is dropped with it. (OK TC1 Fig VIII-1-2)
- **Titan/Centaur Interstage Adapter (ISA):** 10 ft dia × **113.35 in (2.88 m)**, sta 2127.43 to 2240.78. Aluminium skin-stringer, with 2 large access doors near the aft end. The CSS bolts to it at 2180.48, and the Centaur engines sit inside it. **It stays with the Titan:** the ISA forward ring is severed at staging (FDR6: "The ISA forward ring was completely severed at Titan/Centaur staging"). (OK SYS, FDR6)

### A5. Centaur D-1T

| Item | Value | Flag / src |
|---|---|---|
| Diameter | 10 ft = 3.05 m | OK SYS |
| Length | 31.5 ft (9.6 m) incl. the truss adapter, without the ISA or CSS (SYS) | OK |
| | In this stack the tank cylinder runs sta 2240.78 to ~2438.7 (≈5.0 m); the equipment module (≈120 in dia × 25 in, conical) and stub adapter sit on top, up to 2489.60 | ~ SYS |
| Tanks | Stainless steel balloon tank (0.014 in wall), pressure-stabilized. **LOX aft, LH2 forward**, separated by a double-walled, vacuum-insulated intermediate bulkhead. The aft and intermediate bulkheads form a 1.38:1 ellipsoidal LOX tank. | OK FDR6, SYS |
| Insulation | LH2 tank cylinder wrapped in a 3-layer radiation shield (aluminized Mylar–Dacron net). The aft bulkhead shield is laminated nylon with **white polyvinyl fluoride outer surface**. Forward bulkhead: multilayer aluminized Mylar. On the pad, the CSS tank section does the insulating (helium purge). There are no jettisoned insulation panels on D-1T. | OK FDR6, SYS |
| Engines | 2 × Pratt & Whitney RL10A-3-3, 15,000 lbf each, H2O2-driven boost pumps, hydraulic gimbal. A 50 in thrust barrel sits on the aft bulkhead. | OK FDR6, SYS |
| RL10A-3-3 nozzle | Expansion ~57:1, exit ~1.0 m dia, engine length ~1.78 m | ! (commonly cited; not found in a primary doc) |
| ACS | 4 H2O2 thruster clusters on the aft bulkhead, at the middle of each quadrant (each cluster 2 × 6 lbf lateral) plus settling engines | OK FDR6 |

### A6. Centaur Standard Shroud (CSS), Lockheed

FDR6 Fig 3-5 (OK) gives the sections from the tip down:

| Section | Length | h top → bottom (m) |
|---|---|---|
| Nose cone (biconic, 24.0 in tip radius; stainless steel dome on a Mg-Th shell) | 202 in (5.13 m) | 48.53 → 43.40 |
| Payload section (cylinder) | 167 in (4.24 m) | 43.40 → 39.15 |
| Equipment section | 55 in (1.40 m) | 39.15 → 37.76 |
| Tank section | 217 in (5.51 m) | 37.76 → 32.24 |
| Skirt (holds the circumferential Super-Zip) | 33 in (0.84 m) | 32.24 → 31.41 |
| Boattail (cone from 14 ft down to 10 ft) | 29 in (0.74 m) | 31.41 → 30.67 |

- Overall 673 in from the tip to the Super-Zip, plus the 29 in boattail = 702 in (17.8 m). SYS rounds this to "58 ft". (OK)
- Diameter: 168.00 in inside skin = 4.27 m (14 ft). (OK)
- Payload envelope: ~150 in dia × 344 in. (OK SYS)
- Cylinder construction: corrugated aluminium (corrugations run lengthwise, so the outer skin looks ribbed). (OK)
- Two clamshell halves, split by a longitudinal Super-Zip and a circumferential Super-Zip. Four coil-spring thrusters at the base of each half rotate it about base hinges; at about 60° it leaves the hinges. Extra springs sit in the nose cone and at the top of the tank section. (OK FDR6)
- A forward bearing reactor (6 struts) ties the shroud to the Centaur stub adapter; it is released at T+100 s. (OK SYS, FDR6 table)
- **Boattail:** SYS says the conical section "bolts to the interstage adapter" and is "connected with separation hinges" to the Super-Zip section. Whether the boattail is jettisoned with the halves or stays on the ISA is not stated explicitly. My reading is that it stays on the ISA. (~)

### A7. Voyager propulsion module + adapter

- **Spacecraft adapter:** aluminium truncated cone, **0.71 m tall, 1.6 m base dia** (Centaur side), **1.0 m top dia** at the separation joint, 47.2 kg. It stays with the Centaur. (OK PK p.21)
- **PM structure:** cylinder **1.0 m dia × 0.9 m long**. It surrounds the TE-M-364-4 case and hangs below the mission module on an 8-member tubular truss. 4 × 100 lbf TVC hydrazine engines and 4 × 5 lbf roll engines are mounted on outriggers. A pyro separation joint sits at the aft end and 4 MM/PM fittings at the forward end. (OK PK, FDR6)
- **TE-M-364-4 (Star 37E):** ~0.93 m dia × ~1.7 m. (! dims not found in a primary doc)

---

## B. Performance

| Element | Thrust | Isp | Propellant | Mass | Burn | Src / flag |
|---|---|---|---|---|---|---|
| SRM (each) | 1.2 Mlbf (5.34 MN) at ignition, regressive to ~820,000 lbf; 2 SRMs = 2.4 Mlbf at liftoff | 266 s (vac, rated); delivered WAT Isp 266 | ≈419,300 lb (190 t): 5 × 72,400 + 37,000 + 20,300 | ">500,000 lb" each; Astronautix 226.2 t gross / 33.8 t empty | Web action ≈105–109 s; action time ≈117–120 s; ~125 s to end of tail-off | OK SYS, TC1, FDR6; propellant mass ~ (summed); gross mass ! AX |
| Stage I LR87-AJ-11 | 520,000 lbf vac (2.31 MN); TC-6 actual 519,484 | 301.1 s vac (TC-6: 301.49) | TC-6 loaded: N2O4 168,446 + A-50 89,438 = **257,884 lb (117.0 t)** | Empty ~15,000 lb (6.8 t); fueled 277,000 lb | Rated ~146 s; TC-6 150.1 s; TC-7 144.1 s | OK FDR6 Tbl 7-2, SYS |
| Stage II LR91-AJ-11 | 101,000 lbf vac (449 kN) incl. roll nozzle; TC-6 actual 99,622 | 318.7 s vac (TC-6 calc 319.46) | TC-6 loaded: N2O4 43,064 + A-50 23,883 = **66,947 lb (30.4 t)** | Empty ~6,000 lb. SYS prints "fueled 23,000 lb", which is clearly a typo. | Rated ~210 s; TC-6 207.7 s; TC-7 207.4 s | OK FDR6, SYS |
| Centaur D-1T, 2 × RL10A-3-3 | 2 × 15,000 lbf (66.7 kN each); TC-6 measured 14,807–15,242 | 444 s rated; TC-6 441.1–441.7 | TC-6 tanked: LOX **25,781 lb** + LH2 **5,292 lb** = 31,073 lb (14.1 t); SYS nominal 24,840 + 4,910; mixture ratio ~4.9–5.0 | ~34,000 lb loaded; ~4,400 lb jettison weight | Two burns: ~100–110 s + ~335–338 s | OK FDR6, SYS |
| TE-M-364-4 | Avg 14,346 lbf (63.8 kN) per FDR6; "68,000 N (15,300 lb)" per PK | — | 1,060 kg | PM total 1,220 kg (FDR6: MM+PM ≈ 4,470 lb; MM ≈ 1,780 lb) | ~43–45 s | OK PK, FDR6 (small mismatch ~) |
| Spacecraft at launch | — | — | — | 2,100 kg total incl. adapter (PK) | — | OK |
| **Liftoff mass** | — | — | — | Titan IIIE fully fueled ≈1,368,000 lb (SYS, without Centaur/CSS/SC) + Centaur ~34,000 + SC 4,630 + CSS (not found) → ≈ **633–640 t**. WIKI gives 632,970 kg. | — | ~ / ! |

Other numbers:
- PM Δv: "more than 6,200 ft/s" (1.89 km/s). Total inertial velocity at spacecraft injection: 46,000–48,500 ft/s (14.0–14.8 km/s). (OK FDR6)
- Press-kit misprint: PK writes "7,200 kmps (4,500 mph)" for the PM Δv; it should read km/h. (~)

---

## C. Flight sequence (seconds from SRM ignition)

Liftoff happens ~0.2–0.26 s after SRM ignition, when thrust exceeds weight (FDR6, SYS). The roll program starts at T+6.6 s (TC-6), rolling from the pad azimuth of 100.2° to the flight azimuth of 92° (TC-6; the window allowed 92–108°).

| Event | TC-7 / Voyager 2 actual | TC-6 / Voyager 1 actual | TC-6 nominal |
|---|---|---|---|
| SRM ignition | 0 = 14:29:44.256 GMT, 20 Aug 1977 | 0 = 12:56:00.958 GMT, 5 Sep 1977 | 0 |
| Forward bearing reactor release | 100.0 | 100.1 | 100.0 |
| Stage I ignition (at 1.5 g decay) | 110.7 | 112.1 | 110.5 |
| SRM jettison | 121.9 | 123.2 | 121.8 |
| Stage I shutdown (depletion) | 254.8 | 262.2 | 259.5 |
| Stage I jettison / Stage II ignition | 255.1 / 255.3 | 262.2 | 260.3 |
| CSS jettison (Stage I shutdown + 10 s) | 267.0 | 272.2 | 271.0 |
| Stage II shutdown | 462.7 | 469.9 | 469.9 |
| Titan/Centaur separation | 468.4 | 474.1 | 476.0 |
| Centaur MES-1 | 480.0 | 484.6 | 486.5 |
| MECO-1 → 90 nmi (167 km) circular parking orbit | 580.6 | 594.0 | 578.2 |
| Coast | ~43 min | 43.4 min | |
| MES-2 | ≈3150 (ARIA, ±1 s) | 3199.8 | 3181.3 |
| MECO-2 | ≈3488 | 3535.3 | 3534.4 |
| Spacecraft/Centaur separation (MECO-2 + 170) | 3657.7 | 3705.2 | 3704.4 |
| PM (TE-M-364-4) ignition, separation + 15 s | ≈3674 | 3722.2 | 3719.4 |
| PM burnout = injection | ≈3716 | 3767.3 | 3764.4 |
| Spacecraft turndown, start → end | ≈3735 → 3837 | 3788.3 → 3896.3 | |
| PM jettison (PM/MM separation) | ≈4397 | 4445.0 | 4441.4 |

Sources and flags for the table:
- TC-7 times: I subtracted 14:29:44.256 from the actual GMT marks in JPL Table 3-1. Events up to MECO-1 are ETR data to 0.1 s (OK). MES-2 and later are ARIA/KSC/JPL marks to about 1 s (OK ~).
- TC-6 times: FDR6 Table 4-1 (OK).
- PK p.97–100 gives the *planned* TC-7 sequence: Stage 0/1 at 1:49–2:02, Stage I sep 4:20, CSS 4:31, Stage II shutdown 7:51, MES-1 8:08, MECO-1 9:50, MES-2 ~42–56 min, PM burnout 57.5–66 min. (OK, nominal only)
- Burn durations, TC-7: Stage I 144.1 s, Stage II 207.4 s, Centaur 100.6 s + ~338 s, PM ~42 s.
- Burn durations, TC-6: Stage I 150.1 s, Stage II 207.7 s, Centaur 109.4 s + 335.5 s, PM 45.1 s.

**Altitude and velocity at each event: not found in the primary documents** (they appear only as plots or deltas). What is known:
- TC-6 parking orbit: perigee 89.75 nmi, apogee 90.01 nmi (≈166 km), inclination 28.52° (FDR6 Tbl 4-2, OK).
- After MECO-2: hyperbolic, perigee ~110 nmi (~204 km), C3 ≈ 51 km²/s² before the PM burn (FDR6, OK).
- The Titan core separates from the Centaur ~8 min after launch, about 1,450 km downrange (NASA brochure, https://ntrs.nasa.gov/api/citations/19770026289/downloads/19770026289.pdf, OK).
- **Intermediate altitudes and speeds would be model placeholders** (!). Typical Titan III values, for example: SRM jettison ~50 km / ~1.6 km/s; Stage I burnout ~110–120 km / ~3.5–4 km/s; Stage II burnout ~150–160 km / ~6.5 km/s; MECO-1 167 km / ~7.8 km/s inertial. **None of these values is sourced.**

### TC-6 (Voyager 1) near-depletion story (FDR6 pp.26–29, 46–53, 120–121, OK)

1. The Stage II oxidizer flow ran about 4.2% low, so the mixture ratio fell from 1.81 to 1.70. Stage II shut down about 2.26 s early on **fuel depletion**, leaving an oxidizer outage of **"nearly 2000 lb"** (table: 2,331 lb ≈ 1,057 kg).
2. At Stage II jettison the vehicle was **544 ft/s (166 m/s) slow** and 3,000 ft low.
3. The Centaur first burn ran **17.7 s longer** than predicted (JPL 83-53 says "16 s") and reached a near-nominal parking orbit. The second burn lasted 335.5 s.
4. The margin came from propellant held back for launch-day postponement. That reserve was free because TC-6 launched at the opening of its window.
5. At MECO-2 the burn time left before depletion was calculated at **≈3.2 s** (FDR6; Wikipedia and popular accounts say **3.4 s**, !). Liquid residuals were 276 lb LOX and 36 lb LH2 (predicted 545 / 131).
6. Wikipedia's "1,200 lb (540 kg) of propellant unburned" disagrees with FDR6's ~2,000 lb of oxidizer (!).
7. Wikipedia adds that the same failure on TC-7 would have left Voyager 2 short (! secondary, plausible).

TC-7 was "a nearly nominal flight" (FDR6 p.53, OK). Its Centaur MECO-1 came within 2.1 s of prediction and MECO-2 exactly on prediction (JPL, OK).

---

## D. Colours and markings (~, read off NASA photos)

- **SRMs:** white. Thin black rings at each segment joint (about 6–7 visible). White nose cone with ~3 small black dots/ports near the tip. A red-orange panel with a white roman numeral "I" (or "II") low on the aft skirt / TVC tank area. The TVC tank and conduit run up the side.
- **Titan core:** unpainted or lightly finished aluminium, reading silver-grey to pale tan in colour photos.
  - Black rectangular roll/attitude marks (a row of black squares) near the top of Stage I / the interstage.
  - "**UNITED STATES**" in black, stacked vertically down Stage I, facing the camera side.
  - A black vehicle number ("7" on TC-7) painted on Stage II and Stage I.
  - The TC-6 pre-SRM photo also shows 3–4 black circumferential bands on Stage I below the interstage.
- **CSS:** white biconic nose. The cylinder is natural metallic silver-grey (the corrugated aluminium shows lengthwise ribs) with small gold/brown and dark square patches (access doors, antennas) and the black vehicle number "7" or "6". The aft (tank) section has a bright white corrugated band just above the boattail.
- **Photo URLs (NASA, public domain):**
  - TC-7 liftoff, colour: https://images-assets.nasa.gov/image/9141931/9141931~orig.jpg
  - TC-7 liftoff, B/W: https://photojournal.jpl.nasa.gov/catalog/PIA21745 and https://photojournal.jpl.nasa.gov/catalog/PIA21744
  - TC-6 liftoff, colour: https://images-assets.nasa.gov/image/9141932/9141932~orig.jpg ; B/W: https://photojournal.jpl.nasa.gov/catalog/PIA21746 , PIA21747
  - TC-6 core + Centaur at LC-41 without SRMs, Jan 1977 (shows core bands, transporter and locomotives): https://photojournal.jpl.nasa.gov/catalog/PIA21739
  - Voyager 2 payload section being hoisted in the mobile service tower, 5 Aug 1977: https://photojournal.jpl.nasa.gov/catalog/PIA21742

## E. Launch pad: LC-41, Titan III Integrate-Transfer-Launch (ITL) complex (PK pp.92–95, OK)

- **Processing flow:** the Titan core, Centaur and Centaur portion of the shroud are erected and mated in the **Vertical Integration Building (VIB)** on a **mobile transporter / umbilical mast structure**, with 3 vans attached that stay with it. The stack then moves to the **Solid Motor Assembly Building (SMAB)** to receive the SRMs, then to the pad.
- **Rail:** a double-track locomotive rail system (~32 km in all) moves the stack. Two U.S. Air Force diesel switchers push the transporter (seen in PIA21739).
- **At the pad:**
  - A **mobile service structure** gives access to all stages, and an environmental "white room" protects the Centaur and spacecraft. It rolls back on rails before launch; in launch photos it stands at the side.
  - The tall **umbilical tower/mast** with swing arms rides on the transporter next to the vehicle. In launch photos it is the dark lattice tower plus solid column left of the rocket.
  - The encapsulated spacecraft (CSS payload + nose section) is hoisted into the MST and mated on the pad.
- **Site:**
  - LC-41 was the only Titan pad modified for hydrogen-fuelled Centaur. The VIB is 5,900 m from LC-41, and launch control is in the VIB.
  - TC-6 core was erected on 12 Oct 1976; TC-7 core on 3 Feb 1977. TC-7 moved to LC-41 on 14 Apr 1977. TC-6 was rolled out the day after the TC-7 launch.
