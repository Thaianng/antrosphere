import { PHYSICAL_BODIES } from './body-physics.ts'
import { IMPACT_MARKER_RADIUS } from './cinematic-impact.ts'
import type { Encounter } from './impact-physics.ts'
import type { ImpactOutcome } from './impact-outcome.ts'

/** Display dimensions only. Numerical outcomes retain their physical SI/km values. */
export function impactDisplay(encounter: Encounter, outcome: ImpactOutcome, support: number) {
  const unitScale = 2.8 / PHYSICAL_BODIES[encounter.input.target].radiusKm
  const physicalRadius = encounter.summary.projectileRadiusKm * unitScale
  const radius = Math.max(IMPACT_MARKER_RADIUS, physicalRadius), footprint = radius * support
  const physicalCraterRadius = (outcome.transientCraterKm ?? 0) * .5 * unitScale
  const craterRadius = Math.max(physicalCraterRadius, Math.min(.7, footprint * 2.4))
  return { unitScale, radius, footprint, craterRadius,
    projectileScale: radius / physicalRadius,
    craterScale: physicalCraterRadius > 0 ? craterRadius / physicalCraterRadius : null,
    effectScale: Math.max(footprint * 1.3, Math.min(.7, (encounter.summary.energyJ / 1e23) ** .23 * .25)),
  }
}
