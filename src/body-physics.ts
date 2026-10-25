import type { Text } from './planet-environments'

export const PHYSICAL_SOURCE = 'https://ssd.jpl.nasa.gov/planets/phys_par.html'
export const ORBITAL_SOURCE = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
export type PlanetFamily = 'rocky' | 'gas-giant' | 'ice-giant'
export type PhysicalBody = Readonly<{
  name: Text; radiusKm: number; massKg: number; densityKgM3: number
  rotationHours: number; orbitalKmS: number | null; orbitalAround: 'sun' | 'earth'
  family: PlanetFamily; surface: 'rock' | 'fluid'; texture: string; source: string
}>

/** Snapshot checked against NASA/JPL on 2026-10-25. Radii are volumetric means, not equatorial radii. */
export const PHYSICAL_BODIES: Readonly<Record<string, PhysicalBody>> = {
  mercury: { name: ['Mercury', 'Sao Thủy'], radiusKm: 2439.4, massKg: .330103e24, densityKgM3: 5428.9, rotationHours: 58.6462 * 24, orbitalKmS: 47.4, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/2k_mercury.webp', source: PHYSICAL_SOURCE },
  venus: { name: ['Venus', 'Sao Kim'], radiusKm: 6051.8, massKg: 4.86731e24, densityKgM3: 5243, rotationHours: -243.018 * 24, orbitalKmS: 35, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/2k_venus_atmosphere.webp', source: PHYSICAL_SOURCE },
  earth: { name: ['Earth', 'Trái Đất'], radiusKm: 6371.0084, massKg: 5.97217e24, densityKgM3: 5513.4, rotationHours: .99726968 * 24, orbitalKmS: 29.8, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/earth/06.webp', source: PHYSICAL_SOURCE },
  moon: { name: ['Moon', 'Mặt Trăng'], radiusKm: 1737.4, massKg: 7.3458e22, densityKgM3: 3344, rotationHours: 27.3217 * 24, orbitalKmS: 1, orbitalAround: 'earth', family: 'rocky', surface: 'rock', texture: '/textures/2k_moon.webp', source: 'https://ssd.jpl.nasa.gov/sats/phys_par/' },
  mars: { name: ['Mars', 'Sao Hỏa'], radiusKm: 3389.5, massKg: .641691e24, densityKgM3: 3934, rotationHours: 1.02595676 * 24, orbitalKmS: 24.1, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/2k_mars.webp', source: PHYSICAL_SOURCE },
  jupiter: { name: ['Jupiter', 'Sao Mộc'], radiusKm: 69911, massKg: 1898.125e24, densityKgM3: 1326.2, rotationHours: .41354 * 24, orbitalKmS: 13.1, orbitalAround: 'sun', family: 'gas-giant', surface: 'fluid', texture: '/textures/2k_jupiter.webp', source: PHYSICAL_SOURCE },
  saturn: { name: ['Saturn', 'Sao Thổ'], radiusKm: 58232, massKg: 568.317e24, densityKgM3: 687.1, rotationHours: .44401 * 24, orbitalKmS: 9.7, orbitalAround: 'sun', family: 'gas-giant', surface: 'fluid', texture: '/textures/2k_saturn.webp', source: PHYSICAL_SOURCE },
  uranus: { name: ['Uranus', 'Sao Thiên Vương'], radiusKm: 25362, massKg: 86.8099e24, densityKgM3: 1270, rotationHours: -.71833 * 24, orbitalKmS: 6.8, orbitalAround: 'sun', family: 'ice-giant', surface: 'fluid', texture: '/textures/2k_uranus.webp', source: PHYSICAL_SOURCE },
  neptune: { name: ['Neptune', 'Sao Hải Vương'], radiusKm: 24622, massKg: 102.4092e24, densityKgM3: 1638, rotationHours: .67125 * 24, orbitalKmS: 5.4, orbitalAround: 'sun', family: 'ice-giant', surface: 'fluid', texture: '/textures/2k_neptune.webp', source: PHYSICAL_SOURCE },
  pluto: { name: ['Pluto', 'Diêm Vương tinh'], radiusKm: 1188.3, massKg: 13024.6e18, densityKgM3: 1853, rotationHours: -6.3872 * 24, orbitalKmS: 4.7, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/moons/pluto.webp', source: PHYSICAL_SOURCE },
  ceres: { name: ['Ceres', 'Ceres'], radiusKm: 469.7, massKg: 938.416e18, densityKgM3: 2162, rotationHours: .37809042 * 24, orbitalKmS: null, orbitalAround: 'sun', family: 'rocky', surface: 'rock', texture: '/textures/moons/ceres.webp', source: PHYSICAL_SOURCE },
}
