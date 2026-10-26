import type { GraphicsQuality } from './graphics-quality'

type V3 = readonly [number, number, number]
type MutableV3 = [number, number, number]
export type SolarLoop = { centre: V3; tangent: V3; span: number; height: number; width: number; phase: number }
export type SolarRegion = { slot: number; period: number; offset: number; generation: number; centre: MutableV3; tangent: MutableV3; age: number; opacity: number; growth: number; amplitude: number }
export const SOLAR_DETAIL = {
  lite: { regions: 2, strands: 1, segments: 24, sides: 4 },
  balanced: { regions: 5, strands: 3, segments: 40, sides: 5 },
  cinematic: { regions: 8, strands: 5, segments: 64, sides: 6 },
} as const
const random = (i: number): number => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }
const smooth = (a: number, b: number, x: number): number => { const f = Math.max(0, Math.min(1, (x - a) / (b - a))); return f * f * (3 - 2 * f) }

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
      centre, tangent, span: (.085 + random(i + 10) * .065) * (1 + j * .055),
      height: (.08 + random(i + 20) * .15) * (1 + j * .095), width: .0028 + random(i + j + 30) * .002,
      phase: i * 1.71 + j * .41,
    })
  }
  return loops
}

export function solarLoopPoint(loop: SolarLoop, t: number): [number, number, number] {
  const angle = (2 * t - 1) * loop.span, r = 1.004 + loop.height * Math.pow(Math.max(0, Math.sin(Math.PI * t)), .85)
  return loop.centre.map((c, i) => (c * Math.cos(angle) + loop.tangent[i] * Math.sin(angle)) * r) as [number, number, number]
}

/** The present Sun's arches fade during expansion and disappear once the compact remnant is exposed. */
export function solarActivity(radius: number): number {
  const f = Math.max(0, Math.min(1, (radius - .08) / .42))
  return f * f * (3 - 2 * f) / Math.sqrt(Math.max(1, radius))
}
