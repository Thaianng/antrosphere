// Network check: every tile source serves its declared top level and nothing deeper is left unused.
// A declared level the server lacks makes every tile below it fail (Mars was stuck at the base map this way).
import assert from 'node:assert/strict'
import { build } from 'rolldown'
import { setDefaultResultOrder } from 'node:dns'
setDefaultResultOrder('ipv4first') // some tile hosts publish IPv6 addresses that are unreachable here
const { output } = await build({ input: 'src/tile-sources.ts', output: { format: 'esm' }, write: false })
const { TILE_SOURCES } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'))
// 'ok' | 'missing' | 'unreachable' (network error: reported, not a failure of the declared levels)
const probe = async (url) => { try { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); return r.ok && /image/.test(r.headers.get('content-type') ?? '') ? 'ok' : 'missing' } catch { return 'unreachable' } }
// Spread-out sites (equator, Gale, Jezero, mid-latitudes): mosaics with gaps (CTX) still hit data somewhere.
const SITES = [[0, 0], [0, 90], [0, -90], [-5.4, 137.8], [18.4, 77.6], [-30, 60], [20, -60], [40, 150]]
const any = async (url, z) => {
  const r = await Promise.all(SITES.map(([lat, lon]) => probe(url(z, Math.floor((90 - lat) / 180 * 2 ** z), Math.floor((lon + 180) / 360 * 2 ** (z + 1))))))
  return r.includes('ok') ? 'ok' : r.every(x => x === 'unreachable') ? 'unreachable' : 'missing'
}
const failures = []
for (const [id, src] of Object.entries(TILE_SOURCES)) {
  const layers = [['imagery', src.url, src.maxLevel, id !== 'earth'], ['detail', src.detail?.url, src.detail?.maxLevel, true], ['dem', src.dem?.kind === 'gray8' && src.dem.url, src.dem?.maxLevel, true]]
  for (const [name, url, top, exact] of layers) {
    if (!url) continue
    const at = await any(url, top)
    if (at === 'unreachable') { console.log(`skip ${id} ${name}: server unreachable from here`); continue }
    if (at === 'missing') failures.push(`${id} ${name}: level ${top} is not served`)
    else if (exact && await any(url, top + 1) === 'ok') failures.push(`${id} ${name}: level ${top + 1} exists, raise maxLevel`)
    else console.log(`ok ${id} ${name} → level ${top}`)
  }
}
assert.deepEqual(failures, [], failures.join('\n'))
console.log('PASS: every tile source matches its servers.')
