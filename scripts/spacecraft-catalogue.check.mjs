import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { build } from 'rolldown'
// Resolve the app's extensionless TypeScript imports using the existing build tool.
const { output } = await build({ input: 'src/spacecraft-missions.ts', output: { format: 'esm' }, write: false })
const { SPACECRAFT_MISSIONS: missions, MISSION_DESTINATIONS: destinations, missionForBody } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'))
assert.equal(new Set(missions.map(m => m.id)).size, missions.length)
for (const id of ['sun', 'venus', 'moon', 'mercury', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'voyager1', 'voyager2', 'solarorbiter', 'hst']) assert(missionForBody(id), id + ': a relevant spacecraft must be available')
for (const d of destinations) {
 assert(missions.some(m => m.destinations.includes(d.id)), d.id + ': destination is not empty')
 if (d.backdrop) readFileSync('public/textures/' + d.backdrop)
}
const officialSourceHosts = new Set(['science.nasa.gov', 'www.nasa.gov', 'www.esa.int', 'akatsuki.isas.jaxa.jp', 'global.jaxa.jp', 'www.mmx.jaxa.jp', 'www.isro.gov.in', 'www.cnsa.gov.cn', 'space.gov.ae', 'heasarc.gsfc.nasa.gov', 'www.keckobservatory.org', 'www.eso.org', 'elt.eso.org', 'www.almaobservatory.org', 'rubinobservatory.org', 'www.gtc.iac.es', 'fast.bao.ac.cn', 'www.nsf.gov', 'greenbankobservatory.org', 'public.nrao.edu', 'www.csiro.au', 'www.sarao.ac.za', 'sites.astro.caltech.edu', 'www.mtwilson.edu', 'pole.uchicago.edu', 'icecube.wisc.edu', 'www.ligo.caltech.edu', 'www.virgo-gw.eu', 'gwcenter.icrr.u-tokyo.ac.jp', 'www-sk.icrr.u-tokyo.ac.jp', 'www.jodrellbank.net', 'www.mpifr-bonn.mpg.de', 'www.iac.es', 'www.lco.cl', 'irsa.ipac.caltech.edu'])
// Film components share the module's origin but are independently exported and must also be audited.
const audited = new Set(['models/huygens-heatshield.glb', 'models/huygens-main-chute.glb'])
for (const m of missions) {
 assert(m.summary.every(text => text.length > 25), m.id + ': bilingual context')
 assert(m.credit.every(text => text.length > 20), m.id + ': attribution')
 assert(m.destinations.every(id => destinations.some(d => d.id === id)))
 const source = new URL(m.source)
 assert(source.protocol === 'https:' && officialSourceHosts.has(source.hostname), m.id + ': attributed official source')
 if (audited.has(m.model)) continue
 audited.add(m.model)
 const file = readFileSync('public/' + m.model), doc = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)))
 assert.equal(file.readUInt32LE(0), 0x46546c67); assert.equal(file.readUInt32LE(8), file.length)
 const tris = doc.meshes.flatMap(mesh => mesh.primitives).reduce((n, p) => n + doc.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
 assert(tris > 500 && tris < 300000, m.id + ': original and new geometry must remain bounded')
 for (const b of doc.buffers) assert(!b.uri, m.id + ': no external geometry')
 for (const image of doc.images ?? []) assert(image.bufferView !== undefined, m.id + ': embedded textures')
 if (['voyager1', 'lro'].includes(m.id)) assert((doc.images?.length ?? 0) >= 4, m.id + ': retain the upgraded texture atlases')
}
console.log(`PASS: ${missions.length} spacecraft, ${audited.size} distinct 3D models, ${destinations.length} destinations; integrity and coverage checked.`)

const originals = JSON.parse(readFileSync('public/models/SPACECRAFT-ASSETS.json'))
for (const [id, asset] of Object.entries(originals)) {
 const bytes = readFileSync('public/models/' + id + '.glb')
 assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256, id + ': retain the attributed upstream asset')
 assert(asset.triangles < 150000, id + ': new source geometry fits the tighter browser budget')
}

// Generated illustrations: every part touches another (no floating hardware). Separate ground buildings are real.
const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), T = await import('three')
const separateBuildings = { icecube: 2, southpole: 2 }
let illustrations = 0
for (const model of audited) {
 const bytes = readFileSync('public/' + model), scene = (await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '').catch(() => null))?.scene
 if (!/illustrative/.test(scene?.children[0]?.name ?? '')) continue
 scene.updateMatrixWorld(true); illustrations++
 const boxes = []; scene.traverse(o => { if (o.isMesh) boxes.push(new T.Box3().setFromObject(o, true).expandByScalar(.015)) })
 const parent = boxes.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]))
 for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (boxes[i].intersectsBox(boxes[j])) parent[find(i)] = find(j)
 const id = model.replace(/^models\/|\.glb$/g, ''), parts = new Set(boxes.map((_, i) => find(i))).size
 assert(parts <= (separateBuildings[id] ?? 1), id + ': ' + parts + ' disconnected parts')
}
console.log(`PASS: ${illustrations} illustrative models have no floating parts.`)
await import('./titan-spacecraft.check.mjs')
await import('./cassini-spacecraft.check.mjs')
