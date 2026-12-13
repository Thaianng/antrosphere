# MARS PATHFINDER + SOJOURNER (NASA / JPL, 4 Dec 1996 – 27 Sep 1997): FACTS FOR THE 3D TEARDOWN + ~100 s FILM (CRUISE STAGE, AEROSHELL, DISK-GAP-BAND CHUTE, BRIDLE, RAD ROCKETS, AIRBAGS, TETRAHEDRAL LANDER, SOJOURNER ROVER, ARES VALLIS)

Research date 13/12/2026. Tags: **[S]** sourced (key in §10), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, envelope maths, secondary source or memory; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Frame [M]: three.js +y up, metres, kilograms, seconds. Launch/cruise stack axis = +y: **cruise stage (solar ring, top in flight = toward Sun/Earth) → backshell → lander (folded tetrahedron, rover inside) → heat shield (bottom, leads in entry)**. Entry body frame of the papers: +Z out of the heat shield along the spin axis [S NS]; in the model the heat shield is at −y.
Time: UTC. Two clocks matter on Mars: **SCET** (time the event happened at Mars) and **ERT** (time the signal reached Earth) = SCET + one-way light time **10 min 35 s** on 4 Jul 1997 [S PK]. All EDL times below are SCET unless marked ERT. PDT = UTC−7, EST = UTC−5. "EI+" = seconds after entry interface **16:51:50.482 UTC SCET** [S NS]. Mars local time: LTST = local true solar time, LMST = local mean solar time (computed by me with the Mars24 algorithm of Allison & McEwen 2000 at 19.13°N 33.22°W [D], checked against PDS "2:58 am" and Wikipedia's MSD 43905 04:41 AMT).
Mars g = **3.71 m/s²** (3.7245 at the site per [S DGB]). Unit conversions [D]: 1 ft = 0.3048 m, 1 lbf = 4.448 N, 1 mph = 0.44704 m/s.

---

## 1. The vehicle

### 1.1 Masses (kg)
| Piece | Value | Tag / source |
|---|---|---|
| Launch (whole spacecraft, wet) | **895** [PK]; 894 [PDS-L]; 890 [WP] | [!] §8.1 |
| Cruise propellant (hydrazine) | **94** | [S PK] |
| Entry vehicle (cruise stage gone) | **585.3 ± 2** [Spencer via NS, measured at KSC]; 584 [PDS-L]; "about 570" [PK] | [!] §8.1 |
| Cruise stage at separation | ≈ 310 = 895 − 585; ≈ 216 dry = 310 − 94 (assumes all 94 kg still aboard less the TCM burns; real value a bit lower) | [D] |
| Heat shield | **64.4** | [S NS] |
| Backshell | **56.9** | [S NS] |
| Parachute | **17.5** | [S NS] |
| Bridle | **7** | [S NS] |
| RAD rocket system (3 motors) | **30.7** | [S NS] |
| Airbag fabric (4 bags) / gas generators (3) / retraction motors (4) | **87.8 / 10 / 6.2** | [S NS] |
| Suspended on the chute after heat-shield drop | **520.9** (= 585.3 − 64.4, checks [D]) | [S DGB] |
| Lander + airbags after bridle cut | ≈ 409 = 520.9 − 56.9 − 17.5 − 30.7 − 7 (bridle counted with the backshell) | [D] |
| Lander on the surface (bags deflated, still attached) | **360** [PK]; 370 [PDS-L]; "330-kg lander" [MECH]; 250 [WP-S, probably without bags/rover] | [!] §8.2 |
| Sojourner | **10.6** mobile [PK]; 15.5 with mounting + deployment hardware at launch [PK]; 11.5 "dry mass" [WP-S infobox] | [!] §8.3 |
| Rover-support kit on the lander (modem etc.) | 6 | [S WP-S] |

### 1.2 Cruise stage
| Item | Value | Tag |
|---|---|---|
| Size of the cruise vehicle (whole stack) | **Ø 2.65 m × 1.5 m tall** | [S PK] |
| Solar array | GaAs cells on the top surface of the cruise stage: **4.4 m²** panel [PDS-L]; "2.5 m² of GaAs cells", 178 W needed in cruise [PK] → panel 4.4, cells 2.5 | [!] §8.4 |
| Propulsion | 4 blow-down hydrazine titanium tanks, **8 × 4.45 N (1 lbf)** thrusters, total Δv 130 m/s | [S PDS-L] |
| Attitude | spin-stabilised, **2 rpm** (12 rpm after the PAM-D yo-yo despin, slowed to 2); star scanner (Magellan/IUS heritage) + 5-head Sun sensor; spin axis kept Earth-pointed | [S PK], [PDS-L], [VA] |
| Antenna | medium-gain antenna (Mars Observer design) on the cruise stage, 20 b/s minimum in cruise; waveguide to the radio inside the lander | [S PDS-L] |
| Other | launch-vehicle separation devices, heat rejection (radiator) panels, big umbilical to the lander (lander supplied computer, radio, power control) | [S PDS-L], [VA] |
| Separation | **~30 min before EI** (press-kit plan: L−34 min), at **~8,500 km altitude, ~6.1 km/s** | [S BR97], [PK] |
| Fate | impacted Mars uncontrolled | [S PDS-L] |

### 1.3 Aeroshell (entry capsule)
| Item | Value | Tag |
|---|---|---|
| Shape | Viking-heritage **70° half-angle sphere-cone** heat shield; conical backshell | [S NS], [PDS-L] |
| Diameter | **2.65 m**; reference area 5.51 m²; nose radius 0.6638 m; shoulder radius 0.0662 m | [S NS] |
| Heat-shield TPS | **SLA-561V** ablator (Viking heritage); backshell also carried ablator against recirculating flow | [S PDS-L] |
| Ballistic coefficient | **62.4 kg/m²** at entry (→ CD ≈ 585.3/(62.4 × 5.51) = 1.70) | [S BR97] / [D] |
| Mass properties | CG 0.794 m from the interface plane on the axis (ZCM), Ixx 254, Iyy 248, Izz 339 kg·m² | [S NS] Table 4 |
| Peak heating | **~100 W/cm²** | [S BR97] |
| Backshell LGA | used during entry and early parachute descent | [S PDS-L] |
| Model proportions | heat-shield cone depth ≈ (1.325 − 0.66·(1−sin20°))·tan20° ≈ 0.43 m + nose cap ≈ 0.5 m deep overall; backshell ≈ 1.0 m tall, ~50° cone, flat top Ø ≈ 0.9 m where the 3 RAD motors and chute canister sit | [M]; cone depth [D], backshell [E photos] |

### 1.4 Parachute and bridle
| Item | Value | Tag |
|---|---|---|
| Type | **disk-gap-band (DGB)**, Viking derivative, built by Pioneer Aerospace; mortar-deployed from a canister in the backshell | [S NS], [DGB], [PK] |
| Diameter | **12.5 m** [NS]; 12.7 m [PDS-L]; area 127.6 m² → nominal Ø 12.75 m [D from DGB] | [!] §8.5 |
| Design limits | mortar fire window q = 580–703 Pa, Mach 1.70–2.29, target 600 Pa | [S NS] |
| Flight drag coefficient | CD ≈ **0.36** (vs 0.50 predicted: chute "underperformed", terminal speed higher than planned) | [S DGB], [NS] |
| Terminal descent rate | **~63–65 m/s** before the RAD burn (two radar data sets) | [S NS] |
| Canopy colour | not found in sources; DGB test photos of this era show white nylon/Dacron gores with orange accents | [E] → §8.12 |
| Bridle | **20 m** braided **Kevlar** tether ("incremental bridle": pays out to separate lander from backshell rockets and damp swing); wires inside it fire the RAD relays in the backshell | [S PK], [PDS-L], [PJ-790]; Kevlar [S marsentry via search] |

### 1.5 RAD (Rocket-Assisted Deceleration) motors
| Item | Value | Tag |
|---|---|---|
| Motors | **3 solid motors** on the backshell, fired together; Thiokol built/tested prototypes (Elkton, MD); "Star 5D" designation only from a non-official page | [S PJ-790], [S JPL95 via search]; Star 5D [E] |
| Thrust | **7,938 N each** [NS citing Spencer]; "about a ton of force each" [PJ-790] | [S] |
| Burn | **≈ 2.2 s**; bridle cut ~2 s after ignition while still burning, so backshell + chute fly up and away | [S PK], [NS] |
| Design goal | null vertical velocity **~12–15 m above the ground** (13 m per Spencer) | [!] §8.7 |
| Kinematic check | 98 m → 21.5 m in 2.1 s with v 61 → ~0 m/s: mean net decel 61/2.1 = 29 m/s² → mean axial thrust ≈ 520.9 × (29 + 3.7) ≈ **17 kN** vs nominal 3 × 7,938 = 23.8 kN. Difference = motor cant angle + thrust build-up/tail-off | [D]; use the kinematic value for animation |

### 1.6 Airbags
| Item | Value | Tag |
|---|---|---|
| Layout | **4 bags, one on each face of the tetrahedron, each of 6 interconnected spherical lobes = 24 spheres** | [S PK], [SPIN], [SP] |
| Material | **Vectran** (liquid-crystal polyester): Vectran over an airtight bladder, then up to **4 layers** of slightly lighter Vectran fabric (more layers where impacts are worst); outer layers designed to tear and absorb energy | [S NASM-AB], [SPIN] |
| Makers | ILC Dover (Frederica, DE; spacesuit maker) built; Warwick Mills (NH) wove the fabric; Sandia + JPL did 0.38-scale prototype tests | [S SPIN], [SP], [NTRS-AB] |
| Size | single bag (prototype) **3.80 × 3.53 m, 1.59 m thick**; four bags assembled **5.27 m wide × 4.63 m tall**; press "5 m (17 ft) tall and about 5 m in diameter" | [S NASM-AB], [SP] |
| Lobe diameter | ≈ 1.3–1.6 m: 3 lobes across a 3.8 m bag edge (1-2-3 triangular pack) → ~1.3 m; bag thickness 1.59 m → upper bound | [D/E] |
| Inflation | **3 gas generators**; full in **0.25 s** [PDS-L] / 0.5 s [NS] / "less than a second" [WP]; generators kept pressure up for > 1 min | [!] §8.8 |
| Inflation pressure | **not found** | open item; [M] §9 |
| Rated | landing load < **40 g**; vertical impact ≤ ~15 m/s; grazing impacts up to **28 m/s** tested | [S PDS-L], [WP citing Spencer] |
| Venting | energy partly dissipated through vents between the lobes; deflation patches opened by Kevlar cords | [S PK] |
| Retraction | **4 Airbag Retraction Actuators (ARA)**, each winds **5 Kevlar cables ~5.7 m (224 in)** onto a spool; cables act as drawstrings (open vent patches + cinch bag to the petal); 5-stage planetary gearbox, EDM-cut maraging-steel gears, heaters keep ≥ −55 °C | [S MECH] |
| Deflate + retract time | **0.5–1.5 h** | [S NS] |

### 1.7 Lander (tetrahedron, later "Carl Sagan Memorial Station")
| Item | Value | Tag |
|---|---|---|
| Shape | **triangular base petal + 3 triangular side petals**, folded = tetrahedron **0.9 m tall**; "roughly one meter in diameter" | [S PK], [MECH] |
| Unfolded | **2.75 m across**, all 4 petals coplanar | [S PK], [MECH] |
| Model geometry | non-regular tetrahedron that matches H = 0.9 m and 2.75 m across (taken as circumscribed diameter): base edge **s = 1.36 m**, base inradius r = 0.393 m, side-petal altitude **h = 0.98 m**, slant edge 1.20 m; closed dihedral base/side = atan(0.9/0.393) = **66.4°** → each side petal rotates **113.6°** to lie flat | [M]; solved from r + √(0.81 + r²) = 1.375 [D] |
| Petal actuators | **3 Lander Petal Actuators (LPA)**, 5.7 kg each, brushless DC + 49.3:1 + 4:1 + 160:1 harmonic drive (31,552:1), ratchet-limited **1,580 N·m (14,000 in-lb)**, output **~40 min per revolution** (→ 113.6° ≈ 12.6 min [D]); one titanium torque tube per petal hinge | [S MECH] |
| Opening logic | find which face is down (base, side ×3, nose) from accelerometers every 5 s; side-down: retract the 3 free bags, open the bottom petal first (flips the lander upright), then the other two; nose-down: leave one bag out, open 2 petals 20°, retract last bag so drag tips it onto a side | [S MECH], [PK] |
| Flight | **landed on its base petal** → no righting needed; tilt **~2.5°** | [S PDS-M] |
| ISA | insulated Integrated Support Assembly (electronics box) inside, on the base petal; HGA, LGA and IMP mounted on its outside | [S PDS-L] |
| Computer | Rad6000 (IBM RISC), ~20–22 MIPS, 128 MB DRAM, VxWorks | [S PDS-L], [PK] |
| Power | GaAs cells on the **inner faces of the 3 side petals**: **2.8 m²** [PK] / 2.9 m² [PDS-L] / 3.3 m² [WP-S]; up to **1,200 Wh/sol** clear-sky, 160 W peak; **Ag-Zn battery 40 Ah (~1,120 Wh at 28 V)**; battery stopped holding charge ~sol 40 | [!] §8.4; battery [S PDS-L], [WP-S] |
| Radio | X-band direct to Earth: 13 W SSPA (Cassini transponder) + 5 W backup; HGA ≈ 600 b/s to 34 m, 2,700 b/s to 70 m DSN (up to 6 kb/s); LGA 40 b/s | [S PDS-L] |
| HGA | **steerable, disc-shaped slotted-plate antenna**, 2-axis gimbal on the ISA; Ø ≈ 0.3 m | [S PDS-L], [PJ-788]; size [E photos] |
| LGA | whip on a short mast; an EDL whip LGA on top of the lander served the last part of the chute descent | [S PDS-L], [PJ-788] |
| IMP camera | stereo (2 eyes 15 cm apart, one CCD), 2 × 12 filters, 14.4° FOV, ~1 mrad/pixel, 360° azimuth / −67…+90° elevation gimbal; on a **pop-up mast (AEC-Able)**: camera ≈ **1.5 m above the ground** | [S IMP-I], [WP-S], [PK]; height [!] §8.9 |
| ASI/MET mast | separate mast on a petal with **3 windsocks** at 3 heights (top ≈ 1 m), wind sensor on top, thermocouples; mast ≈ 1.1 m | [S WP-S], [PK], [PJ-771]; heights [E] (windsocks ~0.33/0.62/0.92 m, thermocouples ~0.25/0.5/1.0 m, from memory of Sullivan/Schofield papers) |
| ASI accelerometers | 3-axis, used for chute trigger + entry science; 32 Hz in EDL | [S NS], [BR97] |
| Radar altimeter | Honeywell HG8505DA, 1.4 kg, max range 1.52 km, 50 Hz | [S NS] |
| Other | magnetic targets for dust; a filtered vent (dark circle on the lander body) | [S PK], [PJ-788] |
| Rover ramps | **2 ramps** (forward and rear) from the rover petal; **rear ramp used, tilted ~20°**; ramps deployed after first images showed the terrain | [S NASA-MP], [PK] |
| Ramp construction | roll-out ramps: two springy metal stringers (tape-measure style) with fabric/mesh between | [E photos; not verified] |

---

## 2. Sojourner rover

### 2.1 Specifications
| Item | Value | Tag |
|---|---|---|
| Size | **65 × 48 × 30 cm** (L × W × H) deployed; **18 cm** tall stowed (suspension folded), stood up to 30 cm on sol 2 | [S PK], [NASA-MP] |
| Mass | **10.6 kg** | [S PK] |
| Wheels | **6**, aluminium, **Ø 13 cm**, **7.9 cm wide**, stainless-steel tread + cleats; each wheel driven by its own motor (2,000:1); **front + rear wheels steer** (4), turns in place in a 74 cm circle | [S PK], [PDS-R], [WP-S] |
| Suspension | **rocker-bogie, no springs** (D. Bickler, JPL; Rocky series); bogie = front + middle wheel, rocker = bogie pivot + rear wheel; tips 45° without falling; climbs ~13 cm (one wheel Ø) design, "> 20 cm" press claim | [S PK], [PDS-R], [WP-S] |
| Geometry for the model | track (wheel centres) ≈ 48 − 7.9 = **0.40 m**; wheelbase front–rear ≈ **0.50 m**, middle wheel ~0.25 m behind front; body (WEB) ≈ 0.42 × 0.30 × 0.15 m with the solar panel on top | [D/E from overall size + photos] |
| Speed | **0.4 m/min (0.67 cm/s)** top [PDS-R]; "1 cm/s" [PK] | [!] §8.10 |
| Solar panel | **0.22 m²**, 13 strings × 18 GaAs/Ge cells (5.5 mil); **16 W peak** (~13–15 W on Mars) | [S PDS-R], [WP-S] |
| Battery | **9 LiSOCl₂ D-cells, 150 Wh, non-rechargeable**; peak draw 30 W; driving needs ~10 W | [S PDS-R] |
| Heating | warm electronics box (WEB) with silica aerogel (~20 mg/cm³), keeps −40…+40 °C; **3 RHUs ~1 W each** (Pu-238, ~2.6 g each) | [S PDS-R], [PK], [WP-S] |
| Computer | Intel **80C85**, ~100 kIPS (2 MHz), 176 KB PROM, 576 KB RAM; 8-bit | [S PDS-R], [PK] |
| Radio | **UHF modem**, half duplex, 9,600 baud (≈ 2,400 b/s effective), rover is link master; "heartbeat" at every stop; range ~0.5 km (designed 500 m) | [S PDS-R], [WP-S] |
| Cameras | **2 front monochrome** (768 × 484, stereo) + **1 rear colour** (looks at the APXS target); **5 laser stripe projectors** for hazard detection; 127° × 90° FOV front | [S PK], [WP-S], [PJ-788] |
| APXS | Alpha Proton X-ray Spectrometer (Cm-244 source; Max Planck Mainz + U. Chicago, built for Mars-96) on the **APXS Deployment Mechanism (ADM)** at the **rear**, wrist ±25°; touches the target; ~10 h per full measurement | [S WP-S], [PK] |
| Other experiments | Wheel Abrasion Experiment (thin Al/Ni/Pt films on a middle wheel), Materials Adherence Experiment (dust on a cell + quartz microbalance) | [S PK], [WP-S] |
| Name | Sojourner Truth; essay by Valerie Ambroise (12 at entry, 14 at landing), Bridgeport CT; also "Microrover Flight Experiment (MFEX)"; flight spare = Marie Curie (now at NASM) | [S PK], [WP-S] |

### 2.2 Named targets (APXS log + captions)
| Target | What happened | Distance from lander | Tag |
|---|---|---|---|
| Soil "after deployment" (A-2) | first APXS, soil at ramp foot, sol 2 (started 14:53 LTST) | ~0.5 m from ramp end | [S APXS-INV]; distance [E] |
| **Barnacle Bill** (A-3) | first rock, sol 3, APXS started 15:00 LTST; ~20–25 cm (8–10 in) high | next to the rear ramp, ~1–2 m | [S APXS-INV], [PJ via search]; distance [E] |
| Soil next to Yogi (A-4, A-5) | sols 4–5 | ~3–4 m | [S APXS-INV] |
| **Yogi** (A-7) | big rock ("couch"-sized), sol 10, APXS 15:34 LTST | **~3–4 m** | [S PJ caption via search] |
| Scooby Doo (A-8) | bright flat target (soil-like crust), sol 14 | ~4–5 m | [S APXS-INV]; distance [E] |
| Lamb (A-10), Souffle (A-11, APXS missed: measured air), Mermaid Dune (A-15) | sols 20–28 | 5–10 m | [S APXS-INV]; distance [E] |
| **Wedge** (A-16) | sol 37 | ~4–6 m | [S APXS-INV]; distance [E] |
| **Shark** (A-17), **Half Dome** (A-18) | sols 52–55, "Rock Garden" area | ~6–10 m | [S APXS-INV]; distance [E] |
| **Chimp** | last APXS, finished when contact was lost (sol ~79–83), left of the Rock Garden | ~6–10 m | [S JPL-WD], APXS A-27 sols 79–82 [S APXS-INV] |
| Mini Matterhorn | large rock in front of the lander | ~2–3 m | [S PJ-788]; distance [E] |
| Others named | Pop Tart, Ender, Baker's Bench, Pooh Bear, Piglet, Ginger, Casper, Moe (wind-eroded), Stimpy, Flat Top | all within ~12 m | [S WP-S], [WP] |
Rover never went more than **~12 m** from the lander; **total traverse ~100 m (104 m)**, clockwise around the lander [S G99], [WP-S], [PDS-M].

---

## 3. Entry, descent and landing (4 Jul 1997)

### 3.1 Master timeline (SCET UTC; ERT = +10 min 35 s)
| UTC SCET | EI+ s | Event | Altitude / speed | Tag |
|---|---|---|---|---|
| ~16:21 | ≈ −1,800 | Cruise-stage separation (EDL software in control since E−12 h) | ~8,500 km, ~6.1 km/s | [S BR97], [PDS-M] |
| 16:36:50 | −900 | ASI accelerometers on (1 Hz; 32 Hz from EI−30 s) | | [S NS] |
| **16:51:50.5** | 0 | **Entry interface**, r = 3,522.2 km | **129.0 km** areodetic (≈ 132.5 km above the landing site [D]); **7.264 km/s inertial / 7.479 km/s Mars-relative**; γ **−14.06° inertial / −13.65° relative**; azimuth 253° (retrograde) | [S NS], [BR97] |
| 16:53:07 | 76.2 | **Max dynamic pressure / peak deceleration ≈ 16 g** | 29.6 km, 5.07 km/s, Mach 23.8, q 9.6 kPa | [S NS], [BR97]; 15.7 g check [D: 9,608 × 1.70 × 5.51 / 585.3 / 9.81] |
| 16:54:40.4 | 169.9 | **Mortar fire** | 5.3 km areodetic ≈ **9.6 km above ground** [D: site 4.35 km below the ellipsoid]; **374 m/s, Mach 1.70, q 576 Pa** (Spencer: 585 Pa, M 1.8; Braun: 588 Pa, M 1.71) | [S NS], [BR97] |
| 16:54:41.7 | 171.2 | **Parachute inflated** (inflation ~1.25 s, snatch ~6.5 g) | | [S NS], [BR97]; PDS "4:54:41 pm UTC" |
| 16:55:01.6 | 191.1 | **Heat-shield release** (timer, 20 s after chute) | ≈ 7.4 km AGL, ~70 m/s | [S NS]; altitude [D: back-integrated at 65–70 m/s from radar 1.59 km at ~277 s] |
| 16:55:20.5 | 210.0 | **Lander released, slides down the 20 m bridle** | ≈ 6.1 km AGL | [S NS]; altitude [D] |
| ~16:56:28 | ~277 | Radar altimeter locks on | **1.52–1.59 km**, descending **63–65 m/s** | [S NS] |
| 16:56:43.9 | 293.4 | **Airbags inflate** | **≈ 355 m** | [S NS]; altitude [S WP citing Spencer] |
| 16:56:48.2 | 297.7 | **RAD ignition** (3 motors) | **≈ 98 m**, ~61 m/s | [S NS]; altitude [S WP citing Spencer] |
| 16:56:50.3 | 299.8 | **Bridle cut** (rockets still burning, backshell + chute fly off) | **≈ 21.5 m**, v ≈ 0 | [S NS], [WP citing Spencer] |
| **16:56:54.3** | **303.8** | **First impact** | **14 m/s** (≈ 12 vertical + 6 horizontal [PDS-L]); **18 g** | [S NS], [WP citing Spencer]; §8.6 |
| (16:56:55) | (304.5) | Official "landing time" **16:56:55 UTC** = 10:07 a.m. PDT ERT | | [S PDS-M], [PJ-611] |
| 16:57:49.4 | 358.9 | Last bounce in the 32 Hz record (≥ 15 bounces so far) | | [S NS], [PJ-797] |
| ~16:59 | ~420 | **Rolled to a stop** (rolled ~2 min in all), possibly ~1 km from first impact | | [S PDS-M], [PJ-797], [BR97] |
| ~18:24 | | **Bags retracted, petals fully open** (87 min after landing); lander waits for sunrise | sun −17° | [S PDS-M]; sun [D] |
EI to first impact: **303.8 s ≈ 5 min**; PK planned "about 4.5 min". Landed **27 km** from the navigation target (Braun), "19 km SW of the ellipse centre" [WP] / "12 miles SW" [PDS-M] (= 19 km) [S].

### 3.2 Entry trajectory (NewSTEP reconstruction, NASA TM 2026; altitude areodetic, AGL ≈ +4.35 km [D])
| Event | EI+ s | Mach | q (Pa) | V rel (m/s) | Alt (km) | γ (°) | Total AoA (°) |
|---|---|---|---|---|---|---|---|
| Entry interface | 0.00 | — | 0 | 7,479 | 129.0 | −13.65 | 3.3 |
| Mach 30 | 66.87 | 30.0 | 6,984 | 6,347 | 36.8 | −7.98 | 0.55 |
| Mach 25 | 74.75 | 25.0 | 9,496 | 5,291 | 30.6 | −7.55 | 0.56 |
| **Peak decel / max q** | **76.20** | 23.8 | **9,608** | 5,066 | 29.6 | −7.50 | 1.1 |
| Mach 20 | 80.93 | 20.0 | 9,156 | 4,347 | 26.7 | −7.38 | 2.4 |
| Mach 15 | 88.76 | 15.0 | 7,625 | 3,283 | 22.9 | −7.36 | 1.1 |
| Mach 10 | 99.75 | 10.0 | 5,048 | 2,194 | 19.0 | −7.81 | 0.76 |
| Mach 5 | 121.36 | 5.0 | 2,112 | 1,116 | 13.9 | −10.37 | 1.7 |
| Mortar fire | 169.90 | 1.70 | 576 | 374 | 5.3 | −26.5 | — |
Rows re-aligned by me: the PDF text extraction shifts the event labels by one row [D]. Atmosphere ~6 % variation around the mean density near the ground; air temperature ~221 K at 1 km [S DGB]. Entry was **retrograde** (needed for a pre-dawn northern landing), costing ~0.43 km/s extra relative speed [S BR97]. Angle of attack grew in two static-instability bands either side of peak q (up to a few degrees) [S NS].

### 3.3 Terminal descent kinematics [D]
- Chute phase: 520.9 kg at 63–65 m/s terminal, CD_chute 0.36 × 127.6 m² [S DGB].
- RAD: 98 → 21.5 m in 2.1 s (297.7 → 299.8 s): mean speed 36 m/s, consistent with 61 → ~0 m/s at a constant ~29 m/s² net decel.
- Free fall from 21.5 m at v₀ ≈ 0: t = √(2·21.5/3.71) = **3.4 s**, v = √(2·3.71·21.5) = **12.6 m/s vertical**; with ~6 m/s wind drift → **14.0 m/s** total — matches Spencer's 14 m/s and PDS 12 + 6 m/s. NS timeline gives 4.0 s cut→impact; the 0.6 s gap is inside the stated timing uncertainty (up to 1.7 s between reconstructions) [S NS].
- Bounce height from hang time: h = g·t²/8 → 6 s = 16.7 m, 5 s = 11.6 m, 4 s = 7.4 m, 3 s = 4.2 m, 2 s = 1.9 m (same formula as [PJ-797]).
- **First bounce 15.7 m** [WP citing Spencer] ↔ 1st→2nd impact 6 s in [PJ-797] (16.7 m): rebound vertical speed √(2·3.71·15.7) = 10.8 m/s → vertical restitution **e ≈ 10.8/12.6 ≈ 0.86**.
- 15 recorded bounces in 54.6 s (303.8 → 358.9): geometric series 6 s·(1 − e¹⁵)/(1 − e) = 55 s → **e ≈ 0.92** on hang time. Use e = 0.86 for the first rebound, ~0.9 after, plus rolling friction for the ~1 min roll.

### 3.4 Landing site and light
| Item | Value | Tag |
|---|---|---|
| Place | **Ares Vallis**, Chryse Planitia (mouth of an ancient outflow channel), ~850 km SE of Viking 1 | [S PK], [BR97] |
| Coordinates | **19.13°N 33.22°W** (Golombek et al. map frame) | [!] §8.11 |
| Elevation | surface radius 3,389.714 km, ≈ 4.35 km below the reference ellipsoid | [S NS] / [D] |
| Local time at landing | **LTST 02:59** (PDS "2:58 am"), LMST 02:28; MSD 43905.195 (04:41 AMT) | [D], [S PDS-M], [WP] |
| Season | **Ls ≈ 142.7°** (northern summer), solar declination +15.1° | [D] |
| Sun at landing | **−34°** (below horizon, az ~55°, NE) [D]; PDS "30° below the horizon and rising" | [!] small, use −34° for geometry |
| Earth at landing | **11° above the horizon and rising** | [S PDS-M] |
| Sunrise sol 1 | ≈ **19:41 UTC SCET** (LTST 05:39) = 19:52 UTC ERT = 12:52 PDT; PK planned 12:45 PDT | [D], [S PK] |
| Noon sun, sol 1 | elevation **~86°** (almost overhead) | [D] |
| One-way light time | 10 min 35 s; Earth–Mars 191 million km | [S PK] |

---

## 4. Surface operations
| Date / time | Sol | Event | Tag |
|---|---|---|---|
| 4 Jul ~18:24 UTC SCET | 1 | petals open; lander idles until sunrise | [S PDS-M] |
| 4 Jul, after sunrise | 1 | first images: rover on its petal, white deflated airbags, rocks, "two hills" (Twin Peaks) against a light-brown sky; furrows from airbag retraction visible | [S PJ-611], [PJ-616] |
| 4 Jul | 1 | an airbag had not fully retracted and draped near the rover petal → petal raised (partly closed), bag retracted more, petal reopened | [S PDS-M], [WP] |
| 5 Jul | 2 | NASA renames the lander **Carl Sagan Memorial Station** (Goldin, Planetfest '97) | [S JPL-SAGAN via search] |
| 5 Jul 10:37–10:40 p.m. PDT = **6 Jul 05:37–05:40 UTC** | 2 | **Sojourner stands up (18 → 30 cm) and drives down the rear ramp (20°)**; local afternoon ≈ 14:30–14:40 LTST, sun ~51° in the west [D] | [S PDS-M], [NASA-MP], [NSSDC via search] |
| sol 2 14:53 LTST | 2 | first APXS (soil) | [S APXS-INV] |
| sol 3 15:00 LTST | 3 | APXS on Barnacle Bill (first rock analysed on Mars) | [S APXS-INV] |
| 5, 10, 11, 14 Jul | | lander computer resets (VxWorks priority inversion), patched 21 Jul | [S WP-S] |
| 3 Aug | 30 | lander primary mission ends (30 sols); rover's 7-sol primary ended 11 Jul | [S PDS-M] |
| ~sol 40 | | lander battery no longer holds charge → night shutdown | [S WP-S] |
| **27 Sep 1997 10:23 UTC (3:23 a.m. PDT, ERT)** | **83** | **last successful data session** (likely dead battery + cold); rover finishing APXS on Chimp | [S PJ-797], [JPL-WD], [PDS-M] |
| 7 Oct 1997 | | last faint signal | [S WP-S] |
| 10 Mar 1998 | | mission formally ended | [S PJ-797] |
Totals [S G99 abstract]: **2.3 Gbit** of data (JPL Nov 1997: 2.6 billion bits [JPL-WD]); **> 16,500 lander images** (IMP 16,661 [PDS-M]) + **550 rover images**; **16 chemical analyses** of rocks and soil; **8.5 million** temperature, pressure and wind measurements; rover ~100 m driven. Lander ran ~3× its 30-sol design life, rover ~12× its 7-sol life [S JPL-WD]. Cost caps: lander development $171M real-year (FY92 $150M cap), rover $25M [S PDS-M].
Science headlines [S G99]: dark rocks high in silica (andesite-like), rounded pebbles/cobbles (possible conglomerates → liquid water), magnetic dust (maghemite), dust devils, early-morning water-ice clouds, Mars core radius 1,300–~2,000 km from tracking.

---

## 5. Launch and cruise
| UTC | Event | Tag |
|---|---|---|
| **1996-12-04 06:58:07** | **Launch, Delta II 7925 (D240), SLC-17B, Cape Canaveral** (1:58 a.m. EST); azimuth 95°; 9 GEM solids (6 at liftoff, 3 air-lit); 2.9 m fairing | [S WP], [PDS-M], [PDS-L] |
| ~08:13 | PAM-D (Star 48B, 67 kN) burnout, yo-yo despin 70 → 12 rpm, separation **~75 min after launch** | [S PDS-L], [PDS-M] |
| 1997-01-10 02:00 | **TCM-1, 30.1 m/s** (design 31.2) | [S VA] Table 4 |
| 02-03 23:00 | TCM-2, 1.60 m/s | [S VA] |
| 05-07 01:00 | TCM-3, 0.11 m/s (3 segments; tested lateral burns for a possible TCM-5) | [S VA] |
| 06-25 17:00 | TCM-4, 0.019 m/s | [S VA] |
| 06-30 | entry attitude turn (~7°) | [S PK] |
| 07-04 | TCM-5 not needed (decided at E−11 h and E−7.5 h) | [S BR97] |
Cruise: **Type I transfer, 155° heliocentric arc, 210 days, ~497 million km** [S BR97], [PK]. Press-kit dates (9 Jan, 6 May) are US local dates of the same TCMs.

---

## 6. Visual references
| Item | Look | Tag / link |
|---|---|---|
| Airbags on Mars | **white / off-white** fabric, draped and wrinkled around the petals after retraction | [S PJ-611]; https://photojournal.jpl.nasa.gov/catalog/PIA00611 |
| Airbags inflated | cluster of 24 cream-white spheres, ~5 m across, seams and lacing visible | [S SP]; https://www.space.com/24326-pathfinder-air-bags.html ; NASM https://airandspace.si.edu/collection-objects/airbags-lander-mars-pathfinder/nasm_A19990073001 |
| Lander petals | dark blue-black GaAs cell fields with thin silver interconnect lines, light-grey/white petal frames and edges; ISA body light with gold-coloured thermal blanketing in places | [E photos] |
| Lander from the rover | ASI/MET mast with windsocks, LGA mast, IMP on its mast in the centre, disc-shaped HGA at right, deflated airbags | [S PJ-788]; https://photojournal.jpl.nasa.gov/catalog/PIA00788 |
| Sojourner | dark solar panel on top (cells in strings), silver-grey aluminium rocker-bogie links and wheels with steel cleats, small vertical whip antenna, cameras/lasers at the front, APXS at the rear; WEB faces in white/light paint with some gold-coloured parts | [E photos]; Marie Curie at NASM |
| Heat shield | SLA-561V: tan/salmon-orange cork-silica ablator (Viking style) | [E photos] |
| Backshell | light (white/tan) with ablator; 3 RAD nozzles and chute canister at the top | [E photos], [PJ-790] |
| Sky | **light brown** / butterscotch by day | [S PJ-611]; tone [E] |
| Ground | reddish-brown soil, bright drift, rocks dark grey with reddish dust coats; furrows from airbag retraction | [S PJ-616], [G99] |
| **Twin Peaks** | **North Twin ~860 m, South Twin ~1 km** from the lander, **30–35 m tall**, to the SW | [S PJ-TP via search]; direction [E] |
| Backshell + chute | seen by IMP **1.2 km SE (azimuth 143°)**, in front and left of "Big Crater" | [S BR97], [PJ-790]; https://photojournal.jpl.nasa.gov/catalog/PIA00790 |
| Other images | PIA00612 (afternoon sol 1 rocks), PIA00616 (airbags + furrows), PIA00622 (360° panorama), PIA00660/PIA00685 (Sojourner, Barnacle Bill, Yogi), PIA00629 (Yogi), PIA00771 (ASI/MET mast), PIA00797 (landing accelerations), PIA00995/PIA01001 (Twin Peaks) | photojournal.jpl.nasa.gov/catalog/PIAxxxxx |

---

## 7. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 4 Dec 1996 · 06:58 UTC · Delta II · 895 kg |
| Cruise | 7 months · 497 million km · spinning at 2 rpm |
| Entry | 4 Jul 1997 · 16:51 UTC · 7.5 km/s · 129 km · −13.7° |
| Fire | ~16 g at 76 s · ~100 W/cm² |
| Chute | 12.5 m disk-gap-band at Mach 1.7 · 374 m/s · ~9.6 km |
| Bridle | 20 m · radar lock 1.5 km · 64 m/s |
| Airbags | 24 Vectran spheres · inflate at ~355 m |
| Rockets | 3 × ~8 kN · fire at 98 m · cut at 21.5 m |
| Bounce | 14 m/s · 18 g · first bounce ~16 m · 15+ bounces · ~1 km |
| Open | 87 min after landing, in the dark (02:59 local) |
| Rover | 10.6 kg · 6 wheels Ø 13 cm · 0.67 cm/s · down the ramp on sol 2 |
| Totals | 83 sols · ~100 m · 16,500 + 550 images · 16 analyses |

---

## 8. Contradictions and choices
1. **Masses**: launch 895 [PK] / 894 [PDS-L] / 890 [WP] → **895 kg**; entry 585.3 ± 2 (KSC-measured, Spencer) / 584 / "about 570" → **585 kg**.
2. **Landed lander**: 360 [PK] / 370 [PDS-L] / 330 [MECH] / 250 [WP-S] → **360 kg** (PK defines it: on the surface, bags deflated).
3. **Rover mass**: 10.6 [PK] / 10.5 [WP] / 11.5 dry [WP-S] → **10.6 kg**.
4. **Solar areas**: cruise 4.4 m² [PDS-L] vs "2.5 m² of cells" [PK] → panel **4.4 m²**, cells 2.5 m²; lander 2.8 [PK] / 2.9 [PDS-L] / 3.3 [WP-S] → **2.8 m²**.
5. **Chute size**: 12.5 m [NS] / 12.7 m [PDS-L] / 127.6 m² area → 12.75 m [D] → **12.5 m** on screen ("12.5 m"), model 12.7 m.
6. **Impact speed**: 14 m/s [Spencer via WP] / 12 vertical + 6 horizontal [PDS-L] / 18 m/s ("40 mph") [SPIN, JPL page] / 22 m/s pre-flight [MECH] / PK 70–90 km/h prediction → **14 m/s**, consistent with the free-fall check §3.3.
7. **RAD stop height**: 12 m [PJ-790] / 13 m [NS citing Spencer] / ~15 m [PDS-L] / 15–25 m window [WP]; bridle cut 21.5 m [WP] / "~15 m" [DGB plan] → **cut at 21.5 m**; RAD altitude 98 m [WP] / 80–100 m [PJ-790] / ~90 m [DGB] / 50–70 m [PK plan] → **98 m**.
8. **Airbag inflation time**: 0.25 s [PDS-L] / 0.5 s [NS] / "< 1 s" [WP]; inflation altitude 355 m [WP] vs ~300 m [PK, BR97 plan] vs "~100 m" [SP] → **355 m, 0.5 s** (animation-friendly).
9. **IMP height**: ~1.5 m [PK, IMP users guide (+79 cm mast)] / 1.8 m [PJ-612] / "0.9 m above the surface" with +62 cm [IMP-I] → **1.5 m** (0.9 m is the stowed level, not deployed).
10. **Rover speed**: 0.4 m/min = 0.67 cm/s [PDS-R] / 1 cm/s [PK, WP] → **0.67 cm/s** for animation; narration "under 1 cm per second".
11. **Landing coordinates**: 19.13°N 33.22°W [WP, G99 frame]; 19.17°N 33.21°W [PDS-M]; 19.33°N 33.55°W (science team, 1997) [BR97]; 19.28°N areodetic / 33.52°W radiometric [Spencer Table 4 via NS]; 19.0972°N 33.2539°W [WP infobox]; press-kit target 19.4°N 33.1°W, nav target 19.24°N 33.1°W → **19.13°N 33.22°W** (show "19.1°N 33.2°W"). NewSTEP's "first contact" 19.04° / 327.68°E is 1.2° east of the rest point and is not used.
12. **Chute colour**: not found → keep a neutral white canopy, no stripes, until a source is found.
13. **Peak deceleration**: "about 20 g" (PK plan) vs ~16 g flown [BR97]; NS 76.2 s vs Braun "70–78 s" → **~16 g at 76 s**.
14. **Chute deploy altitude**: 9 km [BR97 fig.], 8.6 km AGL [DGB fig.], 5.3 km areodetic [NS] (= ~9.6 km AGL [D]), plan 6–11 km [PK] → **~9.4–9.6 km**, show "~9 km".
15. **Times**: NS timeline differs from Spencer's by up to 1.7 s (clock sync) → **NS times** in this file. PDS mission page writes "4:56:55 pm UTC (9:56:55 am PDT)": that PDT is SCET; press releases say 10:07 a.m. PDT (ERT). Never mix the two on screen.
16. **Number of bounces**: "≥ 15 recorded" [PJ-797], "more than 15" [BR97], "16" [JPL page], "15" [SPIN] → **"15+ bounces"**.
17. **Sols**: rover "83 sols" active vs "92 sols (95 days)" in WP infobox (counts to 7 Oct) → **83 sols** (last data 27 Sep).
18. **Sun at landing**: −30° [PDS-M] vs −34° [D] → **−34°** for geometry (PDS likely rounded or used another site).
19. **Data total**: 2.3 Gbit [G99] vs 2.6 billion bits [JPL-WD] → **2.3 Gbit** (later, peer-reviewed).

Open items (not found): airbag inflation pressure; lobe diameter (only derived); parachute canopy colours and line length; exact ramp construction; HGA diameter; IMP mast deployment sol; ASI/MET mast height and windsock heights (memory only); exact rock coordinates in the lander frame (use the rover-traverse map in G99 / PDS rover docs if the scene needs real positions); RAD cant angle.

---

## 9. Suggestions for the film and the physics model [M]
**Film beats (~100 s)** [M]:
| Film s | Beat | Sim clock |
|---|---|---|
| 0–6 | Delta II night launch, PAM-D spin-up, spacecraft separates spinning | 1996-12-04 06:58 → ~08:13 UTC |
| 6–12 | cruise: spinning stack, solar ring, Earth shrinking, 4 TCM puffs | Dec 1996 → Jun 1997 |
| 12–17 | cruise-stage separation 8,500 km above Mars, capsule alone | 16:21 |
| 17–30 | entry: plasma, 16 g at 76 s, AoA wobble ±2–3° (time-warp 170 s → 13 s) | 16:51:50 → 16:54:40 |
| 30–37 | mortar fire, chute snatch (6.5 g), oscillation | 16:54:40 → 16:55:00 |
| 37–42 | heat shield drops away (show tan ablator face) | 16:55:02 |
| 42–50 | lander slides down the 20 m bridle, swings under the backshell; radar ping graphic at 1.5 km | 16:55:20 → 16:56:28 |
| 50–56 | **airbags pop** (0.5 s, real-time), RAD fire (real-time 2.1 s), bridle cut, backshell + chute fly up and away | 16:56:44 → 16:56:50 |
| 56–70 | **free fall 3.4 s, impact 14 m/s, first bounce ~16 m**, then bounces + roll (time-warp ~120 s → 14 s) | 16:56:54 → ~16:59 |
| 70–80 | dark (sun −34°, Earth 11° up): bags deflate, winches pull cables, petals open (87 min → 10 s) | → 18:24 |
| 80–86 | sunrise over Ares Vallis, IMP pops up, first image recreated (rover on petal, Twin Peaks) | sol 1 |
| 86–96 | sol 2: rover stands up, rear ramp 20°, drives off at 0.67 cm/s (time-warped), APXS on Barnacle Bill (sol 3) | 6 Jul 05:37 UTC |
| 96–100 | end card: 83 sols, ~100 m, 16,500 + 550 images; "Carl Sagan Memorial Station" | 27 Sep 1997 |

**Physics model** [M]:
- Entry: drive v, h, γ, q directly from the §3.2 table (cubic interpolation in time); decel = q·1.70·5.51/585.3; AoA = small noise × an envelope that peaks before and after 76 s.
- Chute: suspended mass 520.9 kg, CD·A = 0.36 × 127.6 + 1.33 × 5.39 (backshell) + 1.07 × 1.76 (lander) m² [S DGB values] → terminal ≈ 64 m/s at ρ ≈ 0.0146 kg/m³ [D, DGB mean density]; snatch peak 6.5 g over ~1.25 s.
- Bridle: 20 m inextensible rope with damping, pendulum period 2π√(20/3.71) ≈ **14.6 s** [D] (only a fraction of a swing fits in the 84 s before ignition, so swing is small).
- RAD: 3 thrust vectors canted outward, total axial ~17 kN for 2.1 s (kinematic §1.5), 0 → full in ~0.1 s; after the cut the backshell (≈ 112 kg: 56.9 + 17.5 + 30.7 + 7) accelerates up at ≥ 100 m/s² while the motors burn out [D].
- Airbag ball: treat the bagged lander as one sphere, Ø ≈ 5 m, mass 409 kg, I ≈ 0.4·m·r²·0.6 (hollow-ish) [M]; vertical restitution **0.86 first impact, then 0.9** [D §3.3], tangential friction μ ≈ 0.5, rolling resistance tuned so bounces + roll last **~2 min** and travel **~0.5–1 km** downwind.
- Bounce camera: show first-bounce apex ~16 m with a "10-storey" scale cue (a later rebound of 11.6 m = 5 s hang).
- Petals: each side petal rotates 113.6° about its hinge at 9°/min real time (40 min/rev), base petal stays on the ground, bags dragged in by 5 cables per bag.
- Rover: rocker-bogie with passive pivots, wheel Ø 0.13 m, speed 0.0067 m/s, steering on corner wheels, stop every 13 cm (one wheel diameter) for the laser hazard scan [S WP-S].
- Light: landing at LTST 02:59 (Sun −34°, stars + Earth at 11°); petal opening in darkness; sunrise LTST 05:39 at az ~74° (ENE) [D]; afternoon rover drives with Sun in the west.

---

## 10. Sources (key)
- [PK] NASA/JPL, *Mars Pathfinder Landing* press kit, July 1997 (jpl.nasa.gov/news/press_kits/mpfland.pdf; read via pdftotext): quick facts, EDL plan figure, spacecraft and rover sections, TCM dates.
- [NS] J. R. Fleck, C. D. Karlgaard, *Mars Pathfinder EDL Trajectory and Atmosphere Reconstruction Using NewSTEP*, NASA TM-20260002020 (Mar 2026): EI epoch and state, as-flown event table, masses of EDL parts, RAD and airbag data quoted from Spencer et al. 1999, Table 5 trajectory, radar notes.
- [Spencer] D. A. Spencer, R. C. Blanchard, R. D. Braun, P. H. Kallemeyn, S. W. Thurman, "Mars Pathfinder Entry, Descent, and Landing Reconstruction", *J. Spacecraft & Rockets* 36(3):357–366, 1999 — **not read directly**; its numbers reached me through [NS] and [WP] (ref. 24).
- [BR97] R. D. Braun, D. A. Spencer, P. H. Kallemeyn, R. M. Vaughan, "Mars Pathfinder Atmospheric Entry Navigation Operations", AIAA 97-3663 (NTRS 19970026945): Table 1 entry state, 585.3 kg, 62.4 kg/m², 100 W/cm², 16 g, chute 171.37 s at 588 Pa / M 1.71, bounce/roll ~1 km, backshell 1.2 km at 143°, landing-site estimates.
- [VA] R. M. Vaughan, P. H. Kallemeyn, D. A. Spencer, R. D. Braun, "Navigation Flight Operations for Mars Pathfinder", AAS 98-145 (NTRS 20040110335): TCM times and Δv (Table 4), spin history.
- [DGB] P. Desai, J. T. Schofield, M. E. Lisano, "Flight Reconstruction of the Mars Pathfinder Disk-Gap-Band Parachute Drag Coefficient" (NTRS 20040085794): suspended mass 520.9 kg, areas, CD 0.36, terminal velocity, sequence figure.
- [MECH] "Mars Pathfinder Lander Deployment Mechanisms", JPL, Aerospace Mechanisms Symposium 1996 (NTRS 19960025613): tetrahedron, ARA cables 5.7 m, LPA 5.7 kg / 1,580 N·m / 40 min per rev, righting logic.
- [PDS-L] PDS, "Mars Pathfinder Lander Description" (mpfl-m-imp-2-edr-v1.0/mpim_0001/document/insthost.htm): Delta II/PAM-D, EDL subsystem (SLA-561V, 12.7 m DGB, 3 gas generators 0.25 s, 12 + 6 m/s impact), power, radio, propulsion, masses 894/584/370.
- [PDS-M] PDS, "Mars Pathfinder Mission Description" (mpim_0002/document/mission.htm): launch 06:58 UTC, azimuth 95°, chute 16:54:41, landing 16:56:55 UTC, LTST 2:58 am, Sun −30°, Earth +11°, tilt 2.5°, petals 18:24 UTC, rover deploy 6 Jul 05:37 UTC, 16,661 IMP images, coordinates 19.17°N 33.21°W, cost caps.
- [PDS-R] PDS, "Mars Pathfinder Rover Description" (mpfr-m-apxs-2-edr-v1.0/mprv_0001/document/insthost.htm), same text as the 1996 JPL "A Description of the Rover Sojourner": wheels, 0.4 m/min, power, RHUs, computer, UHF modem.
- [APXS-INV] PDS APXS inventory (mpfr-m-apxs-5-ddr-v1.0/mprv_0001/document/apxs_inv.asc) and ox_perc.tab: APXS target names, sols, LTST.
- [IMP-I] PDS, "Imager for Mars Pathfinder Instrument Description" (mpim_0002/document/inst.htm); IMP users guide (via search excerpt: +79 cm, ~1.5 m).
- [G99] M. P. Golombek et al., "Overview of the Mars Pathfinder Mission: Launch through landing, surface operations, data sets, and science results", *JGR* 104(E4):8523–8553, 1999 (abstract via USGS pubs 70201180).
- [PJ-611], [PJ-612], [PJ-616], [PJ-771], [PJ-788], [PJ-790], [PJ-797]: NASA/JPL Photojournal captions PIA00611, 00612, 00616, 00771, 00788, 00790, 00797 (read via the pds-rings.seti.org mirror). [PJ-TP] Twin Peaks captions (PIA01001 / NASA image feature, via search excerpts).
- [NASM-AB] Smithsonian NASM, "Airbags, Lander, Mars Pathfinder" A19990073001 (sizes, Vectran layers). [SP] Space.com "Space History Photo: Pathfinder Air Bags" (ILC Dover, 4 × 6 spheres, ~5 m). [SPIN] NASA Spinoff, Warwick Mills / Vectran (24 spheres, up to 4 layers, 18 m/s, 15 bounces). [NTRS-AB] NTRS 20100042133 abstract (Sandia/JPL 0.38-scale airbag tests).
- [JPL-WD] JPL news, "Mars Pathfinder Winds Down After Phenomenal Mission", 4 Nov 1997 (via search excerpt: 2.6 Gbit, > 16,000 + 550 images, Chimp, sol 83). [JPL-SAGAN] JPL news "NASA Renames Mars Lander in Honor of Late Carl Sagan" (via search excerpt). [NASA-MP] NASA mission page (via search excerpt: stood up to 30 cm, rear ramp 20°). [NSSDC] NSSDCA 1996-068A (site did not respond; only search excerpts: 05:40 UT rover, 16:57 UT arrival).
- [WP] en.wikipedia "Mars Pathfinder"; [WP-S] en.wikipedia "Sojourner (rover)"; both read 13 Dec 2026, used for Spencer-derived EDL numbers and rover details, cross-checked where possible.
- My computations: §1.7 petal geometry, §3.1 AGL conversion, §3.3 descent/bounce kinematics, §3.4 Mars local time and Sun angles (Mars24 / Allison & McEwen 2000 in Python), §9 model values.
