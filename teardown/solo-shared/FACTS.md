# Solar Orbiter — FACTS (teardown page + ~75 s film)

Research date 01/12/2026. Every number carries a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate or not re-read this session (reason given), **[!]** sources conflict (all values listed, with the one to use).
Abbreviations: SRF = SOLO spacecraft reference frame; GAM = gravity-assist manoeuvre; V1…V8 = Venus GAMs, E1 = Earth GAM; HS = heat shield; RSW = remote-sensing window; NMP/EMP = nominal/extended mission phase; MLI = multi-layer insulation; OBJ = the ESA SPICE 3D models (§0b).

## Sources (short keys)

| Key | Source |
| --- | --- |
| [MUL] | D. Müller et al. 2020, "The Solar Orbiter mission — Science overview", A&A 642, A1 (read in full as arXiv:2009.00861v1): https://arxiv.org/pdf/2009.00861 . Table 1 (mission summary), Sect. 3 (spacecraft, heat shield), Sect. 4 (instruments), Sect. 5 (mission design) |
| [GM] | C. García Marirrodriga et al. 2021, "Solar Orbiter: Mission and spacecraft design", A&A 646, A121: https://www.aanda.org/articles/aa/full_html/2021/02/aa38519-20/aa38519-20.html . **Full text not reached** (aanda.org returned 403 to every fetch; not open-access in OpenAlex). Only search-result snippets used, tagged [E] |
| [FK] | ESA SPICE frames kernel **solo_ANC_soc-sc-fk_V10.tf** (v1.0, 03 Jun 2026): https://spiftp.esac.esa.int/data/SPICE/SOLAR-ORBITER/kernels/fk/solo_ANC_soc-sc-fk_V10.tf |
| [OBJ] | ESA SPICE 3D models (Blender 2.81 OBJ, vertices in **km**): https://spiftp.esac.esa.int/data/SPICE/SOLAR-ORBITER/misc/models/ — solo_sc_bus_v00.obj (bus + heat shield + RPW antennas, in SRF), solo_sc_hga_v00.obj, solo_sc_boom_v00.obj, solo_sc_boom_swaeas_v00.obj, solo_sc_sa+y_v00.obj, solo_sc_sa-y_v00.obj (in their own unit frames). No readme in misc/ (only documents/SOL-SGS-TN-0017_ANCData_0.3.pdf, not read). Bounding boxes measured this session |
| [ESA-HS] | ESA, "Shielding Solar Orbiter from the Sun", 28 Jan 2020: https://www.esa.int/articles/shielding-solar-orbiter-from-the-sun |
| [ESA-FS] | ESA, "Solar Orbiter factsheet": https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_factsheet |
| [ESA-PF] | ESA, "Solar Orbiter perihelia and flybys" (page dated 12 May 2022, "dates subject to change"): https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_perihelia_and_flybys |
| [ESA-POLE] | ESA, "Solar Orbiter gets world-first views of the Sun's poles", 11 Jun 2025: https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_gets_world-first_views_of_the_Sun_s_poles |
| [ESA-V4] | ESA Operations, "Solar Orbiter ready for close encounter with Venus" (Feb 2025; via search results): https://www.esa.int/Enabling_Support/Operations/Solar_Orbiter_ready_for_close_encounter_with_Venus ; EPSC-DPS2025-302 abstract (378 km): https://meetingorganizer.copernicus.org/EPSC-DPS2025/EPSC-DPS2025-302.html |
| [ESA-V1] | ESA, "Solar Orbiter prepares for festive Venus flyby" (Dec 2020; via search results): https://www.esa.int/About_Us/ESAC/Solar_Orbiter_prepares_for_festive_Venus_flyby |
| [ESA-V3] | ESA, "Coronal mass ejection hits Solar Orbiter before Venus flyby" (Sep 2022; via search results): https://esa.int/Enabling_Support/Operations/Coronal_mass_ejection_hits_Solar_Orbiter_before_Venus_flyby |
| [NASA-V2] | NASA blog on the 9 Aug 2021 flyby, "within 4,967 miles (7,995 kilometers)" (via search results): https://www.nasa.gov/?p=435004 |
| [ESA-E1] | ESA, "Solar Orbiter returns to Earth before starting its main science mission" (Nov 2021; via search results): https://esa.int/About_Us/ESAC/Solar_Orbiter_returns_to_Earth_before_starting_its_main_science_mission |
| [HZ] | JPL Horizons API, target −144 (source SOLO_ESA, trajectory **solo_ANC_soc-orbit-stp_20200210-20301120_435_V1_00592**, object page revised 03 Nov 2026), queried 01 Dec 2026: https://ssd.jpl.nasa.gov/api/horizons.api . Future dates = ESA planning trajectory |
| [RB] | ESA/SRE(2011)14 "Solar Orbiter Definition Study Report" (Red Book), Jul 2011 (pre-build design): https://sci.esa.int/documents/34903/36699/1567255601145-Solar-Orbiter_RB_Issue_1_2011-07-22.pdf |
| [NTRS draft] | Pre-launch Solar Orbiter science paper draft on NASA NTRS (2.5 × 3.0 × 2.5 m; "feed-throughs … with individual doors"): https://ntrs.nasa.gov/api/citations/20140000881/downloads/20140000881.pdf |
| [EOP] | eoPortal "Solar Orbiter Mission" (secondary; mixes old design studies with flight facts): https://www.eoportal.org/satellite-missions/solar-orbiter-mission |
| [METIS] | ESA Cosmos, "Metis anomaly & rescue" (2026): https://www.cosmos.esa.int/web/solar-orbiter/metis-anomaly-and-rescue |
| [SPC] | Space & Defense, "ESA approves mission extensions…", 12 Jun 2026: https://spaceanddefense.io/esa-approves-mission-extensions-and-adopts-arrakihs-fast-class-science-mission/ |
| [WIKI] | Wikipedia "Solar Orbiter" (secondary; rev. oldid 1384652311): https://en.wikipedia.org/wiki/Solar_Orbiter |
| [CAMP] | Chitta et al. 2021 A&A 656 L4 + MPG "Campfires on the Sun" (via search results): https://www.mpg.de/16788408/0427-aero-solar-corona-a-close-look-at-the-smallest-flares-151060-x |
| [SWB22] | ESA, "Solar Orbiter solves magnetic switchback mystery" (2022); Telloni et al. 2022 ApJL 936 L25 (via search results): https://www.esa.int/Science_Exploration/Space_Science/Solar_Orbiter/Solar_Orbiter_solves_magnetic_switchback_mystery |
| [SWB26] | Universe Magazine, 9 Oct 2026, on Coburn et al. 2026 Nature Astronomy: https://universemagazine.com/en/solar-orbiter-investigates-mysterious-zigzags-in-the-suns-magnetic-field/ |
| [WIND24] | ESA, "ESA's Solar Orbiter traces solar wind to its source", 28 May 2024; Yardley et al. 2024 Nat. Astron., doi:10.1038/s41550-024-02278-9 (via search results) |
| [FLARE26] | ESA UK, "UK-backed Solar Orbiter sheds new light on solar flares", 21 Jan 2026: https://www.esa.int/Space_in_Member_States/United_Kingdom/UK-backed_Solar_Orbiter_sheds_new_light_on_solar_flares |
| [SUN] | NASA NSSDC Sun fact sheet: https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html |
| [VEN] | NASA NSSDC Venus fact sheet (Venus R = 6,051.8 km; Earth mean R 6,371.0 km, equatorial 6,378.1 km): https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html |

## 0. Coordinate frame (use this for one-input-time rigging)

### 0a. SOLO_SRF (from [FK], quoted)

- **+X** = longitudinal axis, "positive towards the heatshield" = **toward the Sun** in normal attitude. [S] [FK]
- **−Y** "pointing towards the Service Module panel"; the FK's −Y diagram is labelled "Science deck side". [MUL] Fig. 14 says the **−Y side panel** carries the white payload radiators (SORAs) and EPD/SIS, and [FK] puts EPD/SIS "on the −Y side panel". [S]
- **+Z** completes the right-handed frame and points **toward the MGA** (and RPW antenna 1). [S] [FK]
- **Origin** = intersection of the launcher axis with the launcher-separation plane, i.e. **at the rear (anti-Sun) face, x = 0**. [S] [FK]. The central ring on the back is the launch adapter [MUL] (1194 mm standard adapter [RB]). [S]
- Solar-array wings point **±Y** (frames SOLO_SA+Y / SOLO_SA−Y; rotation axis parallel to SRF Y; cells face +X at zero angle). [S] [FK]
- Sun-pointing: FDIR keeps +X within **6.5°** of the Sun after any credible failure [RB]; the shield is sized for an **8° half-cone** shadow (search snippet of a mission-design paper) [E]; worst case "no more than **eight degrees** of depointing for **50 seconds** maximum" [ESA-HS] [S].

### 0b. Positions in SRF (metres)

| Part | Position / size | Source |
| --- | --- | --- |
| Bus core (box) | x **0 → 2.20**, y **±0.98**, z **±1.30** → **2.20 × 1.97 × 2.60 m** | [OBJ] bus model, vertices with x < 2.2 [D] |
| Heat-shield base (honeycomb + MLI) | plane at x ≈ **2.30–2.38**; ≈ 2.3 (y) × 2.97 (z) m | [OBJ] slices [D] |
| Heat-shield front (Sun) layer | plane at x ≈ **2.60–2.64**; **2.55 (y) × 3.10 (z) m** | [OBJ] slice x ≥ 2.60 [D] |
| Gap check | front − base = 2.62 − 2.37 ≈ **0.25 m** (ESA: 24.5 cm); base − bus front = 2.30 − 2.20 ≈ **0.10 m** (ESA: 10 cm) | [D] vs [ESA-HS] — the OBJ matches the sourced gaps |
| Shield orientation | Long side **3.1 m along Z**, short side **≈2.4–2.55 m along Y** | [D] from [OBJ] + [ESA-HS] 3.1 × 2.4 |
| HGA interface (URF origin) | **(0.4002, 0.1459, −0.8782)**; on the "−X panel … in the corner with the −Z panel" | [FK] [S] |
| HGA gimbal centre (az/el axes cross) | **(0.125, 0.1459, −1.1193)**; 2 DOF (azimuth about +Z, elevation about +Y of the gimbal frames); safe = canonical upright = az 0°, el −90° | [FK] [S] |
| HGA dish | Ø **1.10 m** (model extent 1.103 m); model reaches **2.05 m** from interface to dish rim along its boom | [OBJ] hga model [D] |
| MGA root | **(0.5405, −0.3569, 1.3337)** on the **+Z panel, −X corner**; 1 DOF hinge about **+Y**; URF +X = SRF +X rotated **−112°** about +Y; elevation range **0 → 210°**, nominal boresight at **22°**, safe position **0.5°** | [FK] [S] |
| LGA +Z | (0.85351, −0.64433, 1.18275) | [FK] [S] |
| LGA −Z | (1.94725, 0.5581, −1.46296) | [FK] [S] |
| RPW ANT 1 | on the **+Z** panel, deployed along **+Z** | [FK] [S] |
| RPW ANT 2 / ANT 3 | on the **+Y / −Y** panels; direction = +Z rotated by **∓125°** about +X (so the three form a "Y" seen from the Sun, 120–125° apart) | [FK] θ = 125° [S] |
| RPW tips in model | ANT1 tip (1.65, 0, **8.67**); ANT2/3 tips (1.63, **±6.98, −5.39**); antennas sit at x ≈ 1.6–1.7 | [OBJ] [D]; tip angle atan2(6.98, −5.39) = 127.7° ≈ θ |
| Solar-array wing | yoke → tip **8.06 m** along ±Y, width **1.28 m**, thickness 0.04 m | [OBJ] sa±y models [D] |
| Yoke root | **|y| ≈ 0.94 m** each side (≈ bus side wall at 0.98) | [D]: (18 m span [ESA-FS] − 2 × 8.06)/2 = 0.94 |
| Instrument boom | **4.4 m** deployed, inboard + outboard segment joined by a hinge; root at the "**+Y−Z tripod**"; "mounted on the **−X face**", placing EAS in the spacecraft's shadow | [FK] [S]. Model length 4.10 m (4.104 incl. hardware) [OBJ] [D] |
| Boom sensor order (root → tip) | **MAG-IBS → RPW-SCM → MAG-OBS → SWA-EAS (tip)**; OBS ≈ **3 m** further out than IBS | [FK] diagram + MAG text [S]; [MUL] Fig. 15 [S] |
| Boom direction | Anti-Sun (−X) with a slight rise toward +Z in the FK −Y view | [E] read off the FK ASCII diagram |
| SWA-PAS | **−Z side near the +Y edge**, FOV centre ∥ +X, through a **cut-out in a shield corner** ("bottom corner") | [FK] + [MUL] Fig. 14 [S] |
| SWA-HIS | second forward corner ("top corner"), own shield cut-out | [MUL] [S]; top = +Z [D] since PAS is on −Z |
| Remote-sensing bench | EUI, Metis, PHI, SPICE, STIX on **one panel immediately behind the shield**, each with its electronics box just behind it | [RB] [S]; [MUL] "mounted on one side panel inside the spacecraft body" [S] |
| SoloHI | external, looks **over the rear edge of the shield**, FOV centre offset **22.5°** from Sun centre | [MUL] [S]; which edge (±Y/±Z): [E] Fig. 13 says "right edge" from the front |
| EPD/SIS | two-telescope unit on the **−Y** side panel near the top edge | [FK], [MUL] Fig. 14 [S] |

Note [S]: the FK says "The origin of the frames … are not implemented"; the coordinates above are printed in its text, not loaded by SPICE.

## 1. The spacecraft

| Item | Value | Source |
| --- | --- | --- |
| Body size | **2.5 m × 3.1 m × 2.7 m** ("launch configuration, i.e. with folded solar arrays") | [MUL] Table 1, [ESA-FS], [WIKI] [S]. [!] older design: 2.5 × 3.0 × 2.5 m [EOP], [NTRS draft] — use 2.5 × 3.1 × 2.7 |
| What the three numbers are | **2.5 ≈ shield width (Y), 3.1 = shield height (Z), 2.7 ≈ depth x 0 → 2.64 incl. shield** | [D] from [OBJ] §0b; [E] the sources do not label the axes |
| Wingspan | **18 m** with arrays deployed | [MUL], [ESA-FS] [S]; [D] 2 × (0.94 + 8.06) = 18.0 |
| Structure | Three-axis stabilised, "built around a **central cylinder**" | [MUL] [S] |
| Launch mass | **[!] 1,720 kg** [MUL] (text and Table 1); **1,800 kg** [ESA-FS], [WIKI] (also the launcher's separated-mass limit in [RB]); **1,750 kg** "fully fuelled" in [GM] (search snippet only). **Use 1,720 kg** (post-launch paper by the mission scientists); say "≈1.8 tấn" on screen | [S]/[!] |
| Propellant | **248.7 kg** = **149.0 kg N2O4 + 99.7 kg MMH** | [MUL] Table 1 [S] |
| Dry mass | **≈ 1,471 kg** = 1,720 − 248.7 | [D] |
| Payload | **209 kg** (10 instruments) | [MUL], [ESA-FS] [S] |
| Payload power | **180 W** | [ESA-FS], [RB] [S] |
| Propulsion | Bipropellant; redundant suite of **10 N** thrusters (safe mode, wheel off-loading, ΔV); **9 thrusters per branch** [EOP]; **4 reaction wheels**; 2 star trackers; fine Sun sensors | [RB], [EOP] [S]; count from secondary source |
| Pointing stability | **1″ over 10 s** (RPE requirement) | [RB] [S] |
| Memory | SSMM up to **549 Gbit** (823 Gbit with redundant bank) — design value | [RB] [S] (2011 design) |
| Downlink | Dual X-band, **150 kbit/s at 1 AU** (requirement; higher in flight) | [MUL] [S] |
| Builder / ops | Airbus Defence and Space; operated from ESOC Darmstadt, science ops at ESAC | [MUL] acknowledgements [S] |

## 2. The heat shield

| Item | Value | Source |
| --- | --- | --- |
| Size | **3.1 m × 2.4 m** | [ESA-HS] [S]; model 3.10 × 2.55 [D] |
| Front layer | Titanium foil **0.05 mm (50 µm)** thick, "around the width of a human hair" | [ESA-HS], [MUL] [S] |
| Coating | **SolarBlack**, black **calcium phosphate** chemically bonded to the titanium (Enbio, Ireland); electrically conductive; does not flake or outgas. No white coating survived the UV tests | [MUL], [ESA-HS] [S] |
| Why black | Bare titanium would run at **700 °C**; black coating keeps it at ~500 °C | [ESA-HS] [S] |
| Outer stack | **[!]** "**20** thin layers of titanium foil" [MUL] vs "0.05 mm foil … backed up by **18** layers of titanium MLI" [ESA-HS] (= 19 sheets). Use "~20 lớp titan" | [S]/[!] |
| Gap 1 | **24.5 cm** between the outer stack and the base; heat radiates **sideways** out of this gap | [ESA-HS], [MUL] [S] |
| Front attachment | **10 star-shaped brackets** join the top layer to the base | [MUL] [S] |
| Base | **5 cm-thick aluminium-core honeycomb** panel + **28 layers** of lower-temperature MLI, rated to **300 °C** | [MUL], [ESA-HS] [S] |
| Gap 2 | **10 cm** between the base and the spacecraft (+X panel) | [ESA-HS] [S] |
| Mount to bus | **10 titanium "blades", 1.5 mm thin** | [MUL], [ESA-HS] [S] |
| Front temperature | ~**500 °C** at perihelion [MUL]; max **520 °C** [ESA-HS]; "tested to withstand up to 500 °C" [ESA-FS]; reached about 500 °C at the Mar 2022 perihelion [EOP]. Use **500 °C** | [S] |
| Temperature range | **20 °C at launch → > 500 °C** in flight, so the shield is built flexible | [ESA-HS] [S] |
| Solar flux | "about **17,500 W/m²**", **13×** Earth's | [ESA-HS], [MUL], [ESA-FS] [S]; [RB] "up to **12.7** Earth solar constants" [S] |
| Flux check | 1,361 / 0.28² = **17,360 W/m²** (12.76 ×); at the deepest planned perihelion 0.2808 AU: 1,361 / 0.2808² = **17,260 W/m²** | [D] (§8) |
| Power on the shield | **110,000 W** hits the front; only **6 W** reaches the main structure | [ESA-HS] [S] |
| Area check | 17,500 × 3.1 × 2.4 = 130 kW > 110 kW → the effective front area is ≈ 6.3 m² (corner cut-outs, holes) | [D]; [E] reason for the difference |
| Back-side / bus flux limits | ≤ **30 W** radiative + ≤ **15 W** conductive into the bus | [EOP] [S] (design requirement, secondary) |
| Back face temperature | **No flight number found.** Base MLI rated ≤ 300 °C [S]; bus behind kept at normal equipment temperatures [E] — do not put a number on screen | — |
| Corner cut-outs | **2 of 4 corners**: SWA/HIS (top) and SWA/PAS (bottom) | [MUL] Fig. 14 [S] |

### 2a. Feedthroughs ("peepholes") and doors

| Item | Value | Source |
| --- | --- | --- |
| Count | "a set of **eight** 'feedthrough lines' topped with **hinged** protective covers" | [ESA-HS] [S] |
| Count check | EUI **3** telescopes (FSI, HRI-EUV, HRI-Lyα) + PHI **2** (FDT, HRT) + Metis **1** + SPICE **1** + STIX **1** = **8** | [D] from [MUL] §4.2; [RB] lists EUI, METIS, PHI, SPICE, STIX as the feed-through instruments [S] |
| Door type | **[!]** "hinged" [ESA-HS] vs "**sliding** doors" [MUL]. Metis's door "stopped about **12 degrees** into its motion" [METIS] → angular travel. **Use: hinged/rotating flap** | [!] |
| Which have doors | "most of" the feed-throughs [MUL]; EUI has **3** doors [search: EUI door paper] [S]; STIX door: **not found** [E] (X-ray windows may need none) — show 7 doors + STIX window as an option, label unverified | [S]/[E] |
| Door rule | SPICE's own door may only move while the **outer HS door is closed** | SPICE instrument paper (arXiv:1909.01183, via search) [S] |
| Door gap | Doors are titanium, ≈ **1 mm** above the feed-through | [EOP] [S] (secondary) |
| Purpose | Closed if an instrument fails (protects the rest of the spacecraft); "intended to be open throughout the majority of the mission" | [ESA-HS], search snippet [S] |
| 2026 drama (Metis) | **27 Feb 2026** at perihelion (0.29 au) Metis's HS door failed to open; on **8 Mar** it stuck at ~**12°**, still covering the aperture; reopened on **26 May 2026** at aphelion (**0.9 au**, colder; one-way light time ~**15 min**); onboard rules changed so it will not close again; science resumed **29 Jun 2026**. Root cause not found; thermo-elastic effects suspected | [METIS] [S] |

## 3. Solar arrays, antennas, boom

| Item | Value | Source |
| --- | --- | --- |
| Arrays | **2 wings**, single-sided, **6 panels** total, each **2.1 × 1.2 m** (3 per wing) | [MUL], [ESA-FS] [S] |
| Panel area | 6 × 2.1 × 1.2 = **15.1 m²** | [D] |
| Rotation | Each wing rotates about its **longitudinal (yoke) axis** (∥ SRF Y) to manage temperature, "particularly important during closest approach" — near perihelion the cells are turned toward edge-on | [MUL], [FK], [RB] [S] |
| Tilt / temperature limits | **[!]** expected operating temperature **230 °C** [EOP]; arrays kept "below **300 °C**" (space.com, via search); an older design paper: tilt "not more than **70°**" (via search). No as-flown tilt schedule found. On screen: "nghiêng gần như nằm ngang với tia nắng" without a number | [E]/[!] |
| Cells | Triple-junction GaAs on carbon/carbon substrate; surface mixes **OSR mirrors and cells**, design from BepiColombo MPO | [EOP], [RB] [S] |
| Back side | Covered with **conductive foil** against charging | [MUL] [S] |
| HGA | "High-Temperature HGA", reflector from BepiColombo; **titanium treated with SolarBlack**; fully articulated (2 axes) | [MUL], [RB], [FK] [S] |
| HGA size | **Ø ≈ 1.1 m** | [OBJ] 1.103 m [D] |
| HGA stow | "may have to be folded several times … to place it in the **shade** of the spacecraft"; in cruise/science configs "the HGA may be **stowed behind the shadow**" (of the shield) | [RB] [S]; [WIKI] "can be folded in for heat-shield protection" [S] |
| MGA | Backup for HGA; 1 DOF, 0–210°, on the +Z panel | [FK] [S] |
| LGAs | 2: on +Z and −Z panels | [FK] [S] |
| Instrument boom | **4.40 m**; carries **SWA-EAS** (tip), **MAG-OBS**, **RPW-SCM**, **MAG-IBS** | [MUL], [FK], [ESA-FS] [S] |
| RPW antennas | **3 × 6.5 m**; each is a stacer antenna deployed from the tip of a **rigid 1 m boom**; perpendicular to the Sun line ("pointing radially outwards" in the front view) | [MUL], [ESA-FS] [S] |
| Radiators | White **SORA** payload radiators on the −Y side panel; HGA side (−Z) is radiator-free and MLI-covered (design) | [MUL], [RB] [S] |

## 4. The 10 instruments (6 remote-sensing + 4 in-situ)

| Instrument | One line | Where mounted | Source |
| --- | --- | --- | --- |
| **EUI** (Extreme Ultraviolet Imager) | 3 telescopes: FSI (full Sun, 17.4 + 30.4 nm, **3.8°** FOV), HRI-EUV 17.4 nm and HRI-Lyα 121.6 nm, pixel footprint down to **(100 km)²**, ~1 s cadence | inside, behind 3 feedthroughs | [MUL] [S] |
| **Metis** | Coronagraph: visible (580–640 nm) + UV Lyman-α corona, **1.7–9 R☉** | inside, 1 feedthrough | [MUL] [S] |
| **PHI** (SO/PHI) | Magnetograph: vector magnetic field + velocity of the photosphere, Fe I **617.3 nm**; full-disc + high-res (17′ × 17′) telescopes | inside, 2 feedthroughs | [MUL] [S] |
| **SPICE** | EUV imaging spectrograph: plasma temperature, composition, flows | inside, 1 feedthrough | [MUL] [S] |
| **STIX** | Hard X-ray imager **4–150 keV**, 32 CdTe detectors behind tungsten grids | inside, 1 feedthrough | [MUL] [S] |
| **SoloHI** | Heliospheric imager: white light, **20°** half-angle, inner edge **5°** from Sun | **outside**, looks past the shield edge | [MUL] [S] |
| **EPD** | Energetic particles, few keV to **450 MeV/n**; sensors STEP, EPT-HET 1 & 2, SIS | body; SIS on −Y panel | [MUL], [FK] [S] |
| **MAG** | Dual fluxgate magnetometer, 16 vectors/s normal, 64 burst, ~**5 pT** precision | boom (IBS + OBS) | [MUL] [S] |
| **RPW** | Radio + plasma waves; 3 electric antennas + search-coil magnetometer (SCM), radio up to 16 MHz | antennas on +Z/+Y/−Y; SCM on boom | [MUL], [FK] [S] |
| **SWA** | Solar wind: EAS (electrons, boom tip), PAS (protons/alphas), HIS (heavy ions) | EAS on boom; PAS + HIS at shield corners | [MUL], [FK] [S] |

## 5. Launch

| Item | Value | Source |
| --- | --- | --- |
| Date/time | **10 Feb 2020, 04:03 UTC** (= 11:03 Hà Nội time [D]) | [MUL] [S] |
| Rocket | **Atlas V 411** (AV-087), NASA-provided, ULA | [MUL], [WIKI] [S] |
| Site | Cape Canaveral **SLC-41** | [EOP], [WIKI], [HZ] [S] |
| Separation | ~**53 min** after liftoff | [WIKI] [S] (secondary) |
| First signal | New Norcia, 06:00 CET (05:00 UTC) | [EOP] [S] |

## 6. Trajectory

### 6a. Gravity assists (closest approach computed from [HZ], altitude = range − body radius [VEN])

| # | Date (UTC) | Closest approach (UTC) [HZ] | Altitude | Published value | Effect |
| --- | --- | --- | --- | --- | --- |
| V1 | 27 Dec 2020 | **12:39:20** | 13,488.6 − 6,051.8 = **7,437 km** [D] | "some 7,500 km from the cloud tops", 12:39 UTC [ESA-V1] [S] | lowers perihelion |
| V2 | 09 Aug 2021 | **04:41:09** | 14,046.8 − 6,051.8 = **7,995 km** [D] | **7,995 km** [NASA-V2] [S] | lowers perihelion |
| E1 | 27 Nov 2021 | **04:30:31** | 6,832.0 − 6,371.0 = **461 km** (mean R) / 454 km (equatorial) [D] | **460 km** over N. Africa/Canaries [ESA-E1]; Horizons note: ~454 km over 31.11° N, 347.62° E (Atlantic, ~420 km W of Marrakesh) [HZ] [S] | start of nominal mission; riskiest ESA flyby (crossed GEO ring + LEO debris) [ESA-E1] |
| V3 | 04 Sep 2022 | **01:26:28** | 12,499.5 − 6,051.8 = **6,448 km** [D] | 12,500 km from centre, "roughly 6,000 km" from surface [ESA-V3] [S] | starts resonance orbits, perihelion → 0.29 AU |
| V4 | 18 Feb 2025 | **20:48:46** | 6,429.6 − 6,051.8 = **378 km** [D] | **[!]** 379 km at 21:48 CET [ESA-V4]; 378 km (EPSC abstract in [ESA-V4]) — use **379 km** (ESA) | inclination **7.7° → ~17°** [ESA-V4], [ESA-PF] [S] |
| V5 | **24 Dec 2026** (upcoming, 23 days from today) | **22:57:48** (planning trajectory) | 6,996.8 − 6,051.8 = **945 km** [D] | **[!]** [WIKI]: 950 km at 23:04 UTC; ESA: date only. Use **~950 km, ~23:00 UTC** (05:58 on 25 Dec Hà Nội time [D]) | inclination → **24°**, "start of the high-latitude mission" [ESA-PF], [ESA-POLE] [S] |
| V6 | 18 Mar 2028 | 08:16:18 (planning) | **350 km** [D] | date [ESA-PF] [S] | extended mission |
| V7 | 10 Jun 2029 | 17:41:23 (planning) | **350 km** [D] | date [ESA-PF]; "from 10 June 2029 … 33°" [ESA-POLE] [S] | → **33°** |
| V8 | 03 Sep 2030 02:58 UTC (planning) | — | **2,621 km** [D] | **[!]** [ESA-PF] lists 02 Sep 2030; [MUL] counts only **7** Venus GAMs + 1 Earth (V7 = last). Treat V8 as post-2030 planning | not needed for the film |

Notes: the 350 km values are planning targets, subject to change [ESA-PF] [E]. Hà Nội = UTC+7.

### 6b. Perihelia and inclination

| Item | Value | Source |
| --- | --- | --- |
| First perihelion | 15 Jun 2020, **0.52 AU** ([MUL]: 0.51) | [ESA-PF], [HZ] 0.516 [S] |
| First close perihelion | **26 Mar 2022, 0.32 AU** (inside Mercury's orbit) | [ESA-PF], [HZ] 0.3226 [S] |
| Perihelia Oct 2022 – Sep 2024 | **0.29 AU** (HZ: 0.2926) | [ESA-PF], [HZ] [S] |
| Perihelia Mar 2025 – Aug 2026 | 0.29 AU (HZ: **0.2942**); latest: **19 Aug 2026** [HZ] / 18 Aug [ESA-PF] | [S] |
| Next perihelion | **07 Feb 2027, 0.2808 AU** — the mission's first **0.28 AU** pass (then 06 Jul and 03 Dec 2027) | [HZ], [ESA-PF] [S] |
| Speed at 0.28 AU | ≈ **68.6 km/s** (≈ 247,000 km/h) heliocentric | [HZ] vectors 07 Feb 2027 [D] |
| Orbital period | 150–180 days (resonances 5:4, 4:3, 3:2 with Venus → 180, 169, 150 d) | [MUL] [S] |
| Max heliographic latitude reached per year | 2020–2024: ≤ **8.0°**; 2025: **16.84°** (ESA rounds to 17°); 2026: 16.85°; 2027: **23.5°**; 2028: 29.6°; 2029: **33.0°** (first on 24 Jul 2029, matching [MUL]) | [HZ] sub-observer latitude on the Sun [D] |
| [!] 24° milestone | [MUL]: 24° first reached **28 Jan 2027**; current [HZ] trajectory peaks at **23.5°** in 2027 (first ≥ 24° only in Apr 2028). Use "**~24°**" | [!] |
| First polar view | South pole seen from **15° (16–17 Mar 2025)** and **17° (22–23 Mar 2025)** below the solar equator | [ESA-POLE] [S] |
| Today (01 Dec 2026) | **0.864 AU** from the Sun, heliographic latitude **+3.95°**, **0.613 AU** from Earth (one-way light time 0.613 × 499 s ≈ **5.1 min**), Sun–Earth–SolO angle 60° | [HZ] [S]/[D] |
| Mission extension | ESA's SPC (Tenerife, **10–11 Jun 2026**) endorsed extending **13 missions incl. Solar Orbiter**; no end date published that I found | [SPC] [S]; end date [E] (Wikipedia: "potential extension until 2030") |

## 7. Key science results (dated)

| Result | Date | Numbers | Source |
| --- | --- | --- | --- |
| **"Campfires"** — tiny EUV flares everywhere on the quiet Sun | first shown in ESA release **Jul 2020** (data 30 May 2020, ~0.55 AU) | **400–4,000 km** across, lasting **≤ ~200 s** in the sample, **1,000–5,000 km** above the photosphere | [CAMP] [S] (via search) |
| **First switchback seen in the corona** (Metis) | image **25 Mar 2022**, paper Sep 2022 | S-shaped kink above an active region; formation by interchange reconnection favoured | [SWB22] [S] (via search) |
| **Solar wind traced to its source** | release **28 May 2024** (data 1–9 Mar 2022, ~75 million km from the Sun) | slow wind from where open and closed fields meet | [WIND24] [S] (via search) |
| **First images of the Sun's poles** (PHI, EUI, SPICE) | release **11 Jun 2025** (data 16–23 Mar 2025) | 17° below the equator; **both magnetic polarities** at the south pole (solar maximum mess); SPICE first flow maps; C ions at **32,000 °C**; full pole-to-pole dataset "by Oct 2025" | [ESA-POLE] [S] |
| **Flares start as "magnetic avalanches"** (EUI every **2 s**) | release **21 Jan 2026** (flare of 30 Sep 2024 perihelion) | weak disturbances that rapidly avalanche; plasma "blobs" keep raining down; **40 min** build-up | [FLARE26] [S] |
| **Switchback composition → hot closed loops** (SWA heavy ions) | release **~8–9 Oct 2026** (Coburn et al., Nature Astronomy) | highly charged **O and C** ions inside a large switchback, sampled ~halfway between Sun and Earth; supports interchange reconnection | [SWB26] [S]; event date 2 Mar 2022 [E] (secondary blog via search) |
| Polar fields drifting poleward | Nov 2025 | **10–20 m/s** | [WIKI] [S] (secondary, not verified at the source) |

## 8. Sun numbers for a scene

| Item | Value | Source |
| --- | --- | --- |
| Sun radius | **695,700 km** | [SUN] [S] |
| Photosphere | **5,772 K** | [SUN] [S] |
| Solar constant | L/(4π·AU²) = 3.828e26 / (4π × (1.496e11)²) = **1,361 W/m²** | [SUN] luminosity [D] |
| 0.28 AU | 0.28 × 149.598 million km = **41.9 million km** (ESA: "about 42 million km") | [D], [ESA-FS] [S] |
| 0.2808 AU (07 Feb 2027) | **42.0 million km** | [D] |
| 0.29 AU (2022–2026 perihelia) | **43.4–44.0 million km** | [D] |
| Angular diameter from 0.28 AU | 2·asin(695,700 / 41.89e6) = **1.90°**; Horizons at 0.2808 AU: 6,831″ = **1.90°** | [D], [HZ] [S] |
| Angular diameter from 0.29 AU | Horizons 6,521–6,557″ = **1.81–1.82°** | [HZ] [S] |
| From Earth (1 AU) | **1,919″ = 0.533°** | [SUN] [S] |
| Size ratio | 1.90 / 0.533 = **3.6× wider**, 3.57² = **12.7× brighter** (= [RB]'s "12.7 solar constants") | [D] |
| Flux at 0.28 AU | **17,360 W/m²** (ESA rounds 17,500; "13×") | [D], [ESA-HS] |
| Mercury comparison | 0.28 AU < Mercury's perihelion (0.307 AU) [E: Mercury value from memory, not re-read] → "gần hơn cả Sao Thủy" is supported by ESA: perihelion "within the orbit of Mercury" [ESA-FS] [S] | |
| Sun from today's position (0.864 AU) | 2,220″ = **0.62°** | [HZ] [S] |

## 9. Ten caption facts (Vietnamese, each tied to a tagged number)

1. **"Tấm khiên chỉ dày bằng sợi tóc ở lớp ngoài cùng — 0,05 mm titan."** → §2 front layer 0.05 mm [S]
2. **"Mặt trước khiên nóng tới ~500 °C — nóng gấp đôi lò nướng pizza."** → §2 500 °C [S]; pizza oven ~250 °C [E] (comparison, not sourced; drop if unsure)
3. **"110.000 W ánh nắng đập vào khiên — chỉ 6 W lọt vào bên trong."** → §2 [ESA-HS] [S]
4. **"Ở 42 triệu km, Mặt Trời trông to gấp 3,6 lần và chói gấp 13 lần so với từ Trái Đất."** → §8 1.90° vs 0.533°, 13× [D]/[S]
5. **"Lớp áo đen bằng canxi photphat — chính chất làm nên xương người."** → §2 SolarBlack = black calcium phosphate [S]; "like bone" [E] (calcium phosphate is the bone mineral; not stated in the sources read)
6. **"8 'lỗ nhìn trộm' xuyên qua khiên, mỗi lỗ có cửa riêng."** → §2a eight feedthroughs [S]; "mỗi lỗ có cửa" softened: "hầu hết" [MUL]
7. **"Năm 2026, cửa của kính Metis kẹt ở góc 12° — phải đợi tàu bay ra xa, nguội đi, mới mở lại được."** → §2a [METIS] [S]
8. **"Tháng 3/2025: lần đầu tiên loài người nhìn thấy cực Mặt Trời."** → §6b/§7 [ESA-POLE] [S]
9. **"Lướt qua Sao Kim chỉ cách 379 km — thấp hơn cả quỹ đạo Trạm Vũ trụ Quốc tế so với Trái Đất."** → §6a V4 379 km [S]; ISS ≈ 400–420 km [E] (not re-read)
10. **"Đêm Giáng sinh 24/12/2026, Sao Kim lại kéo tàu nghiêng quỹ đạo lên 24°."** → §6a V5 [ESA-PF] [S] (closest approach ~23:00 UTC = sáng 25/12 giờ Hà Nội [D])

Spares: **"Sải cánh 18 m — dài hơn một chiếc xe buýt."** (§1 [S]; bus ≈ 12 m [E]); **"3 ăng-ten 6,5 m 'nghe' sóng radio của Mặt Trời."** (§3 [S]); **"Tốc độ ở điểm gần nhất ≈ 68,6 km/s — Hà Nội tới TP.HCM trong 25 giây."** (§6b [D]; 1,700 km / 68.6 km/s = 24.8 s, road-free straight line ~1,140 km would be 17 s — use "dưới nửa phút" [E]).

## 10. Open items / do not claim on screen

- [GM] full text (mass budget, array tilt limits, door list) not reached: no STIX-door claim, no array tilt angle, no back-face temperature.
- Dec 2026 flyby altitude (945–950 km) and time are planning values until ESA confirms after 24 Dec.
- 24° vs 23.5° latitude: say "khoảng 24°".
- Extension end date not published in sources read.
