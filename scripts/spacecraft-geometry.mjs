// GLB export support for attributed spacecraft illustrations; the geometry itself is in spacecraft-parts.mjs.
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
export * from './spacecraft-parts.mjs'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.() }) }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.() }) }
}
export async function exportCraft(id, root) {
  const binary = await new GLTFExporter().parseAsync(root, { binary: true })
  const { writeFile } = await import('node:fs/promises')
  await writeFile(new URL(`../public/models/${id}.glb`, import.meta.url), Buffer.from(binary))
  console.log(id, binary.byteLength)
}

