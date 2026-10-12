import { moonGeo, planetPos, PLANET_EL, toJD } from './astro.ts'
import { sunLongitude, termAt, toLunar, type LunarDate } from './lunar.ts'

export type CalendarDay = { y: number; m: number; d: number }
export type MoonPhase = { lit: number; waxing: boolean }
export type CalendarMotion = { earth: number; moon: number; solar: number; term: number; phase: MoonPhase; lunar: LunarDate; day: CalendarDay }

/** The same evening illumination used by the calendar's day panel and its moving instrument. */
export function moonAt(ms: number): MoonPhase {
  const jd = toJD(ms), moon = moonGeo(jd), earth = planetPos(PLANET_EL.earth, jd)
  const cosine = -(moon[0] * earth[0] + moon[1] * earth[1] + moon[2] * earth[2]) / (Math.hypot(...moon) * Math.hypot(...earth))
  const nextMoon = moonGeo(jd + 0.25), nextEarth = planetPos(PLANET_EL.earth, jd + 0.25)
  const nextCosine = -(nextMoon[0] * nextEarth[0] + nextMoon[1] * nextEarth[1] + nextMoon[2] * nextEarth[2]) / (Math.hypot(...nextMoon) * Math.hypot(...nextEarth))
  return { lit: (1 - cosine) / 2, waxing: nextCosine < cosine }
}

export function calendarMoment(day: CalendarDay): number {
  const ms = Date.UTC(day.y, day.m - 1, day.d, 13), date = new Date(ms)
  if (day.y < 1800 || day.y > 2199 || date.getUTCFullYear() !== day.y || date.getUTCMonth() + 1 !== day.m || date.getUTCDate() !== day.d) throw new RangeError(`Invalid calendar date: ${day.y}-${day.m}-${day.d}; expected a civil date in 1800–2199.`)
  return ms
}

/** True longitudes and phase at an instant; the instrument deliberately enlarges bodies and distances. */
export function calendarMotion(ms: number): CalendarMotion {
  const jd = toJD(ms), earth = planetPos(PLANET_EL.earth, jd), moon = moonGeo(jd), civil = new Date(ms + 7 * 3600e3)
  const day = { y: civil.getUTCFullYear(), m: civil.getUTCMonth() + 1, d: civil.getUTCDate() }
  return { earth: Math.atan2(earth[1], earth[0]), moon: Math.atan2(moon[1], moon[0]), solar: sunLongitude(jd) * Math.PI / 180, term: termAt(jd), phase: moonAt(ms), lunar: toLunar(day.d, day.m, day.y), day }
}
