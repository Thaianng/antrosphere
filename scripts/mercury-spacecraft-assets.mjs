// Rebuild with: node scripts/mercury-spacecraft-assets.mjs [cached-bepi_mcs.3ds]
// BepiColombo: ESA SPICE geometry, unchanged apart from glTF material conversion.
// Mariner 10: illustrative reconstruction from NASA/JPL's Mariner 10 diagram.
import { readFile, writeFile } from 'node:fs/promises'
import * as T from 'three'
import { TDSLoader } from 'three/addons/loaders/TDSLoader.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.() }) }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.() }) }
}
const fetchBytes = async url => { const response = await fetch(url); if (!response.ok) throw new Error(`Could not download ${url}: ${response.status}`); return Buffer.from(await response.arrayBuffer()) }
// Embed the original ESA PNG atlases without repainting or depending on browser image/canvas APIs.
const embedTextures = async binary => {
  const source = Buffer.from(binary), jsonLength = source.readUInt32LE(12), doc = JSON.parse(source.subarray(20, 20 + jsonLength).toString())
  const buffers = [source.subarray(28 + jsonLength)], indices = new Map()
  let offset = buffers[0].length
  doc.images = []; doc.textures = []; doc.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }]
  const atlas = name => name === 'SM_MTM' || name.startsWith('Camera_') ? 'mtm_D.png' : name === 'SM_MMO' ? 'mmo_D.png' : name === 'SunShield' ? 'shield_D.png' : 'mpo_D.png'
  for (const node of doc.nodes.filter(node => node.mesh !== undefined)) {
    const file = atlas(node.name)
    if (!indices.has(file)) {
      const bytes = await fetchBytes(`https://spiftp.esac.esa.int/data/SPICE/BEPICOLOMBO/misc/models/${file}`)
      const view = doc.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length }) - 1
      const image = doc.images.push({ bufferView: view, mimeType: 'image/png', name: file }) - 1
      indices.set(file, doc.textures.push({ sampler: 0, source: image }) - 1)
      const padded = Buffer.concat([bytes, Buffer.alloc((4 - bytes.length % 4) % 4)]); buffers.push(padded); offset += padded.length
    }
    for (const primitive of doc.meshes[node.mesh].primitives) doc.materials[primitive.material].pbrMetallicRoughness.baseColorTexture = { index: indices.get(file) }
  }
  doc.buffers[0].byteLength = offset
  const json = Buffer.from(JSON.stringify(doc)), paddedJSON = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 0x20)])
  const header = Buffer.alloc(20), binHeader = Buffer.alloc(8)
  header.writeUInt32LE(0x46546c67, 0); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + paddedJSON.length + offset, 8)
  header.writeUInt32LE(paddedJSON.length, 12); header.writeUInt32LE(0x4e4f534a, 16)
  binHeader.writeUInt32LE(offset, 0); binHeader.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, paddedJSON, binHeader, ...buffers])
}
const exportModel = async (name, root) => {
  let result = await new GLTFExporter().parseAsync(root, { binary: true })
  if (name === 'bepicolombo') result = await embedTextures(result)
  await writeFile(new URL(`../public/models/${name}.glb`, import.meta.url), Buffer.from(result))
  console.log(name, result.byteLength, 'bytes')
}
const esa = 'https://spiftp.esac.esa.int/data/SPICE/BEPICOLOMBO/misc/models/bepi_mcs.3ds'
const source = process.argv[2] ? await readFile(process.argv[2]) : await fetchBytes(esa)
const bepi = new TDSLoader().parse(source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength), '')
bepi.name = 'BepiColombo cruise stack · ESA SPICE'
bepi.traverse(object => {
  if (!object.isMesh) return
  const uv = object.geometry.getAttribute('uv')
  if (uv) for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const convert = material => new T.MeshStandardMaterial({ name: material.name, color: material.color, roughness: .52, metalness: .18, side: T.DoubleSide })
  object.material = Array.isArray(object.material) ? object.material.map(convert) : convert(object.material)
})
await exportModel('bepicolombo', bepi)

const root = new T.Group(); root.name = 'Mariner 10 · illustrative NASA/JPL diagram reconstruction'
const metal = new T.MeshStandardMaterial({ color: 0xc6cbd1, metalness: .35, roughness: .43 })
const white = new T.MeshStandardMaterial({ color: 0xe4e2d8, roughness: .7, side: T.DoubleSide })
const foil = new T.MeshStandardMaterial({ color: 0xb49a57, metalness: .3, roughness: .58 })
const dark = new T.MeshStandardMaterial({ color: 0x161d25, roughness: .55 })
const blue = new T.MeshStandardMaterial({ color: 0x223e62, metalness: .25, roughness: .42 })
const add = (name, geometry, material, at = [0, 0, 0]) => {
  const mesh = new T.Mesh(geometry, material); mesh.name = name; mesh.position.set(...at); root.add(mesh); return mesh
}
const box = (name, size, material, at) => add(name, new T.BoxGeometry(...size), material, at)
const rod = (name, from, to, width = .025, material = metal) => {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a)
  const mesh = add(name, new T.CylinderGeometry(width, width, d.length(), 10), material, a.clone().add(b).multiplyScalar(.5).toArray())
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return mesh
}
add('Octagonal instrument bus', new T.CylinderGeometry(.69, .69, .46, 8), foil)
add('Top deck', new T.CylinderGeometry(.71, .71, .035, 8), metal, [0, .25, 0])
add('Bottom deck', new T.CylinderGeometry(.71, .71, .035, 8), metal, [0, -.25, 0])
for (let side = 0; side < 8; side++) {
  const angle = side * Math.PI / 4
  for (let slat = 0; slat < 6; slat++) {
    const mesh = box('Thermal-control louvre', [.36, .025, .025], metal, [Math.sin(angle) * .64, -.15 + slat * .06, Math.cos(angle) * .64])
    mesh.rotation.y = angle
  }
}
for (const sign of [-1, 1]) {
  rod('Array hinge', [sign * .65, 0, 0], [sign * 1.2, 0, 0], .035)
  const panel = box('Tiltable solar panel frame', [2.7, .055, .98], metal, [sign * 2.55, 0, 0])
  const cells = []
  for (let x = 0; x < 18; x++) for (let z = 0; z < 7; z++) {
    cells.push(new T.BoxGeometry(.137, .009, .122).translate(sign * 2.55 - 1.28 + x * .15, .034, -.41 + z * .135))
  }
  add('Solar-cell matrix', mergeGeometries(cells), blue)
  for (const geometry of cells) geometry.dispose()
  rod('Solar wing support', [sign * .55, -.2, -.3], [sign * 1.3, -.025, -.35], .018)
  rod('Solar wing support', [sign * .55, -.2, .3], [sign * 1.3, -.025, .35], .018)
  panel.rotation.x = .08
}
box('Sun shade', [1.65, .025, 1.2], white, [0, -.38, .12])
rod('High-gain antenna support', [0, -.25, .15], [0, -.95, .45], .04)
const points = Array.from({ length: 19 }, (_, i) => { const r = .685 * i / 18; return new T.Vector2(r, .24 * (r / .685) ** 2) })
const dish = add('Steerable high-gain dish', new T.LatheGeometry(points, 48), white, [0, -1, .45]); dish.rotation.x = Math.PI * .8
for (const angle of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) rod('Dish feed support', [Math.sin(angle) * .58, -1.12, .45 + Math.cos(angle) * .4], [0, -1.5, .3], .012)
add('Dish feed', new T.SphereGeometry(.07, 12, 8), metal, [0, -1.5, .3])
rod('Low-gain antenna mast', [0, .25, 0], [.12, 2.2, .1], .018)
add('Low-gain antenna', new T.CylinderGeometry(.12, .12, .04, 20), white, [.12, 2.2, .1])
rod('Magnetometer boom', [.3, .2, -.4], [.8, .35, -3.2], .022)
for (const z of [-1.8, -3.2]) box('Magnetometer sensor', [.15, .13, .18], white, [.3 + (-z - .4) / 2.8 * .5, .35, z])
for (const x of [-.23, .23]) {
  const camera = add('Television camera', new T.CylinderGeometry(.145, .145, .48, 24), metal, [x, .57, .38]); camera.rotation.x = Math.PI / 2
  const lens = add('Camera aperture', new T.CylinderGeometry(.115, .115, .025, 24), dark, [x, .57, .63]); lens.rotation.x = Math.PI / 2
}
box('Television scan platform', [.75, .06, .5], metal, [0, .4, .33]); rod('Scan platform support', [0, .1, .15], [0, .4, .3], .035)
box('Ultraviolet spectrometer', [.2, .16, .32], white, [.43, .51, .1])
const nozzle = add('Rocket motor nozzle', new T.CylinderGeometry(.06, .14, .26, 20, 1, true), dark, [0, -.5, -.43]); nozzle.rotation.z = Math.PI
await exportModel('mariner10', root)
