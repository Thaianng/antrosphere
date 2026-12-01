# NK-33 (11D111) and AJ26-62: numbers behind scripts/crafts/nk33.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = scaled off a drawing or photo, **M** = MODEL (chosen to read right; not documented). Researched 01/12/2026.

## Sources
- [AIAA98] Hulka, Forde, Werling, Anisimov, Kozlov, Kositsin, "Modification and verification testing of a Russian NK-33 rocket engine for reusable and restartable applications", AIAA 98-3361 (Aerojet + Kuznetsov co-authors), https://lpre.de/resources/articles/AIAA-1998-3361.pdf. Table I performance, Table II Aerojet changes, Table V masses, **fig. 3 side view and fig. 4 top view of the AJ26-58 with dimensions in inches** (21.96 / 123.74 / Ø58.58 / 42.76), fig. 7 thrust mount. Layout, valve list, ignition and construction come from here.
- [WP] en.wikipedia "NK-33", "NK-15", "Antares (rocket)"; [RUWP] ru.wikipedia "НК-33".
- [RSW] A. Zak, russianspaceweb.com/nk33.html, /antares.html.
- [AX] astronautix.com nk-33, nk-15.
- [SF13] Space Foundation, 21 Apr 2013, "Aerojet's dual AJ26 engines launch historic Antares test flight" (gimbal block, harnesses, EM valve actuators, instrumentation; qualified at 108 %).
- [IRT] NASA Orb-3 Independent Review Team executive summary, https://www.nasa.gov/sites/default/files/atoms/files/orb3_irt_execsumm_0.pdf.
- [N1F] teardown/n1-shared/FACTS.md (N1 engine layout, KORD numbering, CH4 = Chertok vol. IV).
- Photos: Commons "File:NK-33_engine.jpg", "File:NK-33,_NK-43_at_the_MAKS-2011_(01).jpg", "File:Aerojet_AJ26_in_the_Stennis_E-1_Test_Stand_-_cropped.jpg", Category:NK-33, Category:AJ26.

## Engine (NK-33)
| item | value | tag |
|---|---|---|
| thrust SL / vac | 1,512 kN (340,000 lbf) / 1,686 kN (379,000 lbf); WP 1,510 / 1,680; AX 1,638 vac | S [AIAA98] (others listed) |
| Isp SL / vac | 297 / 331 s | S all |
| chamber pressure | 14.54 MPa (2,109 psia); WP/RSW 14.83 | S [AIAA98] |
| preburner | 4,670 psia, MR 58, outlet 670 °F | S [AIAA98] |
| mixture ratio | 2.59 (AIAA98), 2.62 (RSW), 2.8 (AX) | S, conflict |
| expansion ratio | 27.7 | S [AIAA98] |
| exit diameter | 1.488 m (58.58 in) | S [AIAA98 fig. 3] |
| length | 3.705 m (21.96 + 123.74 in = 3.70 m) | S [RUWP, RSW, AIAA98] |
| mount / gimbal plane | 3.143 m above the exit (123.74 in); the preburner dome 0.56 m above it | S [AIAA98 fig. 3] |
| throat diameter | 0.283 m | D from exit and ε |
| throat station | 1.84 m above the exit (~51 in below the interface) | E fig. 3 |
| injector face | 2.63 m (~20 in below the interface) | E fig. 3 |
| chamber diameter | 0.474 m inside (contraction ≈2.8) | M |
| bell contour | 30° at the throat → 9° at the exit, quadratic Bézier | M (Rao-type) |
| dry mass | 1,222 kg (RSW, AX) / 1,240 (WP); AJ26-58 1,408 kg with gimbal block | S |
| throttle | 50–105 % (WP); Aerojet actuator 49–123 % Pc | S |
| starts | one (pyro, consumables); AJ26-59 restart kit | S [AIAA98] |

## Layout (builder frame: +y up the axis, y = 0 at the exit, TPA on +x)
| item | value | tag |
|---|---|---|
| cycle | oxidizer-rich staged combustion; all oxidizer through the preburner; single-stage turbine | S [AIAA98] |
| TPA | one shaft, axis parallel to the chamber, offset to one side; top → bottom: preburner (bolted to the turbine), main turbine, oxidizer main pump + boost pump, spline coupling and inter-propellant seal, fuel main pump + boost pump, start turbine with the solid start cartridge | S [AIAA98] |
| TPA axis offset | 0.60 m from the chamber axis; envelope 42.76 in (1.086 m) to the far side incl. the oxidizer inlet flange | E fig. 3/4 |
| housing radii | preburner ≈0.21, turbine 0.31, pumps 0.22, start cartridge 0.13 m | E fig. 3 |
| pumps | centrifugal; oxidizer boost pump driven by a hydraulic turbine; fuel boost pump gear driven; gear-driven fuel kick stage feeds the preburner | S [AIAA98]; kick pump on -z is M |
| materials | aluminium pump housings, Inconel-type turbine housing, titanium start-cartridge housing | S [AIAA98] |
| hot-gas duct | turbine exhaust duct into an oxidizer-gas manifold (dome) on the chamber head; coaxial injector fed axially | S [AIAA98]; duct size E |
| chamber | stainless outer jacket over a chrome-copper liner with milled channels; two rows of tangential film-cooling orifices; no baffles | S [AIAA98] |
| nozzle | upper, middle, lower sections; slotted upper, corrugated middle/lower; coolant enters aft of the throat and splits | S [AIAA98]; joint stations 1.22 m and the exit band 0.41–0.55 m are E fig. 3; 240 corrugations M |
| return lines | 3 lines down the bell outside, on clips | E fig. 3 (count M) |
| ignition | TEA/TEB ampoule (preburner) with cutter valves; three solid pyro igniters through the fuel-manifold periphery; solid start cartridge spins the turbine | S [AIAA98] |
| valves | main oxidizer valve, main fuel valve, thrust control valve (preburner fuel), mixture-ratio valve, preburner fuel shut-off; 3 pyro valves and 2 nitrogen bottles on the original | S [AIAA98]; positions E/M |
| LOX tank pressurisation | turbine gas tap to the vehicle | S [AIAA98] |
| N1 mount | tubular thrust truss, 4 attachment points on a square, engine fixed (steering by differential thrust) | S [AIAA98, RUWP, N1F]; truss size M |
| small lines, harness routes, clips | dense routed plumbing | M |

## AJ26 changes (AJ26-58/59 Kistler → AJ26-62 Antares)
| item | value | tag |
|---|---|---|
| thrust mount | 3-piece cast steel (made by Kuznetsov): split ring round the turbine exhaust duct onto the chamber flanges, a cone up to a spherical gimbal bearing (SSME-derived) at the chamber head | S [AIAA98] |
| gimbal | ±6° (Kistler requirement), two arms (titanium) with hydraulic actuators; hydraulics from a fuel tap-off at the fuel pump discharge | S [AIAA98]; AJ26-62 Moog TVC S? (Spaceflight101, unread) |
| actuator geometry | arms on -x (pitch) and -z (yaw), 0.56 m out; actuators up to vehicle clevises 0.2 m above the interface | M |
| electrical | US sensors, wiring harness and connectors, US ordnance, engine controller circuits | S [AIAA98, SF13] |
| valves | 28 V electromechanical actuators on the thrust and mixture-ratio valves; the 3 pyro valves replaced by solenoid-piloted nitrogen valves; nitrogen bottles removed; fluid interface panel added | S [AIAA98 Table II] |
| Antares stage | 2 × AJ26-62, 3,265 kN SL / 3,630 kN vac total, burn 235 s, qualified at 108 % | S [WP, SF13] |
| AJ26-62 mass, gimbal angle, spacing | not found; the AJ26-58 envelope is used | — |
| Orb-3 (28 Oct 2014) | loss of rotor radial positioning → LOX fire in the turbopump hydraulic balance assembly | S [IRT] |
| inventory | Aerojet imported 36 NK-33 + 9 NK-43 (AIAA98); WP 43 bought / 20 refurbished; RUWP 37 | S, conflict |

## Finish
| item | value | tag |
|---|---|---|
| NK-33 (museum, MAKS) | matte light silver-grey (enamel), nozzle included; black tubular truss; green sphere by the TPA (TEA/TEB ampoule ?); red flange covers on the ports | S photos; ampoule identity ? |
| AJ26 at Stennis | bare brushed stainless, weld bands on the nozzle, red/white port covers, blue duct cap | S photo |
| hot-fire tint on AJ26 throat region | straw → bronze → blue bands | M |
| "ОАО Кузнецов" / "НК-33" stencils | post-1990s; left off the 1969 engine | S (photo date) / M |
| storage | the "forest" of ~60 engines in Kuznetsov's Samara warehouse (some accounts 150); covers not documented → khaki brezent tarpaulin over a green transport stand, exit 0.35 m above the floor | S count [WP] ?; cover, stand M |

## NK-15 on the N1 (n1.mjs Block A)
| item | value | tag |
|---|---|---|
| size | 2.7 m long, 1.5 m across, 1,247 kg, Pc 7.85 MPa, MR 2.52 | S [WP NK-15]; AIAA98 implies NK-15 ≈ NK-33 performance ? |
| geometry | the NK-33 builder at NK-15 numbers: throat 0.38 m (D from the lower Pc), throat 1.67 m above the exit, TPA scaled 0.7, mount plane 2.58 m (on the N1 thrust frame) | D/M |
| TPA direction | radially outward on both rings | M |
| pivots | pivot_blockA_engine_01..30, origin at each mount; KORD numbering outer No. 1–24 (opposites n/n+12), inner 25–30 [?] | S [N1F] outer, ? inner |
