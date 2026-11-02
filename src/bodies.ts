import { PLANET_EL, type PlanetEl, type SmallEl } from './astro'
import { APOPHIS_2029, type Flyby } from './flyby'
import type { ExoplanetReference } from './planet-environments'
import { imageVortex } from './planet-visuals'

export interface Atmo {
  height: number // km above surface
  baseAltitude?: number // km: opaque cloud-top map instead of a ground-level map
  rayleigh: [number, number, number] // per metre
  mie: number
  hR: number // scale heights, metres
  hM: number
  g: number
  sun: number
}

export interface Weather {
  bands: [number, number][] // [south edge latitude°, m/s eastward] — each band drifts as a block; jets sit on the edges
  edge: number // half-width of the jet between bands, degrees
  loop?: boolean // transient clouds (Earth): drift is looped instead of accumulating
  vort?: [number, number, number, number, number][] // long-lived vortices in the texture: u, v, radius u, radius v, spin rad/day (+ = CCW on map)
  turb: number // eddy strength, texture-u per day
  period: number // flow-map loop, days
}

export interface Body {
  id: string
  name: string
  en?: string // English name when the UI shows a translation
  kind: 'star' | 'planet' | 'dwarf' | 'moon' | 'asteroid' | 'comet' | 'satellite' | 'stellar' | 'system' | 'exoplanet' | 'blackhole' | 'nebula' | 'galaxy' | 'cluster'
  parent?: string
  radius: number // km (equatorial)
  exoplanet?: ExoplanetReference
  flat?: number // polar flattening
  tex?: string
  tint?: [number, number, number]
  airless?: boolean // Lommel–Seeliger shading
  pole?: [number, number, number, number] // IAU α0, δ0, W0, Ẇ (deg, deg/day)
  el?: PlanetEl
  eph?: string // position from a Horizons table in data/l2.json (craft far beyond Earth orbit, e.g. at L2)
  probe?: string // deep-space probe: position from data/probes.json (around the Sun, planet-centred near flybys)
  flyby?: Flyby // a close pass that two-body elements can't follow (small bodies)
  small?: SmallEl
  moon?: { a: number; P: number; L0: number; inc?: number } // km, days (neg = retrograde), deg
  atmo?: Atmo
  weather?: Weather
  rings?: [number, number] // km
  norad?: number // artificial satellites (position from TLE)
  model?: { url: string; size: number; rot?: [number, number, number] } // glTF, longest dimension in metres, Euler turn (rad) to bring the craft's own axis to +Z
  desc: string
  facts: [string, string][]
}

const earthAtmo: Atmo = { height: 100, rayleigh: [5.5e-6, 13.0e-6, 22.4e-6], mie: 6e-6, hR: 8e3, hM: 1.2e3, g: 0.758, sun: 7 }

// Body-specific imagery mosaics, including partial coverage; see textures/MOON-SOURCES.md.
// New Viking/Voyager maps: NASA/JPL/USGS. Other inherited mosaics: Steve Albers / Björn Jónsson.
// Titan uses an illustrative visible haze map, not the archived infrared ground mosaic.
const REAL_MAPS = new Set(['ariel', 'callisto', 'charon', 'deimos', 'dione', 'enceladus', 'europa', 'ganymede', 'iapetus', 'io', 'mimas', 'miranda', 'oberon', 'phobos', 'rhea', 'tethys', 'titania', 'triton', 'umbriel'])

/** Named surface features for search: [name, body, lat°, lon° (east +), description]. */
/** Observatories on the ground: name, lat, lon, what it is. Flown to like the terrain features, and labelled on the globe. */
export const OBSERVATORIES: [string, string, number, number, string][] = [
  ['Mauna Kea Observatories', 'earth', 19.8207, -155.4681, 'Hawaiʻi, 4,207 m · Keck (2 × 10 m), Subaru, Gemini North, JCMT'],
  ['Very Large Telescope', 'earth', -24.6275, -70.4044, 'Cerro Paranal, Chile · four 8.2 m telescopes (ESO)'],
  ['Extremely Large Telescope', 'earth', -24.5892, -70.1922, 'Cerro Armazones, Chile · 39 m mirror, under construction (ESO)'],
  ['ALMA', 'earth', -23.0193, -67.7532, 'Chajnantor plateau, Chile, 5,000 m · 66 radio dishes working as one'],
  ['Vera C. Rubin Observatory', 'earth', -30.2446, -70.7494, 'Cerro Pachón, Chile · 8.4 m, the whole southern sky every few nights'],
  ['Gran Telescopio Canarias', 'earth', 28.7564, -17.8917, 'La Palma, Spain · 10.4 m, the largest single optical mirror'],
  ['FAST', 'earth', 25.6529, 106.8566, 'Guizhou, China · 500 m radio dish, the largest filled aperture'],
  ['Arecibo Observatory', 'earth', 18.3464, -66.7528, 'Puerto Rico · 305 m dish, collapsed December 2020'],
  ['Green Bank Telescope', 'earth', 38.4331, -79.8398, 'West Virginia · 100 m, the largest steerable radio dish'],
  ['Very Large Array', 'earth', 34.0784, -107.6184, 'New Mexico · 27 radio dishes on rails'],
  ['Parkes (Murriyang)', 'earth', -32.9984, 148.2635, 'Australia · 64 m dish, relayed the Apollo 11 moonwalk'],
  ['MeerKAT', 'earth', -30.7130, 21.4430, 'South Africa · 64 dishes, core of the future SKA'],
  ['Palomar Observatory', 'earth', 33.3563, -116.8650, 'California · 5 m Hale telescope (1948)'],
  ['Mount Wilson Observatory', 'earth', 34.2258, -118.0572, 'California · where Hubble found the universe expanding'],
  ['South Pole Telescope', 'earth', -89.9911, -139.2733, 'Antarctica · 10 m, the cosmic microwave background'],
  ['IceCube', 'earth', -89.99, -63.45, 'Antarctica · a cubic kilometre of ice watching for neutrinos'],
  ['LIGO Hanford', 'earth', 46.4552, -119.4077, 'Washington · 4 km arms, heard GW150914'],
  ['LIGO Livingston', 'earth', 30.5629, -90.7742, 'Louisiana · 4 km arms, heard GW150914 7 ms earlier'],
  ['Virgo', 'earth', 43.6314, 10.5045, 'Cascina, Italy · 3 km gravitational-wave detector'],
  ['KAGRA', 'earth', 36.4119, 137.3057, 'Kamioka, Japan · underground, cryogenic gravitational-wave detector'],
  ['Super-Kamiokande', 'earth', 36.4256, 137.3103, 'Japan · 50,000 t of water 1 km underground, neutrinos'],
  ['Jodrell Bank', 'earth', 53.2369, -2.3075, 'England · 76 m Lovell Telescope (1957)'],
  ['Effelsberg', 'earth', 50.5247, 6.8828, 'Germany · 100 m steerable radio dish'],
  ['Roque de los Muchachos', 'earth', 28.7606, -17.8816, 'La Palma, Spain · GTC, MAGIC, William Herschel'],
  ['La Silla Observatory', 'earth', -29.2567, -70.7346, 'Chile · ESO, HARPS planet hunter'],
  ['Las Campanas Observatory', 'earth', -29.0146, -70.6926, 'Chile · Magellan 6.5 m, the Giant Magellan Telescope to come'],
]

export const FEATURES: [string, string, number, number, string][] = [
  ['Mount Everest', 'earth', 27.988, 86.925, 'Highest mountain on Earth · 8,849 m'],
  ['K2', 'earth', 35.881, 76.513, 'Karakoram · 8,611 m'],
  ['Fansipan', 'earth', 22.303, 103.775, 'Roof of Indochina · 3,143 m'],
  ['Grand Canyon', 'earth', 36.1, -112.1, 'Arizona · 1.8 km deep'],
  ['Mount Fuji', 'earth', 35.361, 138.727, 'Japan · 3,776 m'],
  ['Kilimanjaro', 'earth', -3.068, 37.356, 'Tanzania · 5,895 m'],
  ['Aconcagua', 'earth', -32.653, -70.011, 'Andes · 6,961 m'],
  ['Mont Blanc', 'earth', 45.833, 6.865, 'Alps · 4,806 m'],
  ['Mauna Kea', 'earth', 19.821, -155.468, 'Hawaii · 4,207 m'],
  ['Olympus Mons', 'mars', 18.65, -133.8, 'Tallest volcano in the Solar System · 21.9 km'],
  ['Valles Marineris', 'mars', -13.9, -59.2, 'Canyon system · 4,000 km long, 7 km deep'],
  ['Arsia Mons', 'mars', -8.26, -120.09, 'Tharsis shield volcano · 17.8 km'],
  ['Hellas Planitia', 'mars', -42.4, 70.5, 'Impact basin · 7 km deep'],
  ['Gale Crater', 'mars', -5.4, 137.8, 'Curiosity rover (2012–)'],
  ['Jezero Crater', 'mars', 18.38, 77.58, 'Perseverance rover (2021–)'],
  ['Tycho', 'moon', -43.31, -11.36, 'Young crater · 85 km wide'],
  ['Copernicus', 'moon', 9.62, -20.08, 'Crater · 93 km wide'],
  ['Aristarchus', 'moon', 23.7, -47.4, 'Brightest large crater on the Moon'],
  ['Tranquility Base', 'moon', 0.674, 23.473, 'Apollo 11 landing site (1969)'],
  ['Montes Apenninus', 'moon', 18.9, -3.7, 'Lunar mountain range · 5 km high'],
  ['Caloris Planitia', 'mercury', 30.5, 170.2, 'Impact basin · 1,550 km wide'],
  ['Rembrandt', 'mercury', -32.9, 87.9, 'Impact basin · 715 km wide'],
  ['Occator', 'ceres', 19.82, -120.67, 'Crater with bright salt deposits'],
  ['Ahuna Mons', 'ceres', -10.48, -43.8, 'Ice volcano · 4 km high'],
  ['Rheasilvia', 'vesta', -75, -59, 'Giant impact basin with a 22 km central peak'],
]

const MODELS: Record<string, number> = { chandra: 13.8, xmm: 10, nustar: 11, ixpe: 5.2, astrosat: 6, hxmt: 6, gaia: 10, euclid: 4.5, fermi: 2.8, hinode: 4, iris: 3.7, jwst: 21, sdo: 6.3, swift: 5.6, tess: 3.9 } // Spacecraft spans in m; attribution in public/models/SPACECRAFT-SOURCES.md
// Dish (Parker: heat shield) onto +Z, the side turned to Earth (Parker: the Sun): NASA's Voyager and Juno look along +Y, Pioneer and Parker along −Z
const PROBE_ROT: Record<string, [number, number, number]> = { 'voyager-detail': [Math.PI / 2, 0, 0], newhorizons: [Math.PI / 2, 0, 0], pioneer: [0, Math.PI, 0], parker: [0, Math.PI, 0], juno: [Math.PI / 2, 0, 0] }
export const BODIES: Body[] = [
  {
    id: 'sun', name: 'Sun', kind: 'star', radius: 695700, tex: '2k_sun.webp', pole: [286.13, 63.87, 84.176, 14.1844],
    desc: 'G-type main-sequence star',
    facts: [['Type', 'G2V star'], ['Radius', '695,700 km'], ['Mass', '1.989 × 10³⁰ kg'], ['Surface gravity', '274 m/s²'], ['Rotation', '25.4 d (equator)'], ['Surface temp.', '5,772 K'], ['Age', '4.6 billion yr']],
  },
  {
    id: 'mercury', name: 'Mercury', kind: 'planet', radius: 2439.7, tex: '2k_mercury.webp', airless: true, el: PLANET_EL.mercury, pole: [281.0103, 61.4155, 329.5988, 6.1385108],
    desc: '1st planet from the Sun',
    facts: [['Type', 'Terrestrial'], ['Radius', '2,439.7 km'], ['Mass', '3.301 × 10²³ kg'], ['Gravity', '3.70 m/s²'], ['Day (sidereal)', '58.65 d'], ['Year', '87.97 d'], ['Moons', '0'], ['Mean temp.', '167 °C']],
  },
  {
    id: 'venus', name: 'Venus', kind: 'planet', radius: 6051.8, tex: '2k_venus_atmosphere.webp', el: PLANET_EL.venus, pole: [272.76, 67.16, 160.2, -1.4813688],
    atmo: { height: 250, baseAltitude: 65, rayleigh: [14e-6, 11e-6, 6e-6], mie: 8e-6, hR: 15.9e3, hM: 6e3, g: 0.7, sun: 18 },
    weather: { bands: [[-90, -40], [-62, -100], [62, -40]], edge: 4, turb: 0.012, period: 1 },
    desc: '2nd planet from the Sun',
    facts: [['Type', 'Terrestrial'], ['Radius', '6,051.8 km'], ['Mass', '4.867 × 10²⁴ kg'], ['Gravity', '8.87 m/s²'], ['Day (sidereal)', '−243.0 d (retrograde)'], ['Year', '224.7 d'], ['Moons', '0'], ['Surface temp.', '464 °C'], ['Pressure', '92 bar']],
  },
  {
    id: 'earth', name: 'Earth', kind: 'planet', radius: 6378.1, flat: 0.00335, tex: 'earth', el: PLANET_EL.earth, atmo: earthAtmo,
    weather: { bands: [[-90, 4], [-60, 12], [-35, 5], [-25, -5], [25, 5], [35, 12], [60, 4]], edge: 6, loop: true, turb: 0.02, period: 0.6 },
    desc: '3rd planet from the Sun',
    facts: [['Type', 'Terrestrial'], ['Radius', '6,371 km'], ['Mass', '5.972 × 10²⁴ kg'], ['Gravity', '9.81 m/s²'], ['Day (sidereal)', '23 h 56 m'], ['Year', '365.25 d'], ['Moons', '1'], ['Axial tilt', '23.44°'], ['Mean temp.', '15 °C']],
  },
  {
    id: 'moon', name: 'Moon', kind: 'moon', parent: 'earth', radius: 1737.4, tex: '2k_moon.webp', airless: true,
    desc: "Earth's only natural satellite",
    facts: [['Type', 'Natural satellite'], ['Radius', '1,737.4 km'], ['Mass', '7.342 × 10²² kg'], ['Gravity', '1.62 m/s²'], ['Orbit', '27.32 d'], ['Distance', '384,400 km'], ['Rotation', 'Tidally locked']],
  },
  {
    id: 'mars', name: 'Mars', kind: 'planet', radius: 3396.2, flat: 0.00589, tex: '2k_mars.webp', el: PLANET_EL.mars, pole: [317.269, 54.432, 176.049, 350.891982443],
    atmo: { height: 60, rayleigh: [19.9e-6, 13.6e-6, 5.8e-6], mie: 4e-6, hR: 11.1e3, hM: 3e3, g: 0.76, sun: 9 },
    desc: '4th planet from the Sun',
    facts: [['Type', 'Terrestrial'], ['Radius', '3,389.5 km'], ['Mass', '6.417 × 10²³ kg'], ['Gravity', '3.71 m/s²'], ['Day (sidereal)', '24 h 37 m'], ['Year', '687.0 d'], ['Moons', '2'], ['Axial tilt', '25.19°'], ['Mean temp.', '−65 °C']],
  },
  {
    id: 'jupiter', name: 'Jupiter', kind: 'planet', radius: 71492, flat: 0.06487, tex: '2k_jupiter.webp', el: PLANET_EL.jupiter, pole: [268.056595, 64.495303, 284.95, 870.536],
    atmo: { height: 600, rayleigh: [2e-6, 3e-6, 5e-6], mie: 0.5e-6, hR: 27e3, hM: 10e3, g: 0.7, sun: 5 },
    weather: {
      // Belt/zone edges measured on this texture; speeds are band means of the Cassini/Hubble wind profile.
      bands: [[-90, 0], [-62, 20], [-52, 10], [-43, 20], [-36, 5], [-31, 25], [-24.5, -5], [-18.5, 10], [-7.5, 50], [7, 30], [16.5, 0], [22.5, 150], [25.5, 10], [30.5, 20], [35, 5], [50, 15], [66, 0]],
      edge: 0.7,
      vort: [imageVortex(0.6039, 0.6238, 0.026, 0.03, 1.0)], // Source-image row → southern-hemisphere UV (Hubble OPAL 2025)
      turb: 0.012, period: 0.5,
    },
    desc: '5th planet · gas giant',
    facts: [['Type', 'Gas giant'], ['Radius', '69,911 km'], ['Mass', '1.898 × 10²⁷ kg'], ['Gravity', '24.79 m/s²'], ['Day', '9 h 56 m'], ['Year', '11.86 yr'], ['Moons', '95'], ['Cloud-top temp.', '−110 °C']],
  },
  {
    id: 'saturn', name: 'Saturn', kind: 'planet', radius: 60268, flat: 0.09796, tex: '2k_saturn.webp', el: PLANET_EL.saturn, pole: [40.589, 83.537, 38.9, 810.7939024],
    atmo: { height: 600, rayleigh: [2e-6, 2.5e-6, 3.5e-6], mie: 0.5e-6, hR: 59.5e3, hM: 15e3, g: 0.7, sun: 5 },
    weather: { bands: [[-90, 20], [-72, 60], [-60, 30], [-50, 60], [-40, 20], [-32, 200], [-22, 400], [22, 200], [32, 20], [40, 60], [48, 30], [58, 60], [72, 20], [78, 0]], edge: 1.5, turb: 0.004, period: 1 },
    rings: [69700, 141700],
    desc: '6th planet · ringed gas giant',
    facts: [['Type', 'Gas giant'], ['Radius', '58,232 km'], ['Mass', '5.683 × 10²⁶ kg'], ['Gravity', '10.44 m/s²'], ['Day', '10 h 33 m'], ['Year', '29.46 yr'], ['Moons', '274'], ['Ring span', '~282,000 km']],
  },
  {
    id: 'uranus', name: 'Uranus', kind: 'planet', radius: 25559, flat: 0.02293, tex: '2k_uranus.webp', el: PLANET_EL.uranus, pole: [257.311, -15.175, 203.81, -501.1600928],
    atmo: { height: 800, rayleigh: [2.5e-6, 8e-6, 10e-6], mie: 0.5e-6, hR: 27.7e3, hM: 8e3, g: 0.7, sun: 7 },
    weather: { bands: [[-90, 200], [-45, 60], [-20, -80], [20, 60], [45, 200]], edge: 4, turb: 0.002, period: 1 },
    desc: '7th planet · ice giant',
    facts: [['Type', 'Ice giant'], ['Radius', '25,362 km'], ['Mass', '8.681 × 10²⁵ kg'], ['Gravity', '8.87 m/s²'], ['Day', '−17 h 14 m (retrograde)'], ['Year', '84.0 yr'], ['Moons', '28'], ['Axial tilt', '97.77°']],
  },
  {
    id: 'neptune', name: 'Neptune', kind: 'planet', radius: 24764, flat: 0.01708, tex: '2k_neptune.webp', el: PLANET_EL.neptune, pole: [299.36, 43.46, 249.978, 541.1397757],
    atmo: { height: 800, rayleigh: [2e-6, 6e-6, 16e-6], mie: 0.5e-6, hR: 19.7e3, hM: 8e3, g: 0.7, sun: 7 },
    weather: {
      bands: [[-90, 200], [-60, 60], [-40, -150], [-28, -350], [28, -150], [40, 60], [60, 200]],
      edge: 3,
      vort: [imageVortex(0.547, 0.586, 0.05, 0.025, 0.4)], // Historical Voyager map, not today's storm
      turb: 0.004, period: 1,
    },
    desc: '8th planet · ice giant',
    facts: [['Type', 'Ice giant'], ['Radius', '24,622 km'], ['Mass', '1.024 × 10²⁶ kg'], ['Gravity', '11.15 m/s²'], ['Day', '16 h 6 m'], ['Year', '164.8 yr'], ['Moons', '16'], ['Wind speed', 'up to 2,100 km/h']],
  },
  {
    id: 'pluto', name: 'Pluto', kind: 'dwarf', radius: 1188.3, tex: 'moons/pluto.webp', airless: true, el: PLANET_EL.pluto, pole: [132.993, -6.163, 302.695, -56.3625225],
    desc: 'Dwarf planet · Kuiper Belt',
    facts: [['Type', 'Dwarf planet'], ['Radius', '1,188 km'], ['Mass', '1.303 × 10²² kg'], ['Gravity', '0.62 m/s²'], ['Day', '−6.39 d'], ['Year', '248 yr'], ['Moons', '5'], ['Mission', 'New Horizons (2015)']],
  },
  {
    id: 'ceres', name: 'Ceres', kind: 'dwarf', radius: 469.7, tex: 'moons/ceres.webp', airless: true, small: [2.545159361382861, 0.07969229514816586, 10.58802780183462, 80.24862682043221, 73.29421453021587, 2461599.841466614], pole: [291.418, 66.764, 170.65, 952.1532635],
    desc: 'Dwarf planet · Asteroid Belt',
    facts: [['Type', 'Dwarf planet'], ['Radius', '469.7 km'], ['Mass', '9.38 × 10²⁰ kg'], ['Gravity', '0.28 m/s²'], ['Day', '9 h 4 m'], ['Year', '4.60 yr'], ['Mission', 'Dawn (2015–18)']],
  },
  ...asteroid('vesta', 'Vesta', 262.7, [2.148361914524259, 0.09020374382834395, 7.143925545058711, 103.701293265032, 151.4686478221564, 2460901.587379843], 'Main-belt asteroid · Dawn (2011–12)'),
  ...asteroid('pallas', 'Pallas', 256.5, [2.130621471209779, 0.2307000995648547, 34.93279321851542, 172.8866193357694, 310.9699161652136, 2461695.0311643827], 'Main-belt asteroid'),
  ...asteroid('eros', 'Eros', 8.4, [1.133233327946397, 0.2228779627700761, 10.82854410314273, 304.2679713350896, 178.9181319135911, 2461088.8134940397], 'Near-Earth asteroid · NEAR Shoemaker'),
  ...asteroid('bennu', 'Bennu', 0.245, [0.8968944004459729, 0.2037450762416414, 6.03494377024794, 2.06086619569642, 66.22306084084298, 2455439.1419408727], 'Near-Earth asteroid · OSIRIS-REx'),
  ...asteroid('apophis', 'Apophis', 0.17, [0.7460509677535309, 0.1911492279663492, 3.340996879880978, 203.8936514240762, 126.6795706895841, 2461042.919201488], 'Near-Earth asteroid · Earth flyby 13 Apr 2029').map((b) => ({ ...b, flyby: APOPHIS_2029 })),
  ...comet('halley', '1P/Halley', 5.5, [0.5748638313743413, 0.9679359956953211, 162.1905300439129, 59.09894720612437, 112.2414314637764, 2446469.9736161467], 'Periodic comet · 75–79 yr'),
  ...comet('encke', '2P/Encke', 2.4, [0.3394821819631164, 0.8470279034259183, 11.342270038, 334.0454694778515, 187.2630430521377, 2460240.009056779], 'Periodic comet · 3.3 yr'),
  ...comet('halebopp', 'Hale-Bopp', 30, [0.890537663547794, 0.9949810027633206, 89.28759424740302, 282.7334213961641, 130.4146670659176, 2450537.1349071439], 'Great Comet of 1997'),
  ...comet('ponsbrooks', '12P/Pons-Brooks', 15, [0.7808611331423883, 0.9545612442767357, 74.19091017013747, 255.8553510995133, 198.9879994677832, 2460421.631159499], 'Periodic comet · 71 yr'),
  ...comet('67p', '67P/Churyumov–Gerasimenko', 2, [1.243265640702404, 0.6409081308996354, 7.040294937543767, 50.13557377155012, 12.79824970228189, 2457247.588657812], 'Periodic comet · Rosetta'),
  ...comet('neowise', 'C/2020 F3 NEOWISE', 2.5, [0.2946512493809196, 0.9991780262531292, 128.9375027594809, 61.01042818536988, 37.2786584481257, 2459034.178898044], 'Great comet of 2020'),
  // Moons: circular orbits in the parent's equatorial plane (phases approximate).
  moon('phobos', 'Phobos', 'mars', 11.27, 9376, 0.31891023, 35, [0.55, 0.5, 0.46]),
  moon('deimos', 'Deimos', 'mars', 6.2, 23463.2, 1.263, 220, [0.6, 0.55, 0.5]),
  moon('io', 'Io', 'jupiter', 1821.6, 421700, 1.769137786, 163.8, [1.15, 1.0, 0.45]),
  moon('europa', 'Europa', 'jupiter', 1560.8, 671034, 3.551181, 358.4, [1.1, 1.0, 0.85]),
  moon('ganymede', 'Ganymede', 'jupiter', 2634.1, 1070412, 7.15455296, 5.7, [0.85, 0.8, 0.74]),
  moon('callisto', 'Callisto', 'jupiter', 2410.3, 1882709, 16.6890184, 224.8, [0.6, 0.55, 0.5]),
  moon('mimas', 'Mimas', 'saturn', 198.2, 185539, 0.942422, 10, [1, 1, 1]),
  moon('enceladus', 'Enceladus', 'saturn', 252.1, 237948, 1.370218, 90, [1.25, 1.25, 1.3]),
  moon('tethys', 'Tethys', 'saturn', 531.1, 294619, 1.887802, 200, [1.1, 1.1, 1.1]),
  moon('dione', 'Dione', 'saturn', 561.4, 377396, 2.736915, 290, [1.05, 1.05, 1.05]),
  moon('rhea', 'Rhea', 'saturn', 763.8, 527108, 4.518212, 30, [1, 1, 1]),
  { ...moon('titan', 'Titan', 'saturn', 2574.7, 1221870, 15.945421, 120, [0.9, 0.62, 0.3]), tex: 'moons/titan-haze.webp', tint: undefined, atmo: { height: 600, rayleigh: [9e-6, 5e-6, 1.2e-6], mie: 3e-6, hR: 40e3, hM: 20e3, g: 0.7, sun: 14 }, airless: false },
  { ...moon('iapetus', 'Iapetus', 'saturn', 734.5, 3560820, 79.3215, 250, [0.75, 0.68, 0.58]), moon: { a: 3560820, P: 79.3215, L0: 250, inc: 15.47 } },
  moon('miranda', 'Miranda', 'uranus', 235.8, 129390, 1.413479, 40, [0.8, 0.8, 0.82]),
  moon('ariel', 'Ariel', 'uranus', 578.9, 191020, 2.520379, 130, [0.85, 0.85, 0.87]),
  moon('umbriel', 'Umbriel', 'uranus', 584.7, 266000, 4.144177, 250, [0.55, 0.55, 0.57]),
  moon('titania', 'Titania', 'uranus', 788.9, 435910, 8.705872, 320, [0.8, 0.78, 0.76]),
  moon('oberon', 'Oberon', 'uranus', 761.4, 583520, 13.463239, 60, [0.7, 0.66, 0.64]),
  { ...moon('triton', 'Triton', 'neptune', 1353.4, 354759, 5.876854, 0, [1.0, 0.9, 0.85]), moon: { a: 354759, P: -5.876854, L0: 0, inc: 23 } },
  moon('charon', 'Charon', 'pluto', 606, 19591, 6.38723, 0, [0.65, 0.62, 0.6]),
  { ...sat('iss', 'ISS', 25544, 'International Space Station', [['Crew', '7 (typical)'], ['Mass', '~420,000 kg'], ['Size', '109 × 73 m'], ['Launched', '1998']]), radius: 0.0545, model: { url: 'models/iss.glb', size: 109 } },
  { ...sat('css', 'Tiangong', 48274, 'Chinese Space Station', [['Crew', '3'], ['Mass', '~100,000 kg'], ['Launched', '2021']]), radius: 0.028 },
  { ...sat('hst', 'Hubble', 20580, 'Hubble Space Telescope', [['Mirror', '2.4 m'], ['Mass', '11,110 kg'], ['Length', '13.2 m'], ['Launched', '1990']]), radius: 0.0066, model: { url: 'models/hubble.glb', size: 13.2 } },
  // Space telescopes in Earth orbit (TLEs from CelesTrak's science group). radius: half the craft's length, km.
  scope('chandra', 'Chandra', 25867, 'Chandra X-ray Observatory (NASA)', 'X-rays', '1999', 0.0069, [['Mirror', '1.2 m, nested grazing-incidence'], ['Orbit', '64-hour ellipse reaching a third of the way to the Moon']]),
  scope('xmm', 'XMM-Newton', 25989, 'X-ray Multi-Mirror Mission (ESA)', 'X-rays', '1999', 0.005, [['Mirrors', '3 × 58 nested shells']]),
  scope('swift', 'Swift', 28485, 'Neil Gehrels Swift Observatory (NASA)', 'Gamma-ray bursts, X-rays, UV', '2004', 0.0028, [['Known for', 'Catching gamma-ray bursts within a minute']]),
  scope('fermi', 'Fermi', 33053, 'Fermi Gamma-ray Space Telescope (NASA)', 'Gamma rays', '2008', 0.0014, [['Known for', 'Saw the gamma-ray burst 1.7 s after GW170817']]),
  scope('nustar', 'NuSTAR', 38358, 'Nuclear Spectroscopic Telescope Array (NASA)', 'Hard X-rays', '2012', 0.0054, [['Mast', '10 m, unfolded in orbit']]),
  scope('ixpe', 'IXPE', 49954, 'Imaging X-ray Polarimetry Explorer (NASA/ASI)', 'X-ray polarisation', '2021', 0.0026, []),
  scope('sdo', 'SDO', 36395, 'Solar Dynamics Observatory (NASA)', 'The Sun, UV and visible', '2010', 0.0032, [['Orbit', 'Geosynchronous, 36,000 km'], ['Known for', 'The live sunspot map on this site\'s Sun']]),
  scope('hinode', 'Hinode', 29479, 'Hinode, Solar-B (JAXA)', 'The Sun, X-ray to visible', '2006', 0.002, []),
  scope('iris', 'IRIS', 39197, 'Interface Region Imaging Spectrograph (NASA)', 'The Sun, UV', '2013', 0.0011, []),
  scope('astrosat', 'AstroSat', 40930, 'AstroSat (ISRO), India\'s first space observatory', 'UV to X-rays', '2015', 0.0011, []),
  scope('tess', 'TESS', 43435, 'Transiting Exoplanet Survey Satellite (NASA)', 'Visible (planet transits)', '2018', 0.002, [['Orbit', '13.7 days, in step with the Moon'], ['Found', 'Over 600 confirmed planets, including TOI-700 d']]),
  scope('hxmt', 'Insight-HXMT', 42758, 'Hard X-ray Modulation Telescope (CNSA)', 'Hard X-rays', '2017', 0.0012, []),
  // Beyond the Moon, circling the Sun–Earth L2 point 1.5 million km out, where Earth and Sun stay behind them
  l2('jwst', 'JWST', 'James Webb Space Telescope (NASA/ESA/CSA)', 'Infrared', '25 Dec 2021', 0.0107, [['Mirror', '6.5 m, 18 gold-coated segments'], ['Sunshield', '21 × 14 m, five layers'], ['Cold side', '~40 K (−233 °C)']]),
  l2('gaia', 'Gaia', 'Gaia (ESA), mapped 2 billion stars', 'Visible (astrometry)', '19 Dec 2013', 0.005, [['Result', 'Positions and motions of ~1.8 billion stars'], ['Retired', '27 Mar 2025; nudged out of L2 into orbit around the Sun']]),
  l2('euclid', 'Euclid', 'Euclid (ESA), mapping dark matter and dark energy', 'Visible and near-infrared', '1 Jul 2023', 0.0024, [['Mirror', '1.2 m'], ['Survey', 'A third of the sky, billions of galaxies']]),
  // Probes leaving the Solar System (JPL Horizons, scripts/probes_data.py). The twins share a model.
  probe('voyager1', 'Voyager 1', 'The farthest human-made object, in interstellar space since 2012', '5 Sep 1977', 'voyager-detail', 12, [
    ['Flybys', 'Jupiter (5 Mar 1979), Saturn and Titan (12 Nov 1980)'], ['Termination shock', '16 Dec 2004, at 94 AU'], ['Heliopause', '25 Aug 2012, at 121.6 AU: into interstellar space'],
    ['Pale Blue Dot', 'Photographed Earth from 6 billion km, 14 Feb 1990'], ['Carries', 'The Golden Record'], ['Status', 'Still in contact; power runs out in the 2030s']]),
  probe('voyager2', 'Voyager 2', 'The only spacecraft to have visited Uranus and Neptune', '20 Aug 1977', 'voyager-detail', 12, [
    ['Flybys', 'Jupiter (1979), Saturn (1981), Uranus (24 Jan 1986), Neptune (25 Aug 1989)'], ['Termination shock', '30 Aug 2007, at 84 AU'], ['Heliopause', '5 Nov 2018, at 119 AU'],
    ['Carries', 'The Golden Record'], ['Status', 'Still in contact; power runs out in the 2030s']]),
  probe('pioneer10', 'Pioneer 10', 'First through the asteroid belt and first to Jupiter', '3 Mar 1972', 'pioneer', 9, [
    ['Flyby', 'Jupiter, 4 Dec 1973'], ['Carries', 'The Pioneer plaque'], ['Last signal', '23 Jan 2003, at 80 AU'], ['Heading', 'Towards Aldebaran, ~2 million years away']]),
  probe('pioneer11', 'Pioneer 11', 'First spacecraft to reach Saturn', '6 Apr 1973', 'pioneer', 9, [
    ['Flybys', 'Jupiter (3 Dec 1974), Saturn (1 Sep 1979)'], ['Carries', 'The Pioneer plaque'], ['Last signal', '30 Sep 1995, at 44 AU'], ['Heading', 'Towards the constellation Aquila']]),
  probe('newhorizons', 'New Horizons', 'First to Pluto, then Arrokoth in the Kuiper belt', '19 Jan 2006', 'newhorizons', 2.7, [
    ['Flybys', 'Jupiter (28 Feb 2007), Pluto (14 Jul 2015, 12,500 km), Arrokoth (1 Jan 2019, 3,500 km)'], ['Speed at launch', '16.3 km/s, the fastest ever from Earth'], ['Status', 'Still working, in the Kuiper belt']]),
  probe('parker', 'Parker Solar Probe', 'Flying through the Sun\'s outer atmosphere, the closest any craft has come to a star', '12 Aug 2018', 'parker', 3, [
    ['Closest pass', '24 Dec 2024, 6.1 million km above the surface'], ['Top speed', '~192 km/s, the fastest human-made object'], ['Venus flybys', 'Seven, 2018–2024, each pulling it closer'],
    ['Heat shield', '11.4 cm carbon foam, faces ~1,400 °C']]),
  probe('juno', 'Juno', 'In polar orbit around Jupiter since 2016', '5 Aug 2011', 'juno', 20, [
    ['Arrived', '5 Jul 2016'], ['Orbit', 'Polar, skimming ~4,000 km over the cloud tops'], ['Power', 'Three 9 m solar panels, the farthest solar-powered craft'],
    ['Moons', 'Close passes of Ganymede (2021), Europa (2022), Io (2023–24)']]),
  probe('cassini', 'Cassini', 'Thirteen years around Saturn, 2004–2017', '15 Oct 1997', 'cassini', 6.8, [
    ['Arrived', '1 Jul 2004'], ['Huygens', 'Landed on Titan, 14 Jan 2005'], ['Found', 'Water jets from Enceladus, seas of methane on Titan'],
    ['Grand Finale', '22 dives between Saturn and its rings'], ['End', 'Plunged into Saturn, 15 Sep 2017']]),
  probe('galileo', 'Galileo', 'First spacecraft to orbit Jupiter, 1995–2003', '18 Oct 1989', 'galileo', 9, [
    ['On the way', 'Asteroids Gaspra (1991) and Ida with its moon Dactyl (1993); watched comet Shoemaker–Levy 9 hit Jupiter (1994)'],
    ['Arrived', '7 Dec 1995, dropping a probe into Jupiter\'s atmosphere'], ['Found', 'Signs of an ocean under Europa\'s ice'], ['End', 'Plunged into Jupiter, 21 Sep 2003']]),
  probe('rosetta', 'Rosetta', 'First to orbit a comet, and to set a lander down on one', '2 Mar 2004', 'rosetta', 32, [
    ['On the way', 'Earth three times, Mars (2007), asteroids Šteins (2008) and Lutetia (2010)'], ['Arrived', '67P/Churyumov–Gerasimenko, 6 Aug 2014'],
    ['Philae', 'Landed on the comet, 12 Nov 2014'], ['End', 'Set down on the comet, 30 Sep 2016']]),
  probe('bepicolombo', 'BepiColombo', 'A joint ESA/JAXA mission to explore Mercury', '20 Oct 2018', '', 0.0015, [
    ['Flybys', 'Earth (2020), Venus twice (2020–21), Mercury six times (2021–25)'], ['Orbiters', 'MPO (ESA) and Mio (JAXA)'], ['Transfer module', 'Separated 3 Sep 2026'], ['Arrival (planned)', 'Mercury capture, 21 Nov 2026; science from Apr 2027']]),
  probe('juice', 'JUICE', 'Jupiter Icy Moons Explorer (ESA), bound for Ganymede', '14 Apr 2023', 'juice', 27, [
    ['Flybys', 'Moon and Earth (Aug 2024), Venus (Aug 2025), Earth (Sep 2026, Jan 2029)'], ['Arrival', 'Jupiter, July 2031'], ['Goal', 'The first orbit around another planet\'s moon, Ganymede, from 2034']]),
  probe('europaclipper', 'Europa Clipper', 'NASA\'s largest planetary probe, to study Europa\'s ocean', '14 Oct 2024', 'europaclipper', 30.5, [
    ['Flybys', 'Mars (1 Mar 2025), Earth (Dec 2026)'], ['Arrival', 'Jupiter, April 2030'], ['Plan', '49 close passes of Europa']]),
  probe('lucy', 'Lucy', 'Touring the Trojan asteroids that share Jupiter\'s orbit', '16 Oct 2021', 'lucy', 16, [
    ['Asteroids', 'Dinkinesh and its moon Selam (Nov 2023), Donaldjohanson (Apr 2025)'], ['Next', 'Six Trojans, 2027–2033'], ['Flybys', 'Earth (2022, 2024)']]),
  probe('psyche', 'Psyche', 'Bound for 16 Psyche, a metal-rich asteroid', '13 Oct 2023', 'psyche', 25, [
    ['Flyby', 'Mars, May 2026'], ['Arrival', '16 Psyche, 2029'], ['Engines', 'Solar-electric Hall thrusters']]),
  // Round three: Mars and Moon orbiters, small-body missions, the Sun, telescopes trailing Earth
  probe('mro', 'MRO', 'Mars Reconnaissance Orbiter: sharp eyes on Mars since 2006', '12 Aug 2005', 'mro', 13.6, [
    ['Arrived', '10 Mar 2006'], ['Camera', 'HiRISE, sees objects under 1 m across'], ['Role', 'Relay for the rovers on the ground']]),
  probe('maven', 'MAVEN', 'Studying how Mars lost its atmosphere', '18 Nov 2013', 'maven', 11.4, [['Arrived', '22 Sep 2014'], ['Found', 'The solar wind strips Mars\'s upper air away']]),
  probe('odyssey', 'Mars Odyssey', 'The longest-working spacecraft at Mars', '7 Apr 2001', 'odyssey', 5.8, [['Arrived', '24 Oct 2001'], ['Found', 'Water ice just under the surface']]),
  probe('marsexpress', 'Mars Express', 'ESA\'s first mission to another planet', '2 Jun 2003', 'marsexpress', 42, [['Arrived', '25 Dec 2003'], ['Found', 'Methane in the air, water ice buried at the south pole']]),
  probe('lro', 'LRO', 'Lunar Reconnaissance Orbiter, mapping the Moon since 2009', '18 Jun 2009', 'lro-detail', 4.3, [
    ['Orbit', 'Polar, about 50 km up at first'], ['Saw', 'The Apollo landing sites, with their tracks']]),
  probe('messenger', 'MESSENGER', 'First spacecraft to orbit Mercury', '3 Aug 2004', 'messenger', 6.1, [
    ['Flybys', 'Earth, Venus twice, Mercury three times'], ['Orbit', 'Mercury, 18 Mar 2011 – 30 Apr 2015'], ['Found', 'Water ice in Mercury\'s polar craters'], ['End', 'Crashed into Mercury, 30 Apr 2015']]),
  probe('dawn', 'Dawn', 'First to orbit two worlds beyond Earth: Vesta and Ceres', '27 Sep 2007', 'dawn', 19.7, [
    ['Engines', 'Ion thrusters'], ['Vesta', 'Jul 2011 – Sep 2012'], ['Ceres', 'From Mar 2015; out of fuel 31 Oct 2018, still circling it']]),
  probe('near', 'NEAR Shoemaker', 'First to orbit an asteroid, and to land on one', '17 Feb 1996', 'near', 4, [
    ['Flyby', 'Asteroid Mathilde, 27 Jun 1997'], ['Eros', 'In orbit from 14 Feb 2000'], ['End', 'Landed on Eros, 12 Feb 2001']]),
  probe('stardust', 'Stardust', 'Caught dust from comet Wild 2 and brought it home', '7 Feb 1999', 'stardust', 5, [
    ['Comet', 'Wild 2, 2 Jan 2004'], ['Sample', 'Capsule landed in Utah, 15 Jan 2006'], ['Next', 'Revisited comet Tempel 1, 15 Feb 2011'], ['End', '24 Mar 2011']]),
  probe('deepimpact', 'Deep Impact', 'Fired an impactor into comet Tempel 1', '12 Jan 2005', 'deepimpact', 7.5, [
    ['Impact', '4 Jul 2005'], ['Then', 'As EPOXI: comet Hartley 2, 4 Nov 2010'], ['End', 'Contact lost, Aug 2013']]),
  probe('osirisrex', 'OSIRIS-REx', 'Brought a sample of asteroid Bennu to Earth', '8 Sep 2016', 'osirisrex', 6.2, [
    ['Bennu', 'Dec 2018 – May 2021; touched down 20 Oct 2020'], ['Sample', 'Capsule landed in Utah, 24 Sep 2023 (121.6 g)'], ['Next', 'As OSIRIS-APEX: Apophis, 2029']]),
  probe('hayabusa2', 'Hayabusa2', 'Brought samples of asteroid Ryugu to Earth (JAXA)', '3 Dec 2014', 'hayabusa2', 6, [
    ['Ryugu', 'Jun 2018 – Nov 2019, two touchdowns'], ['Sample', 'Capsule landed in Australia, 6 Dec 2020 (5.4 g)'], ['Next', 'Asteroid 1998 KY26, 2031']]),
  probe('dart', 'DART', 'Crashed into the moonlet Dimorphos to test planetary defence', '24 Nov 2021', 'dart', 19, [
    ['Impact', '26 Sep 2022, at 6.1 km/s'], ['Result', 'Shortened Dimorphos\'s orbit by 33 minutes']]),
  probe('ulysses', 'Ulysses', 'First to fly over the Sun\'s poles (ESA/NASA)', '6 Oct 1990', 'ulysses', 5.6, [
    ['Flyby', 'Jupiter, 8 Feb 1992, to swing out of the planets\' plane'], ['Orbit', 'Over both solar poles, three times'], ['End', '30 Jun 2009']]),
  probe('solarorbiter', 'Solar Orbiter', 'First pictures of the Sun\'s poles (ESA/NASA)', '10 Feb 2020', 'solarorbiter', 14, [
    ['Orbit', 'Down to 0.28 AU, tilting higher with each Venus flyby'], ['Found', '"Campfires": tiny flares all over the Sun']]),
  probe('keplertel', 'Kepler', 'Found thousands of planets by watching stars dim', '7 Mar 2009', 'kepler', 4.7, [
    ['Orbit', 'Around the Sun, trailing Earth'], ['Found', 'Over 2,600 confirmed exoplanets'], ['Retired', '15 Nov 2018']], 'Space telescope'),
  probe('spitzer', 'Spitzer', 'NASA\'s infrared Great Observatory', '25 Aug 2003', 'spitzer', 4.5, [
    ['Orbit', 'Around the Sun, trailing Earth'], ['Found', 'Helped find TRAPPIST-1\'s seven planets'], ['Retired', '30 Jan 2020']], 'Space telescope'),
]

function scope(id: string, name: string, norad: number, desc: string, band: string, year: string, radius: number, facts: [string, string][]): Body {
  const b = sat(id, name, norad, desc, [['Observes', band], ...facts, ['Launched', year]])
  b.facts[0] = ['Type', 'Space telescope']
  return { ...b, radius, ...(MODELS[id] && { model: { url: `models/${id}.glb`, size: MODELS[id] } }) }
}
/** A telescope near L2: its position comes from a JPL Horizons table (scripts/l2_data.py), not a TLE. */
function l2(id: string, name: string, desc: string, band: string, launched: string, radius: number, facts: [string, string][]): Body {
  return { id, name, kind: 'satellite', parent: 'earth', radius, eph: id, ...(MODELS[id] && { model: { url: `models/${id}.glb`, size: MODELS[id] } }), desc, facts: [['Type', 'Space telescope'], ['Observes', band], ['Where', 'Around Sun–Earth L2, 1.5 million km out'], ...facts, ['Launched', launched]] }
}

/** A probe on its way out of the Solar System; model: file in models/ and length in m ('' for none). */
function probe(id: string, name: string, desc: string, launched: string, model: string, size: number, facts: [string, string][], type = 'Space probe'): Body {
  return { id, name, kind: 'satellite', radius: model ? size / 2000 : size, probe: id, ...(model && { model: { url: `models/${model}.glb`, size, rot: PROBE_ROT[model] } }), desc, facts: [['Type', type], ...facts, ['Launched', launched]] }
}

function sat(id: string, name: string, norad: number, desc: string, facts: [string, string][]): Body {
  return { id, name, kind: 'satellite', parent: 'earth', radius: 0.05, norad, desc, facts: [['Type', 'Artificial satellite'], ['NORAD ID', String(norad)], ...facts] }
}

function moon(id: string, name: string, parent: string, radius: number, a: number, P: number, L0: number, tint: [number, number, number]): Body {
  const p = parent[0].toUpperCase() + parent.slice(1)
  const real = REAL_MAPS.has(id)
  return {
    id, name, kind: 'moon', parent, radius, tex: real ? `moons/${id}.webp` : 'moons/neutral.webp', tint: real && !['phobos', 'deimos', 'umbriel'].includes(id) ? undefined : tint, airless: true, moon: { a, P, L0 },
    desc: `Moon of ${p}`,
    facts: [['Type', 'Natural satellite'], ['Parent', p], ['Radius', `${radius.toLocaleString('en')} km`], ['Orbit radius', `${a.toLocaleString('en')} km`], ['Orbital period', `${Math.abs(P).toFixed(2)} d${P < 0 ? ' (retrograde)' : ''}`], ['Rotation', 'Tidally locked']],
  }
}

function asteroid(id: string, name: string, radius: number, small: SmallEl, desc: string): Body[] {
  const a = small[0] / (1 - small[1])
  return [{
    id, name, kind: 'asteroid', radius, tex: id === 'vesta' ? 'moons/vesta.webp' : '2k_moon.webp', tint: id === 'vesta' ? undefined : [0.62, 0.6, 0.58], airless: true, small, desc,
    facts: [['Type', desc.split(' · ')[0]], ['Diameter', radius >= 1 ? `${(radius * 2).toFixed(0)} km` : `${(radius * 2000).toFixed(0)} m`], ['Semi-major axis', `${a.toFixed(3)} AU`], ['Eccentricity', small[1].toFixed(3)], ['Inclination', `${small[2].toFixed(2)}°`], ['Period', `${Math.pow(a, 1.5).toFixed(2)} yr`]],
  }]
}

function comet(id: string, name: string, radius: number, small: SmallEl, desc: string): Body[] {
  const a = small[0] / (1 - small[1])
  const peri = new Date((small[5] - 2440587.5) * 86400000).toISOString().slice(0, 10)
  return [{
    id, name, kind: 'comet', radius, small, desc,
    facts: [['Type', 'Comet'], ['Nucleus', `~${(radius * 2).toFixed(0)} km`], ['Perihelion', `${small[0].toFixed(3)} AU`], ['Eccentricity', small[1].toFixed(4)], ['Inclination', `${small[2].toFixed(1)}°`], ['Period', a < 1000 ? `${Math.pow(a, 1.5).toFixed(1)} yr` : 'thousands of yr'], ['Last perihelion', peri]],
  }]
}
