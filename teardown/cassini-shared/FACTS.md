# Cassini–Huygens — FACTS (teardown page + 50 s film)

Research date 28/11/2026. Every number has a source. **ƯỚC LƯỢNG** = estimate with reasoning, not sourced.
Abbreviations: SCET = spacecraft event time (UTC at Saturn/Titan); ERT = Earth-received time (SCET + one-way light time, ~84 min at SOI and ~67 min at the Huygens landing).

## Sources (short keys)

| Key | Source |
| --- | --- |
| [LK] | JPL Cassini Launch Press Kit, Oct 1997: https://www.jpl.nasa.gov/news/press_kits/cassini.pdf |
| [AK] | JPL Cassini Saturn Arrival Press Kit, Jun 2004: https://www.jpl.nasa.gov/news/press_kits/cassini-arrival.pdf |
| [EOM] | JPL Cassini End of Mission Press Kit, Sep 2017: https://www.jpl.nasa.gov/news/press_kits/cassiniEndofMission.pdf |
| [HEN] | C. A. Henry (JPL), "An Introduction to the Design of the Cassini Spacecraft" (Space Sci. Rev. 104, 2002): https://upload.wikimedia.org/wikipedia/commons/4/4f/Design-of-the-cassini-spacecraft.pdf |
| [PDS] | PDS Cassini instrument-host description (INSTHOST.TXT): https://pds-ppi.igpp.ucla.edu/volume/COMIMI_0SW/EXTRAS/CATALOG/INSTHOST.TXT |
| [RPWS] | Univ. Iowa RPWS calibration document, §3.1–3.2: https://space.physics.uiowa.edu/pds/CORPWS_0009/DOCUMENT/RPWSCAL/RPWSCAL.PDF |
| [MAGDS] | PDS MAG data-set catalog (boom deploy date): https://pds.nasa.gov/data/pds3/releases/latest/2020/202007-ppi/CO-E_SW_J_S-MAG-2-REDR-RAW-DATA-V2.0/CO_REDR_DS.CAT |
| [ENG] | NASA Science, Cassini "Engine" page: https://science.nasa.gov/mission/cassini/engine/ |
| [MR] | NASA, "Engineering takes center stage" (mixture ratio): https://science.nasa.gov/missions/cassini/engineering-takes-center-stage |
| [BAR] | Barber (JPL 2018), "Final Cassini Propulsion System In-Flight Characterization", abstract: https://ntrs.nasa.gov/citations/20210008576 |
| [LEB] | Lebreton et al. 2005, Nature 438:758, "An overview of the descent and landing of the Huygens probe on Titan", doi:10.1038/nature04347 (copy read: https://astronomyonline.org/PDFs/TitanNature2.pdf) |
| [ESAENG] | ESA Sci, Cassini-Huygens "Engineering" (Huygens hardware): https://sci.esa.int/web/cassini-huygens/-/33006-engineering |
| [ESAH] | ESA Sci, Huygens fact page: https://sci.esa.int/web/cassini-huygens/-/47052-huygens |
| [PEN] | Pensado et al. (NASA), Huygens EDL simulation, SciTech 2025, slide 8: https://ntrs.nasa.gov/api/citations/20240015700/downloads/Pensado_HuygensSciTech2025.pdf |
| [AAS] | NASA AAS 07-226, Huygens Titan probe trajectory reconstruction: https://ntrs.nasa.gov/api/citations/20070010747/downloads/20070010747.pdf |
| [COL] | Colombatti et al. 2008, HASI trajectory reconstruction (abstract, quoted in search results only): https://oro.open.ac.uk/12430 |
| [ESASOI] | ESA, "Approach and arrival at Saturn" (SOI timetable): https://sci.esa.int/web/cassini-huygens/-/approach-and-arrival-at-saturn |
| [JPLBSW] | JPL, "Bounce, skid, wobble: how Huygens landed on Titan": https://www.jpl.nasa.gov/news/bounce-skid-wobble-how-huygens-landed-on-titan/ |
| [JPLEND] | JPL, "NASA's Cassini spacecraft ends its historic exploration of Saturn": https://www.jpl.nasa.gov/news/nasas-cassini-spacecraft-ends-its-historic-exploration-of-saturn/ |
| [ESALV] | ESA, "Launch information": https://sci.esa.int/web/cassini-huygens/-/2083-launch-information |
| [PROJ] | Project model ledger: public/models/PLANETARY-SPACECRAFT-SOURCES.md § TT-09, and scripts/planetary-spacecraft-illustrations.mjs (`cassini-orbiter`, `huygens-*`) |

## 0. Coordinate frame (use this for one-input-time rigging)

Mission body frame [PDS][HEN]. Origin is on the centreline at the bus / upper shell structure interface (the base of the electronics bays). **+X** points to the remote sensing pallet side (SRU boresights). **+Y** points along the MAG boom. **+Z** points down toward the main engines, so the main-engine exhaust goes +Z and the thrust is −Z. HGA boresight is −Z. Remote-sensing boresights point −Y. Huygens is ejected toward −X. Bay 1 is on +X, and bay numbers increase clockwise seen from above [HEN].
The project GLB maps mission axes as X→+z, Y→−x, Z→−y, with +y toward the HGA [PROJ]. This mapping is consistent with [PDS].

## 1. Orbiter geometry, layout, mass

### 1a. Overall and stack

| Item | Value | Source |
| --- | --- | --- |
| Height | 6.8 m (the Quick Facts page of the same kit says 6.7 m) | [LK] p.46, [HEN], [PDS]; 6.7 m in [LK] Quick Facts and [EOM] |
| Width | 4 m, set by the HGA diameter. The HGA shades the whole body, except the MAG boom and RPWS antennas, when pointed within 2.5° of the Sun | [PDS] |
| Stack, bottom→top | lower equipment module (LEM) → propulsion module (PMS) → upper equipment module (UEM) → 4 m HGA | [LK] p.46, [PDS] |
| UEM | = 12-bay electronics bus + upper shell structure (USS). The USS is an aluminium **conic section** that joins the bottom of the bus to the PMS | [HEN] |
| Mounted on the USS | remote sensing pallet (RSP), CDA, articulated backup reaction wheel, RPWS antenna assembly, MIMI INCA + electronics, USO, probe support electronics | [HEN] |
| 12-bay bus | aluminium. Each bay has an outboard shear plate, an inboard shear plate and stringers. A "penthouse" bay for RADAR electronics sits on top of bay 11. Thermal louvers are on the outboard plates of many bays. A conductive cap covers the top of the bus (Faraday cage) | [HEN] |
| PMS | cylindrical semi-monocoque aluminium shell. **2 biprop tanks inside.** Mounted **outside**: helium tank, spherical hydrazine tank, 4 thruster booms, 2 main engines, 2 pressurant control assemblies, 2 propellant isolation assemblies, 1 electronics bay | [HEN] |
| LEM | aluminium. Carries 3 RTGs, 3 reaction wheels, LGA2 and the deployable/retractable main-engine cover | [HEN] |
| Section heights and diameters (HGA dish depth, bus, USS, PMS, LEM) | **Not found in any public source.** JPL D-5564 (Mission Plan) §3.8 is the reference, but it is not fetchable | — |
| ƯỚC LƯỢNG section heights | From the top: HGA dish + feed ≈0.9 m; bus ≈0.6 m; USS cone ≈0.5 m; PMS ≈3.3 m; LEM + engine bells ≈1.5 m, summing to 6.8 m. Reasoning: tank volumes (1b) need about 3.3 m of PMS for two stacked ~1.2–1.4 m tanks; the remainder is scaled from the [LK] p.47 drawing. Measure against the reference photos in §6 before locking these | ƯỚC LƯỢNG |
| ƯỚC LƯỢNG PMS diameter | ≈1.9–2.0 m. Reasoning: the 1.88 m in [PROJ] fits a 1.2–1.4 m tank plus a structure gap, and photos show the PMS at roughly half the HGA width | ƯỚC LƯỢNG |

### 1b. Propulsion

| Item | Value | Source |
| --- | --- | --- |
| Propellants | NTO oxidizer + MMH fuel (biprop main engines); hydrazine for 16 RCS thrusters | [LK] p.48, [ENG] |
| Biprop loads | 1,868 kg + 1,132 kg = 3,000 kg; with 132 kg N2H4 that gives 3,132 kg total. Henry's table labels "Oxidizer 1132 kg", but a measured O/F of ~1.65 [MR] means NTO ≈ 1,868 kg and MMH ≈ 1,132 kg (1868/1132 = 1.65). **The Henry label is garbled** | [HEN] Table 12 + Table 11, [MR], [LK] |
| Tank volume | 84,670 in³ (= 1.387 m³) per tank. This must be per tank: each load needs ~1.30 m³ (1,868/1.44 and 1,132/0.875) | [HEN] Table 12; per-tank reading is ƯỚC LƯỢNG from the densities |
| Tank pressure | max operating pressure 330 psig. Vane propellant management device in each tank. Single helium tank. Blowdown or regulated operation | [HEN] |
| Tank order | Oxidizer (NTO) tank **above** the fuel (MMH) tank. **Not confirmed in any text source I read.** Check against the JPL cutaway (§6) | ƯỚC LƯỢNG (task brief + project) |
| ƯỚC LƯỢNG tank shape | Cylinder with hemispherical ends, D ≈ 1.2 m, overall length ≈ 1.6 m gives V ≈ 1.39 m³. A sphere of the same volume would be D = 1.385 m | ƯỚC LƯỢNG (geometry from volume) |
| Main engines | 2 × ~445 N (100 lbf) when regulated. One prime, one redundant. Gimbaled to keep thrust through the moving centre of mass. Isp up to 308 s | [LK] p.50, [PDS] |
| Engine type | Aerojet/Marquardt R-4D family. 183 main-engine burns, from 1.3 s to 96 min long | [BAR] |
| Which engine fired | **ME-A (prime) for every burn.** The redundant engine "was never used in flight" | [ENG] |
| Gimbal range, bell size | **Not found.** ƯỚC LƯỢNG: ±~5–7° gimbal (typical small biprop TVC); bell exit ≈0.35–0.45 m, length ≈0.6–0.9 m, judged from photos in which the bells are long and slim and roughly one-fifth of the PMS diameter | ƯỚC LƯỢNG |
| Engine cover | Retractable "baby-carriage" cover **mounted below the main engines**. Rated for at least 25 extend/retract cycles. Pyro-jettison backup. Closed whenever the engines are idle in cruise. It protects the thin thermal coatings inside the nozzles | [LK] p.50, [HEN] |
| RCS | 4 clusters × 4 = 16 hydrazine thrusters, ~1 N (0.9 N) each, in block-redundant branches of 8. Thrust is along **±Y and −Z** only, so exhaust goes ∓Y and +Z (aft). Clusters sit on booms off the PMS core next to the LEM. Hydrazine blowdown system with one recharge: 367 psia at launch, 237 psia at recharge | [HEN], [PDS] |
| Leak quirk | The prime helium regulator leaked about a month after launch (debris). Workaround: open the latch valve ~70 s before main-engine ignition | [BAR] / search summary of Spaceflight Now 2004 |
| Margins at end | about 25 % hydrazine left, under 1 % biprop. 2,950 of 2,978 kg of propellant used | [BAR], [EOM] |

### 1c. Power, booms, antennas

| Item | Value | Source |
| --- | --- | --- |
| RTGs | 3 × GPHS-RTG on the LEM. Each holds 10.9 kg PuO2 and gave ~300 W at BOM. 885 W total at launch, 633 W at end of mission | [HEN], [LK] |
| RTG envelope | 1.14 m long, 0.422 m across the fins, 8 fins | [PROJ] citing NTRS 20160001769 |
| RTG azimuths and tilt | **Not found in text.** ƯỚC LƯỢNG: three generators spread roughly evenly round the LEM, cantilevered out and down on struts. Measure the azimuths and tilt from the photos in §6 | ƯỚC LƯỢNG |
| RHUs | 82 on the orbiter and 35 on Huygens [LK] p.48. The same kit's Huygens section says 25. Conflict inside the source | [LK] |
| MAG boom | Galileo-type self-deploying coiled-longeron Astromast with a triangular section (3 fibreglass longerons). The **mast is 10.5 m**; the press kit gives the MAG boom as **11 m**. FGM (fluxgate) sits midway out; V/SHM at the tip. It deploys from a canister on top of the electronics bus (UEM). Its p.46 "13 m" figure is an outlier | [HEN], [PDS], [LK] p.47 & p.57 |
| MAG deploy | **16 Aug 1999**, two days before the Earth flyby | [MAGDS] |
| RPWS electric antennas | 3 monopoles of BeCu, silver outside and black inside, ~12 % perforated. Each is **10 m × 28.6 mm**. Eu and Ev sit at 60° to the y–z plane, and the plane holding them is rotated 37° from the x–y plane (Ex dipole is 18.52 m tip to tip). Ew is perpendicular to the Eu–Ev plane, 37° from +Z. The mechanisms sit on a bracket on the **+Y side just below the MAG boom base**. Deployed **25 Oct 1997** (a 30 h activity) | [RPWS] |
| RPWS small sensors | Search-coil assembly on a short boom from the HGA support structure on the **−X** side. Langmuir probe: 5 cm titanium sphere on a 0.8 m hinged boom from the search-coil assembly, deployed 25 Oct 1997 | [RPWS] |
| HGA | 4 m Cassegrain. Graphite-epoxy layers over aluminium honeycomb core. Built by ASI. Carries LGA1, 2 sun sensors, RADAR feeds and the Huygens S-band receive path. Bands X, Ka, S, Ku. White paint, allowable range −200 to +125 °C | [HEN], [LK] |
| LGA2 | on the orbiter body **below the Huygens attach point** (−X side) | [LK] p.51 |

### 1d. Pallets

| Pallet | Contents | Source |
| --- | --- | --- |
| Remote sensing pallet (RSP, +X side, boresights −Y) | ISS NAC + WAC, VIMS, CIRS, UVIS, 2 stellar reference units | [HEN] |
| Fields & particles pallet (FPP) | MIMI LEMMS, MIMI CHEMS, INMS, CAPS (from the Henry fig. 6 labels). MAG electronics are in a bus bay; RPWS electronics are in bay 4 | [HEN], [LK], [RPWS] |
| On the USS, not a pallet | CDA (articulated), MIMI INCA | [HEN] |

### 1e. Mass

| Item | kg | Source |
| --- | --- | --- |
| Launch total (with fuel, Huygens, adapter) | 5,712 | [LK], [EOM] |
| Separated from Centaur (best estimate) | 5,573.8 | [PDS] |
| Fueled stack without launch-vehicle adapter | ~5,577 (the adapter is therefore ≈135 kg, my subtraction) | [LK] p.46 |
| Dry, incl. Huygens system + instruments | 2,523 | [HEN], [PDS] |
| Orbiter alone, unfueled | 2,125 (also the mass at end of mission) | [LK], [EOM] |
| Propellant | 3,132 = ~1,868 NTO + ~1,132 MMH + 132 N2H4 | [LK], [HEN] (see the 1b note) |
| Huygens probe | 318 (ESA); 319 (Henry); 320 (JPL kit) | [ESAH], [HEN], [LK] |
| Probe support equipment (PSE, stays on Cassini) | 30 | [ESAH] |

## 2. Huygens

### 2a. Hardware

| Item | Value | Source |
| --- | --- | --- |
| Front shield | 2.7 m, **60° half-angle cone-sphere**, **79 kg**. AQ60 ablative tiles (silica-fibre felt with phenolic resin) bonded with CAF/730 on a CFRP honeycomb shell. Prosial on the rear. It is the decelerator: Mach ~20 → 0.6, 1 MW/m² heat flux, faces >1,500 °C | [ESAENG], [HEN], [AK] |
| Back cover | stiffened aluminium shell, 11.4 kg + 5 kg Prosial. The pilot chute pulls it off | [ESAENG], [LEB] |
| Descent module | aluminium shell: fore dome, 36 spin vanes, after cone, top platform. **Experiment platform 73 mm** and **top platform 25 mm** aluminium honeycomb. Three radial + three vertical titanium struts. One ~6 cm² vent | [ESAENG], [HEN] |
| DM diameter | 1.3 m | Wikipedia "Huygens (spacecraft)" (secondary); matches [PROJ] |
| Cruise MLI | multilayer blankets that burn off during entry | [LK] p.53 |
| SED (spin-eject device, part of the PSE) | 3 stainless springs, 3 helical guide tracks with rollers, 3 pyronuts, 3 × 19-pin umbilical connectors. **Flight values: 0.33 m/s, 7.5 rpm anticlockwise seen from the orbiter** [LEB]. Pre-launch spec: 0.3–0.4 m/s, ~7 rpm [LK] | [ESAENG], [LEB], [LK] |
| Parachutes (all disk-gap-band, nylon canopy, Kevlar lines) | **pilot 2.59 m** (porosity 13.1 %), **main 8.30 m** (22.4 %), **stabiliser 3.03 m** (22.4 %). Bridle confluence points in the Huygens frame: 1.09 / 4.33 / 4.26 m. Pilot deployed ~27 m behind the DM | [PEN], [ESAENG] |
| Radio | 2 S-band links to Cassini, channels A and B. Channel A telemetry was delayed ~6 s against B. Data rate 8,192 bps | [AK], Wikipedia |

### 2b. Release → entry

| Event | Time | Source |
| --- | --- | --- |
| Probe targeting manoeuvre (Cassini, 12 m/s) | 17 Dec 2004 | [LEB] |
| **Separation** | **25 Dec 2004 02:00 UTC** (24 Dec US time) | [LEB], [AK] |
| Orbiter deflection manoeuvre | 28 Dec 2004 (clean-up on 3 Jan 2005) | [LEB] |
| Coast | ~20 days, dormant on 3 timers | [LEB] |
| Probe wake-up | 14 Jan 2005 04:41 UTC (Table 1: 04:41:18; text: 04:41:33) | [LEB] |
| PSA receivers on Cassini | 06:50:45 → 13:37:32 UTC | [LEB] |
| **Entry interface 1,270 km** | **09:05:53 UTC**. Flight-path angle −65.4° ± 0.85° | [LEB] |
| Entry speed | **~6 km/s** [LEB]. The inertial state vector in [AAS] Table 1, (5.702, 1.919, 0.390) km/s, gives \|v\| ≈ 6.03 km/s (my calculation) | [LEB], [AAS] |
| Peak deceleration | **121.2 m/s² (≈12.4 g) at 234.9 km**; atmosphere first detected at 1,498 km | [COL] (abstract via search results; verify before quoting on screen) |
| End of hypersonic phase | ~400 m/s (Mach 1.5) within less than 5 min of entry | [LEB] |

### 2c. Descent (Lebreton Table 1; t0 = pilot-chute mortar)

| t − t0 | UTC | Event | Altitude / speed | Source |
| --- | --- | --- | --- | --- |
| −0:04:28 | 09:05:53 | Interface | 1,270 km, ~6 km/s | [LEB] |
| 0:00:00 | 09:10:21 | **t0**: mortar fires the 2.59 m pilot chute, which pulls off the back cover | ~155 km, ~Mach 1.5 (~400 m/s) | [LEB] |
| +0:00:02 | 09:10:23 | **Main chute 8.30 m deployed** | ~155 km | [LEB] |
| +0:00:32 | 09:10:53 | **Front shield released** ("30 s later") | ƯỚC LƯỢNG ~150–152 km. Pre-launch figure was "around 160 km" [HEN] | [LEB] |
| +0:00:45 | 09:11:06 | Transmitter ON | — | [LEB] |
| +0:00:50 / 0:58 | 09:11:11 / 19 | GCMS inlet / outlet caps jettisoned | — | [LEB] |
| +0:01:02 | 09:11:23 | HASI booms deployed (latest time) | — | [LEB] |
| +0:01:06 | 09:11:27 | DISR cover jettisoned | — | [LEB] |
| +0:01:30 | 09:12:51 | ACP inlet cap jettisoned | — | [LEB] |
| +0:15:00 | 09:25:21 | **Main chute released, 3.03 m stabiliser deployed** | ~120 km [ESAH] (pre-mission band 110–140 km). ƯỚC LƯỢNG ≈ 111–125 km | [LEB], [ESAH] |
| +0:31:56 | 09:42:17 | Radar altimeters on (useful below 45 km) | ~60 km | [LEB] |
| +2:25:45 | 11:36:06 | DISR surface lamp on | 700 m | [LEB] |
| **+2:27:50** | **11:38:11** | **Surface impact** | **"slightly less than 5 m/s"** (~4.5–5 m/s). Impact was like a 1 m drop on Earth; 12 cm dent, bounce, 30–40 cm skid, 5 wobbles, at rest ~10 s later | [LEB], [JPLBSW] |
| +3:40:03 | 12:50:24 | Cassini sets below the probe's horizon: end of relay, **1 h 12 min (72 min) of surface data** | — | [LEB] |
| +4:27:11 | 13:37:32 | PSA power-off | — | [LEB] |
| ~+5:42 | ~14:53 (Titan), 16:00 ERT | Last channel A carrier heard by Earth radio telescopes. Batteries were probably flat ~15:10 | — | [LEB] |

Other descent facts: duration under parachute 2 h 27 min 50 s (design envelope 2 h 15 ± 15 min; batteries sized for 153 min) [LEB], [LK]. The spin slowed faster than predicted under the main chute and **reversed direction after ~10 min**, then stayed clockwise [LEB]. ESA's highlights page rounds the descent to "2 h 28 min".

### 2d. Channel A loss [LEB Box 1]

Channel A had ultra-stable oscillators (USOs) for the Doppler Wind Experiment, and the team chose to use them for the flight. **The telecommand to power the receiver-side USO on Cassini was omitted**, so the channel A receiver had no reference and never locked. All channel A telemetry, which was not redundant, and all DWE Doppler data were lost. About **350 of 700 planned DISR images** were lost (Wikipedia, citing Nature news doi:10.1038/news050117-12). Channel B was flawless. 15 Earth radio telescopes (GBT and Parkes in real time) tracked the channel A carrier and recovered the winds. A separate issue found in 2000: the Cassini receiver firmware could not handle the Doppler-shifted bit timing, so the mission was redesigned with release in Dec 2004 instead of Nov and a high-altitude flyby geometry [LEB], Wikipedia.

## 3. Saturn Orbit Insertion, 1 Jul 2004 [ESASOI] (SCET UTC; ERT is +84 min)

| SCET (UTC) | Event |
| --- | --- |
| 30 Jun 23:47 | Turn to protective attitude: **HGA forward as a dust shield** [ESASOI], [AK] |
| 1 Jul 00:47 | **Ascending ring-plane crossing in the F–G gap**, 158,500 km from Saturn's centre, 1 h 52 min before closest approach |
| 00:57 | Turn to burn attitude |
| **01:12** | **Burn start** (7:36 pm PDT 30 Jun ERT [AK]) on ME-A |
| 02:30 | Captured into Saturn orbit (78 min into the burn) |
| 02:39 | Closest approach: 80,230 km from the centre, **19,980 km above the cloud tops** |
| **02:48** nominal / 02:49 actual | **Burn end**: **96 min** planned, ~97 min actual; **Δv = 626 m/s** |
| 04:34 | Descending ring-plane crossing |

The JPL confirmation came at 9:12 pm PDT ERT [JPLCA](https://www.jpl.nasa.gov/news/cassini-spacecraft-arrives-at-saturn/). The launch kit planned a "94-minute" burn [LK]. ESA's 1998 caption says "about 90 min" [ESA PMS image](https://www.esa.int/ESA_Multimedia/Images/1998/01/Cassini_Propulsion_Module_Subsystem). Use 96 min / 626 m/s.
ƯỚC LƯỢNG attitude in the burn: engine (+Z) pointed roughly along the velocity vector (retrograde), gimbal tracking the shifting CM. The HGA (−Z) therefore faces forward and also shields during the burn. Reasoning: a braking burn needs thrust (−Z) opposite to the velocity.

## 4. Launch (brief)

| Item | Value | Source |
| --- | --- | --- |
| Date/time | **15 Oct 1997, 08:43:00 UTC** (4:43 am EDT) | [ESALV], NASA image feature https://nasa.gov/image-feature/oct-15-1997-launch-of-cassini-to-saturn |
| Vehicle / pad | Titan IVB/Centaur, **Launch Complex 40**, CCAFS | [ESALV], [AK] |
| Stack | 55.9 m (183 ft) tall, ~1 million kg | [LK] p.33 |
| SRMUs | 2 × 3-segment, 3.2 m × 34.2 m, 312,458 kg propellant each | [LK] |
| Fairing | 20 m long, given as "5.9 m (16.7 ft)" in diameter. **These conflict** (16.7 ft = 5.1 m); the Titan IV fairing is nominally 5.08 m, so use 5.1 m | [LK] |
| Centaur | 8.9 m long, ~4.3 m (14 ft) dia, 147 kN | [LK] |
| Sequence | Centaur + Cassini separate from the Titan core at T+9 min 13 s (~203.6 km). Parking orbit 170 × 445 km. Cassini separates from Centaur at about T+42 min 40 s | [LK], ESA "The launcher" https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/The_launcher |

## 5. Mission timeline 1997–2017 (VVEJGA)

| Date (UTC) | Event | Source |
| --- | --- | --- |
| 15 Oct 1997 | Launch | §4 |
| 25 Oct 1997 | RPWS antennas + Langmuir probe deployed | [RPWS] |
| 26 Apr 1998 | Venus-1 flyby, 234 km (Wikipedia: 283 km) | [EOM], [AK] |
| 24 Jun 1999 | Venus-2 flyby, 600 km (Wikipedia: 623 km) | [EOM], [AK] |
| 16 Aug 1999 | MAG boom deployed | [MAGDS] |
| 18 Aug 1999 | Earth flyby, 1,171 km (03:28 UTC per Wikipedia) | [EOM], [AK] |
| Jan 2000 | HGA turned from Sun-shade use to Earth-pointing | [LK] |
| 30 Dec 2000 | Jupiter flyby, ~10 million km (5:12 am EST = 10:12 UTC) | [EOM] |
| 1 Jul 2004 | SOI (§3) | [ESASOI] |
| 25 Dec 2004 | Huygens release | [LEB] |
| 14 Jan 2005 | Huygens entry, descent, landing (§2) | [LEB] |
| 2008–2010 | Equinox mission | [EOM] |
| 2010–2017 | Solstice mission | [EOM] |
| 22 Apr 2017 | Last close Titan flyby → jumps the ring gap | [EOM] |
| 26 Apr 2017 | First of **22 Grand Finale dives** through the ~2,000 km gap between the planet and the rings (1,600–4,000 km above the clouds) | [EOM]; 26 Apr date from Wikipedia |
| 11 Sep 2017 | "Goodbye kiss": distant Titan flyby at 119,049 km | [EOM] |
| **15 Sep 2017** | Final plunge. Atmospheric entry ~10:30 UTC SCET at 1,920 km above the clouds; thrusters at 100 % at 1,510 km. **Loss of signal 11:55 UTC ERT** (4:55 am PDT); Wikipedia gives 11:55:46. Speed at LOS 111,637 km/h relative to Saturn | [EOM], [JPLEND] |
| Totals | 293 Saturn orbits, 127 targeted Titan flybys, 23 targeted Enceladus flybys, 183 main-engine burns, 453,048 images | [EOM] |

## 6. Reference images, drawings, colours

**Drawings and photos for modelling**
- [LK] p.47: labelled side view of the orbiter with Huygens (HGA, LGA, MAG boom, radar bay, RPWS antenna, FPP, RSP, 445 N engine, RTG, Huygens). [LK] p.53: Huygens exploded view (back cover, after cone, top platform, experiment platform, fore dome, front shield).
- [HEN] Figs. 2–7 and 15–17: cruise configuration, the 8 major mechanical assemblies, RSP, FPP, PMS photo, Huygens structure assemblies, and the top and bottom of the experiment platform.
- NASA 3D Cassini model (silhouette and layout): https://science.nasa.gov/resource/cassini-3d-model/ ; JPL SSS models: https://space.jpl.nasa.gov/models/
- JPL thermal-cloak photos (MLI look): https://www.jpl.nasa.gov/news/solar-systems-best-outfitted-spacecraft-dons-its-thermal-cloak/
- Steadman/Ray 2011 annotated spacecraft slide 43: https://science.nasa.gov/wp-content/uploads/2023/09/20110927_CHARM_SteadmanRay.pdf
- ESA Huygens final configuration (image): https://www.esa.int/ESA_Multimedia/Images/1998/01/Huygens_final_configuration ; descent module: https://www.esa.int/ESA_Multimedia/Images/2002/02/Cassini_-_Huygens_preparation_descent_module ; PMS proto-flight model: https://www.esa.int/ESA_Multimedia/Images/1998/01/Cassini_Propulsion_Module_Subsystem
- NASA "Saturn Arrival: a guide to SOI": https://science.nasa.gov/resource/saturn-arrival-a-guide-to-saturn-orbit-insertion/
- Huygens EDL diagram (chute stages, Mach 20 → 1.5): [AK] p.40

**Colours and materials**

| Part | Look | Source |
| --- | --- | --- |
| Most blankets | "shiny amber-coloured or matte-black". The outer layer is Kapton (yellow, translucent) with aluminium backing, which reads as amber. Up to 26 layers, some with Kevlar-like micrometeoroid layers | [LK] p.46, p.49 |
| HGA | white special paint (thermal) | [LK] p.49, [HEN] |
| RTG fins | dark grey/black emissive coating | [PROJ]; ƯỚC LƯỢNG from photos |
| MAG boom | dark non-metallic fibreglass lattice | [HEN], [LK] p.57 |
| RPWS antennas | silver BeCu tubes | [RPWS] |
| Huygens in cruise | blanketed. ƯỚC LƯỢNG: gold/amber aluminised MLI over the back cover, with the front-shield MLI facing outward; check against ESA images | [LK] p.53 |
| Front shield bare | AQ60 tiles. ƯỚC LƯỢNG: light grey/off-white felt with tile joints; darkens and chars after entry | [ESAENG] |

## 7. Checks on the existing project model [PROJ]

| # | Item in project | Verdict |
| --- | --- | --- |
| 1 | Height 6.8 m, HGA 4 m, 12 bays, 3 RTGs at 1.14 × 0.422 m, 16 RCS, 2 × 445 N | ✅ matches sources |
| 2 | MAG 11 m, sensors at 5.5 and 11 m | ✅ (mast 10.5 m [HEN]/[PDS]; 11 m [LK]). The mount is at y=1.64, below the bus (1.95–2.55); [HEN] puts the canister on **top of the electronics bus**. ⚠ Minor: move it up toward y≈2.5 |
| 3 | RPWS 3 × 10 m × 28.6 mm on the +Y (model −x) bracket below MAG | ✅. Check the element angles against [RPWS] (Eu/Ev at 60° to the y–z plane, plane tilted 37°; Ew 37° from +Z) |
| 4 | **Tanks**: two spheres r=0.84 m scaled 1.1 in y, so ≈2.7 m³ each | ❌ **about 2× too much volume.** Each tank is ~1.39 m³ (84,670 in³) [HEN]. Use D≈1.2 m cylinders with hemispherical ends, ~1.6 m long, or 1.385 m spheres |
| 5 | Propellant labels MMH lower, NTO upper | ⚠ follows the brief, but no source confirms it. Check the JPL cutaway |
| 6 | PMS 4.0 m tall; "upper equipment module" 0.2 m below the bus; RSP at y=0.65 (on the PMS) | ⚠ Per [HEN] the UEM is the bus **plus a conical USS**, and the RSP, CDA and RPWS mount on the USS. The model's 0.2 m cylinder should become a taller cone, and the PMS is probably too tall (ƯỚC LƯỢNG ≈3.3 m). The ledger line "4.000 m cylindrical propulsion module" reads like a diameter but is a height (radius 0.94) |
| 7 | **RCS** nozzles per cluster: radial, tangential, down, **up** | ❌ Real thrust is only along ±Y and −Z [HEN]/[PDS], so the exhausts point ∓Y (model ±x) and +Z (model −y, aft). Remove the up-firing and radial-diagonal nozzles; aim the lateral pairs along model ±x |
| 8 | Engine bells 0.47 m exit, 0.60 m long; prime/backup side by side | ⚠ unsourced (ƯỚC LƯỢNG is fine). For the film, ME-A fires every time; ME-B never flew hot [ENG] |
| 9 | Engine cover "retracted" in the 2005–17 pose | ✅ allowed, but in cruise it stayed **closed** except at burns [LK]. For the film, open it before SOI and close it afterwards |
| 10 | Huygens 2.7 m shield, 60°, DM 1.3 m, 73/25 mm platforms, 36 vanes, chutes 8.3 / 3.03 m | ✅. Pilot chute = 2.59 m [PEN] |
| 11 | Brief's SED "0.35 m/s, 7 rpm" | ⚠ Flight values are **0.33 m/s and 7.5 rpm** [LEB]; 0.35 m/s appears only on Wikipedia |
| 12 | Huygens "320 kg" | ⚠ ESA flight figure is 318 kg + 30 kg PSE. 320 kg is the JPL press-kit round number |
