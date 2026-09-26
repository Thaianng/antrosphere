// The sky on a given day: for the Sun, Moon and bright planets, the astrological sign (30° slices of the ecliptic counted
// from the March equinox of the day) next to the constellation actually behind it (IAU boundaries along the ecliptic).
// ponytail: the Moon and planets are placed by ecliptic longitude only; ~5° off the ecliptic they can sit in a neighbouring
// constellation (Orion, Cetus, Sextans…). Exact for the Sun.
import { PLANET_EL, planetPos, moonGeo, toJD, J2000 } from './astro.ts'

/** Where the ecliptic enters each constellation, J2000 longitude in degrees (the Sun's path; Ophiuchus is the 13th). */
export const CONSTELLATIONS: [number, string, string][] = [
  [29.09, 'Aries', 'Bạch Dương'], [53.47, 'Taurus', 'Kim Ngưu'], [90.14, 'Gemini', 'Song Tử'], [118.26, 'Cancer', 'Cự Giải'], [138.17, 'Leo', 'Sư Tử'],
  [173.85, 'Virgo', 'Xử Nữ'], [217.81, 'Libra', 'Thiên Bình'], [241.14, 'Scorpius', 'Bọ Cạp'], [247.7, 'Ophiuchus', 'Xà Phu'], [266.28, 'Sagittarius', 'Nhân Mã'],
  [299.71, 'Capricornus', 'Ma Kết'], [327.88, 'Aquarius', 'Bảo Bình'], [351.57, 'Pisces', 'Song Ngư'],
]
export const SIGNS: [string, string][] = [['Aries', 'Bạch Dương'], ['Taurus', 'Kim Ngưu'], ['Gemini', 'Song Tử'], ['Cancer', 'Cự Giải'], ['Leo', 'Sư Tử'], ['Virgo', 'Xử Nữ'],
  ['Libra', 'Thiên Bình'], ['Scorpio', 'Bọ Cạp'], ['Sagittarius', 'Nhân Mã'], ['Capricorn', 'Ma Kết'], ['Aquarius', 'Bảo Bình'], ['Pisces', 'Song Ngư']]

export function constellationAt(lon: number): [string, string] {
  const l = ((lon % 360) + 360) % 360, c = [...CONSTELLATIONS].reverse().find(([from]) => l >= from) ?? CONSTELLATIONS[CONSTELLATIONS.length - 1]
  return [c[1], c[2]]
}
/** Constellations most people can find, most recognisable first: the ones star maps and the night sky feature. */
export const FEATURED = ['Orion', 'Ursa Major', 'Cassiopeia', 'Cygnus', 'Scorpius', 'Crux', 'Lyra', 'Sagittarius', 'Leo', 'Ursa Minor', 'Aquila', 'Pegasus', 'Andromeda', 'Taurus', 'Gemini', 'Canis Major', 'Perseus', 'Boötes', 'Virgo', 'Auriga', 'Centaurus', 'Carina', 'Aries', 'Capricornus', 'Aquarius', 'Pisces', 'Cancer', 'Libra', 'Cepheus', 'Hercules', 'Draco']

export const BIRTH_BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn']
/** For each body: J2000 ecliptic longitude, sign (tropical, of date) and the constellation behind it. */
export function birthSky(ms: number) {
  const jd = toJD(ms), e = planetPos(PLANET_EL.earth, jd), prec = 1.396971 * ((jd - J2000) / 36525)
  return BIRTH_BODIES.map((id) => {
    const p = id === 'moon' ? moonGeo(jd) : id === 'sun' ? [-e[0], -e[1], -e[2]] : planetPos(PLANET_EL[id], jd).map((v, i) => v - e[i])
    const lon = ((Math.atan2(p[1], p[0]) * 180) / Math.PI + 360) % 360
    return { id, lon, sign: SIGNS[Math.floor((((lon + prec) % 360) + 360) % 360 / 30)], constellation: constellationAt(lon) }
  })
}
