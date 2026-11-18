// Export the atlas's Solar System bodies (src/bodies.ts) as JSON for the Unreal app: node unreal/tests/export_bodies.mjs
// Uses Vite's SSR loader so the TypeScript sources import exactly as in the web build.
import { createServer } from 'vite'
import { writeFileSync, mkdirSync } from 'node:fs'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const { BODIES, FEATURES } = await server.ssrLoadModule('/src/bodies.ts')
  const keep = ['id', 'name', 'kind', 'parent', 'radius', 'flat', 'tex', 'airless', 'pole', 'el', 'small', 'moon', 'atmo', 'rings', 'tint', 'desc', 'facts', 'model', 'norad', 'probe']
  const bodies = BODIES.filter(b => ['star', 'planet', 'dwarf', 'moon', 'asteroid', 'comet', 'satellite'].includes(b.kind))
    .map(b => Object.fromEntries(keep.filter(k => b[k] !== undefined && typeof b[k] !== 'function').map(k => [k, b[k]])))
  mkdirSync('unreal/Antrosphere/Data', { recursive: true })
  writeFileSync('unreal/Antrosphere/Data/bodies.json', JSON.stringify({ bodies, features: FEATURES }, null, 1))
  const kinds = {}
  for (const b of bodies) kinds[b.kind] = (kinds[b.kind] ?? 0) + 1
  console.log('bodies', bodies.length, kinds)
  console.log('sample moon', JSON.stringify(bodies.find(b => b.id === 'io') ?? bodies.find(b => b.kind === 'moon' && b.id !== 'moon')).slice(0, 400))
} finally { await server.close() }
