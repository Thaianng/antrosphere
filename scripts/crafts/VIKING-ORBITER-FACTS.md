# Viking Orbiter (VO-75) and the lander capsule: numbers behind scripts/crafts/viking-orbiter.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate / read off a drawing, **M** = MODEL (layout chosen to read right; not documented).

## Sources
- [V2] NASA RP-1027 vol. II, *Viking '75 Spacecraft Design and Test Summary – Orbiter Design* (Holmberg, Faust, Holt, 1980), https://ntrs.nasa.gov/citations/19810001593. Page numbers are the document's own. Fig. 1 (p.2) gives the mechanical configuration (plan view). Fig. 8 (p.26) gives the axes. Fig. 46 (p.82) shows the scan platform. Fig. 80 (p.130) shows a solar subpanel. Fig. 134 (p.214) shows the propulsion module. Fig. 142 (p.223) shows the VO configuration. Fig. 156 (p.248) shows the HGA/LGA.
- [V1] NASA RP-1027 vol. I, *Lander Design*, https://ntrs.nasa.gov/citations/19810001592.
- [NSSDC] https://nssdc.gsfc.nasa.gov/nmc/spacecraft/display.action?id=1975-075A (also 1975-083A).
- [QRG] NASA *Planetary Mission Entry Vehicles Quick Reference Guide* v4.1, p.8 (Viking Lander), https://www.nasa.gov/wp-content/uploads/2023/08/final-planetary-mission-entry-vehicles-quick-reference-guide-v4.1-.pdf
- [SCI] https://science.nasa.gov/mission/viking/spacecraft-and-science/
- [L3H] L3Harris, "Enduring legacy… Viking", 2025 (RS-2101C heritage), https://www.l3harris.com/newsroom/editorial/2025/08/enduring-legacy-l3harris-propulsion-viking-missions

## Frame used by the builder
- Model axes map to VO axes as x = +X, y = −Z, z = +Y. VO −Z is the Sun line in cruise; the engine, propulsion module and cell faces are on that side [S V2 Fig. 8]. VO +Z is the lander side and was "forward at launch" [S].
- y = 0 is the bus's Sun-side ring, where the four V S/C separation points are [S V2 p.87]. It is taken as V S/C Z = 0 [E]. The sourced stations follow from that:
  - engine gimbal centre at Z = −1.6 m, so y = +1.6 [S V2 p.217];
  - capsule support fittings at Z = +1.95 m, so y = −1.95 [S V2 Fig. 1].
- Check against NSSDC's "3.29 m from the lander attachment to the launch-vehicle attachment": the span from the fittings at −1.95 to the engine ring truss at y = 1.34–1.40 is about 3.3 m [D]. NSSDC's wording of where the LV attach points are does not fit V2 p.87, which puts them on the bus's lower ring.

## Bus
| item | value | tag |
|---|---|---|
| octagon height | 0.4572 m (18 in) | S [V2 p.87, NSSDC] |
| faces | alternately 1.397 m (long, diagonals) and 0.508 m (short, on ±X/±Y) | S |
| across short flats / long flats | 2.484 / 2.116 m | D |
| bay depth (ring width) | 0.36 m | E |
| bays | 16: three on each long face (the middle one, 3/7/11/15, a small mechanical compartment), one on each short face (1, 5, 9, 13 on +X, +Y, −X, −Y) | S [V2 p.73, Fig. 1] |
| long-face bay widths | 0.52 / 0.357 / 0.52 m | E |
| louvred bays | 1, 2, 4, 5, 6, 8, 10, 12, 13, 14, half of 15 | S [V2 table 5; OCR-damaged, mostly consistent] |
| white shear plates | 16, the other half of 15 | S |
| blanketed bays | 3, 7, 9, 11 | S |
| louvres | polished aluminium blades with bimetal actuators; blade count ~10 per bay, half open | S / E count |
| rings | >90 % blanketed; outboard corners under polished aluminium shields | S [V2 p.73] |
| blanket outer colour | black | M (colour not stated in the text) |
| N2 tanks | 2, in bays 3 and 11, 7 kg N2 at 30.3 MPa each; spheres Ø0.358 m (≈24 l) | S / D size |
| Canopus tracker | near bay 12 (Fig. 1); box + sunshade sizes | S place / E size |
| cruise Sun sensor | near bay 6 | S / E |

## Propulsion module
| item | value | tag |
|---|---|---|
| tanks | 2, Ø0.9 m × 1.4 m (55 in; Fig. 140: 57 in overall); modelled 1.45 m, 0.717 m³ each | S |
| tank arrangement | upright (∥Z), side by side, fuel on −x, oxidiser on +x, on the axis | S (side by side) / M (exact line) |
| tanks as structure | tabs → truss → the four longerons at the bus's lower ring | S [V2 p.87] |
| tank material | titanium | M (not found in V2) |
| propellants | MMH / N2O4, O/F 1.5, ≈1387–1405 kg usable (≈843 kg N2O4, ≈562 kg MMH) | S / D split |
| pressurant | one helium sphere Ø0.63 m (0.1298 m³, 4.86 kg He), at the bus end; modelled centred at y = −0.28, wrapped | S / E place |
| enclosure | propulsion-module blanket enclosing both tanks + micrometeoroid layer, aluminised | S (enclosure) / M (colour) |
| solar energy controllers | 4 motorised louvred windows into the enclosure | S [V2 p.77, p.226] / E size 0.34 × 0.62 m |
| engine | 1.34 kN (300 lbf; NSSDC 1323 N), Isp 291 s, pc 798 kPa | S [V2 table 36] |
| nozzle | throat Ø3.44 cm, exit Ø26.7 cm, 60:1, modified 80 % bell, length 0.35 m | S / D length |
| construction | one-piece beryllium chamber, radiation-cooled nozzle extension (Mariner 9 unit, 40:1 → 60:1); titanium thrust mount, aluminium gimbal ring | S [V2 p.216; NTRS 19730028636] |
| beryllium/extension joint | at ε = 8 | E |
| gimbal | ±8.9°, centre Z = −1.6 m; 2 electromechanical actuators | S [V2 p.204, p.217] |
| maker | RS-2101C heritage (Rocketdyne) | S [L3H] |
| ring truss | Ø0.6 m at y = 1.40 | E |

## Solar array
| item | value | tag |
|---|---|---|
| wings | 4, two subpanels each, 1.57 × 1.23 m per subpanel, 34,800 cells of 2 × 2 cm, 15.2 m² substrate | S [NSSDC, V2 p.128] |
| span | 9.75 m tip to tip (panel tips at r = 4.875; the jet packages stick out ≈0.2 m more) | S / D |
| 1.57 m along the wing | inferred: it leaves a 0.45 m outrigger, as in Fig. 1 | D |
| attachment | outriggers at the short faces (bays 1, 5, 9, 13), inboard hinge on the Sun-side edge | S [Fig. 1] / D [Fig. 142] |
| inboard hinge radius | 1.69 m | D |
| stowage | pair folded at the mid hinge, cells together, ∥Z, swung toward −Z (Sun side, along the propulsion module) | S [V2 p.134, p.224] |
| deployment | the pair swings out; at ≈55° the outboard subpanel unlatches and flips 180°; the pair locks at 90° to Z | S |
| finishes | cells front; back white paint; dark frame with 2 lengthwise and 1 crosswise members on the back (Fig. 80b) | S / E sizes |
| frame colour | black anodised | E (dark in Fig. 80b) |

## Attitude control
- 12 cold-N2 jets of 0.133 N in two sets. Pitch jets are at the ±Y (model ±z) tips; yaw and roll jets are at the ±X tips. The roll jets are canted 25° [S V2 p.188].
- Counts: 2 jets per ±Y tip and 4 per ±X tip [D from Fig. 1].
- Each jet package carries an acquisition Sun sensor on fibreglass standoffs and has white-and-polished finishes [S V2 p.71]. Package sizes are E.

## Antennas
| item | value | tag |
|---|---|---|
| HGA | 1.47 m, f/D 0.3795, depth 0.242 m, feed on a 3-point 6-member truss | S [V2 p.248] / D depth |
| HGA mount | az/el gimbal on a boom-outrigger outboard of bay 3; stowed on two snubbers for launch | S [V2 table 1, p.225, p.235] |
| HGA boom length, mount height (y = −0.55) | 0.35 m | E |
| HGA dish colour | white | M |
| LGA | post up the Sun line from bay 9 (−x), cup reflector + radome; 2 launch dampers | S |
| LGA height | top at y ≈ 2.4 m (Fig. 142: above the nozzle) | E |
| relay antenna | 381 MHz resonant quadrifilar helix (centre post + 4 helices) over a black ground plate, on the back of the +Y (model +z) outboard subpanel, deployed on a spring strut | S [V2 p.68, p.225, p.294] (the OCR says "+Z subpanel"; Fig. 142 shows it on +Y) |
| relay sizes | plate 0.4 m, helix Ø0.16 × 0.31 m, strut 0.28 m; the launch fold is not modelled (`pivot_relay_antenna` is at the hinge) | E / M |

## Scan platform
| item | value | tag |
|---|---|---|
| mount | 2-axis (clock / cone) gimbal outrigger outboard of bay 7, hanging on the lander side | S [V2 p.235, Fig. 142] |
| range | clock 80°–310°; cone 45°/90°–175°; stowed cone 90°, clock 222.58° | S. `setScan` angles are model-relative (0 = telescopes radial out of bay 7, horizontal) [M] |
| VIS | 2 cameras with 475 mm f/3.5 Cassegrain optics, 21.8 × 21.8 × 94 cm, side by side in front of the camera-electronics box (louvres on top) | S [V2 p.264, SCI, Fig. 46] |
| MAWD | box with a white radiator at one end | S layout / E size |
| IRTM | box with a mirror base plate below, 4 small telescopes | S layout / E size |
| finishes | blanketed except louvres, view ports and the MAWD radiator; instrument wraps gold | S / M (gold colour) |

## Lander capsule (in the stack)
| item | value | tag |
|---|---|---|
| aeroshell | Ø3.54 m, 70° half-angle sphere-cone, nose radius 0.8763 m, depth 0.588 m | S [QRG] / D depth |
| ablator | SLA-561V in a phenolic honeycomb; salmon-tan colour | S / E colour |
| capsule length | 1.66 m (aeroshell + base cover); base cover 1.07 m | S / D |
| base cover | two frusta (62.18° half-angle from the rim to r = 0.92 m, then 40° to r = 0.40 m) and a flat top; white | D from the QRG angles + 1.66 m (which angle is which, and the break radius, are M); colour E |
| parachute mortar | Ø0.38 m on the axis at the top | S [V1] / E height |
| orientation | aeroshell apex toward the bus (−Z), base cover outward | S [V2 Fig. 8] |
| VLCA | 3-point (capsule) to 4-point (bus) truss; capsule fittings on a 3.06 m bolt circle at Z = +1.95 m; 4 separation springs at the bus | S [V2 Fig. 1, p.87] / M member layout (4 bus points on the axes) |
| bioshield base | 3.7 m o.d., stays on the orbiter with the VLCA (jettisoned after landing); modelled as a shell 6.4 cm off the aeroshell; aluminised finish | S / E offset / E colour |
| separation | between the bioshield base and the aeroshell (`pivot_lander_separation` at the aeroshell rim plane, y = −2.10) | S [V1 Fig. 8] / D plane |
| bioshield cap | ejected at the start of cruise, so not modelled | S |
| lander | not modelled (exterior only); the Antrosphere lander is `public/models/viking-lander.glb` | |

## Pivots (GLB)
- `pivot_solar_wing_{+x,+z,-x,-z}`: inboard hinge, rotation z. 0 is deployed; +90° is stowed.
- `pivot_solar_wing_*_fold`: mid hinge, rotation z. 0 is flat; 180° is folded cells-together.
- `pivot_hga_azimuth`: about the boom axis.
- `pivot_hga_elevation`: 0 is boresight radial; +40° is the default; −90° is stowed.
- `pivot_scan_clock` and `pivot_scan_cone`.
- `pivot_engine_gimbal`.
- `pivot_relay_antenna`.
- `pivot_vlca_jettison`, at the bus's lander-side ring.
- `pivot_lander_separation` (stack only).
