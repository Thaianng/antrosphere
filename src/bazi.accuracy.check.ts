// Offline accuracy audit. Fixtures come from HKO and JPL DE440s/Skyfield, not from this engine.
// Regenerate independently with scripts/bazi-reference.py; see docs/bat-tu-accuracy-2026-11-03.md.
import assert from 'node:assert/strict'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { ShouXingUtil, Solar, LunarUtil } from 'lunar-typescript'
import { bazi, baziTerms, equationOfTime, tenGod, GODS, BAZI_VERSION, type BaziInput } from './bazi.ts'

type Reference = {
  provenance: Record<string, unknown>
  hko: { year: number; url: string; rows: [number, number, number][] }[]
  dayAnchors: [string, string][]
  jplTerms: [number, number, number, number, number][]
  jplEquationOfTime: [number, number, number][]
}
const reference = JSON.parse(readFileSync(new URL('./bazi.golden.json', import.meta.url), 'utf8')) as Reference
const DAY = 864e5, MINUTE = 60e3, mod = (n: number, m: number) => ((n % m) + m) % m
const input = (date: string, time = '12:34', tz = 420, dayBoundary: BaziInput['dayBoundary'] = 'zi', gender: BaziInput['gender'] = null): BaziInput => ({ date, time, tz, dayBoundary, gender, clock: 'civil', longitude: null })
const statistics = (values: number[]) => {
  const a = values.map(Math.abs).sort((x, y) => x - y)
  return { samples: a.length, max: a.at(-1)!, median: a[Math.floor(a.length / 2)], p95: a[Math.floor(a.length * .95)] }
}

const hkoErrors = reference.hko.flatMap(y => y.rows.map(([year, index, utc]) => (baziTerms(year).find(t => t.index === index)!.utc - utc) / 1000))
// HKO prints rounded minutes; allow its ±30 s quantum plus ≤5 s ephemeris tolerance.
for (const seconds of hkoErrors) assert.ok(Math.abs(seconds) <= 35, `HKO whole-minute comparison: ${seconds} s`)
const ttErrors: number[] = [], currentUtcErrors: number[] = [], futureUt1Differences: number[] = []
for (const [year, index, tt, ut1, utc] of reference.jplTerms) {
  const app = baziTerms(year).find(t => t.index === index)!.utc, jd = app / DAY + 2440587.5
  // Isolate the ephemeris from the chosen Delta T model. This is NOT an independent UTC forecast test.
  const seconds = (jd + ShouXingUtil.dtT(jd - 2451545) - tt) * 86400
  assert.ok(Math.abs(seconds) <= 4, `JPL TT longitude crossing ${year}/${index}: ${seconds} s`)
  ttErrors.push(seconds)
  if (year >= 2024 && year <= 2028) {
    const delta = (app - utc) / 1000
    assert.ok(Math.abs(delta) <= 5, `Contemporary JPL UTC ${year}/${index}: ${delta} s`)
    currentUtcErrors.push(delta)
  }
  if (year > 2028) futureUt1Differences.push((app - ut1) / 1000)
}
const eotErrors = reference.jplEquationOfTime.map(([year, month, expected]) => (equationOfTime(Date.UTC(year, month - 1, 15, 12)) - expected) * 60)
const eotStats = statistics(eotErrors)
console.log(`Independent references: ${hkoErrors.length} HKO terms, ${ttErrors.length} JPL crossings; solar-clock worst error ${eotStats.max.toFixed(3)} s`)
assert.ok(eotStats.max <= 5, `Apparent solar clock differs from JPL by ${eotStats.max.toFixed(3)} s; maximum allowed is 5 s`)

// HKO's day labels provide the independent anchor for the unbroken sixty-day cycle.
const stems = '甲乙丙丁戊己庚辛壬癸', branches = '子丑寅卯辰巳午未申酉戌亥'
for (const [date, han] of reference.dayAnchors) assert.equal(bazi(input(date)).stable[2]!.han, han, `HKO day ${date}`)
const anchor = Date.parse('2026-02-01T00:00:00Z'), anchorIndex = 42 // 丙午 in the official HKO February calendar
const cycleAt = (midnight: number) => mod(anchorIndex + Math.round((midnight - anchor) / DAY), 60)
let dailyCases = 0
for (let midnight = Date.UTC(1900, 0, 1); midnight < Date.UTC(2100, 0, 1); midnight += DAY) {
  const date = new Date(midnight).toISOString().slice(0, 10), expected = cycleAt(midnight), c = bazi(input(date))
  assert.equal(c.stable[2]!.han, stems[expected % 10] + branches[expected % 12], date)
  dailyCases++
}
console.log(`Daily calendar: all ${dailyCases} civil dates in 1900–2099 agree with the independently anchored cycle`)

// HKO Table 5: the five explicit hour-stem rows, for 甲/己, 乙/庚, 丙/辛, 丁/壬, 戊/癸.
const hourStems = ['甲乙丙丁戊己庚辛壬癸甲乙', '丙丁戊己庚辛壬癸甲乙丙丁', '戊己庚辛壬癸甲乙丙丁戊己', '庚辛壬癸甲乙丙丁戊己庚辛', '壬癸甲乙丙丁戊己庚辛壬癸']
let minuteCases = 0, unknownCases = 0
const firstDay = Date.UTC(2000, 0, 7)
for (let d = 0; d < 60; d++) {
  const midnight = firstDay + d * DAY, date = new Date(midnight).toISOString().slice(0, 10), cycle = cycleAt(midnight)
  for (const boundary of ['zi', 'midnight'] as const) {
    const observed = [new Set<string>(), new Set<string>(), new Set<string>()]
    for (let minute = 0; minute < 1440; minute++) {
      const time = `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
      const c = bazi(input(date, time, 420, boundary)), lateZi = minute >= 1380
      const dayIndex = mod(cycle + (boundary === 'zi' && lateZi ? 1 : 0), 60)
      const hourBranch = Math.floor((minute + 60) / 120) % 12, stemRow = (cycle + (lateZi ? 1 : 0)) % 10 % 5
      assert.equal(c.stable[2]!.han, stems[dayIndex % 10] + branches[dayIndex % 12], `${date} ${time} ${boundary} day`)
      assert.equal(c.stable[3]!.han, hourStems[stemRow][hourBranch] + branches[hourBranch], `${date} ${time} ${boundary} hour`)
      for (let i = 0; i < 3; i++) observed[i].add(c.stable[i]!.han)
      minuteCases++
    }
    const unknown = bazi({ ...input(date, '', 420, boundary), time: null })
    for (let i = 0; i < 3; i++) assert.deepEqual(new Set(unknown.pillars[i].map(p => p.han)), observed[i], `${date} unknown-time coverage`)
    assert.equal(unknown.pillars[3].length, 0)
    assert.equal(unknown.luck, null)
    unknownCases++
  }
}
console.log(`Day/hour rules: ${minuteCases} minute-level charts and ${unknownCases} whole-day uncertainty cases passed`)

let boundaryCases = 0, exactMinuteCases = 0
for (const [year, index, , referenceUt1] of reference.jplTerms) {
  // ±3 min covers the measured spread between the two future Delta T forecasts; it is not a seconds-accuracy claim.
  const branch = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0][[19, 21, 23, 1, 3, 5, 7, 9, 11, 13, 15, 17].indexOf(index)]
  for (const tz of [-720, 420, 480, 840]) for (const side of [-1, 1]) {
    const iso = new Date(referenceUt1 + side * 3 * MINUTE + tz * MINUTE).toISOString()
    const c = bazi(input(iso.slice(0, 10), iso.slice(11, 16), tz))
    assert.equal(c.stable[1]!.branch, side < 0 ? mod(branch - 1, 12) : branch, `${year}/${index} ${tz} side ${side}`)
    if (index === 21) {
      const yearIndex = mod((side < 0 ? year - 1 : year) - 2026 + 42, 60)
      assert.equal(c.stable[0]!.han, stems[yearIndex % 10] + branches[yearIndex % 12])
    }
    boundaryCases++
  }
  const term = baziTerms(year).find(t => t.index === index)!
  if (term.utc % MINUTE === 0) {
    const iso = new Date(term.utc + 420 * MINUTE).toISOString(), c = bazi(input(iso.slice(0, 10), iso.slice(11, 16)))
    assert.equal(c.stable[1]!.branch, branch, 'New month is inclusive of the exact transition instant')
    exactMinuteCases++
  }
}

// Exhaustive day-stem pairs against the published upstream lookup, separate from astronomical checks.
const godHan = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印']
for (let day = 0; day < 10; day++) for (let other = 0; other < 10; other++) {
  assert.equal(godHan[tenGod(day, other)], LunarUtil.SHI_SHEN[stems[day] + stems[other]], `${GODS[tenGod(day, other)][0]} ${day}/${other}`)
}
let luckCases = 0
for (let year = 1900; year <= 2099; year++) for (const month of [1, 2, 3, 6, 9, 12]) for (const gender of ['male', 'female'] as const) {
  const date = `${year}-${String(month).padStart(2, '0')}-15`, c = bazi(input(date, '23:30', 480, 'zi', gender))
  const native = Solar.fromYmdHms(year, month, 15, 23, 30, 0).getLunar().getEightChar().getYun(gender === 'male' ? 1 : 0, 2)
  const l = c.luck!, start = native.getStartSolar()
  assert.equal(l.forward, native.isForward())
  assert.deepEqual([l.years, l.months, l.days, l.hours], [native.getStartYear(), native.getStartMonth(), native.getStartDay(), native.getStartHour()])
  assert.equal(l.start, Date.UTC(start.getYear(), start.getMonth() - 1, start.getDay(), start.getHour() - 8, start.getMinute(), start.getSecond()))
  assert.deepEqual(l.cycles.map(x => x.pillar.han), native.getDaYun(9).slice(1).map(x => x.getGanZhi()))
  for (let i = 1; i < l.cycles.length; i++) assert.equal(l.cycles[i - 1].end, l.cycles[i].start)
  luckCases++
}
// Hand-calculated conversion: exactly 3 days on minute-truncated clocks is exactly 1 year of start age.
for (const [date, time, gender] of [['2026-02-07', '03:02', 'female'], ['2026-03-02', '20:59', 'male']] as const) {
  const l = bazi(input(date, time, 420, 'zi', gender)).luck!
  assert.deepEqual([l.years, l.months, l.days, l.hours], [1, 0, 0, 0])
}

const summary = {
  version: BAZI_VERSION, sources: reference.provenance,
  hkoSeconds: statistics(hkoErrors), jplTtSecondsWithSameDeltaTModel: statistics(ttErrors), contemporaryJplUtcSeconds: statistics(currentUtcErrors),
  futureDeltaTModelSpreadSeconds: statistics(futureUt1Differences), equationOfTimeSeconds: eotStats,
  dailyCases, minuteCases, unknownCases, boundaryCases, exactMinuteCases, tenGodPairs: 100, luckCases,
  limitations: ['TT comparison isolates solar longitude using the application Delta T model; it does not independently validate future UTC.', 'HKO times are rounded to minutes.', 'The solar-clock error bound describes the tested reference samples, not a mathematical bound for every instant.', 'Civil UTC offset at birth is supplied by the user; historical zone/DST lookup and predictive validity of divination are outside this audit.'],
}
mkdirSync(new URL('../out/bazi-audit/', import.meta.url), { recursive: true })
writeFileSync(new URL('../out/bazi-audit/summary.json', import.meta.url), JSON.stringify(summary, null, 2) + '\n')
console.log(JSON.stringify({ ...summary, sources: undefined, limitations: undefined }, null, 2))
console.log('BaZi independent accuracy audit passed.')
