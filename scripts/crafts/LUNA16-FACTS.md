# Luna 16 (Ye-8-5 No. 406), builder `luna16.mjs`

Tags: [S] sourced, [D] derived, [E] read off a photo/figure, [M] MODEL (no source; drawn to look right, labelled).

## Sources
- Siddiqi, *Beyond Earth* (NASA SP-2018-4041), Luna 16 / Ye-8-5 entries pp. 94–96: https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf
- Wikipedia: https://en.wikipedia.org/wiki/Luna_16 , https://en.wikipedia.org/wiki/Luna_24 , https://ru.wikipedia.org/wiki/Луна-16
- wiki.tpu.ru "Луна-16" (GZU drill table and diagram): https://wiki.tpu.ru/wiki/Луна-16
- znanierussia "Луна-16": https://znanierussia.ru/articles/Луна-16
- Kosmonavtika encyclopedia text: https://www.walkinspace.ru/index/0-864
- KT stage description (Lunokhod KT): https://zelenyikot.livejournal.com/25048.html
- Astronautix KTDU-417: http://www.astronautix.com/k/ktdu-417.html
- Orbital Focus: https://www.orbitalfocus.uk/Diaries/Luna/Luna16.php

## Numbers
| item | value | tag |
|---|---|---|
| launch mass | 5,725 kg (Siddiqi; ru WP 5,600) | S |
| mass on the Moon | 1,880 kg | S |
| height | 3.96 m is Luna 24's figure (Ye-8-5M, same KT); Luna 16 built to 3.67 m capsule top, 3.96 m antenna tips | S (L24) / M |
| leg span | footpads on the diagonals at 1.65 m, pads Ø 0.34 m (3.6 m across diagonals; Orbital Focus 3.3 m) | M |
| KT core | four spherical tanks linked in a square [S]; Ø 0.94 m, centres ±0.5 m, y 1.02 m [M] | S/M |
| KT frames | lower and upper square frames at 0.62 / 1.42 m, seat rings, posts | M |
| side packages | 2 jettisonable compartments with cylindrical tanks [S]; on ±x, 2 × Ø 0.36 × 1.0 m tanks + box [M]; shown in `state:'cruise'` | S/M |
| KTDU-417 | main throttleable ~1,920 kgf + two verniers 210/350 kgf [S]; Ø 0.73 × 0.79 m envelope (Astronautix) [S]; exit Ø 0.48 m [M] | S/M |
| descent sensors | DA-018 Doppler, Vega radar altimeter, Kvant gamma altimeter [S]; positions under the lower frame [M] | S/M |
| telephotometers | two, with lamps for the drill area [S]; on the drill outrigger [M] | S/M |
| toroidal compartment | the instrument compartment shaped as a torus, launch table of the return rocket [S]; R 0.6, r 0.17 m [M] | S/M |
| return rocket | 512–520 kg, ~2 m tall [S]; 3 spherical tanks: central Ø 0.67 m, two Ø 0.53 m [S]; central = N2O4, peripheral = UDMH [D from volumes] | S/D |
| ascent engine | S5.61 / KRD-61, ~1,920 kgf, single firing [S]; shape [M] | S/M |
| steering nozzles | 4, 70 kgf total [S]; under the fuel tanks [M] | S/M |
| instrument cylinder | Ø 0.56 m on the central tank [S]; height 0.56 m [M]; gold Kapton [M] | S/M |
| whip antennas | 4 on the instrument cylinder [S] | S |
| return capsule | sphere Ø 0.50 m, 34–39 kg [S]; asbestos-textolite over fibreglass honeycomb [S]; 4 elastic DF antennas on top [S]; 3 compartments, soil container Ø 68 mm [S]; drogue 1.5 m², main 10 m² [S]; gas bottles red [S]; hatch position, cradle and claws [M] | S/M |
| GZU drill | boom with elevation drive, spring damper, azimuth drive (120° scan) [S]; rotary-percussive, Ø 26 mm string, 0.38 m max depth, 140 W, 690 × 290 mm, 13.6 kg [S]; Luna 16 drilled 0.35 m [S]; core lifted over the top into the capsule [S]. Boom 0.95 m (Luna 24 "90 cm arm"), unit Ø 0.24 × 0.55 m, outrigger, swing 190° [M] | S/M |
| colours | none sourced: light grey tanks, dark frame, gold Kapton cylinder, brown ablative capsule | M |

## Pivots (GLB)
`leg_1..4`, `side_package_px/nx`, `ascent_stage` (separation at y 1.87), `return_capsule`, `capsule_hatch` (axis x, +1.9 rad opens), `drill_azimuth` (y), `drill_arm` (x; −190.4° = stowed → drilling), `drill_extend` (translate along the drill axis: +0.36 m drilling, +0.06 m into the capsule). States: `landed`, `cruise`, `drilling`, `transfer`, `liftoff`.

## Cutaway
KT residual propellants, ascent N2O4/UDMH, capsule inner shell, soil container, chute pack, battery, gas bottles, regolith core.
