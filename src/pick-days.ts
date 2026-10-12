import { almanac, birthBranch, meet } from './almanac.ts'
import { toLunar } from './lunar.ts'

export const PURPOSES: { id: string; name: [string, string]; truc: number[]; avoid: number[]; strict: boolean; ghost: boolean }[] = [
  { id: 'wedding', name: ['Wedding, engagement', 'Cưới hỏi, ăn hỏi'], truc: [8, 4, 10, 2], avoid: [6, 7, 11, 1], strict: true, ghost: true },
  { id: 'open', name: ['Opening a shop or business', 'Khai trương, mở hàng'], truc: [8, 10, 2, 3], avoid: [6, 7, 11, 9], strict: true, ghost: true },
  { id: 'move', name: ['Moving house', 'Nhập trạch, chuyển nhà'], truc: [8, 10, 4, 2], avoid: [6, 7, 11, 5], strict: true, ghost: true },
  { id: 'build', name: ['Breaking ground, building', 'Động thổ, xây sửa nhà'], truc: [5, 8, 4, 3], avoid: [6, 7, 11, 0, 10], strict: true, ghost: true },
  { id: 'sign', name: ['Signing, agreements', 'Ký kết, giao dịch'], truc: [4, 8, 3, 2], avoid: [6, 7, 11], strict: false, ghost: false },
  { id: 'travel', name: ['Setting out on a journey', 'Xuất hành, đi xa'], truc: [0, 10, 8, 3], avoid: [6, 7, 11, 1, 4, 9], strict: true, ghost: false },
  { id: 'study', name: ['Starting school, a course', 'Nhập học, khai bút'], truc: [10, 8, 4, 3], avoid: [6, 7, 11], strict: false, ghost: false },
]
export type DayGate = { id: 'spirit' | 'truc' | 'taboo' | 'month' | 'age'; applies: boolean; pass: boolean }
export type DayAssessment = { date: string; y: number; m: number; d: number; a: ReturnType<typeof almanac>; l: ReturnType<typeof toLunar>; gates: DayGate[]; relation: ReturnType<typeof meet>; accepted: boolean; score: number }

/** The picker and its five physical gates use these same folk-almanac checks. No probability is assigned. */
export function assessDay(date: string, purpose: typeof PURPOSES[number], birth: string): DayAssessment {
  const [y, m, d] = date.split('-').map(Number), a = almanac(y, m, d), l = toLunar(d, m, y)
  const relation = birth ? meet(birthBranch(birth), a.dayBranch) : 'none'
  const gates: DayGate[] = [
    { id: 'spirit', applies: true, pass: a.good },
    { id: 'truc', applies: true, pass: !purpose.avoid.includes(a.truc) && purpose.truc.includes(a.truc) },
    { id: 'taboo', applies: purpose.strict, pass: !purpose.strict || !(a.tamNuong || a.nguyetKy) },
    { id: 'month', applies: purpose.ghost, pass: !purpose.ghost || l.month !== 7 || l.leap },
    { id: 'age', applies: !!birth, pass: relation !== 'clash' },
  ]
  return { date, y, m, d, a, l, gates, relation, accepted: gates.every(g => g.pass), score: 4 - purpose.truc.indexOf(a.truc) + (relation === 'trine' || relation === 'pair' ? 2 : 0) + ([0, 4].includes(a.spirit) ? 1 : 0) }
}

/** Tomorrow through the end of the requested span, retaining rejected days so the inspector can explain them. */
export function scanDays(today: string, count: number, purpose: typeof PURPOSES[number], birth: string): DayAssessment[] {
  const start = new Date(`${today}T00:00:00Z`)
  return Array.from({ length: count }, (_, i) => assessDay(new Date(+start + (i + 1) * 864e5).toISOString().slice(0, 10), purpose, birth))
}
