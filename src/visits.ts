import { vietnamDay } from './home.ts'
import type { UsageEvent } from './usage-schema.ts'

export const getLocal = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }
export const setLocal = (key: string, value: string) => { try { localStorage.setItem(key, value) } catch { /* browsing still works */ } }
const newId = () => {
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16)); bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
export function startVisit(site: 'atlas' | 'calendar') {
  const previousDay = getLocal(`${site}-last-visit`), returning = !!previousDay || (site === 'calendar' && !!getLocal('calendar-welcomed-v1'))
  setLocal(`${site}-last-visit`, vietnamDay())
  const privacy = navigator as Navigator & { globalPrivacyControl?: boolean }
  const enabled = navigator.doNotTrack !== '1' && !privacy.globalPrivacyControl && getLocal('usage-off') !== '1'
  let id = getLocal(`${site}-usage-id`)
  if (enabled && !id) { id = newId(); setLocal(`${site}-usage-id`, id); if (getLocal(`${site}-usage-id`) !== id) id = null }
  const sent = new Set<string>(), queue: UsageEvent[] = []
  let timer = 0, day = vietnamDay(), currentPage: UsageEvent['page'] | null = null
  const flush = () => {
    clearTimeout(timer)
    if (!id || !queue.length) return
    const body = JSON.stringify({ id, site, events: queue.splice(0, 24) })
    void fetch('/api/usage', { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'Content-Type': 'application/json' }, body }).catch(() => {})
    if (queue.length) timer = window.setTimeout(flush, 400)
  }
  const emit = (page: UsageEvent['page'], event: UsageEvent['event'], target: UsageEvent['target']) => {
    const key = `${page}|${event}|${target}`
    if (sent.has(key)) return
    sent.add(key); queue.push({ page, event, target })
  }
  const track = (page: UsageEvent['page'], event: UsageEvent['event'], target: UsageEvent['target'] = 'none') => {
    if (!enabled || !id) return
    if (day !== vietnamDay()) {
      day = vietnamDay(); sent.clear()
      if (currentPage && event !== 'view') emit(currentPage, 'view', 'none')
    }
    if (event === 'view') currentPage = page
    emit(page, event, target); clearTimeout(timer); timer = window.setTimeout(flush, 400)
  }
  addEventListener('pagehide', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
    else if (currentPage && day !== vietnamDay()) track(currentPage, 'view')
  })
  return {
    returning, previousDay, track,
  }
}
