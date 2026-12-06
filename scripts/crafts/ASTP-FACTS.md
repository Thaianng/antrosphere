# Apollo–Soyuz (July 1975): numbers behind soyuz7ktm.mjs, astp-dm.mjs and apas75.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate or read off a photo or drawing, **M** = MODEL (a layout chosen to read right, not documented).

## Sources
- [PK] NASA, *Apollo-Soyuz Test Project press kit* (July 1975). The OCR text layer was read, pp. 75–76 (CSM probe-drogue, DM, docking system), and the drawings on pp. 77–78 ("ASTP Docking Module", "Typical docking system major components"): https://www.nasa.gov/wp-content/uploads/static/history/astp/documents/astp%20press%20kit%20(us).pdf
- [MHH] D.S.F. Portree, *Mir Hardware Heritage*, NASA RP-1357 (1995), §1.9 ASTP Soyuz, fig. 1-21 and fig. 1-22 (PDF read): https://ntrs.nasa.gov/api/citations/19950016829/downloads/19950016829.pdf
- [RSW] A. Zak, RussianSpaceWeb, "Soyuz 7K-TM" (read): http://www.russianspaceweb.com/soyuz-7k-tm.html
- [WP-APAS] Wikipedia, "Androgynous Peripheral Attach System" (read). It summarises Syromiatnikov's APAS history.
- [AX] Encyclopedia Astronautica, Soyuz 7K-TM (read; secondary).
- [NASA-DM] NASA line drawing "ASTP Docking Module", which gives the dimensions 124 in and 57-1/2 in (Wikimedia Commons, *Apollo ASTP Docking Module.jpg*).
- Photos (Wikimedia Commons, NASA/NARA): *Soyuz 19 (Apollo Soyuz Test Project) spacecraft.jpg*; AST-02-094 (side view); *Soyuz-19 Docking End.jpg*; *APAS-75 testing.jpg* (US unit, Jan 1975); *APAS-75 inspection.jpg*; *Korolev Historical Museum Soyuz-Apollo Part of ASTP Docking Module.jpg* (Soviet unit); *Backup Docking Module (ASTP) - Air and Space.jpg* (NASM backup DM).
- Not reached: NASA SP-4209 *The Partnership* (no numbers needed beyond the above) and Syromiatnikov's APAS papers (not found online). The APAS ring sizes below are therefore E.

## Soyuz 7K-TM (Soyuz 19)
| item | value | tag |
|---|---|---|
| length | 7.48 m (Soyuz 19); Soyuz 22 7.6 m | S [MHH] |
| max diameter / habitable modules | 2.72 m / 2.2 m | S [MHH] |
| launch mass | 6680 kg [MHH]; 6790 kg [RSW, AX] | S |
| span across solar arrays | **8.37 m** | S [MHH] |
| arrays | two wings, **3 panels** each, with whip antennas at the tips | E photos |
| panel | 0.86 m (span) × 1.20 m (chord) × 24 mm, 3 per wing, 40 mm gaps, 0.12 m yoke; tip at x = 4.18 | D from the span / E chord from photos |
| array area | ≈6.2 m² (6 × 0.86 × 1.2) | D (not sourced) |
| cells | 43 × 75 mm, blue-black, a centre bar and white bus bars | E photos |
| array root | PAO aft end on struts from the skirt and the radiator frame, wing centre y = 0.68 | E photo / M struts |
| fold (stowed) | accordion about the chordwise hinges, then the root swings the pack 90° against the body | **M** (pivot_solar_wing_L/R, pivot_solar_panel_L2/L3/R2/R3) |
| docking unit | APAS-75 replaces probe/drogue; the launch shroud was modified for the outward guides | S [MHH, RSW] |
| removed vs 7K-T | probe, collar and latches, Igla dish and forward whips, the two PAO whips (stand-ins for the arrays on the 7K-T) | S (7K-T had whips in place of the arrays) / E (no Igla visible in AS-19 photos) |
| colour | "modified coloration for compatibility with Apollo rendezvous sensors": teal-green insulation (#557f68) instead of khaki; PAO radiator white | S fact [MHH] / E colour from photos |
| antennas | UHF 121.75 MHz, Apollo VHF 259.7/296.8 MHz, radio/TV, command and trajectory, telemetry | S list [RSW]; places and shapes E/M (a crossed-dipole mast on the BO, a long whip) |
| beacons and targets | light beacons and visual targets reinstated | S [RSW]; 2 beacons + 2 white cross targets on the BO, places M/E |
| APAS clocking | petals turned 30° about the axis | M |
| crew | Leonov, Kubasov (the 7K-T crew placeholders renamed) | S |

## APAS-75 (apas75.mjs, used by both)
| item | value | tag |
|---|---|---|
| guides | 3 spade-shaped petals, **outward-facing** (APAS-89 turned them inward) | S [MHH, WP-APAS] |
| outer diameter (petal tips) | **2.03 m** | S [WP-APAS: APAS-89 "reduced from 2030 mm to 1550 mm"] |
| passage | Ø 0.80 m | S [WP-APAS] |
| structural ring | Ø 1.30 m (the "1.3 m system diameter" limit applied to the collar) | E |
| petal | 0.72 m root chord, 0.42 m long, tilted 40° out from the axis, 12 mm plate, three stiffeners | E/D (tip r = 0.745 + 0.42 sin 40° = 1.015) |
| guide ring | r 0.665–0.745; retracted just behind the interface plane | E/M |
| attenuators | 6; US hydraulic, Soviet electromechanical (ball-screw) | S [PK, MHH, WP-APAS] |
| capture latches | 3 (at the petal roots) + 3 body-mounted catches | S count [PK]; places E (press kit fig.) |
| structural latches | 8 hooks | S [PK] |
| separation | 4 spring push rods, pyro bolts as backup | S [MHH] |
| alignment | guides and sockets in the collars (2 pins + 2 sockets) | S [MHH] / E count |
| guide ring stroke | 0.30 m | M |
| unit height | 0.30 m base + 0.30 m to the interface + 0.30 m petals; the Soyuz tip lands at 7.48 | D |

## Docking Module (astp-dm.mjs)
| item | value | tag |
|---|---|---|
| length | **3.15 m** (10 ft 4 in; 124 in on the drawing) | S [PK, NASA-DM] |
| max diameter | **1.4 m** (4 ft 8 in) [PK]; 57.5 in = 1.46 m on the drawing; modelled cover Ø 1.45, vessel Ø 1.38 | S/E |
| mass | 2012 kg | S [PK] |
| vessel | welded cylinder of 1.58 cm (5/8 in) aluminium, a tapered bulkhead and tunnel at the CM end, a machined base and bulkhead at the Soyuz end | S [PK]; sizes E |
| cover | thin Inconel over an MLI blanket, on a framework standing off the vessel | S [PK]; silver crinkled with brown fastener tabs, E [NASM backup] |
| gas | 4 identical spheres in 2 pairs under insulated covers; 18.9 kg N2 + 21.7 kg O2 at 900 psi | S [PK] |
| sphere size | Ø 0.634 m (10.85 kg O2 at 6.2 MPa, 293 K, ideal gas → 0.133 m³) | D |
| sphere places | pairs along the axis, on top (+z) and bottom (−z), at y 1.38 / 2.16 | E [NASA-DM drawing, NASM]; covers as capsules, M shape |
| Apollo end | probe-drogue; 12 automatic latches on the CM side; the drogue and probe are removed for transfer | S [PK]; drogue Ø 0.81 cone, E |
| DM APAS | the US unit (hydraulic attenuators), active on the first docking | S [PK] |
| hatches | one at each end (hatch 2 Apollo side, hatch 3 Soyuz side; hatch 1 = CM tunnel, 4 = Soyuz BO [S MER, SP-4209]), pressure equalisation valves | S [PK]; Ø 0.78 and hinge sides M |
| antennas | 2 VHF/FM whips, 0.6 m | S [NASA-DM] / E length and places |
| inside | systems module (control and display panels, VHF/FM transceiver, ECS), O2 masks, fire extinguisher, floodlights, handholds, J-box, MA-010 furnace, two stowage lockers | S list [PK]; layout M; all marked cutaway |
| power, CO2 | via the CSM umbilical; scrubbing by CSM or Soyuz | S [PK] (no hardware modelled) |
| flag or markings | none found in a source, so none modelled | — |

## Docked stack (buildAstpStack)
The DM is flipped end for end on the Soyuz APAS, with the interface planes coincident (Soyuz y = 7.18) and the DM turned 30° so its petals sit between the Soyuz petals (60° apart). The DM's Apollo end lies at drogueY, where the CSM docking face goes. This placement is M.

## Open notes (06/12/2026)
- Swan's docking-system paper (NTRS 19760021187) gives the guides at **45°** and the base forging as OD 1530 / ID 760 mm; the model keeps 40° (petal tips Ø 2.03 S and the 7.48 m Soyuz length both depend on it). Timeline and atmosphere facts: teardown/astp-shared/FACTS.md.
