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
export const FUTURE_MAX = 7.8e9 // years
/** Playback speed caps (years per second) for the short, dramatic stretches that would otherwise flash by in a frame. */
const SLOW: [number, number, number][] = [[7.59, 7.6, 1e6], [7.705, 7.7201, 2e6], [7.7201, 7.745, 5e6]]
export const futureRate = (gyr: number, rate: number) => {
  for (const [a, b, max] of SLOW) if (gyr >= a && gyr < b) return Math.sign(rate) * Math.min(Math.abs(rate), max)
  return rate
}
const TIP = 7.597
/** Planetary nebula: the shed envelope glows for a few tens of thousands of years (stretched here so it can be seen). */
export const NEBULA_GYR: [number, number] = [7.7201, 7.74]

const STAGES: [number, string][] = [
  [0, 'Main sequence'], [5.4, 'Subgiant'], [7, 'Red giant'], [7.5975, 'Helium flash'], [7.6, 'Helium burning'],
  [7.712, 'Asymptotic giant'], [7.7201, 'Planetary nebula'], [7.74, 'White dwarf'],
]

export function sunState(gyr: number) {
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
