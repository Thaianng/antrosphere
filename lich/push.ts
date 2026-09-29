// "Remind me every morning": a web push subscription for the 7:00 note (the service worker in lich/public/sw.js shows it).
// Needs an account (the note reads the profile and saved birthdays); on an iPhone the page must first be added to the home screen.
type Ctx = { VI: boolean; L: (en: string, vi: string) => string }

export function pushToggle({ VI, L }: Ctx) {
  const box = document.createElement('div'), btn = document.createElement('button'), msg = document.createElement('small')
  box.className = 'td-push'; btn.type = 'button'; btn.className = 'pill alt'; msg.className = 'note'
  box.append(btn, msg)
  const ios = /iPhone|iPad/.test(navigator.userAgent)
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    if (!ios) { box.hidden = true; return box }
    btn.hidden = true
    msg.textContent = L('For a morning reminder on iPhone: Share → Add to Home Screen, then open the calendar from there.', 'Muốn nhận nhắc mỗi sáng trên iPhone: bấm Chia sẻ → Thêm vào MH chính, rồi mở lịch từ đó.')
    return box
  }
  const api = (path: string, method = 'GET', body?: unknown) => fetch(`/api/${path}`, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  const current = async () => (await navigator.serviceWorker.getRegistration('/'))?.pushManager.getSubscription() ?? null
  const show = (on: boolean, note = '') => {
    btn.textContent = on ? L('Turn off the morning reminder', 'Tắt nhắc mỗi sáng') : L('Remind me every morning (7:00)', 'Nhắc tôi mỗi sáng (7:00)')
    btn.setAttribute('aria-pressed', String(on))
    msg.textContent = note || (on ? L('A note at 7:00: the day, your age, birthdays and your card.', 'Mỗi 7:00 sáng: ngày tốt xấu, tuổi của bạn, sinh nhật người thân và lá bài hôm nay.') : '')
  }
  const on = async () => {
    const k = await api('push/key')
    if (k.status === 401) return show(false, L('Sign in first: the note is written from your profile.', 'Hãy đăng nhập trước: lời nhắc được viết theo hồ sơ của bạn.'))
    if (!k.ok) return show(false, L('Reminders aren’t available yet.', 'Tính năng nhắc chưa được bật.'))
    if (await Notification.requestPermission() !== 'granted') return show(false, L('Notifications are blocked for this site in your browser settings.', 'Trình duyệt đang chặn thông báo của trang này (xem trong cài đặt).'))
    const key = (await k.json() as { key: string }).key, raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    const reg = await navigator.serviceWorker.register(`/sw.js?lang=${VI ? 'vi' : 'en'}`, { scope: '/' })
    await navigator.serviceWorker.ready
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw })
    const r = await api('push', 'POST', { endpoint: sub.endpoint, lang: VI ? 'vi' : 'en' })
    if (!r.ok) { await sub.unsubscribe(); return show(false, r.status === 409 ? L('Reminders are on for 5 devices already; turn one off first.', 'Bạn đã bật nhắc trên 5 thiết bị; hãy tắt bớt một cái.') : L('Couldn’t turn it on, please try again.', 'Chưa bật được, bạn thử lại nhé.')) }
    show(true)
  }
  const off = async () => {
    const sub = await current()
    if (sub) { await api('push', 'DELETE', { endpoint: sub.endpoint }).catch(() => null); await sub.unsubscribe() }
    show(false)
  }
  btn.onclick = async () => {
    btn.disabled = true
    try { await (btn.getAttribute('aria-pressed') === 'true' ? off() : on()) } catch { show(false, L('Couldn’t turn it on, please try again.', 'Chưa bật được, bạn thử lại nhé.')) } finally { btn.disabled = false }
  }
  current().then((s) => show(!!s && Notification.permission === 'granted')).catch(() => show(false))
  return box
}
