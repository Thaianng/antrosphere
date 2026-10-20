// Hand-picked objects beyond the Solar System (J2000 RA/Dec in degrees, distances in light years).
type About = { text: string; traits: string[] }
type RGB = [number, number, number]

/** disk: how bright its accretion flow is today, 1 = a bright disk, 0 = dormant. */
export interface BlackHoleDef { id: string; name: string; ra: number; dec: number; ly: number; mass: number; disk: number; desc: string; companion?: { K: number; R: number; au: number }; host?: string; about: About } // host: the galaxy it sits in, if not ours
export const BLACK_HOLES: BlackHoleDef[] = [
  {
    id: 'sgra', name: 'Sagittarius A*', ra: 266.41683, dec: -29.00781, ly: 26670, mass: 4.3e6, disk: 0.12, desc: 'Supermassive black hole · centre of the Milky Way',
    about: {
      text: 'The supermassive black hole at the heart of our galaxy, 4.3 million times the mass of the Sun. Stars racing around it on tight orbits revealed its mass, work that won the 2020 Nobel Prize in Physics. In 2022 the Event Horizon Telescope released the first image of its shadow.',
      traits: ['Event horizon ~24 million km across, smaller than Mercury’s orbit', 'Star S2 orbits it every 16 years at up to 2.5% of light speed', 'Imaged by the Event Horizon Telescope (2022)', 'Quiet today: it swallows very little gas'],
    },
  },
  {
    id: 'gaiabh1', name: 'Gaia BH1', ra: 262.1712, dec: -0.581, ly: 1560, mass: 9.62, disk: 0, desc: 'Dormant black hole · closest known', companion: { K: 5850, R: 1, au: 1.4 },
    about: {
      text: 'The nearest known black hole, found in 2022 by the wobble it gives a Sun-like star in the Gaia data. It is dormant: with no gas falling in, it gives off no X-rays and is only visible through gravity.',
      traits: ['About 9.6 solar masses', 'Companion is a Sun-like star on a 186-day orbit', 'Discovered with ESA’s Gaia astrometry'],
    },
  },
  {
    id: 'gaiabh2', name: 'Gaia BH2', ra: 207.5693, dec: -59.2396, ly: 3800, mass: 8.94, disk: 0, desc: 'Dormant black hole · red giant companion', companion: { K: 4600, R: 7.8, au: 4.96 },
    about: {
      text: 'A quiet black hole orbited by a red giant star every 3.5 years, found in Gaia data in 2023. Like Gaia BH1, it reveals itself only through the motion of its companion.',
      traits: ['About 8.9 solar masses', 'Widest orbit of any known black-hole binary at discovery', 'Lies in the constellation Centaurus'],
    },
  },
  {
    id: 'gaiabh3', name: 'Gaia BH3', ra: 294.9988, dec: 14.9317, ly: 1926, mass: 32.7, disk: 0, desc: 'Most massive stellar black hole in the Milky Way', companion: { K: 5200, R: 5, au: 16 },
    about: {
      text: 'At 33 times the Sun’s mass, the heaviest stellar black hole known in our galaxy, spotted in 2024 while checking Gaia data. Its companion is an ancient, metal-poor star, a clue that such heavy black holes form from primitive stars.',
      traits: ['About 33 solar masses', 'Companion orbits every 11.6 years', 'Found in pre-release Gaia DR4 data'],
    },
  },
  {
    id: 'cygx1', name: 'Cygnus X-1', ra: 299.5903, dec: 35.2016, ly: 7200, mass: 21.2, disk: 1, desc: 'First black hole ever identified · X-ray binary', companion: { K: 31000, R: 20, au: 0.2 },
    about: {
      text: 'The first object widely accepted as a black hole, discovered as a bright X-ray source in 1964. It pulls gas off a blue supergiant companion into a scorching accretion disk. Stephen Hawking famously bet it was not a black hole, and lost.',
      traits: ['About 21 solar masses', 'Companion: blue supergiant HDE 226868', 'Orbit of 5.6 days', 'Subject of the 1974 Hawking–Thorne bet'],
    },
  },
  {
    id: 'v404cyg', name: 'V404 Cygni', ra: 306.0159, dec: 33.8672, ly: 7800, mass: 9, disk: 0.3, desc: 'Outbursting X-ray binary',
    about: {
      text: 'A black hole that flares violently every few decades as gas from its companion floods its disk. Its 2015 outburst briefly made it the brightest X-ray source in the sky.',
      traits: ['Outbursts in 1938, 1989 and 2015', 'Its jets wobble because the disk is tilted', 'About 9 solar masses'],
    },
  },
  {
    id: 'a0620', name: 'A0620-00', ra: 95.6854, dec: -0.3457, ly: 3300, mass: 6.6, disk: 0.2, desc: 'X-ray nova in Monoceros',
    about: {
      text: 'An X-ray nova that flared in 1975, then one of the closest known black holes. Between outbursts its orange dwarf companion slowly feeds a faint disk.',
      traits: ['About 6.6 solar masses', 'Orbit of 7.8 hours', 'Also known as V616 Monocerotis'],
    },
  },
  // Holes seen tearing stars apart, at the centres of the galaxies below (masses are estimates, good to a factor of ~3)
  {
    id: 'asassn14li-bh', name: 'ASASSN-14li black hole', ra: 192.0635, dec: 17.774, ly: 290e6, mass: 1e6, disk: 0, host: 'asassn14li', desc: 'Supermassive black hole · tore a star apart in 2014',
    about: { text: 'The black hole at the heart of galaxy PGC 43234, about a million times the Sun’s mass. Lighter holes tear stars apart farther out and swallow the debris sooner.', traits: ['Mass ~1 million M☉ (estimate)', 'Flare seen in X-rays, radio and visible light'] },
  },
  {
    id: 'at2019dsg-bh', name: 'AT2019dsg black hole', ra: 314.2624, dec: 14.2044, ly: 750e6, mass: 5e6, disk: 0, host: 'at2019dsg', desc: 'Supermassive black hole · tore a star apart in 2019',
    about: { text: 'A black hole of about five million solar masses that shredded a star in 2019, possibly sending a high-energy neutrino our way.', traits: ['Mass ~5 million M☉ (estimate)', 'Neutrino IceCube-191001A may come from here'] },
  },
  {
    id: 'swj1644-bh', name: 'Swift J1644+57 black hole', ra: 251.2081, dec: 57.5832, ly: 3.9e9, mass: 3e6, disk: 0, host: 'swj1644', desc: 'Supermassive black hole · launched a jet at Earth in 2011',
    about: { text: 'A black hole of a few million solar masses that tore a star apart and launched a jet at nearly light speed, pointed almost straight at Earth.', traits: ['Mass ~1–10 million M☉ (estimate)', 'The first tidal disruption seen with a jet'] },
  },
  // Central black holes of the other galaxies drawn here
  {
    id: 'm31bh', name: 'M31*', ra: 10.6847, dec: 41.269, ly: 2537000, mass: 1.4e8, disk: 0, host: 'm31', desc: 'Supermassive black hole · centre of Andromeda',
    about: { text: 'The black hole at the centre of Andromeda, about 30 times heavier than our Sagittarius A*, measured from the stars whirling around it. It is quiet today, circled by a strange double nucleus: a disk of old stars on elongated orbits, plus a small cluster of young blue ones.', traits: ['Mass ~140 million M☉', 'Andromeda’s nucleus looks double: an eccentric disk of stars', 'Will merge with Sagittarius A* after the two galaxies collide'] },
  },
  {
    id: 'm87bh', name: 'M87*', ra: 187.7059, dec: 12.3911, ly: 53.5e6, mass: 6.5e9, disk: 1, host: 'm87', desc: 'Supermassive black hole · the first ever imaged (2019)',
    about: { text: 'One of the heaviest black holes known, at the heart of the giant elliptical M87. In April 2019 the Event Horizon Telescope, radio dishes across the Earth working as one, showed its shadow: a dark disk inside a ring of glowing gas. It also drives a jet 5,000 light years long.', traits: ['Mass ~6.5 billion M☉', 'Event horizon ~4 times wider than Neptune’s orbit', 'Jet seen by Heber Curtis in 1918, long before anyone knew what it was'] },
  },
  {
    id: 'ngc4993bh', name: 'NGC 4993 black hole', ra: 197.4488, dec: -23.3839, ly: 130e6, mass: 1e8, disk: 0, host: 'ngc4993', desc: 'Supermassive black hole · centre of NGC 4993',
    about: { text: 'The central black hole of NGC 4993, weighed only indirectly from how fast the stars in the galaxy’s core move. The neutron stars of GW170817 merged far from it, about 6,000 light years out.', traits: ['Mass ~100 million M☉ (estimate, uncertain by ~3×)', 'Feeds only weakly: a faint active nucleus'] },
  },
]

export interface NebulaDef { id: string; name: string; ra: number; dec: number; ly: number; size: number; a: RGB; b: RGB; ring?: boolean; kind: string; desc: string; about: About }
export const NEBULAE: NebulaDef[] = [
  { id: 'm42', name: 'Orion Nebula', ra: 83.822, dec: -5.391, ly: 1344, size: 24, a: [1, 0.42, 0.55], b: [0.3, 0.6, 0.95], kind: 'Nebula', desc: 'M42 · stellar nursery',
    about: { text: 'The nearest large star-forming region, visible to the naked eye as the fuzzy middle "star" of Orion’s sword. Young, hot stars of the Trapezium cluster light up the gas around them.', traits: ['About 2,000 young stars', 'Protoplanetary disks seen by Hubble', 'Visible to the naked eye'] } },
  { id: 'm1', name: 'Crab Nebula', ra: 83.633, dec: 22.0145, ly: 6500, size: 11, a: [0.55, 0.8, 1], b: [1, 0.45, 0.3], kind: 'Supernova remnant', desc: 'M1 · remnant of the 1054 supernova',
    about: { text: 'The expanding wreck of a star whose explosion was recorded by Chinese astronomers in 1054, bright enough to see in daylight for weeks. A pulsar at its centre spins 30 times a second.', traits: ['Supernova seen in 1054 AD', 'Crab Pulsar: a neutron star spinning 30×/s', 'Expanding at ~1,500 km/s'] } },
  { id: 'm16', name: 'Eagle Nebula', ra: 274.7, dec: -13.807, ly: 5700, size: 70, a: [1, 0.75, 0.45], b: [0.3, 0.55, 0.9], kind: 'Nebula', desc: 'M16 · Pillars of Creation',
    about: { text: 'Home of the Pillars of Creation, towering columns of gas and dust where new stars are forming, made famous by Hubble in 1995 and re-imaged by JWST in 2022. Explore the four pillars in 3D, based on NASA/STScI geometry; gas, colors and lighting are illustrative.', traits: ['Tallest modeled pillar ~3 ly', 'Young open cluster NGC 6611', 'Imaged by Hubble and JWST'] } },
  { id: 'carina', name: 'Carina Nebula', ra: 161.265, dec: -59.867, ly: 8500, size: 230, a: [1, 0.55, 0.35], b: [0.4, 0.3, 0.85], kind: 'Nebula', desc: 'NGC 3372 · home of Eta Carinae',
    about: { text: 'One of the largest and brightest nebulae in our sky, four times bigger than the Orion Nebula. It holds Eta Carinae, an unstable giant star that may soon explode.', traits: ['Contains Eta Carinae (~100 solar masses)', 'JWST’s "Cosmic Cliffs" image (2022)', 'Visible from the southern hemisphere'] } },
  { id: 'm57', name: 'Ring Nebula', ra: 283.396, dec: 33.029, ly: 2570, size: 1.3, a: [0.4, 0.9, 0.8], b: [1, 0.4, 0.3], ring: true, kind: 'Planetary nebula', desc: 'M57 · a dying Sun-like star',
    about: { text: 'The glowing shell cast off by a dying star, now a white dwarf at its centre. Our Sun will end its life in a similar way in about 5 billion years.', traits: ['White dwarf at the centre', 'About 4,000 years old', 'Classic target for small telescopes'] } },
  { id: 'helix', name: 'Helix Nebula', ra: 337.411, dec: -20.837, ly: 655, size: 2.9, a: [0.35, 0.8, 1], b: [1, 0.35, 0.3], ring: true, kind: 'Planetary nebula', desc: 'NGC 7293 · "Eye of God"',
    about: { text: 'One of the closest planetary nebulae, nicknamed the Eye of God. Thousands of comet-shaped knots of gas line its inner edge.', traits: ['Among the nearest planetary nebulae', 'Covers half the width of the full Moon in our sky'] } },
  { id: 'm8', name: 'Lagoon Nebula', ra: 270.925, dec: -24.38, ly: 4100, size: 110, a: [1, 0.4, 0.55], b: [0.5, 0.5, 0.95], kind: 'Nebula', desc: 'M8 · star-forming cloud in Sagittarius',
    about: { text: 'A giant cloud of glowing hydrogen crossed by a dark dust lane, visible to the naked eye from dark sites toward the centre of the Milky Way.', traits: ['Hosts the young cluster NGC 6530', 'Contains the Hourglass Nebula', 'Naked-eye from dark skies'] } },
  { id: 'm17', name: 'Omega Nebula', ra: 275.196, dec: -16.171, ly: 5500, size: 40, a: [1, 0.5, 0.3], b: [0.3, 0.7, 0.95], kind: 'Nebula', desc: 'M17 · the Swan Nebula, in Sagittarius',
    about: { text: 'One of the brightest star-forming clouds in the sky, shaped like a swan or a check mark. Hubble’s close-up shows glowing gas carved into waves by the light and winds of young, hot stars.', traits: ['Also called the Swan, Horseshoe or Checkmark Nebula', 'About 800 solar masses of stars being born', 'Neighbour of the Eagle Nebula'] } },
  { id: 'm24', name: 'Sagittarius Star Cloud', ra: 274.25, dec: -18.55, ly: 10000, size: 600, a: [1, 0.85, 0.6], b: [0.65, 0.75, 1], kind: 'Star cloud', desc: 'M24 · a window onto a spiral arm, toward the galaxy’s centre',
    about: { text: 'Not a cluster but a gap in the dust: through it we see deep into the Sagittarius–Carina arm, so many stars that they merge into a glowing cloud crossed by dark lanes.', traits: ['About 600 light years deep', 'Easy to see with the naked eye from dark sites', 'Dark nebulae Barnard 92 and 93 in front of it'] } },
  { id: 'm54', name: 'M54', ra: 283.764, dec: -30.48, ly: 87400, size: 150, a: [1, 0.9, 0.75], b: [1, 0.9, 0.75], kind: 'Globular cluster', desc: 'Globular cluster · heart of the Sagittarius Dwarf galaxy',
    about: { text: 'A ball of hundreds of thousands of ancient stars. It looks like one of the Milky Way’s own globular clusters, but it belongs to the Sagittarius Dwarf, a small galaxy the Milky Way is swallowing: it may be that galaxy’s core.', traits: ['First globular found outside our galaxy (1994)', 'About 87,000 light years away', 'May hold a black hole of ~9,400 solar masses'] } },
  { id: 'm45', name: 'Pleiades', ra: 56.75, dec: 24.117, ly: 444, size: 14, a: [0.5, 0.7, 1], b: [0.3, 0.42, 0.95], kind: 'Star cluster', desc: 'M45 · Seven Sisters',
    about: { text: 'The most famous star cluster in the sky: hot blue stars about 100 million years old, drifting through a dust cloud that reflects their light as a blue haze.', traits: ['Over 1,000 member stars', 'About 100 million years old', 'Known as Subaru in Japan'] } },
]

// Remnants of the historic supernovae (the explosions can be replayed from the sky calendar).
NEBULAE.push(
  { id: 'sn1006', name: 'SN 1006', ra: 225.7, dec: -41.95, ly: 7200, size: 60, a: [0.55, 0.75, 1], b: [1, 0.5, 0.4], ring: true, kind: 'Supernova remnant', desc: 'Remnant of the brightest supernova on record',
    about: { text: 'The expanding shell of a white dwarf that exploded in the year 1006, the brightest star in recorded history. Today it is a faint ring, bright in X-rays, about 60 light years across.', traits: ['Seen in 1006 at magnitude ~−7.5', 'Type Ia: a white dwarf blown apart', 'Shock waves still racing out at ~5,000 km/s'] } },
  { id: 'tycho', name: 'Tycho (SN 1572)', ra: 6.3208, dec: 64.1436, ly: 8000, size: 20, a: [1, 0.6, 0.35], b: [0.4, 0.65, 1], ring: true, kind: 'Supernova remnant', desc: 'Remnant of the 1572 supernova',
    about: { text: 'All that remains of the "new star" Tycho Brahe watched in 1572: a hot shell of gas about 20 light years across, glowing in X-rays. The explosion was a white dwarf blowing apart.', traits: ['Seen in November 1572 at magnitude −4', 'Tycho’s measurements showed it lay far beyond the Moon', 'Type Ia supernova'] } },
  { id: 'kepler', name: 'Kepler (SN 1604)', ra: 262.675, dec: -21.487, ly: 16000, size: 17, a: [1, 0.55, 0.4], b: [0.45, 0.65, 1], ring: true, kind: 'Supernova remnant', desc: 'Remnant of the 1604 supernova',
    about: { text: 'The remnant of the supernova Johannes Kepler followed in 1604, the most recent one in our galaxy that anyone saw with the naked eye.', traits: ['Seen in October 1604 at magnitude −2.5', 'About 17 light years across', 'Type Ia supernova'] } },
  { id: 'sn1987a', name: 'SN 1987A', ra: 83.8667, dec: -69.2697, ly: 168000, size: 1.4, a: [1, 0.6, 0.5], b: [0.5, 0.7, 1], ring: true, kind: 'Supernova remnant', desc: 'Supernova of 1987 in the Large Magellanic Cloud',
    about: { text: 'A blue supergiant that collapsed and exploded in February 1987 in the Large Magellanic Cloud, the nearest supernova seen since 1604. A ring of gas it shed thousands of years earlier now glows where the blast hits it.', traits: ['Neutrinos detected hours before the light', 'Progenitor: the blue supergiant Sanduleak −69 202', 'JWST found signs of the neutron star left behind (2024)'] } },
)

/** A spiral's look (drawn as a disk when incl is set): its arms [angle, weight], how tightly they wind (pitch, degrees), the bulge as
 *  a share of the radius; lengths scale with size. Defaults are Andromeda's. */
export interface SpiralLook { seed: number; n: number; pitch: number; bulge: number; arms: [number, number][] }
export interface GalaxyDef { id: string; name: string; ra: number; dec: number; ly: number; size: number; desc: string; incl?: number; pa?: number; spiral?: Partial<SpiralLook>; about: About }
export const GALAXIES: GalaxyDef[] = [
  { id: 'lmc', name: 'Large Magellanic Cloud', ra: 80.894, dec: -69.756, ly: 163000, size: 14000, desc: 'Satellite galaxy of the Milky Way',
    about: { text: 'The biggest satellite galaxy of the Milky Way, easily seen from the southern hemisphere. It holds the Tarantula Nebula, the most active star-forming region in the Local Group.', traits: ['About 10% of the Milky Way’s mass', 'Supernova 1987A exploded here', 'Home of the Tarantula Nebula'] } },
  { id: 'smc', name: 'Small Magellanic Cloud', ra: 13.187, dec: -72.829, ly: 200000, size: 7000, desc: 'Dwarf irregular galaxy',
    about: { text: 'A dwarf galaxy being slowly torn apart by the Milky Way and the Large Magellanic Cloud. Gas stripped from both clouds forms the Magellanic Stream.', traits: ['Visible to the naked eye in the south', 'Its Cepheid stars set the first cosmic distance scale'] } },
  { id: 'm31', name: 'Andromeda Galaxy', ra: 10.6847, dec: 41.269, ly: 2537000, size: 70000, incl: 77, pa: 38, desc: 'M31 · nearest large spiral galaxy',
    about: { text: 'The nearest large galaxy and the most distant object visible to the naked eye. Andromeda and the Milky Way are falling toward each other and will merge in roughly 4–5 billion years.', traits: ['About 1 trillion stars', 'Approaching at ~110 km/s', 'Edwin Hubble used it to prove other galaxies exist (1925)'] } },
  { id: 'm33', name: 'Triangulum Galaxy', ra: 23.4621, dec: 30.6602, ly: 2730000, size: 30000, incl: 55, pa: 23, desc: 'M33 · third-largest galaxy of the Local Group',
    spiral: { seed: 33, n: 55000, pitch: 24, bulge: 0.03, arms: [[0, 1], [Math.PI, 0.9], [Math.PI / 3, 0.35], [(4 * Math.PI) / 3, 0.35], [(2 * Math.PI) / 3, 0.25]] },
    about: { text: 'A small spiral in Triangulum, after Andromeda and the Milky Way the third-largest member of the Local Group. Under a very dark sky, sharp eyes can just see it, which makes it one of the most distant things visible without a telescope. Its loose, patchy arms are full of young stars.', traits: ['About 40 billion stars, a tenth as many as the Milky Way', 'Holds NGC 604, one of the largest star-forming nebulae known, ~1,500 ly across', 'Perhaps a satellite of Andromeda, perhaps only now falling in'] } },
  { id: 'm101', name: 'Pinwheel Galaxy', ra: 210.8025, dec: 54.3492, ly: 20900000, size: 85000, incl: 18, pa: 39, desc: 'M101 · face-on spiral in Ursa Major',
    spiral: { seed: 101, n: 140000, pitch: 26, bulge: 0.05, arms: [[0, 1], [2.7, 0.8], [1.4, 0.5], [4.3, 0.6], [5.4, 0.3]] },
    about: { text: 'A grand spiral seen almost face-on, near the handle of the Big Dipper, about 70% wider than the Milky Way. Its arms are lopsided, pulled by close encounters with its smaller neighbours, and lit by thousands of star-forming regions.', traits: ['Two recent supernovae: SN 2011fe (Type Ia, 2011) and SN 2023ixf (found by an amateur, 2023)', 'About 170,000 ly across', 'Some 3,000 bright star-forming regions'] } },
  // Galaxies where a star was seen being torn apart by the central black hole (tidal disruption events).
  { id: 'asassn14li', name: 'ASASSN-14li', ra: 192.0635, dec: 17.774, ly: 290e6, size: 6000, desc: 'Galaxy PGC 43234 · black hole tore a star apart in 2014',
    about: { text: 'A small galaxy whose central black hole, about a million times the Sun’s mass, shredded a passing star in 2014. Found by ASAS-SN, a network of small robotic telescopes, it is one of the best-studied tidal disruption events: X-ray, radio and optical telescopes followed it for years.', traits: ['Nearest tidal disruption event of its decade', 'Its X-rays pulse every 131 seconds, possibly matter circling at the event horizon', 'A radio outflow was launched at ~12,000 km/s'] } },
  { id: 'at2019dsg', name: 'AT2019dsg', ra: 314.2624, dec: 14.2044, ly: 750e6, size: 15000, desc: 'Galaxy 2MASX J20570298+1412165 · star torn apart in 2019',
    about: { text: 'In April 2019 the Zwicky Transient Facility caught a star being torn apart by a black hole of several million solar masses. Half a year later the IceCube detector at the South Pole caught a high-energy neutrino from its direction, the first hint that these events can accelerate particles to extreme energies.', traits: ['Linked to neutrino IceCube-191001A', 'Neutrino arrived ~5 months after the flare peaked', 'Radio emission lasted more than a year'] } },
  { id: 'swj1644', name: 'Swift J1644+57', ra: 251.2081, dec: 57.5832, ly: 3.9e9, size: 4000, desc: 'Dwarf galaxy · a black hole’s jet aimed at Earth, 2011',
    about: { text: 'On 28 March 2011 NASA’s Swift satellite saw a gamma-ray and X-ray source that kept flaring for months instead of fading in minutes like a gamma-ray burst. A black hole had torn apart a star and launched a jet at nearly the speed of light, pointed almost straight at us, which made it ~10,000 times brighter in X-rays.', traits: ['Light left it ~3.9 billion years ago', 'First tidal disruption seen with a relativistic jet', 'X-rays stayed bright for ~500 days, then switched off'] } },
  { id: 'm87', name: 'M87', ra: 187.7059, dec: 12.3911, ly: 53.5e6, size: 60000, desc: 'Giant elliptical galaxy · heart of the Virgo Cluster',
    about: { text: 'A giant elliptical galaxy at the centre of the Virgo Cluster, with several trillion stars and some 12,000 globular clusters (the Milky Way has ~150). Its central black hole, M87*, was the first ever photographed.', traits: ['One of the most massive galaxies nearby', '~12,000 globular clusters', 'Home of M87*, imaged in 2019'] } },
  // Where two neutron stars merged: the first gravitational waves also seen as light (2017).
  { id: 'ngc4993', name: 'NGC 4993', ra: 197.4488, dec: -23.3839, ly: 130e6, size: 30000, desc: 'Galaxy · two neutron stars merged here (GW170817)',
    about: { text: 'An ageing lenticular galaxy in Hydra. On 17 August 2017, LIGO and Virgo heard two neutron stars spiral together; 1.7 seconds later the Fermi satellite caught a short gamma-ray burst, and within 11 hours telescopes found a new point of light in this galaxy: a kilonova, the glow of freshly made heavy elements. About 70 observatories followed it, on every wavelength.', traits: ['First event seen in both gravitational waves and light', 'Forged several Earth masses of gold and platinum', 'Proved gravitational waves travel at the speed of light, to 1 part in 10¹⁵'] } },
]

/** Large-scale structure among the 2MASS galaxies: distances from redshift (H0 = 70, as the galaxy dots), R = rough radius in ly. */
export interface StructureDef { id: string; name: string; type: string; ra: number; dec: number; ly: number; R: number; desc: string; about: { text: string; traits: string[] } }
export const STRUCTURES: StructureDef[] = [
  { id: 'virgo', name: 'Virgo Cluster', type: 'Galaxy cluster', ra: 187.7, dec: 12.4, ly: 54e6, R: 7e6, desc: 'Nearest big cluster · ~1,500 galaxies',
    about: { text: 'The nearest large galaxy cluster, some 1,300 to 2,000 galaxies around the giant elliptical M87, whose black hole was the first ever imaged (2019). Its pull slows the Local Group’s escape from it; we are on its outskirts.', traits: ['Centre: M87 and its 6.5-billion-solar-mass black hole', 'Heart of the Virgo Supercluster, our local neighbourhood', 'Seen in the constellations Virgo and Coma Berenices'] } },
  { id: 'fornax', name: 'Fornax Cluster', type: 'Galaxy cluster', ra: 54.6, dec: -35.45, ly: 62e6, R: 2e6, desc: 'Compact southern cluster',
    about: { text: 'The second-richest cluster within 100 million light years, small and tightly packed, around the elliptical NGC 1399. Also home to NGC 1365, a showpiece barred spiral.', traits: ['About 60 large galaxies', 'Hot X-ray gas fills the space between them'] } },
  { id: 'hydra', name: 'Hydra Cluster', type: 'Galaxy cluster', ra: 159.2, dec: -27.5, ly: 176e6, R: 3e6, desc: 'Abell 1060 · part of the Hydra–Centaurus Supercluster',
    about: { text: 'Abell 1060, a cluster of over 150 galaxies in Hydra, one of the nearest rich clusters. With the Centaurus Cluster it forms the Hydra–Centaurus Supercluster, next door to our own.', traits: ['Around two giant ellipticals, NGC 3311 and NGC 3309'] } },
  { id: 'centaurus', name: 'Centaurus Cluster', type: 'Galaxy cluster', ra: 192.2, dec: -41.3, ly: 159e6, R: 3e6, desc: 'Abell 3526 · Hydra–Centaurus Supercluster',
    about: { text: 'A rich cluster of hundreds of galaxies around NGC 4696, itself made of two merging subclusters. Part of the Hydra–Centaurus Supercluster, in the direction of the Great Attractor.', traits: ['Two subclusters colliding', 'Its hot gas is unusually rich in heavy elements'] } },
  { id: 'norma', name: 'Norma Cluster', type: 'Galaxy cluster', ra: 243.9, dec: -60.9, ly: 227e6, R: 4e6, desc: 'Abell 3627 · at the Great Attractor',
    about: { text: 'A massive cluster sitting almost behind the Milky Way’s disk, so dust hides much of it. It lies near the centre of the Great Attractor, and was only recognised as one of the most massive clusters nearby in the 1990s.', traits: ['Behind the Milky Way’s plane: the "zone of avoidance"', 'Mass comparable to the Coma Cluster'] } },
  { id: 'greatattractor', name: 'Great Attractor', type: 'Gravitational focus', ra: 200.9, dec: -53.3, ly: 205e6, R: 3e7, desc: 'The heart of Laniakea, our supercluster',
    about: { text: 'In the 1980s astronomers found that our galaxy and thousands of others are drifting toward one region of the southern sky at hundreds of km/s. The cause, mostly hidden behind the Milky Way, is a huge concentration of mass: the Great Attractor, the gravitational centre of Laniakea, the supercluster of ~100,000 galaxies we belong to (2014).', traits: ['Pulls the Milky Way at ~600 km/s relative to the cosmic background', 'Laniakea means "immense heaven" in Hawaiian', 'Much of it lies behind the Milky Way’s dust'] } },
  { id: 'perseus', name: 'Perseus Cluster', type: 'Galaxy cluster', ra: 49.95, dec: 41.51, ly: 250e6, R: 6e6, desc: 'Abell 426 · the brightest cluster in X-rays',
    about: { text: 'Thousands of galaxies in a cloud of 50-million-degree gas, the brightest galaxy cluster in the X-ray sky. Pressure waves from the black hole in its central galaxy NGC 1275 ripple through that gas: a "sound" 57 octaves below middle C.', traits: ['Part of the Perseus–Pisces Supercluster', 'Its black hole "hums" a B-flat, 57 octaves below middle C'] } },
  { id: 'perseuspisces', name: 'Perseus–Pisces Supercluster', type: 'Supercluster', ra: 25, dec: 33, ly: 230e6, R: 1.2e8, desc: 'A filament of galaxies ~300 million ly long',
    about: { text: 'One of the two dominant structures nearby, a chain of clusters and galaxy walls stretching across the northern sky from Perseus to Pisces. Between it and Laniakea lies a nearly empty void.', traits: ['One of the largest structures within 300 million ly', 'Clearly visible in the 2MASS survey'] } },
  { id: 'coma', name: 'Coma Cluster', type: 'Galaxy cluster', ra: 194.95, dec: 27.98, ly: 323e6, R: 1e7, desc: 'Abell 1656 · over 1,000 galaxies',
    about: { text: 'A great ball of over 1,000 galaxies, mostly ellipticals. In 1933 Fritz Zwicky saw its galaxies moving far too fast for the mass of their stars to hold them together, and proposed unseen "dark matter": the first evidence for it.', traits: ['Where dark matter was first proposed (Zwicky, 1933)', 'Part of the CfA2 Great Wall'] } },
  { id: 'hercules', name: 'Hercules Supercluster', type: 'Supercluster', ra: 241.3, dec: 17.7, ly: 512e6, R: 5e7, desc: 'Abell 2151 and neighbours',
    about: { text: 'A group of clusters around the Hercules Cluster (Abell 2151), a young, lumpy cluster rich in spiral galaxies that are still falling in.', traits: ['Its central cluster is still assembling'] } },
  { id: 'shapley', name: 'Shapley Supercluster', type: 'Supercluster', ra: 201.9, dec: -31.5, ly: 676e6, R: 1e8, desc: 'The most massive structure within a billion ly',
    about: { text: 'Some 25 rich clusters, around 10 million billion solar masses in all: the largest concentration of matter in the nearby universe. Behind the Great Attractor in the same direction, it adds to our galaxy’s pull that way.', traits: ['First noticed by Harlow Shapley in 1930', 'Around 8,000 galaxies'] } },
  { id: 'bootes', name: 'Boötes Void', type: 'Void', ra: 218, dec: 46, ly: 700e6, R: 1.6e8, desc: 'A near-empty bubble ~330 million ly across',
    about: { text: 'A nearly empty sphere about 330 million light years across, found in 1981. A region that size should hold ~10,000 galaxies; only about 60 are known inside it.', traits: ['Called "the Great Nothing"', 'Had we lived at its centre, we would not have known other galaxies existed until the 1960s'] } },
]

/** Stars whose surfaces have been resolved by interferometers. cells: convection-cell frequency (a few = giant cells);
 *  flat: equatorial / polar radius of a fast rotator; incl: its pole's angle from our line of sight (degrees);
 *  gd: how much cooler the equator is than the poles (gravity darkening); spots: starspots seen. */
export interface StarSurface { cells?: number; flat?: number; incl?: number; gd?: number; spots?: boolean; by: string }
export const STAR_SURFACES: Record<string, StarSurface> = {
  betelgeuse: { cells: 2.5, by: 'VLT/SPHERE and ALMA, 2017–2019' }, // a handful of convection cells, each bigger than the Sun's orbit around it would be
  antares: { cells: 3, by: 'VLTI, 2017' },
  altair: { flat: 1.25, incl: 57, gd: 0.19, by: 'CHARA, 2007' }, // poles ~8,450 K, equator ~6,860 K
  vega: { flat: 1.21, incl: 5, gd: 0.22, by: 'CHARA, 2006' }, // seen almost pole-on
  regulus: { flat: 1.32, incl: 86, gd: 0.33, by: 'CHARA, 2005' }, // spins at ~96% of break-up, seen equator-on
  achernar: { flat: 1.35, incl: 60, gd: 0.3, by: 'VLTI, 2003–2014' }, // the flattest star known
  polaris: { spots: true, by: 'CHARA, 2024' },
}

/** White dwarfs: T in K, R and companion R in solar radii, M in solar masses, companion distance in AU. */
export interface WhiteDwarfDef { id: string; name: string; ra: number; dec: number; ly: number; T: number; R: number; M: number; desc: string; companion?: { name: string; T: number; R: number; au: number }; about: About }
export const WHITE_DWARFS: WhiteDwarfDef[] = [
  { id: 'siriusb', name: 'Sirius B', ra: 101.2872, dec: -16.7161, ly: 8.6, T: 25000, R: 0.0084, M: 1.02, desc: 'White dwarf · companion of Sirius', companion: { name: 'Sirius A', T: 9940, R: 1.71, au: 20 },
    about: { text: 'The nearest white dwarf: as massive as the Sun, squeezed into a ball smaller than Earth. It circles the brightest star in the sky every 50 years; Friedrich Bessel inferred it in 1844 from the wobble it gives Sirius, 18 years before anyone saw it.', traits: ['A teaspoon of it would weigh several tonnes', 'Once a star ~5 times the Sun’s mass', 'Surface ~25,000 K, far hotter than the Sun'] } },
  { id: 'procyonb', name: 'Procyon B', ra: 114.8255, dec: 5.225, ly: 11.5, T: 7740, R: 0.0123, M: 0.59, desc: 'White dwarf · companion of Procyon', companion: { name: 'Procyon A', T: 6530, R: 2.05, au: 15 },
    about: { text: 'A faint white dwarf orbiting Procyon, the bright star of Canis Minor, every 41 years. Like Sirius B, it was found first from its companion’s wobble.', traits: ['Cooler and older than Sirius B', 'Orbit of 40.8 years'] } },
  { id: 'eri40b', name: '40 Eridani B', ra: 63.8180, dec: -7.6529, ly: 16.3, T: 16500, R: 0.0136, M: 0.57, desc: 'White dwarf · the first ever recognised (1910)',
    about: { text: 'Part of a triple system with an orange dwarf and a red dwarf. In 1910 astronomers were puzzled that such a faint star was white-hot, the first sign that white dwarfs are tiny and incredibly dense.', traits: ['First white dwarf identified', 'Easy to spot in a small telescope', 'Home of Vulcan in Star Trek'] } },
  { id: 'vanmaanen', name: 'Van Maanen’s Star', ra: 12.2913, dec: 5.3887, ly: 14.1, T: 6220, R: 0.011, M: 0.68, desc: 'White dwarf · the nearest solitary one',
    about: { text: 'The nearest white dwarf without a companion. A 1917 spectrum of it showed heavy elements that should have sunk out of sight, a sign it is swallowing the rocky debris of its old planetary system; nobody realised this until a century later.', traits: ['Iron and calcium from shredded asteroids in its atmosphere', 'Cool, at about 6,000 K', 'A glimpse of the Solar System’s own far future'] } },
]

export const MILKY_WAY_ABOUT: About = {
  text: 'Our home galaxy: a barred spiral about 100,000 light years across holding 100–400 billion stars. The Sun sits in a small arm, the Orion Spur, about 26,700 light years from the centre, and takes around 230 million years to go once around it.',
  traits: ['Central bar ~27,000 ly long', 'Two major arms (Scutum–Centaurus, Perseus) and two minor ones', 'Supermassive black hole Sagittarius A* at the centre', 'Galaxy model here is illustrative: stars and nebulae are placed from real data'],
}

/** Well-known exoplanet systems: always labelled when nearby, and listed first in search. */
export const NOTABLE_SYSTEMS: Record<string, About> = {
  'Proxima Cen': { text: 'The nearest star to the Sun, a small red dwarf with at least two planets. Proxima b orbits in the zone where liquid water could exist, though strong flares may strip its atmosphere.', traits: ['Nearest exoplanets to Earth', 'Proxima b: Earth-mass, in the habitable zone', 'Part of the Alpha Centauri triple system'] },
  'TRAPPIST-1': { text: 'A tiny, cool red dwarf with seven Earth-sized rocky planets packed closer than Mercury is to the Sun. Three or four lie in the habitable zone, making it a prime target for JWST.', traits: ['Seven rocky planets, all found by transits', 'Orbits in a chain of resonances', 'Planets would look large in each other’s skies'] },
  '51 Peg': { text: '51 Pegasi b was the first planet found around a Sun-like star (1995), a "hot Jupiter" orbiting in just 4.2 days. The discovery earned the 2019 Nobel Prize in Physics.', traits: ['First exoplanet around a Sun-like star', 'Nobel Prize 2019 (Mayor & Queloz)', 'Planet nicknamed Dimidium'] },
  'Kepler-452': { text: 'Kepler-452 b was nicknamed "Earth’s cousin": a planet about 1.6 times Earth’s size orbiting a Sun-like star in a 385-day year.', traits: ['Year of 385 days', 'Host star 1.5 billion years older than the Sun'] },
  'Kepler-186': { text: 'Kepler-186 f was the first Earth-sized planet found in the habitable zone of another star (2014).', traits: ['Five planets', 'Planet f gets about a third of Earth’s sunlight'] },
  'HD 209458': { text: 'HD 209458 b, "Osiris", was the first exoplanet seen to transit its star and the first with a detected atmosphere. It is losing its atmosphere in a comet-like tail.', traits: ['First transiting exoplanet (1999)', 'Evaporating hydrogen tail'] },
  'TOI-700': { text: 'A quiet red dwarf with four planets, two of them Earth-sized in the habitable zone, discovered by NASA’s TESS.', traits: ['TOI-700 d and e in the habitable zone', 'Found by the TESS space telescope'] },
  '55 Cnc': { text: 'A five-planet system; 55 Cancri e is a scorching super-Earth that may be covered in a lava ocean with a thick atmosphere.', traits: ['55 Cnc e: dayside ~2,000 °C', 'Binary star system'] },
  'HR 8799': { text: 'The first multi-planet system photographed directly: four giant planets glowing with the heat of their formation.', traits: ['Four directly imaged giant planets', 'Young system, about 30 million years old'] },
  'bet Pic': { text: 'A young star with a huge debris disk and two giant planets imaged directly as they orbit.', traits: ['Edge-on debris disk', 'Beta Pictoris b imaged moving around its star'] },
  'K2-18': { text: 'K2-18 b is a sub-Neptune in the habitable zone where JWST detected methane and carbon dioxide, hinting at a possible water ocean.', traits: ['JWST found CH₄ and CO₂', 'Possible "Hycean" ocean world'] },
  'tau Cet': { text: 'A nearby Sun-like star with candidate super-Earths and a massive debris disk, long a favourite of science fiction.', traits: ['One of the nearest Sun-like stars', 'Planets found by radial velocity'] },
  'eps Eri': { text: 'A young, nearby star with a Jupiter-like planet and dusty belts resembling our own asteroid and Kuiper belts.', traits: ['10.5 light years away', 'Debris rings imaged by JWST'] },
  'Kepler-16': { text: 'Kepler-16 b orbits two stars at once, a real "Tatooine" with double sunsets.', traits: ['First confirmed circumbinary planet (2011)', 'Saturn-mass planet'] },
  'WASP-12': { text: 'WASP-12 b is a hot Jupiter so close to its star that it is being stretched into an egg shape and its orbit is shrinking.', traits: ['Orbit decaying: will be destroyed in ~3 million years', 'One of the darkest planets known'] },
  'PSR B1257+12': { text: 'The very first exoplanets ever confirmed (1992) orbit a pulsar, the dead core of an exploded star.', traits: ['First exoplanets discovered', 'Found from pulsar timing'] },
  'LHS 1140': { text: 'LHS 1140 b is a dense super-Earth in the habitable zone, possibly a water world or snowball planet.', traits: ['Top target for atmosphere searches', 'Transiting red-dwarf system'] },
  'Kepler-22': { text: 'Kepler-22 b was the first planet found by Kepler in a habitable-zone orbit around a Sun-like star (2011).', traits: ['Year of 290 days', 'About 2.4 times Earth’s size'] },
  'KELT-9': { text: 'KELT-9 b is the hottest known planet, with a dayside hotter than many stars (~4,300 °C). Its atmosphere is boiling away.', traits: ['Hotter than most red dwarfs', 'Orbits a blue A-type star'] },
  'HD 189733': { text: 'A hot Jupiter where glass rains sideways in 8,000 km/h winds. It was the first exoplanet to have its colour measured: deep blue.', traits: ['Deep blue colour from Hubble', 'Silicate rain in extreme winds'] },
}
