import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolveEnvironment } from '../src/exoplanet-environments.ts'
import { ENVIRONMENTS, type EnvironmentTarget, type ExoplanetReference } from '../src/planet-environments.ts'
import { EXOPLANET_OBSERVATIONS } from '../src/exoplanet-observations.ts'

type CataloguePlanet = readonly [string, number | null, number | null, number | null, number | null, number | null, number, string, number | null, number | null]
type CatalogueHost = readonly [string, number, number, number, number | null, number | null, string, readonly CataloguePlanet[], readonly [number, number, number] | null]
const hosts: readonly CatalogueHost[] = JSON.parse(readFileSync(new URL('../data/exoplanets.json', import.meta.url), 'utf8'))
const worlds = new Map<number, number>(), names = new Set<string>()
for (const host of hosts) for (const planet of host[7]) {
  const reference: ExoplanetReference = { radiusEarth: planet[3], massEarth: planet[4], equilibriumKelvin: planet[5], semiMajorAu: planet[1], starKelvin: host[4], starRadiusSolar: host[5] }
  const target: EnvironmentTarget = { id: `pl:${planet[0]}`, name: planet[0], radiusKm: 6371, exoplanet: reference }
  const before = JSON.stringify(target), result = resolveEnvironment(target)
  assert.equal(JSON.stringify(target), before, `${planet[0]}: the catalogue must remain unchanged`)
  assert.equal(result.planet.name[0], planet[0])
  assert.equal(result.planet.levels[0].pressureBar, null, `${planet[0]}: pressure must not be invented`)
  assert.equal(result.planet.levels[0].kelvin, planet[5], `${planet[0]}: retain missing temperatures`)
  assert.equal(result.catalogue, reference)
  assert.ok(Number.isFinite(result.scene.seed))
  assert.ok(result.planet.sources[0].url.endsWith(encodeURIComponent(planet[0])))
  if (!EXOPLANET_OBSERVATIONS.has(planet[0]) && (planet[3] === null || planet[5] === null)) assert.equal(result.scene.world, 11)
  worlds.set(result.scene.world, (worlds.get(result.scene.world) ?? 0) + 1)
  assert.ok(!names.has(planet[0]), `Duplicate catalogue planet ${planet[0]}`)
  names.add(planet[0])
}
assert.ok(names.size > 6000, 'Check the complete catalogue, not a small fixture')
assert.equal(worlds.size, 8, 'Exercise every exoplanet scene family using real catalogue records')
for (const name of EXOPLANET_OBSERVATIONS.keys()) assert.ok(names.has(name), `Observation must match a catalogue identifier: ${name}`)
for (const [id, planet] of Object.entries(ENVIRONMENTS)) {
  assert.equal(resolveEnvironment({ id, name: planet.name[0], radiusKm: 6371, exoplanet: null }).planet, planet)
}
const sample: EnvironmentTarget = { id: 'pl:Invalid', name: 'Invalid', radiusKm: 6371, exoplanet: { radiusEarth: 1, massEarth: 1, equilibriumKelvin: null, semiMajorAu: 1, starKelvin: 5000, starRadiusSolar: 1 } }
assert.throws(() => resolveEnvironment({ ...sample, exoplanet: { ...sample.exoplanet!, equilibriumKelvin: Number.NaN } }), /equilibriumKelvin/)
assert.throws(() => resolveEnvironment({ ...sample, exoplanet: { ...sample.exoplanet!, radiusEarth: -1 } }), /radiusEarth/)
assert.throws(() => resolveEnvironment({ ...sample, radiusKm: 0 }), /rendering radius/)
console.log(`PASS: ${names.size} exoplanets and ${Object.keys(ENVIRONMENTS).length} Solar System planets/dwarfs; all scene families; unknown values, source links, input immutability and invalid records.`, Object.fromEntries(worlds))
