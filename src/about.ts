/** Long-form card text per body id: an overview paragraph and a few stand-out features. */
export const ABOUT: Record<string, { text: string; traits: string[] }> = {
  sun: {
    text: 'A middle-aged yellow dwarf about 4.6 billion years old, holding 99.86% of all the mass in the Solar System. In its core, 600 million tonnes of hydrogen fuse into helium every second; the energy takes up to 170,000 years to reach the surface, then about 8 minutes to reach Earth.',
    traits: ['Surface ~5,500 °C, corona over 1,000,000 °C', 'Sunspot cycle of ~11 years', 'The solar wind carves out the heliosphere, reaching past 120 AU', 'Will swell into a red giant in ~5 billion years', 'Cinematic enhances colour and contrast to combine surface detail with illustrative plasma arches and corona; lifecycles are accelerated illustrations, not live magnetic observations'],
  },
  mercury: {
    text: 'The smallest planet and the closest to the Sun. With almost no atmosphere to hold heat, its surface swings from scorching days to frigid nights. An oversized iron core makes up about 85% of its radius.',
    traits: ['Day side 430 °C, night side −180 °C', '3 rotations for every 2 orbits (3:2 resonance)', 'Water ice hides in permanently shadowed polar craters', 'Visited by Mariner 10, MESSENGER and BepiColombo'],
  },
  venus: {
    text: "Earth's near twin in size, but a runaway greenhouse world. A crushing CO₂ atmosphere and sulphuric-acid clouds make it the hottest planet, hotter even than Mercury. It spins slowly backwards, so a day there is longer than its year.",
    traits: ['Surface 465 °C, pressure 92× Earth', 'Rotates retrograde; a day lasts 243 Earth days', 'Brightest planet in our sky', 'Soviet Venera landers survived up to 2 hours on the surface'],
  },
  earth: {
    text: 'The only world known to host life. Liquid water covers 71% of the surface, a nitrogen–oxygen atmosphere shields and warms it, and a molten iron core generates the magnetic field that deflects the solar wind.',
    traits: ['Only planet with plate tectonics we know of', 'Axial tilt of 23.4° gives the seasons', 'The Moon stabilises that tilt and drives the tides', 'Densest planet in the Solar System'],
  },
  moon: {
    text: "Earth's only natural satellite, probably formed from debris when a Mars-sized body struck the young Earth. It always shows the same face to us, and it drifts away by 3.8 cm every year.",
    traits: ['Tidally locked: one face always toward Earth', 'Dark maria are ancient basalt lava plains', '12 astronauts walked here (Apollo, 1969–72)', 'Water ice in polar craters, target of Artemis'],
  },
  mars: {
    text: 'A cold desert world whose rusty iron-oxide dust gives it its colour. Dry river valleys and lake beds show it was once wetter and warmer. It hosts the largest volcano and one of the longest canyons in the Solar System.',
    traits: ['Olympus Mons: 22 km tall, ~2.5× Everest', 'Valles Marineris: 4,000 km long canyon', 'Two small moons, Phobos and Deimos', 'Explored by rovers Curiosity and Perseverance'],
  },
  jupiter: {
    text: 'The largest planet, more than twice as massive as all the others combined. A gas giant of hydrogen and helium with no solid surface, wrapped in banded clouds and fierce storms. Its gravity shapes the asteroid belt and shields the inner planets.',
    traits: ['Great Red Spot: a storm bigger than Earth', 'Fastest spin: a day lasts under 10 hours', 'Strongest magnetic field of any planet', '95 known moons, including the four Galileans'],
  },
  saturn: {
    text: 'The ringed jewel of the Solar System. Its rings span 280,000 km yet are mostly only about 10 m thick, made of countless chunks of water ice. Saturn is so light for its size that it would float in water.',
    traits: ['Lowest density of any planet (0.69 g/cm³)', 'A hexagon-shaped jet stream at its north pole', '146 known moons, including Titan and Enceladus', 'Cassini orbited it for 13 years (2004–17)'],
  },
  uranus: {
    text: 'An ice giant knocked on its side, probably by an ancient collision. With a tilt of 98°, each pole gets 42 years of continuous sunlight followed by 42 years of darkness. Methane in its atmosphere gives it a pale cyan colour.',
    traits: ['Rolls around the Sun on its side', 'Coldest planetary atmosphere: −224 °C', '13 faint rings, 28 known moons', 'Visited only once, by Voyager 2 in 1986'],
  },
  neptune: {
    text: 'The most distant planet, a deep-blue ice giant found by mathematics before it was seen through a telescope. Despite receiving little sunlight, it has the fastest winds in the Solar System.',
    traits: ['Winds up to 2,100 km/h', 'Predicted by Le Verrier, discovered 1846', 'One orbit takes 165 years', 'Its largest moon Triton orbits backwards'],
  },
  pluto: {
    text: 'Once the ninth planet, reclassified as a dwarf planet in 2006. New Horizons revealed a surprisingly active world with nitrogen glaciers, water-ice mountains and a thin hazy atmosphere.',
    traits: ['Heart-shaped nitrogen-ice plain, Sputnik Planitia', 'Charon is so big the two orbit a point between them', 'Orbit crosses inside Neptune’s', 'New Horizons flyby: July 2015'],
  },
  ceres: {
    text: 'The largest object in the asteroid belt and the only dwarf planet in the inner Solar System. It may hold a layer of briny water beneath its crust.',
    traits: ['About a third of the asteroid belt’s mass', 'Bright salt deposits in Occator crater', 'First asteroid discovered, 1801', 'Orbited by NASA’s Dawn (2015–18)'],
  },
  vesta: {
    text: 'The second-largest body in the asteroid belt and the brightest asteroid seen from Earth. A giant impact near its south pole blasted out material that still falls to Earth as meteorites.',
    traits: ['Rheasilvia crater: 505 km wide, 20 km deep central peak', 'Source of HED meteorites', 'Has a differentiated iron core, like a planet', 'Orbited by Dawn (2011–12)'],
  },
  bennu: {
    text: 'A small rubble-pile asteroid, loosely bound, carbon-rich and ancient. OSIRIS-REx collected a sample from its surface and returned it to Earth in 2023.',
    traits: ['Surface behaves almost like a fluid', 'Sample contains water-bearing minerals and organics', 'Small chance of hitting Earth in the late 2100s', 'Rich in primitive material from the Solar System’s birth'],
  },
  apophis: {
    text: 'A near-Earth asteroid about 340 m across. On 13 April 2029 it will pass closer than geostationary satellites, visible to the naked eye; impact has been ruled out for at least the next century.',
    traits: ['2029 flyby at ~32,000 km from Earth’s surface', 'Named after the Egyptian god of chaos', 'OSIRIS-APEX will study it after the flyby'],
  },
  halley: {
    text: 'The most famous comet, returning every 75–79 years. Records of it go back more than 2,000 years. It last came by in 1986 and will return in 2061.',
    traits: ['First comet shown to be periodic (Edmond Halley, 1705)', 'Source of the Eta Aquariid and Orionid meteor showers', 'Giotto photographed its dark nucleus in 1986'],
  },
  '67p': {
    text: 'A duck-shaped comet about 4 km across, the first comet ever orbited and landed on, by ESA’s Rosetta and its lander Philae.',
    traits: ['Rosetta orbited it for two years (2014–16)', 'Philae landed in November 2014', 'Its water has a different isotope mix from Earth’s oceans'],
  },
  encke: {
    text: 'The comet with the shortest known period of any bright comet: it swings around the Sun every 3.3 years, never getting farther out than Jupiter’s orbit. Its debris trail gives Earth the Taurid meteor showers.',
    traits: ['Orbit of only 3.3 years', 'Source of the Taurids and their fireballs', 'Second comet found to be periodic (J. F. Encke, 1819)'],
  },
  halebopp: {
    text: 'The Great Comet of 1997, one of the most widely seen comets in history. Its unusually large nucleus, about 60 km across, stayed visible to the naked eye for a record 18 months.',
    traits: ['Naked-eye for about 18 months', 'Nucleus ~60 km, many times larger than Halley’s', 'Showed a separate sodium tail', 'Won’t return for about 2,400 years'],
  },
  ponsbrooks: {
    text: 'A Halley-type comet on a 71-year orbit, known for sudden outbursts that briefly give its coma a "horned" shape. It passed perihelion in April 2024.',
    traits: ['Cryovolcanic outbursts brighten it by 100×', 'Nicknamed the "Devil Comet" for its horned coma', 'Next return around 2095'],
  },
  neowise: {
    text: 'The brightest comet seen from the Northern Hemisphere since Hale-Bopp, found by the NEOWISE space telescope in March 2020. In July 2020 it hung in the evening sky with both its dust and ion tails clearly visible.',
    traits: ['Discovered by an infrared space telescope', 'Naked-eye visible in July 2020', 'Next return in about 6,800 years'],
  },
  io: {
    text: 'The most volcanically active body in the Solar System. Tidal squeezing by Jupiter heats its interior, feeding hundreds of volcanoes that spray sulphur plumes up to 400 km high.',
    traits: ['Over 400 active volcanoes', 'Yellow and red colours from sulphur compounds', 'Locked in a resonance with Europa and Ganymede'],
  },
  europa: {
    text: 'An ice-covered moon hiding a global salty ocean with perhaps twice as much water as all of Earth’s oceans. One of the best places to look for life beyond Earth.',
    traits: ['Smoothest surface in the Solar System', 'Ice shell roughly 15–25 km thick', 'Target of NASA’s Europa Clipper'],
  },
  ganymede: {
    text: 'The largest moon in the Solar System, bigger than the planet Mercury. It is the only moon known to generate its own magnetic field.',
    traits: ['Radius 2,634 km', 'Has its own magnetosphere and auroras', 'Likely has a subsurface ocean', 'ESA’s JUICE will orbit it in 2034'],
  },
  callisto: {
    text: 'The most heavily cratered object in the Solar System, with an ancient surface almost unchanged for 4 billion years.',
    traits: ['Surface saturated with craters', 'Valhalla impact basin: ~3,800 km across', 'Outside Jupiter’s strongest radiation'],
  },
  titan: {
    text: "Saturn's largest moon and the only moon with a thick atmosphere. It has rain, rivers, lakes and seas, but of liquid methane and ethane at −179 °C.",
    traits: ['Atmosphere 1.5× denser than Earth’s', 'Huygens probe landed in 2005', 'NASA’s Dragonfly drone will arrive in 2034'],
  },
  enceladus: {
    text: 'A small, brilliant white moon that sprays geysers of water from its south pole, fed by a subsurface ocean. The spray creates Saturn’s E ring.',
    traits: ['Most reflective body in the Solar System', 'Plumes contain salts, silica and organics', 'Cassini flew through its plumes'],
  },
  triton: {
    text: "Neptune's largest moon orbits backwards, so it was probably a captured Kuiper Belt object. Voyager 2 saw nitrogen geysers erupting from its frozen surface.",
    traits: ['Retrograde orbit', 'One of the coldest surfaces: −235 °C', 'Slowly spiralling in toward Neptune'],
  },
  charon: {
    text: "Pluto's largest moon, half Pluto's size. The two are tidally locked to each other, always showing the same faces.",
    traits: ['Reddish polar cap nicknamed Mordor Macula', 'Pluto–Charon is often called a double dwarf planet'],
  },
  iss: {
    text: 'The largest structure humans have put in space, crewed continuously since November 2000. It circles Earth every ~92 minutes at about 7.66 km/s.',
    traits: ['Partnership of NASA, Roscosmos, ESA, JAXA and CSA', 'About 16 sunrises and sunsets per day', 'Often visible to the naked eye after dusk'],
  },
  hst: {
    text: 'Launched in 1990 and serviced by five Space Shuttle missions, Hubble has made more than 1.5 million observations and helped pin down the age of the Universe.',
    traits: ['2.4 m primary mirror above the atmosphere', 'Hubble Deep Field revealed thousands of galaxies', 'Helped discover the accelerating expansion of the Universe'],
  },
  css: {
    text: "China's modular space station, completed in 2022 and crewed by taikonauts on six-month rotations.",
    traits: ['Three modules: Tianhe, Wentian, Mengtian', 'Orbits at about 390 km altitude'],
  },
}
