import assert from 'node:assert/strict'
import { Solar } from 'lunar-typescript'
import { bazi, baziTerms, cleanBazi, tenGod, annualPillar, equationOfTime, type BaziInput } from './bazi.ts'
import { cleanBaziReading, baziFacts, baziRequest } from './bazi-reading.ts'
import { askRequest } from './ask.ts'

const birth = (o: Partial<BaziInput> = {}): BaziInput => ({ date: '2026-02-16', time: '12:00', tz: 420, gender: 'male', dayBoundary: 'zi', clock: 'civil', longitude: null, ...o })
const names = (b: BaziInput) => bazi(b).stable.map(p => p?.name ?? null)
assert.deepEqual(names(birth()), ['Bính Ngọ', 'Canh Dần', 'Tân Dậu', 'Giáp Ngọ'])
assert.equal(bazi(birth()).dayMaster, 7)
assert.deepEqual(names(birth({ date: '2000-01-07' })), ['Kỷ Mão', 'Đinh Sửu', 'Giáp Tý', 'Canh Ngọ'])

// HKO Almanac 2026: Lập xuân 04 February 04:02 Hong Kong time, 03:02 Vietnam time.
assert.equal(new Date(baziTerms(2026).find(t => t.index === 21)!.utc).toISOString(), '2026-02-03T20:02:08.000Z')
assert.deepEqual(names(birth({ date: '2026-02-04', time: '03:01' })).slice(0, 2), ['Ất Tỵ', 'Kỷ Sửu'])
assert.deepEqual(names(birth({ date: '2026-02-04', time: '03:03' })).slice(0, 2), ['Bính Ngọ', 'Canh Dần'])
assert.ok(bazi(birth({ date: '2026-02-04', time: '03:03' })).nearTerm)
// One instant, different local clocks: only year/month are guaranteed to agree.
assert.deepEqual(names(birth({ date: '2026-02-04', time: '03:30' })).slice(0, 2), names(birth({ date: '2026-02-03', time: '12:30', tz: -480 })).slice(0, 2))
assert.equal(names(birth({ date: '2026-02-04', time: '03:30' }))[3], 'Bính Dần')
assert.equal(names(birth({ date: '2026-02-04', time: '04:30', tz: 480 }))[3], 'Bính Dần')
assert.notEqual(names(birth({ time: '00:30', tz: 420 }))[3], names(birth({ time: '01:30', tz: 480 }))[3])

assert.deepEqual(names(birth({ date: '2026-06-01', time: '23:30' })).slice(2), ['Đinh Mùi', 'Canh Tý'])
assert.deepEqual(names(birth({ date: '2026-06-01', time: '23:30', dayBoundary: 'midnight' })).slice(2), ['Bính Ngọ', 'Canh Tý'])
assert.deepEqual(names(birth({ date: '2026-06-02', time: '00:00' })).slice(2), ['Đinh Mùi', 'Canh Tý'])
assert.equal(names(birth({ date: '2026-06-02', time: '01:00' }))[3], 'Tân Sửu')

// Compare the independently composed four pillars with the upstream engine in its native UTC+8 clock.
for (const [y, m, d] of [[1900, 1, 1], [1945, 9, 2], [2000, 1, 7], [2024, 2, 29], [2026, 12, 31], [2099, 12, 31]]) {
  for (const hour of [0, 1, 12, 22, 23]) for (const boundary of ['zi', 'midnight'] as const) {
    const e = Solar.fromYmdHms(y, m, d, hour, 30, 0).getLunar().getEightChar()
    e.setSect(boundary === 'zi' ? 1 : 2)
    const date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const c = bazi(birth({ date, time: `${String(hour).padStart(2, '0')}:30`, tz: 480, dayBoundary: boundary }))
    assert.deepEqual(c.stable.map(p => p!.han), [e.getYear(), e.getMonth(), e.getDay(), e.getTime()], `${date} ${hour} ${boundary}`)
  }
}
// Exercise every month transition at three widely separated years and across date-changing UTC offsets.
for (const year of [1900, 2026, 2099]) for (const term of baziTerms(year)) for (const tz of [-720, 420, 480, 840]) {
  const at = (utc: number) => {
    const iso = new Date(utc + tz * 60e3).toISOString()
    return bazi(birth({ date: iso.slice(0, 10), time: iso.slice(11, 16), tz }))
  }
  const before = at(Math.floor(term.utc / 60e3) * 60e3 - 60e3), after = at(Math.ceil(term.utc / 60e3) * 60e3)
  assert.equal(before.stable[1]!.branch, (term.branch + 11) % 12)
  assert.equal(after.stable[1]!.branch, term.branch)
  if (term.index === 21) assert.notEqual(before.stable[0]!.name, after.stable[0]!.name)
  else assert.equal(before.stable[0]!.name, after.stable[0]!.name)
}
const mutated = baziTerms(2026); mutated[0].utc = 0
assert.notEqual(baziTerms(2026)[0].utc, 0)

const unknown = bazi(birth({ time: null }))
assert.equal(unknown.pillars[3].length, 0)
assert.equal(unknown.pillars[2].length, 2)
assert.equal(unknown.dayMaster, null)
assert.equal(unknown.luck, null)
assert.equal(bazi(birth({ time: null, dayBoundary: 'midnight' })).dayMaster, 7)
const transitionDay = bazi(birth({ date: '2026-02-04', time: null }))
assert.equal(transitionDay.pillars[0].length, 2)
assert.equal(transitionDay.pillars[1].length, 2)

const solar = bazi(birth({ clock: 'solar', longitude: 125 }))
assert.equal(solar.stable[0]!.name, 'Bính Ngọ')
assert.equal(solar.stable[1]!.name, 'Canh Dần')
assert.equal(solar.stable[3]!.branch, 7) // local apparent solar clock passes 13:00
assert.equal(bazi(birth({ date: '2026-06-01', time: '00:01', clock: 'solar', longitude: 90, dayBoundary: 'midnight' })).clock!.date, '2026-05-31')
// JPL DE440s reference: the old Fourier approximation made this a Mùi hour instead of Ngọ.
assert.ok(Math.abs(equationOfTime(Date.UTC(2026, 0, 15, 12)) - -9.392620934) * 60 < 5)
assert.equal(bazi(birth({ date: '2026-01-15', time: '13:09', clock: 'solar', longitude: 105 })).stable[3]!.branch, 6)

// All ten gods for a Giáp day master; changing the day master's polarity changes same/opposite classification.
assert.deepEqual(Array.from({ length: 10 }, (_, i) => tenGod(0, i)), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
assert.equal(tenGod(1, 0), 1)
assert.equal(tenGod(7, 9), 2)
assert.equal(annualPillar(2026).name, 'Bính Ngọ')
const luck = bazi(birth()).luck!
assert.equal(luck.forward, true)
assert.equal(luck.cycles[0].pillar.name, 'Tân Mão')
assert.equal(luck.cycles[0].end, luck.cycles[1].start)
assert.ok(luck.start > Date.parse('2026-02-16'))
assert.equal(bazi(birth({ gender: 'female' })).luck!.forward, false)
assert.equal(bazi(birth({ date: '2025-07-10' })).luck!.forward, false)
assert.equal(bazi(birth({ date: '2025-07-10', gender: 'female' })).luck!.forward, true)
assert.equal(bazi(birth({ gender: null })).luck, null)
for (const [date, time, gender] of [['2026-02-16', '12:00', 'male'], ['2026-03-05', '21:59', 'male'], ['2025-07-10', '23:30', 'female'], ['2000-01-07', '12:00', 'male'], ['1900-01-01', '00:00', 'male'], ['2099-12-31', '23:30', 'female']] as const) {
  const [y, m, d] = date.split('-').map(Number), [h, min] = time.split(':').map(Number)
  const upstreamYun = Solar.fromYmdHms(y, m, d, h, min, 0).getLunar().getEightChar().getYun(gender === 'male' ? 1 : 0, 2)
  const nativeLuck = bazi(birth({ date, time, gender, tz: 480 })).luck!
  assert.deepEqual([nativeLuck.years, nativeLuck.months, nativeLuck.days, nativeLuck.hours], [upstreamYun.getStartYear(), upstreamYun.getStartMonth(), upstreamYun.getStartDay(), upstreamYun.getStartHour()], `${date} ${time} luck`)
}
assert.equal(baziTerms(2199).length, 12)
assert.equal(baziTerms(2200).length, 12)

for (const invalid of [{ date: '2026-02-30' }, { date: '1899-01-01' }, { time: '24:00' }, { time: undefined }, { tz: NaN }, { tz: 900 }, { gender: 'x' }, { clock: 'solar' }, { longitude: Infinity }, { dayBoundary: 'other' }]) {
  assert.equal(cleanBazi({ ...birth(), ...invalid }), null, JSON.stringify(invalid))
}
assert.throws(() => bazi({ ...birth(), date: 'invalid' }))
// the AI reading: the request is checked and the chart worked out again on the server; the facts carry the judgement steps
const ask = { kind: 'bazi', name: 'An', date: '1990-06-01', time: '08:30', tz: 420, gender: 'male', dayBoundary: 'zi', clock: 'civil', longitude: null, view: 2026 }
const rb = cleanBaziReading(ask)!
assert.equal(rb.kind, 'bazi')
const fv = baziFacts(rb, 'vi')
for (const t of ['Năm: Canh Ngọ', 'Tháng: Tân Tỵ', 'Ngày: Đinh Dậu', 'Giờ: Giáp Thìn', 'Hỏa gặp tháng Hỏa → Vượng', 'Năm Ngọ (bản khí), Tháng Tỵ (bản khí)', 'Tỷ Kiếp 0/2, Thực Thương 0/3, Tài 2/2, Quan Sát 0/1, Ấn 1/1', 'Ất Dậu (can Thiên ấn, chi Thiên tài) ← có hiệu lực trong 2026']) assert.ok(fv.includes(t), t)
const rbu = cleanBaziReading({ ...ask, time: '', gender: null })!
assert.equal(rbu.time, '')
assert.ok(baziFacts(rbu, 'en').includes('Luck cycles: not calculated'))
for (const bad of [{ view: 1800 }, { view: 2026.5 }, { date: '2026-02-30' }, { time: '25:00' }, { clock: 'solar' }, { name: 'x'.repeat(61) }]) assert.equal(cleanBaziReading({ ...ask, ...bad }), null, JSON.stringify(bad))
assert.ok(baziRequest(rb, 'en', 'm').messages[0].content.includes('Day Master'))
assert.ok(askRequest(rb, 'vi', '## Tổng quan lá số\nx', [], 'Năm nay ra sao?', 'm').messages[1].content.startsWith('Lá số Bát tự:'))
console.log('Bát tự: golden charts, all month boundaries, UTC offsets, Zi schools, unknown hours, solar time, Ten Gods and luck cycles passed.')
