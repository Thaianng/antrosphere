import type { GraphicsQuality } from './graphics-quality'

type V3 = readonly [number, number, number]
type MutableV3 = [number, number, number]
export type SolarLoop = { centre: V3; tangent: V3; span: number; height: number; width: number; phase: number; skew: number; sway: number; bend: number }
export type SolarRegion = { slot: number; period: number; offset: number; generation: number; centre: MutableV3; tangent: MutableV3; age: number; opacity: number; growth: number; amplitude: number }
export const SOLAR_DETAIL = {
  lite: { regions: 2, strands: 1, segments: 24, sheets: 2 },
  balanced: { regions: 5, strands: 3, segments: 40, sheets: 2 },
  cinematic: { regions: 8, strands: 5, segments: 64, sheets: 3 },
} as const
// 695,700 km / 620 ≈ 1,120 km per representative granule; filter it when the view cannot resolve it.
export const SOLAR_GRAIN_SCALE = 620
const random = (i: number): number => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const smooth = (a: number, b: number, x: number): number => { const f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f) }

/** Illustrative leading/trailing spot radii, stable throughout a region's visible life. */
export function solarSpotRadius(slot: number, generation: number, foot: number): number {
  const seed = slot + generation * 137
  const leading = .016 + .01 * random(seed + 211)
  return foot === 0 ? leading : leading * (.4 + .18 * random(seed + 223))
}

function regionPose(slot: number, generation: number, centre: MutableV3, tangent: MutableV3): void {
  const seed = slot + generation * 137
  const lat = generation === 0 ? (slot % 2 ? -1 : 1) * (.14 + random(slot + 1) * .4) : (random(seed + 1) > .5 ? 1 : -1) * (.12 + random(seed + 2) * .42)
  const lon = generation === 0 ? slot * 2.399963 + .5 : random(seed + 3) * Math.PI * 2
  const tilt = (random(seed + 4) - .5) * 1.8, cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), si = Math.sin(lon)
  centre[0] = cl * co; centre[1] = sl; centre[2] = -cl * si
  tangent[0] = -si * Math.cos(tilt) - sl * co * Math.sin(tilt)
  tangent[1] = cl * Math.sin(tilt)
  tangent[2] = -co * Math.cos(tilt) + sl * si * Math.sin(tilt)
}

/** Accelerated illustrative lives, staggered across slots; fixed-size state is reused every frame. */
export function createSolarRegion(slot: number): SolarRegion {
  const region: SolarRegion = { slot, period: 24 + random(slot + 91) * 18, offset: .12 + .76 * ((slot * .61803398875 + .37) % 1), generation: -1, centre: [0, 0, 0], tangent: [0, 0, 0], age: 0, opacity: 0, growth: 0, amplitude: 1 }
  evolveSolarRegion(region, 0)
  return region
}

/** A new pose is selected only in the dark interval between two lives, never mid-arch. */
export function evolveSolarRegion(region: SolarRegion, seconds: number): boolean {
  const t = Math.max(0, seconds) / region.period + region.offset, generation = Math.floor(t), age = t - generation
  const changed = generation !== region.generation
  if (changed) {
    region.generation = generation
    regionPose(region.slot, generation, region.centre, region.tangent)
    region.amplitude = generation === 0 ? 1 : .75 + random(region.slot + generation * 137 + 7) * .45
  }
  region.age = age
  region.opacity = smooth(.015, .18, age) * (1 - smooth(.7, .94, age))
  region.growth = (.1 + .9 * smooth(.025, .35, age)) * (1 - .35 * smooth(.72, .94, age)) * region.amplitude
  return changed
}

/** Reusable arch templates; per-region GPU poses and radial growth animate each new life. */
export function solarLoops(quality: GraphicsQuality): SolarLoop[] {
  const { regions, strands } = SOLAR_DETAIL[quality], loops: SolarLoop[] = []
  for (let i = 0; i < regions; i++) {
    const centre: MutableV3 = [0, 0, 0], tangent: MutableV3 = [0, 0, 0]
    regionPose(i, 0, centre, tangent)
    for (let j = 0; j < strands; j++) loops.push({
      centre, tangent, span: (.085 + random(i + 10) * .065) * (j === 0 ? 1 : .82 + random(i * 17 + j + 40) * .36),
      height: (.08 + random(i + 20) * .15) * (j === 0 ? 1 : .76 + random(i * 23 + j + 50) * .4),
      width: .019 + random(i * 11 + j + 30) * .016, phase: i * 1.71 + j * .41,
      skew: (random(i * 13 + j + 60) - .5) * .6, sway: .01 + random(i * 19 + j + 70) * .015, bend: (random(i + j + 80) - .5) * .014,
    })
  }
  return loops
}

export function solarRibbonWidth(loop: SolarLoop, t: number): number {
  return loop.width * (.35 + .65 * Math.pow(Math.max(0, Math.sin(Math.PI * t)), .7)) * (.76 + .24 * Math.sin(t * 19 + loop.phase))
}

export function solarLoopPoint(loop: SolarLoop, t: number): [number, number, number] {
  const envelope = Math.max(0, Math.sin(Math.PI * t)), arch = t + loop.skew * envelope / Math.PI
  const angle = (2 * t - 1) * loop.span + loop.bend * envelope * Math.sin(Math.PI * t + loop.phase)
  const sway = loop.sway * envelope * (.65 * Math.sin(t * Math.PI * 2 + loop.phase) + .35 * Math.sin(t * Math.PI * 5 - loop.phase))
  const c = loop.centre, a = loop.tangent, r = (.998 + loop.height * Math.pow(Math.max(0, Math.sin(Math.PI * arch)), .5)) / Math.sqrt(1 + sway * sway)
  const b = [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]]
  return c.map((v, i) => (v * Math.cos(angle) + a[i] * Math.sin(angle) + b[i] * sway) * r) as [number, number, number]
}

/** The present Sun's arches fade during expansion and disappear once the compact remnant is exposed. */
export function solarActivity(radius: number): number {
  const f = Math.max(0, Math.min(1, (radius - .08) / .42))
  return f * f * (3 - 2 * f) / Math.sqrt(Math.max(1, radius))
}
