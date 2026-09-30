// "Test it yourself": one's own journal moods (1–5) set against what the almanac and the site say about each day, with a
// weekday/weekend comparison as the control (it often does show a difference, so the method visibly can find one). Each
// comparison is the difference of two means with a permutation test (two-sided, seeded, so it reads the same every time).
import { toLunar } from './lunar.ts'
import { almanac, birthBranch, meet } from './almanac.ts'
import { cardOfDay } from './tarot.ts'

type T = [string, string] // [vi, en]
export type Group = { label: T; n: number; mean: number }
export type Verdict = 'few' | 'none' | 'maybe' | 'clear'
export type Test = { key: string; name: T; a: Group; b: Group; diff: number; p: number | null; verdict: Verdict; control?: boolean }
/** Fewest days in each group before a comparison is read. */
export const MIN_PER_GROUP = 8

/** Split the moods by a yes/no question about each day; the test of the difference in means. */
function test(key: string, name: T, labels: [T, T], rows: { day: string; mood: number }[], side: (y: number, m: number, d: number) => boolean | null, control = false): Test {
  const A: number[] = [], B: number[] = []
  for (const r of rows) { const [y, m, d] = r.day.split('-').map(Number), s = side(y, m, d); if (s === true) A.push(r.mood); else if (s === false) B.push(r.mood) }
  const mean = (x: number[]) => (x.length ? x.reduce((s, v) => s + v, 0) / x.length : 0)
  const a = { label: labels[0], n: A.length, mean: mean(A) }, b = { label: labels[1], n: B.length, mean: mean(B) }, diff = a.mean - b.mean
  if (A.length < MIN_PER_GROUP || B.length < MIN_PER_GROUP) return { key, name, a, b, diff, p: null, verdict: 'few', control }
  // shuffle the labels many times: how often is a difference at least this large by chance alone?
  const all = [...A, ...B], rnd = rng(key.length * 7919 + all.length), N = 4000
  let hits = 0
  for (let i = 0; i < N; i++) {
    for (let j = all.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [all[j], all[k]] = [all[k], all[j]] }
    let s = 0
    for (let j = 0; j < A.length; j++) s += all[j]
    const d = s / A.length - (all.reduce((t, v) => t + v, 0) - s) / B.length
    if (Math.abs(d) >= Math.abs(diff) - 1e-9) hits++
  }
  const p = (hits + 1) / (N + 1)
  return { key, name, a, b, diff, p, verdict: p < 0.01 ? 'clear' : p < 0.05 ? 'maybe' : 'none', control }
}
function rng(seed: number) { let t = seed >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296 } }

/** The comparisons for a person's moods; `birth` (YYYY-MM-DD, or '') for the ones that depend on it. */
export function moodTests(rows: { day: string; mood: number }[], birth: string): Test[] {
  const out = [
    test('weekend', ['Cuối tuần và ngày thường (đối chứng)', 'Weekends and weekdays (the control)'], [['Thứ Bảy, Chủ nhật', 'Saturday, Sunday'], ['Thứ Hai đến thứ Sáu', 'Monday to Friday']], rows,
      (y, m, d) => [0, 6].includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay()), true),
    test('good', ['Ngày Hoàng đạo và Hắc đạo', 'Auspicious and inauspicious days'], [['Hoàng đạo', 'Hoàng đạo'], ['Hắc đạo', 'Hắc đạo']], rows, (y, m, d) => almanac(y, m, d).good),
    test('full', ['Quanh ngày rằm và các ngày khác', 'Around the full moon and other days'], [['Âm lịch 14–16', 'Lunar 14th–16th'], ['Các ngày khác', 'Other days']], rows, (y, m, d) => { const l = toLunar(d, m, y).day; return l >= 14 && l <= 16 }),
    test('card', ['Lá bài hôm nay xuôi và ngược', 'Card of the day upright and reversed'], [['Xuôi', 'Upright'], ['Ngược', 'Reversed']], rows, (y, m, d) => !cardOfDay(`${y}-${m}-${d}`, birth)[1]),
  ]
  if (birth) out.splice(2, 0, test('clash', ['Ngày xung tuổi và các ngày khác', 'Days that clash with your year and other days'], [['Ngày xung tuổi', 'Clashing days'], ['Các ngày khác', 'Other days']], rows,
    (y, m, d) => meet(birthBranch(birth), almanac(y, m, d).dayBranch) === 'clash'))
  return out
}
