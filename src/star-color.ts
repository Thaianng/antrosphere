/** Tanner Helland's blackbody fit, normalised to a white of ~6500 K. */
export function kelvinToRgb(k: number): [number, number, number] {
  const t = k / 100
  const r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332)
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755)
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305
  const c = (x: number): number => Math.min(Math.max(x, 0), 255) / 255
  return [c(r), c(g), c(b)]
}
