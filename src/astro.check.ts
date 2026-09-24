// Run: npm run check — sanity checks against known sky events.
import assert from 'node:assert'
import { Vector3 } from 'three'
import { PLANET_EL, planetPos, moonGeo, toJD, iauQuat, eclToScene, OBLIQ, DEG, sunGalacticVelocityEq } from './astro.ts'

const ang = (a: number[], b: number[]) => new Vector3(...a).angleTo(new Vector3(...b)) / DEG
const jd = (iso: string) => toJD(Date.parse(iso))

// Earth at J2000 epoch ≈ 0.9833 AU (near perihelion).
const e0 = planetPos(PLANET_EL.earth, 2451545)
assert(Math.abs(Math.hypot(...e0) - 0.9833) < 0.001, 'earth distance')

// Jupiter opposition 2026-01-10: Jupiter and Earth on the same side of the Sun.
let t = jd('2026-01-10T00:00Z')
assert(ang(planetPos(PLANET_EL.jupiter, t), planetPos(PLANET_EL.earth, t)) < 1.5, 'jupiter opposition')

// Total lunar eclipse 2026-03-03 11:34 UTC: Moon opposite the Sun, near the ecliptic.
t = jd('2026-03-03T11:34Z')
assert(ang(moonGeo(t), planetPos(PLANET_EL.earth, t)) < 0.8, 'lunar eclipse')

// Total solar eclipse 2026-08-12 17:46 UTC: Moon in front of the Sun.
t = jd('2026-08-12T17:46Z')
const sun = planetPos(PLANET_EL.earth, t).map((v) => -v)
assert(ang(moonGeo(t), sun) < 1.0, 'solar eclipse')

// Earth pole in scene frame = (0, cos ε, -sin ε).
const pole = new Vector3(0, 1, 0).applyQuaternion(iauQuat(0, 90, 0))
assert(pole.distanceTo(eclToScene(0, Math.sin(OBLIQ), Math.cos(OBLIQ))) < 1e-9, 'earth pole')

// Sun moves ~245 km/s toward Cygnus (galactic l≈90°: RA ≈ 21.2 h, Dec ≈ +48°).
const [vx, vy, vz] = sunGalacticVelocityEq(), vs = Math.hypot(vx, vy, vz)
const raH = ((Math.atan2(vy, vx) * 12) / Math.PI + 24) % 24, decD = Math.asin(vz / vs) / DEG
assert(Math.abs(vs - 245.4) < 1 && Math.abs(raH - 21.1) < 0.5 && Math.abs(decD - 48) < 4, `galactic velocity ${vs} ${raH} ${decD}`)

console.log('astro checks ok')
