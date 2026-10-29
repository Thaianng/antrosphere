import assert from 'node:assert/strict'
import { createDetailTextureSlot } from '../src/planet-detail-texture.ts'

const texture = (name: string) => ({ name, disposed: false, dispose() { this.disposed = true } })
const requests = new Map<string, (value: ReturnType<typeof texture>) => void>()
const detail = createDetailTextureSlot<ReturnType<typeof texture>>(file => new Promise(resolve => requests.set(file, resolve)))
const baseA = texture('preview A'), baseB = texture('base B'), slotA = { value: baseA }, slotB = { value: baseB }
detail.focus({ id: 'a', file: 'a.webp', slot: slotA })
detail.focus({ id: 'b', file: 'b.webp', slot: slotB })
const stale = texture('stale A'); requests.get('a.webp')!(stale); await Promise.resolve()
assert(stale.disposed, 'A late download must release its texture instead of becoming an invisible GPU allocation')
assert.equal(slotA.value, baseA)
const hdB = texture('HD B'); requests.get('b.webp')!(hdB); await Promise.resolve()
assert.equal(slotB.value, hdB)
const lateBase = texture('late base B'); detail.setBase('b', slotB, lateBase)
assert.equal(slotB.value, hdB, 'A slower base map must not overwrite the high-resolution map')
detail.focus(null)
assert.equal(slotB.value, lateBase)
assert(hdB.disposed, 'Leaving a body releases its high-resolution map')
assert.equal(detail.state(), null)
const failing = createDetailTextureSlot(async () => { throw new Error('offline') })
failing.focus({ id: 'a', file: '404.webp', slot: slotA }); await Promise.resolve(); await Promise.resolve()
assert.equal(slotA.value, baseA)
assert.equal(failing.state()?.failed, true, 'Offline inspection keeps the base map without a hot retry loop')

// An 8K network/decode failure should fall back once, with no per-frame retry storm.
const fallbackRequests: string[] = []
const fallbackHD = texture('4K fallback')
const fallback = createDetailTextureSlot(async file => {
  fallbackRequests.push(file)
  if (file === '8k.webp') throw new Error('8K unavailable')
  return fallbackHD
})
const fallbackRequest = { id: 'a', file: '8k.webp', fallbacks: ['4k.webp'], slot: slotA }
fallback.focus(fallbackRequest)
await Promise.resolve(); await Promise.resolve(); await Promise.resolve()
assert.equal(slotA.value, fallbackHD)
assert.deepEqual(fallbackRequests, ['8k.webp', '4k.webp'])
assert.equal(fallback.state()?.failed, false)
assert.equal(fallback.state()?.file, '4k.webp', 'Diagnostics report the map actually attached after fallback')
fallback.focus(fallbackRequest)
assert.equal(fallbackRequests.length, 2)
fallback.dispose()
assert.equal(slotA.value, baseA)
assert(fallbackHD.disposed)

// Stale failures may not start another large download after focus has changed.
let rejectOld!: (reason: Error) => void
const staleRequests: string[] = []
const staleFailure = createDetailTextureSlot<ReturnType<typeof texture>>(file => {
  staleRequests.push(file)
  return new Promise((_resolve, reject) => { rejectOld = reject })
})
staleFailure.focus({ id: 'a', file: 'old8k.webp', fallbacks: ['old4k.webp'], slot: slotA })
staleFailure.focus(null)
rejectOld(new Error('late error'))
await Promise.resolve(); await Promise.resolve()
assert.deepEqual(staleRequests, ['old8k.webp'])
assert.equal(slotA.value, baseA)

// A recreated material for the same body/file is a new owner of the texture.
const slotReloads: ReturnType<typeof texture>[] = []
const recreated = createDetailTextureSlot(async () => { const t = texture('detail'); slotReloads.push(t); return t })
const firstSlot = { value: baseA }, replacementSlot = { value: baseB }
recreated.focus({ id: 'a', file: 'same.webp', slot: firstSlot })
await Promise.resolve()
recreated.focus({ id: 'a', file: 'same.webp', slot: replacementSlot })
await Promise.resolve()
assert.equal(firstSlot.value, baseA)
assert(slotReloads[0].disposed)
assert.equal(replacementSlot.value, slotReloads[1])
recreated.setBase('a', firstSlot, lateBase)
recreated.dispose()
assert.equal(replacementSlot.value, baseB, 'A late update to an old uniform slot must not change the new slot’s base')

// Promise adapters can also throw before returning a promise.
const synchronous = createDetailTextureSlot<ReturnType<typeof texture>>(() => { throw new Error('decode setup failed') })
assert.doesNotThrow(() => synchronous.focus({ id: 'a', file: 'broken.webp', slot: slotA }))
await Promise.resolve()
assert.equal(synchronous.state()?.failed, true)

// Exhausting both tiers retains a base that may itself arrive during the failed download.
const offlineRequests: string[] = []
const offline = createDetailTextureSlot<ReturnType<typeof texture>>(async file => { offlineRequests.push(file); throw new Error('offline') })
const offlineSlot = { value: baseA }, offlineRequest = { id: 'a', file: 'offline8k.webp', fallbacks: ['offline4k.webp'], slot: offlineSlot }
offline.focus(offlineRequest)
offline.setBase('a', offlineSlot, lateBase)
await Promise.resolve(); await Promise.resolve(); await Promise.resolve()
for (let frame = 0; frame < 20; frame++) offline.focus(offlineRequest)
assert.deepEqual(offlineRequests, ['offline8k.webp', 'offline4k.webp'])
assert.equal(offline.state()?.failed, true)
assert.equal(offlineSlot.value, lateBase)
offline.dispose()
assert.equal(offlineSlot.value, lateBase)
assert.equal(lateBase.disposed, false, 'Base textures belong to the caller, including after complete tier failure')
console.log('PASS: one resident detail map, bounded tier fallback, stale results/errors, material ownership, base-map races and offline preservation.')
