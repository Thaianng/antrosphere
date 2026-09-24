// Offline cache. Static assets and map tiles: cache-first (they never change under the same URL —
// bump STATIC when a texture is replaced). Page, TLEs, live clouds and the live Sun: network only.
const STATIC = 'atlas-static-v1', TILES = 'atlas-tiles-v1', MAX_TILES = 4000

self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== STATIC && k !== TILES) await caches.delete(k)
  await self.clients.claim()
})()))

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return
  const u = new URL(e.request.url)
  const tile = u.hostname === 'tiles.maps.eox.at' || (u.hostname === 'trek.nasa.gov' && u.pathname.startsWith('/tiles/'))
  const asset = u.origin === location.origin && /\/(assets|textures|models|draco)\/|\/data\/stars\.json$/.test(u.pathname)
  if (tile || asset) e.respondWith(cacheFirst(e.request, tile ? TILES : STATIC))
})

async function cacheFirst(req, name) {
  const cache = await caches.open(name)
  const hit = await cache.match(req)
  if (hit) return hit
  const res = await fetch(req)
  if (res.ok) {
    await cache.put(req, res.clone())
    if (name === TILES && Math.random() < 0.02) trim(cache)
  }
  return res
}
async function trim(cache) {
  const keys = await cache.keys() // insertion order ≈ oldest first
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_TILES))) await cache.delete(k)
}
