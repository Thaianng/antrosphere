# Agena D Target Vehicle (GATV-5003, Gemini 8, 16 March 1966): numbers behind scripts/crafts/agena.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate read off a photo, **M** = MODEL (layout chosen to read right; not documented).

## Sources
- [MR6A] NASA MSC-G-R-65-5, *Gemini Program Mission Report, Gemini VI-A* (Jan 1966), section 3.4 "Gemini Agena target vehicle" (GATV 5002, "virtually identical to those to be used on future rendezvous missions", so it is the reference for 5003). Text plus figures 3.4-1 (GATV), 3.4-2 (shroud), 3.4-5 (aft section), 3.4-7 (TDA), 3.4-8 (latch sequence), 3.4-9 (lights and antennas), 3.4-10 (status display panel), 3.4-11 (SPS schematic). https://www.ibiblio.org/apollo/Documents/19790076749_1979076749.pdf
- [PK12] NASA Release 66-272, *Gemini 12 press kit* (Nov 1966), "Agena Target Vehicle" spec block, pp. 38–39. http://mirror.heroicrelics.org/www-lib.ksc.nasa.gov/lib/archives/gemini/Gemini12pk.pdf
- [GG] geminiguide.com, *Docking* (from the Gemini familiarization manual): TDA latches, discharge fingers, rigidizing, the status display table, index bar. https://www.geminiguide.com/Systems/docking.html
- [AX] Encyclopedia Astronautica: *Gemini Agena Target Vehicle* (Model 8247 = XLR-81-BA-13, 45:1 80 % bell, regeneratively cooled to 13.3:1 then a radiation-cooled titanium extension, ±5° gimbal, status panel lamps) http://www.astronautix.com/g/geminiagenatargetvehicle.html; *Bell 8096* (71.2 kN, 293 s, Pc 35 bar, ε 45) http://www.astronautix.com/b/bell8096.html; *Agena D*.
- [SI] gemini.spaceinfo.at, *Gemini Agena Target Vehicle (GATV)*: 7.93 m, 1.52 m, the 2.1 m retractable L-band boom antenna, the antenna list. https://gemini.spaceinfo.at/en/gemini-agena-target-vehicle-gatv/
- [NSSDC] NSSDCA 1966-019A *Gemini 8 Agena Target*: ≈7.93 m × 1.52 m, dry 1853 kg, 3228 kg at injection. https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1966-019A
- [WP] Wikipedia, *Agena target vehicle*: 26 ft (7.92 m) × 5 ft; GATV-5003 orbit mass 7,117 lb (3,228 kg); Bell 8247 qualified for 15 restarts.
- Photos: [P8] NASA S66-25782 (Agena 5003 seen from Gemini 8, Commons "Gemini VIII Mission Image - Agena (S66-25782).jpg"); [P10] Commons "Gemini and Agena D.jpg" (Agena 5005 from Gemini 10, close side view with the aft rack); S66-25778.

## Whole vehicle
| item | value | tag |
|---|---|---|
| length in orbit, TDA cone lip to main nozzle exit | 7.93 m (26 ft) | S [NSSDC, SI, WP, PK12] |
| diameter | 1.524 m (5 ft) | S [PK12, NSSDC] |
| mass in orbit, fuelled | 3228 kg (7,117 lb) | S [WP, NSSDC] |
| dry mass | 1853 kg | S [NSSDC] |
| propellant left in orbit | ≈1375 kg, ≈22 % of the load; the builder's default fill is 0.25 | D (3228 − 1853) |
| fuel / oxidizer (PPS) | UDMH / IRFNA (inhibited red fuming nitric acid) | S [MR6A, PK12] |
| fuel / oxidizer (SPS) | UDMH / MON (mixed oxides of nitrogen), nitrogen pressurant | S [MR6A, PK12] |

## Stations (y = 0 at the main nozzle exit, +y forward, metres)
Section lengths come from [MR6A] where given; the rest are read off [P8]/[P10], scaled so the total is 7.93 m (±0.1 m).

| part | y | tag |
|---|---|---|
| main nozzle exit | 0.00 | — |
| aft rack (open equipment rack round the engine, SPS modules, N2 spheres) | 0.80 – 2.18 | E [P8, P10] |
| aft fairing cone (white), r 0.50 → 0.762 | 2.18 – 2.83 | E [P10] |
| magnesium mating ring (aft section / tank) | 2.83 | S (the ring) [MR6A] / E (place) |
| integral tank skin, bare aluminium | 2.83 – 5.25 | E [P8] |
| tank inside, hemispherical ends, overall | 3.279 m (129.08 in), 2.30 – 5.58 | S length [MR6A] / M place |
| forward section (guidance, batteries, C&C) | 5.25 – 6.28 | E [P8] |
| auxiliary forward rack | 6.28 – 6.73, 0.445 m (17.5 in) | S [MR6A] |
| TDA docking adapter | 6.73 – 7.28 | E [P8] |
| docking cone (unrigidized), lip | 7.38 – 7.93 | E [P8] / M depth |

## Tanks [MR6A]
- One integral skin tank, the forward cell fuel, the aft cell oxidizer; the forward cell's aft hemisphere is the common bulkhead (it bulges aft into the oxidizer cell). Overall 129.08 in with hemispherical ends [S].
- Forward (fuel) cell 75.3 ft³ (2.13 m³), 553.31 gal; aft (oxidizer) cell 98.4 ft³ (2.79 m³), 738.0 gal [S].
- With r = 0.745 m hemispheres: barrel 1.755 m, the fuel barrel between the common bulkhead's equator and the forward dome 0.23 m [D: 2.13 = 2·(2/3)πr³ + πr²L]. The oxidizer cell then comes to 2.72 m³ (source 2.79) [D].
- Two fairings outside the tank carry wiring and plumbing [S]; placed at the top (−z, with the row of black thermal squares seen in [P8]) and the bottom (+z) [E/M].
- Propellants are modelled settled aft (as after an SPS Unit I ullage burn), filled to opts.fill of each cell's volume [M].

## Primary propulsion: Bell Model 8247 (XLR81-BA-13)
| item | value | tag |
|---|---|---|
| thrust | ≈16,000 lbf (71.2 kN) | S [MR6A, PK12, AX] |
| chamber pressure | 35 bar | S [AX 8096] |
| expansion ratio | 45:1, 80 % bell | S [AX] |
| regenerative cooling to | 13.3:1, then a radiation-cooled titanium extension | S [AX] |
| throat radius | 0.059 m | D: At = F / (Cf·Pc), Cf ≈ 1.85 |
| exit radius | 0.397 m (exit Ø 0.79 m) | D: rt·√45; agrees with [P10] (exit ≈ half the body diameter) |
| regen / extension joint | r 0.216 m | D: rt·√13.3 |
| bell length throat → exit | 1.03 m | D: 0.8 × (re − rt) / tan 15° |
| gimbal | ±2.5° by pitch and yaw actuators (hydraulic) [MR6A]; ±5° quoted by [AX] | S |
| restarts | ≥5 required, 15 demonstrated | S [AX, WP] |
| how far it sticks out aft of the rack | 0.8 m | E [P8, P10] |
| chamber, turbopump, gas generator layout | | M |
| extension colour | dark grey-green with a grid of stiffening ribs | E [P10] |

## Secondary propulsion (SPS) [MR6A, PK12]
- Two modules on diametrically opposite sides of the aft section [S]; here at ±x [M].
- Each module a complete pressure-fed system: one 16 lbf chamber (Unit I) and one 200 lbf chamber (Unit II), fixed, at the aft end of the module, both aft-firing [S]. Pairs fire together: 32 lbf or 400 lbf [S].
- Unit I: ullage and vernier; Unit II: small velocity changes [S].
- Module shape: a curved box on the rack, polished with black slots (radiator/thermal pattern) [E, P10]; size 1.0 m × 0.20 m deep × 80° of arc [M]. Nozzle sizes [M].

## Attitude control [MR6A]
- Three 2200 in³ nitrogen spheres, 140 lb of N₂ at ≈3600 psia [S] → sphere radius 0.205 m [D]. Two sit on a gold truss on top of the rack in [P10] [E]; the third is put below [M].
- Two thrust-valve clusters, three valves each at right angles, on the z axis on opposite sides of the aft rack; 10 lbf (high) or 0.5 lbf (low) [S].

## Target docking adapter (TDA, McDonnell) [MR6A, GG]
- Bolted to the forward face of the auxiliary rack; an adapter section and a docking cone; carries the status display, radar (L-band) transponder, two L-band spiral antennas, the latches, acquisition and approach lights, the mooring drive and the hardline umbilical [S].
- Cone: a truncated cone, large end forward, double-skinned (inner and outer panels on rings), the contact surface coated with a solid film lubricant [S]. A V-shaped notch in the large end, a slot at the tip of the V for the spacecraft's index bar [S, GG].
- Impact area: a 58 in (1.47 m) circle for the 32 in forward end of the spacecraft [S] → inner lip radius 0.737 m [D]; inner radius at the back 0.40 m and depth 0.55 m [M, chosen so the Gemini R&R section (0.55 m long) sits inside it].
- Notch: 0.15 m deep, ±0.20 rad wide at the lip, slot 0.05 m wide, 0.06 m deeper [M].
- Seven hydraulic dampers in three sets 120° apart: the top set one lateral and two longitudinal (the two at 87° to each other), the two lower sets one lateral and one longitudinal each [S].
- Three spring-loaded latch hooks 120° apart inside the cone, each with a limit switch [S]; three 24 in (0.61 m) beryllium-copper discharge fingers, equally spaced, reaching the R&R section first [S].
- Rigidizing: the mooring drive (motor, three gearboxes, four flexible shafts, an H-drive gearbox) pulls the cone back onto the adapter pads [S]; travel 0.06 m [M].
- Colour: the cone is dark (black/charcoal) with a bright metal lip in [P8] and [P10]. The brief called it "white"; the builder follows the photos and takes opts.coneColor to override.

## Status display panel [MR6A fig. 3.4-10, GG, AX]
- Three parts, mounted at the top of the forward end of the docking adapter (just behind the V notch), visible to the crew during and after docking, under a sun shade [S].
- Left: DOCK (green), RIGID (green), PWR (green, vertical lettering), MAIN ENG burn-time clock. Centre column: MAIN (red), MAIN (green), ARMED (amber), SEC HI (green), SEC LO (green). Right: SEC ENG burn-time clock, ATT (green, vertical lettering), ATT GAS synchro dial (percent) [S].
- Each indicator has two lamps; dimming circuit except MAIN red [AX].
- Size 0.72 × 0.18 m, tilted 35° outward [M].

## Lights [MR6A fig. 3.4-9, GG]
- Acquisition lights (2 on the docking adapter, held retracted by the cone during ascent): capacitor-discharge flashers, ≥20 µs flashes, 75–90 per minute, ≥100 cd effective over 90°, visible at 20 nmi, own battery [S]. Placed either side of the status panel [M].
- Approach lights (2) on the docking adapter, aimed to light the cone [S]; at the +z side per fig. 3.4-9 [E].
- Six coloured running lights: red on the left and green on the right near the TDA, 35° each side of −z; amber ones along the body [S/E]. Two 6 V batteries [S].

## Antennas [MR6A, SI, PK12]
- L-band docking-phase set: a loop dipole on a motor-driven extendible boom (2.1 m [SI]), and two parallel-connected spiral antennas on the TDA [S]. Boom root near the top of the TDA [E, P8/P10]; the boom's coiled cable and the white dipole canister at the tip from [P8] [E].
- C-band and S-band beacons (one each) with linearly polarized antennas; telemetry ascent and orbit antennas (VHF); the UHF command antenna, a quarter-wave monopole on the aft section [S]. Positions per fig. 3.4-9, sizes [M] (quarter-wave lengths: UHF ≈0.17 m, VHF ≈0.31 m [D]).

## Aerodynamic shroud (ascent only; opts.shroud)
- Two phenolic-fibreglass halves split on a longitudinal plane, pivot brackets at the base for nose-first separation, two spring separators [S].
- 117 in long: a 23.5 in cylinder of 65 in diameter, a cone, a 12 in diameter spherical nose [S]. The stated 15° half-angle does not close with those numbers; the builder uses 16.7°, which does [D].
- Base station: on the TDA adapter at y 7.12 [M] (anything lower and the 65 in cylinder cannot clear the docking cone lip).

## Docking with buildGemini() (titan-gemini.mjs)
- Gemini's R&R section (0.746 → 0.982 m diameter, 0.55 m long) slides into the cone nose first; the index bar on the R&R section (extended pyrotechnically [GG]) sits in the slot at the tip of the V notch. Gemini 8 carried the rendezvous radar, so buildGemini({flight: '6'}) is the right fit (No. 6 and No. 8 share the radar nose). The nose fairing is hidden (it was ejected in orbit).
- The Gemini frame is turned 180° about x (nose toward −y, hatches toward −z, the notch side). The nose tip (r 0.373) passes 0.08 m through the cone's 0.40 m back ring into the adapter, and the R&R section bears on that ring 1 cm inside it; the R&R base (r 0.491) is then 0.08 m inside the lip and the index bar sits in the slot [M]. Rigidizing pulls cone and spacecraft back 0.06 m together.
- dockTransform(rigid) gives the Gemini root's position and quaternion in the Agena frame: position y = 7.30 + 5.736 − 0.06·rigid (5.736 = Gemini nose tip above its adapter base, TG.rm.tip − TG.ad[0]).
- Index bar: 0.31 m radial, 0.05 × 0.03 m [M].
