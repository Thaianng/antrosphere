import { PHYSICAL_BODIES } from './body-physics.ts'
import { G, sampleEncounter, type Encounter } from './impact-physics.ts'

// Reference density (kg/m³), scale height (m); giant radii refer to the 1-bar level.
const ATMOSPHERES: Readonly<Record<string, readonly [number, number]>> = {
  earth: [1.217, 8500], venus: [65, 15900], mars: [.016, 11000],
  jupiter: [.16, 27000], saturn: [.19, 59500], uranus: [.42, 27700], neptune: [.45, 19700],
}
export const ABLATION_SOURCE = 'https://ntrs.nasa.gov/citations/20190025958'
export type EntryPoint = {
  seconds: number; altitudeKm: number; distanceKm: number; speedKmS: number; massKg: number
  kineticEnergyJ: number; depositedEnergyJ: number; gravityWorkJ: number
  pressurePa: number; spread: number; lossPerMeter: number
  gravityImpulseKgMS: number; transferredMomentumKgMS: number
  x: number; y: number; vx: number; vy: number; gravityImpulseX: number; gravityImpulseY: number; transferredMomentumX: number; transferredMomentumY: number
}

/** Curved 2D gravity/drag/ablation trajectory with a shared energy and impulse ledger; not a hydrocode. */
export function integrateEntry(encounter: Encounter, resolution = 160) {
  const { input, summary } = encounter, body = PHYSICAL_BODIES[input.target], atmosphere = ATMOSPHERES[input.target] ?? null
  const height = atmosphere?.[1] ?? 0, top = 12 * height, bottom = body.surface === 'fluid' ? -10 * height : 0
  const radiusM = body.radiusKm * 1000, mu = G * body.massKg
  let vacuumSeconds = encounter.durationSeconds
  if (atmosphere) {
    const entryRadius = body.radiusKm + top / 1000
    const index = encounter.points.findIndex(point => Math.hypot(point.x, point.y) <= entryRadius)
    const b = encounter.points[Math.max(0, index)], a = encounter.points[Math.max(0, index - 1)]
    const ra = Math.hypot(a.x, a.y), rb = Math.hypot(b.x, b.y)
    vacuumSeconds = ra === rb ? a.seconds : a.seconds + (b.seconds - a.seconds) * (ra - entryRadius) / (ra - rb)
  }
  const start = sampleEncounter(encounter, vacuumSeconds / encounter.durationSeconds)
  let x = start.x * 1000, y = start.y * 1000, vx = start.vx * 1000, vy = start.vy * 1000
  const initialSpeed = Math.hypot(vx, vy)
  const initialEnergyJ = .5 * input.massKg * initialSpeed ** 2, initialMomentumKgMS = input.massKg * initialSpeed
  // Unmeasured material properties: fixed assumptions, exposed in Results. CH is highly uncertain.
  const heatTransfer = .03, dragCoefficient = 2, heatOfAblationJkg = input.kind === 'comet' ? 2.8e6 : 8e6
  const strengthPa = 10 ** (2.107 + .0624 * Math.sqrt(Math.max(1000, Math.min(8000, input.densityKgM3))))
  let mass = input.massKg, speed = initialSpeed, altitude = Math.hypot(x, y) - radiusM, seconds = 0, spread = 1, distance = 0
  let deposited = 0, gravityWork = 0, gravityImpulse = 0, transferredMomentum = 0
  let gravityImpulseX = 0, gravityImpulseY = 0, transferredMomentumX = 0, transferredMomentumY = 0
  let breakHeight: number | null = null, dispersionLength = 1, peakIndex = 0
  const points: EntryPoint[] = [{ seconds, altitudeKm: top / 1000, distanceKm: 0, speedKmS: speed / 1000, massKg: mass,
    kineticEnergyJ: initialEnergyJ, depositedEnergyJ: 0, gravityWorkJ: 0, pressurePa: 0, spread: 1, lossPerMeter: 0,
    gravityImpulseKgMS: 0, transferredMomentumKgMS: 0, x: x / 1000, y: y / 1000, vx: vx / 1000, vy: vy / 1000, gravityImpulseX: 0, gravityImpulseY: 0, transferredMomentumX: 0, transferredMomentumY: 0 }]
  if (atmosphere) for (let i = 0; altitude > (body.surface === 'fluid' ? bottom : Math.cbrt(3 * mass / (4 * Math.PI * input.densityKgM3))) + .001 && mass > input.massKg * 1e-6 && speed > Math.max(100, initialSpeed * .001); i++) {
    if (i >= 20000) throw new RangeError('Atmospheric integration exceeded its accuracy budget.')
    const rho = atmosphere[0] * Math.exp(-altitude / height), pressurePa = rho * speed ** 2
    const diameter = 2 * Math.cbrt(3 * mass / (4 * Math.PI * input.densityKgM3))
    if (breakHeight === null && pressurePa >= strengthPa) {
      breakHeight = altitude
      dispersionLength = diameter * Math.max(.03, -(x * vx + y * vy) / (Math.hypot(x, y) * speed)) * Math.sqrt(input.densityKgM3 / (dragCoefficient * rho))
    }
    if (breakHeight !== null) spread = Math.min(7, Math.sqrt(1 + (2 * height / dispersionLength * Math.expm1((breakHeight - altitude) / (2 * height))) ** 2))
    const area = Math.PI / 4 * (diameter * spread) ** 2
    const dragPerS = dragCoefficient * rho * area * speed / (2 * mass)
    const ablationPerS = heatTransfer / dragCoefficient * speed ** 2 * dragPerS / heatOfAblationJkg
    const radialSpeed = -(x * vx + y * vy) / Math.hypot(x, y)
    // Resolve density, speed and mass with <=2% change per step. Velocity Verlet gravity kicks.
    const dt = Math.min(height / resolution / Math.max(Math.abs(radialSpeed), speed * .05),
      .02 * speed / (mu / (radiusM + altitude) ** 2), .02 / Math.max(1e-30, dragPerS, ablationPerS),
      radialSpeed > 0 ? (altitude - (body.surface === 'fluid' ? bottom : diameter / 2)) / radialSpeed : Infinity)
    const r = Math.hypot(x, y), ax = -mu * x / r ** 3, ay = -mu * y / r ** 3
    const hx = vx + ax * dt / 2, hy = vy + ay * dt / 2, accelerated = Math.hypot(hx, hy)
    const factor = Math.exp(-dragPerS * dt), dx = hx * factor, dy = hy * factor
    const dragEnergy = .5 * mass * accelerated ** 2 * (1 - factor ** 2)
    const nextMass = Math.max(0, mass - heatTransfer / dragCoefficient * dragEnergy / heatOfAblationJkg)
    x += (hx + dx) * dt / 2; y += (hy + dy) * dt / 2
    const nr = Math.hypot(x, y), nax = -mu * x / nr ** 3, nay = -mu * y / nr ** 3
    const nx = dx + nax * dt / 2, ny = dy + nay * dt / 2, nextSpeed = Math.hypot(nx, ny)
    const work = .5 * mass * (accelerated ** 2 - speed ** 2) + .5 * nextMass * (nextSpeed ** 2 - dx ** 2 - dy ** 2)
    gravityWork += work
    gravityImpulse += mass * (accelerated - speed) + nextMass * (nextSpeed - Math.hypot(dx, dy))
    gravityImpulseX += mass * (hx - vx) + nextMass * (nx - dx)
    gravityImpulseY += mass * (hy - vy) + nextMass * (ny - dy)
    transferredMomentum += mass * accelerated - nextMass * Math.hypot(dx, dy)
    transferredMomentumX += mass * hx - nextMass * dx; transferredMomentumY += mass * hy - nextMass * dy
    const loss = .5 * mass * accelerated ** 2 - .5 * nextMass * (dx ** 2 + dy ** 2)
    deposited += loss; seconds += dt; distance += (accelerated + Math.hypot(dx, dy)) / 2 * dt
    altitude = Math.max(bottom, nr - radiusM); mass = nextMass; speed = nextSpeed; vx = nx; vy = ny
    points.push({ seconds, altitudeKm: altitude / 1000, distanceKm: distance / 1000,
      speedKmS: speed / 1000, massKg: mass, kineticEnergyJ: .5 * mass * speed ** 2, depositedEnergyJ: deposited, gravityWorkJ: gravityWork,
      pressurePa, spread, lossPerMeter: loss / Math.max(1e-12, (accelerated + Math.hypot(dx, dy)) / 2 * dt), gravityImpulseKgMS: gravityImpulse, transferredMomentumKgMS: transferredMomentum,
      x: x / 1000, y: y / 1000, vx: vx / 1000, vy: vy / 1000, gravityImpulseX, gravityImpulseY, transferredMomentumX, transferredMomentumY })
    if (altitude > top + height) break // A grazing trajectory can leave the atmosphere again.
    if (points[points.length - 1].lossPerMeter > points[peakIndex].lossPerMeter) peakIndex = points.length - 1
  }
  return { points, atmosphere, peakIndex, vacuumSeconds, initialVelocity: [start.vx * 1000, start.vy * 1000] as const, initialEnergyJ, initialMomentumKgMS, initialMassKg: input.massKg,
    ablatedMassKg: input.massKg - mass, depositedEnergyJ: deposited, strengthPa, heatTransfer, dragCoefficient, heatOfAblationJkg,
    breakupAltitudeKm: breakHeight === null ? null : breakHeight / 1000, angleDeg: input.angleDeg,
    reachesGround: body.surface !== 'fluid' && (!atmosphere || altitude <= Math.cbrt(3 * mass / (4 * Math.PI * input.densityKgM3)) + .001), final: points[points.length - 1] }
}

/** Interpolation of an immutable trace makes scrubbing and frame rate independent. */
export function sampleEntry(entry: ReturnType<typeof integrateEntry>, seconds: number): EntryPoint {
  const points = entry.points
  if (seconds <= 0) return { ...points[0] }
  if (seconds >= entry.final.seconds) return { ...entry.final }
  let low = 0, high = points.length - 1
  while (high - low > 1) { const mid = (low + high) >>> 1; if (points[mid].seconds > seconds) high = mid; else low = mid }
  const a = points[low], b = points[high], f = (seconds - a.seconds) / (b.seconds - a.seconds)
  const point = { ...a }
  for (const key of Object.keys(point) as (keyof EntryPoint)[]) point[key] = a[key] + (b[key] - a[key]) * f
  point.speedKmS = Math.sqrt(2 * point.kineticEnergyJ / point.massKg) / 1000
  const velocityScale = point.speedKmS / Math.hypot(point.vx, point.vy)
  point.vx *= velocityScale; point.vy *= velocityScale
  point.transferredMomentumX = entry.initialMassKg * entry.initialVelocity[0] + point.gravityImpulseX - point.massKg * point.vx * 1000
  point.transferredMomentumY = entry.initialMassKg * entry.initialVelocity[1] + point.gravityImpulseY - point.massKg * point.vy * 1000
  point.transferredMomentumKgMS = entry.initialMomentumKgMS + point.gravityImpulseKgMS - point.massKg * point.speedKmS * 1000
  return point
}
