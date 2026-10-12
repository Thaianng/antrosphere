import { depthOf, iso, towardViewer, type Flat, type Point3, type Projection } from './iso.ts'
import { disc, line, sector, slab, type Part } from './parts.ts'

export const INSTRUMENT_CAMERA: Projection = { origin: [350, 215], scale: 1.42, azimuth: 90, elevation: 60 }

export function polar(radius: number, angle: number): Flat { return [radius * Math.cos(angle), radius * Math.sin(angle)] }

export function nearestAngle(from: number, to: number): number { return from + (((to - from) % 360 + 540) % 360 - 180) }

export function orderedParts(parts: Part[], P: Projection): string {
  const depth = (p: Part): number => depthOf([p.ring.reduce((s, v) => s + v[0], 0) / p.ring.length, p.ring.reduce((s, v) => s + v[1], 0) / p.ring.length, p.z + p.height / 2], P)
  return [...parts].sort((a, b) => a.z - b.z || depth(a) - depth(b)).map(p => p.svg).join('')
}

export function benchFeet(P: Projection): Part[] {
  return [-142, 142].flatMap(x => [-78, 78].flatMap(y => [disc(`foot ${x} ${y}`, x, y, 7, -24, 10, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 8, -14, 2, P, 'mid')]))
}

export function ringSegments(name: string, inner: number, outer: number, count: number, z: number, height: number, P: Projection): Part[] {
  return Array.from({ length: count }, (_, i) => sector(`${name} ${i}`, inner, outer, i * Math.PI * 2 / count, (i + 1) * Math.PI * 2 / count, z, height, P, 'mid'))
}

export function crownParts(x: number, y: number, z: number, P: Projection): Part[] {
  return [disc('crown seat', x, y, 11, z, 2, P, 'mid'), disc('crown grip', x, y, 9, z + 2, 10, P, 'hi'), disc('crown cap', x, y, 7.5, z + 12, 1, P, 'mid')]
}

export function crownKnurl(x: number, y: number, z: number, P: Projection): string {
  const direction = towardViewer(P)
  return Array.from({ length: 36 }, (_, i) => i * Math.PI / 18).filter(a => Math.cos(a) * direction[0] + Math.sin(a) * direction[1] > .1).map(a => line([[x + 9 * Math.cos(a), y + 9 * Math.sin(a), z + 2], [x + 9 * Math.cos(a), y + 9 * Math.sin(a), z + 12]], P, 'mid')).join('')
}

export function screenPosition(point: Point3, P: Projection, height: number): Flat {
  const [x, y] = iso(point, P)
  return [x / 700 * 100, y / height * 100]
}

export function benchBase(P: Projection): Part { return slab('instrument bench', { x: -155, y: -92, w: 310, d: 184, r: 12 }, -12, 12, P, 'mid') }
