# V-2 (A-4): internal layout, propulsion, flight

Facts for the V-2 teardown page and its 50 s film. Exterior numbers are in `lib3d/craft/REFERENCES.md` §2 and are not repeated here, except in the corrections list below.

**Flags:** [S] sourced (key below) · [D] derived (arithmetic shown) · [E] estimate · [!] sources disagree (the choice is explained).

**Stations:** `s` is measured from the nose tip, and `z = 14.036 − s` is the height above the tail base plane. All lengths are in metres.

**Source key**
| Key | Source |
|---|---|
| HB | German A-4 handbook data (ww2data transcription) https://ww2data.blogspot.com/2019/12/german-explosive-ordnance-rockets-part-6.html |
| PER | W.G.A. Perring (RAE), "The Mechanism of the German Rocket Bomb (V2)", IMechE, 12 Oct 1945, with Figs 2, 8, 9, 18, 21 https://engineersatwar.ww2.imeche.org/wp-content/uploads/2019/08/imeche_proceedings_perring_mechanism_v2.pdf |
| NASM-C | NASM combustion chamber A19601992000 https://airandspace.si.edu/collection-objects/rocket-engine-combustion-chamber-v-2/nasm_A19601992000 |
| NASM-B | NASM alcohol tank A19601994000 https://airandspace.si.edu/collection-objects/missile-surface-surface-v-2-alcohol-tank/nasm_A19601994000 |
| NASM-A | NASM LOX tank A19601995000 https://airandspace.si.edu/collection-objects/missile-surface-to-surface-v-2-liquid-oxygen-tank/nasm_A19601995000 |
| AEHS | McCutcheon, "Rocket Propulsion Evolution 2.2: V-2 Propulsion" (Aircraft Engine Historical Society; draws on Hunley, Neufeld, Sutton) https://www.enginehistory.org/Rockets/RPE02/RPE02-2.shtml |
| V2R | v2rocket.com https://v2rocket.com/start/makeup/design.html |
| HTM | Historisch-Technisches Museum Peenemünde https://museum-peenemuende.de/zeitreise/raketenantrieb/ |
| SCH | H.A. Schulze, "Technical Data on the Development of the A4 (V-2)", MSFC Historical Office, 1965 (transcription) https://allworldwars.com/Technical-Data-on-the-Development-of-the-A4.html |
| BL | Bernd Leitenberger https://bernd-leitenberger.de/a4.shtml |
| WP / WPde | https://en.wikipedia.org/wiki/V-2_rocket (citing Neufeld, Kennedy, Hunley, Zaloga) · https://de.wikipedia.org/wiki/Aggregat_4 |
| AX | Astronautix Model 39 https://astronautix.com/m/model39.html |
| MW | https://en.wikipedia.org/wiki/Meillerwagen (citing launch-drill document 5240/44 gKdos) |
| SIM | Own point-mass simulation, `teardown/v2-shared/v2_trajectory_sim.py` (see §4) |

---

## 0. Corrections to REFERENCES.md §2 (exterior)

| Item in REFERENCES.md | Says | Better value | Why |
|---|---|---|---|
| Instrument compartment "reaches the full 1.651 at its aft ring" | 1.651 at s=3.42 | about **1.40–1.45** at s=3.42. Full 1.651 is reached only around **s ≈ 5.0–5.5** [E] | Measured on PER Fig. 1, a side photo: the diameter at the instrument/middle joint is 235 px against 270 px at the maximum, so 1.651 × 0.87 = 1.44. NASM-B confirms the alcohol tank "tapered toward the front", so the forward middle section still tapers. The tangent ogive should therefore be about 5.2 m long, not 3.42. |
| Warhead base diameter | 1.20–1.30 [E] | **≈1.10–1.15** [E] | Same photo: 185/270 × 1.651 = 1.13 |
| Tail base-ring diameter | 1.20–1.30 [E] | **1.118** [S] | PER Fig. 21 gives "3′-8″ DIA" at the base. |
| Air rudder size | 0.5 × 0.3 [E] | **0.42 × 0.28** (1′-4½″ × 11″ average) [S] | PER Fig. 21, "external control tab" |
| Nozzle exit 0.74 | [E] | **0.735** gas-side exit diameter [S] | PER Fig. 18 gives 2.41 ft. Astronautix gives 0.76 for the outer diameter. |
| Launch mass 12.5–12.9 t | — | keep. Use **12.8 t** for a full operational round [S HB 12.7–12.9] | |

---

## 1. Internal layout along the axis

### 1a. Station table (place parts from this)

| Part | s from nose (fwd → aft) | z above base (top → bottom) | Size | Flag / note |
|---|---|---|---|---|
| Nose fuze tip | 0.000 | 14.036 | — | |
| Warhead (Sprengkopf), mild steel about 6 mm (¼″) | 0.000 → 2.010 | 14.036 → 12.026 | Ogive, base diameter ≈1.12 | [S] PER for the wall. A central fuze conduit runs along the axis [S, cutaways]. |
| Amatol fill | ≈0.30 → 1.95 | ≈13.74 → 12.09 | 0.46–0.57 m³ | [D] 738 kg / 1.6 t/m³ = 0.46 m³. The 910 kg figure gives 0.57 m³. |
| Ram-air pipe (alcohol tank pressurisation) | runs forward through the warhead to near the nose | — | small tube, about Ø 30 mm [E] | [S] PER p. 96 |
| Instrument compartment (Geräteraum) | 2.010 → 3.420 | 12.026 → 10.616 | Frustum, Ø ≈1.12 → 1.44 | Split into **4 quadrants** by a cruciform bulkhead, with 4 access hatches [S PER, WP]. |
| Gyro units (centre) | ≈2.6–2.8 | ≈11.4–11.2 | boxes about 0.3 m | [E] position |
| Alcohol tank (B-Stoff), forward | **≈3.48 → 6.45** | **≈10.56 → 7.59** | Max Ø **1.575** [S NASM-B]. Tapered front, about Ø 1.35 at the forward dome [E]. Length about 2.97 [E]. | NASM-B gives 3.429 overall, probably including the filler neck on top and the duct stub below (see 1b). |
| Intertank gap | 6.45 → 6.62 | 7.59 → 7.42 | | [E] |
| LOX tank (A-Stoff), aft | **≈6.62 → 9.60** | **≈7.42 → 4.44** | Ø **1.473** [S NASM-A]. Length about 2.98 [E]. | NASM-A gives 3.378 overall, including fittings (see 1b). |
| Alcohol feed pipe through the LOX tank (on the axis) | ≈6.45 → 10.9 (to the pump) | ≈7.6 → 3.1 | Ø ≈0.16 ID [D] | [S] NASM-A/B (route). Diameter [D]: 58 kg/s ÷ 860 kg/m³ = 0.067 m³/s, and at about 3.3 m/s that needs 0.020 m² → Ø 0.16. |
| Middle/tail joint (5 mm vent gap) | 9.635 / 9.640 | 4.401 / 4.396 | | [S] HB |
| H₂O₂ (T-Stoff) tank, top of tail | ≈9.75 → 10.35 | ≈4.29 → 3.69 | Ellipsoid about Ø 0.65 × 0.55 [E] | Position from PER Fig. 9 and the WP diagram. Volume [D]: 175 kg ÷ 1.34 t/m³ = 0.13 m³, plus ullage. |
| Compressed-air / N₂ bottles (7) | ≈9.8 → 10.4, clustered beside the T-tank and pump | ≈4.2 → 3.6 | each about Ø 0.14 × 0.50 (7 L) [E] | Count and pressure [S] HB. See 1d. |
| Z-Stoff (permanganate) tank | ≈10.4–10.7, beside the steam generator | ≈3.6–3.3 | Cylinder about Ø 0.22 × 0.40 [E] | 13–22 kg [!], about 11–17 L [D] |
| Thrust frame (heavy steel tube truss) | 9.64 → ≈11.95 | 4.40 → ≈2.09 | | [S] PER ("very heavy steel tubular framework") · [E] for the stations |
| Turbopump (transverse shaft: turbine in the middle, a pump on each side) | centre ≈10.95, envelope 10.65–11.25 | centre ≈3.09 | about 0.95 wide × 0.55 tall [E] | [S] PER for the layout |
| Steam generator (Dampferzeuger) | ≈10.8–11.1, beside the pump | ≈3.2–2.9 | about Ø 0.25 × 0.5 [E] | |
| Combustion chamber: tops of the 18 cups | **≈11.78** | **≈2.26** | | Total height **1.905** [S NASM-C] |
| Chamber head plate | ≈11.95 | ≈2.09 | | [E] |
| Chamber maximum diameter | ≈12.35 | ≈1.69 | Gas side **0.948** [S PER], outside **1.092** [S NASM-C] | |
| Throat | ≈13.06 | ≈0.98 | Ø **0.402** | [S] PER. Station [D]: (0.3675 − 0.201) / tan 15° = 0.62 forward of the exit. |
| Nozzle exit plane | **≈13.68** | **≈0.36** | Ø **0.735** | [E] station. The exit is recessed inside the tail ring so the vanes fit behind it. **Check against the NASM tail photo before final.** |
| Graphite jet vanes (4) | ≈13.70 → 14.03 | ≈0.34 → 0.01 | see §5 | [E] |
| Tail base plane | 14.036 | 0.000 | ring Ø 1.118 | |

### 1b. Tanks and propellants

| Item | Alcohol tank (B-Stoff, **forward**) | LOX tank (A-Stoff, **aft**) | Flag |
|---|---|---|---|
| Order | Alcohol on top, LOX below. The alcohol duct runs through the LOX tank. | | [S] PER ("one at the front end contains alcohol … the second, at the rear … liquid oxygen"), NASM-A/B |
| Propellant mass | **3,710 kg** (HB 3,800 kg "filled", V2R/BL 3,710) | **4,900 kg** (HB "filled to overflow") | [!] Others give 3,810 / 3,965 (NASM) / 4,173 kg alcohol and 4,910 / 4,970 / 5,553 kg LOX. The handbook pair is used because it matches the flow × burn check in §2. |
| Fluid density | ≈860 kg/m³ (75 % ethanol / 25 % water) | 1,141 kg/m³ | [E] / [S] standard |
| Liquid volume | 3,710 / 860 = **4.31 m³**, plus 0.29 m³ ullage = **4.60 m³** | 4,900 / 1,141 = **4.29 m³** | [D]. The 0.29 m³ ullage is from [S] HB. Cross-check: PER says "two tanks, each of about 150 cu ft" = 4.25 m³. |
| Empty tank mass | 76 kg | 121 kg | [S] HB |
| Material | Al-Mg alloy, not load-bearing, hung inside the steel-skinned middle section | same | [S] NASM, BL |
| Diameter | 1.575 (wider end), tapered toward the front | 1.473 | [S] NASM. The LOX tank is narrower, leaving a thicker insulation gap. |
| Length (shell + domes) | ≈2.97 | ≈2.98 | [E] Fitted to the volume and to the 6.215 m middle section. NASM gives 3.43 / 3.38 including fittings. |
| Insulation | glass wool | glass wool | [!] NASM: the LOX tank was wrapped in glass wool. WSMR: the alcohol tanks and piping were insulated from the LOX cold. Model a glass-wool blanket filling the annulus between the tanks and the skin, thickest around the LOX tank. |
| Pressurisation, flight | Ram air through a pipe forward through the warhead, then N₂ from 3 bottles in the instrument bay once the ram pressure falls [S PER]. Valves 23/24 [S AEHS]. | Self-pressurised by boil-off, plus LOX gasified in a heat exchanger in the turbine exhaust; about 2.3 bar (34 psi) in flight, 1.4 bar (20 psi) on the ground | [S] PER, AEHS. HB lists 0.3 kg/s LOX through the heat exchanger, with an outlet temperature of 280 °C. |
| Boil-off on the pad | — | 320 kg in the 1st hour, 160 kg in the 2nd, 130 kg/h after that; the rocket can stand up to 6 h fuelled | [S] HB |

### 1c. Warhead and instrument compartment

| Item | Value | Flag |
|---|---|---|
| Warhead total | **≈1,000 kg** (PER "roughly 2,150 lb" = 975 kg) | [S] HB, PER |
| Explosive | **Amatol, 738 kg** (V2R, WPde) / 750 kg (HB "payload") / **910 kg** (WP) | [!] Use 738 kg for operational rounds; it matches the German data. The WP value of 910 kg is probably a later 60/40 fill. |
| Nose shell, empty | 250 kg | [S] HB |
| Gyros (LEV-3 control system) | **"Horizont"** (pitch, with the pitch-program drive) 5.4 kg; **"Vertikant"** (roll + yaw) 4.2 kg | [S] HB masses, WP names |
| Mischgerät (analogue mixing computer; adds rate and position terms) | 17 kg | [S] HB |
| Batteries | 2 × 27 V 20 Ah (52 kg total), plus a 50 V "Kommando" battery (8.7 kg) | [S] HB |
| Inverters | 3 (38 kg total): 40 V 500 Hz, 180 W, for the gyros and the Mischgerät | [S] HB |
| Radio | Brennschluss/"Kommando" receiver 19 kg; "Verdoppler" transponder 14 kg (46 MHz, 15 W) | [S] HB |
| Other | Main junction box 30 kg, fuze circuit 5 kg, pull-away umbilical plug 8 kg | [S] HB |
| N₂ bottles for the alcohol tank | 3, in the instrument bay | [S] PER |
| Total, instrument section | **450 kg** | [S] HB |

### 1d. Turbine and pump system ("T-Anlage")

| Item | Value | Flag |
|---|---|---|
| H₂O₂ (T-Stoff, 80 %; AEHS says 85 %) | **175 kg** (HB, V2R); V2R table says 129 kg | [!] Use 175 kg. |
| Permanganate (Z-Stoff; sodium or calcium permanganate solution, BL says potassium) | **13 kg** (HB) / 15.8–22 kg (V2R) | [!] Use 13–15 kg. |
| T / Z flow | 2.1 / 0.2 kg/s, giving **2.3 kg/s of steam** at **385 °C** and 25 atm in the steam chamber | [S] HB. PER gives 420 °C and 350 psi. |
| T-system mass | 73 kg | [S] HB |
| Pressure-air bottles | **7 bottles × 7 L at 200 atm** (12.25 kg of gas), battery mass 75.5 kg | [S] HB. PER Fig. 9 draws 6 bottles. AEHS gives 7,350 psi (507 bar) [!]. Use 7 × 7 L at 200 bar. |
| Reducing valve | 31 atm (HB) / about 450 psi = 31 bar (AEHS) | [S] |
| Turbine | 2-stage impulse wheel (AEHS); PER calls it a single wheel with partial admission | [!] |
| Turbine power | **580 hp** (V2R, AEHS, WP) / 460 hp (HB: 190 hp LOX pump + 270 hp alcohol pump) / 600–680 PS (WPde, BL) | [!] Use 580 hp as the rated figure; the HB 460 hp is the nominal absorbed power. Check: hydraulic power is LOX 0.063 m³/s × 1.90 MPa = 120 kW plus alcohol 0.067 × 2.23 = 150 kW, so 270 kW hydraulic against 343 kW (460 hp) of shaft power, an efficiency of about 0.79 [D]. |
| Speed | **3,800 rpm** nominal (HB, AEHS); about 4,000 (WP); 5,000 (PER); overspeed trip above 5,000 | [!] Use 3,800 rpm. |
| Pumps | LOX: 72 kg/s at 18.7 atm · alcohol: 58 kg/s at 22 atm; two centrifugal pumps with impellers of different diameter | [S] HB, PER |
| Pump mass | 159 kg | [S] HB |

### 1e. Combustion chamber ("Ofen") and nozzle

| Item | Value | Flag |
|---|---|---|
| Height (cups to exit) | **1.905** | [S] NASM-C |
| Outside diameter, maximum | **1.092** | [S] NASM-C |
| Gas-side diameter: chamber / throat / exit | **0.948 / 0.402 / 0.735** (3.11 / 1.32 / 2.41 ft) | [S] PER Fig. 18 |
| Expansion (area) ratio | (0.735 / 0.402)² = **3.34** | [D]. PER says "roughly 3.4/1", AX 3.29, AEHS 2.83 [!]. The "15.45 : 0.85" (V2R) and the "≈17" (BL) are **pressure** ratios, not area ratios. |
| Divergent half-angle | ≈15° (conical) | [S] AEHS |
| Chamber volume | ≈0.8 m³ | [S] BL |
| Mass | 422 kg chamber (HB), about 454 kg (NASM); 931 kg for the whole engine block with turbopump and frame | [S] |
| Injector head | **18 "Töpfe" (pre-chamber cups) in 2 rings: 6 inner + 12 outer** | [S] HTM. PER and AEHS confirm 18 cups, "concentric circles". |
| Each cup | Central brass LOX "rose" with 120 holes; 68 alcohol jets in 3 circles around it | [S] AEHS. Cross-check: 18 × 120 = 2,160 and 18 × 68 = 1,224, which matches V2R. |
| Regenerative cooling | Alcohol enters through 6 pipes near the nozzle exit, flows up the double wall (inner wall about 3 mm steel) to the head, and is heated to about 70 °C | [S] AEHS, PER, BL, WP |
| Film cooling | About 3 % of the fuel through small radial holes in **4 circumferential manifold rings** along the chamber and throat | [S] AEHS, PER |
| Chamber pressure | **14.5–15 atm** (HB 14.5, AX 15 bar, PER 294 psi = 20 bar [!]) | Use 15 bar. |
| Chamber temperature | **≈2,700 °C** (NASM, PER 3,000 K) | [!] HB says 2,000 °C; WP 2,820 °C. |
| Exit gas velocity | 2,000 m/s (HB, WP); PER about 7,000 ft/s = 2,130 m/s | [S] |
| Skin temperature | Never above about 950 °C (PER, from recovered chambers) | [S] |

---

## 2. Propulsion numbers

| Quantity | Value | Flag |
|---|---|---|
| Thrust, sea level | **25 t = 245 kN** (HB 25.7 t, BL 270 kN) | [S][!] Use 25 t. |
| Thrust, vacuum | 245 + p₀·Aₑ, with Aₑ = π/4 × 0.735² = 0.424 m² and p₀·Aₑ = 43 kN, gives **≈288 kN = 29.4 t** | [D]. WP gives 29 t "at altitude". BL 300 kN, AX 312 kN. |
| Propellant flow | LOX **72 kg/s** + alcohol **58 kg/s** = **130 kg/s** (WP 68 + 55 = 123) | [S] HB |
| Mixture ratio O/F (by flow) | 72 / 58 = **1.24** | [D]. AEHS 1.13 [!]. The loaded ratio is 4,900 / 3,710 = 1.32 [D]; the extra LOX covers boil-off and the heat exchanger. |
| Isp, sea level | 245,200 / (130 × 9.807) = **192 s**. Effective exhaust velocity c = 2,000 m/s gives 204 s. | [D] / [!] AX 203 s. Use about 200 s. |
| Isp, vacuum | 288,000 / (130 × 9.807) = **226 s** | [D]. AX 239 s is high [!]. |
| Burn time | 60–65 s operational (HB 60–63; WP up to 65); MW 18014 burned 67.5 s | [S] |
| Check | 8,610 kg ÷ 130 kg/s = 66 s at full flow | [D] Consistent. |
| Propellant total | 3,710 + 4,900 = **8,610 kg** + 175 kg T + 13 kg Z | [S][D] |
| Dry mass (incl. warhead) | **≈4,000 kg** (HB, AX 4,008) | [S]. BL 2,850 kg excludes the warhead. |
| Mass at cutoff | 4,040 kg at 35 km (V2R); 4,270 kg in SIM | [S] / [E] |
| Launch mass | **12,800 kg** (HB 12,700–12,900) | [S] |
| Liftoff T/W | 25 / 12.8 = **1.95**, so net about **0.95 g** upward | [D]. HB says lift-off acceleration "1 g". |
| Peak acceleration | **≈6 g** just before cutoff (HB). SIM gives 6.7 g thrust acceleration at 65 s. | [S] / [E]. V2R says "8 G" [!]. |

---

## 3. Launch and ignition sequence

| T (s) | Event | Flag |
|---|---|---|
| X−110 → X−90 min | Meillerwagen arrives, erects the rocket onto the firing table, and its cradle releases | [S] MW (doc. 5240/44 gKdos) |
| X−55 min | B-Stoff (alcohol) and T-Stoff fuelling, 20 min | [S] MW |
| X−30 min | A-Stoff (LOX) and Z-Stoff fuelling, 10 min. LOX is loaded last because it boils off. | [S] MW |
| about X−13 min | Meillerwagen pulled away | [S] MW |
| about X−30 min | Gyros and servos warmed up (servo warm-up takes 30 min) | [S] HB |
| ≈ −8 | **Zündung**: an electrically fired pyrotechnic igniter is pushed up into the chamber through the nozzle. It is a "pinwheel" of small powder charges on a **wooden stick/cross** fixed to the launch table, and it spins to spread the flame. | [S] AEHS (stick); "cross" as commonly described [E] |
| ≈ −6 | **Vorstufe**: valves open and propellant enters **by gravity** at about 10 % flow. The operator checks the flame visually and scrubs if it looks wrong. | [S] AEHS |
| −6 → −3 | Vorstufe thrust **≈2.5–3 t**, held about 3 s | [!] AEHS gives 5,500 lbf (2.5 t), V2R "3 t for 3 s". WP gives "8 t preliminary". Use **≈3 t visible flame, no motion**; the 8 t figure matches the **8-t valve** stage instead. |
| −3 → 0 | **Hauptstufe**: the main-stage button starts an automatic sequence. H₂O₂ goes to the steam generator, the turbopump spins up, pump pressure opens the main valves fully, and thrust climbs through about 8 t to **25 t** in about 2–3 s. | [S] AEHS · [E] ramp time |
| 0 | **Liftoff** when thrust exceeds 12.8 t, about 1 s into the ramp; net acceleration about 1 g once at full thrust | [D] |
| 0 → 4 | Vertical rise. SIM: about 50 m at 4 s, 90 m at 5 s. | [S] WPde/BL (programme starts after 4 s) · [E] SIM height |
| 4 → ≈54 | **Pitch programme**: a stepping drive on the Horizont gyro tilts the rocket over toward the target. It reaches about 47–49° from vertical by about 50–54 s and then holds. | [S] V2R (49° at 54 s), HB (Brennschluss angle 47° from vertical), BL |
| ≈25 | Mach 1 (SIM 25.3 s) | [S] V2R, SCH |
| ≈45 | Max q: 8–10,000 kg/m² (78–98 kPa) at about 12 km and 650 m/s. SIM: 79 kPa at 42.5 s, 11 km, 658 m/s. | [S] HB |
| cut −3 | **Vorendstufe**: the 25-t valve closes and the engine runs on at 8 t through the 8-t valve, which avoids water hammer and gives a precise cutoff | [S] AEHS, WP (Sutton) |
| **≈60–65** (up to 68) | **Brennschluss**: the 8-t valve closes when the commanded speed is reached. The signal comes from a ground radio Doppler measurement ("Kommando" receiver) or, later, an onboard integrating accelerometer (I-Gerät, PIGA). About 20 % of operational rounds also flew a guide beam (Leitstrahl) for azimuth. | [S] WP, BL, HB |

---

## 4. Flight profile

### 4a. Sourced points (operational shot, about 300–320 km)
| Item | Value | Flag |
|---|---|---|
| Cutoff speed | **≈1,500–1,600 m/s** (HB about 1,500; BL, WPde about 1,600) | [!] Use 1,600 m/s for a 320 km shot. 1,500 m/s gives about 270 km in SIM. |
| Cutoff altitude | HB about 28 km · BL about 22 km · V2R about 35 km | [!] SIM gives 28.4 km at 65 s and 31 km at final cutoff. |
| Cutoff downrange | about 25 km (HB) · 24 km (BL) | [S] |
| Velocity at cutoff, angle from vertical | **47°** (HB) | [S] |
| Apogee | about 80 km (HB), **88–90 km** (WP, V2R), 96–97 km (V2R alternative) | [!] Use about 90 km (SIM 91 km). |
| Total flight time | **≈5 min** (HB 320 s; SIM 324 s) | [S] |
| Impact speed | 800 m/s (HB) · 900–1,100 m/s (BL) · 2,880 km/h = 800 m/s (WP) · 1,100 m/s (V2R) | [!] Use about 800–950 m/s; SIM gives 960 m/s. Supersonic either way, so the bang comes after the impact. |
| Impact angle | about 50° below horizontal (SIM) | [E] |
| Max skin temperature | 300–500 °C (HB) | [S] |
| Re-entry peak speed | ≈1,600 m/s at about 25 km on the way down, before air braking | [E] SIM |

### 4b. SIM table: operational 320 km shot [E]
Model: m₀ = 12,800 kg; ṁ = 130 kg/s; F = 300 kN − p·Aₑ (about 257 kN at sea level, 300 kN in vacuum); a 2 s thrust ramp at liftoff; vertical for 4 s; a linear tilt to 50° from vertical at 54 s; an 8-t final stage for the last 35 m/s; cutoff at 1,600 m/s; US76 atmosphere; Cd(M) peaking at 0.37 around M 1.2 [E]; spherical Earth.

**Validation.** The model reproduces the handbook's max-q point (45 s, 12 km, 650 m/s) and its cutoff angle (47–48° from vertical). Flown **vertically** to 1,600 m/s it reaches **174.9 km** with a 68.4 s burn, against MW 18014's **174.6 km with a 67.5 s burn**.

| t (s) | Alt (km) | V (m/s) | Mach | Sensed accel (g) | Downrange (km) | Mass (kg) | Path angle above horizon (°) |
|---|---|---|---|---|---|---|---|
| 0 | 0.0 | 0 | 0 | 1.06 (ramp) | 0 | 12,800 | 90 |
| 5 | 0.1 | 44 | 0.1 | 2.15 | 0 | 12,213 | 90 |
| 10 | 0.5 | 103 | 0.3 | 2.27 | 0 | 11,563 | 86 |
| 15 | 1.1 | 168 | 0.5 | 2.40 | 0.1 | 10,913 | 82 |
| 20 | 2.1 | 241 | 0.7 | 2.55 | 0.3 | 10,263 | 77 |
| 25 | 3.5 | 321 | 1.0 | 2.60 | 0.6 | 9,613 | 73 |
| 30 | 5.2 | 402 | 1.3 | 2.65 | 1.2 | 8,963 | 69 |
| 35 | 7.2 | 492 | 1.6 | 2.89 | 2.1 | 8,313 | 64 |
| 40 | 9.6 | 597 | 2.0 | 3.24 | 3.4 | 7,663 | 60 |
| 45 | 12.4 | 723 | 2.5 | 3.68 | 5.1 | 7,013 | 56 |
| 50 | 15.6 | 876 | 3.0 | 4.25 | 7.5 | 6,363 | 52 |
| 55 | 19.3 | 1,060 | 3.6 | 4.91 | 10.6 | 5,713 | 48 |
| 60 | 23.5 | 1,282 | 4.3 | 5.70 | 14.6 | 5,063 | 45 |
| 65 | 28.4 | 1,551 | 5.2 | 6.69 | 19.7 | 4,413 | 43 |
| **67.7 cutoff** | **31.3** | **1,600** | 5.2 | (8-t stage about 2 g, then 0) | 22.9 | 4,266 | 42 |
| 100 | 60.6 | 1,401 | — | 0 | 60.8 | | 33 |
| 140 | 83.3 | 1,235 | — | 0 | 107 | | 18 |
| **181 apogee** | **91.0** | 1,174 | — | 0 | 155 | | 0 |
| 240 | 74.6 | 1,301 | — | 0 | 223 | | −25 |
| 280 | 44.8 | 1,504 | — | 0.02 | 270 | | −38 |
| 300 | 24.4 | 1,604 | 5.4 | 0.5 (drag) | 294 | | −43 |
| **324 impact** | 0 | **≈960** | 2.8 | 6.4 (drag) | **317** | | **−50** |

The real burns were 60–65 s, slightly shorter than SIM's 68 s, because the real thrust was probably closer to 26–27 t. For the film, compress SIM's times by about 5 % if a 64 s burn is wanted.

### 4c. Record vertical shot and first success
| Flight | Data | Flag |
|---|---|---|
| **MW 18014**, 20 June 1944, Peenemünde | Vertical launch, 67.5 s burn, apogee **174.6 km**: the first human-made object above 100 km | [S] WP, WPde (Neufeld) |
| MW 18012, 18 June 1944 | 64.5 s burn, about 127 km | [S] WPde |
| **V4 (A-4/4), 3 Oct 1942**, **Prüfstand VII**, Peenemünde | Cutoff at x+57.8 s (WPde 58 s); apogee **84.5 km**; range 190 km; flight time 296 s, into the Baltic | [S] SCH, WPde, WP (Neufeld). [!] Cutoff speed: SCH 1,500 m/s, WPde peak 4,824 km/h = 1,340 m/s. |

---

## 5. Controls

| Item | Value | Flag |
|---|---|---|
| Jet vanes (Strahlruder) | **4, graphite** (molybdenum on earlier A-5 work), in the exhaust just aft of the nozzle exit, on the fin azimuths | [S] WP, WPde, PER |
| Jet vane size | Blade about 0.35 chord × 0.20 span × 0.05 thick, roughly trapezoidal, on a steel shaft through a block with heat-sink plates | [E] from photos. **No source with numbers was found.** |
| Jet vane deflection | No figure found. Model a working range of about ±15° and a mechanical stop near ±25°. | [E] |
| Erosion | Graphite burns away through the flight and causes a 3–5 % thrust loss even undeflected. Vanes are brittle and can crack from uneven heating. By cutoff a vane is visibly rounded and thinned. | [S] general jet-vane literature (WP "Thrust vectoring") · [E] V-2 specifics |
| Air rudders (Luftruder) | **4**, one at the aft outer corner of each fin, **0.42 × 0.28** | [S] PER Fig. 21 |
| Servos (Rudermaschinen) | 4 electro-hydraulic units in the tail, each turning **one jet vane plus its air rudder together through a chain drive**. HB tail data: servo motors 160 kg in total. | [S] PER ("pairs of internal and external controllers were coupled"), NASM (chain drive), HB |
| Axis assignment | One opposite pair (vane + rudder) moves **together for pitch** (Horizont gyro + programme). The other pair moves **together for yaw and differentially for roll** (Vertikant gyro). Fin I is aligned on the launch azimuth. | [S] PER, WP. Which fin number belongs to which pair is [E]. |
| Effectiveness | At liftoff the air rudders do nothing; the jet vanes provide all control. Above about 35 km the air rudders are useless again. | [S] PER |

---

## 6. Launch hardware

| Item | Value | Flag |
|---|---|---|
| Meillerwagen | Dimensions in REFERENCES.md. Hydraulic erector driven by a VW KdF petrol engine with a 3-piston pump, a 70 L oil tank and 2 lifting rams. | [S] MW |
| Erection time | About 10–15 min, to vertical over the table | [E]. One secondary source says 12 min; not verified. |
| Brennstand (firing table) | Square frame on 4 screw-jack legs. A ring carries the rocket at its 4 fin bases, so the rocket stands on its fins. A "lemon-squeezer" conical **blast deflector** sits underneath. The table rotates to align fin I. | [S] MW, BL · [E] for the size (REFERENCES.md: ring about 3.0, height about 1.0) |
| Battery vehicles at the site | Sd.Kfz. 7/3 fire-control half-track, Sd.Kfz. 251, Hanomag SS-100 tractor, Meillerwagen, Opel Blitz alcohol tanker, LOX trailer (Fahrbare Sauerstoff-Tankwagen), T-Stoff trailer | [S] MW |
| LOX logistics | A 6,400 kg tanker load, of which about 1,500 kg evaporates before fuelling | [S] V2R |
| Arrival to launch | About 110 min in the drill (doc. 5240/44) | [S] MW |
| Crew | No reliable firing-platoon size was found. Photos show about 10–20 men at the table. | [E] |

---

## 7. Historical context (short)

| Item | Value | Flag |
|---|---|---|
| First success | 3 Oct 1942, V4, Prüfstand VII, 84.5 km, 190 km range | [S] |
| First combat use | **8 Sept 1944**: Paris in the morning, London (Chiswick) the same evening | [S] WP |
| Launched against targets | **≈3,172** (Belgium 1,664, of which Antwerp 1,610; UK 1,402, of which London 1,358; France 76; Netherlands 19; Remagen 11). About 3,200 in all. | [S] WP |
| Built | About 5,975–6,000, including tests; 5,789 verifiable from the Mittelwerk | [S] WP, WPde |
| Killed by attacks | London about 2,754, Antwerp about 1,736. Total **about 5,000–9,000** (WPde about 8,000; WP about 9,000 civilians and military). | [!] |
| Forced-labour deaths | About **12,000** prisoners died **producing** V-2s (WP). The Mittelbau-Dora complex as a whole lost **16,000–20,000** (WPde, out of about 60,000 deported). More people died making it than were killed by it (Neufeld). | [!] |
| Operation Paperclip | 126 principal designers taken to the US (WP), plus von Braun's group; Fort Bliss / White Sands | [S] |
| US V-2 flights | White Sands 1946–52 (Hermes). 24 Oct 1946 (V-2 No. 13): first photo of Earth from space. | [S] WP |
| Bumper-WAC | 8 flights, 1948–50. **Bumper 5, 24 Feb 1949: about 393–400 km**, a record. Bumper 8, 24 July 1950: the first launch from Cape Canaveral. | [S] https://en.wikipedia.org/wiki/RTV-G-4_Bumper |
| USSR | A-4 launches from Kapustin Yar from 18 Oct 1947. **R-1** (Korolev, a close copy built in the USSR: 14.65 m, 27.2 tf) first tested from 13 Sept 1948 (some sources date the first success to 10 Oct 1948). About 150 Germans worked at Gorodomlya. | [S] https://en.wikipedia.org/wiki/R-1_(missile), WP |

---

## 8. What to model (priority internal parts)

| # | Part | Size to model | Station (s / z) |
|---|---|---|---|
| 1 | **Combustion chamber + nozzle** with 18 cups (6 inner + 12 outer ring), double wall, 4 film-cooling manifold rings, 6 alcohol inlet pipes near the exit | H 1.905, outer Ø 1.09, gas Ø 0.948 / throat 0.402 / exit 0.735 | s 11.78–13.68 / z 2.26–0.36 |
| 2 | **Turbopump**: transverse shaft, steam turbine in the middle, LOX pump and alcohol pump on either side | ≈0.95 × 0.55 × 0.55 | centre s 10.95 / z 3.09 |
| 3 | **LOX tank** with glass-wool blanket, and the **alcohol duct through its centre** (Ø 0.16) | Ø 1.473 × 2.98 | s 6.62–9.60 / z 7.42–4.44 |
| 4 | **Alcohol tank**, tapered at the front | Ø 1.575 (→ ≈1.35 forward) × 2.97 | s 3.48–6.45 / z 10.56–7.59 |
| 5 | **Steam plant**: H₂O₂ ellipsoid, small Z-tank, steam generator, and a cluster of 7 air bottles (7 L each) | T-tank ≈Ø 0.65; bottles Ø 0.14 × 0.5 | s 9.75–11.1 / z 4.3–2.9 |
| 6 | **Thrust frame** (steel tube truss) from the 9.64 ring down to the chamber head | ≈Ø 1.4 at the top tapering to ≈1.0; 2.3 tall | s 9.64–11.95 / z 4.40–2.09 |
| 7 | **Instrument bay**: cruciform bulkhead in 4 quadrants, Horizont + Vertikant gyro boxes, Mischgerät, 2 batteries, receivers, 3 N₂ bottles | frustum Ø 1.12 → 1.44, 1.41 long | s 2.01–3.42 / z 12.03–10.62 |
| 8 | **Warhead**: 6 mm steel shell, amatol fill (738 kg, 0.46 m³), central fuze tube, ram-air pipe | ogive base Ø ≈1.12, 2.01 long | s 0–2.01 / z 14.04–12.03 |
| + | Jet vanes ×4 (graphite blocks, eroding), with chain drive to the air rudders, and 4 servos | vane ≈0.35 × 0.20 × 0.05 [E] | s 13.70–14.03 / z 0.34–0.01 |

**Open checks before the final render:** the nozzle exit recess and the vane positions against the NASM tail photo (REFERENCES.md, ref image 5); the body taper over s = 3.4–5.5; and the jet-vane dimensions.
