import { PHYSICAL_BODIES } from './body-physics.ts'
import { IMPACT_MARKER_RADIUS } from './cinematic-impact.ts'
import type { Encounter } from './impact-physics.ts'
import type { ImpactOutcome } from './impact-outcome.ts'

/** Display dimensions only. Numerical outcomes retain their physical SI/km values. */
export function impactDisplay(encounter: Encounter, outcome: ImpactOutcome, support: number, physicalScale = false) {
  const unitScale = 2.8 / PHYSICAL_BODIES[encounter.input.target].radiusKm
  const physicalRadius = encounter.summary.projectileRadiusKm * unitScale
  const radius = physicalScale ? physicalRadius : Math.max(IMPACT_MARKER_RADIUS, physicalRadius), footprint = radius * support
  const physicalCraterRadius = (outcome.transientCraterKm ?? 0) * .5 * unitScale
  const materialDensity = outcome.surface === 'water' ? 1000 : outcome.atmosphere?.[0] ?? 2700
  // Dimensional gravity/energy length for a visible disturbance, not a predicted plume or final crater.
  const disturbanceRadius = (outcome.initialEnergyJ / (materialDensity * encounter.summary.gravityMS2)) ** .25 * unitScale / 1000
  const craterRadius = physicalScale ? physicalCraterRadius : Math.max(physicalCraterRadius, Math.min(.7, footprint * 2.4))
  return { unitScale, radius, footprint, craterRadius, disturbanceRadius, physicalScale,
    projectileScale: radius / physicalRadius,
    craterScale: physicalCraterRadius > 0 ? craterRadius / physicalCraterRadius : null,
    effectScale: physicalScale ? Math.max(footprint * 1.3, physicalCraterRadius * .5, physicalRadius * outcome.eventPoint.spread, outcome.surface === 'rock' ? 0 : disturbanceRadius * .35) : Math.max(footprint * 1.3, Math.min(.7, (encounter.summary.energyJ / 1e23) ** .23 * .25)),
  }
}
