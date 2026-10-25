import { PHYSICAL_BODIES } from './body-physics.ts'

export const G = 6.67430e-11
export type ProjectileKind = 'comet' | 'rock' | 'iron'
export type ImpactInput = Readonly<{
  target: string; kind: ProjectileKind; projectileId?: string; massKg: number; densityKgM3: number
  speedKmS: number; angleDeg: number; azimuthDeg: number
  latitudeDeg: number; longitudeDeg: number
}>
export const DEFAULT_IMPACT: ImpactInput = { target: 'earth', kind: 'comet', massKg: 1e13, densityKgM3: 533, speedKmS: 20, angleDeg: 45, azimuthDeg: 0, latitudeDeg: 40, longitudeDeg: -100 }
export type EncounterPoint = Readonly<{ x: number; y: number; vx: number; vy: number; seconds: number }>
export type Encounter = Readonly<{ input: ImpactInput; summary: ReturnType<typeof impactSummary>; points: readonly EncounterPoint[]; durationSeconds: number }>

export function validateImpact(input: ImpactInput): void {
  const target = PHYSICAL_BODIES[input.target]
  if (!Object.hasOwn(PHYSICAL_BODIES, input.target) || !target) throw new RangeError('Unknown impact target.')
  if (!['comet', 'rock', 'iron'].includes(input.kind)) throw new RangeError('Unknown projectile material.')
  const ranges = { massKg: [1e3, target.massKg * .01], densityKgM3: [100, 10000], speedKmS: [.1, 120], angleDeg: [5, 90], azimuthDeg: [-180, 180], latitudeDeg: [-90, 90], longitudeDeg: [-180, 180] } as const
  for (const key of Object.keys(ranges) as (keyof typeof ranges)[]) {
    const [minimum, maximum] = ranges[key]
    if (!Number.isFinite(input[key]) || input[key] < minimum || input[key] > maximum) throw new RangeError(`${key}: ${minimum}–${maximum}`)
  }
}

/** Incoming speed is v-infinity relative to the target; no orbital speed is silently added. */
export function impactSummary(input: ImpactInput) {
  validateImpact(input)
  const body = PHYSICAL_BODIES[input.target], mu = G * body.massKg / 1e9
  const projectileRadiusKm = Math.cbrt(3 * input.massKg / (4 * Math.PI * input.densityKgM3)) / 1000
  const contactRadiusKm = body.radiusKm + projectileRadiusKm
  const contactSpeedKmS = Math.sqrt(input.speedKmS ** 2 + 2 * mu / contactRadiusKm)
  const energyJ = .5 * input.massKg * (contactSpeedKmS * 1000) ** 2
  return {
    projectileRadiusKm, contactRadiusKm, contactSpeedKmS, contactAngleDeg: input.angleDeg,
    energyJ, momentumKgMS: input.massKg * contactSpeedKmS * 1000, tntMegatons: energyJ / 4.184e15,
    gravityMS2: G * body.massKg / (body.radiusKm * 1000) ** 2,
    escapeKmS: Math.sqrt(2 * mu / body.radiusKm),
    bindingEnergyJ: .6 * G * body.massKg ** 2 / (body.radiusKm * 1000),
    surface: body.surface,
  }
}

/** Velocity Verlet in km/s, integrated backwards from the desired contact geometry. */
export function createEncounter(input: ImpactInput): Encounter {
  const summary = impactSummary(input), body = PHYSICAL_BODIES[input.target]
  const mu = G * body.massKg / 1e9, angle = input.angleDeg * Math.PI / 180
  let x = summary.contactRadiusKm, y = 0
  let vx = -summary.contactSpeedKmS * Math.sin(angle), vy = summary.contactSpeedKmS * Math.cos(angle)
  const step = -summary.contactRadiusKm / summary.contactSpeedKmS * .0015
  const points: EncounterPoint[] = [{ x, y, vx, vy, seconds: 0 }]
  let seconds = 0
  for (let i = 0; Math.hypot(x, y) < body.radiusKm * 4; i++) {
    if (i >= 11998) throw new RangeError('The selected encounter exceeds the integration budget.')
    const r = Math.hypot(x, y), ax = -mu * x / r ** 3, ay = -mu * y / r ** 3
    const nx = x + vx * step + .5 * ax * step ** 2, ny = y + vy * step + .5 * ay * step ** 2
    const nr = Math.hypot(nx, ny), nax = -mu * nx / nr ** 3, nay = -mu * ny / nr ** 3
    vx += .5 * (ax + nax) * step; vy += .5 * (ay + nay) * step
    x = nx; y = ny; seconds += step
    points.push({ x, y, vx, vy, seconds })
  }
  const durationSeconds = -seconds
  points.reverse()
  return { input: { ...input }, summary, points: points.map(point => ({ ...point, seconds: point.seconds + durationSeconds })), durationSeconds }
}

/** Sample by physical elapsed time, so scrubbing never depends on previous render frames. */
export function sampleEncounter(encounter: Encounter, progress: number): EncounterPoint {
  if (!Number.isFinite(progress) || progress < 0 || progress > 1) throw new RangeError('Encounter progress must be within 0–1.')
  const { points, durationSeconds } = encounter
  if (progress === 0) return points[0]
  if (progress === 1) return points[points.length - 1]
  const time = progress * durationSeconds
  let low = 0, high = points.length - 1
  while (high - low > 1) { const mid = (low + high) >>> 1; if (points[mid].seconds > time) high = mid; else low = mid }
  const a = points[low], b = points[high], fraction = (time - a.seconds) / (b.seconds - a.seconds)
  return { x: a.x + (b.x - a.x) * fraction, y: a.y + (b.y - a.y) * fraction,
    vx: a.vx + (b.vx - a.vx) * fraction, vy: a.vy + (b.vy - a.vy) * fraction, seconds: time }
}
