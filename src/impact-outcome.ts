import { PHYSICAL_BODIES } from './body-physics.ts'
import type { Encounter } from './impact-physics.ts'
import type { ImpactSurface } from './impact-site.ts'
import { integrateEntry } from './impact-entry.ts'

export const IMPACT_MODEL_SOURCE = 'https://doi.org/10.1111/j.1945-5100.2005.tb00157.x'
export type ImpactRegime = 'crater' | 'water-impact' | 'airburst' | 'atmospheric-entry' | 'low-speed' | 'outside-model'
export type ImpactOutcome = ReturnType<typeof calculateOutcome>

/** Coupled local entry and empirical excavation; no EOS, final collapse or global-disruption solver. */
export function calculateOutcome(encounter: Encounter, surface: ImpactSurface) {
  const { input, summary } = encounter, body = PHYSICAL_BODIES[input.target]
  const entry = integrateEntry(encounter), final = entry.final, peak = entry.points[entry.peakIndex]
  const diameter = summary.projectileRadiusKm * 2000
  const angle = Math.asin(Math.max(0, Math.min(1, -(final.x * final.vx + final.y * final.vy) / (Math.hypot(final.x, final.y) * final.speedKmS))))
  const remnantDiameter = diameter * Math.cbrt(final.massKg / input.massKg), speed = final.speedKmS * 1000
  const initialEnergyJ = entry.initialEnergyJ + final.gravityWorkJ
  const remainingEnergyJ = final.kineticEnergyJ, depositedEnergyJ = final.depositedEnergyJ
  let regime: ImpactRegime = body.family === 'rocky' ? surface === 'water' ? 'water-impact' : 'crater' : 'atmospheric-entry'
  if (body.family === 'rocky' && (!entry.reachesGround || speed < 3000) && peak.altitudeKm > 0 && depositedEnergyJ > initialEnergyJ * .5) regime = 'airburst'
  else if (body.family === 'rocky' && (!entry.reachesGround || speed < 3000)) regime = 'low-speed'
  let transientCraterKm: number | null = null
  // Crustal density is an explicit rock-target assumption, not the body's mean density.
  const assumedTargetDensityKgM3 = input.target === 'pluto' || input.target === 'ceres' ? 1000 : 2700
  if (regime === 'crater' && input.angleDeg >= 15) {
    transientCraterKm = 1.161 * (input.densityKgM3 / assumedTargetDensityKgM3) ** (1 / 3)
      * remnantDiameter ** .78 * speed ** .44 * summary.gravityMS2 ** -.22 * Math.sin(angle) ** (1 / 3) / 1000
    if (transientCraterKm < .2) transientCraterKm = null // strength-dominated cratering is outside eq. 21.
  }
  // Conservative applicability guard, not a prediction of the threshold for total planetary disruption.
  if (initialEnergyJ / summary.bindingEnergyJ >= .01 || diameter / 1000 > body.radiusKm * .1
    || (transientCraterKm !== null && transientCraterKm > body.radiusKm * .2)) {
    regime = 'outside-model'; transientCraterKm = null
  }
  const event = regime === 'airburst' || regime === 'atmospheric-entry' ? peak : final
  const eventAltitudeKm = regime === 'airburst' || regime === 'atmospheric-entry' ? event.altitudeKm : 0
  const cloudDiameterM = diameter * Math.cbrt(event.massKg / input.massKg) * event.spread
  const shockSeconds = diameter / (event.speedKmS * 1000)
  const formationSeconds = transientCraterKm === null ? Math.max(shockSeconds, Math.sqrt(cloudDiameterM / summary.gravityMS2)) : Math.sqrt(transientCraterKm * 1000 / summary.gravityMS2)
  return { encounter, family: body.family, regime, surface, entry, eventEntrySeconds: event.seconds, vacuumSeconds: entry.vacuumSeconds, eventPoint: event, eventRotation: Math.atan2(event.y, event.x),
    shockSeconds, aftermathSeconds: Math.max(30, formationSeconds * 5, shockSeconds * 40, final.seconds - event.seconds),
    eventAltitudeKm, breakupAltitudeKm: entry.breakupAltitudeKm, burstAltitudeKm: regime === 'airburst' ? eventAltitudeKm : null,
    initialEnergyJ, remainingEnergyJ, depositedEnergyJ, groundSpeedKmS: regime === 'crater' || regime === 'water-impact' ? speed / 1000 : null,
    transientCraterKm, formationSeconds, assumedStrengthPa: entry.strengthPa, assumedTargetDensityKgM3,
    atmosphere: entry.atmosphere, spread: final.spread, targetMassKg: body.massKg, angleDeg: angle * 180 / Math.PI }
}
