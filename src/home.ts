import type { Birthday } from './home-context.ts'

export const vietnamDay = (ms = Date.now()) => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
export function calendarDate(value: string | null) {
  if (!value || !/^(18|19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(+date) && date.toISOString().slice(0, 10) === value ? { y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate() } : null
}
export const TOOLS = ['natal', 'tuvi', 'year', 'num', 'tarot', 'iching', 'couple', 'map'] as const
export type Tool = typeof TOOLS[number]
export const toolNames: Record<Tool, [string, string]> = {
  natal: ['Birth chart', 'Bản đồ sao'], tuvi: ['Tử Vi', 'Tử Vi'], year: ['Your year', 'Năm của bạn'], num: ['Numerology', 'Thần số học'],
  tarot: ['Tarot', 'Tarot'], iching: ['I Ching', 'Kinh Dịch'], couple: ['Compatibility', 'Tương hợp'], map: ['Star map', 'Bản đồ bầu trời'],
}
export function toolLink(kind: string, reading?: number) {
  const tool = kind === 'numerology' ? 'num' : kind === '' ? 'natal' : kind
  if (!TOOLS.includes(tool as Tool)) return null
  return `${['tuvi', 'natal', 'year', 'num'].includes(tool) ? '/cua-toi' : '/kham-pha'}${reading ? `?reading=${reading}` : ''}#${tool}`
}
/** Anniversary dates are civil days, independent of the browser's timezone. Feb 29 uses Feb 28 in a common year. */
export function upcomingBirthdays(people: Birthday[], today = vietnamDay()) {
  const start = Date.parse(today + 'T00:00:00Z'), year = +today.slice(0, 4)
  return people.flatMap(person => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(person.date)) return []
    const birth = new Date(person.date + 'T00:00:00Z')
    if (!Number.isFinite(+birth) || birth.toISOString().slice(0, 10) !== person.date || person.date > today) return []
    const anniversary = (y: number) => Date.UTC(y, birth.getUTCMonth(), Math.min(birth.getUTCDate(), new Date(Date.UTC(y, birth.getUTCMonth() + 1, 0)).getUTCDate()))
    let at = anniversary(year)
    if (at < start) at = anniversary(year + 1)
    return [{ person, day: new Date(at).toISOString().slice(0, 10), days: Math.round((at - start) / 864e5) }]
  }).sort((a, b) => a.days - b.days || a.person.id - b.person.id)
}
