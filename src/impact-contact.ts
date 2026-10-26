import { IMPACT_CONTACT, IMPACT_DURATION } from './cinematic-impact.ts'
import { sampleEncounter } from './impact-physics.ts'
import { sampleEntry } from './impact-entry.ts'
import type { ImpactOutcome } from './impact-outcome.ts'

/** One continuous physical clock; playback slows logarithmically through the short contact interval. */
export function sampleLabContact(seconds: number, outcome?: ImpactOutcome) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > IMPACT_DURATION) throw new RangeError('Contact time must be within 0–60 seconds.')
  const entryAt = outcome?.atmosphere ? 8 : IMPACT_CONTACT
  const active = seconds >= IMPACT_CONTACT
  const age = active && outcome ? outcome.shockSeconds * Math.expm1((seconds - IMPACT_CONTACT) / (IMPACT_DURATION - IMPACT_CONTACT) * Math.log1p(outcome.aftermathSeconds / outcome.shockSeconds)) : 0
  const entrySeconds = seconds < entryAt ? 0 : seconds < IMPACT_CONTACT ? (seconds - entryAt) / (IMPACT_CONTACT - entryAt) * (outcome?.eventEntrySeconds ?? 0) : (outcome?.eventEntrySeconds ?? 0) + age
  const point = outcome ? sampleEntry(outcome.entry, entrySeconds) : null
  const physicalSeconds = seconds < entryAt ? -(outcome?.eventEntrySeconds ?? 0) - (outcome?.vacuumSeconds ?? 0) * (1 - seconds / entryAt) : entrySeconds - (outcome?.eventEntrySeconds ?? 0)
  const energetic = !!outcome && outcome.regime !== 'outside-model' && outcome.regime !== 'low-speed'
  const ground = outcome?.regime === 'crater' || outcome?.regime === 'water-impact'
  const coupled = active && ground ? -Math.expm1(-age / outcome!.shockSeconds) : 0
  const vacuumPoint = seconds < entryAt && outcome ? sampleEncounter(outcome.encounter, seconds / entryAt * outcome.vacuumSeconds / outcome.encounter.durationSeconds) : null
  const speedKmS = vacuumPoint ? Math.hypot(vacuumPoint.vx, vacuumPoint.vy) : point ? point.speedKmS * (ground && active ? 1 - coupled : 1) : 0
  const kineticEnergyJ = point ? .5 * point.massKg * (speedKmS * 1000) ** 2 : 0
  const targetEnergyJ = ground && active ? outcome!.remainingEnergyJ - kineticEnergyJ : 0
  const peak = outcome?.entry.points[outcome.entry.peakIndex]
  const entryHeat = point && peak ? Math.min(1, point.lossPerMeter * point.speedKmS / Math.max(1, peak.lossPerMeter * peak.speedKmS)) : 0
  const flash = energetic && active ? Math.exp(-age / (outcome.shockSeconds * 3)) : 0
  const heat = energetic ? active ? Math.exp(-age / Math.max(outcome.shockSeconds * 5, outcome.formationSeconds)) : entryHeat : 0
  const depositedEnergyJ = point?.depositedEnergyJ ?? 0
  const totalTransferred = depositedEnergyJ + targetEnergyJ
  const available = (outcome?.entry.initialEnergyJ ?? 0) + (point?.gravityWorkJ ?? 0)
  const plume = energetic ? Math.min(1, totalTransferred / Math.max(1, available)) * Math.exp(-age / Math.max(1, outcome.formationSeconds * 4)) : 0
  const groundMomentum = ground && active ? outcome!.entry.final.massKg * (outcome!.entry.final.speedKmS - speedKmS) * 1000 : 0
  const transferredMomentumKgMS = (point?.transferredMomentumKgMS ?? 0) + groundMomentum
  const phase = seconds < entryAt ? 'approach' : !active ? (point?.spread ?? 1) > 1.05 ? 'breakup' : 'entry' : age < (outcome?.shockSeconds ?? 1) * 3 ? 'contact' : age < (outcome?.formationSeconds ?? 1) * 2 ? 'ejection' : 'aftermath'
  return {
    age, active, phase, vacuumPoint, physicalSeconds, entrySeconds, entryAt, point,
    massKg: point?.massKg ?? 0, massFraction: point && outcome ? point.massKg / outcome.entry.initialMassKg : 1,
    ablatedMassKg: point && outcome ? outcome.entry.initialMassKg - point.massKg : 0,
    speedKmS, kineticEnergyJ, depositedEnergyJ, targetEnergyJ, transferredMomentumKgMS,
    recoilMS: point && outcome ? Math.hypot(point.transferredMomentumX + (ground && active ? outcome.entry.final.massKg * outcome.entry.final.vx * 1000 * coupled : 0), point.transferredMomentumY + (ground && active ? outcome.entry.final.massKg * outcome.entry.final.vy * 1000 * coupled : 0)) / outcome.targetMassKg : 0,
    breakup: energetic ? Math.max(((point?.spread ?? 1) - 1) / 6, coupled) : 0,
    penetration: ground ? coupled : 0,
    growth: energetic && active ? -Math.expm1(-age / outcome.formationSeconds) : 0,
    physicalExcavationSeconds: age, heat, flash, plume,
    rockEjecta: energetic && ground && outcome.regime === 'crater' && outcome.transientCraterKm !== null,
  }
}
