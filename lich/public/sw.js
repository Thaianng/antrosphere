// The Atlas Calendar's service worker: only for the morning note. The push carries nothing; the note is fetched from the
// server (signed in, by cookie), with a plain one if that fails. The page's language comes in the script's address.
const LANG = new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'vi'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('push', (e) => e.waitUntil((async () => {
  const n = await fetch(`/api/push/today?lang=${LANG}`, { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  await self.registration.showNotification(n?.title ?? 'Atlas Calendar', {
    body: n?.body ?? (LANG === 'en' ? 'See your day: the almanac, good hours and your card.' : 'Xem hôm nay của bạn: ngày tốt xấu, giờ hoàng đạo và lá bài.'),
    icon: '/icon.svg', badge: '/icon.svg', tag: 'daily', data: { url: n?.url ?? '/' },
  })
})()))
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil((async () => {
    const url = new URL(e.notification.data?.url ?? '/', location.origin).href
    for (const c of await self.clients.matchAll({ type: 'window' })) if (new URL(c.url).origin === location.origin) { await c.focus(); return c.navigate(url) }
    return self.clients.openWindow(url)
  })())
})
