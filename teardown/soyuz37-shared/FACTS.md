# SOYUZ 37 (7K-T No. 53) + SALYUT 6 (DOS-5-1) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a secondary/search source and not confirmed in a primary one (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; the value is a modelling choice and must not appear on screen as a fact.
Abbreviations: BO = orbital module (бытовой отсек); SA = descent module (спускаемый аппарат); PAO = instrument-assembly module (приборно-агрегатный отсек); PkhO = Salyut transfer compartment (переходный отсек); RO = work compartment (рабочий отсек); AO = Salyut aft assembly compartment (агрегатный отсек), also the name of the **aft docking port**; PK = intermediate chamber (промежуточная камера); ODU = Salyut integrated propulsion (объединённая двигательная установка); EO-4 = Salyut 6 Principal Expedition 4; MSK = Moscow time.
**Time zones** [D]: in July 1980 Moscow = **UTC+3** (the USSR introduced summer time only on 1 Apr 1981; check: [KS] gives launch 21:33 MSK, all UTC sources 18:33). Hanoi = **UTC+7** (Vietnam unified on UTC+7 in June 1975) [E: not re-read in a primary source].
**Names on screen**: "Phạm Tuân" (with diacritics), "Viktor Gorbatko", "Salyut-6", "Soyuz-37". Callsigns: Soyuz 37 crew **"Terek"** (Терек), resident crew **"Dnepr"** (Днепр) [S] [KS].

## Sources (short keys)

| Key | Source |
| --- | --- |
| [KS] | V.A. Alekseev, A.A. Eremenko, A.V. Tkachev, *Космическое содружество* (Moscow, 1987), chapter "СССР – СРВ. В. Горбатко – Фам Туан «Союз-37»" — day-by-day account with the experiment programme (read in full): http://12apr.su/books/item/f00/s00/z0000041/st011.shtml |
| [MHH] | D.S.F. Portree, *Mir Hardware Heritage*, NASA RP-1357 (1995), §1.8 Soyuz Ferry, §2.7 Salyut 6 (PDF text read): https://ntrs.nasa.gov/api/citations/19950016829/downloads/19950016829.pdf |
| [SF37], [SF36] | Spacefacts mission pages Soyuz 37 / Soyuz 36 (read): https://spacefacts.de/mission/english/soyuz-37.htm , https://spacefacts.de/mission/english/soyuz-36.htm |
| [RU37], [RU36] | Russian Wikipedia "Союз-37", "Союз-36" (raw wikitext read; secondary): https://ru.wikipedia.org/wiki/Союз-37 , https://ru.wikipedia.org/wiki/Союз-36 |
| [RU-S6] | Russian Wikipedia "Салют-6" (raw wikitext read; cites RKK Energia page https://www.energia.ru/ru/history/salut/salut-6.html, which refused automated fetch): https://ru.wikipedia.org/wiki/Салют-6 |
| [RU-SU] | Russian Wikipedia "Союз-У" (raw wikitext; stage data cite NPO Energomash and Roscosmos): https://ru.wikipedia.org/wiki/Союз-У |
| [AX] | Encyclopedia Astronautica pages Soyuz 7K-T, 7K-T BO / SA / PAO, Soyuz 37, Salyut 6, KTDU-35, KRD-79 (read; secondary, some known errors): http://www.astronautix.com/s/soyuz7k-t.html etc. |
| [BR] | R. Braeunig, "Space Stations – Salyut" (read; secondary): http://www.braeunig.us/space/specs/salyut.htm |
| [RC] | ruscosmos.narod.ru "Орбитальные космические станции «Алмаз» и «Салют»" (read; secondary, quotes Feoktistov; Salyut 7 cutaway legend): http://ruscosmos.narod.ru/KA/glavnaia/SALUT/okssalut.htm |
| [OF] | Orbital Focus, Salyut 6 Expedition 4 diary (read; secondary, mixes up craft names in places): https://orbitalfocus.uk/Diaries/StationsDOS/Salyut6Ex4.php |
| [RSW-L] | RussianSpaceWeb "Here is how Soyuz returns to Earth" (read; describes **modern** Soyuz, used only as analogue): https://www.russianspaceweb.com/soyuz-landing.html |
| [RDS] | rdataspace "Salyut 6 tech" (read; secondary, follows Harland 2005): https://rdataspace.github.io/stations_salyut/salyut-tech-6 |
| [BNA] | Báo Nghệ An (English), "Historic space flight of astronauts Gorbatko and Pham Tuan" (read; secondary): https://baonghean.vn/en/print/10138143.html |
| [WIKI37] | English Wikipedia "Soyuz 37" (read; secondary) |
| Not reached | RKK Energia history pages (blocked); OTA 1983 "Salyut: Soviet Steps Toward Permanent Human Presence in Space" (Cloudflare/empty PDF); NSSDC catalog. No Energia factory drawing of 7K-T or DOS-5 with dimensions was found. |

## 0. Geometry frame and build sheet

### 0a. Axes (MODEL convention; Soviet body axes not used on screen)

- **Common stack axis = +X**, pointing **forward** (Salyut: from the aft port toward the forward transfer compartment; Soyuz: from the PAO engine toward the BO docking probe). Docked at the **aft port**, Soyuz 37 points its +X *opposite* to Salyut's +X (nose into the station).
- **+Z = "up"** = the side carrying Salyut's **top solar array**; **−Z = "down"** = the side where the BST-1M instrument compartment opens to space [S] [MHH]: "no fourth array opposite the array on top because it would have interfered with the instruments projecting from the conical scientific instrument compartment, which opened to space on that side (the bottom)". **±Y** = the two side arrays.
- For the three.js scene: three.js +Y = Salyut +Z (up), three.js +X = Salyut +X (forward), three.js +Z = Salyut −Y (right-handed check [D]: X3 × Y3 = Xs × Zs = −Ys = Z3 ✓).
- In the film the complex flies in **gravity-gradient or orbital attitude** with the long axis along the local vertical or along track; MHH notes that in gravity-gradient mode Salyut 6 "pointed the aft end of the Soyuz 37 spacecraft toward the Earth" (Sept 1980, after the port swap) [S]. For the 24–31 July visit use orbital attitude, −Z toward Earth during Biosfera-V photography (MODEL).

### 0b. Soyuz 7K-T (Soyuz Ferry), build sheet (stack from aft to forward)

| Part | Value | Tag / source |
| --- | --- | --- |
| Overall length | **≈7.5 m** ("about 7.5 m" [MHH]); **7.48 m** [AX] | [S] |
| Max diameter | **2.72 m** (aft skirt of the PAO) | [S] [MHH] |
| Habitable modules diameter | **2.2 m** | [S] [MHH] |
| Habitable volume | **[!]** 9.5 m³ [MHH]; 11.0 m³ [AX] (BO 5.0 + SA 3.5 + ?). Use **≈10 m³**, do not caption | [S] |
| Crew | **2**, in Sokol suits (post-Soyuz 11 redesign) | [S] [MHH], [AX] |
| Launch mass | **6,800 kg** (Soyuz 37 = 7K-T s/n 53) | [S] [AX], [RU37], [WIKI37] |
| **PAO** (x = 0 → 2.26 m) | height **2.26 m**, body diameter **2.15 m**, skirt flaring to **2.72 m**; mass 2,700 kg (2,200 dry) | [S] [AX]; skirt [MHH] |
| PAO layout | unpressurised **transfer frame** next to the SA (attitude engines, tanks, small radiator, command radio), pressurised **instrument container**, aft **propulsion bay**; the **large hull-mounted radiator** gives the "ribbed" look; ring antenna structure around the forward end of the service module | [S] [MHH] |
| Main engine | **KTDU-35**: main + backup engine, **≈400 kgf (4.09 kN + 4.03 kN)**, nitric acid/UDMH; backup fires only once at full power | [S] [MHH], [AX] |
| Attitude thrusters | **14 × 10 kgf** docking/orientation + **8 × 1 kgf** orientation (separate propellant from the main engine) | [S] [MHH]; [AX] lists 14 × 98 N + 4 × 98 N + 8 × 10 N + 4 × 10 N [!] |
| **Power: no solar panels** | **chemical batteries only** ("deletion of solar arrays, addition of batteries"; restricted the ferry to **2 days** of autonomous flight; recharged by the station while docked) | [S] [MHH], [AX] |
| Whip antennas | moved from the solar-array edges to the **sides of the service module** | [S] [MHH] |
| **SA** (x = 2.26 → 4.50 m) | height **2.24 m**, max diameter **2.17 m** (heat shield); mass **2,850 kg**; "headlight" bell shape | [S] [AX] |
| SA windows | **3 windows**; the **central one carries the Vzor** optical orientation device, which also served as a **periscope** during rendezvous and docking | [S] [MHH] |
| Vzor | central view + **8 ports in a ring**; all 8 lit when the craft is level with the horizon; lines on the scope aligned with the ground track for retrofire orientation | [S] [AX] |
| SA descent thrusters | **6 × 15 kgf** (attitude during entry) | [S] [MHH] |
| SA lift | L/D **0.2–0.3**; nominal entry load **3–4 g**; at 12 km the speed is down to **240 m/s** | [S] [MHH] |
| Parachutes | **two separate covered containers** (main + backup) on the SA side; "landing solid rocket motors" | [S] [MHH] |
| Parachute areas | main **1,000 m²**, backup ~half (≈570 m²), drogue 24 m² — **modern Soyuz values** | [E] [RSW-L] (analogue; 7K-T canopies not found) |
| Soft-landing motors | solid motors under the **jettisoned bottom heat shield**, fired by a **gamma-ray altimeter** at ≈1 m, touchdown ≈1.5–2 m/s; modern Soyuz has **6**; 7K-T count not found, MODEL **4** | [E] [RSW-L]; MODEL |
| **BO** (x = 4.50 → 7.48 m) | **2.26 m** diameter, **2.98 m** long incl. docking collar **0.22 m** and probe **0.50 m** → body ≈ **2.26 m** long, i.e. nearly spherical [D: 2.98 − 0.22 − 0.50]; mass 1,350 kg; habitable 5.0 m³; **4 windows**; carries most of the cargo | [S] [AX]; cargo [MHH] |
| Docking system | **probe-and-drogue with internal transfer tunnel** (crew transfer without EVA); lightweight male unit with roller-type probe on the BO; base/ring diameter **1.35 m** | [S] [AX] (secondary); internal transfer [S] [RU-wiki "Союз 7К-Т"] |
| **Igla** | automatic rendezvous radio system: active from ≈25 km; both craft keep their Igla antennas in line of sight; automatic phase ends at **200–300 m**, then docking phase (automatic up to contact or manual) | [S] [MHH] |
| Igla antennas | "lightweight antennae, single-dish tower" on the BO | [S] [AX] (secondary). Positions MODEL: one gimballed dish on a short mast on the BO, two small whips forward of the probe |
| Headlight | Soyuz 37 had a **powerful floodlight**, switched on ≈**2 km** from the station for the night docking | [S] [KS] |
| Ground power while docked | Soyuz systems run on station power via plugs in the docking collars; an air duct (rubberised sleeve) ventilates the docked Soyuz | [S] [MHH] |

**Colours / materials** (all **[E]**, from photos, not a spec): BO and SA covered in **green-grey (khaki) screen-vacuum insulation**; SA heat shield dark brown/charred base; PAO radiator **white with ribbed tubes**; PAO skirt light grey; Igla dish white. Do **not** add solar panels (the 1981 Moscow display model wrongly showed them [S] [AX Salyut 6 caption]).

### 0c. Salyut 6 (DOS-5-1, 17K No. 125), build sheet

| Part | Value | Tag / source |
| --- | --- | --- |
| Overall length | **[!]** **14.4 m** [RU-S6], [BR], [AX]; 15.8 m [MHH] (same figure it gives for Salyut 1). **Use 14.4 m** (hull incl. docking units) | [S] |
| Max diameter | **4.15 m** | [S] [MHH], [RU-S6], [BR] |
| Habitable volume | **90 m³** | [S] [MHH], [RU-S6] |
| Mass at launch | **19,824 kg** (unfuelled 18,624 kg [AX]) | [S] [MHH], [RU-S6] |
| Launch | **29 Sep 1977, 06:50:00 UTC**, Proton-K; deorbited **29 Jul 1982** | [S] [RU-S6] |
| Docking ports | **2**: forward on the transfer compartment, **aft port** (new on Salyut 6) with **Igla**, reached from the large work compartment through a small **intermediate compartment**; the aft collar has **propellant/pressurant transfer ports** for Progress | [S] [MHH] |
| **PkhO transfer compartment** (x = 11.4 → 14.4) | **2.0 m** diameter (cone + short cylinder), **3.0 m** long including the docking unit; access tunnel with an inner bulkhead, **side EVA hatch**, two EVA suits, **7 portholes** (some with star/orientation sensors) | [S] [BR], [RC] (Feoktistov, Salyut 1 description; same layout) |
| **RO small section** (x = 7.9 → 11.4) | **2.9 m** diameter, **[!] 3.5 m** [BR] vs 3.8 m [web search snippet for DOS-1]. Use 3.5 m. Central control post with 2 seats at its forward end | [S] [BR], [RC] |
| RO conical transition (x = 6.7 → 7.9) | **1.2 m** long, 2.9 → 4.15 m | [S] [BR] |
| **RO large section + AO** (x = 0.7 → 6.7) | **4.15 m** diameter, **≈6 m** long: "Large-diameter compartment longer than the one on Salyut 1 and Salyut 4 (6 m vs 4.1 m)" [MHH]; the AO is flush with it (Braeunig: the aft section "widened to the same 4.15 m diameter") | [S] [MHH], [BR]; split RO/AO MODEL: RO large 2.7 m + AO 3.3 m |
| Length check | 3.0 + 3.5 + 1.2 + 6.0 = **13.7 m**; + aft docking unit ≈0.7 m = **14.4 m** ✓ | [D] |
| **PK intermediate chamber** + aft port | small pressurised chamber inside the AO on the axis; aft docking unit protrudes ≈0.7 m behind the AO bulkhead (x = 0 → 0.7) | [S] existence [MHH], [RU-S6]; sizes MODEL (chamber Ø ≈1.3 m, length ≈1.5 m) |
| Science compartment | **conical housing** inside the large RO dominating that compartment; holds the **BST-1M** telescope; opens to space on the **bottom (−Z)** side | [S] [MHH] |
| **BST-1M** | **1.5 m** mirror, cooled receivers (~4 K reported), UV 0.2–0.36 µm, IR 60–130 µm, submillimetre 300–1000 µm | [S] [RU-S6], [MHH]; 4 K [E] [RDS] |
| BST-1M external | MODEL: circular cover **Ø ≈1.7 m** on −Z, centred x ≈ 4.5 m, opening outward on a hinge |
| **MKF-6M** | Carl Zeiss Jena multispectral camera, **6 bands**, frame **165 × 220 km**, ≈**20 m** resolution | [S] [MHH] ("East German multispectral camera"); numbers [E] [RDS] |
| **KATE-140** | topographic camera, **140 mm** lens, film up to **120 m × 190 mm**, frame ≈**200,000 km²**, swath ≈**450 km** | [S] [KS] |
| Furnaces | **Kristall** and **Splav-01** materials-processing furnaces; could not run together (each a heavy power load); EO-4 ran melts of **120 h and 60 h** | [S] [MHH] (Ryumin diary). Location MODEL: Kristall in the large RO on the floor near the aft hatch |
| Windows | **≈20 portholes** | [E] [RDS], [BR] |
| Solar arrays | **3** steerable arrays: one on each side (±Y) and **one on top (+Z)**; motors and Sun sensors for automatic Sun tracking; **communications antennas on the array ends**; power and RF pass through rotating joints at the array roots | [S] [MHH] |
| Array position | on the **forward (small-diameter) section** of the work compartment | [E] [BR] ("To the outside of the first section were attached three solar panels, two horizontal and one vertical") |
| Array span / area | span **17 m** [S] [MHH], [RU-S6]; area **[!] 51 m²** [MHH], 60 m² [RU-S6], [BR]. Use "17 m" on screen, no area |
| Array sizes | each wing ≈ (17 − 2.9)/2 = **7.05 m** long from the hull [D]; width (51…60)/3/7.05 ≈ **2.4–2.8 m** [D]. **MODEL: 7.0 × 2.6 m per wing**, root at x ≈ 10.0 m, wing rotates about its own long axis |
| Power | **4–5 kW** [MHH]; "peak 4 kW over 51 m²" [WIKI via search, E]; 2 kW average [BR], [AX] | [!] |
| ODU propulsion | attitude + main engines share one N₂O₄/UDMH supply (refillable from Progress); **2 main engines × 300 kgf (2.94 kN)**, on either side of the aft port; **32 attitude thrusters × 14 kgf** [MHH] ([AX]/[BR]: 14 × 98 N + 18 × 9.8 N [!]); Isp 305 s, propellant ≈1,200 kg [BR] [E] | [S] [MHH] |
| **Correction to the brief** | Salyut 6's main engines are **not KTDU-35** (that is the Soyuz 7K-T engine, [AX] KTDU-35 page lists Soyuz and Salyut 4). Salyut 6/7/Mir engine = Isaev **S5.79 / "KRD-79"**, 3.09 kN, 0.55 m tall [E] [AX] |
| Engines MODEL | two nozzles at ±Y, 1.2 m off axis, on the aft bulkhead; attitude thruster clusters in 4 groups around the AO rim |

**Colours / materials** ([E], photos): hull covered by **light grey-green insulation blankets** with darker ribs; radiator strips on the large section; arrays dark blue cells, grey backs, white tip antennas; docking units bare metal.

### 0d. The complex during the visit (24–31 Jul 1980)

**Soyuz 36** at the **forward** port (moved there on 4 Jun 1980 by rotating Salyut 6 [S] [MHH], [RU36]: undocked from AO 16:39 UTC, redocked at PkhO 18:09 UTC), **Salyut 6** in the middle, **Soyuz 37** at the **aft** port. Length ≈ 7.48 + 14.4 + 7.48 = **≈29.4 m** (probe/drogue overlap ignored) [D]. Mass ≈ 19.8 + 6.8 + 6.8 = **≈33 t** [D] (station propellant state unknown).

### 0e. Soyuz-U launcher (brief)

| Item | Value | Source |
| --- | --- | --- |
| Vehicle | **Soyuz-U (11A511U)**, No. P15000-238 | [S] [RU-SU]; serial [S] [SF37] |
| Pad | **Baikonur Site 1** ("Gagarin's Start") | [S] [SF37], [RU37], [AX] |
| Height | **47.3–51.1 m** depending on payload; with Soyuz 7K-T + escape tower MODEL **≈49.5 m** | [S] range [RU-SU] |
| Width over boosters | **10.3 m**; core 2.95 m [E] | [S] [RU-SU] |
| Lift-off mass | **308–313 t** | [S] [RU-SU] |
| Stage 1 | **4 boosters (Blocks B, V, G, D)**, one **RD-117** each, **83 tf**, Isp 256 s, burn **118 s** | [S] [RU-SU] |
| Stage 2 | core **Block A**, **RD-118**, 76 tf, Isp 248 s, burn **280–290 s** | [S] [RU-SU] |
| Stage 3 | **Block I**, **RD-0110**, 30.4 tf, Isp 326 s, burn **240 s** | [S] [RU-SU] |
| Propellants | kerosene / liquid oxygen | [S] [RU-SU] |

## 1. Masses (summary)

| Item | Value | Source |
| --- | --- | --- |
| Soyuz 37 launch mass | **6,800 kg** | [S] [AX], [RU37] |
| Module masses | BO 1,350 + SA 2,850 + PAO 2,700 = **6,900 kg** [D] vs 6,800 total **[!]** (Astronautix module masses are generic) | [D] |
| SA with crew | crew allowance 255 kg; return cargo **20–45 kg** besides the crew | [S] [AX] |
| Salyut 6 | **19,824 kg** at launch | [S] [MHH] |

## 2. Intercosmos context

- Intercosmos = the Soviet-bloc space cooperation programme; from 1978 guest cosmonauts flew one-week "visiting expeditions" to Salyut 6, usually **trading their fresh Soyuz** for the one already docked, so the resident crew always had a new return craft [S] [MHH].
- Soyuz 37 carried the **sixth international crew** [S] [KS], [AX] (after Czechoslovakia, Poland, GDR, Bulgaria, Hungary [E: order from general knowledge, not re-read]; followed by Cuba Soyuz 38, Mongolia Soyuz 39, Romania Soyuz 40 [S] [AX]).
- **Phạm Tuân: first Vietnamese and first Asian in space** [S] [WIKI37], [KS] ("Первый представитель стран азиатского континента").
- Backup crew: **Valery Bykovsky + Bùi Thanh Liêm** [S] [KS], [SF37].
- Phạm Tuân: born **14 Feb 1947**, Quốc Tuấn, Kiến Xương, **Thái Bình** [S] [KS], [RU-wiki Фам Туан]; age at launch **33** [D]. Selected **April 1979** [S] [KS]. Rank: lieutenant colonel (подполковник) [S] [KS].
- Viktor Gorbatko: born **3 Dec 1934** [S] [KS]; age **45** [D]; third flight (Soyuz 7 1969, Soyuz 24 1977) [S] [KS].
- **[!] Sensitive**: [KS] (Soviet 1987) says Phạm Tuân shot down a B-52 in Dec 1972; [RU-wiki] describes an unsuccessful sortie on 18 Dec 1972; US loss records attribute B-52 losses to SAMs [E]. Not needed for this film: **leave it out**.

## 3. Mission timeline

| UTC | MSK (UTC+3) | Hanoi (UTC+7) | Event | Source |
| --- | --- | --- | --- | --- |
| 23 Jul 1980 **18:33:03** (18:33:02.867) | **21:33** | **24 Jul 01:33** | Lift-off, Soyuz-U, Baikonur Site 1 | [S] [SF37], [KS] (21:33 MSK), [WIKI37]; [RU37] 18:33:00 |
| 23 Jul | | | Initial orbit **197.8 × 293.1 km**, i = 51.6°, P = 89.12 min | [S] [SF37], [RU37] |
| 24 Jul **20:02** | **23:02** | **25 Jul 03:02** | **Docking at Salyut 6 aft port (AO)**, at night; floodlight on at ~2 km; one-day solo flight before docking | [S] [KS], [SF37], [RU37], [OF] |
| 24 Jul **23:15** | 25 Jul **02:15** | 25 Jul **06:15** | Hatch opened; Phạm Tuân floats in first, then Gorbatko | [S] [KS] (02:15 MSK) → [D] |
| 25 Jul | | | Soyuz 37 put in storage mode on station power; "Azola" begins (first experiment) | [S] [KS] |
| 26 Jul | | | Seat liners, documents and personal gear moved from **Soyuz 37 into Soyuz 36** | [S] [KS] |
| 26–30 Jul | | | Experiment programme (§4) | [S] [KS] |
| 31 Jul **11:55** | **14:55** | **18:55** | **Soyuz 36** (forward port) undocks with Gorbatko + Phạm Tuân | [S] [SF37], [SF36], [RU36], [OF] |
| 31 Jul **15:15:03** | **18:15** | **22:15** | **Landing** in the Soyuz 36 SA, **180 km SE of Dzhezkazgan** (Kazakh SSR) | [S] [SF37], [KS] (18:15 MSK), [AX]; **[!]** [SF36] says 140 km SE (copied from the Soyuz 35 landing); use **180 km** |
| — | | | Crew duration **7 d 20 h 42 min**, **124 orbits** | [S] [SF37], [RU37]. **[!]** Vietnamese press "142 vòng" [BNA] is a digit swap: 188.7 h / 1.52 h ≈ 124 [D] |
| 1 Aug **16:43 → 18:20** | 19:43 → 21:20 | 23:43 → 2 Aug 01:20 | **Port swap**: Popov + Ryumin undock Soyuz 37 from AO, Salyut 6 turns **180°**, Soyuz 37 redocks at the **forward** port, **97 min** [D: 16:43 → 18:20] | [S] [RU37], [OF], [MHH] ("repositioned by rotating Salyut 6, freeing the aft port for Soyuz 38") |
| 11 Oct 1980 06:32 → 09:49:57 | | | Popov + Ryumin undock and land in **Soyuz 37**, 180 km SE of Dzhezkazgan; Soyuz 37 craft flew **79 d 15 h 17 min** | [S] [SF37], [RU37] |

Landing coordinates: **not found** (only "180 km SE of Dzhezkazgan"). MODEL: ≈47.0° N, 68.9° E (a point ~180 km SE of Dzhezkazgan 47.8° N 67.7° E [E]); never caption coordinates.

**Orbit of Salyut 6 at the time**: **336 × 351 km** at the 24 Jul docking [E] [OF]; [RU37] lists the docked orbit as **345 × 358.2 km, 91.38 min**, i = 51.64° [S]. **[!]** Use "≈350 km, 51.6°, ~91 min".

**Docking sequence (generic Soyuz Ferry, [S] [MHH])**: launch as the station passes over Baikonur; insertion 190–200 × 250–270 km about **10,000 km behind** the station; up to 4 correction burns; **Igla** automatic rendezvous from 25 km; automatic phase ends at **200–300 m**; final approach automatic or manual to contact. Derived: launch → docking **25 h 29 min** [D: 23 Jul 18:33 → 24 Jul 20:02].

**Return sequence (generic, [E] [RSW-L], modern Soyuz analogue)**: retro-burn ≈3–5 min; BO and PAO separate at ≈140 km and burn up; entry ≈100 km; chute container cover off at ≈10.5 km; drogue then main chute; heat shield off at ≈5.5 km; soft-landing motors at ≈0.8 m. [SF37] adds "deorbit burn lasted 188 s" and "slowed to 230 m/s" [E] (Spacefacts generic text).

## 4. The Vietnamese experiment programme (names verified)

**Total**: "30 experiments" [S] [MHH], [SF37], [WIKI37]. Three areas: **observing Vietnam from space**, **life sciences** (incl. azolla), **materials processing** [S] [MHH]. Prepared by the USSR (IKI, Priroda centre), the SRV (Centre for Space Research, Institute of Physics, National Centre for Scientific Research) and GDR institutes [S] [KS].

| Experiment (as named in [KS]) | What | Source |
| --- | --- | --- |
| **«Азола» / Azolla** (both spellings in sources; [KS] and [RU37] use «Азола») | **Azolla pinnata** water fern + its nitrogen-fixing cyanobacterium *Anabaena*; growth, gas exchange and photosynthesis in weightlessness under lamps, in the **IFS-2** units used earlier for "Chlorella"; fixed with a fixative ampoule before return. Interest: closed ecological life support. First experiment, began 25 Jul | [S] [KS], [MHH] |
| **«Биосфера-В» / Biosfera-V** ("V" = Vietnam) | visual + instrumental Earth observation of Vietnam: **KATE-140**, **MKF-6M**, "Spektr-15" spectrometer, Praktika EE2 and Pentacon-6M cameras; aims: mapping Vietnam, war damage to forests (napalm, herbicides), the **Central Highlands** (Tây Nguyên), **Mekong delta** river outflow and coastal pollution, **tropical cyclones** (rainy season) | [S] [KS] |
| Red River delta soil moisture | "measured and mapped soil moisture in the Red River Delta region" | [E] [BNA] |
| **«Халонг» / Halong 1–5** (named after Hạ Long Bay) | semiconductor crystal growth in the **Kristall** furnace: **Halong-1** directional crystallisation of **Bi–Sb–Te** solid solutions (thermoelectric); **Halong-2, -3** oriented cylindrical Bi–Sb–Te single crystals (quartz ampoules slowly drawn from the furnace); **Halong-4, -5** **gallium phosphide** single crystals with dopants (optoelectronics) | [S] [KS], [RU37] |
| **«Имитатор» / Imitator 1, 2** | temperature profile of the Kristall heating chamber: reference melting wires (1), thermocouples drawn through the chamber (2); USSR + SRV + GDR | [S] [KS] |
| Medical | "Кровообращение" (circulation: Pneumatik-1 cuff, **Chibis** lower-body negative-pressure suit at 25–35 mm Hg, cycle ergometer), "Дыхание" (Pneumotest-78), "Обмен веществ" (blood samples), "Опрос", "Анкета" (vestibular questionnaire), "Оператор" (Bulgarian "Sredets" unit, mental arithmetic test), "Теплообмен" | [S] [KS] |
| Atmosphere / geophysics | "Поляризация", "Терминатор", "Атмосфера", "Контраст" (urban-industrial air pollution), and with the Bulgarian **"Duga"** spectrophotometer "Экватор", "Полюс", "Эмиссия", "Свечение" (airglow, aurora) | [S] [KS] |
| Others | "Заря", "Иллюминатор" | [S] [KS] |

**Not verified**: a named "**Bến Tre**" photography experiment (not in any source read; Bến Tre lies in the Mekong delta, which *was* a Biosfera-V target). "**Lotos**": no experiment of that name found; [BNA] says the flight's remote-sensing work "prepared for the construction of the **Hoa Sen** (Lotus) ground station" [E]. "**Kristall**" is the **furnace**, not a Vietnamese experiment. Use only the names in the table.

Symbolic cargo [S] [KS]: the **Declaration of Independence of the SRV** and **Hồ Chí Minh's testament**, pennants; a special joint edition of *Izvestia* and *Nhân Dân*; fresh vegetables and fruit; orchids for the "Malakhit" unit.

## 5. Resident crew (Salyut 6 EO-4, "Dnepr")

| Item | Value | Source |
| --- | --- | --- |
| Crew | **Leonid Popov** (commander, first flight) and **Valery Ryumin** (flight engineer, third flight; replaced Valentin Lebedev, who injured a knee) | [S] [WIKI37], [OF] |
| Launch | Soyuz 35, **9 Apr 1980, 13:38 UTC**; docked forward port 10 Apr 15:16 UTC | [S] [OF] (secondary) |
| Return | in **Soyuz 37**, **11 Oct 1980, 09:49:57 UTC** | [S] [SF37] |
| Duration | **≈185 days** [MHH]: 9 Apr 13:38 → 11 Oct 09:50 = **184 d 20 h** [D]; [SF37] "186-day" [!]. Use "185 ngày" |
| Visitors during EO-4 | Soyuz 36 (Hungary), Soyuz T-2 (test), **Soyuz 37 (Vietnam)**, Soyuz 38 (Cuba); Progress 9, 10, 11 | [S] [MHH] |
| Station life | 15 Jun running track broke, repaired; Kaskad attitude system repaired; furnaces run at night for quieter microgravity | [S] [MHH] |

## 6. Vietnam on screen (rule)

- Any map or globe of Vietnam (Biosfera-V targets, ground track, the Hạ Long name card) **must show and label Hoàng Sa and Trường Sa** as Vietnamese ("Quần đảo Hoàng Sa", "Quần đảo Trường Sa"). Border highlight is fine. This is a channel rule, not a source fact.
- Ground-track MODEL: i = 51.6° orbits do pass over Vietnam (8.5–23.4° N); a real pass time over Vietnam for 24–30 Jul 1980 was **not computed** → do not caption a time.

## 7. Vietnamese one-liners (on-screen captions)

1. **"23/7/1980, 21:33 giờ Moskva (01:33 sáng 24/7 giờ Hà Nội): Soyuz-37 rời bệ phóng Baikonur."** (§3 [S]/[D])
2. **"Phạm Tuân, 33 tuổi: người Việt Nam và người châu Á đầu tiên bay vào vũ trụ."** (§2 [S]/[D])
3. **"Soyuz 7K-T không có tấm pin mặt trời: chỉ có ắc quy, đủ bay tự lực khoảng 2 ngày."** ([MHH] [S])
4. **"Sau hơn một ngày đuổi theo, tàu ghép nối vào cửa sau trạm Salyut-6, trong đêm."** ([KS], [SF37] [S]; 25 h 29 min [D])
5. **"Trạm Salyut-6: dài 14,4 m, nặng gần 20 tấn, sải cánh pin 17 m."** (§0c [S])
6. **"Thí nghiệm Azola: bèo hoa dâu Việt Nam lớn lên trong không trọng lực."** ([KS] [S])
7. **"Thí nghiệm Hạ Long: nuôi tinh thể bán dẫn trong lò Kristall."** ([KS] [S])
8. **"Biosfera-V: chụp ảnh Việt Nam từ quỹ đạo để lập bản đồ."** ([KS] [S])
9. **"Họ về Trái Đất bằng Soyuz-36, để lại tàu mới cho tổ bay thường trực."** ([MHH], [KS] [S])
10. **"31/7/1980, 22:15 giờ Hà Nội: hạ cánh cách Dzhezkazgan 180 km về phía đông nam. 7 ngày 20 giờ 42 phút, 124 vòng quanh Trái Đất."** ([SF37], [KS] [S]/[D])
11. *(spare)* **"Hôm sau, Salyut-6 xoay 180° để Soyuz-37 chuyển sang cửa trước."** ([RU37], [MHH] [S])

## 8. Key uncertainties (summary)

- **No factory drawing** of Soyuz 7K-T or Salyut 6 was found. Soyuz module sizes come from Astronautix (consistent with the 7.48 m total [D]); Salyut compartment lengths come from Braeunig/ruscosmos (Salyut 1 layout) plus MHH's "6 m large compartment". Intermediate chamber size, array root position and array width, engine offsets, BST-1M cover size, Igla antenna positions and Vzor exact location on the hull are **MODEL**.
- Salyut 6 **length** 14.4 m vs 15.8 m; **array area** 51 vs 60 m²; **power** 2 kW average vs 4–5 kW; **attitude thrusters** 32 × 14 kgf vs 14 × 98 N + 18 × 9.8 N.
- 7K-T **parachute and soft-landing motor** details are modern-Soyuz analogues; landing **coordinates** not published (only "180 km SE of Dzhezkazgan"; one Spacefacts page says 140 km).
- Salyut 6 **orbit** on 24–31 Jul: 336 × 351 km [OF] vs 345 × 358 km [RU37].
- **Experiment names** verified from a single detailed Soviet source [KS] plus RU-Wikipedia; "Bến Tre" and "Lotos" not found as experiment names; azolla spelled «Азола» in Russian sources.
- Hanoi time zone (UTC+7 in 1980) not checked in a primary source.
- B-52 claim in Soviet/Vietnamese sources conflicts with US records: keep out of the film.
