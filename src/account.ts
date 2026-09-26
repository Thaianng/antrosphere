// Sign in with Google to keep personal settings the same on every device. Settings live in localStorage as before; when
// signed in, what's on the server wins on load (reloading once if it changed anything), and local changes are pushed a few
// seconds later. No account needed for anything else.
import { LANG } from './i18n.ts'

const KEYS = ['lang', 'lite', 'skyPlace', 'issReminders', 'layers']
const vi = LANG === 'vi'
const $ = (id: string) => document.getElementById(id)!
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }
const snapshot = () => Object.fromEntries(KEYS.map((k) => [k, get(k)]).filter(([, v]) => v !== null))

type Me = { name: string; email: string; picture: string } | null
export async function initAccount() {
  const box = $('account')
  let me: Me
  try {
    const r = await fetch('/api/me', { credentials: 'same-origin' })
    if (!r.ok) return // no API here (vite dev): no account section
    me = (await r.json() as { user: Me }).user
  } catch { return }
  box.hidden = false
  $('acc-in').hidden = !me
  $('acc-out').hidden = !!me
  $('acc-login').onclick = () => (location.href = `/api/auth/login?return=${encodeURIComponent(location.href)}`)
  if (!me) return
  Object.assign($('acc-pic') as HTMLImageElement, { src: me.picture, hidden: !me.picture })
  $('acc-name').textContent = me.name
  $('acc-email').textContent = me.email
  const send = (method: string, body?: unknown) => fetch(`/api/${method === 'DELETE' ? 'me' : 'settings'}`, { method, credentials: 'same-origin', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  $('acc-logout').onclick = async () => { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); location.reload() }
  $('acc-delete').onclick = async () => {
    if (!confirm(vi ? 'Xoá tài khoản và mọi cài đặt đã đồng bộ? Không thể hoàn tác. (Cài đặt trên máy này vẫn giữ.)' : 'Delete your account and all synced settings? This can’t be undone. (Settings on this device stay.)')) return
    await send('DELETE'); location.reload()
  }

  // pull: the server's copy wins; reload once if it changed something this page read at startup
  let last = JSON.stringify(snapshot())
  const r = await fetch('/api/settings', { credentials: 'same-origin' })
  const remote = r.ok ? (await r.json() as { data: Record<string, string> | null }).data : null
  if (remote) {
    let changed = false
    for (const k of KEYS) {
      const v = remote[k]
      if (v === undefined || v === get(k)) continue
      try { localStorage.setItem(k, v); changed = true } catch {}
    }
    last = JSON.stringify(snapshot())
    if (changed && !sessionStorage.getItem('synced')) { sessionStorage.setItem('synced', '1'); location.reload(); return }
  } else await send('PUT', { data: snapshot() }) // first sign-in: this device's settings become the account's
  // push: anything changed locally goes up within a few seconds, and on leaving the page
  const push = () => { const now = JSON.stringify(snapshot()); if (now !== last) { last = now; send('PUT', { data: JSON.parse(now) }) } }
  setInterval(push, 5000)
  addEventListener('pagehide', push)
}
