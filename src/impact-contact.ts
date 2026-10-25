import { IMPACT_CONTACT, IMPACT_DURATION } from './cinematic-impact.ts'
import type { ImpactOutcome } from './impact-outcome.ts'
const ramp = (start: number, end: number, value: number): number => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

/** Time-stretched stages: shock crossing, excavation, cooling. Never deletes or scales a body. */
export function sampleLabContact(seconds: number, outcome?: ImpactOutcome) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > IMPACT_DURATION) throw new RangeError('Contact time must be within 0–60 seconds.')
  const age = Math.max(0, seconds - IMPACT_CONTACT)
  return {
    age,
    breakup: outcome?.regime === 'low-speed' || outcome?.regime === 'outside-model' ? 0 : ramp(0, 4, age),
    penetration: ramp(0, 4, age), growth: ramp(0, 12, age),
    physicalExcavationSeconds: Math.max(0, Math.min(1, (age - 4) / 12)) * (outcome?.formationSeconds ?? 1),
    heat: ramp(0, .45, age) * Math.exp(-age / 12),
    flash: ramp(0, .12, age) * Math.exp(-Math.pow((age - .28) / .65, 2)),
    plume: ramp(0, .7, age) * Math.exp(-age / 22),
  }
}
