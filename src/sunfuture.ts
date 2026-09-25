// The Sun from now to its white-dwarf end, rounded from the evolutionary track of Schröder & Smith (2008).
// Rows: billion years from now, radius and luminosity (× today), surface temperature (K).
const TRACK: [number, number, number, number][] = [
  [0, 1, 1, 5772], [1, 1.05, 1.1, 5800], [2, 1.1, 1.2, 5820], [3.5, 1.2, 1.4, 5840], [5, 1.37, 1.7, 5800], [5.4, 1.47, 1.84, 5740],
  [6.3, 2.3, 2.7, 4950], [7, 5, 10, 4600], [7.4, 20, 110, 4150], [7.55, 100, 1000, 3500],
  [7.597, 256, 2730, 3100], // tip of the red-giant branch: ~1.2 AU
  [7.598, 11, 45, 4800], [7.71, 11, 45, 4800], // helium flash, then ~100 Myr of quiet helium burning
  [7.715, 60, 800, 3600], [7.72, 150, 4000, 3100], // asymptotic giant branch
  [7.7201, 0.08, 3000, 100000], [7.73, 0.015, 10, 60000], [7.8, 0.0126, 0.1, 20000], // bare hot core, then a cooling white dwarf
]
export const FUTURE_MAX = 1e15 // years: out to a black dwarf
const WD = 7.8 // Gyr: the end of the track; from here the white dwarf only cools
/** The time bar: the first 80% is the Sun's life (quadratic, as before), the rest log-scaled out to 10^15 years. */
export const sliderToFuture = (v: number) => (v <= 0.8 ? WD * 1e9 * (1 - (1 - v / 0.8) ** 2) : WD * 1e9 * (FUTURE_MAX / (WD * 1e9)) ** ((v - 0.8) / 0.2))
export const futureToSlider = (yr: number) => (yr <= WD * 1e9 ? 0.8 * (1 - Math.sqrt(1 - yr / (WD * 1e9))) : 0.8 + 0.2 * Math.log(yr / (WD * 1e9)) / Math.log(FUTURE_MAX / (WD * 1e9)))
/** Playback speed caps (years per second) for the short, dramatic stretches that would otherwise flash by in a frame. */
const SLOW: [number, number, number][] = [[7.59, 7.6, 1e6], [7.705, 7.7201, 2e6], [7.7201, 7.745, 5e6]]
export const futureRate = (gyr: number, rate: number) => {
  for (const [a, b, max] of SLOW) if (gyr >= a && gyr < b) return Math.sign(rate) * Math.min(Math.abs(rate), max)
  // the long cooling: speed up in proportion to the age, so 10^15 years pass in under a minute
  return gyr > WD ? rate * (1 + (50 * (gyr - WD)) / WD) : rate
}
const TIP = 7.597
/** Planetary nebula: the shed envelope glows for a few tens of thousands of years (stretched here so it can be seen). */
export const NEBULA_GYR: [number, number] = [7.7201, 7.74]

const STAGES: [number, string][] = [
  [0, 'Main sequence'], [5.4, 'Subgiant'], [7, 'Red giant'], [7.5975, 'Helium flash'], [7.6, 'Helium burning'],
  [7.712, 'Asymptotic giant'], [7.7201, 'Planetary nebula'], [7.74, 'White dwarf'],
]

/** White-dwarf cooling, rounded: Mestel's law (T ∝ t^−0.35) for the first 10 Gyr, then faster once the core has
 * crystallised (∝ t^−0.5): ~3,700 K after 10 Gyr, no visible glow (< 1,000 K) after ~140 Gyr, ~10 K at 10^15 years. */
function cooling(gyr: number) {
  const tc = gyr - 7.72, T10 = 20000 * (10 / 0.08) ** -0.35
  const T = tc <= 10 ? 20000 * (tc / 0.08) ** -0.35 : T10 * (tc / 10) ** -0.5
  return { R: 0.0126, L: 0.1 * (T / 20000) ** 4, T, maxR: TRACK.find((r) => r[0] === TIP)![1], stage: T < 1000 ? 'Black dwarf' : 'White dwarf' }
}

export function sunState(gyr: number) {
  if (gyr > WD) return cooling(gyr)
  let i = 0
  while (i < TRACK.length - 2 && TRACK[i + 1][0] <= gyr) i++
  const [t0, R0, L0, T0] = TRACK[i], [t1, R1, L1, T1] = TRACK[i + 1]
  const f = Math.min(1, Math.max(0, (gyr - t0) / (t1 - t0)))
  const lg = (a: number, b: number) => a * Math.pow(b / a, f) // radius, luminosity and temperature change geometrically
  let stage = STAGES[0][1]
  for (const [t, s] of STAGES) if (gyr >= t) stage = s
  const R = lg(R0, R1)
  return { R, L: lg(L0, L1), T: lg(T0, T1), maxR: gyr < TIP ? R : TRACK.find((r) => r[0] === TIP)![1], stage }
}
