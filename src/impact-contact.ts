import { IMPACT_CONTACT, IMPACT_DURATION } from './cinematic-impact.ts'
const ramp = (start: number, end: number, value: number): number => {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

/** Seekable visual contact, not a material-strength or hydrodynamics calculation. */
export function sampleLabContact(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > IMPACT_DURATION) throw new RangeError('Contact time must be within 0–60 seconds.')
  const age = Math.max(0, seconds - IMPACT_CONTACT)
  return {
    age, visible: seconds < IMPACT_CONTACT + 2.5,
    breakup: ramp(.15, 2.4, age), penetration: ramp(0, 2.4, age), growth: ramp(0, 4, age),
    heat: ramp(0, .45, age) * Math.exp(-age / 12),
    flash: ramp(0, .12, age) * Math.exp(-Math.pow((age - .28) / .65, 2)),
    plume: ramp(0, .7, age) * Math.exp(-age / 22),
  }
}
