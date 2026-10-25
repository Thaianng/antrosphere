export const IMPACT_DURATION = 60
export const IMPACT_CONTACT = 16
/** Minimum radius of the enlarged projectile marker in the laboratory's scene units. */
export const IMPACT_MARKER_RADIUS = .18
export type ImpactPhase = 'approach' | 'contact' | 'ejection' | 'aftermath'
export type ImpactFrame = Readonly<{
  seconds: number; phase: ImpactPhase; separation: number; heat: number
  ejecta: number; flash: number; fracture: number
}>

const ramp = (a: number, b: number, t: number): number => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

/** A seekable artistic sequence, not a calibrated hydrodynamics solver. */
export function sampleImpact(seconds: number): ImpactFrame {
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > IMPACT_DURATION) throw new RangeError('Impact time must be within 0–60 seconds.')
  return {
    seconds,
    phase: seconds < IMPACT_CONTACT ? 'approach' : seconds < 21 ? 'contact' : seconds < 43 ? 'ejection' : 'aftermath',
    separation: 8.8 - ramp(0, IMPACT_CONTACT, seconds) * 4.85 - ramp(IMPACT_CONTACT, 40, seconds) * 1.4,
    heat: ramp(IMPACT_CONTACT - 1, 23, seconds) * (1 - ramp(32, 65, seconds) * 0.85),
    ejecta: ramp(IMPACT_CONTACT, 24, seconds),
    flash: Math.exp(-Math.pow((seconds - 18) / 1.7, 2)) * ramp(IMPACT_CONTACT, 17, seconds),
    fracture: ramp(IMPACT_CONTACT, 29, seconds),
  }
}

export function advanceImpact(playback: { seconds: number; paused: boolean }, dt: number): number {
  sampleImpact(playback.seconds)
  if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Impact frame duration must be finite and non-negative.')
  return playback.paused ? playback.seconds : Math.min(IMPACT_DURATION, playback.seconds + dt)
}
