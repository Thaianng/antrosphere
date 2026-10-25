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
  const active = seconds >= IMPACT_CONTACT
  const energetic = active && outcome?.regime !== 'low-speed' && outcome?.regime !== 'outside-model'
  return {
    age, active,
    phase: seconds < IMPACT_CONTACT ? 'approach' : age < 4 ? 'contact' : age < 16 ? 'ejection' : 'aftermath',
    breakup: energetic ? ramp(0, 2.4, age) : 0,
    penetration: ramp(.15, 4, age), growth: energetic ? ramp(0, .2, age) * (.25 + .75 * ramp(0, 12, age)) : 0,
    physicalExcavationSeconds: Math.max(0, Math.min(1, (age - 4) / 12)) * (outcome?.formationSeconds ?? 1),
    heat: energetic ? Math.exp(-age / 12) : 0,
    flash: energetic ? Math.exp(-age / 2.2) : 0,
    plume: energetic ? ramp(0, .3, age) * Math.exp(-age / 22) : 0,
  }
}
