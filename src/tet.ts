// Tết: when it falls, the customs of its first days as Vietnamese almanacs give them (which way to set out on each of
// the first three days, and who should first step into the house, "xông đất"), and the real sky that night. Customs to
// know, not rules: the almanac's directions follow the day's stem, the choice of first guest the ages' branches, stems
// and elements (nạp âm).
import { toLunar, fromLunar, CAN, CHI, dayName, yearName } from './lunar.ts'
import { almanac, meet } from './almanac.ts'
import { napAm } from './tuvi.ts'

type T = [string, string] // [vi, en]
export type OutingDirection = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'
export const DIRECTION_BEARINGS: Record<OutingDirection, number> = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }
const DIR: Record<OutingDirection, T> = {
  N: ['Bắc', 'north'], NE: ['Đông Bắc', 'north-east'], E: ['Đông', 'east'], SE: ['Đông Nam', 'south-east'],
  S: ['Nam', 'south'], SW: ['Tây Nam', 'south-west'], W: ['Tây', 'west'], NW: ['Tây Bắc', 'north-west'],
}
/** Hỷ Thần (the god of joy) by the day's stem, Giáp to Quý: Giáp Kỷ Đông Bắc, Ất Canh Tây Bắc, Bính Tân Tây Nam, Đinh Nhâm Nam, Mậu Quý Đông Nam. */
const HY: OutingDirection[] = ['NE', 'NW', 'SW', 'S', 'SE', 'NE', 'NW', 'SW', 'S', 'SE']
/** Tài Thần (the god of wealth): Giáp Ất Đông Nam, Bính Đinh Đông, Mậu Bắc, Kỷ Nam, Canh Tân Tây Nam, Nhâm Tây, Quý Tây Bắc. */
const TAI: OutingDirection[] = ['SE', 'SE', 'E', 'E', 'N', 'S', 'SW', 'SW', 'W', 'NW']

/** The Tết to show on a day in Vietnam: this year's until the full moon of the first month, then the next one. */
export function tetYear(y: number, m: number, d: number) {
  const l = toLunar(d, m, y)
  return l.month === 1 && !l.leap && l.day <= 15 ? l.year : l.year + 1
}
/** The first day of lunar year `ly`, [y, m, d]. */
export const tetDay = (ly: number) => fromLunar(1, 1, ly)!

export type Outing = { y: number; m: number; d: number; day: string; hy: T; tai: T; hyDirection: OutingDirection; taiDirection: OutingDirection; hours: number[] }
/** Mùng 1 to mùng 3: the day's stem and branch, which way Hỷ Thần and Tài Thần lie, the good hours. */
export function outings(ly: number): Outing[] {
  const [y, m, d] = tetDay(ly)
  return [0, 1, 2].map((i) => {
    const t = new Date(Date.UTC(y, m - 1, d + i)), Y = t.getUTCFullYear(), M = t.getUTCMonth() + 1, D = t.getUTCDate(), jd = toLunar(D, M, Y).jd
    const s = (jd + 9) % 10
    return { y: Y, m: M, d: D, day: dayName(jd), hy: DIR[HY[s]], tai: DIR[TAI[s]], hyDirection: HY[s], taiDirection: TAI[s], hours: almanac(Y, M, D).goodHours }
  })
}

const stem = (ly: number) => (ly + 6) % 10, branch = (ly: number) => (ly + 8) % 12
const element = (ly: number) => napAm(stem(ly), branch(ly)).split(' ').pop()!
const GEN: Record<string, string> = { Kim: 'Thủy', Thủy: 'Mộc', Mộc: 'Hỏa', Hỏa: 'Thổ', Thổ: 'Kim' } // A gives rise to B
const BEAT: Record<string, string> = { Kim: 'Mộc', Mộc: 'Thổ', Thổ: 'Thủy', Thủy: 'Hỏa', Hỏa: 'Kim' } // A overcomes B

export type Guest = { year: number; name: string; score: number; why: T[] }
/** Who suits a house to step in first at Tết (xông đất): lunar birth years `from`..`to`, weighed against the host's
 *  lunar birth year and the new year's. Out: one whose branch clashes with the host's or the new year's. Points: the
 *  branches in harmony (tam hợp, lục hợp), the stems paired (Giáp–Kỷ…), the guest's element feeding the host's; less
 *  for the guest's overcoming the host's. Best first; only those with something in their favour. */
export function firstGuests(host: number, ly: number, from: number, to: number): Guest[] {
  const out: Guest[] = []
  for (let g = from; g <= to; g++) {
    const rel = meet(branch(host), branch(g))
    if (rel === 'clash' || meet(branch(ly), branch(g)) === 'clash') continue
    let score = 0
    const why: T[] = []
    if (rel === 'trine') { score += 2; why.push(['tam hợp với tuổi gia chủ', 'in harmony with the host’s year (tam hợp)']) }
    if (rel === 'pair') { score += 2; why.push(['lục hợp với tuổi gia chủ', 'paired with the host’s year (lục hợp)']) }
    if ((stem(g) - stem(host) + 10) % 10 === 5) { score += 1; why.push([`can ${CAN[stem(g)]} hợp can ${CAN[stem(host)]}`, `stems paired (${CAN[stem(g)]}–${CAN[stem(host)]})`]) }
    const eg = element(g), eh = element(host)
    if (GEN[eg] === eh) { score += 2; why.push([`mệnh ${eg} sinh ${eh}`, `${eg} feeds ${eh}`]) }
    else if (eg === eh) { score += 1; why.push([`cùng mệnh ${eg}`, `the same element (${eg})`]) }
    else if (BEAT[eg] === eh) { score -= 2; why.push([`mệnh ${eg} khắc ${eh}`, `${eg} overcomes ${eh}`]) }
    if (score >= 3) out.push({ year: g, name: yearName(g), score, why })
  }
  return out.sort((a, b) => b.score - a.score || b.year - a.year)
}
export const branchOf = (ly: number) => CHI[branch(ly)]
