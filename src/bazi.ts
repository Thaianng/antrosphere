// Four Pillars: solar-term instants are UTC+8 in lunar-typescript. Convert only those instants to UTC;
// the day and hour belong to the birth's own clock. See docs/bat-tu-research-2026-11-03.md.
import { Solar } from 'lunar-typescript'
import { CAN, CHI, TERMS, jdFromDate } from './lunar.ts'

export const BAZI_VERSION = 'bazi-1.0.1/lunar-typescript-1.8.6'
export const ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const
export const ELEMENT_EN = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'] as const
export const HAN_CAN = '甲乙丙丁戊己庚辛壬癸'
export const HAN_CHI = '子丑寅卯辰巳午未申酉戌亥'
export const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4] as const
export const HIDDEN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]] as const
export const GODS = [
  ['Tỷ kiên', 'Friend'], ['Kiếp tài', 'Rob Wealth'], ['Thực thần', 'Eating God'], ['Thương quan', 'Hurting Officer'],
  ['Thiên tài', 'Indirect Wealth'], ['Chính tài', 'Direct Wealth'], ['Thất sát', 'Seven Killings'], ['Chính quan', 'Direct Officer'],
  ['Thiên ấn', 'Indirect Resource'], ['Chính ấn', 'Direct Resource'],
] as const
export type BaziInput = {
  date: string; time: string | null; tz: number; gender: 'male' | 'female' | null
  dayBoundary: 'zi' | 'midnight'; clock: 'civil' | 'solar'; longitude: number | null
}
export type Pillar = { stem: number; branch: number; name: string; han: string; hidden: readonly number[] }
export type BaziTerm = { index: number; branch: number; year: number; utc: number }
export type LuckCycle = { pillar: Pillar; start: number; end: number }
export type BaziLuck = { forward: boolean; years: number; months: number; days: number; hours: number; start: number; cycles: LuckCycle[] }
export type BaziRelation = { kind: 'stemUnion' | 'branchUnion' | 'clash' | 'harm' | 'trine'; positions: number[] }
export type Bazi = {
  input: BaziInput; version: string; instant: number | null; pillars: [Pillar[], Pillar[], Pillar[], Pillar[]]
  stable: (Pillar | null)[]; dayMaster: number | null; counts: number[]; relations: BaziRelation[]
  previous: BaziTerm; next: BaziTerm; nearTerm: boolean; luck: BaziLuck | null
  clock: { date: string; time: string; correction: number } | null
}
const MINUTE = 60e3, DAY = 864e5, mod = (n: number, m: number) => ((n % m) + m) % m
const JIE: [string, number, number][] = [
  ['小寒', 19, 1], ['立春', 21, 2], ['惊蛰', 23, 3], ['清明', 1, 4], ['立夏', 3, 5], ['芒种', 5, 6],
  ['小暑', 7, 7], ['立秋', 9, 8], ['白露', 11, 9], ['寒露', 13, 10], ['立冬', 15, 11], ['大雪', 17, 0],
]
const termsCache = new Map<number, BaziTerm[]>()

export function baziTerms(year: number): BaziTerm[] {
  if (!Number.isInteger(year) || year < 1898 || year > 2201) throw new RangeError('year')
  let terms = termsCache.get(year)
  if (!terms) {
    const table = Solar.fromYmd(year, 7, 1).getLunar().getJieQiTable()
    terms = JIE.map(([key, index, branch]) => {
      const t = table[key]
      if (!t || t.getYear() !== year) throw new Error(`Missing solar term ${key} for ${year}`)
      return { index, branch, year, utc: Date.UTC(year, t.getMonth() - 1, t.getDay(), t.getHour() - 8, t.getMinute(), t.getSecond()) }
    })
    termsCache.set(year, terms)
  }
  return terms.map(t => ({ ...t })) // callers must not mutate the cached ephemeris
}
export const termName = (t: BaziTerm, vi: boolean) => TERMS[t.index][vi ? 1 : 0]
export function baziPillar(stem: number, branch: number): Pillar {
  if (!Number.isInteger(stem) || stem < 0 || stem > 9 || !Number.isInteger(branch) || branch < 0 || branch > 11 || stem % 2 !== branch % 2) throw new RangeError('pillar')
  return { stem, branch, name: `${CAN[stem]} ${CHI[branch]}`, han: HAN_CAN[stem] + HAN_CHI[branch], hidden: HIDDEN[branch] }
}
export const annualPillar = (year: number) => baziPillar(mod(year - 4, 10), mod(year - 4, 12))

/** Ten Gods are element relationships relative to the day stem; they are not event predictions. */
export function tenGod(day: number, other: number): number {
  const delta = mod(Math.floor(other / 2) - Math.floor(day / 2), 5), opposite = day % 2 === other % 2 ? 0 : 1
  return [0, 2, 4, 6, 8][delta] + opposite
}
export function cleanBazi(input: unknown): BaziInput | null {
  const b = input as Partial<BaziInput> | null
  if (!b || typeof b.date !== 'string' || !/^(19|20)\d\d-\d\d-\d\d$/.test(b.date)) return null
  const d = new Date(`${b.date}T00:00:00Z`)
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== b.date) return null
  if (b.time !== null && (typeof b.time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time))) return null
  if (!Number.isInteger(b.tz) || b.tz! < -720 || b.tz! > 840 || !['male', 'female', null].includes(b.gender!)) return null
  if (b.dayBoundary !== 'zi' && b.dayBoundary !== 'midnight' || b.clock !== 'civil' && b.clock !== 'solar') return null
  if (b.longitude !== null && (typeof b.longitude !== 'number' || !Number.isFinite(b.longitude) || Math.abs(b.longitude) > 180)) return null
  if (b.clock === 'solar' && b.longitude === null) return null
  return { date: b.date, time: b.time, tz: b.tz!, gender: b.gender!, dayBoundary: b.dayBoundary, clock: b.clock, longitude: b.longitude! }
}

/** NOAA/Meeus Julian-century equation of time, in minutes. The yearly Fourier shortcut can miss by >1 minute.
 * Reference: https://gml.noaa.gov/grad/solcalc/main.js, calcEquationOfTime().
 * Independently checked against JPL DE440s/Skyfield; this remains an approximation near clock boundaries. */
export function equationOfTime(utc: number): number {
  const rad = Math.PI / 180, t = (utc / DAY + 2440587.5 - 2451545) / 36525
  const meanLongitude = mod(280.46646 + t * (36000.76983 + .0003032 * t), 360) * rad
  const anomaly = mod(357.52911 + t * (35999.05029 - .0001537 * t), 360) * rad
  const eccentricity = .016708634 - t * (.000042037 + .0000001267 * t)
  const obliquity = 23 + (26 + (21.448 - t * (46.815 + t * (.00059 - .001813 * t))) / 60) / 60
    + .00256 * Math.cos((125.04 - 1934.136 * t) * rad)
  const y = Math.tan(obliquity * rad / 2) ** 2
  return 4 / rad * (y * Math.sin(2 * meanLongitude) - 2 * eccentricity * Math.sin(anomaly)
    + 4 * eccentricity * y * Math.sin(anomaly) * Math.cos(2 * meanLongitude)
    - .5 * y ** 2 * Math.sin(4 * meanLongitude) - 1.25 * eccentricity ** 2 * Math.sin(2 * anomaly))
}
function clockAt(utc: number, b: BaziInput) {
  const correction = b.clock === 'solar' ? equationOfTime(utc) + 4 * b.longitude! - b.tz : 0
  return { date: new Date(utc + (b.tz + correction) * MINUTE), correction }
}
function surrounding(terms: BaziTerm[], utc: number) {
  const previous = terms.filter(t => t.utc <= utc).at(-1), next = terms.find(t => t.utc > utc)
  if (!previous || !next) throw new RangeError('terms')
  return { previous, next }
}
function snapshot(utc: number, b: BaziInput, terms: BaziTerm[], withHour: boolean): (Pillar | null)[] {
  const liChun = terms.filter(t => t.index === 21 && t.utc <= utc).at(-1)!
  const year = annualPillar(liChun.year), monthTerm = surrounding(terms, utc).previous
  const month = baziPillar(mod(2 * (year.stem % 5) + 2 + mod(monthTerm.branch - 2, 12), 10), monthTerm.branch)
  const local = clockAt(utc, b).date, h = local.getUTCHours(), jdn = jdFromDate(local.getUTCDate(), local.getUTCMonth() + 1, local.getUTCFullYear())
  const dayJdn = jdn + (b.dayBoundary === 'zi' && h === 23 ? 1 : 0)
  const day = baziPillar(mod(dayJdn + 9, 10), mod(dayJdn + 1, 12))
  // Both supported schools derive the late Zi hour from the following day's stem (6tail's sect 1/2).
  const hourDay = mod(jdn + 9 + (h === 23 ? 1 : 0), 10), hourBranch = Math.floor((h + 1) / 2) % 12
  return [year, month, day, withHour ? baziPillar(mod(2 * (hourDay % 5) + hourBranch, 10), hourBranch) : null]
}

export function baziRelations(p: (Pillar | null)[]): BaziRelation[] {
  const out: BaziRelation[] = [], harms = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]]
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const a = p[i], b = p[j]
    if (!a || !b) continue
    if (mod(a.stem - b.stem, 10) === 5) out.push({ kind: 'stemUnion', positions: [i, j] })
    if ((a.branch + b.branch) % 12 === 1) out.push({ kind: 'branchUnion', positions: [i, j] })
    if (mod(a.branch - b.branch, 12) === 6) out.push({ kind: 'clash', positions: [i, j] })
    if (harms.some(([x, y]) => a.branch === x && b.branch === y || a.branch === y && b.branch === x)) out.push({ kind: 'harm', positions: [i, j] })
  }
  for (const group of [[0, 4, 8], [2, 6, 10], [3, 7, 11], [1, 5, 9]]) {
    if (group.every(b => p.some(x => x?.branch === b))) out.push({ kind: 'trine', positions: p.flatMap((x, i) => x && group.includes(x.branch) ? [i] : []) })
  }
  return out
}
function addCalendar(utc: number, tz: number, years: number, months = 0, days = 0, hours = 0) {
  const d = new Date(utc + tz * MINUTE)
  const t = Solar.fromYmdHms(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds())
    .nextYear(years).nextMonth(months).next(days).nextHour(hours)
  return Date.UTC(t.getYear(), t.getMonth() - 1, t.getDay(), t.getHour(), t.getMinute(), t.getSecond()) - tz * MINUTE
}
function luckOf(b: BaziInput, utc: number, p: (Pillar | null)[], terms: BaziTerm[]): BaziLuck | null {
  if (!b.gender || !p[0] || !p[1]) return null
  const forward = (p[0].stem % 2 === 0) === (b.gender === 'male'), { previous, next } = surrounding(terms, utc)
  // Match Yun sect 2: discard seconds on both clocks before subtracting whole minutes.
  let minutes = forward ? Math.floor(next.utc / MINUTE) - Math.floor(utc / MINUTE) : Math.floor(utc / MINUTE) - Math.floor(previous.utc / MINUTE)
  const years = Math.floor(minutes / 4320); minutes %= 4320
  const months = Math.floor(minutes / 360); minutes %= 360
  const days = Math.floor(minutes / 12), hours = minutes % 12 * 2
  const start = addCalendar(utc, b.tz, years, months, days, hours)
  const monthIndex = Array.from({ length: 60 }, (_, i) => i).find(i => i % 10 === p[1]!.stem && i % 12 === p[1]!.branch)!
  const cycles = Array.from({ length: 8 }, (_, i) => {
    const n = mod(monthIndex + (forward ? 1 : -1) * (i + 1), 60)
    return { pillar: baziPillar(n % 10, n % 12), start: addCalendar(start, b.tz, i * 10), end: addCalendar(start, b.tz, (i + 1) * 10) }
  })
  return { forward, years, months, days, hours, start, cycles }
}

export function bazi(input: BaziInput): Bazi {
  const b = cleanBazi(input)
  if (!b) throw new RangeError('birth')
  const y = +b.date.slice(0, 4), terms = [y - 1, y, y + 1].flatMap(baziTerms).sort((a, b) => a.utc - b.utc)
  const start = Date.parse(`${b.date}T00:00:00Z`) - b.tz * MINUTE
  const instant = b.time === null ? null : start + (+b.time.slice(0, 2) * 60 + +b.time.slice(3)) * MINUTE
  const choices: [Pillar[], Pillar[], Pillar[], Pillar[]] = [[], [], [], []]
  const take = (utc: number) => snapshot(utc, b, terms, instant !== null).forEach((p, i) => {
    if (p && !choices[i].some(x => x.name === p.name)) choices[i].push(p)
  })
  if (instant !== null) take(instant)
  else {
    // Cover an unknown whole civil day, including second-resolution solar-term transitions and solar-clock rollovers.
    for (let i = 0; i < 1440; i++) take(start + i * MINUTE)
    take(start + DAY - 1)
    for (const t of terms) if (t.utc >= start && t.utc < start + DAY) { take(t.utc); if (t.utc > start) take(t.utc - 1) }
  }
  const stable = choices.map(c => c.length === 1 ? c[0] : null), dayMaster = stable[2]?.stem ?? null, counts = [0, 0, 0, 0, 0]
  for (const p of stable) if (p) for (const stem of [p.stem, ...p.hidden]) counts[Math.floor(stem / 2)]++
  const { previous, next } = surrounding(terms, instant ?? start), c = instant === null ? null : clockAt(instant, b)
  return {
    input: b, version: BAZI_VERSION, instant, pillars: choices, stable, dayMaster, counts, relations: baziRelations(stable), previous, next,
    nearTerm: instant !== null && Math.min(instant - previous.utc, next.utc - instant) < 15 * MINUTE,
    luck: instant === null ? null : luckOf(b, instant, stable, terms),
    clock: c && { date: c.date.toISOString().slice(0, 10), time: c.date.toISOString().slice(11, 19), correction: c.correction },
  }
}
