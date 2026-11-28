# MESSENGER — FACTS (teardown page + 60 s film)

Research date 28/11/2026. Every number carries a source key and a tag:
**[S]** sourced (read in the source this session), **[D]** derived (my arithmetic from sourced numbers, working shown), **[E]** estimate or not re-read this session (reason given), **[!]** sources conflict (all values listed, with the one to use).
Abbreviations: SCET = spacecraft event time; ERT = Earth-received time (~8–9 min later at Mercury); MOI = Mercury orbit insertion; OCM = orbit-correction manoeuvre; DSM = deep-space manoeuvre; LVA = Large Velocity Adjust (main engine); PAA = phased-array antenna; OSR = optical solar reflector.

## Sources (short keys)

| Key | Source |
| --- | --- |
| [MOI] | NASA/APL MESSENGER Mercury Orbit Insertion Press Kit, Mar 2011 (pp. 41–48 "The Spacecraft"; Quick Facts p. 5): https://www.nasa.gov/pdf/525164main_MercuryMOI_PK.pdf |
| [APL-SC] | APL MESSENGER site, "Spacecraft and Instruments": https://messenger.jhuapl.edu/About/Spacecraft-and-Instruments.html |
| [APL-ANN] | APL MESSENGER site, "Annotated Images" (2004 webcam captions, pre-launch hardware): https://messenger.jhuapl.edu/Explore/Annotated-Images.html |
| [BED] | P. D. Bedini, "MESSENGER Mission Overview", Johns Hopkins APL Tech. Digest 34(1), 2017: https://jhuapl.edu/sites/default/files/2024-09/34-01-Bedini.pdf |
| [GOLD] | R. E. Gold et al., "Maximizing MESSENGER's Science Return with Technologies and Innovation", APL Tech. Digest 34(1), 2017: https://www.jhuapl.edu/sites/default/files/2024-09/34-01-Gold.pdf |
| [MCA] | J. V. McAdams et al., "Spacecraft Trajectory Planning and Execution for the MESSENGER Mission", APL Tech. Digest 34(1), 2017: https://jhuapl.edu/sites/default/files/2024-09/34-01-McAdams.pdf |
| [FK] | NAIF SPICE frames kernel msgr_v231.tf (body frame, panel, antenna and instrument frames): https://naif.jpl.nasa.gov/pub/naif/pds/data/mess-e_v_h-spice-6-v1.0/messsp_1000/data/fk/msgr_v231.tf |
| [LEARY] | Leary et al. 2007, "The MESSENGER Spacecraft", Space Sci. Rev. 131:187–217. **Full text not reached**; only the abstract via search results (sunshade max ≈350 °C, panels on booms extending beyond the shade) |
| [MDIS] | Hawkins et al. 2007, "The Mercury Dual Imaging System on the MESSENGER Spacecraft", Space Sci. Rev. 131:247, https://doi.org/10.1007/s11214-007-9266-3 ; pivot stops via ODE DDRWAC help: https://ode.rsl.wustl.edu/mercury/pagehelp/Content/Missions_Instruments/MESSENGER/MDIS/MDIS-WAC/DDRWAC.htm (both via search results) |
| [PIA] | NASA Photojournal PIA19497, "Best Determination of MESSENGER's Impact Location": https://science.nasa.gov/photojournal/best-determination-of-messengers-impact-location/ |
| [APL-END] | APL news release 30 Apr 2015: https://www.jhuapl.edu/news/news-releases/150430-nasa-completes-messenger-mission-expected-impact-mercurys-surface |
| [APL-0416] | APL news release 16 Apr 2015: https://jhuapl.edu/PressRelease/150416 |
| [NAMMO] | Nammo LEROS 1b product page (via search results): https://www.nammo.com/products/space/space-propulsion-thrusters-and-engines/nammo-space-leros-1b-apogee-engine/ |
| [WIKI] | Wikipedia "MESSENGER" (secondary; used only to cross-check and for UTC flyby times): https://en.wikipedia.org/wiki/MESSENGER |
| [SFN] | Spaceflight Now launch preview, Jul 2004 (via search results only): https://spaceflightnow.com/delta/d307/040728messenger.html |
| [WH] | Wicht & Heyner, "Mercury's magnetic field in the MESSENGER era", arXiv:1701.05060: https://arxiv.org/pdf/1701.05060 |
| [AND11] | Anderson et al. 2011, Science 333:1859, doi:10.1126/science.1211001. Numbers via the same team's AGU/EGU abstracts in search results (https://meetingorganizer.copernicus.org/EGU2012/EGU2012-9245.pdf) |
| [ICE] | APL/NASA release 29 Nov 2012 (water ice): https://nssdc.gsfc.nasa.gov/planetary/text/messenger_pr_20121129.txt ; papers Lawrence et al. 2013 Science 339:292, Neumann et al. 2013 Science 339:296, Paige et al. 2013 Science 339:300 |
| [SN] | Science News, "First rock from the sun turns out to have ice" (2012): https://www.sciencenews.org/article/first-rock-sun-turns-out-have-ice |
| [SD11] | ScienceDaily, 29 Sep 2011 (Science special issue: Head, Blewett, Nittler, Peplowski, Anderson): https://www.sciencedaily.com/releases/2011/09/110929150927.htm |
| [MFS] | NASA Mercury fact sheet (GM = 22,032 km³/s², mean radius 2,439.7 km): https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html |
| [REPO] | public/models/messenger.glb + public/models/MERCURY-SOURCES.md (NASA 3D Resources model, unmodified); src/bodies.ts; scripts/probes_data.py |

## 0. Coordinate frame (use this for one-input-time rigging)

Use the MESSENGER G&C **spacecraft body frame** [FK] (quoting the G&C document):
- **X** = the rotation axis of the two solar panels (panels sit on +X and −X). [S]
- **Z** = the long axis of the **central (oxidizer) tank**; it passes through the centre of the **LVA nozzle on the top deck**. The launch-vehicle **adapter ring is at +Z ("bottom")**, so **top deck = −Z**. [S]
- **−Y points from the body toward the sunshade**: the shade centre axis is −Y, the Sun is nominally at −Y. **+Y = anti-sun = back** (MAG boom side). [S]
- Two origins exist: the development origin at the adapter ring, and the in-flight G&C origin "close to the centre of the body", **0.89662 m** from it along Z. [S] [FK]
- LVA thrust direction **[D]**: the nozzle is on the −Z top deck and exhausts toward −Z, so thrust is **+Z**. In the MOI burn the thrust points against the Mercury-relative velocity [BED], so the top deck faces forward along the velocity, and the sunshade (−Y) stays within 12° of the Sun at the same time [MCA].
- Instruments look **+Z** (nadir deck around the adapter ring): XRS MXU "mounted on the main instrument deck looking directly down (nadir)" [FK]; the MASCS and MDIS zero position boresights are ≈+Z [FK]. [S]

## 1. Bus geometry, structure, mass

### 1a. Dimensions

| Item | Value | Source |
| --- | --- | --- |
| Main body | **[!]** Every source uses the same three numbers, ≈1.42–1.44 m, ≈1.85 m and ≈1.27–1.28 m, but they assign them to different axes. [MOI] p.5: 1.44 m tall, 1.28 m wide, 1.85 m deep. [WIKI]: 1.85 m tall, 1.42 m wide, 1.27 m deep. [SFN]: 4.7 ft tall × 6.1 ft wide × 4.2 ft deep (1.43 × 1.86 × 1.28 m) | [MOI], [WIKI], [SFN] |
| **Use** | **Z (height, adapter ring to top deck) ≈ 1.85 m; X (panel axis) ≈ 1.42 m; Y (Sun axis, depth behind the shade) ≈ 1.27 m.** [E] best fit, for three reasons. (a) The FK G&C origin sits 0.897 m from the ring, ≈ half of 1.85 m. (b) Rescaled to 6.14 m span, the NASA GLB measures ≈1.24 m along the Sun axis (§10). (c) This is the only assignment that passes the ±12° keep-out check in §2 (margin 0.27 m needed on every side; 2.0 m shade vs 1.42 m bus gives 0.29 m; 2.5 m vs 1.85 m gives 0.33 m). The [MOI] assignment (1.28 wide behind a 1.82 m-wide shade, 1.85 m deep) fails it: 1.28 + 2 × 1.85·tan 12° = 2.07 m > 1.82 m | [D]/[E] |
| Solar-wing span | **6.14 m (20 ft)** tip to tip, panels deployed | [MOI] p.5 [S] |
| Sunshade | see §2 | — |
| Envelope | Must fit a Delta II 7925H-9.5 fairing; "could fit inside a large sport utility vehicle" | [MOI] p.41, [APL-SC] [S] |

### 1b. Structure

| Item | Value | Source |
| --- | --- | --- |
| Primary structure | **Graphite composite**, "strong, lightweight, and heat tolerant" [APL-SC], [MOI]. "Carbon fiber composite materials specially modified to withstand higher temperatures" [GOLD]. **Graphite fibre / cyanate-ester** composite panels: 4 panels carry the tanks, thrusters, antennas and instruments [WIKI]. **Note:** the brief says "graphite-epoxy", but no source read this session says epoxy. The only resin named is cyanate ester (secondary source). Label it "composite graphite" on screen | [APL-SC], [GOLD], [WIKI] [S]; resin [!] |
| Why composite | Chosen over a cheaper aluminium design to save mass | [BED] [S] |
| Builder | Structure: Composite Optics, Inc. Integrated structure + propulsion delivered by Aerojet to APL early 2003 | [MOI] p.1 table, [APL-ANN] (23 Feb 2004) [S] |
| Tanks integrated into the frame | "custom-designed, lightweight titanium tanks integrated into the spacecraft's composite frame" | [MOI] p.47, [APL-SC] [S] |
| Decks named in sources | "top deck" (LVA, star trackers, EPS nearby); "main instrument deck" (nadir, +Z) | [FK], [MOI] p.45, p.48 [S] |
| Radiators | Radiator panels on **both sides perpendicular to the spacecraft–Sun line**, connected inside by **diode (one-way) heat pipes**. The radiator facing the hot planet switches itself off. Which faces carry them (±X or ±Z): not stated, [E] | [GOLD], [MOI] p.47 [S] |

### 1c. Mass

| Item | kg | Source |
| --- | --- | --- |
| Launch | **1,107.9** [WIKI infobox]; "approximately 1,107" [MOI] | [S] |
| Dry (spacecraft + instruments) | **507.6** | [MOI] p.5 [S] |
| Propellant + pressurant at launch | **599.4** | [MOI] p.5 [S] |
| Check | Tank loads 9.34 + 178.0 + 178.0 + 231.6 = **596.94 kg liquid**, plus 2.469 kg helium (all tanks) = **599.41 kg**, an exact match | [MCA] Tables 2, 9 → [D] |
| Propellant fraction | "54% of the total launch weight" | [MOI] p.41 [S]; 599.4/1,107 = 54.1 % [D] |
| Payload | < 50 kg cap; total **47.3 kg**, 84.4 W | [MOI] p.42, [BED] Table 4 [S] |
| Mass at impact | ≈ **512 kg** = 507.6 dry + ~3.5 kg trapped propellant + ~0.5 kg helium | [E] (dry mass from [MOI]; residuals from [MCA] Tables 2, 9) |

## 2. Sunshade

| Item | Value | Source |
| --- | --- | --- |
| Size | **2.5 m tall × 2 m across** "as viewed head-on" [MOI] p.46, [APL-SC]. **[!]** Quick Facts: 2.54 m × 1.82 m (100 × 72 in) [MOI] p.5. Use 2.5 × 2.0 for the frame outline; 1.82 m may be the cloth face of the centre section | [S] [!] |
| Shape | Has a **"centre panel"** (the Sun-pointing constraint is written for "the sunshade center-panel normal") | [BED], [MCA] [S]. Side panels angled back: [E] from photos and the NASA GLB (its centre bulges ~0.46 m sunward of its edges; ≈0.40 m once rescaled) |
| Mount | **Titanium frame** on the front (−Y) of the spacecraft | [MOI] p.46, [APL-SC] [S]; frame visible in [APL-ANN] 1 Apr 2004 photo |
| Layers | **Front and back layers of Nextel ceramic cloth** (the material used on parts of the Space Shuttle) around **several inner layers of Kapton** plastic insulation. Cloth supplier: 3M Ceramic Textiles | [MOI] p.46, p.49 [S]. Layer count, Nextel grade (312/AF-10?): not found, [E] |
| Front temperature | **[!]** "could reach **370 °C** when Mercury is closest to the Sun" (predicted) [MOI], [APL-SC]; "routinely experienced temperatures **in excess of 300 °C**" (flight) [BED]; maximum ≈**350 °C** [LEARY abstract]; thermal-vacuum test baked the shade to **≈350 °C** [APL-ANN] 5 Mar 2004. The cloth can **withstand > 1,000 °C** [GOLD]. Use "≈ 350 °C, peaks near 370 °C" | [S] [!] |
| Behind the shade | Spacecraft at **room temperature, ≈ 20 °C** | [MOI] p.46, [BED], [GOLD] [S] |
| Back face of the shade | **No number found.** [E] somewhere between the bus (~20 °C) and the front (~350 °C), set by the Kapton stack; do not put a number on screen | — |
| Sun input | > 14 kW/m² on the sunward face at Mercury perihelion; Sun up to 11× brighter than at Earth | [GOLD], [MOI] p.46 [S] |
| **Keep-out** | Sunshade centre-panel normal must stay **within 12° of the Sun** ("12° constraint that keeps direct sunlight from reaching sensitive spacecraft components"). At MOI the design held it within 8°; the observed maximum was **9.6°** | [BED], [MCA] [S] |
| Keep-out geometry check | Shadow shift over the 1.27 m bus depth at 12° = 1.27 × tan 12° = **0.27 m** per side. The shade overhangs the bus by (2.0 − 1.42)/2 = 0.29 m in X and (2.5 − 1.85)/2 = 0.33 m in Z, so the bus stays shaded at the limit | [D] (with the §1a dimensions) |
| Cruise exception | Near Earth (> 0.85 AU) MESSENGER flew "**backward**", **sunshade turned away from the Sun**, to warm the tanks and save heater power | [BED], [GOLD], [APL-ANN] 9 Apr 2004 [S] |
| Things on or through the shade | XRS solar monitor (SAX), on the shade centre axis behind the shade, 42° FOV, silver Teflon tape [FK], [MOI], [APL-ANN]. **P1/P2 4.4 N thrusters fire through ("penetrating") the heat shield** [GOLD]. Digital Sun sensors on the shade frame (photo label, [APL-ANN] 1 Apr 2004) | [S] |

## 3. Power

| Item | Value | Source |
| --- | --- | --- |
| Panels | **2 single-sided** panels on **articulated booms** (booms "extendable beyond the sunshade"), rotating about the body X axis | [MOI] p.47, [BED], [FK], [LEARY abstract] [S] |
| Panel size | **[!]** each ≈ **1.5 m × 1.65 m** [APL-SC], [APL-ANN] 2 Jul 2004; ≈ 1.5 m × 1.75 m [MOI] p.47. Use 1.5 × 1.65 (the later web text). Which edge is radial: [E] | [S] [!] |
| Boom length | Not given. [E] (6.14 − 1.42 − 2 × 1.65)/2 ≈ **0.7 m** per side if the 1.65 m edge is along X; the NASA GLB shows ≈0.57 m after rescaling (§10) | [D]/[E] |
| Cell / mirror mix | **⅔ OSR mirrors, ⅓ triple-junction cells** (GaAs/Ge), **28 %** efficient; **two rows of mirrors for every row of cells** | [MOI] p.47, [APL-SC], [BED], [GOLD] [S] |
| Tilt to limit temperature | Inside **0.7 AU** the panels were tilted obliquely to the Sun [GOLD Fig. 2]. In Mercury orbit they "were routinely operated **> 70° from the Sun direction**" [BED]. Target surface temperature **≈ 150 °C** [MOI], [APL-SC]; fully Sun-facing at 0.3 AU they could exceed **300 °C** [GOLD] | [S] |
| Drive range | Panel angle measured in the Y–Z plane from +Z. Hard stops at **70° and 290°**, so **220°** of travel. Deployed **at 90°** (cell normal = −Y, facing the Sun) | [FK] [S] |
| Sizing case | Sized for 1 AU just after launch; spacecraft flown backward there (§2) | [GOLD] [S] |
| Load power | **[!]** cruise 385–485 W [APL-SC] vs 440–475 W [MOI]; Mercury orbit 640 W [APL-SC] vs 650 W [MOI]. Panels could give > 2 kW near Mercury; the power processors take only what is needed. Quick Facts: ~490 W near Earth, 720 W maximum in Mercury orbit [MOI] p.5 | [S] [!] |
| Battery | **23 A·h nickel–hydrogen** [MOI], [APL-SC]; 11 vessels × 2 cells [WIKI]; flight battery **24.5 kg** [APL-ANN] 2 Apr 2004; built by EaglePicher with APL | [S] |
| Eclipse limit | The battery capacity set the maximum eclipse at **65 min**, which drove the orbit design | [BED] [S] |

## 4. Propulsion (Aerojet dual-mode system)

| Item | Value | Source |
| --- | --- | --- |
| Architecture | Pressurised dual-mode: **hydrazine (N2H4) + nitrogen tetroxide (N2O4)** for the biprop LVA; hydrazine monoprop thrusters. **17 thrusters** in total. Helium pressurant | [MCA], [GOLD], [MOI] [S] |
| **LVA** | Moog-ISP **LEROS-1b**, mounted on the **top deck** (−Z) | [MCA], [FK] [S] |
| LVA thrust | **[!]** **672 N** [MCA]; 660 N (150 lbf) [MOI], [APL-SC]; 680 N (PDS document via search results); 645 N [WIKI]; 635 N catalogue value [NAMMO]. **Measured during MOI: 709 N falling to 683.5 N** [MCA]. Use **≈ 670 N**, or "~680 N during MOI" | [!] |
| LVA Isp | **317 s** [NAMMO], [WIKI]; 318 s in Wikipedia's LEROS table. No APL source read gives Isp | [S] (manufacturer) [!] ±1 s |
| 22 N thrusters | **4 × "C"** (C1–C4), Aerojet **MR-106E**, 22 N (5 lbf). Small course corrections; steady the spacecraft during LVA burns | [MCA], [GOLD], [MOI] [S] |
| 4.4 N thrusters | **12** Aerojet **MR-111C**, 4.4 N (1 lbf): **A1–A4 and B1–B4** in "double-canted sets of four" for redundant 3-axis control; **S1, S2** give ΔV **toward the Sun**; **P1, P2** give ΔV **away from the Sun** and fire through the sunshade | [MCA], [GOLD] [S] |
| Thruster modules | Four modules **CA1, CA2, CB3, CB4**, each pairing a C thruster with A or B thrusters (Gold Fig. 8 schematic). The 12 Mar 2004 photo shows "two modules containing five-pound and one-pound thrusters" on the top side; the 5 lbf nozzles sit off the sides of each box | [GOLD], [APL-ANN] [S]. Exact positions: use [MCA] Fig. 1 (thruster locations and exhaust vectors) [E] |
| **Main tanks** | **3 identical titanium tanks**: FT1, FT2 (hydrazine) and the oxidizer tank (OT, central, on the Z axis). Each is **22 in (0.559 m) diameter × 41 in (1.041 m) long**, holds up to **53 US gal (≈ 200 L)**, with walls as thin as **0.02 in (0.5 mm)** and a mass of **≈ 9 kg** | [APL-ANN] 9 Jul 2004, [GOLD], [FK] [S] |
| Tank shape | Cylinder with hemispherical ends: π·0.2794²·0.483 + (4/3)π·0.2794³ = **0.210 m³** ≈ 53 gal, which fits. A plain 0.559 × 1.041 m cylinder would be 255 L, which does not | [D] |
| Tank internals | Each main tank has a **vortex suppressor** at the outlet and **two annular baffles** against launch slosh. Main-tank propellant is settled by thruster firing before use | [MCA] [S] |
| **Launch loads** | **FT1 178.0 kg N2H4; FT2 178.0 kg N2H4; OT 231.6 kg N2O4; AUX 9.34 kg N2H4** | [MCA] Table 2 [S] |
| Fill fraction | FT 178/1.004 kg/L = 177 L (≈ 88 % of 200 L); OT 231.6/1.443 kg/L = 160 L (≈ 80 %) | [D] |
| Pre-launch plan figures | 97 kg "hydrazine for control" + 269 kg biprop fuel + 229 kg NTO + 2.25 kg He; ≈ 47 gal in each fuel tank, < 3 gal in the AUX, ≈ 42 gal NTO | [APL-ANN] 9 Jul 2004 [S]; differs slightly from [MCA] flight loads (use [MCA]) |
| **Auxiliary tank (AUX)** | Small, **refillable**, **elastomeric diaphragm**; feeds the small "mode-1" manoeuvres (< 10 m/s) and settling burns. Refilled from FT1/FT2 during manoeuvres | [MCA], [GOLD] [S] |
| **Helium tank** | **Single** pressurant tank, **2.270 kg** He at launch (2.469 kg counting the ullage gas in all tanks). Regulated at 280 psi maximum late in the mission | [MCA] Table 9, [GOLD] [S] |
| Total ΔV delivered | **> 2,213 m/s** propulsive [MCA] (> 2,200 m/s [GOLD]), of which 4.7 m/s came from **helium used as cold gas** at the end | [S] |
| Leftovers before impact | FT1: 1.6 kg N2H4 + 1.9 kg N2O4 (believed trapped in baffles, 0 accessible); 0.512 kg usable He | [MCA] [S] |
| Cold-gas Isp | Helium through the MR-111C: **172 s** delivered (theoretical max 179 s), thrust ≈ 3.3 % of hydrazine thrust | [GOLD] [S] |
| Pre-launch layout photo | Main tank visible behind the folded blanket with the sunshade removed: [APL-ANN] 9 Apr 2004; "The three Titanium Main Tanks" photo on [APL-SC] | [S] |

## 5. Instruments (payload 47.3 kg)

Positions use the §0 frame. "Deck" = +Z instrument deck unless stated. Masses and powers from [BED] Table 4 and [MOI] pp. 42–46.

| Instrument | Mass / power | Where | What it measured | Source |
| --- | --- | --- | --- | --- |
| **MDIS** (WAC + NAC) | 8.0 kg / 7.6 W | On a **pivot** on the instrument deck. Zero = +Z; operational range **−40° (toward the Sun, −Y) to +50° (+Y)**; hard stops −185° / +55° (≈ 240° total). NAC mounted "upside down" relative to the WAC | Global mono and colour maps, stereo. WAC 10.5° × 10.5° FOV, 11 filters + clear, 395–1,040 nm; NAC 1.5° × 1.5° FOV, features down to 18 m | [MOI] p.43, [MDIS], [FK] [S] |
| **GRNS** (GRS + NS) | 13.1 kg / 22.5 W (GRS 9.2 kg, NS 3.9 kg) | **GRS on the −X side, outside the adapter ring; NS outside the ring too, further up −Z** and nearer the centre | Elements from cosmic-ray-induced gamma rays (H, Mg, Si, O, Fe, Ti, Na, Ca, K, Th, U); neutrons → hydrogen (polar ice). HPGe crystal cryocooled to ≈ 80 K (−183 °C) on Kevlar strings. The cryocooler failed after **9,500 h** (1,500 h beyond expected life) | [FK], [MOI] p.43, [BED], [GOLD] [S] |
| **XRS** | 3.4 kg / 6.9 W | **MXU** (3 gas proportional counters, Be-Cu collimator, 12° FOV) on the instrument deck looking nadir (+Z); **SAX** solar monitor (Si-PIN, 42° FOV) behind the sunshade on its centre axis, looking −Y | Mg, Al, Si, S, Ca, Ti, Fe in the top millimetre, by X-ray fluorescence (1–10 keV) | [FK], [MOI] p.44 [S] |
| **MAG** | 4.4 kg incl. boom / 4.2 W | **3.6 m boom** out of the **anti-sun face (+Y)**, the only boom instrument. Mostly in the shade's shadow; at maximum off-pointing the tip leaves the shadow, so the sensor has its **own mini sunshade** and a gold Kapton shield. Sensor frame tilted **4.9°** about Y from the body axes | Three-axis ring-core fluxgate, 50 ms – 1 s samples | [MOI] p.44, [GOLD], [APL-ANN] 12 Mar 2004, [FK] [S] |
| **MLA** | 7.4 kg / 16.4 W peak | Instrument deck, boresight ≈ +Z | Topography and libration. 1,064 nm laser, **8 pulses/s**, 30 cm accuracy, range up to 1,500 km [MOI] (< 30 cm out to 1,800 km [GOLD] [!]). Receiver = **4 sapphire lenses in beryllium housings** | [MOI] p.45, [GOLD], [FK] [S] |
| **MASCS** (UVVS + VIRS) | 3.1 kg / 6.7 W peak | Instrument deck, boresights ≈ +Z; **VIRS sits on top of UVVS** | UVVS: exosphere (Na, Ca, Mg…), 25 km limb resolution. VIRS: surface minerals, 3 km best resolution | [MOI] p.45, [FK] [S] |
| **EPPS** (EPS + FIPS) | 3.1 kg / 7.8 W peak | **EPS near the top deck** (160° × 12° FOV); **FIPS on the side** of the spacecraft (nearly hemispheric FOV) | Energetic ions and electrons (EPS); low-energy plasma ions, pick-up ions (FIPS). The EPS time-of-flight subsystem failed early | [MOI] pp. 45–46, [BED] [S] |
| **Radio science** | — (uses the telecom system) | PAA, fanbeam and LGA antennas (§6) | Doppler and range → gravity field, core state (with MLA) | [MOI] p.46 [S] |
| Data processing units | 3.1 kg / 12.3 W, fully redundant | in the bus | — | [BED] [S] |

## 6. Antennas (X-band: 7.2 GHz up, 8.4 GHz down)

| Item | Value | Source |
| --- | --- | --- |
| Suite | **2 high-gain phased arrays** (the first on a deep-space mission), **2 medium-gain fanbeams**, **4 low-gain antennas**. The PAAs and fanbeams sit on the **front (sun side, −Y) and back (+Y)** | [MOI] p.47, [APL-SC], [GOLD] Fig. 4 [S] |
| Assemblies | "Each assembly is actually four antennas": PAA + fanbeam (which counts as two, uplink and downlink) + LGA. Back assembly photographed 18 Mar 2004 at the top of the back face | [APL-ANN] [S] |
| PAA build | **8 slotted aluminium waveguide "sticks"** fed with programmable phase offsets. Parasitic elements by each slot turn the linear polarisation circular, which doubled the data rate. Survives > 300 °C, no moving parts | [GOLD] Fig. 3 [S] |
| PAA scan | Electronically scans **±60° (120°)** in one plane [GOLD]. **[!]** the press kit says "a 45° field of regard" [MOI]. The scan plane is the body X–Y plane (rotation axis = +Z, nominal boresight −Y) [FK]. Together with rolling about the Sun line, front + back give 360° of azimuth | [S] [!] |
| Fanbeam | Medium gain, under the PAA on the same panel (Gold Fig. 3), for low-rate and command links and emergencies. 523 bit/s downlink at Mercury | [GOLD], [APL-ANN] [S] |
| LGAs | Hemispheric coverage from the **top, bottom, front and back**, for emergency two-way links | [MOI] p.47 [S] |
| Rates | Downlink 9.9 bit/s – 104 kbit/s; uplink 7.8–500 bit/s; PAA average ≈ 9 kbit/s at Mercury | [MOI] p.47, [APL-ANN] [S] |
| Pre-launch look | Red protective covers on the antenna assemblies (removed for flight) | [APL-ANN] [S] |

## 7. Trajectory and timeline

### 7a. Launch and cruise

| Date (UTC) | Event | Source |
| --- | --- | --- |
| **3 Aug 2004, 06:15:56** | Launch, Delta II **7925H-9.5**, SLC-17B, Cape Canaveral (2:15:56 a.m. EDT). C3 = 16.4 km²/s² | [MOI] p.5, [BED] Fig. 2 [S]; UTC = EDT + 4 h [D] |
| **2 Aug 2005, 19:13** | **Earth flyby, 2,347 km** ([WIKI] timeline: 2,348 km) | [BED], [WIKI] [S] |
| **24 Oct 2006, 08:34** | **Venus flyby 1, 2,987 km** [BED] (Wikipedia text: 2,992 km) | [S] [!] small |
| **5 Jun 2007, 23:08** | **Venus flyby 2, 338 km** [BED] (Wikipedia infobox: 337 km; its timeline's 313 km is a typo) | [S] [!] small |
| **14 Jan 2008, 19:04:39** | **Mercury flyby 1, 202 km** [BED] (Wikipedia: 200 km) | [S] [!] small |
| **6 Oct 2008, 08:40** | **Mercury flyby 2, 200 km** | [BED], [WIKI] [S] |
| **29 Sep 2009, 21:55** | **Mercury flyby 3, 228 km** | [BED], [WIKI] [S] |
| Cruise totals | 6.6 years; 6 flybys gave **> 91 %** of the trajectory's ΔV; **5 DSMs = 1,040 m/s**; other TCMs 58 m/s; from Dec 2007, **solar sailing** with panel tilt and shade attitude replaced small TCMs. 7.9 billion km; 15.2 circuits of the Sun | [MCA], [BED], [GOLD], [MOI] p.5 [S] |

Flyby UTC times come from [WIKI] (secondary); the dates match [BED] Fig. 2 and the repo's scripts/probes_data.py.

### 7b. Mercury orbit insertion, 18 Mar 2011

| Item | Value | Source |
| --- | --- | --- |
| Burn start | **00:45:15 UTC, 18 Mar 2011** | [BED], [MCA] Fig. 6 [S]. **[!]** The press-kit plan has the burn at 8:45–9:00 p.m. EDT, which is 00:45–01:00 UTC, but labels its table times "ground receipt", ~9 min after the spacecraft. So 00:45:15 may be ERT, not SCET. Say "≈ 00:45 UTC" on screen |
| Duration | **≈ 15 min** ("14- to 15-min") | [BED], [MCA], [MOI] [S] |
| ΔV | **861.714 m/s** along the path (target 862.166) [MCA] Table 10; "862 m/s" [BED]; "just over 0.86 km/s" [MOI] | [S] |
| Thrust in the burn | 709 → 683.5 N; fuel tanks switched every 20 s to control the centre of gravity | [MCA] [S] |
| Steering | Variable thrust direction, kept nearly opposite the instantaneous velocity; sunshade within 8° design and 9.6° observed (limit 12°) | [BED], [MCA] [S] |
| Propellant used | "about **31 %** of the spacecraft's original allotment of propellant" [MOI]; "nearly 30 %" [APL-SC]. 0.31 × 599.4 ≈ **186 kg** | [S] / [D] |
| Consistency check | Isp 317 s, ΔV 862 m/s → mass ratio e^(861.7/(317 × 9.807)) = 1.319. A 186 kg burn then implies ≈ 768 kg before MOI, plausible after ~340 kg of cruise burns | [D] |
| Tank state after MOI | ≈ 13 % of the main-fuel load and ≈ 3 % of the oxidizer left | [MCA] [S] |
| Visible from Earth | Whole burn observable from Goldstone and Canberra | [MCA] [S] |
| Plan change | Originally two burns (96 % + 4 % after 3.6 days); flown as a single burn | [MCA] [S] |

### 7c. Orbit

| Item | Value | Source |
| --- | --- | --- |
| Design | **200 km × ~15,200 km**, **12 h**, inclination **82.5°** (changed from 80°), periapsis over **60° N**. Apoapsis "more than 15,193 km" | [MCA], [BED], [MOI] p.10 [S] |
| Achieved after MOI | **206.77 km** min altitude, **12.071 h**, **82.522°**, periapsis latitude 59.976° N | [MCA] Table 10 [S] |
| Check | GM = 22,032 km³/s², R = 2,439.7 km [MFS]. T = 12 h → a = 10,136 km → apoapsis altitude **15,194 km**; periapsis speed **3.81 km/s**, apoapsis speed 0.57 km/s | [D] |
| Why so elliptical | At 200 km, heat re-radiated by the planet alone is **4× the solar intensity at Earth**; the craft spends only **≈ 25 min of each 12 h orbit** low over the hot surface | [MOI] pp. 10, 46 [S] |
| 8 h orbit | **OCM-7 (16 Apr 2012) and OCM-8 (20 Apr 2012)**: period 11.6 h → **8 h**, which also used up the accessible oxidizer | [BED] [S] |
| 8 h check | T = 8 h, 200 km periapsis → a = 7,736 km, apoapsis altitude ≈ **10,390 km** ([WIKI] infobox: 10,300 km) | [D] |
| Periapsis drift | 60.0° N (MOI) → 73.6° N (Mar 2012) → 83.9° N (Mar 2013) → 55.7° N (Apr 2015). Highest 84.1° N | [BED] Fig. 3 [S] |
| Low-altitude campaign | OCM-9 to -12 (final year): periapsis ≈ 25 km, then ≈ 15 km. Final 44 days: 7 OCMs (13–15, 15A, 16–18) held **5–35 km** | [BED], [APL-END] [S] |
| Helium as propellant | From **OCM-15A (8 Apr 2015)** on, all manoeuvres used only GHe pressurant (first ever). **1.3 kg He** used in total; last OCM **28 Apr 2015** | [MCA], [GOLD], [APL-END] [S] |

### 7d. Impact, 30 Apr 2015

| Item | Value | Source |
| --- | --- | --- |
| Time | **19:26:01.166 UTC** (SCET); 3:26 p.m. EDT. Ground saw loss of signal at 3:25 p.m. EDT; the craft passed behind Mercury at 3:29; no signal at Goldstone at 3:40 p.m. EDT (ERT) | [PIA], [APL-END] [S] |
| Speed | **3.912 km/s** (8,750 mph) = **14,083 km/h** | [PIA] [S]; km/h [D] |
| Location | **54.4398° N, 210.1205° E**, 2,438.790 km from Mercury's centre, on an **unnamed ridge**; pre-impact prediction 54.5° N, 210.1° E. Approach passed **"several miles over the lava-filled Shakespeare basin"** (search-result quote of the APL release) | [PIA], [APL-END] [S] |
| Local slope | ≈ **8.5°** | [PIA] [S] |
| Crater | **≈ 16 m** (52 ft) estimated | [PIA], [APL-END] [S] |
| Visibility | On the far side from Earth: no telescope could see it | [APL-END] [S] |
| Energy | ½ × 512 kg × (3,912 m/s)² ≈ **3.9 GJ ≈ 0.94 t TNT** | [D] (mass [E]) |
| Totals | **4,105 orbits** of Mercury; > 200,000 images | [APL-END], [GOLD] [S] |
| Approach angle | **Not found.** Do not show a number. The orbit decayed at periapsis ≈ 55.7° N [BED], so it was a shallow, grazing approach [E] | — |

## 8. Key science results

| Result | Numbers | Source |
| --- | --- | --- |
| **Water ice at the poles** | Neutron data show a hydrogen-rich layer "**more than tens of centimetres thick**" (consistent with nearly pure water ice) under a **10–20 cm** surface layer poorer in hydrogen. Reflectance shows **dark deposits** (likely organics) and bright exposed ice in permanently shadowed craters, matching Arecibo radar-bright spots found in **1991** | [ICE] [S]; papers Lawrence/Neumann/Paige 2013 (Science 339) |
| Ice amount | "up to a **trillion metric tons**" (≈ 10¹⁵ kg) | [SN] [S] (secondary) |
| **Hollows** | Fresh, shallow, irregular, **rimless** depressions, **tens of metres to a few kilometres across**, often with bright haloes; formed by geologically recent **loss of volatiles** (sublimation, space weathering, outgassing). Depths not read this session [E] | Blewett et al. 2011 Science 333:1856 (abstract via search), [SD11] [S] |
| **Volatile-rich surface** | XRS: surface "highly enriched" in **sulfur** (> 10× Earth's abundance per press coverage); GRS: **potassium** higher than predicted, giving a K/Th ratio like Venus, Earth and Mars, unlike the Moon, so hot-formation models are ruled out. **Values not re-read this session:** S up to ≈ 4 wt % (Nittler 2011), K ≈ 1,150 ppm, Th ≈ 220 ppb (Peplowski 2011) [E] | [SD11], Nittler et al. 2011 Science 333:1847, Peplowski et al. 2011 Science 333:1850 |
| **Offset magnetic field** | Field is an axial dipole **offset ≈ 480 km north** of the planet's centre (≈ **0.2 R_M**, "20 % of the planetary radius"); dipole moment **≈ 190–195 nT·R_M³** (≈ 1 % of Earth's [E]); tilt **< 0.8°** (2012 analysis) | [WH], [AND11] [S] **[!]** 2011: 484 ± 11 km, 195 ± 10 nT·R_M³, tilt < 2.5–3°; 2012 (531 + 120 orbits): 479 ± 6 km, 190 nT, tilt < 0.8°. Use "≈ 480 km, about one-fifth of Mercury's radius" |
| Flood volcanism | Northern lavas locally **≈ 2 km thick** (buried "ghost" craters) | Head et al. 2011 via [SD11] [S] |
| Fluid core | Libration and gravity data indicate a liquid outer core; C/(M R²) = **0.346 ± 0.014** | [MOI] p.3 summary, [WH] [S] |

## 9. Look: colours, materials, reference images

| Part | Look | Source |
| --- | --- | --- |
| Sunshade front | **White / off-white woven ceramic cloth** (Nextel). Taut over a titanium frame, with visible seams between panels | material [S] [MOI]; colour [E] from [APL-SC] "Inspection of MESSENGER's sunshade" photo and [BED] Fig. 5 |
| Bus blankets (MLI) | **Aluminised Kapton, ≈ 20 layers**, kept apart by embossed bumps. Reads **gold/amber**, crinkled | [APL-ANN] 2 Apr 2004 text [S]; colour from the 18 Mar and 24 Jun 2004 photos [S] (photo labelled "Kapton Insulation Blanket") |
| Black areas | Small black areas show on blankets and around the deck in photos. No source names black Kapton. [E] use sparingly; do not invent large black panels | — |
| MAG sensor | **Gold-coloured Kapton shield** inside a small white sunshade at the boom tip | [APL-ANN] 12 Mar 2004 [S] |
| Solar panels | Horizontal stripes: **2 rows of silver mirror OSRs per row of dark blue-black GaAs cells** (⅔ mirror). They read mostly **mirror-silver** with thin dark bands | layout [S] [MOI]; colour [E] from [APL-ANN] 2 Jul 2004 and [APL-SC] power photo |
| Panel back | [E] dark grey composite, check photos | — |
| PAA | Grid of **8 parallel slotted waveguides**, metallic/light grey; fanbeam strip below | [GOLD] Fig. 3 [S]; colour [E] |
| Titanium tanks | Bare titanium, silver-grey, under blankets in flight | [APL-SC] tank photo [S] |
| XRS solar monitor | **Silver Teflon tape** finish | [APL-ANN] 22 Jun 2004 [S] |
| Pre-launch only (do **not** show in flight) | Red antenna covers, red star-tracker dust caps, white "hat" over the LVA nozzle, red caps on 5 lbf thrusters | [APL-ANN] [S] |

**Reference images (for modelling and look-dev)**
- APL webcam set (annotated, 2004): https://messenger.jhuapl.edu/Explore/images/annotatedImages/MESSENGER_Image_2004-03-18.jpg (back antenna assembly, MAG, Kapton blanket, sunshade edge), …_2004-03-12.jpg (top deck: MAG sensor + shield, star trackers, LVA cover, thruster modules), …_2004-04-09.jpg (sunshade frame, main propellant tank, Sun sensors), …_2004-07-02.jpg (solar panel stripes), …_2004-06-11.jpg, …_2004-07-09.jpg (fuelling), …_2004-07-27_lg.jpg (on the Delta II third stage). Index: https://messenger.jhuapl.edu/Explore/Annotated-Images.html
- APL spacecraft page photos: https://messenger.jhuapl.edu/About/images/overview_lg.jpg , …/thermal.jpg (sunshade inspection), …/power.jpg (panel test), …/propulsion.jpg (three titanium main tanks), …/communications.jpg , …/messenger_satellite.jpg
- [BED] Fig. 4: **labelled rear view** (LGAs, battery, sunshade, LVA, helium tank, star trackers, front and back PAA/fanbeam, propellant tank 1 of 3, launch-vehicle adapter, solar array back, magnetometer). Fig. 5: sunshade during vibration-test prep.
- [GOLD] Fig. 1 (labelled key technologies), Fig. 2 (panel tilt), Fig. 3 (PAA close-up), Fig. 4 (antenna suite with +X/+Y axes), Fig. 8 (full propulsion schematic with every tank and thruster).
- [MCA] Fig. 1: **thruster locations and exhaust vectors** (A1–A4, B1–B4, C1–C4, S1–S2, P1–P2, LVA) with body axes. Fig. 6: MOI geometry.
- [MOI] p.41 (sunshade in thermal vac; panels and MAG boom deployed at APL), p.46 rear-view flight configuration.
- NASA 3D Resources MESSENGER model (source of the repo GLB): https://github.com/nasa/NASA-3D-Resources/tree/master/3D%20Models/MErcury%20Surface%2C%20Space%20ENvironment%2C%20GEochemistry%2C%20and%20Ranging%20%28MESSENGER%29
- Impact site: PIA19497 (above); prediction PIA19443.

## 10. Checks on the existing repo model

There is one MESSENGER asset: `public/models/messenger.glb`, the NASA 3D Resources model left unchanged [REPO]. It is Draco-compressed; I measured it by decoding it with three's Draco decoder. Nothing for MESSENGER exists in `lib3d/` or among the Antrosphere crafts. `scripts/probes_data.py` holds only the trajectory (flyby dates); `src/bodies.ts` normalises the model to **6.1 m**. GLB axes: **+x = sunward** (shade at +x), **±z = panel axis**, **y = the Z_sc (height) axis**, with the sign not verified [E] (the boom sits in the upper half, y 0.42–1.20, which hints that +y is the −Z_sc top deck), boom along −x.

| # | Item in the GLB (raw units) | Verdict |
| --- | --- | --- |
| 1 | Panel tip-to-tip 6.96 | ⚠ raw model is **≈ 13 % oversize** (6.14 m sourced). Scale by **0.882** (the app's 6.1 m normalisation ≈ 0.876 already fixes this in Antrosphere). For the teardown, scale explicitly |
| 2 | Sunshade 2.64 (tall) × 2.35 (wide), curved: centre ≈ 0.46 sunward of the edges | After × 0.882: 2.33 × 2.07 m. Width ✅ (2.0 m). Height ⚠ ≈ 7 % short of 2.5 m. Curvature is plausible ("centre panel" [BED]) |
| 3 | Bus core ≈ 1.9 (panel axis) × 1.4 (Sun axis) | After × 0.882: ≈ 1.68 × 1.24 m. The Sun-axis depth ✅ supports **1.27 m deep** (§1a). The panel-axis width ⚠ is 1.68 vs 1.42 m, probably blanket bulge or flanges; check against [BED] Fig. 4 |
| 4 | Panels ≈ 1.88 (radial) × 2.05 | After scaling ≈ 1.66 × 1.81 m vs 1.5 × 1.65 m sourced: ⚠ ~10 % large. Panels modelled **flat to the Sun** (deployed 90° position): ✅ for launch and cruise, ❌ for Mercury-orbit shots, which need a tilt **> 70°** from the Sun [BED] |
| 5 | Panel booms ≈ 0.65 raw (0.57 m scaled) | ✅ plausible (no sourced length; [E] ≈ 0.7 m) |
| 6 | MAG boom ≈ 4.4 raw from inside the bus (≈ 3.9 m scaled, ≈ 2.9 m beyond the back face) | ⚠ the sourced boom is **3.6 m**. The GLB root is inside the bus, so the visible length is short by ~0.7 m. Make the boom 3.6 m from the +Y face, with a mini sunshade at the tip |
| 7 | Materials: foil_gold, foil_silver, black, darkgrey, AO maps | ✅ matches gold/amber Kapton MLI. Sunshade colour: check that it reads white cloth, not foil |
| 8 | Thrusters, PAA slot grid, tanks | Not separate nodes (10 merged meshes). For the teardown, add tanks (3 × Ø0.559 × 1.041 m capsules + AUX + He sphere), thruster modules per [MCA] Fig. 1, and the 8-stick PAA |
| 9 | `scripts/probes_data.py` end time `2015-04-30 19:00` | ⚠ impact was **19:26:01 UTC** [PIA] (minor; fine for coarse ephemeris) |
| 10 | `src/bodies.ts` facts | ✅ correct (launch 3 Aug 2004, orbit 18 Mar 2011 – 30 Apr 2015, polar ice) |

## 11. On-screen numbers (Vietnamese format: "." for thousands, "," for decimals)

| Vietnamese | Meaning | Tag |
| --- | --- | --- |
| **1.107,9 kg** khi phóng | launch mass | [S] |
| **507,6 kg** khô · **599,4 kg** nhiên liệu (54%) | dry / propellant | [S] |
| Thân tàu **1,85 × 1,42 × 1,27 m** | bus (axis assignment [E]) | [S]/[E] |
| Sải cánh pin **6,14 m** | panel span | [S] |
| Tấm chắn nắng **2,5 × 2 m** | sunshade | [S] |
| Mặt trước **~350 °C** (đỉnh **370 °C**) · phía sau **~20 °C** | shade temperatures | [S] [!] |
| Mặt Trời mạnh gấp **11 lần** · **>14 kW/m²** | solar flux at Mercury | [S] |
| Lệch tối đa **12°** khỏi Mặt Trời | keep-out | [S] |
| Pin mặt trời: **⅔ gương, ⅓ tế bào** · hiệu suất **28%** · nghiêng **>70°** · **~150 °C** | panels | [S] |
| Ắc quy **23 Ah** niken–hydro | battery | [S] |
| Động cơ chính **~670 N** · Isp **317 s** | LVA | [!]/[S] |
| **4 × 22 N** + **12 × 4,4 N** | small thrusters | [S] |
| 3 bình titan **Ø 0,56 m × 1,04 m**, vỏ mỏng **0,5 mm** | main tanks | [S] |
| **2 × 178 kg** hydrazin + **231,6 kg** N₂O₄ + **9,34 kg** bình phụ + **2,27 kg** heli | tank loads | [S] |
| Cần từ kế **3,6 m** | MAG boom | [S] |
| Tải khoa học **47,3 kg** (7 thiết bị) | payload | [S] |
| Ăng-ten mảng pha quét **±60°**, **8 thanh** ống dẫn sóng | PAA | [S] [!] |
| **6** lần bay ngang: Trái Đất 02/08/2005 · Kim Tinh 24/10/2006 & 05/06/2007 · Thủy Tinh 14/01/2008, 06/10/2008, 29/09/2009 | flybys | [S] |
| Hành trình **6,6 năm** · **7,9 tỉ km** · **15,2 vòng** quanh Mặt Trời | cruise | [S] |
| Đốt vào quỹ đạo 18/03/2011 · **~15 phút** · **861,7 m/s** · **~31%** nhiên liệu | MOI | [S] |
| Quỹ đạo **200 × 15.193 km** · **12 giờ** → **8 giờ** (04/2012) · nghiêng **82,5°** | orbit | [S] |
| Chỉ **~25 phút** mỗi vòng sát bề mặt nóng | thermal orbit design | [S] |
| Bay thấp **5–35 km** những tuần cuối | hover campaign | [S] |
| **4.105** vòng quanh Sao Thủy · **>200.000** ảnh | totals | [S] |
| Va chạm 30/04/2015 **19:26 UTC** · **3,91 km/s** (**14.083 km/h**) · hố **~16 m** · **54,44° B, 210,12° Đ** | impact | [S] |
| Năng lượng va chạm **~3,9 GJ ≈ 0,94 tấn TNT** | impact energy | [D] (mass [E]) |
| Từ trường lệch **~480 km** về phía bắc (**~⅕** bán kính) | offset dipole | [S] [!] |
| Băng nước: lớp dày **vài chục cm** dưới lớp tối **10–20 cm** · đến **~1.000 tỉ tấn** | polar ice | [S] |
| Dung nham phương bắc dày tới **~2 km** | flood volcanism | [S] |
