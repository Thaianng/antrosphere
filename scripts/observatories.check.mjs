import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { GROUND_OBSERVATORIES, groundObservatoryForName } from '../src/ground-observatories.ts'
import { SPACE_OBSERVATORIES } from '../src/space-observatories.ts'
import { build } from 'rolldown'
const { output } = await build({ input: 'src/spacecraft-missions.ts', output: { format: 'esm' }, write: false })
const { SPACECRAFT_MISSIONS: all, missionForBody } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'))
for (const id of ['spherex','roman','xmm','nustar','ixpe','astrosat','hxmt','gaia','euclid','wmap','planck','herschel','wise','iras','xrism','einstein-probe','vlt','sphere','elt','rubin','alma','fast','vla','keck','ligo-hanford']) assert(missionForBody(id), id + ': missing famous observatory')
const spherex = missionForBody('spherex'), sphere = missionForBody('sphere')
assert.equal(spherex.setting,'space'); assert.equal(sphere.setting,'ground')
assert.equal(sphere.kind,'instrument'); assert(sphere.summary.every(s => /VLT/.test(s)))
assert.notEqual(spherex.model,sphere.model,'SPHEREx must not be confused with the VLT SPHERE instrument')
for (const m of all.filter(m => m.destinations.includes('ground-observatories'))) {
 assert.equal(m.setting,'ground',m.id)
 assert(m.site?.every(s => s.length > 8),m.id + ': ground location')
 assert(m.details.length >= 2,m.id + ': optical or physical facts')
}
for (const m of all.filter(m => ['space-observatories','ground-observatories'].some(d => m.destinations.includes(d)))) {
 const b=readFileSync('public/'+m.model),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const tris=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0)
 assert(tris>500&&tris<300000,m.id+': bounded, recognizable geometry')
}
const { output: bodies } = await build({ input: 'src/bodies.ts', output: { format: 'esm' }, write: false })
const { OBSERVATORIES, BODIES } = await import('data:text/javascript;base64,' + Buffer.from(bodies[0].code).toString('base64'))
for (const [name] of OBSERVATORIES) assert(groundObservatoryForName(name), name + ': map marker must link to its 3D exhibit')
for (const id of ['xmm','nustar','ixpe','astrosat','hxmt','gaia','euclid']) assert.equal(BODIES.find(b => b.id === id).model.url, 'models/' + id + '.glb')
for (const m of [...GROUND_OBSERVATORIES, ...SPACE_OBSERVATORIES]) {
 const b=readFileSync('public/'+m.model),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
 const triangles=doc.meshes.flatMap(m=>m.primitives).reduce((n,p)=>n+doc.accessors[p.indices??p.attributes.POSITION].count/3,0)
 assert(triangles<150000,m.id+': keep the tighter new-geometry budget')
 if(m.setting==='ground') assert(doc.meshes.length<100,m.id+': batch repeated sensors, mirrors and antennas')
}
const b=readFileSync('public/models/spherex.glb'),doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
assert.equal(doc.nodes.filter(n=>n.name?.startsWith('Concentric photon shield')).length,3,'SPHEREx retains its three nested photon shields')
console.log('PASS: space / ground observatories, all map markers, source identity, bounded geometry and batched ground hardware.')
