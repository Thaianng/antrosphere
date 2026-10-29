// Verify/restore a NASA model: node scripts/fetch-spacecraft-assets.mjs voyager-detail
// Optional --rebuild re-downloads the source and repeats a recorded optimization pipeline.
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const manifest = JSON.parse(await readFile(new URL('../public/models/SPACECRAFT-ASSETS.json', import.meta.url), 'utf8'))
const rebuild = process.argv.includes('--rebuild'), requested = process.argv.slice(2).filter(arg => arg !== '--rebuild')
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
for (const id of requested.length ? requested : Object.keys(manifest)) {
  const asset = manifest[id]
  if (!asset || !/^https:\/\/(raw\.githubusercontent\.com\/nasa\/NASA-3D-Resources\/|assets\.science\.nasa\.gov\/)/.test(asset.url)) throw new Error(`Unknown/untrusted spacecraft: ${id}`)
  const target = new URL(`../public/models/${id}.glb`, import.meta.url), cached = await readFile(target).catch(() => null)
  if (!rebuild && cached && digest(cached) === asset.sha256) { console.log(id, 'verified cached asset'); continue }
  const response = await fetch(asset.url)
  if (!response.ok) throw new Error(`${id}: HTTP ${response.status}`)
  let bytes = Buffer.from(await response.arrayBuffer())
  if (digest(bytes) !== (asset.upstreamSha256 ?? asset.sha256)) throw new Error(`${id}: upstream content changed; review the source before replacing the manifest`)
  if (asset.pipeline) {
    const folder = await mkdtemp(join(tmpdir(), 'atlas-spacecraft-'))
    try {
      let input = join(folder, 'source.glb'); await writeFile(input, bytes)
      for (const [i, step] of asset.pipeline.entries()) {
        const [command, ...args] = step.split(' '), output = join(folder, `step-${i}.glb`)
        if (!['weld', 'simplify', 'draco'].includes(command)) throw new Error('Unsupported optimization step')
        const result = spawnSync('npx', ['--yes', '@gltf-transform/cli@4.3.0', command, input, output, ...args], { stdio: 'inherit', shell: false })
        if (result.status !== 0) throw new Error(`${id}: optimization failed`)
        input = output
      }
      bytes = await readFile(input)
    } finally { await rm(folder, { recursive: true, force: true }) }
  }
  if (digest(bytes) !== asset.sha256) throw new Error(`${id}: the rebuilt model does not match its recorded hash`)
  await writeFile(target, bytes); console.log(id, bytes.length, 'bytes')
}
