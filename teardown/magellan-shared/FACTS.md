# MAGELLAN (Venus Radar Mapper) — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number has a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate, or found only in a search-result snippet / secondary source / memory and not read in a primary source (reason given), **[!]** sources conflict (all values listed, with the one to use). **MODEL** = no source gives it; a modelling choice that must not appear on screen as a fact.
Abbreviations: HGA/MGA/LGA = high/medium/low-gain antenna; ALTA = altimeter antenna; FEM = forward equipment module; SRM = solid rocket motor (Star 48B); IUS = Inertial Upper Stage; VOI = Venus orbit insertion; OTM = orbit trim manoeuvre; TCM = trajectory correction manoeuvre; REM = rocket engine module; SAR = synthetic aperture radar; LOS = loss of signal; PDT = UTC−7; EDT = UTC−4; lbf × 4.448 = N.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [GUIDE] | C. Young (ed.), *Magellan Venus Explorer's Guide*, JPL Publication 90-24, Aug 1990 (PDF read; Ch. 4 spacecraft, Ch. 5 radar, Ch. 10–11 VOI and mapping; written **before** VOI, so orbit values are plans): https://ntrs.nasa.gov/api/citations/19900019276/downloads/19900019276.pdf |
| [PK] | NASA, *Space Shuttle Mission STS-30 Press Kit*, April 1989, Magellan section pp. 17–23 (PDF read): https://www.nasa.gov/wp-content/uploads/2023/05/sts-030r-press-kit.pdf |
| [PDS] | PDS catalog file for Magellan (mission, spacecraft and RDRS instrument descriptions; read): https://pds.nasa.gov/data/mgn-v-rdrs-5-cdr-alt_rad-v1.0/mg_2019/label/catalog.lbl |
| [NSSDC-C] | NSSDCA, D.R. Williams, "Magellan: Mission Plan" (cycle table, resolutions, aerobraking, end; last updated 1997; read): https://nssdc.gsfc.nasa.gov/planetary/mgncycles.html |
| [NSSDC-M] | NSSDCA, "Magellan Mission to Venus" (read): https://nssdc.gsfc.nasa.gov/planetary/magellan.html |
| [JPL-WIND] | JPL release 7 Sep 1994, windmill experiment begins (read): https://nssdc.gsfc.nasa.gov/planetary/mgn_windmill.txt |
| [JPL-END] | JPL status report 12 Oct 1994 + project "Significant Events" 13 Oct 1994 (read): https://nssdc.gsfc.nasa.gov/planetary/mgn_rip.txt ; same text in AMSAT SpaceNews 17 Oct 1994: https://www.amsat.org/amsat/ftp/news/1994/spc1017.txt |
| [VGRAM] | JPL, *V-Gram: Magellan Bulletin*, April 1993 (PDF read; cycle 1–3 results, 14 Sep 1992 OTM, hydrazine left): https://ntrs.nasa.gov/api/citations/19930017235/downloads/19930017235.pdf |
| [JPL-AB1] | JPL release (May 1993), "Magellan descends into Venus atmosphere" (read via fetch): https://www.jpl.nasa.gov/news/magellan-descends-into-venus-atmosphere/ |
| [JPL-AB2] | JPL release 10 Aug 1993, "JPL explains successful aerobraking experiment" (read via fetch): https://www.jpl.nasa.gov/news/jpl-explains-successful-aerobraking-experiment/ |
| [GRIF] | D.G. Griffith, R.S. Saunders, D.T. Lyons, "The Magellan Venus Mapping Mission: Aerobraking Operations", JPL, Oct 1993, NTRS 20210004680 (**abstract only**): https://ntrs.nasa.gov/citations/20210004680 |
| [JPL-VOI] | JPL release, "Magellan orbits Venus" (pre-VOI timeline; read via fetch): https://jpl.nasa.gov/news/magellan-orbits-venus |
| [SID] | A. Siddiqi, *Beyond Earth*, NASA SP-2018-4041, entry 173 "Magellan" (PDF read) |
| [WIKI] | Wikipedia "Magellan (spacecraft)" (secondary; used for Star 48B thrust, booms, deploy time): https://en.wikipedia.org/wiki/Magellan_(spacecraft) |
| [SNIP] | Facts seen only in search snippets or from memory, named where used |
| Not reached | NSSDC Master Catalog 1989-033B (error page on 01/12/2026); old solarsystem.nasa.gov/magellan/status*.html pages (now redirect to science.nasa.gov); Saunders et al. 1992, JGR 97(E8) 13067 (paywall); Pettengill et al. 1991, Science 252, 260 (not read). |

## 0. Geometry frame and build sheet

### 0a. Axes

- **Spacecraft Z axis = stack axis.** "All engines point in the −Z direction, with the exception of the roll motors" [S] [PDS]. The engines exhaust toward −Z, so thrust is +Z, and the HGA "dominates the top of the stack" [S] [GUIDE]. Therefore **HGA at the +Z end, SRM + IUS adapter at the −Z end** [D].
- **HGA boresight = +Z** [D]: the LGA is "mounted coaxially with the HGA" [S] [PDS], "on a platform held by struts above the HGA" [S] [GUIDE].
- **Solar-array axis**: each panel has "a single degree of freedom about the solar array axis", which is perpendicular to the stack axis; "most of the time the spacecraft attitude is programmed to keep the solar panels' rotational axis perpendicular to the sunline" [S] [PDS], [GUIDE]. **MODEL: panel arms and rotation axis along ±X**; Y completes the right-handed set.
- **ALTA**: on the side of the FEM, "extending forward from beneath the HGA dish" (+Z), **fan beam**, "positioned so that a portion of the fan-shaped beam always points in the nadir direction during the mapping phase" [S] [GUIDE], [PDS]. During mapping the HGA looks off-nadir by the incidence/look angle (13°–47°, §5) while the ALTA looks at nadir. Its exact cant from +Z: **not found → MODEL ≈ 25° toward the side opposite the SAR look** (mid-range look angle).
- **Mapping attitude**: Cycle 1 and 3 **left-looking** (HGA aims to the left of the ground track, i.e. **east**, because the orbit runs north → south at periapsis); Cycle 2 **right-looking** (spacecraft rotated 180° about the nadir axis) [S] [NSSDC-C], [PDS], [GUIDE].

### 0b. Stack (top → bottom) with numbers to build

| Part | Value | Tag / source |
| --- | --- | --- |
| Overall | **6.4 m (21 ft) high, 4.6 m (15 ft) diameter** (launch configuration with SRM); with arrays deployed **10 m** tip to tip | [S] [GUIDE], [PK] |
| LGA | small antenna on a strut platform above the HGA centre, coaxial; hemispherical coverage (±90°) | [S] [GUIDE], [PDS]; size MODEL (≈0.2 m) |
| HGA | **3.7 m (12 ft)** parabolic dish, **graphite-epoxy sheets on aluminium honeycomb**; **Voyager spare**; beamwidth **2.2° (S-band), 0.6° (X-band)**; painted with GSFC inorganic **white** paint | [S] [GUIDE], [PK], [PDS] |
| ALTA | **1.5 m long aluminium horn**, aperture **0.6 × 0.3 m**, **6.8 kg**, mounted on the FEM side under the dish | [S] [GUIDE] |
| FEM | **box 1.7 × 1.0 × 1.3 m**, aluminium panels on chemically milled square-tube frame; holds radar electronics, telecom, **3 reaction wheels (≈36 cm)**, gyros, star scanner, batteries, power conditioner; **louvers on two sides** with **mirror-surfaced covers**; the **star-scanner barrel** projects from one side | [S] [GUIDE] |
| Radar electronics (in FEM) | rack **1.5 × 0.9 × 0.3 m**, **154 kg** [GUIDE]; PDS instrument 126.1 kg, 1.35 × 0.902 × 0.304 m [PDS] **[!]** (likely different bookkeeping); built by Hughes | [S] |
| Equipment bus | **10-sided Voyager spare**, bolted aluminium, **42.4 cm high, ≈2.0 m across**; 10 bays of **42 × 47 × 18 cm**; the **hydrazine tank sits in the central opening** | [S] [GUIDE] |
| MGA | **cone-shaped** horn on the top side of the bus; **Mariner Mars 1971 (Mariner 9) spare**; 18° beamwidth | [S] [GUIDE], [PK]; size MODEL (≈0.3 m cone) |
| Solar panels | **2 square panels, 2.5 × 2.5 m each**; total **12.6 m²** (2 × 6.25 = 12.5 m² [D], ✓); **1,200 W** (≥1,029 W end of mission); front ≈**35 % mirrors** in light-coloured strips (kept the panels below **115 °C**), back **100 % mirrors**; honeycomb aluminium backing; sun sensors on the outboard tips; rotate nearly **360°** via cable wrap, no slip rings | [S] [GUIDE], [PDS], [PK] |
| Batteries | 2 × **30 Ah, 26-cell NiCd**; bus 28 V regulated, 28–35 V raw, 2.4 kHz AC | [S] [PDS], [PK] |
| Hydrazine tank | single titanium tank, **≈71 cm** sphere; **132.5 kg** hydrazine at launch ([VGRAM]: "120 kg at launch", >90 kg left in late 1992) **[!] use 132.5 kg** | [S] [GUIDE]; 71 cm [E] [WIKI] |
| Pressurant | helium tank on the propulsion-module struts (pyro-isolated); [PK]/[PDS] say a **nitrogen** tank in the bus **[!]** | [S] |
| Propulsion module | graphite-epoxy **truss with titanium end fittings**; **4 outrigger booms**, each tip a **REM with 6 thrusters: 2 × 445 N (100 lbf, aft), 1 × 22 N (5 lbf, roll), 3 × 0.9 N (0.2 lbf)** = **24 thrusters** | [S] [GUIDE], [PK], [PDS] |
| REM boom circle | **≈4.4 m diameter** | [E] [WIKI] |
| SRM | **Star 48B** (carbon-phenolic nozzle); **2,146 kg** of which **2,014 kg propellant** [GUIDE]; [PK] 4,721 lb / 4,430 lb (2,141 / 2,009 kg [D]) **[!] use GUIDE**; aligned with the CG to **0.25 cm**; ejected after VOI with part of its support structure | [S] |
| SRM size | ≈**1.24 m diameter × ≈2.0 m long** (Star 48B family) | [E] memory of the Thiokol/Orbital ATK catalog, not read |
| IUS adapter | graphite-epoxy truss; explosive bolts released it with the IUS after IUS burnout | [S] [GUIDE] |
| Thermal blanket | outer layer **Astroquartz** (binders baked out), then aluminised Kapton, 9 × aluminised Mylar with Dacron net…; ≈**1 cm** thick | [S] [GUIDE] |

**Colours / materials** [S] [GUIDE] unless noted: dish, ALTA, MGA, LGA struts and propulsion truss **white** (inorganic paint); blankets **off-white Astroquartz cloth** [E: Astroquartz is a white/cream silica fabric]; louver covers and array strips **mirror**; cells dark blue with light reflector stripes [E: from photos]; SRM case in blanket [E/MODEL].

## 1. Mass

| Item | Value | Source |
| --- | --- | --- |
| Launch mass | **[!]** 3,453 kg in the cargo bay (figure: 3,460 kg / 7,612 lb) [GUIDE]; 7,604 lb = **3,449 kg** [PK] [D]; **3,445 kg** [SID], [WIKI]. **Use ≈3,450 kg** | [S] |
| Dry (no SRM, no hydrazine) | 1,035 kg | [E] [WIKI] |
| Check | 3,450 − 2,146 (SRM) − 132.5 (N₂H₄) ≈ **1,170 kg** spacecraft without SRM [D]; vs 1,035 kg dry [E] (difference = SRM support structure ejected with the motor? not confirmed) | [D] |
| Magellan + IUS stack | **14,773 kg (32,500 lb)**, IUS 5.2 m (figure 4-1 label) | [S] [GUIDE] |
| Spare-parts share | only **≈30 % by mass** newly designed (radar electronics, solar panels) | [S] [PDS] |

Heritage [S] [GUIDE] Table 4-1: HGA + LGA + bus + small thrusters (Voyager); MGA (Mariner 9); attitude computer, CDS, power distribution, pyro control (Galileo); TWTAs (Ulysses); star scanner design (IUS); power control unit (P-80); SRM design (PAM); tank design (Shuttle APU).

## 2. Launch and cruise

| Item | Value | Source |
| --- | --- | --- |
| Launch | **4 May 1989, 18:46:59 UTC** (2:46:59 pm EDT), Space Shuttle **Atlantis, STS-30**, LC-39B; first planetary probe launched from the Shuttle; first US planetary launch since 1978 | [S] [SID] (18:47:00); [WIKI] (18:46:59) [E] |
| Deploy | planned MET **6 h 18 min** on orbit 5 [PK] → 18:47 + 6:18 ≈ **01:05 UTC 5 May** [D]; **[!]** actual 01:01 UTC [SID], 01:06 UTC [WIKI]. **Use ≈01:00 UTC** | [S]/[E] |
| IUS | two-stage IUS fired ~1 h after release, onto the Venus trajectory | [S] [SID] |
| Trajectory | **Type IV**: 1.5 times around the Sun (>540°), ~15 months; chosen so Galileo could use the Oct 1989 Shuttle slot | [S] [PK], [GUIDE] |
| TCMs | 21 May 1989, 13 Mar 1990, 25 Jul 1990 | [S] [SID] |

## 3. Venus orbit insertion (10 Aug 1990)

| Item | Value | Source |
| --- | --- | --- |
| Speed | approach speed rises from 15,984 to 38,944 km/h in the last 13 h; **Star 48B burn 83–84 s** brakes to ≈29,600 km/h [GUIDE]; JPL: 24,600 → 18,675 mph (39,590 → 30,054 km/h [D]) [JPL-VOI] | [S] |
| Δv | 39,590 − 30,054 km/h ≈ **2.65 km/s** [D] ([GUIDE] numbers give 2.6 km/s) | [D] |
| SRM thrust | **[!]** 15,232 lbf = **67.8 kN** [PK] [D]; "about 15,000 pounds" [JPL-VOI]; ≈89 kN [WIKI]. **Use ≈68 kN average** | [S] |
| Times | LOS behind Venus **9:41 a.m. PDT = 16:41 UTC**; AOS **10:06 a.m. PDT = 17:06 UTC** [JPL-VOI] [S]/[D]; ignition "three minutes" after disappearing [GUIDE] → **≈16:44 UTC** [D/E]; [WIKI] "17:00 UTC" = rounded arrival | [!] |
| Geometry | over the **north pole**, diving to periapsis at **10° N**; burn hidden from Earth | [S] [GUIDE] |
| SRM jettison | four pyro separation nuts + springs, during the 22-day checkout (10–31 Aug 1990) | [S] [GUIDE] |
| Early trouble | signal lost twice in the first weeks ("walkabouts", 15-h outage); safe mode; mapping start delayed two weeks to **15 Sep 1990** | [S] [PDS], [VGRAM], [SID] |

## 4. Orbits

| Phase | Periapsis × apoapsis (altitude) | Period | Incl. | Source |
| --- | --- | --- | --- | --- |
| Planned mapping | 257 × 8,000 km (Table 10-1); press kit 155 × 4,977 mi (249 × 8,010 km [D]) | 3.15 h / 3 h 09 min | 85.3° | [S] [GUIDE], [PK] |
| **Actual mapping** | **[!]** 294 × 8,543 km [NSSDC-C]; **297 × 8,463 km** [SID]; 295 × 7,762 km [PDS]. Periapsis at **9.5–10° N** | **3.26 h** (3.263 h [PDS]; "3 h 15 min" [NSSDC-C]) | **85.5°** [SID] | [S] |
| Check | a = 6,051.8 + (297 + 8,463)/2 = 10,431.8 km → T = 2π√(a³/GM) = **3.263 h** ✓; 294 × 8,543 → 3.28 h; 295 × 7,762 → 3.10 h ✗ (so **7,762 km is an error**). **Use 297 × 8,463 km, 3.26 h** (and the aerobraking start apoapsis 8,467 km [GRIF] agrees) | [D] (GM = 324,859 km³/s², R = 6,051.8 km [E], NSSDC Venus fact sheet values from memory) |
| Cycle 4 (gravity) | 14 Sep 1992 OTM, **54-min burn**: periapsis **258 → 184 km** (182.5 km per Sjogren), period −62 s, apoapsis **8,450 km** | ≈3.23 h [D] | — | [S] [VGRAM] |
| After aerobraking | **[!]** **197 × 541 km** [GRIF]; 180 × 540 km [NSSDC-C]. Period **94 min** [NSSDC-C], [JPL-AB2]; [D] 94.5 min ✓ | 94 min | — | [S] |
| Before windmill (late Aug 1994) | **172 × 390 km** | 92.6 min [D] | — | [S] [JPL-WIND] |

## 5. The radar (RDRS)

| Item | Value | Source |
| --- | --- | --- |
| Modes | **SAR** imaging (HGA), **altimetry** (ALTA, nadir), **radiometry** (HGA passive, 10 MHz band, 50 ms, ≈2 K resolution) | [S] [PDS], [GUIDE] |
| Wavelength | **12.6 cm** (S-band) | [S] [PDS], [VGRAM] |
| Frequency | **2.385 GHz** [E] (Pettengill et al. 1991, not read); check c/λ = 0.2998 m·GHz / 0.126 m = **2.38 GHz** ✓ [D] | [E]/[D] |
| Burst cycle | < 1 s: SAR burst through the HGA (≤250 ms) → altimeter burst through ALTA (≤25 ms) → radiometer (50 ms) | [S] [GUIDE] |
| Power | radar draws **200 W** while mapping | [S] [GUIDE] |
| Altimeter | range accuracy better than **15 m** [PDS]; "≈30 m" vertical [PK], [GUIDE] | [S] |
| Incidence angle | Cycle 1: **16.5° at the north pole → 45.7° at periapsis** [NSSDC-C]; "13° at the pole to about 44° at periapsis" [PDS]; "≈15° to 45°" [VGRAM] | [S] |
| Resolution | Cycle 1: cross-track **101 m** at 9.5° N to **250 m** at the pole, along-track **110 m** [NSSDC-C]; mosaics at **75 m/pixel** [NSSDC-M]; "better than 100 m" over 98 % [NSSDC-M]; plan "120 m equator – 300 m pole" [PK]. **On screen: "khoảng 100 m"** | [S] |
| Swath | ≈**20–25 km wide × 16,000–17,000 km long** per orbit | [S] [GUIDE], [NSSDC-M] |
| Mapping pass | **[!]** 37.2 min [PK], booklet; 44 min, from ≈2,150 km over the north pole through periapsis to 2,400 km near 74° S [GUIDE] | [S] |
| Data | recorded ≈750–800 kbit/s on 2 tape recorders (≈1.8 Gbit per orbit; [GUIDE] "1.8 Gbit each", [PK]/[PDS] "1.8 billion bits" for both **[!]**); downlink **268.8 kbit/s** X-band (22 W [PDS] / 20 W [GUIDE]), backup 115.2 kbit/s; S-band 5 W engineering at 1.2 kbit/s | [S] |
| Orbit routine | map near periapsis → turn HGA to Earth → play back 56 min → star scan 14 min → play back 57 min → turn back (≈4 big turns per orbit) | [S] [GUIDE] |
| Usable SAR orbits | **4,225** | [S] [NSSDC-M] |

## 6. Mission cycles (each 243 days = one Venus rotation under the orbit)

| Cycle | Dates (UTC) | Work | Coverage | Source |
| --- | --- | --- | --- | --- |
| 1 | **15 Sep 1990 – 14/15 May 1991** | SAR, left-looking | **83.7 %** ([VGRAM] 84 %) | [S] [NSSDC-C], [SID] |
| 2 | **15 May 1991 – 14 Jan 1992** | SAR, right-looking, south pole + gaps; ran half-length swaths to keep cool | 54.5 % → cumulative **96 %** | [S] [NSSDC-C], [VGRAM] |
| 3 | **15 Jan 1992 – 13 Sep 1992** | SAR stereo (left-looking, different angles); transponder A failed 4 Jan 1992, backup B degraded | 21.3 % → cumulative **98 %**; stereo 21 % | [S] [NSSDC-C], [VGRAM] |
| 4 | **14 Sep 1992 – 23 May 1993** | gravity (HGA at Earth, Doppler to 0.1 mm/s) from the 184 km periapsis orbit | 360° longitude, equatorial band | [S] [NSSDC-C], [VGRAM] |
| Aerobraking | **24/25 May – 2/3 Aug 1993** | §7 | — | [S] |
| 5 | **3 Aug 1993 – 29 Aug 1994** | gravity from the near-circular orbit | ≈95 % high-res gravity | [S] [NSSDC-C], [JPL-WIND] |
| 6 | Sep–Oct 1994 | windmill + termination | — | [S] |

**Coverage on screen: 98 %** [S] [NSSDC-C], [VGRAM], [JPL-END]. Note: [WIKI] has a garbled cycle-5 start ("Aug 2023") and other date slips; do not copy its table.

## 7. Aerobraking (first time at another planet)

| Item | Value | Source |
| --- | --- | --- |
| Start | **25 May 1993, 17:30 UTC** (first manoeuvre lowering periapsis) [JPL-AB1]; NSSDC lists 24 May [NSSDC-C] **[!] use 25 May** | [S] |
| End | **3 Aug 1993** [GRIF]; NSSDC 2 Aug [NSSDC-C] **[!] use 3 Aug** | [S] |
| Duration | **≈70 days** [GRIF]; "more than 75 days" [JPL-AB2]; planned ~80 days [JPL-AB1] | [S] |
| Periapsis in the drag corridor | **≈140 km** (lowered from ≈300 km by thrusters) | [S] [JPL-AB2] |
| Apoapsis | **8,467 → 541 km** [GRIF]; planned ≈10 km lower per orbit [JPL-AB1] | [S] |
| Drag pass length | a few minutes per orbit at the start, ≈20 min near the end (plan) | [S] [JPL-AB1] |
| Result | **197 × 541 km** [GRIF] / "180 × 540 km, 94 min" [NSSDC-C]; period from 3 h 15 min to **94 min** | [S] |
| Why | propellant was "at least an order of magnitude" too small to circularise by thrusters | [S] [GRIF] |
| Heating | "much less than expected"; atmosphere "less disturbed than expected" | [S] [JPL-AB2] |
| Panel attitude during drag passes | **not found in a source read → MODEL**: arrays edge-on/feathered to the flow; HGA back (convex side) as the ram shield (commonly described [E], not verified) | [E] |
| **[!] "First ever"** | Japan's **Hiten** aerobraked in **Earth's** atmosphere in March 1991 [E, memory]. Say **"lần đầu tiên dùng khí quyển một hành tinh khác để nắn quỹ đạo"**, not "lần đầu tiên trong lịch sử" | [E] |

Data from the campaign → Mars Global Surveyor's aerobraking design [S] [JPL-END].

## 8. The end: windmill + termination (1994)

| Date (UTC unless noted) | Event | Source |
| --- | --- | --- |
| late Aug 1994 | OTMs: 197 × 541 km → **172 × 390 km** | [S] [JPL-WIND] |
| **6 → 14 Sep 1994** | **Windmill experiment**: the two wing-like arrays turned **in opposite directions, like windmill sails**; controllers measured the torque needed to stop the spin → first controlled free-molecular-flow measurement of lift, drag and atomic-oxygen gas–surface interaction. Release dated 7 Sep says it "has begun"; it ended 14 Sep (seven days) | [S] [JPL-WIND], [NSSDC-C]; dates [S] [WIKI]/[SNIP status940916] |
| Windmill panel angle | **not found → MODEL ±(30°–45°)** from the feathered position; periapsis "200 → 182 km" for the test is a snippet only [E] | MODEL |
| Plan (7 Sep release) | three OTMs of 8–9 km each on 10 Oct → periapsis **155 km**; 12 Oct → **136 km** in windmill attitude; burn-up "by October 14" | [S] [JPL-WIND] (plan, superseded) |
| **11 Oct 1994** | five OTMs ("four sequences" in the press release **[!]**) take periapsis to **139.7 km**; panels reach **126 °C**; all Y-axis thrusters fire against the torques; attitude held to the end | [S] [JPL-END] |
| 11–12 Oct | bus voltage **24.7 V after five orbits** (<24 V would lose attitude control); panel angles changed to enhance the windmill test; three more orbits; voltage down to **20.4 V**, one battery off-line, "power starved" | [S] [JPL-END] |
| **12 Oct 1994, 10:02 UTC** (03:02 PDT) | **Last signal**, just as Magellan entered Earth occultation on **orbit 15032**; tracking continued to 11:00 PDT (18:00 UTC), nothing heard | [S] [JPL-END], [NSSDC-C] |
| 13 Oct 1994 | expected to burn up / reach the surface "by 1:00 PM PDT Thursday, October 13" = **20:00 UTC 13 Oct** [D]; some parts may reach the surface | [S] [JPL-END], [NSSDC-C] |
| **[!]** | [SID] "contact lost after **10:05 UT on 13 October**" and [WIKI] "10:05:00 UTC 13 Oct" are **wrong by a day** (12 Oct 1994 was the Wednesday of the status report) | [S] |

Totals: >15,000 orbits [S] [JPL-END]; gravity map of **95 %** [S] [JPL-END]; "98 % at better than 300 m average" [S] [JPL-END]. Mission length launch → LOS = 4 May 1989 → 12 Oct 1994 = **5 years 5 months 8 days** [D].

## 9. Venus facts used

| Item | Value | Source |
| --- | --- | --- |
| Mean radius | **6,051.84 km**; highest 6,062.57 km, lowest 6,048.0 km (Magellan altimetry) | [S] [VGRAM] |
| Surface | ≈475 °C, ≈92 bar; ≥85 % volcanic plains; mean surface age ≈500 Myr | [S] [NSSDC-M], [SID] |
| Rotation | 243 Earth days, retrograde | [S] [PK] |

## 10. Vietnamese one-liners (on-screen captions)

1. **"Chảo ăng-ten 3,7 m này là đồ dự phòng của Voyager."** ([GUIDE], [PK] [S])
2. **"Thân tàu 10 cạnh cũng là phụ tùng dự phòng của Voyager; chỉ khoảng 30% khối lượng được làm mới."** ([GUIDE], [PDS] [S])
3. **"4/5/1989: tàu con thoi Atlantis thả Magellan — tàu vũ trụ hành tinh đầu tiên phóng từ tàu con thoi."** ([PK], [SID] [S])
4. **"10/8/1990: động cơ Star 48B đốt 84 giây sau lưng Sao Kim để phanh vào quỹ đạo."** ([GUIDE], [JPL-VOI] [S])
5. **"Radar bước sóng 12,6 cm xuyên qua lớp mây dày, thấy chi tiết cỡ 100 m."** ([PDS], [NSSDC-C] [S])
6. **"Ba vòng quay của Sao Kim — 243 ngày mỗi vòng — và 98% bề mặt đã được vẽ bản đồ."** ([NSSDC-C], [VGRAM] [S])
7. **"1993: lần đầu tiên dùng khí quyển hành tinh khác để nắn quỹ đạo — hạ điểm xa từ 8.467 km xuống 541 km."** ([GRIF] [S])
8. **"Quỹ đạo 3 giờ 15 phút còn 94 phút, gần như tròn."** ([JPL-AB2], [NSSDC-C] [S])
9. **"9/1994: hai cánh pin xoay ngược nhau như cánh cối xay gió để đo lực cản của khí quyển."** ([JPL-WIND] [S])
10. **"12/10/1994, 10:02 UTC: tín hiệu cuối cùng. Magellan lao vào khí quyển Sao Kim."** ([JPL-END] [S])
11. *(spare)* **"Ở 139,7 km, tấm pin nóng tới 126 °C."** ([JPL-END] [S])
12. *(spare)* **"Hơn 15.000 vòng quanh Sao Kim."** ([JPL-END] [S])

## 11. Key uncertainties (summary)

- **Mapping orbit** apoapsis varies by source (7,762 / 8,463 / 8,543 km); 8,463 km fits the 3.263 h period and the 8,467 km pre-aerobraking value.
- **VOI times**: only LOS/AOS (16:41 / 17:06 UTC) are sourced; ignition ≈16:44 UTC is derived from the pre-arrival plan.
- **Aerobraking dates** 24/25 May – 2/3 Aug 1993 and final orbit 197 × 541 vs 180 × 540 km.
- **Loss of signal** is 12 Oct 1994 10:02 UTC (JPL); Siddiqi/Wikipedia's 13 Oct 10:05 is wrong.
- Not found: solar-panel arm length, ALTA cant angle, MGA/LGA sizes, windmill panel angles, aerobraking attitude, Star 48B exact dimensions (from memory). All **MODEL**.
- Launch mass 3,445–3,460 kg; Star 48B thrust 68 vs 89 kN; pressurant helium vs nitrogen.
- "First aerobraking ever" is not strictly true (Hiten, Earth, 1991).
