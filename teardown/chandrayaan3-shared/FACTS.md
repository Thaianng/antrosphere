# CHANDRAYAAN-3 (ISRO, 2023): FACTS FOR THE 3D TEARDOWN + 85 s FILM (PROPULSION MODULE + VIKRAM LANDER + PRAGYAN ROVER, SOUTH-POLAR LANDING, HOP, PM BACK TO EARTH ORBIT)

Research date 13/12/2026. Tags: **[S]** sourced (key in §10), **[D]** derived (my arithmetic, method shown), **[E]** estimate (photos, CAD views, envelope maths or a secondary source; method said), **[M]** MODEL choice (never shown on screen as fact), **[!]** sources disagree (values listed, the one to use in **bold**, see §8).
Main primary sources: ISRO LVM3-M4 brochure [BRO] (read from the PDF), ISRO web pages [ISRO-*], ISRO GNC papers on the powered descent [RAD25], [RET26], GCAT [GCAT], LROC [LROC].
Frame [M]: three.js **+y = up** (launch: stack axis, lander on top; on the Moon: local vertical). Lander body: +y = top deck (away from engines). ISRO labels the side faces ±P (pitch) and ±Y (yaw) [S ISRO CAD views]; model maps +P → +x, +Y → +z. Units m, kg, N, s.
Time: UTC unless marked. IST = UTC+5:30 (ISRO releases are in IST). "T+" = since launch 2023-07-14 09:05:17 UTC. "PD+" = since powered-descent start.

---

## 1. The spacecraft

### 1.1 Whole stack ("Integrated Module")
| Item | Value | Tag / source |
|---|---|---|
| Composition | Propulsion Module (PM) + Lander Module (LM, "Vikram") with Rover ("Pragyan") inside | [S BRO] |
| Launch mass | **3,900 kg** (ISRO web) / 3,895 kg payload mass (LVM3-M4 brochure) | [!] §8.1 |
| Order, bottom → top | PM main engine → PM box → grey cylindrical adapter (Intermodular Adapter Cone, IMAC) → Vikram (its 4 engines face down into the cylinder, legs straddle it, footpads hang over the PM top deck) | [S ISRO CAD "Integrated Module – Views"], [S WP] |
| Stack height | ~4.6 m (PM bell 0.5 + PM box 1.25 + cylinder 1.0 + lander 2.45, minus ~0.6 m overlap of lander legs/engines with the cylinder) | [E from CAD view proportions, PM width 2.1 m] |
| Fairing | LVM3 5 m Ogive payload fairing (OPLF) | [S BRO] |
| Heritage | PM structure = "modified version of I-3K" bus; Vikram = Chandrayaan-2 lander redesigned ("failure-based design") | [S BRO], [S BT23] |

### 1.2 Mass budget (kg)
| Piece | Value | Tag |
|---|---|---|
| PM total | **2,145.01** (brochure) / 2,148 (ISRO web) | [!] §8.1 |
| PM dry | **448.62** (incl. pressurant) | [S BRO] |
| PM propellant | **1,696.39** MMH + MON3 | [S BRO] |
| PM propellant left after a month in lunar orbit | "over 100 kg" (used to return to Earth orbit) | [S ISRO-PM] |
| Lander incl. rover | **1,749.86** (brochure) / 1,752 (ISRO web) / 1,724–1,726 (GCAT, WP) | [!] §8.2 |
| Rover | **26** | [S BRO] |
| Lander at powered-descent start | **1,729** (GNC design value) | [S RAD25] |
| Lander after rough braking | ~1,063 (sim) ; 1,050 "m_wet" at fine-braking start | [D §3], [S RET26] |
| Fine-braking propellant | 154.5 kg in 164 s (simulation, fuel-optimal 152.1) | [S RET26] |
| Extra propellant for 3σ robustness | ~25 kg | [S RAD25] |
| Lander at touchdown | **~805** incl. rover (1,729 − ~666 rough − ~158 fine − ~95 terminal) | [D §3] (Isp 310 s assumed [E]) |
| Lander dry | not published; GCAT 600 "?" | open |

### 1.3 Propulsion Module (PM) — "the tug"
| Item | Value | Tag |
|---|---|---|
| Job | carries LM from the 170 × 36,500 km injection orbit to ~100 km lunar polar orbit, then runs SHAPE for "3 to 6 months" | [S BRO] |
| Shape | box + one large solar panel on one side + cylindrical lander adapter on top; main engine centred under the box; thruster clusters at the 4 bottom corners; 2 magenta tanks visible on the −Pitch face | [S WP], [S ISRO CAD "PM – Views"] |
| Size | box ~2.1 × 2.1 × 1.25 m; adapter cylinder Ø ~1.0 m × ~1.0 m tall | [E from CAD views; GCAT diameter 2.1 m] |
| GCAT size field | 5.8 m long, Ø 2.1 m, span 10 m "?" | [S GCAT] (length unexplained, do not use) |
| Solar panel | single flat wing, ~2.0 × 1.5 m, standing vertical beside the box, top edge above the PM top deck | [E CAD views]; power check below |
| Power | 758 W (ISRO web) / 738 W "summer solstice, with bias" (brochure) | [!] §8.3 |
| Power check | 3.0 m² × 1,361 W/m² × 0.28 cell × 0.85 packing ≈ 970 W at normal Sun → 758 W at ~40° Sun angle | [D] |
| Main engine | liquid apogee engine ("LAE"); thrust not published by ISRO; **440 N** fits the LOI burn | [S GCAT motor "LAE"], [D] below |
| LOI check | 440 N, Isp 310 s: ṁ = 0.145 kg/s × 1,835 s = 266 kg; from ~3,245 kg: Δv = 3,040 × ln(3,245/2,980) ≈ 259 m/s; capture 164 × 18,074 km from v∞ ≈ 0.8 km/s needs ≈ 240 m/s | [D] (v∞ and Isp [E]) |
| Propellant / attitude | bipropellant MMH + MON3; sensors CASS, IRAP, micro star sensor; S-band TTC with IDSN | [S BRO] |
| Payload SHAPE | spectro-polarimeter (AOTF + 2 InGaAs line detectors), 1.0–1.7 µm, FOV 2.6°, ~2 mm aperture, **4.8 kg**, 25 W; on the **−Pitch panel**, looking along +Roll | [S SHAPE24] |

### 1.4 Vikram lander — body, engines, sensors
| Item | Value | Tag |
|---|---|---|
| Envelope | **2,000 × 2,000 × 1,166 mm** (body incl. canted side panels; legs excluded) | [S BRO]; interpretation [E] |
| Shape | square box; side faces carry dark-blue solar panels canted outward; big yellow (gold-MLI) hemispherical dome in the middle of the top deck | [S ISRO CAD "Lander", "LM – Views"] |
| Solar panels | on **4 sides** (Chandrayaan-2 Vikram: 2), so some panel sees the Sun whatever the landed heading | [S press, e.g. ENERGETICA23] (secondary) |
| Power | **738 W** (winter solstice, with bias) | [S BRO] |
| Main engines | **4 × 800 N throttleable** liquid engines (MMH + MON3), bells under the body, one near the middle of each side, on a ~0.9 m square | [S BRO], layout [E CAD] |
| Central engine | Chandrayaan-2 had a 5th, fixed-thrust central engine; **removed** on Chandrayaan-3 (lander ~200 kg heavier); outer engines' vectoring improved | [S BT23], [S Somanath via BT23] |
| Throttle range | total 1,480–3,120 N with 4 engines (= 370–780 N each, 46–97.5 %); design margin: −5 % engine under-performance | [S RET26], [RAD25] |
| Attitude thrusters | **8 × 58 N** | [S ISRO-DET] |
| Reaction wheels | 4 × 10 Nms, 0.1 Nm | [S ISRO-DET] |
| Attitude rate | correction capability raised from 10°/s (Ch-2) to 25°/s | [S BT23] |
| Sensors (ISRO list) | LIRAP (laser-gyro inertial + accelerometers), KaRA (Ka-band altimeter), LPDC (position-detection camera), LHDAC (hazard detection & avoidance camera), LASA (laser altimeter), **LDV (laser Doppler velocimeter, new)**, LHVC (horizontal-velocity camera), micro star sensor, inclinometer, touchdown sensors | [S ISRO-DET] |
| Sensor positions | LDV (box with lens) and LASA on one upper corner, pointing out and down; star sensor on a side face; LHDAC low on the pink (ILSA) face; LPDC + LHVC look straight down | [S ISRO CAD labels], LPDC/LHVC position [E] |
| Mechanisms | lander legs, rover ramp (primary + secondary), rover release, ILSA / RAMBHA / ChaSTE deployment, umbilical-connector cover, X-band antenna | [S ISRO-DET] |
| Comms | X-band to IDSN (Byalalu), via Chandrayaan-2 orbiter, and to the rover; ESA New Norcia + Kourou and NASA DSN supported | [S BRO], [S ESA23] |
| Lander imagers | LI-1 photographed the PM just after separation (17 Aug) | [S WMC file title] |

### 1.5 Vikram legs (model; no published dimensions)
| Item | Value | Tag |
|---|---|---|
| Count / form | 4 legs at the body corners; each = 1 main strut with telescopic damper + 2 side struts (yellow) + round drum-shaped footpad | [S ISRO CAD]; "strengthened" vs Ch-2 [S BT23] |
| Touchdown spec | vertical ≤ **2 m/s**, horizontal ≤ **0.5 m/s**, slope ≤ **12°** | [S ISRO-DET] |
| Tested to | 3 m/s vertical, 1 m/s horizontal | [S SA23] |
| Footpad circle | **Ø ~3.4 m** through footpad centres (adjacent footpads ~2.4 m apart) | [E CAD: footpads ~1.7 × body half-diagonal] |
| Footpad | Ø ~0.40 m, 0.12 m tall | [E] |
| Heights (landed) | body underside ~0.95 m, top deck ~2.1 m, dome top ~2.45 m, LRA mast ~2.55 m; engine exits ~0.6 m above ground | [E CAD proportions, body 1.166 m] |

### 1.6 Vikram payloads
| Payload | Numbers | Tag |
|---|---|---|
| **ChaSTE** (SPL/VSSC + PRL) | probe on a deployable arm, driven into the soil by a motorised (rotating) mechanism "capable of reaching a depth of **10 cm**"; **10 Pt-1000 RTD sensors** along the probe, heater near the tip; data 24 Aug–2 Sep at ~1 s | [S ISRO-CH27], [ISRO-CH25] |
| **ILSA** (LEOS) | first MEMS seismometer on the Moon: **6** silicon accelerometers; lowered onto the soil by a URSC mechanism; 200 samples/s; recorded 24 Aug–3 Sep; rover-motion signal 25 Aug, natural-looking event 26 Aug | [S ISRO-ILSA] |
| **RAMBHA-LP** (SPL) | Langmuir probe: **5 cm sphere on a 1 m boom**, bias −12 to +12 V; density 5–30 million electrons/m³ | [S EOP] |
| **LRA** (NASA) | 8 corner cubes, Ø 1.27 cm each, on a dome-shaped aluminium frame ~5 cm wide, **~20 g**, passive; on a small shelf on the top deck | [S PDS-LRA], [ISRO-LRA] |
| LRA first return | NASA LRO/LOLA, **12 Dec 2023**, lunar night, ~100 km range, 8 tries | [S NASA-LRA] |

### 1.7 Pragyan rover
| Item | Value | Tag |
|---|---|---|
| Size | **917 × 750 × 397 mm** (stowed); ~0.9 × 0.75 × 0.85 m with panel raised | [S BRO], [S WP-PR] |
| Mass / power / life | **26 kg / 50 W / 1 lunar day** | [S BRO] |
| Body | box chassis ("warm electronics box", gold MLI) with a rocker-bogie + differential bar each side | [S ISRO rover diagram] |
| Wheels | **6**, each with its own brushless DC motor; skid steering; wheel Ø ~0.21 m, width ~0.07 m, gold/silver rims with cleats | [S WP-PR], size [E diagram] |
| Track / wheelbase | track ~0.70 m (wheel centres), wheelbase ~0.70 m | [E diagram] |
| Solar panel | one panel hinged on the top rear edge; stowed flat on the chassis (held by a hold-down), deploys to near-vertical (Sun is only 8–19° high) | [S ISRO diagram], [S rollout video press] |
| Antennas | Rx/Tx patch antennas at the two top corners of the solar panel | [S ISRO diagram] |
| NavCams | **2 × 1 MP monochrome** stereo cameras, front top corners | [S WP-PR], [ISRO diagram] |
| APXS (PRL) | Cm-244 sources, SDD; **700 g**; lowered close to the soil at each stop, stowed while driving; 23 measurements, 20 min–3 h each, total **31.34 h**, all within 50 m of Shiv Shakti | [S ISRO-APXS] |
| LIBS (LEOS) | laser makes a plasma on the soil, spectrum read; front of rover | [S ISRO-LIBS] |
| Speed / range | **1 cm/s**; planned up to 500 m | [S EOP] |
| Comms | to the lander only | [S BRO] |
| Ramp | 2-segment ramp (primary + secondary) unfolds from one lander side panel; ~2.0 m long, ~25–30° slope | [S ISRO-DET], length/slope [E] |

---

## 2. Timeline (UTC; IST in brackets where ISRO used it)

### 2.1 Launch and Earth phase
| UTC | Event | Source |
|---|---|---|
| **2023-07-14 09:05:17** (14:35 IST) | Launch, **LVM3-M4**, Second Launch Pad, SDSC-SHAR Sriharikota; azimuth 107° | [S GCAT launch], [S BRO] |
| T+108.10 s | L110 ignition, 44.7 km, 1.79 km/s inertial | [S BRO] |
| T+127.00 s | 2 × S200 separation, 62.2 km, 1.97 km/s | [S BRO] |
| T+194.96 s | Fairing separation, 114.8 km, 2.56 km/s | [S BRO] |
| T+305.56 / 307.96 s | L110 separation / C25 ignition, ~175 km, 4.62 km/s | [S BRO] |
| T+954.42 s | C25 shut-off, 174.7 km, 10.24 km/s | [S BRO] |
| **T+969.42 s = 09:21:26** | Spacecraft separation, 179.2 km, 10.27 km/s; target 170 ± 3.5 × 36,500 ± 500 km, i 21.3° | [S BRO] / [D] |
| 15 Jul | EBN-1 → 173 × 41,762 km | [S ISRO-TL] |
| 17 Jul | EBN-2 → 226 × 41,603 km | [S ISRO-TL] |
| 18 Jul | EBN-3 → 228 × 51,400 km | [S WP] |
| 20 Jul (WP) / 22 Jul (ISRO page date) | EBN-4 → 233 × 71,351 km | [S WP], [ISRO-TL] |
| 25 Jul | EBN-5 → 236 × 127,603 km | [S WP] |
| **31 Jul ~18:30–19:30** (1 Aug 00:00–01:00 IST) | Trans-lunar injection → 288 × 369,328 km | [!] §8.5; [S ISRO-TL] |

### 2.2 Lunar orbit, separation, deboost
| UTC | Event | Source |
|---|---|---|
| **2023-08-05 13:42 → 14:13** (19:12 IST) | **LOI**: retro-burn at perilune for **1,835 s** → 164 × 18,074 km, period ~21 h | [S ISRO-LOI], [WP] |
| 6 Aug | → 170 × 4,313 km | [S ISRO-TL] |
| 9 Aug | → 174 × 1,437 km | [S ISRO-TL] |
| 14 Aug | → 151 × 179 km (WP 150 × 177) | [S ISRO-TL] |
| 16 Aug | → 153 × 163 km (near-circular polar, i ~90°) | [S ISRO-TL] |
| **17 Aug 07:45** (13:15 IST) | **LM separates from PM**; LI-1 photographs the PM drifting away | [S GCAT], [S BS23] |
| 18 Aug ~10:30 (16:00 IST) | Deboost-1 → 113 × 157 km | [S ISRO-TL], time [S press] |
| 19 Aug ~20:30 (20 Aug 02:00 IST) | Deboost-2 (~60 s) → **25 × 134 km** | [S ISRO-TL], [WP] |
| Check | speed at 30 km in a 25 × 134 km orbit = √(μ(2/r − 1/a)) = **1.688 km/s** ≈ the published 1.68 km/s at PDI | [D] μ = 4,902.8 km³/s², R = 1,737.4 km |

### 2.3 Landing day, 23 Aug 2023 (drive the landing clock from §3)
| UTC | IST | Event | Source |
|---|---|---|---|
| ~12:14 | 17:44 | Automatic Landing Sequence (ALS) started | [S ISRO-TL], [SWA23] |
| **12:14:59** | 17:44:59 | Powered descent, ~30 km, 1.68 km/s, lander tilted ~90° | [D] = touchdown − 1,071 s model (§3) |
| 12:26:29 | 17:56:29 | End rough braking (PD+690 s), 7.4 km | [S SWA23 690 s], clock [D] |
| 12:29:34 | 17:59:34 | End fine braking (PD+875 s), 800 m above site | [S RAD25], clock [D] |
| ~12:31 | ~18:01 | Hover at 150 m (≤ 22 s), hazard camera picks the spot | [S RAD25], clock [M] |
| **12:33 (12:32:50)** | **18:03** | **Touchdown** | [!] §8.4 |
| ~16:30 → 03:00 (24 Aug) | | Ramp down, rover rolls out ("India took a walk on the moon") | [!] §8.6 |

### 2.4 Surface operations
| Date (UTC) | Event | Source |
|---|---|---|
| 21 Aug ~11:00 | Sunrise at the site (2 days before landing) | [D SKY] |
| 24 Aug | ChaSTE, ILSA, RAMBHA deployed; ChaSTE/ILSA data from 24 Aug | [S ISRO-CH25], [ISRO-ILSA] |
| 24–25 Aug | Rover ~8 m on its first drive | [S WP-PR] |
| 26 Aug | Landing point named **"Shiv Shakti"** (announced 26 Aug in Bengaluru); IAU approved "Statio Shiv Shakti" Mar 2024 | [S WP], [S HT24] |
| 27 Aug | First ChaSTE profile released; rover meets a **4 m crater 3 m ahead**, retraces, new path | [S ISRO-CH27], [S BS-0828] |
| 28–29 Aug | **LIBS confirms sulphur** "unambiguously"; also Al, Ca, Fe, Cr, Ti; then Mn, Si, O; hydrogen search ongoing | [S ISRO-LIBS] |
| 28 Aug ~13:00 | Local noon at the site, Sun 19.4° high due north | [D SKY] |
| 30 Aug | NavCam photos of Vikram from ~15 m; anaglyph | [S WP-PR], [EOP] |
| 31 Aug | ILSA and RAMBHA-LP results released | [S ISRO-TL] |
| **2 Sep** | **Rover parked, sleep**: APXS + LIBS off, batteries charged, receiver on, panel aimed at next sunrise; traverse **> 100 m** | [S ISRO X via REU23] |
| **3 Sep** | **Hop**: ramp, ChaSTE, ILSA folded; engines fired; lander rose **~40 cm** and landed **30–40 cm** away; all refolded items redeployed; payloads worked at the new spot | [!] §8.7; [S ISRO 04 Sep via SCROLL23] |
| **4 Sep ~02:30** (08:00 IST) | **Lander sleep** (beside the rover); Sun 2.4° high | [S ISRO via SCROLL23], Sun [D SKY] |
| 4 Sep ~17:00 | Sunset at the site; night ~ −120 °C | [D SKY], [S WP] |
| 19 Sep ~20:00 | Next sunrise | [D SKY] |
| 22 Sep → | Wake-up calls; no reply from lander or rover (still none) | [S ISRO-TL], [WP] |

### 2.5 Propulsion Module after separation
| UTC | Event | Source |
|---|---|---|
| Aug–Oct 2023 | SHAPE observes Earth from ~150 × 150 km lunar orbit | [S SHAPE24] |
| **9 Oct** | Apolune raised 150 → 5,112 km (period 2.1 → 7.2 h) | [S WP], [ISRO-PM] |
| **13 Oct** | Trans-Earth injection, aiming at ~180,000 × 380,000 km | [S WP], [GCAT] |
| to 7 Nov | lunar flybys (last 7 Nov) | [S WP] |
| **10 Nov 08:02** | Leaves the Moon's sphere of influence | [S GCAT], [WP] |
| **22 Nov** | First perigee, ~154,000 km; period ~13 d, i 27° | [S ISRO-PM] |
| **4 Dec 2023** | ISRO announces PM back in Earth orbit (aim: practise return-mission planning, avoid lunar-surface impact) | [S ISRO-PM] |
| Nov 2025 | Two more lunar flybys (6 Nov 3,740 km, 11 Nov 4,537 km); orbit now ~365,000 × 983,000 km (GCAT, Dec 2025) | [S WP], [GCAT] |

---

## 3. Descent profile (per-second-capable model)

### 3.1 Published boundary states (the anchors)
| PD+ (s) | Phase boundary | Alt (km) | v_h (m/s) | v_v (m/s) | Thrust angle from vertical | Tag |
|---|---|---|---|---|---|---|
| 0 | PDI, rough braking starts | **30** above mean radius | **1,680** | 0 | ~90° (lying on its side, engines forward) | [S RAD25], [SWA23] |
| 690 | end rough braking (713.5 km flown) | **7.42** | **358** | **−61** | **50°** | [S SWA23], [RAD25] (7.4 km) |
| 690–700 | attitude hold: thrust fixed at 50°, constant magnitude, 4 × 740 N; altimeters point at nadir; LPDC fixes position | → 6.8 | → 336 | → −59 | 50° | [S RAD25], [SWA23] |
| 700 | fine braking starts: 28.5 km to go | **6.8** | **336** | **−59** | 50° | [S RET26 Table I] |
| 875 | fine braking ends above the site | **1.3** above mean = **800 m above site** | 0 | 0 | 0° (quick pitch-up at the end) | [S RET26], [RAD25] |
| 875–887 | 1st hover, **2 engines shut down** (4 engines would need < min throttle) | 0.80 | 0 | 0 | 0° | [S RAD25] |
| → | vertical descent to 150 m | 0.15 | 0 | 0 | 0° | [S RAD25] |
| → | 2nd hover **≤ 22 s** at 150 m: LHDAC hazard map; then retarget to a point **60 m** above the safe spot (lateral shift up to ~150 m allowed) | 0.06 | — | — | — | [S RAD25], [SWA23] |
| → | descend to 10 m reaching **−1 m/s**, then constant −1 m/s until a footpad touchdown sensor fires | 0 | 0 | **−1** | 0° | [S RAD25] |
Altitudes up to PD+875 are above the mean lunar radius; afterwards above local terrain. Site elevation **+532 m** [S LROC] (fits 1.3 km − 0.8 km); a GNC paper quotes 883 m (§8.9).

### 3.2 Model rows (fill seconds by cubic Hermite on h, v and a; all [M]/[E] except the bold anchors)
Physics used [E]: Isp 310 s, g = μ/r², point mass in polar coordinates; rough braking constant 2,916 N (4 × 729 N, 91 %), thrust angle 88.8° → 68.2° → 50° piecewise-linear (fitted to the anchors: ends 7.35 km / 362 m/s / −52 m/s / 709 km vs 7.42 / 358 / −61 / 713.5; blend to the anchors over the last 60 s). Fine braking: quintic in time on x and h, start acceleration set by 2,938 N at 50°; peak thrust 3,159 N (hits the 3,120 N cap ~PD+800 s); propellant 158 kg (paper: 154.5) [D].
| PD+ s | UTC | Alt km | Downrange km | v_h m/s | v_v m/s | Mass kg | Thrust N (per engine) | Tilt° |
|---|---|---|---|---|---|---|---|---|
| 0 | 12:14:59 | **30.00** | 0 | **1,680** | 0 | **1,729** | 2,916 (729) | 88.8 |
| 60 | 12:15:59 | 30.06 | 96 | 1,577 | +1.3 | 1,671 | 2,916 | 85.2 |
| 120 | 12:16:59 | 30.07 | 186 | 1,471 | −1.8 | 1,614 | 2,916 | 81.7 |
| 180 | 12:17:59 | 29.78 | 270 | 1,363 | −8.3 | 1,556 | 2,916 | 78.1 |
| 240 | 12:18:59 | 29.02 | 347 | 1,252 | −17.2 | 1,499 | 2,916 | 74.5 |
| 300 | 12:19:59 | 27.69 | 417 | 1,140 | −27.5 | 1,441 | 2,916 | 70.9 |
| 360 | 12:20:59 | 25.72 | 481 | 1,025 | −38.0 | 1,384 | 2,916 | 67.4 |
| 420 | 12:21:59 | 23.14 | 539 | 909 | −48.0 | 1,326 | 2,916 | 64.3 |
| 480 | 12:22:59 | 20.00 | 589 | 790 | −56.4 | 1,269 | 2,916 | 61.1 |
| 540 | 12:23:59 | 16.43 | 632 | 670 | −61.9 | 1,211 | 2,916 | 57.9 |
| 600 | 12:24:59 | 12.65 | 669 | 548 | −62.9 | 1,153 | 2,916 | 54.8 |
| 660 | 12:25:59 | 9.00 | 698 | 425 | −57.7 | 1,096 | 2,916 | 51.6 |
| 690 | 12:26:29 | **7.42** | **713.5** | **358** | **−61** | 1,063 | 2,960 (740) | **50** |
| 700 | 12:26:39 | **6.80** | 713.5 (28.5 to go) | **336** | **−59** | 1,063 | 2,938 | 50 |
| 725 | 12:27:04 | 5.39 | 721.3 | 290 | −54.0 | 1,040 | 2,537 (634) | 43 |
| 750 | 12:27:29 | 4.11 | 728.0 | 248 | −48.1 | 1,019 | 2,638 | 44 |
| 775 | 12:27:54 | 3.01 | 733.6 | 198 | −39.6 | 997 | 2,935 | 47 |
| 800 | 12:28:19 | 2.15 | 737.9 | 140 | −28.4 | 972 | 3,120 cap (780) | 50 |
| 825 | 12:28:44 | 1.60 | 740.6 | 77 | −15.9 | 946 | 3,046 | 49 |
| 850 | 12:29:09 | 1.34 | 741.8 | 24 | −4.9 | 922 | 2,405 | 41 |
| 862.5 | 12:29:21 | 1.31 | 742.0 | 6.5 | −1.4 | 912 | 1,897 | 29 |
| 875 | 12:29:34 | **1.30 (800 m AGL)** | 742.0 | **0** | **0** | ~904 | 1,465 → 2 engines | **0** |
| 887 | 12:29:46 | 800 m AGL | — | 0 | 0 | 898 | 1,455 (2 × 728) | 0 |
| 907 | 12:30:06 | 700 m | — | 0 | −10 | 889 | ~1,000 then 1,450 | 0 |
| 952 | 12:30:51 | 250 m | — | 0 | −10 | 868 | 1,410 | 0 |
| 972 | 12:31:11 | **150 m** (hover) | — | 0 | 0 | 858 | 1,890 → 1,390 | 0 |
| 994 | 12:31:33 | 150 m, retarget starts | 0 → Δx [M] | ≤ 5 | — | 848 | ~1,380 ± 10 % | ≤ 10 |
| 1,024 | 12:32:03 | **60 m** above safe spot | Δx reached | 0 | 0 | 834 | 1,350 | 0 |
| 1,061 | 12:32:40 | **10 m** | | 0 | **−1.0** | 816 | 1,320 | 0 |
| **1,071** | **12:32:50** | **0, touchdown** | **742 km total** | **0** | **−1.0** | **~805** | engines off at footpad switch | 0 |
Terminal-phase times are [M] (only altitudes and the 12 s / ≤ 22 s hovers are published); the 800 → 150 m leg is a trapezoid (−0.5 m/s² for 20 s, −10 m/s for 45 s, +0.5 m/s² for 20 s). Retarget distance Δx was not published: model 0–50 m [M]. Total 1,071 s = 17.9 min (press: "about 19 minutes" counts the ALS start; SciAm: rough braking "about 12 minutes") [S SA23].
Hover thrust check: at the 1,729 kg PDI mass a hover would need 2,800 N; at ~900 kg it needs 1,455 N = 2 × 728 N (91 %), or 4 × 364 N (< 370 N minimum) → why 2 engines stop [D].
Touchdown: commanded −1 m/s; ISRO chief: "notably less than" 2 m/s [S SA23]. Ground track direction (north→south or over the pole) not published → model approach from the north along 32.3°E [M].

### 3.3 Hop, 3 Sep 2023 [E/M]
Published: up ~40 cm, across 30–40 cm, attitude change ~(−0.97°, 1.15°, 2°) about X, Y, Z [S ISRO, WP]. Model [M]: h(t) = 0.40·sin(πt/5) m and x(t) = 0.35·smoothstep(t/5) m for t = 0–5 s; peak vertical acceleration 0.40·(π/5)² = 0.16 m/s², so thrust stays 805·(1.62 ± 0.16) = 1,175–1,433 N, inside the 2-engine range (740–1,560 N) [D]. Duration not published. Exhaust removed the top ~3 cm of loose dust at the old spot [S ISRO-HOP].

---

## 4. Landing site, light, terrain
| Item | Value | Tag |
|---|---|---|
| Coordinates (Shiv Shakti) | **69.373560°S, 32.319750°E** | [!] §8.8; [S RET26] |
| Planned prime site | 69.367621°S, 32.348126°E, zone 4 km × 2.4 km | [S BRO], [ISRO-DET] |
| Miss from planned centre | **~350 m** (180 m south, 300 m west) | [D] R = 1,737.4 km |
| Elevation | **+532 m** above mean radius | [S LROC] |
| Distance to south pole | ~625 km ("about 600 km" NASA) | [D], [S LROC] |
| Setting | high-latitude highland between craters Manzinus C and Simpelius N; inside an old buried crater ~160 km wide, ~4.4 km deep; ~350 km from the South Pole–Aitken rim | [S HINDU23], [S ISRO-BUR] |
| Ground | no boulders > 1 m along the traverse; a 4 m crater met on 27 Aug; ChaSTE spot is a ~6° slope facing the Sun (equator-ward) | [S ISRO-BUR], [ISRO-CH25] |
| Blast halo | bright halo of **108.4 m²** around the lander, ~**2.06 t** of fine regolith blown off (Ch-2 OHRC before/after) | [S NRSC23] |
| Soil layers (hop) | loose top ~3 cm; cohesive porous layer 2–6 cm; bulk density 750 → 1,600 kg/m³ and cohesion 300 → 1,600 Pa within a few cm | [S ISRO-HOP] |
| Sun at touchdown | **elevation 8.6°, azimuth 62° (ENE)** | [D SKY] |
| Shadows at touchdown | 6.6 × object height, pointing azimuth 242° (WSW) | [D] 1/tan 8.6° |
| Sun max | 19.4° due north at local noon, 28 Aug ~13:00 | [D SKY] |
| **Earth** | **visible, low in the NW: elevation ~13°, azimuth ~319°** at landing; 17–20° at the end of the day | [D SKY] |
| Local time | ChaSTE ran "~8 AM – 4 PM local time" (24 Aug–2 Sep); post-hop data 16:20–17:17 local | [S ISRO-CH25], [ISRO-HOP] |
SKY method: Skyfield 1.55 + JPL DE440s for Sun/Earth vectors; IAU 2009 lunar rotation (Archinal et al. 2011) for the site frame; check: max elevation 19.4° = 90° − 69.37° − subsolar latitude (−1.2°).

### 4.1 Science numbers for overlays
| Item | Value | Tag |
|---|---|---|
| ChaSTE first graph (27 Aug) | top sensors ~**+70 °C** ("not expected"; ~20–30 °C had been expected); about **−10 °C just below 80 mm** | [S WP quoting ISRO scientist], [S HINDU23] |
| ChaSTE peak (2025 paper) | **355 K (82 °C)** on the 6° Sun-facing slope; flat ground 1 m away **~332 K (59 °C)**; orbit model ~330 K | [S ISRO-CH25] |
| Model profile for an animation | T(z) = −10 + 80·e^(−z/18 mm) °C at the first-graph time (fits +70 °C at 0 and ≈ −10 °C at 80 mm) | [M] |
| Night | ~105 K (−168 °C) | [S DTE25] |
| Ice hint | pole-facing slopes > 14° at this latitude could hold ice a few tens of cm down | [S ISRO-CH25] |
| LIBS | sulphur; Al, Ca, Fe, Cr, Ti; then Mn, Si, O | [S ISRO-LIBS] |
| APXS | soil = ferroan anorthosite + Mg-suite mix; uniform over 50 m; S, Na, K, Zn lines seen | [S ISRO-APXS] |
| RAMBHA-LP | near-surface plasma 5–30 million electrons/m³ | [S EOP] |

---

## 5. Visual details
| Item | Look | Tag |
|---|---|---|
| Vikram body | gold/amber MLI on most of the box and the top dome; silver-white top-deck plates; dark-blue/black solar cells on the 4 canted side panels; natural-metal engine bells; yellow leg struts with silver dampers; round silver footpads | [E clean-room photos + ISRO CAD colours] |
| Markings | Indian tricolour and ISRO logo painted on the lander side panels; "Chandrayaan-3" lettering not on the flight craft | [E photos]; exact positions open |
| Pragyan | gold MLI box, dark solar panel standing up like a sail, two NavCam "eyes" on the front corners, silver-grey aluminium wheels with grousers | [S rollout video press], [E] |
| Wheel emblems | **rear wheels** carry the **ISRO logo** and the **Lion Capital of Ashoka** (national emblem) as relief, meant to print in the soil | [!] §8.10; [S TBS23], [WION23] |
| Tracks | two parallel ruts (3 wheels per side share one rut), ~0.7 m apart, a few mm deep; cleat marks visible in ISRO NavCam/lander images; the emblems did **not** print clearly (cohesive, clumpy soil) | [S WION23], [ISRO images]; depth [E] |
| PM | gold MLI box (CAD shows pink/blue/green panel codes, not real colours), silver-grey adapter cylinder, one big dark-blue solar wing, dark main nozzle | [E photos] |
| Terrain | grey highland regolith, many small craters, low Sun → long shadows, Earth low on the NW horizon | [D SKY], [S ISRO-BUR] |
| Descent views | LPDC/LHDAC images show crater fields at grazing light, Sun from the ENE | [S ISRO images], [D SKY] |

---

## 6. Numbers worth showing in the film (all [S] or [D])
| Beat | On-screen number |
|---|---|
| Launch | 14 Jul 2023 · LVM3-M4 · Sriharikota · 3,900 kg |
| Cruise | 5 Earth burns · TLI 1 Aug (IST) · LOI 5 Aug, 1,835 s burn |
| Split | 17 Aug · PM 2,145 kg / Vikram 1,750 kg with Pragyan 26 kg |
| Descent | 30 km → 1.68 km/s · 4 × 800 N · hover 150 m · ~18 min |
| Touchdown | 23 Aug 2023 · 12:33 UTC · 69.37°S 32.32°E · Shiv Shakti · < 2 m/s |
| Rover | 1 cm/s · ~103 m · sulphur confirmed |
| Heat | ChaSTE 10 sensors, 10 cm · surface up to 82 °C |
| Hop | 3 Sep · up 40 cm, over 30–40 cm |
| Night | sleep 2–4 Sep · never woke |
| PM | back in Earth orbit · announced 4 Dec 2023 |

---

## 7. Animation clocks [M]
| Film time (85 s) | Sim event | Sim clock (UTC) |
|---|---|---|
| 0–7 s | LVM3 lift-off, fairing off, separation | 07-14 09:05:17 → 09:21:26 |
| 7–12 s | 5 growing ellipses, TLI | 07-15 → 07-31 ~19:00 |
| 12–17 s | LOI retro-burn (1,835 s → 3 s), orbit circularised | 08-05 13:42 → 08-16 |
| 17–21 s | separation; PM drifts off (LI-1 view) | 08-17 07:45 |
| 21–42 s | powered descent: rough braking (lander on its side), attitude hold, fine braking pitch-up, 800 m hover, 150 m hover, touchdown | 08-23 12:14:59 → 12:32:50 |
| 42–52 s | dust settles, halo; ramp unfolds, Pragyan rolls out | 08-23 → 08-24 |
| 52–64 s | ChaSTE probe goes in, ILSA down, RAMBHA boom out; rover drive, 4 m crater, LIBS spark → "S" | 08-24 → 08-28 |
| 64–72 s | hop 40 cm; payloads refold/redeploy | 09-03 |
| 72–78 s | sunset, frost-blue night, sleep | 09-04 02:30 → 17:00 |
| 78–85 s | PM leaves the Moon, Earth orbit; end card | 10-13 → 11-22 |

---

## 8. Contradictions and choices
1. **Masses / total**: launch 3,900 kg (ISRO web) vs 3,895 kg (LVM3 payload mass); PM 2,145.01 (brochure) vs 2,148 (web) → **3,900 kg / 2,145 kg** (brochure breakdown sums: 448.62 + 1,696.39 = 2,145.01).
2. **Lander mass**: 1,749.86 incl. rover (brochure) vs 1,752 (web) vs 1,724 (GCAT) / 1,726 (WP, = 1,752 − 26) → **1,749.86 kg incl. rover**; descent starts at 1,729 kg (after ~21 kg of deboost propellant) [S RAD25], [D].
3. **PM power**: 758 W (web) vs 738 W (brochure, which gives the lander the same 738 W) → **758 W** (brochure line looks copied).
4. **Touchdown time**: 12:32:50 UTC (GCAT) vs 12:33 UTC = 18:03 IST (SciAm, Space.com, collectSPACE, WP landing section) vs 18:04 IST = 12:34 UTC (ISRO/PRL 2024 text, PIB; also the pre-announced time) → **12:33 UTC on screen**; model clock touchdown 12:32:50.
5. **TLI date**: 31 Jul (WP, UTC) vs 1 Aug (ISRO, IST) → same burn just after IST midnight; **"1 Aug (IST)"**, model 31 Jul 19:00 UTC.
6. **Rover roll-out**: "about four hours after landing" (press) vs 24 Aug (ISRO timeline, GCAT, IST date) vs ISRO post ~03:00 UTC 24 Aug → **night of 23→24 Aug**; model 23 Aug 22:00 UTC.
7. **Hop**: 40 cm up / 30–40 cm across on 3 Sep (ISRO release 4 Sep 2023) vs "~50 cm" on 2 Sep (ISRO science page 2026) vs "50 m in ten seconds" (eoPortal, wrong) vs "50 cm laterally" (WP) → **40 cm up, 30–40 cm across, 3 Sep 2023**.
8. **Coordinates**: 69.373560°S 32.319750°E (ISRO GNC paper) vs 69.3741°S 32.32°E (LROC) vs 69.37°S 32.35°E (PRL 2024; 32.35 = planned site) → **69.3736°S, 32.3198°E**; on screen "69.37°S 32.32°E".
9. **Site elevation**: 532 m (LROC) vs 883 m (RAD25 local-frame offset) → **532 m** (agrees with 1.3 km − 800 m in RET26).
10. **Wheel emblems**: rear wheels (most reports) vs all six wheels (some) → **rear wheels**; imprint not clearly seen.
11. **Traverse**: > 100 m (ISRO, 2 Sep) vs 101.4 m (WP) vs ~103 m (ISRO/PRL Aug 2024) → **~103 m**; on screen "> 100 m".
12. **Fine-braking engines**: 4 engines until 800 m (GNC papers) vs "only two of four" (SciAm) → **4 engines**, 2 shut down at the start of terminal descent.
13. **Rough-braking end**: 7.42 km (Swarajya), 7.4 km (papers), 7.2 km (WP), "7 km" (SciAm); 6.8 km = after the 10 s hold → **7.4 km, then 6.8 km**.
14. **Surface temperature**: ~70 °C (first graph, 27 Aug) vs 40–50 °C (The Hindu's graph reading) vs 355 K = 82 °C (2025 paper peak) → peak **82 °C** on screen; 70 °C only as "first reading".
15. **Lander sleep date**: 4 Sep 08:00 IST (ISRO) vs WP "3 Sep" for the rover → rover **2 Sep**, lander **4 Sep**.
16. **LIBS date**: 28 Aug (ISRO timeline) vs 29 Aug (release date in IST) → "late Aug" / **29 Aug (IST)**.

Open items: PM and lander dimensions beyond the 2,000 × 2,000 × 1,166 mm envelope (all [E] from CAD views); leg geometry and stroke; PM engine thrust (440 N only [D]); exact retarget distance; exact PDI second; approach direction; rover wheel size; ramp length; flag/logo positions.

---

## 9. Keep off screen (doubtful)
- Any per-second descent value that is not a bold anchor in §3 (all model); the 12:14:59 PDI second.
- Touchdown seconds (12:32:50) and the 18:03 vs 18:04 IST fight: show "12:33 UTC" or "23 Aug 2023".
- PM engine "440 N", PM size, stack height 4.6 m, leg span 3.4 m, footpad and wheel sizes, ramp length.
- Lander mass at touchdown (~805 kg), lander dry mass, Isp 310 s.
- "Solar panels on four sides" (press only).
- ChaSTE intermediate depth temperatures; "−10 °C at 80 mm" (newspaper reading of a graph).
- Hop duration, "50 m in 10 s", "50 cm".
- Rover traverse dates per metre; "8 m" first-day value.
- "Emblem printed on the Moon" (it did not print clearly).
- ILSA "moonquake" (ISRO: source under investigation).
- GCAT size fields (PM 5.8 m long, span 10 m "?").

---

## 10. Sources (key)
- [BRO] ISRO, LVM3-M4/Chandrayaan-3 brochure (new1.isro.gov.in/media_isro/pdf/Missions/LVM3/LVM3M4_Chandrayaan3_brochure.pdf), read with pdftotext: masses, dimensions, flight sequence, payloads.
- [ISRO-DET] isro.gov.in/Chandrayaan3_Details.html (masses, power, propulsion, sensors, touchdown spec, mechanisms).
- [ISRO-TL] isro.gov.in/ISRO_EN/Chandrayaan3.html?timeline (orbits by date, 14 Jul–22 Sep).
- [ISRO-LOI] isro.gov.in Ch3_Lunar_Orbit_Insertion_Press_Release (1,835 s from 19:12 IST).
- [ISRO-CH27] Ch3_first_observation_ChaSTE_Vikram_Lander (27 Aug 2023); [ISRO-CH25] India_Bags_Credit_First-Ever_In-Situ_Measurement (Mar 2025; paper doi:10.1038/s43247-025-02114-6).
- [ISRO-HOP] Chandrayaan_3Hop_Experiment_Reveals (2026; ApJ doi:10.3847/1538-4357/ae5228).
- [ISRO-ILSA] Ch3_ILSA_Listens_Landing_Site (31 Aug 2023); [ISRO-LIBS] LIBSResults (Aug 2023); [ISRO-APXS] APXS_CH3.pdf (21 Aug 2024; Vadawale et al., Nature, doi:10.1038/s41586-024-07870-7).
- [ISRO-LRA] Chandrayaan-3_lander_Instrument; [NASA-LRA] NASA Science, "Laser instrument on NASA's LRO successfully pings Indian Moon lander" (Jan 2024); [PDS-LRA] NASA PDS context file chandrayaan-3_vikram.lra.
- [ISRO-PM] Ch3_Propulsion_Module_moved_from_Lunar_orbit_to_Earth_orbit (4 Dec 2023).
- [ISRO-BUR] ch3_Discovery_of_a_buried_crater_on_the_moon (30 Sep 2024).
- [ISRO CAD] ISRO images on Wikimedia Commons: "Chandrayaan-3 Lander.webp" (labelled), "Chandrayaan-3 Pragyan rover.png" (labelled), "… Integrated Module – Views", "… Propulsion Module – Views", "… Lander Module – Views" (GODL-India).
- [RAD25] Kumar et al. (ISRO URSC), "Powered Descent Trajectory Optimization of Chandrayaan-3 using Radau Collocation and Controllable Sets", arXiv:2511.03594.
- [RET26] Kumar, Chakrabarti, Rallapalli, Bharat Kumar, Kakula, "Real-Time Retargeting Using Controllability Boundary for Chandrayaan-3 Lunar Landing", arXiv:2605.29412 (Table I, throttle limits, fuel).
- [SWA23] Swarajya, "Explained: how Chandrayaan-3 lander will navigate through its final descent" (Aug 2023; ISRO briefing numbers 690 s, 358/61 m/s, 713.5 km, 175 s, 28.52 km).
- [SA23] Scientific American, "Chandrayaan-3 Makes Historic Touchdown on the Moon" (23 Aug 2023).
- [GCAT] J. McDowell, GCAT deepcat/auxcat/launch.tsv (updated 11 Dec 2026): D01125 PM, D01126 lander, D01127 rover; launch 2023-098.
- [LROC] LROC post 1314, "Chandrayaan-3 Landing Site" (NAC M1447750764LR, 27 Aug 2023).
- [NRSC23] Singh et al., J. Indian Soc. Remote Sens. 51, 1919–1922 (2023), doi:10.1007/s12524-023-01774-1 (halo, 2.06 t).
- [SHAPE24] SHAPE paper, arXiv:2412.07416 / JAST 76(4A) 2024.
- [EOP] eoPortal "Chandrayaan-3" (RAMBHA-LP, ILSA, rover speed; its hop numbers are wrong, §8.7).
- [WP] en.wikipedia "Chandrayaan-3"; [WP-PR] "Pragyan (Chandrayaan-3)" (read 13 Dec 2026).
- [BT23] Business Today 13 Jul 2023 (Ch-2 vs Ch-3 differences, Somanath on the central engine); [ENERGETICA23] energetica-india.net (panels on four sides; secondary).
- [ESA23] ESA, "India's Chandrayaan-3 successfully lands on the Moon" (ground-station support).
- [SCROLL23] Scroll.in / Business Standard 4 Sep 2023 quoting ISRO (hop, sleep 08:00 IST); [REU23] Reuters/Dawn 2–3 Sep 2023 (rover sleep, > 100 m).
- [BS23] Business Standard 17 Aug 2023 (separation 13:15–13:30 IST); [BS-0828] Business Standard 28 Aug 2023 (4 m crater).
- [HINDU23] The Hindu 27 Aug 2023 (ChaSTE graph reading; site between Manzinus C and Simpelius N); [DTE25] Down To Earth 2025 (night ~105 K); [HT24] Hindustan Times 24 Mar 2024 (IAU name).
- [TBS23] TBS News 2023, [WION23] WION 2023 (wheel emblems, why they did not print).
- [SKY] my computation: Skyfield 1.55 + DE440s, IAU 2009 lunar rotation (Archinal et al., Celest. Mech. Dyn. Astr. 109, 2011).
