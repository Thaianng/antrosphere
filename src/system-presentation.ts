/** Render-only minimum apparent radius. Physics and camera arrival distances keep their original radius. */
export function presentationRadius(radius: number, depth: number, focalPixels: number, minimumPixels: number, limit = Infinity): number {
  if (depth <= 0 || minimumPixels <= 0) return radius
  return Math.max(radius, Math.min(depth * minimumPixels / focalPixels, limit))
}

/** Keep a fixed local camera for continuous travel; follow calendar jumps so the system stays in view. */
export function inertialDays(days: number, dailySpeed: number, viewSpan: number): number {
  return Math.abs(days * dailySpeed) < viewSpan * .1 ? days : 0
}

export type ScaleMode = 'explore' | 'real' | 'diagram'
export type Scale = { k: number; x: number; body: number; sun: number; moon: number }
/** Presentation transforms only. Ephemerides and physical radii remain in km. */
export const SCALES: Record<ScaleMode, Scale> = {
  explore: { k: 1, x: 1, body: 40, sun: 5, moon: 1 },
  real: { k: 1, x: 1, body: 1, sun: 1, moon: 1 },
  diagram: { k: 6, x: .5, body: 150, sun: 8, moon: .3 },
}
export function isScaleMode(mode: string): mode is ScaleMode {
  return Object.hasOwn(SCALES, mode)
}
