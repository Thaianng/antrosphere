# Space Shuttle orbiter Atlantis (OV-104), STS-71: numbers behind scripts/crafts/shuttle.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate or read off a photo, **M** = MODEL (layout chosen to read right; not documented).

Frame: metres, +Y up out of the bay, +Z forward, +X port. z = (238 − Xo)·0.0254, y = (Zo − 400)·0.0254, x = −Yo·0.0254 (orbiter stations in inches).

## Sources
- [WIKI-ORB] Wikipedia, "Space Shuttle orbiter" (specs, "Markings and insignia"), https://en.wikipedia.org/wiki/Space_Shuttle_orbiter
- [WIKI-TPS] Wikipedia, "Space Shuttle thermal protection system", https://en.wikipedia.org/wiki/Space_Shuttle_thermal_protection_system
- [WIKI-71] Wikipedia, "STS-71", https://en.wikipedia.org/wiki/STS-71 (ODS in the forward bay, Spacelab module in the aft bay)
- [WIKI-APAS] Wikipedia, "Androgynous Peripheral Attach System" (APAS-89: 1550 mm outer diameter, ~800 mm passage, petals canted inward)
- [APDS] USA008876 "APDS Reference Guide" (USA crew training), https://ibiblio.org/apollo/Shuttle/Crew%20Training/APAS%20Reference%20Guide.pdf (3 petals, 12 hook pairs, 60 mm pins, 2 seals, 4 undocking springs)
- [NASA-ODS] NASA SP-4225 STS-71 photo page, https://www.nasa.gov/history/SP-4225/sts71/photo/sts-71-photo-9.htm (ODS = airlock + truss + docking base with APAS on top, tunnel to Spacelab aft)
- [AERO] Wing reference geometry quoted in a textbook excerpt (root chord 57.44 ft, tip chord 11.48 ft, span 78.056 ft) and a NASA paper (MAC 39.568 ft), found via search; they match the Shuttle Operational Data Book values used below
- [P-S072] NASA photo STS071-S-072 (Atlantis docked to Mir, 4 July 1995, port side), images-assets.nasa.gov/image/sts071-s-072
- [P-S26] NASA photo S26-S-120 (Discovery landing 1988, port side: fleet markings 1988–1998)
- [P-135] NASA photo 201107210043HQ (Atlantis after STS-135: OMS pod and aft fuselage TPS close up)

## Size and layout
| item | value | tag |
|---|---|---|
| length overall | 37.24 m (122.17 ft); model 37.23 m (nose to rudder tip trailing edge) | S [WIKI-ORB] / D |
| wingspan | 23.79 m (78.06 ft); model 23.79 m | S [WIKI-ORB] |
| payload bay | 18.3 × 4.6 m (60 × 15 ft), Xo 582–1307 | S [WIKI-ORB] / S stations (NASA structures doc via search) |
| fuselage sections (belly Zo 287, chine Zo 305, half-width 102 in, sill Zo 415, door crown Zo 507, cabin crown Zo 528, aft deck Zo 524) | lofted superellipse sections | E (from the three-view proportions and [P-S26]) |
| reference wing | root chord 689.24 in, tip chord 137.85 in, semi-span 468.34 in, MAC 474.8 in at Yo 182.1 | S [AERO] / D |
| leading edge | 81° glove inboard, 45° outer panel | S [WIKI-ORB] |
| glove break | Yo 175 (glove meets the body side at Xo ≈ 550) | E |
| wing station | 25 % MAC at Xo 1136.9 → reference root LE Xo 836, trailing edge Xo 1525 − 0.177·Yo | D (MAC station from the Operational Data Book, memory) |
| airfoil | NACA 0010-64-like thickness (10 % of reference chord), 70/30 upper/lower split, 3.5° dihedral | E |
| elevons | 4 (2 per side), chord 53 in, split at Yo 286, span Yo 104–460 | S count / E sizes |
| vertical tail | 45° LE, height 315.72 in, root chord 268.5 in, tip chord 108.5 in (theoretical root Zo 482, Xo 1279.8, chosen so the tip trailing edge gives the 37.24 m length) | S sweep [WIKI-ORB] / E numbers |
| rudder / speed brake | two halves, hinge at 60 % chord, ±27.1° rudder, 49.3° per half as speed brake | S travel (NASA shuttle reference, via search) / E hinge |
| body flap | Xo 1528–1612, half-span 126 in, travel −11.7/+22.5° | E |
| payload bay doors | 2 doors, 5 segments each with expansion joints, 13 hinges per side, open 175.5° | S doors/segments / E 175.5 |
| radiators | 4 panels per door; forward 2 deploy 35.5° (hinged on the door-hinge side); silver-Teflon tape | S count/angle / E hinge side and coating look |
| SSMEs | gimbals: #1 Xo 1445 Yo 0 Zo 443; #2/#3 Xo 1468 Yo ∓53 Zo 342; null pitch 16° / 10°, 3.5° outboard | E (Operational Data Book values from memory) |
| SSME nozzle | 4.24 m gimbal to exit, exit radius 1.15 m, 3 hatbands, exit manifold, steerhorn line | E |
| OMS pods | Xo 1307–1518, centre Yo ±82 Zo 525, 2.3 × 2.8 m section | E [P-S26], [P-135] |
| OMS engine | gimbal at the pod aft face, nozzle 1.95 m, exit Ø 1.14 m, columbium, null 15.8° up / 6.5° out | E |
| RCS | forward module 14 primary + 2 vernier; each aft pod 12 primary + 2 vernier | S count / M port placement |
| windows | 6 forward, 2 overhead, 2 aft-viewing (aft flight-deck bulkhead), side-hatch window | S count / E placement |
| side hatch | Ø 40 in on the port mid-deck, Xo 418 Zo 352 | E |

## Thermal protection
| item | value | tag |
|---|---|---|
| HRSI | black RCG-coated tiles, 6 × 6 in grid, ~1.3 mm gaps, a few white gap fillers, tile-to-tile tone, few replacement tiles | S [WIKI-TPS] / E look |
| LRSI | white tiles, 8 × 8 in grid: fin, OMS pods, aft fuselage, wing upper forward strip, elevon tops | S [WIKI-TPS] / E zones |
| AFRSI | quilted white blanket (1 in stitch grid, ~0.76 m blankets): crew cabin sides, mid-fuselage sides | S quilted [WIKI-TPS] / E grid |
| FRSI | white-coated Nomex felt: door outer skins, upper wing aft | S [WIKI-TPS] |
| RCC | light grey: nose cap (Xo 238–262), chin panel and arrowhead, wing leading edge (22 panels per wing, outer panel only) | S [WIKI-TPS] / E glove LE = black tiles |
| black zones | belly up to just above the chine, nose top and windshield surround, overhead-window patch, fin hinge-line band and speed-brake trailing band | E [P-S072], [P-S26] |
| fin leading edge | white (as in [P-S072]; [P-S26] Discovery shows it black) | E |

## Markings (1995)
| item | value | tag |
|---|---|---|
| left wing | "USA" above the US flag, letter tops outboard | S content [WIKI-ORB] / E orientation |
| right wing | grey NASA worm above "Atlantis" (black) | S [WIKI-ORB] |
| forward fuselage | "Atlantis" behind the cockpit, both sides | S [WIKI-ORB] / E place |
| aft mid-fuselage | US flag + "United States" low on both sides, NASA worm above near the OMS pod (the 1998 refit added the meatball aft of "United States") | E [P-S26] + S [WIKI-ORB] |
| vent doors | 9 black squares per side below the sill | E [P-S26] |

## Payload (STS-71)
| item | value | tag |
|---|---|---|
| ODS | external airlock Ø 1.6 m (Zo 322–405) at Xo 640, docking base 1.9 m square, truss to the sill longerons, keel fitting, 2 docking lights, centreline camera | S composition [NASA-ODS] / E sizes |
| APAS-89 | mir.mjs apas89() (shared with Mir's Docking Module, so they mate), docking face Zo 448 (y = 1.219), capture-ring pivot (stroke 0.38 m) | S [WIKI-APAS], [APDS] / M |
| Spacelab | long module, Xo 1012–1286, Ø 4.0 m, axis Zo 403; 4 longeron + 1 keel trunnion | S presence [WIKI-71] / E sizes |
| transfer tunnel | Ø 1.016 m from the airlock aft hatch, joggle up to the module axis, flange rings | E |
| RMS | not carried on STS-71 (opts.rms = false); optional stowed arm on the port sill, shoulder Xo 679, booms 6.37 + 7.06 m | E (no RMS visible in [P-S072]) |

## MODEL
- Cross-section shapes between the listed stations, windshield pane outlines, side-hatch place.
- RCS port positions, vent doors, door hinge fitting and longeron fitting counts/spacing.
- Radiator panel hinge side; door end frames; spacelab tunnel route; ODS truss member layout.
- Landing-gear and ET-umbilical door outlines (closed; not separate pivots).
