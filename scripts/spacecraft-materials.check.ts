import assert from 'node:assert/strict'
import * as THREE from 'three'
import { prepareSpacecraft } from '../src/spacecraft-materials.ts'
const gold = new THREE.MeshStandardMaterial({ color: 0xcaa049, metalness: .95, roughness: .18 })
const original = gold.color.clone(), map = new THREE.Texture(); gold.map = map
const root = new THREE.Group(), geometry = new THREE.BoxGeometry()
const legacyFoil = new THREE.MeshStandardMaterial({ name: 'GLAST-silverfoil-sm', metalness: 0, roughness: 1 })
root.add(new THREE.Mesh(geometry, [gold, legacyFoil, new THREE.MeshStandardMaterial({ name: 'ISSSolarPanels' })]))
prepareSpacecraft(root)
assert.equal(gold.metalness, .95, 'Keep authored metallic foil instead of turning it into plastic')
assert.equal(gold.roughness, .18)
assert(gold.color.equals(original)); assert.equal(gold.map, map)
assert.equal(legacyFoil.metalness, .78, 'Legacy colour-only metal exports gain a reflective surface')
assert.equal(prepareSpacecraft(root).triangles, 12)
assert(legacyFoil.normalMap && legacyFoil.roughnessMap, 'UV-mapped legacy insulation has crinkle and roughness detail')
const normal = legacyFoil.normalMap
prepareSpacecraft(root)
assert.equal(legacyFoil.normalMap, normal, 'Repeated preparation reuses the loaded model’s existing maps')
assert.equal(gold.normalMap, null, 'Authored textured surfaces are preserved')
const bare = new THREE.BoxGeometry(); bare.deleteAttribute('uv')
const unwrapped = new THREE.MeshStandardMaterial({ name: 'Gold foil' })
prepareSpacecraft(new THREE.Mesh(bare, unwrapped))
assert(bare.attributes.uv && unwrapped.normalMap, 'Legacy exports without UVs receive box-projected UVs, then crinkle detail')
const positional = new THREE.MeshStandardMaterial({ name: 'SOHO-Main-X-sides', color: 0xd8b968, metalness: 0, roughness: 1 })
prepareSpacecraft(new THREE.Mesh(new THREE.BoxGeometry(), positional))
assert(positional.metalness > .5 && positional.normalMap, 'Gold-tinted legacy panels are treated as foil insulation')
const grey = new THREE.MeshStandardMaterial({ name: 'SOHO-Bot-Z-sides', color: 0x686868, metalness: 0, roughness: 1 })
prepareSpacecraft(new THREE.Mesh(new THREE.BoxGeometry(), grey))
assert.equal(grey.metalness, 0, 'Neutral grey structure keeps its matte finish')
const ground = new THREE.MeshStandardMaterial({ name: 'White thermal blanket' })
prepareSpacecraft(new THREE.Mesh(geometry, ground), 'vlt', false)
assert.equal(ground.normalMap, null, 'Ground buildings do not receive spacecraft blanket materials')
const data = (normal.image as {data: Uint8Array}).data
for (let i = 0; i < data.length; i += 4) {
  const length = Math.hypot(data[i] / 127.5 - 1, data[i + 1] / 127.5 - 1, data[i + 2] / 127.5 - 1)
  assert(Math.abs(length - 1) < .015, 'Encoded crinkle normals remain unit vectors')
}
console.log('PASS: spacecraft retain authored PBR materials, textures and multi-material geometry.')
