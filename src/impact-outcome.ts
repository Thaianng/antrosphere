import { PHYSICAL_BODIES } from './body-physics.ts'
import type { Encounter } from './impact-physics.ts'
import type { ImpactSurface } from './impact-site.ts'

export const IMPACT_MODEL_SOURCE = 'https://doi.org/10.1111/j.1945-5100.2005.tb00157.x'
// NASA fact sheets: surface density / scale height. Giants use the 1-bar reference level.
const ATMOSPHERES: Readonly<Record<string, readonly [number, number]>> = {
  earth: [1.217, 8500], venus: [65, 15900], mars: [.016, 11000],
  jupiter: [.16, 27000], saturn: [.19, 59500], uranus: [.42, 27700], neptune: [.45, 19700],
}
export type ImpactRegime = 'crater' | 'water-impact' | 'airburst' | 'atmospheric-entry' | 'low-speed' | 'outside-model'
export type ImpactOutcome = ReturnType<typeof calculateOutcome>

/** Reduced-order estimates. No EOS, ablation, crater collapse, wind or global-disruption solver. */
export function calculateOutcome(encounter: Encounter, surface: ImpactSurface) {
  const { input, summary } = encounter, body = PHYSICAL_BODIES[input.target]
  const diameter = summary.projectileRadiusKm * 2000, initialSpeed = summary.contactSpeedKmS * 1000
  const initialEnergyJ = summary.energyJ, angle = input.angleDeg * Math.PI / 180
  const atmosphere = ATMOSPHERES[input.target], cd = 2
  // Eq. 9 is empirical over 1000–8000 kg/m³. Outside it, use its nearest bound as an explicit assumption.
  const assumedStrengthPa = 10 ** (2.107 + .0624 * Math.sqrt(Math.max(1000, Math.min(8000, input.densityKgM3))))
  let speed = initialSpeed, breakupAltitudeKm: number | null = null, burstAltitudeKm: number | null = null
  let peakAltitudeKm = 0, peakLoss = 0, spread = 1
  if (atmosphere) {
    const [density, height] = atmosphere, step = height / 160
    const bottom = body.family === 'rocky' ? 0 : -10 * height
    let breakHeight: number | null = null, dispersionLength = 1
    // Numerically integrate eqs. 5/6 with the eq. 15/16 pancake approximation, capped at fp=7.
    // Constant mass and straight entry; giant-planet extrapolation is explicitly marked in the UI.
    for (let altitude = 12 * height; altitude > bottom; altitude -= step) {
      const h = Math.max(bottom, altitude - step / 2), rho = density * Math.exp(-h / height)
      if (breakHeight === null && rho * speed ** 2 >= assumedStrengthPa) {
        breakHeight = h; breakupAltitudeKm = h / 1000
        dispersionLength = diameter * Math.sin(angle) * Math.sqrt(input.densityKgM3 / (cd * rho))
      }
      if (breakHeight !== null) {
        spread = Math.min(7, Math.sqrt(1 + (2 * height / dispersionLength * Math.expm1((breakHeight - h) / (2 * height))) ** 2))
        if (spread >= 7 && burstAltitudeKm === null) burstAltitudeKm = h / 1000
      }
      const area = Math.PI / 4 * (diameter * spread) ** 2
      const next = speed * Math.exp(-cd * rho * area * Math.min(step, altitude - bottom) / (2 * input.massKg * Math.sin(angle)))
      const loss = .5 * input.massKg * (speed ** 2 - next ** 2) / step
      if (loss > peakLoss) { peakLoss = loss; peakAltitudeKm = h / 1000 }
      speed = next
      if (speed < initialSpeed * .001) break
    }
  }
  const remainingEnergyJ = .5 * input.massKg * speed ** 2
  const depositedEnergyJ = initialEnergyJ - remainingEnergyJ
  let regime: ImpactRegime = body.family === 'rocky' ? surface === 'water' ? 'water-impact' : 'crater' : 'atmospheric-entry'
  if (body.family === 'rocky' && burstAltitudeKm !== null && burstAltitudeKm > 0 && depositedEnergyJ > initialEnergyJ * .5) regime = 'airburst'
  else if (body.family === 'rocky' && speed < 3000) regime = 'low-speed'
  let transientCraterKm: number | null = null
  // Crustal density is an explicit rock-target assumption, not the body's mean density.
  const assumedTargetDensityKgM3 = input.target === 'pluto' || input.target === 'ceres' ? 1000 : 2700
  if (regime === 'crater' && input.angleDeg >= 15) {
    transientCraterKm = 1.161 * (input.densityKgM3 / assumedTargetDensityKgM3) ** (1 / 3)
      * diameter ** .78 * speed ** .44 * summary.gravityMS2 ** -.22 * Math.sin(angle) ** (1 / 3) / 1000
    if (transientCraterKm < .2) transientCraterKm = null // strength-dominated cratering is outside eq. 21.
  }
  // Conservative applicability guard, not a prediction of the threshold for total planetary disruption.
  if (initialEnergyJ / summary.bindingEnergyJ >= .01 || diameter / 1000 > body.radiusKm * .1
    || (transientCraterKm !== null && transientCraterKm > body.radiusKm * .2)) {
    regime = 'outside-model'; transientCraterKm = null
  }
  const eventAltitudeKm = regime === 'airburst' || regime === 'atmospheric-entry' ? peakAltitudeKm : 0
  const formationSeconds = transientCraterKm === null ? Math.max(1, diameter / Math.max(1, initialSpeed)) : Math.sqrt(transientCraterKm * 1000 / summary.gravityMS2)
  return { family: body.family, regime, surface, eventAltitudeKm, breakupAltitudeKm, burstAltitudeKm,
    initialEnergyJ, remainingEnergyJ, depositedEnergyJ, groundSpeedKmS: regime === 'crater' || regime === 'water-impact' ? speed / 1000 : null,
    transientCraterKm, formationSeconds, assumedStrengthPa, assumedTargetDensityKgM3, atmosphere: atmosphere ?? null, spread }
}
