# Voskhod 2 (3KD) and the Volga airlock: numbers behind scripts/crafts/voskhod2.mjs

Tags: **S** = sourced (key), **D** = derived from sourced numbers, **E** = estimate, **M** = MODEL (layout chosen to read right; not documented).
The 3KA base (sphere, PA, straps, Vzor, TDU-1) comes unchanged from `buildVostok()`; its numbers are in teardown/vostok-shared/FACTS.md.

## Sources
- [RSW2] A. Zak, RussianSpaceWeb, "Voskhod-2 design", https://russianspaceweb.com/voskhod2-design.html. The parameters table and text: airlock 2,500 mm deployed, 740 mm folded, 1,200 / 1,000 mm outer / inner diameter, 40 dual-layer tubes in 3 isolated sections at 0.65 atm, transfer hatch 650 mm (table) or 700 mm (text), outer hatch 700 mm opening inward, railing on top, backup control panel inside midway between the hatches, a pair of TV cameras, jettison before reentry with a backup pyro-rope release, 3KD mass 5,682–5,685 kg. Figure captions: "folded airlock installed on hatch No. 3", Kosmos-57/59 tests.
- [RSWV] A. Zak, RussianSpaceWeb, "Voskhod design", https://russianspaceweb.com/voskhod-design.html. The main braking engine "backed up with a 145-kilogram solid-propellant motor"; no ejection seat, Elbrus couches turned 90° about the vertical axis, a TV camera outside the instrument module, ion attitude sensors.
- [HS01] R. Hall, D. Shayler, *The Rocket Men: Vostok & Voskhod*, Springer 2001, pp. 236–247 (through the Wikipedia "Voskhod 2" citations). About 40 airbooms in three groups (two enough), inflation in 7 min, four spherical tanks for the booms and the airlock, two lights and three 16 mm cameras (two inside, one outside on a boom on the upper ring), metal ring over the hatch, double-walled fabric tube, metal upper ring.
- [WPV] Wikipedia, "Voskhod (spacecraft)", https://en.wikipedia.org/wiki/Voskhod_(spacecraft). Airlock 250 kg, 70 cm × 77 cm collapsed, 2.5 m × 1.0 / 1.2 m extended; backup solid retro on top of the descent module; "Voskhod KDU" 143 kg, 0.60 m long, 0.25 m (another copy 0.30 m) diameter, 87 kg propellant, 118 kN, Isp 224 s. No inline citations for the 3KD numbers.
- [RUW] Russian Wikipedia, "Восход-2", https://ru.wikipedia.org/wiki/Восход-2. Volga 250 kg, stowed 70 cm × 77 cm, inflated 1.2 / 1.0 m × 2.5 m, "12 пневморёбер"; two Topaz-25 TV cameras; S-97 cine camera outside, C-08 inside; couches turned 90° to the panel. Cites gctc.ru.
- [ZV] NPP Zvezda exhibit, Google Arts & Culture, https://artsandculture.google.com/story/hwVxBQMvbQy2JQ, and its Russian text (teletype.in/@catx2/Uuhca287tHt). Rigid upper part with the exit hatch + lower mounting ring on the ship's flange, joined by a pressure shell and a load-bearing frame of longitudinal air beams under a soft outer shell; structural diagram labels: hatch lid, hatch drives, lamp, cine cameras, soft shell, pressure shell, air beams; 7 sets built (2 flew); jettison checked on Kosmos-59.
- Not reached: Siddiqi "Challenge to Apollo", Leonov/Scott "Two Sides of the Moon" and Energia's history were not available online here; their figures are not used.

## Spacecraft (3KA -> 3KD)
| item | value | tag |
|---|---|---|
| launch mass | 5,682 kg | S [RSW2, RUW] |
| descent sphere | Ø 2.30 m (from buildVostok) | S |
| ejection seat | removed; two couches turned 90° about the vertical | S [RSWV, RUW] |
| couches, crew | Belyaev left (-x), Leonov right (+x, hatch side), Berkut suits with white cover; couches on 4 shock struts each | S crew / S suits / M layout and struts |
| transfer hatch (cabin–airlock) | Ø 0.65 m clear, a real hole in skin, shield, hull and lining; lid opens into the cabin | S size [RSW2 table] / M opening side |
| hatch place | the Vostok entry-hatch position (polar 62°, azimuth 0) | M ("hatch No. 3" [RSW2]) |
| backup retro | 0.30 × 0.60 m case, 143–145 kg, on top of the descent module | S [WPV, RSWV]; Ø 0.30 chosen of 0.25/0.30 |
| backup retro mount | on the parachute hatch lid, on its axis (12° off the pole), on three legs | M |
| backup retro nozzles | four, at the top of the case, canted 40° outward and aft (exhaust past the sphere, thrust the same way as the TDU-1) | M |
| TV camera on the instrument module | one box camera on the forward cone | S existence [RSWV] / M place |
| cabin equipment | three boxes clear of the couches (Vostok boxes removed) | M |

## Volga airlock
| item | value | tag |
|---|---|---|
| deployed length (hull to top) | 2.5 m (model 2.47 on the axis) | S [RSW2, WPV, RUW] |
| stowed length beyond the hull | 0.74 m (model 0.73) | S [RSW2 740 mm; WPV/RUW 77 cm] |
| outer / inner diameter | 1.2 / 1.0 m | S |
| stowed diameter "70 cm" | not used: conflicts with the 1.2 m rings; read as the hatch size | – |
| mass | 250 kg | S [WPV, RUW] |
| air booms | 36 = 3 groups × 12, side by side, Ø 0.10 m, filling the 0.10 m wall | D (RUW "12", RSW2 "40", HS01 "about 40"; 3 × 12 fits both the groups and the wall) |
| boom pressure | 0.65 atm | S [RSW2] |
| outer cover | off-white fabric sewn down in the valleys (double stitch rows), cloth weave | S soft outer shell [ZV] / M colour, stitching |
| inner wall | rubberised fabric pressure shell, Ø 1.0 m | S [ZV, RSW2] / M colour |
| restraint bands | none drawn (not documented; they read as segments on the booms) | – |
| fabric length | 2.24 m deployed, 0.50 m stowed | D from the lengths above minus the rings |
| stowed fold | 8 soft accordion pleats, inward, depth from the kept fabric length (≤ 9 cm), booms limp | M |
| mounting flange on the hull | Ø 1.10–1.32 m steel ring, stays with the ship after jettison | S ring + flange [ZV, HS01] / M size |
| base ring | 0.20 m tall, Ø 0.98–1.24 m | M size |
| upper ring | 0.16 m tall, outer hatch Ø 0.70 m opening inward, hinge on one side | S hatch [RSW2] / M ring, hinge side |
| hatch drives | one electric drive by the outer hatch hinge | S drives exist [ZV] / M place |
| handrail | 252° arc round the outer hatch on six posts | S railing [RSW2] / M shape |
| release | six pyro-locks at the flange joint | S pyro release [RSW2] / M count |
| air supply | four spheres Ø 0.20 m on the base ring with lines into it | S four tanks [HS01] / M size, place |
| cameras | S-97 cine camera on a boom on the upper ring (outside), two 16 mm cameras inside (one per ring), two Topaz-25 TV cameras (base ring, upper ring) | S [HS01, RUW] / M places |
| lights | two lamps inside, one per ring | S [HS01] / M places |
| backup control panel | inside, midway between the hatches, on the inner wall | S [RSW2] |
| jettison | the whole airlock (base ring up) leaves along its axis with a slow tumble | S jettisoned [RSW2] / M tumble |
| colours | cover off-white, rings light grey paint, retro case grey-green | M (no colour photo of the flight article) |

## Builder interface
`buildVoskhod2({airlock: 0..1, jettisoned: m})` → `{root, groups, anchors, mat, setAirlock(f), setJettison(d), setOuterHatch(a), setTransferHatch(a)}`; `buildVoskhod2Stowed()` = airlock 0.
Pivots (GLB): `pivot_airlock_jettison` (flange plane, +y of the hatch axis), `pivot_airlock_outer_hatch`, `pivot_hatch_transfer`, `pivot_backup_retro` (rides on `pivot_hatch_Parachute`), plus the Vostok ones (`sa_pa_separation`, technological hatch, straps, cable mast).
The fabric is one deformable grid per surface; uv1 is laid on the deployed tube, so the weave keeps its true size when the cloth is folded.
