// Re-download an attributed NASA asset: node scripts/fetch-spacecraft-assets.mjs voyager-detail
// With no names, verify/download every NASA model added by the spacecraft collection.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const manifest = JSON.parse(await readFile(new URL('../public/models/SPACECRAFT-ASSETS.json', import.meta.url), 'utf8'))
const requested = process.argv.slice(2)
for (const id of requested.length ? requested : Object.keys(manifest)) {
  const asset = manifest[id]
  if (!asset || !/^https:\/\/raw\.githubusercontent\.com\/nasa\/NASA-3D-Resources\//.test(asset.url)) throw new Error(`Unknown/untrusted spacecraft: ${id}`)
  const target = new URL(`../public/models/${id}.glb`, import.meta.url)
  const digest = bytes => createHash('sha256').update(bytes).digest('hex')
  const cached = await readFile(target).catch(() => null)
  if (cached && digest(cached) === asset.sha256) { console.log(id, 'verified cached asset'); continue }
  const response = await fetch(asset.url)
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (digest(bytes) !== asset.sha256) throw new Error(`${id}: upstream content changed; review source before replacing the manifest`)
  await writeFile(target, bytes); console.log(id, bytes.length, 'bytes')
}
