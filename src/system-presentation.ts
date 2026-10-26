/** Render-only minimum apparent radius. Physics and camera arrival distances keep their original radius. */
export function presentationRadius(radius: number, depth: number, focalPixels: number, minimumPixels: number, limit = Infinity): number {
  if (depth <= 0 || minimumPixels <= 0) return radius
  return Math.max(radius, Math.min(depth * minimumPixels / focalPixels, limit))
}

/** Keep a fixed local camera for continuous travel; follow calendar jumps so the system stays in view. */
export function inertialDays(days: number, dailySpeed: number, viewSpan: number): number {
  return Math.abs(days * dailySpeed) < viewSpan * .1 ? days : 0
}
