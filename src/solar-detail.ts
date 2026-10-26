import type { GraphicsQuality } from './graphics-quality'

type V3 = readonly [number, number, number]
export type SolarLoop = { centre: V3; tangent: V3; span: number; height: number; width: number; phase: number }
export const SOLAR_DETAIL = {
  lite: { regions: 2, strands: 1, segments: 24, sides: 4 },
  balanced: { regions: 5, strands: 3, segments: 40, sides: 5 },
  cinematic: { regions: 8, strands: 5, segments: 64, sides: 6 },
} as const
const random = (i: number): number => { const n = Math.sin(i * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n) }

/** Stable magnetic regions in body coordinates. Strands share two nearby photospheric footpoints. */
export function solarLoops(quality: GraphicsQuality): SolarLoop[] {
  const { regions, strands } = SOLAR_DETAIL[quality], loops: SolarLoop[] = []
  for (let i = 0; i < regions; i++) {
    const lat = (i % 2 ? -1 : 1) * (.14 + random(i + 1) * .4), lon = i * 2.399963 + .5
    const centre: V3 = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)]
    const east: V3 = [-Math.sin(lon), 0, -Math.cos(lon)]
    const north: V3 = [-Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)]
    const tilt = (random(i + 4) - .5) * 1.8
    const tangent = east.map((e, k) => e * Math.cos(tilt) + north[k] * Math.sin(tilt)) as [number, number, number]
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
