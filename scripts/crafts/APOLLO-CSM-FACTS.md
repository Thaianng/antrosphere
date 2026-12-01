# Apollo CSM-107 "Columbia" (Block II) and the DSKY: numbers behind scripts/crafts/apollo-csm.mjs and dsky.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate (photos, recollection of the literature, not checked against a primary document), **M** = MODEL (a layout chosen so the model reads right, not documented).

## Sources
- [WIKI] Wikipedia, "Apollo command and service module", https://en.wikipedia.org/wiki/Apollo_command_and_service_module. It cites the Apollo News Reference and the Apollo Operations Handbook. The CM, SM, SPS, HGA, RCS, radiator, hatch and window numbers below come from it.
- [SECT] The SM sector layout and the ECS radiators "bonded to sector panels on opposite sides of the SM lower half, one on the Sector 2 and 3 covers, the other on 5 and 6", about 30 ft² each. Reported from NASA documents found by search: the CSM Service Module Overview (ALSJ, https://www.nasa.gov/wp-content/uploads/static/history/alsj/CSM07_Service_Module_Overview_pp53-60.pdf), the Apollo 13 Review Board Appendix A, and SP-4009. These were quoted through search snippets, not read in full.
- [TAPE] Block II CMs were covered in aluminised Kapton tape over the Avcoat 5026-39 ablator, which gave the mirror finish. Source: collectSPACE forum threads (https://www.collectspace.com/ubb/Forum14/HTML/000379.html). [WIKI] calls it "a silver Mylar thermal coating". Both describe a thin aluminised polymer film. The strip width and direction are E.
- [NASM-DSKY] Smithsonian NASM A19720317000, "Keyboard, Display (DSKY), Apollo" (https://si.edu/object/keyboard-display-dsky-apollo:nasm_A19720317000): 17.1 × 20.6 × 20.3 cm, 7.8 kg.
- [AGC] Wikipedia, "Apollo Guidance Computer": green 530 nm electroluminescent seven-segment digits, two-digit verb and noun, the 1202 "Executive overflow - NO CORE SETS" alarm, and two DSKYs in the CM against one in the LM.
- Photos used for the look (E): AS11-44-6581 (Columbia seen from Eagle), the CM-107 on show at NASM, and Apollo 15–17 CSM photos for the SM, HGA and RCS quads.

## Command module
| item | value | tag |
|---|---|---|
| base diameter | 3.912 m (12 ft 10 in) | S [WIKI] |
| height | 3.48 m (11 ft 5 in) including the probe and the aft shield | S [WIKI] |
| docking ring top | 3.23 m (10 ft 7 in) | D. The quoted CM height (without the probe) is taken to end at the ring top |
| aft heat shield | spherical cap R 4.694 m (184.8 in), toroidal shoulder 0.196 m (7.7 in) | E. The CM aerodynamic outer mould line as it appears in wind-tunnel literature, from memory |
| sidewall | 33° half-angle cone | E (the same OML) |
| widest point | y = 0.555 m. Aft shield to y = 0.374 m, shoulder to cone at y = 0.661 m | D |
| cone top / forward heat shield | y = 2.53 m, with a quadratic shoulder to the tunnel at y = 2.84 m, r 0.475 m | E/M |
| tunnel | inner r 0.405 m, outer r 0.47 m | E |
| docking ring | r 0.50 m, 12 capture latches | S count, E sizes |
| probe | tip 3.48 m retracted, stroke 0.25 m, 3 pitch arms, 3 shock attenuators, 3 capture latches on the head | S tip (from the height), S items, E sizes/stroke |
| crew hatch | one piece, quick-release, opens outward; 0.86 m wide × 0.74 m high (34 × 29 in), 102 kg | S [WIKI] |
| hatch centre / hinge side | y = 1.42 m on the cone, hinged on its +x edge, opens 100° | E/M |
| windows | 5: two side windows 9 in square, two rendezvous windows 8 × 9 in, a round hatch window 9 in | S [WIKI]. Places are E |
| CM RCS | 12 engines of 410 N, 10 aft and 2 forward | S [WIKI]. Exact places are M |
| CM/SM umbilical | about 180° from the hatch | S [WIKI] |
| forward heat shield jettison | at about 7.3 km, by gas springs | S [WIKI] |
| surface finish | aluminised polyimide tape in 0.1 m strips along the meridians, mirror-like (roughness 0.09–0.22) | S finish [TAPE]. Strip width/direction E |
| aft shield finish | bare Avcoat, tan-grey | E |
| shell to cabin wall | 0.17 m | E |
| interior | 3 couches, the main display console with its DSKY, the lower equipment bay | S items, E/M geometry. Marked cutaway |

## Service module
| item | value | tag |
|---|---|---|
| diameter | 3.91 m | S [WIKI] |
| length without the nozzle | 4.52 m (14 ft 10 in) | S [WIKI] |
| length with the SPS nozzle | 7.49 m (24 ft 7 in) | S [WIKI] |
| cylinder / fairing | 3.94 m cylinder (y −4.00…−0.06) plus a 0.58 m fairing to y 0.52 | D (4.52 m split; the 3.94 m cylinder is the figure used in saturn-v.mjs) |
| sectors | 50/70/60/50/70/60°. Sector 1 is centred on the hatch side | S angles. Phase M |
| EPS radiators | 8, in the fairing (0.62 × 0.45 m panels) | S count [WIKI]. Size E |
| ECS radiators | 2 × 2.8 m² on sectors 2–3 and 5–6, lower half (1.75 × 1.6 m, centred y −2.85) | S [WIKI, SECT]. Shape E |
| VHF scimitars | 2, just above the ECS radiators | S [WIKI]. Shape E |
| RCS quads | 4, each with 4 × R-4D (440 N): 2 axial (canted ~7°) and 2 roll; panel 0.67 × 0.82 m | S [WIKI]. 7.25° offset from the axes and the height y −1.0 are E |
| R-4D nozzle | exit Ø 0.124 m, 0.17 m long | E |
| lights | 4 docking lights (red, green, 2 amber), a rendezvous beacon, a rendezvous spotlight | S items. Places/colours of the amber ones E |
| interior | centre section Ø 1.12 with 2 helium tanks, SPS oxidiser in sectors 2/5 and fuel in 3/6, sector 4 with 3 fuel cells, 2 O₂ and 2 H₂ tanks; sector 1 empty on Apollo 11 | S layout. Sizes E (the H₂ tanks are drawn Ø 0.67 so two fit the 50° sector; real ≈ Ø 0.8 [E]). Marked cutaway |
| SIM bay | none (J-missions only) | S |

## SPS (AJ10-137)
| item | value | tag |
|---|---|---|
| nozzle length / exit | 3.882 m / Ø 2.501 m | S [WIKI] |
| thrust / Isp | 91 kN / 314.5 s | S [WIKI] |
| gimbal point / chamber / throat / extension joint / exit | y −2.95 / −3.08…−3.45 / −3.62 (r 0.158) / −4.15 (r 0.387, ε 6) / −6.97 | D from ε 62.5 and the exit diameter. Expansion ratio and joint at ε 6 are E |
| extension materials | columbium (silicide coat) from ε 6 to 40, titanium from 40 to the exit | E |
| gimbal | two axes, pivots sps_gimbal_pitch > sps_gimbal_yaw | S (2 gimbals). Ranges are not set |

## High-gain antenna
| item | value | tag |
|---|---|---|
| reflectors | four Ø 0.79 m (31 in) dishes round a 0.28 m (11 in) square reflector | S [WIKI] |
| deployment | after SLA separation, to a right angle to the SM | S [WIKI] |
| mount | SM aft edge at φ 210° (sector 4/5 boundary), hinge r 1.70 | E/M |
| boom | 1.25 m | E |
| dish f/D | 0.33, single-strut feeds | E |
| stowed pose (hga = 0) | the boom straight aft. The dish array is not folded the way the real one was | M |

## DSKY
| item | value | tag |
|---|---|---|
| size | 0.203 × 0.206 × 0.171 m | S [NASM-DSKY] |
| digits | green EL 7-segment (530 nm): PROG, VERB, NOUN 2 digits each, R1–R3 sign + 5 | S [AGC]. Digit size E |
| keys | 19: VERB NOUN + − 0–9 CLR PRO KEY REL ENTR RSET, in a 7-column layout | S layout (photos). Key size E |
| status lamps (CM) | UPLINK ACTY, NO ATT, STBY, KEY REL, OPR ERR (white); TEMP, GIMBAL LOCK, PROG, RESTART, TRACKER (amber); 4 blanks | S legends (photos) |
| status lamps (LM) | the CM set plus ALT and VEL in the blanks of the right column | S legends (photos) |
| 1202 preset | P63, V05 N09, R1 01202, PROG lamp lit | S (Apollo 11 PDI). R2 00000 and R3 01202 follow the alarm-register convention (first / second / latest) and are E |
| the console DSKY in the CM | one DSKY on the main display console | S (the CM had two: MDC and LEB). Only the MDC one is modelled (M) |

## Not modelled / known simplifications
- No "UNITED STATES" lettering or flag on the SM: their exact style and place were not checked.
- The S-band omni antennas, the EVA handrails and the CM's internal parachute rigging are not modelled.
- The HGA stowed fold is not modelled (see above).
- The BPC (opts.bpc) is a plain shell for launch views only. It has no tower.
