/** Fixed dimensions only: no names, dates of birth, locations, journal contents or questions. */
export const SITES = ['atlas', 'calendar'] as const
export const PAGES = ['landing', 'atlas', 'calendar', 'personal', 'explore'] as const
export const EVENTS = ['view', 'enter', 'feature', 'complete'] as const
export const TARGETS = ['none', 'calendar', 'today', 'journal', 'lookback', 'birthdays', 'natal', 'tuvi', 'bazi', 'year', 'num', 'tarot', 'iching', 'couple', 'map', 'sky', 'events', 'iss', 'resume', 'earth', 'saturn', 'milkyway', 'tour', 'other'] as const
export type UsageEvent = { page: typeof PAGES[number]; event: typeof EVENTS[number]; target: typeof TARGETS[number] }
export function cleanUsage(input: unknown): { id: string; site: typeof SITES[number]; events: UsageEvent[] } | null {
  const b = input as Record<string, unknown> | null
  if (!b || typeof b.id !== 'string' || !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/.test(b.id) || !SITES.includes(b.site as typeof SITES[number]) || !Array.isArray(b.events) || !b.events.length || b.events.length > 24) return null
  const events: UsageEvent[] = []
  for (const raw of b.events) {
    const e = raw as UsageEvent | null
    if (!e || !PAGES.includes(e.page) || !EVENTS.includes(e.event) || !TARGETS.includes(e.target)) return null
    if (b.site === 'atlas' ? !['landing', 'atlas'].includes(e.page) : e.page === 'atlas') return null
    events.push({ page: e.page, event: e.event, target: e.target })
  }
  return { id: b.id, site: b.site as typeof SITES[number], events }
}
