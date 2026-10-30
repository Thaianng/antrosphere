import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLANETARY_MISSIONS } from '../src/planetary-missions.ts'
import { build } from 'rolldown'
const { output } = await build({ input: 'src/spacecraft-missions.ts', output: { format: 'esm' }, write: false })
const { SPACECRAFT_MISSIONS: missions, MISSION_DESTINATIONS: destinations, missionForBody, missionDestinationForBody, missionKindAtDestination } = await import('data:text/javascript;base64,' + Buffer.from(output[0].code).toString('base64'))
for (const id of ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) assert(destinations.some(d => d.id === id), id + ': a separate destination')
for (const id of ['juice', 'europaclipper', 'lucy', 'psyche', 'marsexpress', 'hayabusa2', 'dart', 'perseverance', 'curiosity', 'opportunity', 'spirit', 'ingenuity', 'insight', 'viking1', 'huygens', 'galileo-probe', 'philae', 'deepspace1', 'surveyor3', 'mariner2', 'mariner4', 'mariner9', 'pathfinder', 'luna2', 'luna3', 'lunokhod1', 'change5', 'change6', 'orion']) assert(missions.some(m => m.id === id), id + ': complete a major missing exploration capability')
for (const id of ['uranus', 'neptune']) {
 assert.deepEqual(missions.filter(m => m.destinations.includes(id)).map(m => m.id), ['voyager2'], 'Only Voyager 2 has visited ' + id)
 assert(destinations.find(d => d.id === id).note.every(t => t.includes('Voyager 2')))
 assert.equal(missionDestinationForBody(id), id, 'Keep the selected planet when opening its spacecraft')
}
assert.equal(missionForBody('titan').id, 'huygens')
assert.equal(missionDestinationForBody('titan'), 'saturn')
assert.equal(missionForBody('europa').id, 'galileo')
for (const id of ['curiosity', 'perseverance', 'opportunity', 'spirit']) assert.equal(missions.find(m => m.id === id).kind, 'rover')
assert.equal(missions.find(m => m.id === 'huygens').kind, 'lander')
assert.equal(missions.find(m => m.id === 'ingenuity').kind, 'aircraft')

for (const mission of PLANETARY_MISSIONS) {
 const bytes = readFileSync('public/' + mission.model), doc = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)))
 const triangles = doc.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + doc.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
 assert(triangles < 150000, mission.id + ': keep the new model geometry budget')
}
for (const [id, part] of [['lucy', 'Radial folding photovoltaic array'], ['juice', 'Cross array segment'], ['dart', 'Roll-out solar array blanket'], ['hayabusa2', 'Sample collection horn'], ['philae', 'Landing footpad'], ['zhurong', 'Rover wheel'], ['pathfinder', 'Opened side petal with solar cells'], ['orion', 'X-wing solar array panel'], ['lunokhod1', 'Wire-mesh wheel'], ['mariner4', 'Solar pressure vane']]) {
 const b = readFileSync('public/models/' + id + '.glb'), doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)))
 assert(doc.nodes.some(n => n.name?.startsWith(part)), id + ': recognizable mission hardware, not a renamed generic box')
}

assert.equal(missionKindAtDestination(missions.find(m => m.id === 'cassini'), 'jupiter'), 'flyby')
assert.equal(missionKindAtDestination(missions.find(m => m.id === 'cassini'), 'saturn'), 'orbiter')
assert.equal(missionKindAtDestination(missions.find(m => m.id === 'galileo'), 'venus'), 'flyby')

console.log('PASS: every planetary destination, missing deep-space craft, landers and rovers are represented without inventing ice-giant visits.')

assert.equal(missionForBody('halley').id, 'giotto')
assert.equal(missionForBody('67p').id, 'rosetta')
