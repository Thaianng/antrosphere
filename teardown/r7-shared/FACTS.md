# R-7 8K71PS (M1-1PS) + Sputnik 1 (PS-1): internal layout, propulsion, flight, pad

Facts for the R-7/Sputnik teardown page and its 60 s film. Exterior numbers are in `lib3d/craft/REFERENCES.md` §1 (Sputnik) and §3 (R-7 8K71PS) and are not repeated here, except in the corrections list (§0).

**Flags:** [S] sourced (key below) · [D] derived (arithmetic shown) · [E] estimate · [!] sources disagree (the choice is explained).

**Stations:** `z` = height in metres above the **core's nozzle exit plane** (the base plane of the whole stack; the RD-107 and RD-108 are the same height, 2.865 m, and their exits sit level to within a few cm in photos [E]). For a strap-on, `z'` = height above its own nozzle exit plane; z' ≈ z [E].

**Source key**
| Key | Source |
|---|---|
| RSW-LV | Zak, RussianSpaceWeb, "Sputnik launch vehicle" https://russianspaceweb.com/sputnik_lv.html |
| RSW-M | Zak, "Sputnik mission" (telemetry timeline) https://russianspaceweb.com/sputnik_mission.html |
| RSW-D | Zak, "Sputnik design" https://www.russianspaceweb.com/sputnik_design.html |
| RSW-P | Zak, "Sputnik preflight" https://russianspaceweb.com/sputnik_preflight.html · "Site 1" https://russianspaceweb.com/baikonur_r7_1.html |
| LPRE | lpre.de, "ЖРД РД-107 и РД-108 и их модификации" (Energomash data, Tables 1–6, start/stop cyclogram) https://www.lpre.de/energomash/RD-107/index.htm |
| SAR | "МБР Р-7" book transcription (structure, joints, separation, launch system, start stages) https://ser-sarajkin.narod2.ru/ALL_OUT/TiVOut10/BRR7/BRR7003.htm and …/BRR7004.htm |
| RUW-S | ru.wikipedia "Спутник-1" https://ru.wikipedia.org/wiki/Спутник-1 |
| RUW-SO | ru.wikipedia "Союз (ракета-носитель)" (block layout, same architecture) https://ru.wikipedia.org/wiki/Союз_(ракета-носитель) |
| RUW-R7 | ru.wikipedia "Р-7" https://ru.wikipedia.org/wiki/Р-7 |
| WP-S | en.wikipedia "Sputnik 1" https://en.wikipedia.org/wiki/Sputnik_1 |
| WP-LV | en.wikipedia "Sputnik (rocket)" https://en.wikipedia.org/wiki/Sputnik_(rocket) |
| WP-RD | en.wikipedia "RD-107" https://en.wikipedia.org/wiki/RD-107 |
| AX | Astronautix RD-107-8D74PS / RD-108-8D75PS http://www.astronautix.com/r/rd-107-8d74ps.html · …/rd-108-8d75ps.html |
| TSR | The Space Review, "Sputnik remembered" (2018) https://www.thespacereview.com/article/3341/1 |
| ZS | "Знание–сила" Sputnik history https://znaniya-sila.narod.ru/p_cosmos/pc_06.htm |
| EXO | exospace.ru "Первый в космосе" https://exospace.ru/sputnik/ |
| STU | Studopedia R-7 history (Soyuz-2-3 core-diameter remark) https://studopediaru.com/1_48876_raketa-r-.html |
| ROS | Roscosmos, "Гагаринский старт: от первого пуска…" https://www.russian.space/press-tsentr/novosti/gagarinskiy-start-ot-pervogo-puska-k-novym-zvezdam.html |
| NOV | novate.ru on the Tulpan pad https://novate.ru/blogs/311026/78311/ (search-snippet level) |
| WP-L | en.wikipedia "List of R-7 launches (1957–1959)" |
| SIM | Own model `teardown/r7-shared/r7_trajectory_sim.py` (§4) |

---

## 0. Corrections to REFERENCES.md §1 and §3

| Item in REFERENCES.md | Says | Better value | Why |
|---|---|---|---|
| §3 Block A length "without payload" | 28.0 | **26.0 m for 8K71PS** [S RSW-LV] | 28.0 m is the **ICBM** 8K71 core, which still had the top avionics section and the radio-control compartment. Both were removed for 8K71PS. Check: 8K71 is 28 m without warhead and 31.07 m with it (warhead ≈3.07 m), and 8K71PS is 26.0 m core + nose = 29.167 m, so the **PS nose is ≈3.17 m** [D]. The core's upper tank should **not** be shortened to make room for a 3 m cone; the cone sits on a 26.0 m core. |
| §3 Nose cone: "0.80 m vs ~3 m" conflict | open | **Both are right** [D][!] | The whole conical nose above the core top ring is ≈3.17 m tall [D above]. Inside it: (a) the PS-1 sphere under a small protective **cap cone ≈0.80 m tall** with a 48° included angle (WP-S, "aperture 48°") that is jettisoned at T+314.5 s; (b) beneath it, a **conical adapter ("переходный отсек") with a 46° cone angle** (TSR), inside which the four antennas lie folded back, held by **8 small latches** (TSR). Geometry check: a 0.80 m cone with a 24° half-angle has a base Ø of 0.71 m, just enough to cover the 0.58 m sphere. Continuing the same 23–24° half-angle down 3.17 m gives a base Ø of **2.7–2.8 m**, which matches the top of the core [D]. So model **one continuous cone ≈3.17 m tall, base Ø ≈2.75**, split at ≈0.80 m below the tip. Do not model a separate 3 m fairing. |
| §3 Strap-on length | 19.2 | **19.6 m for 8K71PS** [S RSW-LV table, 8K71PS column] | RSW gives 19.2 for 8K71 and 19.6 for 8K71PS. WP-LV's "1.92 m" is a typo. |
| §3 "Waist" | Ø ≈2.15 where the strap-ons nest; noses bear on the waist ring | The strap-on noses bear on the core's **widest** ring, not on a narrow waist [S SAR, RUW-SO] | SAR: "силовой пояс … в наиболее широкой части бака окислителя центрального блока" carries **4 ball sockets (шаровые пяты)**. The core is **narrow at the bottom** (Ø ≈2.05, STU; RSW snippet 2.15 [!]). It widens as a long gentle cone to **2.95 at the belt**, then narrows slightly above. The strap-ons' fat bases nest against the narrow lower core. See §1a. |
| §3 Main nozzle exit | ≈0.70 [E] | **0.720** gas-side exit, throat **0.1658** [S LPRE Table 3] | |
| §3 Vernier nozzle exit | 0.25–0.30 [E] | **0.310**, throat **0.0715** [S LPRE Table 4] | |
| §3 Flame pit | 45 × 250 × 100 [E, "not verified"] | 45 deep × 250 long × 100 wide [S ROS]. SAR: "almost 50 m" deep, a near-ellipse of **150 × 100 m**, widened on the launcher side [!] | Use Roscosmos for the excavation as dug. SAR probably describes the finished gas-duct bowl. |
| §3 Support scheme | trusses hold "the tops of the strap-ons (the waist)" | They hold the rocket **at the core's widest belt, through the strap-on noses** (the "силовой пояс"). Each truss carries an upper support sector, with a counterweight at its foot. | [S] SAR (BRR7004), NOV |
| §1 Antenna 3.9 m | flagged as an RSW typo | Keep **2.9 m**. ZS also prints 3.9, but RUW-S, WP-S and TSR give 2.9 [!] | NASM replica length 2.85 m only fits 2.9 m. |
| §1 Fan threshold | (none) | see §5c [!] | |

---

## 1. Station tables

### 1a. Core, Block A (z from the nozzle exit plane, length 26.0 m; whole stack 29.167 m)

Layout, top to bottom (RUW-SO and SAR; the Soyuz core keeps the 1957 arrangement): nose → instrument compartment → **LOX tank** (two shallow cones, base to base) → intertank → **kerosene tank** → **toroidal H₂O₂ tank and N₂ tank** → tail compartment → RD-108. **LOX is on top in the core and in the strap-ons** [S SAR, STU: "с баком окислителя в передней части"].

| Part | z bottom → top | Diameter | Flag / note |
|---|---|---|---|
| Nose cone: protective cap over PS-1 (jettisoned) | 28.37 → 29.167 | base ≈0.71 → tip | [D] §0. 0.80 m tall, 48° included angle [S WP-S]. |
| Nose cone: adapter with folded antennas, 8 latches | 26.0 → 28.37 | ≈2.75 → 0.71 | [D] 46° cone [S TSR] |
| PS-1 sphere centre | ≈28.45 | 0.580 | [E] seated in the cap, rear pole on the adapter's separation fitting |
| Instrument compartment (autonomous control: gyro horizon, gyro vertical, pendulums, programme mechanism, Tral telemetry transmitter, batteries) | ≈23.9 → 26.0 | ≈2.66 → 2.75 | [E] stations. Contents per SAR ("гироскопические и маятниковые приборы на корпусе приборного отсека"). The radio-control unit is absent on 8K71PS [S RSW-LV]. |
| LOX tank, upper shallow cone | ≈19.5 → 23.8 | 2.95 → ≈2.66 | [S] shape ("прямой и обратной слабо конических оболочек со сферическими днищами", SAR) · [E] stations. Volume [D] 26.6 m³. |
| **Load belt (силовой пояс)**: 4 ball sockets (шаровые пяты) for the strap-on noses, each with an anti-roll pin | **≈19.5** | **2.95** (widest point of the vehicle body) | [S] SAR. Station [E] = strap-on length 19.6 minus the ball-head depth. |
| LOX tank, lower shallow cone | ≈14.3 → 19.5 | ≈2.62 → 2.95 | [E]. Volume [D] 31.7 m³. Total LOX 58.3 m³ against the 56.7 m³ needed (64.7 t / 1,141 kg/m³) plus ≈3 % ullage. |
| Intertank (cylindrical; houses part of the control equipment) | ≈13.35 → 14.3 | ≈2.56–2.62 | [S] SAR for the existence and contents · [E] length |
| Kerosene tank (conventional shell, spherical domes) | ≈5.45 → 13.35 | ≈2.05 → 2.56 (continues the core's taper) | [E]. Volume [D] 33.7 m³ against the 32.7 m³ needed (27.1 t / 830 kg/m³) plus ullage. RUW-SO's Soyuz figures ("≤7.9 m long, ≤2 m Ø") cannot hold 27 t, so the 2 m figure is the tail diameter [!]. |
| Toroidal H₂O₂ tank + LN₂ tank | ≈3.65 → 5.45 | 2.05 | [S] SAR ("торовые баки с перекисью водорода и жидким азотом"); RUW-SO gives the H₂O₂ tank as **1.8 m long**, a load-bearing annular tank. Stations [E]. |
| Tail compartment | ≈0.9 → 3.65 | **2.05** | [S] RUW-SO: 2.75 m long, about 2 m Ø; STU: the lower core was 2,050 mm until Soyuz-2-3 · [E] stations |
| Lower attachment ties to the strap-ons (thrust-free tie rods with pyro-locks, пирозамки) | ≈3.0–4.0 | — | [S] SAR ("силовые тяги с пирозамками … нагрузки воспринимают незначительные") · [E] station |
| RD-108: turbopump (TNA) and gas generator on top of the engine frame | ≈2.2 → 2.87 | — | [E] |
| RD-108: 4 main chambers (heads) | ≈1.5 | each Ø 0.43 cylindrical section | [S] LPRE Ø · [E] station |
| RD-108: 4 vernier chambers, one on each side between the strap-ons, swinging in one plane, ±45° | exits ≈0.0–0.1 | exit Ø 0.310 | [S] LPRE, SAR |
| Main nozzle exits (4) | 0.0 | **Ø 0.720** | [S] LPRE |

Core profile for the modeller: Ø 2.05 cylinder from z 0.9 to 5.45, then a straight taper to **Ø 2.95 at z 19.5**, a slight taper to Ø 2.66 at z 23.8, then roughly cylindrical (≈2.66–2.75) to z 26.0, then the 3.17 m nose cone [E, volume-checked].

### 1b. Strap-on Blocks B, V, G, D (z' from its own nozzle exit plane, length 19.6 m)

Layout, top to bottom (RUW-SO, SAR): **support cone with a ball head at the tip** → **conical LOX tank** → short intertank → **kerosene tank** → toroidal **H₂O₂** and **LN₂** tanks → cylindrical tail compartment of "special shape" → RD-107. The fuel tanks are load-bearing [S STU].

| Part | z' bottom → top | Diameter | Flag / note |
|---|---|---|---|
| Ball head (шаровая опора) bearing in the core's socket; a pin stops roll | 19.3 → 19.6 | ball about Ø 0.25 [E] | [S] SAR · [E] size |
| Support cone (силовой конус), steep nose | ≈16.0 → 19.3 | ≈1.7 → 0.45 | [E] |
| Nose vent nozzle (opens at separation and blows the LOX-tank pressurant gas out sideways, pushing the nose away from the core) | ≈16.0–17.0, on the **inboard** side facing the core [E: it must push the nose outward] | Ø ≈0.10 [E] | [S] SAR, RUW-SO ("газ наддува бака окислителя выходил через сопло") |
| LOX tank (conical, with domes) | ≈8.4 → 15.9 | ≈2.50 → 1.95 | [E] solved from volume: 27.3 t / 1,141 = 23.9 m³ plus ullage = 24.9 m³ [D] |
| Intertank | ≈7.9 → 8.4 | ≈2.55 | [E] |
| Kerosene tank | ≈5.0 → 7.9 | 2.68 → ≈2.55 | [E] 11.0 t / 830 = 13.3 m³ plus ullage [D] |
| Toroidal H₂O₂ tank + LN₂ tank | ≈3.6 → 5.0 | 2.68 | [S] SAR, RUW-SO ("тороидальной конструкции в нижней части") · [E] stations |
| Tail compartment, cylindrical, "special shape" with fairings over the 2 verniers; heat-resistant shiny steel near the verniers | ≈0.8 → 3.6 | **2.68** | [S] SAR (steel skin), RUW-SO · [E] stations |
| Air rudder (one triangular vane on the outboard side, electric drive) | ≈0.8 → 2.8 at the root | span ≈1.1–1.4 beyond the skin | [S] RUW-SO (one rudder, electric drive) · [E] size: REFERENCES span method gives 1.37, the RUW-SO "max transverse size 3.82" gives 1.14 [!] |
| Lower attachment ties to the core (pyro-locks) | ≈3.0–4.0, inboard side | — | [S] SAR · [E] |
| RD-107: TNA + gas generator | ≈2.2 → 2.87 | — | [E] |
| RD-107: 4 fixed main chambers (2×2) + **2 verniers** in one plane, **±45°** | exits at 0.0 | main exit Ø 0.720, vernier exit Ø 0.310 | [S] LPRE, RUW (RD-107 "2 steering chambers, up to 45°, hydraulic drive") |

Strap-on profile for the modeller: Ø 2.68 cylinder z' 0.8 → 5.0, a gentle taper to **Ø ≈2.0 at z' 14.5** (REFERENCES' "gentle cone to about 14.5"), then a steeper cone to Ø ≈0.45 at z' 19.3, then the ball head [E, volume-checked: a thinner booster cannot hold 24.9 m³ of LOX above the fuel tank]. Centreline radius ≈2.45 from the vehicle axis (REFERENCES) [E].

### 1c. Pressurisation and turbine propellants

| Item | Value | Flag |
|---|---|---|
| Turbine drive | H₂O₂ decomposed on a solid catalyst in the gas generator: 830–833 K, 5.35 MPa, **8.8 kg/s** per engine. The exhaust leaves through a small nozzle (450 m/s, ≈7 kN). | [S] LPRE Tables 5/6 |
| H₂O₂ per strap-on | **≈1.1 t** = 8.8 kg/s × ≈128 s (≈12 s on the pad + 116 s flight). About 0.85 m³ at 1.3 t/m³. | [D] |
| H₂O₂ in the core | **≈2.7 t** (8.8 kg/s × ≈311 s), ≈2.0 m³ | [D] Assumes the same TNA flow; LPRE gives one TNA table for both engines. |
| Tank pressurisation | **Liquid nitrogen** pumped by a TNA auxiliary pump (1.75 kg/s at 3.82 MPa) through an evaporator (heated by the turbine gas), then into the tanks | [S] LPRE. RUW-R7 says "compressed nitrogen", meaning gaseous N₂ in the tanks [!]. The source is LN₂ in the toroid. |
| LN₂ per strap-on / core | ≈225 kg (0.28 m³) / ≈545 kg (0.67 m³) | [D] 1.75 kg/s × burn. 8D74PS carried about 15 % more nitrogen [S LPRE]. |
| SOB (synchronous tank-emptying system) | Trims the mixture ratio so that LOX and kerosene run out together (core). **Failed at T+16 s on M1-1PS.** | [S] RUW-R7, RSW-M |

---

## 2. Propulsion

### 2a. Engines (8D74/8D75 baseline; 8K71PS used 8D74PS/8D75PS with Isp 5 s / 6 s lower [S LPRE])

| Quantity | RD-107 (8D74), each strap-on | RD-108 (8D75), core | Flag |
|---|---|---|---|
| Thrust SL / vac (baseline) | **83 / 102 tf** (814 / 1,000 kN) | **76 / 96 tf** (745 / 941 kN) | [S] LPRE, WP-RD |
| Thrust SL / vac, **8K71PS as flown** | **80.9 / 99.4 tf** (793 / 975 kN) | **≈72–74 / 92–93 tf** (RSW 93.2 vac; "around 398 t" at liftoff minus 4 × 80.9 = 74 SL) | [S] RSW-LV, AX (793.2 kN SL) · [D]. WP-LV 970 kN core vac [!]. |
| Isp SL / vac (baseline) | 2,508 / 3,067 m/s (256 / 313 s) | 2,430 / 3,087 m/s (248 / 315 s) | [S] LPRE |
| Isp SL / vac, 8K71PS | **250 / 306–308 s** | **241 / 308–309 s** | [S] AX, WP-LV · [D] LPRE −5 / −6 s |
| Chamber pressure | **5.85 MPa** (60 kgf/cm²) | **5.1 MPa** (52 kgf/cm²) | [S] LPRE. AX: 60 / 53 bar. |
| Mixture ratio O/F | **2.47** | **2.39** | [S] LPRE |
| Main chambers | 4, fixed | 4, fixed | [S] |
| Verniers | 2, one plane, ±45° | 4, ±45° | [S] LPRE, SAR |
| Total flow (main + verniers) | 226 kg/s LOX + 91.4 kg/s kerosene = **317 kg/s** | ≈299 kg/s nominal [D, SIM mass balance] | [S] LPRE Table 5 |
| Dry / wet mass | 1,190 / 1,300 kg (AX 8D74PS: 1,155) | 1,278 / 1,402 kg (AX 8D75PS: 1,250) | [S] |
| Engine height / envelope | 2.865 / Ø 1.85 | 2.865 / Ø 1.95 | [S] |
| Rated burn | 140 s (8D74); 8D74PS dropped to intermediate stage 1 "on the 100th second" | ≈320 s (8D75); 8D75PS had no planned shutdown step and ran to depletion | [S] LPRE |

### 2b. Main chamber and vernier (same for both engines) [S LPRE Tables 3/4]

| Item | Main chamber | Vernier |
|---|---|---|
| Cylindrical section Ø | 430 mm | 180 mm |
| Throat Ø | **165.8 mm** | **71.5 mm** |
| Exit Ø | **720 mm** | **310 mm** |
| Area ratio | 18.86 | 18.8 |
| Contraction ratio | 6.73 | 6.34 |
| Volume to throat | 0.085 m³ | 0.0085 m³ |
| Flow, LOX + fuel | 52.2 + 20.8 = **73 kg/s** | 8.55 + 4.15 = **12.7 kg/s** |
| Chamber pressure / temperature | 5.85 MPa (5.1 in RD-108) / **3,520 K** | 5.4 MPa |
| Exit pressure | 0.039 MPa | — |
| Injectors | 277 bipropellant swirl injectors + 60 fuel-only on the outer ring, plus 1 at the centre | 163 single-propellant swirl (90 O, 37 F, 36 peripheral F) |
| Thrust vac (each) | 73 × 3,067 = **224 kN ≈ 22.8 tf** [D] | 12.7 × 3,070 = **39 kN ≈ 4.0 tf** [D] (SAR "2.5 t", an earlier design value [!]) |
| Check | RD-107 = 4 × 224 + 2 × 39 = 974 kN = **99.3 tf**, which matches RSW 99.4 tf [D] | |
| Chamber + nozzle length | ≈1.5 m (cylinder about 0.5 m, a bell about 0.83 m for an 80 % bell, plus the head) | ≈0.65 m | [D][E] No length found in any source. |

### 2c. Turbopump (TNA) [S LPRE Table 5]

| Item | Value |
|---|---|
| Layout | One TNA per engine: a 2-stage turbine, LOX and fuel centrifugal pumps on the main shaft, and H₂O₂ + LN₂ auxiliary pumps on a geared fast shaft |
| Speed | **8,300 rpm** main pumps · **18,100 rpm** H₂O₂ / LN₂ pumps |
| Turbine power | **3.827 MW (≈5,130 hp)**; inlet 833 K / 5.34 MPa, outlet 0.14 MPa, efficiency 0.57 |
| Pump outlet pressure | LOX 7.84 MPa · fuel 9.26 MPa · H₂O₂ 8.03 MPa · LN₂ 3.82 MPa |
| Pump efficiency | 0.67 LOX, 0.65 fuel |
| Dry mass | 237 kg |

### 2d. Masses, 8K71PS (M1-1PS) [S RSW-LV unless noted]

| Item | Value | Flag |
|---|---|---|
| Fuelled mass on the pad | 272.83 t | [S] |
| **Liftoff mass** | **267.13 t** (≈5.7 t burned on the pad during the ≈16 s start sequence and boil-off) | [S] / [D] |
| Stage I (4 strap-ons) at liftoff | 168.0 t, so **42.0 t each**; propellant 153.2 t (38.3 t each) | [S] |
| Strap-on dry | (168.0 − 153.2) / 4 = **3.7 t** each (WP-LV 3.4 t; RUW-SO Soyuz ≤3.75 t) | [D][!] |
| Strap-on propellant split | O/F 2.47 → **27.3 t LOX + 11.0 t kerosene** each | [D] |
| Stage II (core) | **99.1 t**, propellant 91.8 t, dry 7.5 t (WP-LV 7.495 t) | [S] |
| Core propellant split | O/F 2.39 → **64.7 t LOX + 27.1 t kerosene** | [D] |
| Core in orbit | **7.5 t** with PS-1 attached at cutoff; 375 kg of LOX left over | [S] RSW-M, WP-S |
| Total propellant | 253 t (153.2 + 91.8 = 245 plus ≈8 t H₂O₂ and N₂ [D]) | [S][D] |
| **Removed from the 8K71 ICBM** | warhead; measurement hardware; **the top avionics section with the vibration monitoring system**; warhead cables; **a large part of the flight control system, including the radio-control system**; some onboard batteries | [S] RSW-LV |
| Liftoff thrust | **≈398 tf (3.9 MN)** at full main stage (RSW; WP-LV 3,890 kN). At the moment of liftoff the strap-ons are still at intermediate stage 2 (≈85 %), so the actual thrust is ≈350 tf [D]. | [S][D] |
| Liftoff T/W | 350 / 267 = **1.3** at first motion, rising to 395 / 260 = **1.5** at T+7 s | [D] |

---

## 3. Launch sequence

### 3a. Start cyclogram (s from the start command, LPRE Table 2; T = flight time)

| Start-command time | T | Event | Flag |
|---|---|---|---|
| ≈ −15 min | | Service gantries lowered; Korolev, Voskresensky, Nosov and Ostashev go to the bunker; Korneev presses "Пуск" | [S] RSW-M |
| 0 | ≈ −16 | Start command. Automation on. **Pyrotechnic igniters (ПЗУ) fire in all 32 chambers at once**, one per chamber, inserted through the nozzles on wooden holders [E for the holders] | [S] LPRE, RUW-R7 |
| 1 | −15 | **Preliminary stage (предварительная)**: LOX valve cracks open (it hangs on a frangible bolt); propellant flows **by tank pressure and gravity**, with no pump | [S] LPRE, SAR |
| 2.5 | −13.5 | Fuel valve fully open. Each chamber burns as a small, smoky, orange-red torch. | [S] LPRE |
| 4.7 | −11.3 | N₂ purge stops | [S] |
| 9.5 → 10.5 | −6.5 → −5.5 | Chamber-pressure check. All pressure switches must hold for 1 s, otherwise the automation aborts. | [S] |
| 10.5 | −5.5 | **Intermediate stage 1 (RD-107)**: H₂O₂ to the gas generator; strap-on TNAs spin up to **≈73 % of main-stage thrust** | [S] LPRE, SAR (73 %) |
| ≈11 | −5 | LOX valve bolts sheared, main valves fully open | [S] |
| 15 | −1 | RD-107 pressure check | [S] |
| **16** | **0** | **RD-108 straight to main stage**; RD-107s to **intermediate stage 2 (≈85 %)**. Thrust passes the weight and the rocket lifts out of the supports: the **lift-off contact (контакт подъёма)** closes. | [S] LPRE, SAR |
| ≈17 | ≈+1 | The **4 Tulpan support trusses swing back by counterweight** as the strap-on noses rise out of their "pockets". RSW: they "fall back under gravity after about 17 seconds of engine burn". Model the rotation over ≈2–3 s [E]. | [S] RSW-P, NOV |
| 22 | **+6** | RD-107s to **main stage** ("через 6 секунд от контакта подъёма") | [S] LPRE |
| | +6.5 → +20 | M1-1PS only: **Block G's engine was late reaching rated thrust**. The rocket pitched about 1°, core verniers 2 and 4 swung up to 8°, the V and D verniers 17–18°, and the **air rudders 10°**. Back on course by T+18–20 s. | [S] RSW-M |

### 3b. Flight events (M1-1PS, 4 Oct 1957)

| T (s) | Event | Flag |
|---|---|---|
| 0 | Liftoff 22:28:34 Moscow time (19:28:34 UTC) | [S] RSW-M, WP-S. ZS prints 22:28:04 [!]; use :34. |
| ≈10 | Pitch programme starts (vertical rise until then) | [E] SIM |
| 16 | **SOB failure** → excess kerosene use; chamber pressure ≈4 % above nominal for the rest of the burn | [S] RSW-M, RUW-S |
| ≈59 | Max q ≈42 kPa at ≈11 km, Mach 1.6 | [E] SIM |
| ≈100–102 | 8D74PS strap-ons drop to intermediate stage 1 (≈73 %) | [S] LPRE ("100th second") · SIM calibrates 101.8 s |
| **116.38** | **Strap-on separation** (WP-S rounds to 116; RUW-SO Soyuz ≈118) | [S] RSW-M |
| 116.71 | Stage I main-engine shutdown command recorded (VOD) | [S] RSW-M |
| 280 / 285 | Vernier oscillation of 6.5–7.5 Hz (body bending), then 1.5–1.6 Hz (sloshing) | [S] RSW-M |
| **295.4** | **Core cutoff**, 1 s before the timer's 296.4 s, triggered by the AKT turbine-overspeed contact when the kerosene ran out | [S] RSW-M |
| 295.4 state | **228.6 km, 7,780 m/s (Earth-relative), path angle ≈0.35°** (WP-S: 223 km, 0° 24′ = 0.40°) | [S][!] |
| **314.5** | **Protective cone jettisoned and PS-1 released**, 19.9 s after cutoff (nominal 18–20 s). The transmitter switches on at separation. | [S] RSW-M, RUW-S |
| 325.44 | Corner reflectors deployed on the core | [S] RSW-M |
| ≈2 min of signal | Lt. V.G. Borisov at IP-1 hears the "beep-beep" until it goes out of range | [S] RSW-M |

**Separation mechanics (the "Korolev cross")** [S SAR, RUW-SO]: (1) the strap-ons are near depletion and throttled; (2) the **pyro-locks on the lower ties fire**; (3) the strap-ons' residual thrust acts off-centre and **swings their tails outward**; (4) as thrust falls, the **ball heads drop out of the sockets**, which opens the **nose vent nozzle**, and LOX-tank pressurant blows out and **kicks the nose away harder than the tail**; (5) the four blocks peel away and tumble outward, and the four expanding glows seen from the ground form the "крест Королёва". Booster impact range ≈350–450 km [E: SIM gives ≈515 km in vacuum from the sep state, and tumbling drag shortens it].

**PS-1 separation:** RSW-D and ZS only say the separation system "jettisoned the fairing and released the satellite" and that the sphere was **pushed off by a spring** (ZS) [S]. **No separation speed was found.** Use ≈1–2 m/s [E]. The antennas spring out to 35° from the axis once they leave the adapter's latches [S TSR, RSW-D].

### 3c. Orbit

| Item | Value | Flag |
|---|---|---|
| Initial orbit | **228 × 947 km** (RSW-M, RUW-S, EXO) / 223 × 950 (alt. in RSW-M, WP-S text) / **215 × 939** (WP-S infobox, later epoch) | [!] Use 228 × 947 for insertion. 215 × 939 is a later (decayed) set and the popular figure for on-screen text. |
| Inclination | **65.1°** (65° 6′) | [S] |
| Period | **96.2 min** (EXO 1 h 36 min 10 s) | [S] |
| Planned orbit | 223 × 1,450 km, 101.5 min | [S] RSW-P. The 1 s early cutoff (≈120 m/s at 12 g) explains most of the 500 km apogee shortfall [D]. |
| Inertial speed at insertion | 7.97 km/s [D], vis-viva for 228 × 947. The 7,780 m/s is Earth-relative: launch azimuth ≈37° gives ≈196 m/s of in-plane rotation. | [D] |
| PS-1 | 1,440 orbits; transmitter died **26 Oct 1957** (22 days); re-entry **4 Jan 1958** (92 days) | [S] |
| Core stage | **In orbit too** (26 m, 7.5 t), **882 orbits**, re-entered **2 Dec 1957**. It was the bright object people saw; the sphere itself was faint. | [S] RSW-M, WP-S · "bright object" [E: commonly reported] |

---

## 4. Flight model (`r7_trajectory_sim.py`)

### 4a. Model
* 2D point mass in the orbital plane, inertial frame, spherical Earth (R 6,371 km, μ 3.986e14). Earth rotation enters as the in-plane site speed **196 m/s** (azimuth 37.2° for 65.1° from 45.92° N), and the air co-rotates. US76 atmosphere.
* Strap-ons [S]: 42.0 t each at liftoff; F_vac 975 kN; F = F_vac − p·Aₑ with Aₑ = 4 × main + 2 × vernier exits = 1.78 m², giving **794 kN SL = 81.0 tf**. RSW gives 80.9, so the nozzle areas and the RSW thrusts agree [D]. Isp_vac 3,018 m/s (8D74 −5 s), so ṁ = 323 kg/s.
* Core [S/D]: 99.1 t at liftoff. ṁ 298.8 kg/s is chosen so that ×1.04 after T+16 s (SOB) the core is at **7.5 t at 295.4 s**. Isp_vac 3,028 m/s (8D75 −6 s), so F_vac 905 kN = 92.2 tf (RSW 93.2) and 709 kN SL.
* Strap-on throttle [S LPRE, E levels]: 80→85 % at T0, 100 % from T+6–7 s, **73 % from T+101.8 s** (calibrated; LPRE says "the 100th second") to separation at 116.38.
* Drag [E]: frontal area 29.4 m² (core + 4 strap-ons) and then 6.83 m²; Cd 0.30 subsonic, 0.55 at M 1.05, 0.38 at M 2, 0.25 at M 5.
* Pitch [E]: vertical to T+10 s; tilt θ = 65.38° × x^1.445 from vertical by separation; stage 2 linear-tangent law tan φ = tan φ_sep − 0.003921·(t − 116.38).
* **Calibrated to**: 228.6 km and 0.35° at 295.4 s, and an apogee of 947 km. Result: **228.7 km, 0.34°, 7,766 m/s Earth-relative (RSW 7,780), 7,969 m/s inertial, orbit 226 × 956 km, period 96.4 min** (published 228 × 947, 96.2 min). The calibration was run at dt 0.05 s; the table below uses dt 0.02 s, hence the 9 km apogee difference.
* Estimated: drag, pitch shape, the vertical-rise time, intermediate-stage thrust levels, the throttle-down time (fitted), and no H₂O₂ or N₂ mass loss (≈1–3 % of the flow).

### 4b. Key outputs
| Item | SIM | Flag |
|---|---|---|
| Thrust/weight at first motion | 1.19 (3,107 kN / 267 t). With the strap-ons at 80 % the rocket barely creeps: **≈30 m up and 13 m/s at T+5 s**, then 1.6 g from T+7 s. | [E] Matches the slow R-7/Soyuz rise in film. |
| Max q | **41.8 kPa at T+58.7 s, 11.0 km, 479 m/s (M 1.6)** | [E] |
| At strap-on sep (116.38 s) | **63 km, 41 km downrange, 2,018 m/s Earth-relative** (2,171 inertial), path angle 41°, strap-ons 5.96 t each (3.7 dry + ≈2.3 t unused) | [E]. Lighter than Soyuz (no upper stage), so higher and faster than Soyuz's ≈45 km. The 2.3 t residual means the 8D74PS did not burn its tanks dry [!]. |
| Core acceleration | 1.55 g just after sep → **12.6 g at cutoff** (941 kN on 7.5 t) | [D] from sourced thrust and end mass. High, but the 8K71PS core had no throttling, and the ICBM's 5.4 t warhead was replaced by an 84 kg sphere. No published g-figure was found to check it [!]. |
| Pitch at cutoff | Nose ≈14° below the local horizon (linear-tangent loft, killing the climb rate at high g) | [E] |
| Downrange at cutoff | ≈664 km (Earth-relative ground track) | [E] |

### 4c. Table every 5 s (Earth-relative speed V rel; path angle above local horizontal; accel = sensed thrust + drag, in g)

| t (s) | alt (km) | downrange (km) | V rel (m/s) | V inertial (m/s) | path angle (deg) | pitch from vert (deg) | mass (t) | thrust (kN) | accel (g) | q (kPa) | Mach |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | 0.0 | 0.0 | 0 | 196 | 90.0 | 0.0 | 267.1 | 3107 | 1.19 | 0.0 | 0.0 |
| 5 | 0.0 | -0.0 | 13 | 196 | 90.0 | 0.0 | 260.1 | 3306 | 1.30 | 0.1 | 0.0 |
| 10 | 0.1 | -0.0 | 37 | 199 | 90.0 | 0.0 | 252.5 | 3903 | 1.57 | 0.8 | 0.1 |
| 15 | 0.4 | 0.0 | 66 | 207 | 89.6 | 0.8 | 244.5 | 3930 | 1.63 | 2.6 | 0.2 |
| 20 | 0.8 | 0.0 | 99 | 222 | 88.6 | 2.1 | 236.5 | 4009 | 1.71 | 5.5 | 0.3 |
| 25 | 1.4 | 0.0 | 135 | 244 | 87.1 | 3.9 | 228.5 | 4066 | 1.77 | 9.8 | 0.4 |
| 30 | 2.2 | 0.1 | 175 | 273 | 85.3 | 5.8 | 220.5 | 4136 | 1.85 | 15.1 | 0.5 |
| 35 | 3.2 | 0.2 | 219 | 310 | 83.3 | 8.1 | 212.5 | 4218 | 1.93 | 21.4 | 0.7 |
| 40 | 4.4 | 0.3 | 267 | 355 | 81.1 | 10.5 | 204.5 | 4307 | 2.01 | 28.1 | 0.8 |
| 45 | 5.8 | 0.6 | 317 | 404 | 78.8 | 13.1 | 196.5 | 4401 | 2.02 | 34.0 | 1.0 |
| 50 | 7.5 | 1.0 | 370 | 458 | 76.4 | 15.9 | 188.5 | 4492 | 2.11 | 38.3 | 1.2 |
| 55 | 9.4 | 1.5 | 430 | 520 | 73.8 | 18.9 | 180.4 | 4578 | 2.26 | 41.1 | 1.4 |
| 60 | 11.6 | 2.2 | 498 | 591 | 71.2 | 22.0 | 172.4 | 4654 | 2.44 | 41.0 | 1.7 |
| 65 | 14.1 | 3.1 | 577 | 674 | 68.6 | 25.2 | 164.4 | 4715 | 2.66 | 37.0 | 2.0 |
| 70 | 17.0 | 4.3 | 668 | 769 | 65.9 | 28.6 | 156.4 | 4760 | 2.89 | 31.5 | 2.3 |
| 75 | 20.2 | 5.8 | 770 | 877 | 63.2 | 32.1 | 148.4 | 4792 | 3.13 | 25.2 | 2.6 |
| 80 | 23.9 | 7.8 | 886 | 998 | 60.5 | 35.7 | 140.4 | 4813 | 3.38 | 18.5 | 3.0 |
| 85 | 27.9 | 10.2 | 1015 | 1132 | 57.8 | 39.5 | 132.4 | 4826 | 3.63 | 12.8 | 3.4 |
| 90 | 32.5 | 13.2 | 1157 | 1280 | 55.0 | 43.3 | 124.3 | 4833 | 3.91 | 8.2 | 3.8 |
| 95 | 37.4 | 16.9 | 1315 | 1443 | 52.3 | 47.3 | 116.3 | 4837 | 4.21 | 4.9 | 4.2 |
| 100 | 42.9 | 21.2 | 1488 | 1623 | 49.5 | 51.3 | 108.3 | 4838 | 4.54 | 2.8 | 4.6 |
| 105 | 48.7 | 26.5 | 1651 | 1791 | 46.9 | 55.5 | 101.2 | 3787 | 3.80 | 1.6 | 5.0 |
| 110 | 54.9 | 32.4 | 1803 | 1949 | 44.4 | 59.8 | 95.0 | 3787 | 4.06 | 0.9 | 5.6 |
| 115 | 61.3 | 39.3 | 1969 | 2121 | 41.8 | 64.2 | 88.7 | 3787 | 4.35 | 0.5 | 6.3 |
| 120 | 67.9 | 46.8 | 2048 | 2203 | 39.9 | 66.1 | 62.0 | 941 | 1.55 | 0.2 | 6.8 |
| 125 | 74.5 | 54.8 | 2091 | 2250 | 38.4 | 67.0 | 60.5 | 941 | 1.59 | 0.1 | 7.2 |
| 130 | 80.9 | 63.0 | 2138 | 2300 | 36.9 | 68.0 | 58.9 | 941 | 1.63 | 0.0 | 7.6 |
| 135 | 87.3 | 71.7 | 2188 | 2353 | 35.5 | 68.9 | 57.3 | 941 | 1.67 | 0.0 | 8.0 |
| 140 | 93.6 | 80.6 | 2242 | 2409 | 34.0 | 69.9 | 55.8 | 941 | 1.72 | 0.0 | 8.2 |
| 145 | 99.9 | 90.0 | 2299 | 2469 | 32.6 | 70.9 | 54.2 | 941 | 1.77 | 0.0 | 8.4 |
| 150 | 106.0 | 99.7 | 2359 | 2532 | 31.2 | 71.9 | 52.7 | 941 | 1.82 | 0.0 | 8.6 |
| 155 | 112.1 | 109.8 | 2424 | 2598 | 29.9 | 72.9 | 51.1 | 941 | 1.88 | 0.0 | 8.8 |
| 160 | 118.1 | 120.4 | 2492 | 2669 | 28.5 | 74.0 | 49.6 | 941 | 1.94 | 0.0 | 9.1 |
| 165 | 124.0 | 131.3 | 2564 | 2743 | 27.2 | 75.0 | 48.0 | 941 | 2.00 | 0.0 | 9.4 |
| 170 | 129.8 | 142.7 | 2640 | 2821 | 26.0 | 76.1 | 46.5 | 941 | 2.06 | 0.0 | 9.6 |
| 175 | 135.6 | 154.6 | 2721 | 2903 | 24.7 | 77.1 | 44.9 | 941 | 2.14 | 0.0 | 9.9 |
| 180 | 141.2 | 166.9 | 2806 | 2990 | 23.5 | 78.2 | 43.4 | 941 | 2.21 | 0.0 | 10.2 |
| 185 | 146.7 | 179.8 | 2896 | 3082 | 22.3 | 79.3 | 41.8 | 941 | 2.30 | 0.0 | 10.6 |
| 190 | 152.2 | 193.1 | 2991 | 3178 | 21.2 | 80.4 | 40.3 | 941 | 2.38 | 0.0 | 10.9 |
| 195 | 157.5 | 207.0 | 3091 | 3280 | 20.0 | 81.5 | 38.7 | 941 | 2.48 | 0.0 | 11.3 |
| 200 | 162.8 | 221.5 | 3197 | 3388 | 18.9 | 82.6 | 37.1 | 941 | 2.58 | 0.0 | 11.7 |
| 205 | 167.9 | 236.5 | 3309 | 3501 | 17.8 | 83.7 | 35.6 | 941 | 2.70 | 0.0 | 12.1 |
| 210 | 172.9 | 252.2 | 3428 | 3621 | 16.8 | 84.8 | 34.0 | 941 | 2.82 | 0.0 | 12.5 |
| 215 | 177.8 | 268.5 | 3553 | 3747 | 15.8 | 85.9 | 32.5 | 941 | 2.95 | 0.0 | 13.0 |
| 220 | 182.6 | 285.5 | 3686 | 3881 | 14.7 | 87.0 | 30.9 | 941 | 3.10 | 0.0 | 13.5 |
| 225 | 187.2 | 303.2 | 3828 | 4024 | 13.7 | 88.1 | 29.4 | 941 | 3.27 | 0.0 | 14.0 |
| 230 | 191.7 | 321.6 | 3978 | 4175 | 12.8 | 89.3 | 27.8 | 941 | 3.45 | 0.0 | 14.5 |
| 235 | 196.0 | 340.8 | 4138 | 4336 | 11.8 | 90.4 | 26.3 | 941 | 3.65 | 0.0 | 15.1 |
| 240 | 200.1 | 360.9 | 4310 | 4508 | 10.9 | 91.5 | 24.7 | 941 | 3.88 | 0.0 | 15.7 |
| 245 | 204.1 | 381.9 | 4493 | 4692 | 9.9 | 92.6 | 23.2 | 941 | 4.14 | 0.0 | 16.4 |
| 250 | 207.8 | 403.8 | 4691 | 4891 | 9.0 | 93.8 | 21.6 | 941 | 4.44 | 0.0 | 17.1 |
| 255 | 211.4 | 426.8 | 4904 | 5105 | 8.1 | 94.9 | 20.1 | 941 | 4.78 | 0.0 | 17.9 |
| 260 | 214.7 | 450.9 | 5136 | 5337 | 7.2 | 96.0 | 18.5 | 941 | 5.19 | 0.0 | 18.7 |
| 265 | 217.8 | 476.1 | 5389 | 5590 | 6.2 | 97.1 | 16.9 | 941 | 5.66 | 0.0 | 19.7 |
| 270 | 220.6 | 502.7 | 5668 | 5869 | 5.3 | 98.2 | 15.4 | 941 | 6.23 | 0.0 | 20.7 |
| 275 | 223.0 | 530.7 | 5977 | 6179 | 4.4 | 99.3 | 13.8 | 941 | 6.93 | 0.0 | 21.8 |
| 280 | 225.1 | 560.4 | 6324 | 6526 | 3.5 | 100.4 | 12.3 | 941 | 7.81 | 0.0 | 23.1 |
| 285 | 226.8 | 591.8 | 6719 | 6921 | 2.5 | 101.5 | 10.7 | 941 | 8.94 | 0.0 | 24.5 |
| 290 | 228.0 | 625.3 | 7177 | 7379 | 1.5 | 102.5 | 9.2 | 941 | 10.45 | 0.0 | 26.2 |
| 295 | 228.6 | 661.2 | 7720 | 7923 | 0.4 | 103.6 | 7.6 | 941 | 12.58 | 0.0 | 28.2 |
| 300 | 228.9 | 698.7 | 7768 | 7971 | 0.4 | 104.7 | 7.5 | 0 | 0.00 | 0.0 | 28.3 |
| 305 | 229.1 | 736.2 | 7768 | 7971 | 0.4 | 105.7 | 7.5 | 0 | 0.00 | 0.0 | 28.3 |
| 310 | 229.4 | 773.7 | 7768 | 7971 | 0.4 | 106.7 | 7.5 | 0 | 0.00 | 0.0 | 28.3 |

A dense 0.5 s CSV for the page and film is in `teardown/r7-shared/r7_trajectory.csv` (`python r7_trajectory_sim.py --csv r7_trajectory.csv`).

---

## 5. Sputnik 1 (PS-1) interior

### 5a. Shell
| Item | Value | Flag |
|---|---|---|
| Body | 2 half-shells with **joint frames (стыковочные шпангоуты)**, **AMg6** aluminium-magnesium alloy, **2 mm** thick, hydro-pressed and polished, sphere Ø 0.580 | [S] RUW-S, RSW-D, RSW-P |
| Heat shield | A separate **hemispherical outer screen 1 mm thick over the front (upper) half-shell only**. It is not a second pressure shell. The "2 mm + inner shell" idea is wrong: there is **one 2 mm pressure shell**, plus a 1 mm screen in front. | [S] RUW-S ("прикрывалась полусферическим внешним экраном толщиной 1 мм"), RSW-D |
| Front vs rear | The front half-shell is **smaller** (the joint is slightly forward of the equator) | [S] TSR · [E] offset about 30–50 mm |
| Joint | **36 studs, M8**, rubber gasket (RSW: resin O-ring) | [S] RUW-S, ZS |
| Fill | Dry **nitrogen at 1.3 atm** (130 kPa). Leak-checked with a PTI-4 helium detector, welds X-rayed. | [S] RUW-S, RSW-P |
| Mass | **83.6 kg** | [S] |

### 5b. Inside (inner Ø ≈0.576)
| Item | Size / mass | Position [E unless noted] | Flag |
|---|---|---|---|
| **Power unit**: an octagonal "nut" holding **3 silver-zinc battery packs** (2 for the transmitter, 1 for the thermal control) | **450 × 270 mm** (across the flats × height), **51.0 kg** (≈60 % of the satellite) | Centred on the axis, filling the middle of the sphere; its 270 mm height runs along the axis | [S] TSR, WP-S, RUW-S |
| Battery cells | Filament battery **5 × SCD-70** (140 Ah, 7.5 V); anode battery **86 × SCD-18** (30 Ah, 130 V per RUW-S, 160 V per EXO [!]) | inside the octagon | [S] |
| **Transmitter D-200** (2 transmitters in one block) | **100 × 130 × 390 mm** on a shock mount, 3.5 kg; 1 W output each, ≈7 W input | In the **central hole of the octagon** along the axis, held by a bracket in the front half-shell (ZS) | [S] TSR, WP-S, RUW-S |
| Frequencies | **20.005 MHz** (15 m) and **40.002 MHz** (7.5 m), alternating. TSR prints 40.003 [!]. | | [S] |
| Pulses | **0.3 s**, so one frequency's pulse fills the other's pause, at about 2–3 per second | | [S] WP-S, EXO. RSW-D gives 0.4 s [!]. |
| **Fan + diffuser** | small axial fan, ≈Ø 80 mm [E] | **Rear half-shell**, blowing the nitrogen along the shell (RSW figure key items 9, 10) | [S] existence · [E] place |
| Fan control (DTK-34 dual thermal switch) | — | Front half, near the top of the transmitter | [S] RSW-D item 1 |
| Fan thresholds | **On above +30 °C**, off at +20–23 °C | | [S] RUW-S, RSW-D, TSR. WP-S gives 36 °C on and 20 °C off; ZS and EXO give 23 °C [!]. Use 30 / 20–23. |
| Control thermal + barometric switches | Change the **pulse length** if T > **50 °C** or < **0 °C**, or if pressure < **0.35 kgf/cm²** (the meteoroid-puncture alarm) | near the transmitter | [S] all sources |
| Remote (separation) switch | Powers the transmitter and thermal system at separation | Rear pole, on the interface with the adapter | [S] RSW-D item 11 |
| Sealed cable entrance, interface outlet, switch interface | — | Rear half-shell | [S] RSW-D items 4, 7, 8 |
| Fill valve | — | Rear half [E] | [S] RSW-D item 19 |
| Antennas | 2 V-dipoles, **2 × 2.4 m (VHF, 40 MHz)** and **2 × 2.9 m (HF, 20 MHz)**, crossed on the **front** half-shell. The two arms of each pair are **70° apart**, i.e. 35° from the axis, opened by springs. | 4 roots on the front hemisphere | [S] RUW-S ("уголковые вибраторные антенны … угол между плечами в паре 70°") |

### 5c. Mass breakdown [D/E]
| Item | kg | Flag |
|---|---|---|
| Power unit (batteries + housing) | 51.0 | [S] |
| Transmitter block | 3.5 | [S] |
| Pressure shell, 2 mm AMg6: 1.057 m² × 2 mm × 2,640 kg/m³ | 5.6 | [D] |
| Heat screen, 1 mm, front half | 1.4 | [D] |
| Joint frames + 36 studs + gasket | ≈4 | [E] |
| 4 antennas + hinge blocks + springs | ≈2.5 | [E] |
| Fan, switches, frame, brackets, cables, N₂ (≈0.2 kg) | ≈15.6 (balance) | [D] 83.6 − the rest |
| **Total** | **83.6** | [S] |

---

## 6. Launch site for the scene

| Item | Value | Flag |
|---|---|---|
| Place | Site 1 (Площадка № 1, later "Gagarin's Start"), NIIP-5 Tyuratam, **45°55′13″ N, 63°20′32″ E**. Built from 20 Jul 1955. First R-7 flew from it on 15 May 1957. | [S] RUW (Гагаринский старт) |
| Terrain | Flat, dry semi-desert **steppe** of clay and sand. Clay appears below 1.5–2 m. The Syr Darya runs a few km to the south. In October: dry grey-ochre grass, wormwood, saxaul scrub. | [S] for the clay (search snippet) · [E] vegetation |
| Local time | **5 Oct, 00:28:34** local (UTC+5; "already October 5 in Tyuratam") | [S] RSW-M |
| Sky | **Night.** Sun **48° below** the horizon. **Moon waxing gibbous, ≈81 % lit, ≈24° up in the SW (az ≈226°)**. | [D] own calculation (Meeus low-precision). Good for the film: the rocket flies **NE (az ≈37°)**, away from the Moon, so the Moon can backlight the plume from behind the camera side. |
| Weather | No source found; cold, clear autumn night [E]. Accounts describe "the rocket stood alone in the cold night" (search snippet). | [E] |
| Lighting | **No source found** for floodlights at the 1957 launch. Plausible: searchlights on the service trusses and around the platform until the gantries were lowered at T−15 min, then the rocket lit by ground lamps and the frost-white LOX tanks [E]. **Flag this as artistic.** Light up the steppe with the plume itself at liftoff. | [E] |
| Launch platform | Steel **40 × 40 m, three storeys**, 16 railway-bridge trusses, **≈600 t**, hung over the pit on **4 hollow concrete pylons** (SAR: "пролётное строение 600 т"). Its 3 floors held the propellant pumps, N₂ tanks, fire suppression and the movable service deck. It rotates for azimuth. | [S] RSW-P, SAR |
| Launch system | **8U0215 ("Tulpan")**, designed by V.P. Barmin (GSKB Spetsmash). **4 support trusses**, each with an **upper support sector and counterweights at its foot**. The rocket **hangs** by its load belt via the strap-on noses, over an inclined deflector. As it rises, the trusses leave their "pockets" and the counterweights throw them outward like opening petals. | [S] NOV, SAR, RSW-P |
| Service | **2 service trusses (8T0119)** rise from both sides and close around the rocket with access bridges; a **cable mast** and a **fuelling mast** are swung in | [S] RSW-P, SAR, search snippets |
| Erection | Rail transporter-erector from the MIK at Site 2 (rail completed 10 Oct 1956). Rolled out on the morning of 3 Oct 1957. | [S] RSW-P |
| Pit | 45 deep × 250 long × 100 wide; >1 million m³ dug; >30,000 m³ of concrete [S ROS + snippet]. SAR: ≈50 m, ellipse 150 × 100 [!]. One-sided: the gas goes away from the access roads. | [S][!] |
| Fuelling | Began 05:45 Moscow time on 4 Oct. LOX demand ≈400 t delivered for ≈170 t loaded on the early R-7. | [S] RSW-P, wikireading (SAR family) |

---

## 7. What to model (priority order)

| # | Part | Size to model | Station |
|---|---|---|---|
| 1 | **RD-107 × 4 + RD-108**: 4 main bells (exit Ø 0.720, throat Ø 0.166, length ≈1.5) per engine, the swinging verniers (exit Ø 0.310, ±45°), the TNA on top of the frame, the H₂O₂ gas generator and its small exhaust stub | engine envelope 2.865 tall, Ø 1.85 / 1.95 | z 0 → 2.87 |
| 2 | **Strap-on cutaway**: conical LOX tank on top, kerosene below, H₂O₂ + LN₂ toroids, tail with the triangular air rudder (±20° [E]; flew to 10°), the ball head at the tip, the nose vent nozzle | profile §1b | z' 0 → 19.6 |
| 3 | **Core cutaway**: the long LOX "double cone" with the **load belt + 4 ball sockets at Ø 2.95**, intertank, kerosene tank, toroids, tail Ø 2.05, lower tie rods with pyro-locks | profile §1a | z 0 → 26.0 |
| 4 | **Tulpan pad**: 4 counterweighted petal trusses gripping the strap-on noses at z ≈19.5, the 40 × 40 m platform, the pit and deflector, 2 service trusses, cable mast | §6 | — |
| 5 | **Nose**: 3.17 m cone in two parts (adapter with the antennas folded back under 8 latches, and the 0.80 m cap) | §0 | z 26.0 → 29.17 |
| 6 | **PS-1 cutaway**: 2 mm shell, 1 mm front screen, 36 studs, octagonal 450 × 270 power unit with the 100 × 130 × 390 transmitter in its hole, rear fan + diffuser, switches | §5 | — |
| 7 | **Separation rig**: the Korolev cross (lower ties fire, tails swing out, ball heads unseat, nose jets fire), core cutoff, cap off, sphere pushed off at ≈1–2 m/s, antennas spring to 35° | §3b | — |
| 8 | Instrument compartment (gyros, programme mechanism, Tral telemetry), corner reflectors on the core | §1a | z 23.9 → 26.0 |

**Open checks before the final render:** the strap-on profile against `Sputnik_8K71PS_grey.svg` (the diameter at z' 14.5 should be ≈2.0); the core taper (2.05 → 2.95 between z 5.5 and 19.5); the air-rudder size; and the nose split.

---

## 8. History (short)

| Item | Value | Flag |
|---|---|---|
| Chief designer | **S.P. Korolev**, OKB-1. Engines by **V.P. Glushko** (OKB-456), pad by **V.P. Barmin**, guidance by N.A. Pilyugin. | [S] |
| R-7 go-ahead | Decree of **20 May 1954**; draft design approved 20 Nov 1954 | [S] RUW-R7, STU |
| Object D slips | The heavy science satellite "Object D" (later Sputnik 3) fell behind (instruments, and the R-7's low Isp). In **Feb 1957 (decree of 15 Feb)** a "simplest satellite" PS was approved, to fly **after 1–2 successful R-7 flights**. | [S] WP-S, Object D article (search) |
| R-7 tests | 15 May 1957 M1-5: Block D fire, lost at T+98 s · 10–11 Jun M1-6: three scrubs · 12 Jul M1-7: short circuit, lost at T+32–33 s · **21 Aug 1957 M1-8: first ICBM to fly the full range (≈5,600–6,500 km to Kamchatka)**, dummy warhead **broke up on re-entry** · 7 Sep M1-9: success, warhead broke up again | [S] WP-L, RUW-S, RUW-R7 · [!] range 5,600 (wikireading) / 6,500 (RUW-R7) |
| Why PS-1 flew | The warhead heat-shield problem had to be redesigned before the next ICBM shots. That freed a rocket, and Korolev convinced the State Commission to use the next R-7 for PS-1. Launch moved from 7 Oct to 4 Oct (approved 2 Oct), partly over fears of a US satellite at an IGY meeting. | [S] WP-S, RSW-P, search snippet (Riabikov) |
| The rocket | M1-1PS, converted from ICBM serial **M1-10**. Fifth R-7 launch. | [S] search snippet (drewexmachina / WP), ZS |
| Aftermath | TASS announced the launch before the first orbit was complete. Korolev called Khrushchev about 90 min after launch, once the first full orbit was confirmed. PS-2 (Laika) followed on 3 Nov 1957 on M1-2PS. | [S] RSW-M, WP-S, WP-L |

### Con số lên màn hình (gợi ý, viết kiểu Việt)
1. **267 tấn**: khối lượng lúc cất cánh
2. **32 buồng đốt** cùng lúc (20 buồng chính + 12 buồng lái)
3. **≈ 400 tấn lực**: lực đẩy khi rời bệ
4. **116 giây**: 4 khối phụ tách ra, "chữ thập Korolev"
5. **295 giây**: tầng lõi tắt máy, sớm 1 giây vì hết dầu hỏa
6. **7,8 km/s**: tốc độ (so với mặt đất) khi vào quỹ đạo, tức gần 28.000 km/h
7. **83,6 kg**, **58 cm**: Sputnik 1, quả cầu nhôm 2 mm, nạp nitơ 1,3 atm
8. **96,2 phút** một vòng; quỹ đạo **228 × 947 km**, nghiêng **65,1°**
9. Bonus: **20,005 và 40,002 MHz**, "bíp… bíp" mỗi 0,3 giây; phát 22 ngày, bay 92 ngày (1.440 vòng)
