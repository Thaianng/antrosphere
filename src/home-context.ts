/** Read-only account context shared by the landing and the app; never opens a profile dialog or writes settings. */
export type Account = { name: string; email: string; picture: string }
export type Birthday = { id: number; name: string; date: string; time: string | null; place: string | null; lat: number | null; lon: number | null; gender: 'male' | 'female' | null; self: boolean }
export type HomeContext = {
  birthdays: Birthday[]
  journal: { today: boolean; months: { month: string; count: number }[] }
  reading: { id: number; kind: string; status: string; created: number } | null
}
let account: Promise<{ available: boolean; user: Account | null }> | undefined
let home: Promise<HomeContext | null> | undefined
const timeout = () => typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(5000) : undefined
export function readAccount() {
  return account ??= fetch('/api/me', { credentials: 'same-origin', signal: timeout() }).then(async r => ({
    available: r.ok, user: r.ok ? (await r.json() as { user: Account | null }).user : null,
  })).catch(() => ({ available: false, user: null }))
}
export function readHome(refresh = false) {
  if (refresh) home = undefined
  return home ??= readAccount().then(async ({ user }) => {
    if (!user) return null
    const r = await fetch('/api/home', { credentials: 'same-origin', signal: timeout() })
    return r.ok ? await r.json() as HomeContext : null
  }).catch(() => null)
}
