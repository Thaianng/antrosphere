// Reference positions from the web atlas (src/astro.ts) for checking the C++ port: node unreal/tests/astro_reference.ts
import { writeFileSync } from 'node:fs'
import { PLANET_EL, planetPos, moonGeo, toJD } from '../../src/astro.ts'

const dates = ['1969-07-20T20:17:00Z', '2000-01-01T12:00:00Z', '2026-11-18T00:00:00Z', '2061-07-28T00:00:00Z']
const out = dates.map(iso => {
  const jd = toJD(Date.parse(iso))
  return { iso, jd, planets: Object.fromEntries(Object.keys(PLANET_EL).map(id => [id, planetPos(PLANET_EL[id], jd)])), moon: moonGeo(jd) }
})
writeFileSync(new URL('./astro_reference.json', import.meta.url), JSON.stringify(out, null, 1))
console.log('reference', out.length, 'dates', out[2].planets.earth, out[2].moon)
