// TT-09 dimensional, configuration and material regression checks on the actual exported GLB.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PLANETARY_MISSIONS } from '../src/planetary-missions.ts'
import { prepareSpacecraft } from '../src/spacecraft-materials.ts'

const bytes = readFileSync('public/models/cassini-orbiter.glb')
assert(bytes.length < 4_000_000, 'Cassini stays below 4 MB (decimal)')
assert.equal(bytes.readUInt32LE(0), 0x46546c67); assert.equal(bytes.readUInt32LE(4), 2); assert.equal(bytes.readUInt32LE(8), bytes.length)
const doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
assert(doc.buffers.every(b => !b.uri)); assert((doc.images ?? []).every(i => i.bufferView !== undefined))
const root = (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')).scene
root.updateMatrixWorld(true)
const node = name => { const o = root.getObjectByName(T.PropertyBinding.sanitizeNodeName(name)); assert(o, name + ': named node exists'); return o }
const parts = prefix => { const found = []; root.traverse(o => { if (o.name.startsWith(T.PropertyBinding.sanitizeNodeName(prefix))) found.push(o) }); return found }
const bounds = o => new T.Box3().setFromObject(o, true), size = o => bounds(o).getSize(new T.Vector3())
const close = (a, b, epsilon = .005) => assert(Math.abs(a - b) < epsilon, `${a} is within ${epsilon} of ${b}`)
const craft = root.children[0], main = node('Cassini_main_assembly'), body = node('Cassini_main_body')
assert.equal(craft.userData.units, 'metres'); assert.equal(craft.userData.up, '+y'); assert.equal(craft.userData.remoteSensingSide, '+z')
assert(craft.position.length() === 0 && craft.scale.equals(new T.Vector3(1, 1, 1)), 'Unscaled metre-space origin')
close(bounds(body).getCenter(new T.Vector3()).y, 0, .001)
close(size(main).y, 6.8, .001)
assert(size(main).x >= 4 && size(main).x < 4.2 && size(main).z < 4.3, 'Approximately four-metre main assembly width')
close(size(node('HGA 4m white parabolic reflector')).x, 4, .001)
close(size(node('HGA 4m white parabolic reflector')).z, 4, .001)
close(size(node('Propulsion module cylindrical backing')).y, 4, .001)
assert.equal(parts('Electronics_bay_').filter(o => /^Electronics_bay_\d+$/.test(o.name)).length, 12)
assert.equal(parts('Cassini internal ').length, 2)
assert.equal(parts('HGA Cassegrain subreflector support strut').length, 3)
node('LGA1 on subreflector'); node('LGA2 antenna')
assert.equal(parts('Cassini_RTG_').length, 3)
assert.equal(parts('GPHS RTG longitudinal radiator fin').length, 24)
for (const rtg of parts('Cassini_RTG_')) {
  close(size(rtg).y, 1.14); close(size(rtg).x, .422); close(size(rtg).z, .422)
  assert.equal(rtg.userData.lengthMetres, 1.14); assert.equal(rtg.userData.finEnvelopeDiameterMetres, .422)
  const core = rtg.children.find(o => o.name === 'GPHS_RTG_black_cylindrical_housing' || o.name.startsWith('GPHS_RTG_black_cylindrical_housing_'))
  close(size(core).y, 1.1); close(size(core).x, .252)
}
assert.equal(parts('Cassini 445N ').filter(o => !/combustion/.test(o.name)).length, 2)
assert.equal(parts('Cassini_RCS_cluster_').length, 4)
assert.equal(parts('Cassini RCS hydrazine nozzle ').length, 16)
node('Cassini_engine_cover_retracted'); node('Cassini_Huygens_support_empty')
assert.equal(parts('Huygens released separation socket').length, 3)
assert(!doc.materials.some(m => /photovoltaic|solar.*cell/i.test(m.name)), 'RTGs only; no solar panels')
assert(!doc.nodes.some(n => /huygens.*(heat.?shield|probe.*body|capsule)/i.test(n.name ?? '')), 'Released Huygens is absent')
const mag = node('Cassini_MAG_11m_boom'); assert.equal(mag.userData.deployedLengthMetres, 11)
const lattice = node('MAG triangular Astromast lattice').geometry; lattice.computeBoundingBox()
close(lattice.boundingBox.getSize(new T.Vector3()).y, 11, .01)
node('MAG FGM_mid_boom_sensor'); node('MAG VSHM_tip_sensor')
assert.equal(parts('RPWS 10m electric antenna ').length, 3)
for (const antenna of parts('RPWS 10m electric antenna ')) {
  antenna.geometry.computeBoundingBox()
  close(antenna.geometry.boundingBox.getSize(new T.Vector3()).y, 10, .001)
  assert.equal(antenna.userData.lengthMetres, 10)
}
for (const prefix of ['ISS narrow angle camera housing', 'ISS wide angle camera housing', 'VIMS dual channel instrument housing', 'CIRS spectrometer insulated body', 'UVIS spectrograph housing', 'CAPS plasma spectrometer body', 'MIMI LEMMS sensor body', 'Star tracker open baffle', 'Sun sensor black window']) assert(parts(prefix).length, prefix)
assert(bounds(node('Cassini_remote_sensing_pallet')).getCenter(new T.Vector3()).z > 0, '+z optical pallet side')
for (const id of ['Cassini_ISS_NAC', 'Cassini_ISS_WAC', 'Cassini_CIRS', 'Cassini_VIMS', 'Cassini_UVIS']) {
  const axis = new T.Vector3(0, 0, 1).transformDirection(node(id).matrixWorld)
  close(axis.x, 1, .001); close(axis.y, 0, .001); close(axis.z, 0, .001)
}
assert(bounds(node('MAG triangular Astromast lattice')).getCenter(new T.Vector3()).x < -5, 'MAG on mission-plan +Y / model -x side')
const cda = node('Cassini_CDA'), inms = node('Cassini_INMS')
assert.equal(cda.userData.instrument, 'Cosmic Dust Analyzer'); assert.equal(inms.userData.instrument, 'Ion and Neutral Mass Spectrometer')
const drum = node('CDA 0.8m drum blanket'); drum.geometry.computeBoundingBox(); close(drum.geometry.boundingBox.getSize(new T.Vector3()).x, .8)
node('CDA aperture inner wall'); node('CDA recessed impact target'); node('CDA articulation turntable'); node('INMS cylindrical inlet'); node('INMS inlet aperture')
let triangles = 0, meshes = 0
root.traverse(o => { if (o.isMesh) {
  meshes++; const g = o.geometry; triangles += (g.index?.count ?? g.attributes.position.count) / 3
  for (const key of ['position', 'normal', 'uv']) assert(g.attributes[key] && Array.from(g.attributes[key].array).every(Number.isFinite), o.name + ': finite ' + key)
  for (let i = 0; i < g.attributes.normal.count; i++) { const n = new T.Vector3().fromBufferAttribute(g.attributes.normal, i); close(n.length(), 1, .002) }
} })
assert(triangles > 20000 && triangles < 150000, 'Detailed but bounded geometry')
// Verify the app material path: white dish stays smooth, amber/black blankets acquire foil detail.
prepareSpacecraft(root, 'cassini-orbiter')
const mats = new Map(); root.traverse(o => { if (o.isMesh) mats.set(o.material.name, o.material) })
for (const name of ['Cassini amber Kapton multilayer foil insulation', 'Cassini gold multilayer foil insulation', 'Cassini black multilayer foil insulation']) assert(mats.get(name).normalMap && mats.get(name).roughnessMap, name)
close(mats.get('Cassini black multilayer foil insulation').normalScale.x, .2, .001)
assert(!mats.get('Cassini HGA white painted dish').normalMap, 'Painted reflector stays smooth')
assert(mats.get('Cassini RTG black coating').normalMap); assert(mats.get('Cassini instrument black baffles').normalMap)
const mission = PLANETARY_MISSIONS.find(m => m.id === 'cassini-orbiter')
assert.equal(mission?.model, 'models/cassini-orbiter.glb'); assert(mission.destinations.includes('saturn')); assert.equal(mission.kind, 'orbiter')
assert.equal(createHash('sha256').update(readFileSync('public/models/cassini.glb')).digest('hex'), '4d344d9cacc2558f88744dcc2493cb47590905baf539e12d98cb05db652788f7', 'Legacy Cassini retained byte for byte')
const summary = { bytes: bytes.length, triangles, meshes, mainAssemblyMetres: size(main).toArray(), fullDeployedMetres: size(root).toArray(), labels: [cda.name, inms.name], sha256: createHash('sha256').update(bytes).digest('hex') }
if (process.argv.includes('--write-summary')) writeFileSync('out/tt09-cassini/metrics.json', JSON.stringify(summary, null, 2) + '\n')
console.log('PASS: Cassini dimensions, 12 bays, 3 RTGs, 2 engines, 16 RCS nozzles, MAG/RPWS lengths, instrument labels, normals, surfaces and legacy asset. ' + JSON.stringify(summary))
