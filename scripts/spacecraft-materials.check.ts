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
console.log('PASS: spacecraft retain authored PBR materials, textures and multi-material geometry.')
