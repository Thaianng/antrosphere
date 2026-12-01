# Mars 2 / Mars 3 (M-71, 4M Nos. 171/172), builder `mars3.mjs`

Tags: [S] sourced, [D] derived, [E] read off a photo/figure, [M] MODEL (no source; drawn, labelled).

## Sources
- Perminov, *The Difficult Road to Mars* (NASA SP-4515), ch. 4 (figs. 6, 7, 9, 13): https://www.nasa.gov/wp-content/uploads/2023/04/sp-4515.pdf
- Siddiqi, *Beyond Earth* (NASA SP-2018-4041), Mars 2/3 entries p. 100: https://www.nasa.gov/wp-content/uploads/2018/09/beyond-earth-tagged.pdf
- Wikipedia: https://en.wikipedia.org/wiki/Mars_3 , https://en.wikipedia.org/wiki/Mars_2 , https://ru.wikipedia.org/wiki/Марс-3 , https://en.wikipedia.org/wiki/PrOP-M , https://ru.wikipedia.org/wiki/ПрОП-М , https://en.wikipedia.org/wiki/KTDU-425
- NSSDC 1971-049A/F, 1971-045A (pages unreachable when checked; numbers above agree with WP)

## Numbers
| item | value | tag |
|---|---|---|
| stack | 4.1 m tall, 2.0 m across, 5.9 m across the wings [S WP]; built: 4.15 m to the extraction motor | S/D |
| mass | 4,650 kg (ru WP 4,625); orbiter 3,440 kg; lander 1,210 kg (ru WP/Perminov 1,000); station 355–358 kg | S |
| orbiter layout | one cylindrical tank (fuel + oxidizer sections), engine gimballed on its lower face, wings / HGA / radiators on the cylinder, instrument module with separable lower cover below the tank, lander on the upper face [S Perminov] | S |
| tank | Ø 1.30 m, cylinder 1.05–1.85 m, elliptical domes; common bulkhead at 1.45 m | M |
| instrument module | annular round the lower dome, Ø 2.0 m [S overall width], 0.43 m tall, dark blanket | M |
| engine | KTDU-425A, 18.85 kN, UDMH/N2O4 [S]; exit Ø 0.6 m [M] | S/M |
| solar wings | 2 [S]; 1.9 × 1.84 m each (≈3.5 m², M-69's 7 m² total) out to 5.9 m [D/M] | S/D/M |
| high-gain dish | Ø 2.5 m (unconfirmed; M-69 2.8 m), f 1.0 m, on +z | M |
| radiators, sensors, Stereo-1, magnetometer | named in Perminov's figure labels [S]; sizes and places [M] | S/M |
| braking cone | 120°, Ø 3.2 m (Proton fairing limit) [S Perminov; en WP 2.9 m]; nose radius 0.3 m, 50 mm wall [M]; ablative front dark, riveted white inner skin [M] | S/M |
| joint frame | transfer solid motor (Δv 120 m/s), N2 bottles, control box, 4 bars with gas micro-thrusters [S]; released before entry [S]; sizes [M] | S/M |
| spin motors | 4 solid micro-motors on the rim, 2 pitch + 2 yaw [S] | S |
| parachute-instrument module | 13 m² pilot + 140 m² main chute, soft-landing motor, extraction motor with 4 side nozzles outside, torus + cylinder with atmospheric instruments, shaped-charge cut cord, tied by metal ribbons [S]; sizes [M] | S/M |
| station | sphere Ø 1.2 m [S WP]; foam shock absorber 200 mm on the lower part [S]; ejectable upper cover with its own foam [S]; 4 petals opened by pyro-cylinders, gamma spectrometer on one, X-ray on another [S]; petals spherical quarters r 0.56 m hinged at r 0.6 m, open 190° [M] | S/M |
| antennas | 4 elastic aerials pop up as the petals open [S]; length 0.36 m [M] | S/M |
| cameras | 2 telephotometers 125 mm apart [S] | S |
| met mast | temperature and wind sensors swung out by pyro [S]; shape [M] | S/M |
| PrOP-M | 4.5 kg, 25 × 22 × 4 cm, two skis, two obstacle bars, central bump, 15 m tether [S]; manipulator placement [S]; arm geometry, 1.2 m placement [M] | S/M |
| colours | none sourced: blue-grey tank, white dish/radiator/cover, dark heat shield, gold petal insides | M |

## States and pivots (GLB)
`buildMars3` (stack), `buildMars3Orbiter`, `buildMars3Lander` (`attached` default, `separated`, `landed`), `buildMars3Station` (landed).
Pivots: `engine_gimbal`, `lower_cover`, `solar_wing_px/nx`, `hga`, `lander_separation` (y 2.10), `joint_frame`, `aeroshell`, `station`, `upper_cover`, `parachute_module`, `petal_1..4` (axis tangent, +190° open), `antenna_1..4`, `met_mast`, `propm_arm`, `propm_forearm`, `propm_extend`, `propm`.

## Cutaway
N2O4 / UDMH, foam layers, main + pilot chute packs, soft-landing motor.
