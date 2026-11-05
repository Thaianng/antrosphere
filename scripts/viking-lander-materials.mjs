// Names and colours for the NASA Viking lander GLB, whose nine Maya materials are near-white and unnamed for the surface library.
// Geometry is untouched; only the material table changes, so the script is safe to re-run. Colours follow the Viking proof-test lander photos.
import { readFileSync, writeFileSync } from 'node:fs'
const file = 'public/models/viking-lander.glb', b = readFileSync(file), n = b.readUInt32LE(12), gltf = JSON.parse(b.subarray(20, 20 + n).toString()), rest = b.subarray(20 + n)
const LOOK = {
  blinn4SG: ['Painted lander body', [.46, .45, .42], .1, .68], initialShadingGr: ['Brushed aluminium leg struts', [.5, .52, .55], .8, .38], blinn8SG: ['Brushed aluminium fittings', [.42, .44, .47], .75, .42],
  blinn9SG: ['Instrument baffles', [.035, .035, .04], .2, .6], blinn6SG: ['Black sampler boom', [.03, .03, .03], .3, .55], blinn2SG: ['Sampler collector head', [.3, .24, .14], .35, .6], blinn10SG: ['Gold insulation foil', [.5, .34, .08], .75, .42], blinn11SG: ['Painted instrument housing', [.38, .37, .35], .1, .62], blinn12SG: ['Orange wiring harness', [.42, .16, .07], .05, .7],
}
for (const m of gltf.materials) {
  const key = Object.keys(LOOK).find((k) => m.name === k || m.extras?.source === k); if (!key) continue
  const [name, color, metal, rough] = LOOK[key]
  m.extras = { source: key }; m.name = name; delete m.pbrMetallicRoughness?.baseColorTexture; delete m.extensions
  m.pbrMetallicRoughness = { baseColorFactor: [...color, 1], metallicFactor: metal, roughnessFactor: rough }
}
gltf.extensionsUsed = (gltf.extensionsUsed ?? []).filter((e) => e !== 'KHR_materials_specular'); if (!gltf.extensionsUsed.length) delete gltf.extensionsUsed
let json = Buffer.from(JSON.stringify(gltf)); json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)])
const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + json.length + rest.length, 8); head.writeUInt32LE(json.length, 12); head.writeUInt32LE(0x4e4f534a, 16)
writeFileSync(file, Buffer.concat([head, json, rest])); console.log(gltf.materials.map((m) => m.name).join(' | '))
