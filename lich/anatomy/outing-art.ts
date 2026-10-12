import { benchBase, benchFeet, crownKnurl, crownParts, orderedParts, polar, ringSegments } from './instrument.ts'
import { disc, faceMatrix, line, ringLine, screw, slab, solid, type Part } from './parts.ts'
import { extrude, type Projection } from './iso.ts'

type OutingParts = { fixed: Part[]; lamps: Part[] }

/** A survey compass with two alidades and a twelve-hour witness rack; its compass is geographic north-up. */
export function outingParts(P: Projection): OutingParts {
  const fixed = [...benchFeet(P), benchBase(P), disc('compass bed', -30, 0, 82, 0, 3, P, 'mid')]
  const rim = ringSegments('compass rim', 73, 81, 8, 3, 4, P).map(part => {
    const ring = part.ring.map(([x, y]): [number, number] => [x - 30, y])
    return { ...part, ring, svg: compassSector(ring, P) }
  })
  fixed.push(...rim)
  fixed.push(disc('compass face', -30, 0, 72, 3, 1, P, 'lo'), disc('compass spindle', -30, 0, 8, 4, 10, P, 'mid'), disc('spindle cap', -30, 0, 5, 14, 1, P, 'hi'))
  fixed.push(slab('hour rack', { x: 77, y: -69, w: 56, d: 138, r: 4 }, 0, 3, P, 'mid'))
  const lamps: Part[] = []
  for (let i = 0; i < 12; i++) {
    const y = -61 + i * 10.6
    fixed.push(slab(`hour seat ${i}`, { x: 84, y, w: 42, d: 8, r: 1 }, 3, 1, P, 'lo'))
    lamps.push(slab(`hour indicator ${i}`, { x: 91, y: y + 1.5, w: 28, d: 5, r: .5 }, 4, 1, P, 'hi'))
  }
  fixed.push(...crownParts(-126, 62, 0, P))
  return { fixed, lamps }
}

function compassSector(ring: Part['ring'], P: Projection): string { return solid(extrude(ring, 3, 4, P, { convex: false, bevel: 0 }), 'mid') }

export function outingArt(P: Projection, points: string[]): string {
  const parts = outingParts(P)
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const [x, y] = polar(73, i * Math.PI / 36), [a, b] = polar(i % 9 === 0 ? 65 : i % 3 === 0 ? 69.5 : 70, i * Math.PI / 36)
    return line([[x - 30, y, 4], [a - 30, b, 4]], P, i % 9 === 0 ? 'hi' : 'mid')
  }).join('')
  const labels = points.map((text, i) => { const [x, y] = polar(76.5, i * Math.PI / 2 - Math.PI / 2); return `<g transform="${faceMatrix([x - 30, y + 2, 7], P)}"><text class="instrument-digits" text-anchor="middle" font-size="6.5">${text}</text></g>` }).join('')
  const lamps = parts.lamps.map((part, i) => `<g id="om-hour-${i}" class="om-hour">${part.svg}</g>`).join('')
  const hands = `<g transform="${faceMatrix([-30, 0, 11], P)}"><g id="om-tai" class="om-hand om-tai"><path d="M0 -67L4 -45L1 8L-1 8L-4 -45Z"/></g></g><g transform="${faceMatrix([-30, 0, 12], P)}"><g id="om-hy" class="om-hand om-hy"><path d="M0 -61L4 -43L1 9L-1 9L-4 -43Z"/></g></g>`
  const spindle = parts.fixed.filter(p => p.name.includes('spindle'))
  const fixed = parts.fixed.filter(p => !p.name.includes('spindle'))
  const screws = [-145, 145].flatMap(x => [-81, 81].map(y => screw(x, y, 0, P))).join('') + [81, 129].flatMap(x => [-65, 65].map(y => screw(x, y, 3, P))).join('')
  return `<svg id="om-svg" class="iso-svg" viewBox="0 0 700 420" role="img"><ellipse class="machine-shadow" cx="350" cy="342" rx="234" ry="43"/>${orderedParts(fixed, P)}${screws}${ringLine(-30, 0, 73, 4, P, 'mid')}${ringLine(-30, 0, 65, 4, P, 'lo')}${ticks}${labels}${lamps}${hands}${orderedParts(spindle, P)}${crownKnurl(-126, 62, 0, P)}</svg>`
}
