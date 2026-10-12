import { depthOf, iso, pathOf, roundedPlan, towardViewer, type Projection } from './iso.ts'
import { disc, faceMatrix, line, screw, slab, type Part } from './parts.ts'

export const NUMEROLOGY_CAMERA: Projection = { origin: [350, 210], scale: 1.42, azimuth: 90, elevation: 60 }
export const COUNTER_TRAVEL = 176
type NumerologyParts = { feet: Part[]; base: Part; counters: Part[][]; rails: Part[]; carriage: Part[]; stops: Part[]; control: Part[] }

/** A reduction calculator: eight foot parts, a base, two ten-part counter banks, eight rail parts,
 *  a twelve-part travelling counter, two end stops, and a crown, ruler and maker plate. */
export function numerologyParts(P: Projection): NumerologyParts {
  const feet: Part[] = []
  for (const x of [-142, 142]) for (const y of [-78, 78]) feet.push(disc(`foot ${x} ${y}`, x, y, 7, -24, 10, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 8, -14, 2, P, 'mid'))
  const base = slab('calculator bench', { x: -155, y: -92, w: 310, d: 184, r: 12 }, -12, 12, P, 'mid')
  const counters = [-88, 88].map((x, bank): Part[] => {
    const parts = [slab(`counter housing ${bank}`, { x: x - 41, y: -66, w: 82, d: 51, r: 5 }, 0, 5, P, 'mid'), slab(`counter well ${bank}`, { x: x - 32, y: -59, w: 64, d: 35, r: 2 }, 5, 1, P, 'lo')]
    for (const dx of [-20, 0, 20]) {
      parts.push(slab(`digit drum ${bank} ${dx}`, { x: x + dx - 8, y: -57, w: 16, d: 31, r: 2 }, 6, 2, P, 'hi'))
      parts.push(slab(`drum axle ${bank} ${dx}`, { x: x + dx - 6, y: -63, w: 12, d: 4, r: 1 }, 5, 3, P, 'mid'))
    }
    parts.push(slab(`counter front lip ${bank}`, { x: x - 34, y: -24, w: 68, d: 3, r: .5 }, 5, 4, P, 'mid'), slab(`counter rear lip ${bank}`, { x: x - 34, y: -66, w: 68, d: 3, r: .5 }, 5, 4, P, 'mid'))
    return parts
  })
  const rails: Part[] = [], stops: Part[] = []
  for (const y of [7, 47]) {
    for (const x of [-122, 122]) rails.push(slab(`rail pedestal ${x} ${y}`, { x: x - 5, y: y - 3, w: 10, d: 6, r: 1 }, 1, 2, P, 'mid'))
    rails.push(slab(`rail ${y}`, { x: -127, y: y - 2, w: 254, d: 4, r: 1 }, 3, 3, P, 'hi'))
    rails.push(slab(`rail bed ${y}`, { x: -127, y: y - 4, w: 254, d: 8, r: 1 }, 0, 1, P, 'lo'))
  }
  for (const x of [-132, 127]) stops.push(slab(`end stop ${x}`, { x, y: 3, w: 5, d: 49, r: 1 }, 0, 9, P, 'mid'))
  const carriage: Part[] = []
  for (const x of [-110, -66]) for (const y of [7, 47]) carriage.push(disc(`counter roller ${x} ${y}`, x, y, 5, 6, 3, P, 'mid'))
  carriage.push(slab('travelling counter', { x: -120, y: 2, w: 64, d: 50, r: 3 }, 9, 3, P, 'mid'), slab('travelling counter well', { x: -113, y: 10, w: 50, d: 32, r: 2 }, 12, 1, P, 'lo'))
  for (const x of [-104, -88, -72]) {
    carriage.push(slab(`travelling drum ${x}`, { x: x - 6, y: 12, w: 12, d: 28, r: 1 }, 13, 2, P, 'lit'))
    carriage.push(slab(`travelling axle ${x}`, { x: x - 4, y: 7, w: 8, d: 3, r: .5 }, 12, 3, P, 'mid'))
  }
  const control = [disc('release foot', -116, 73, 11, 0, 2, P, 'mid'), disc('release crown', -116, 73, 9, 2, 10, P, 'hi'), disc('release cap', -116, 73, 7.5, 12, 1, P, 'mid'), slab('reduction ruler', { x: -82, y: 68, w: 162, d: 9, r: 1 }, 0, 1, P, 'lo'), slab('maker plate', { x: -29, y: -67, w: 58, d: 9, r: 1 }, 0, 1, P, 'lo')]
  return { feet, base, counters, rails, carriage, stops, control }
}

function ordered(parts: Part[], P: Projection): string {
  const depth = (p: Part): number => depthOf([p.ring.reduce((s, v) => s + v[0], 0) / p.ring.length, p.ring.reduce((s, v) => s + v[1], 0) / p.ring.length, p.z + p.height / 2], P)
  return [...parts].sort((a, b) => a.z - b.z || depth(a) - depth(b)).map(p => p.svg).join('')
}

function digitsAt(id: string, x: number, y: number, z: number, spacing: number, size: number, P: Projection): string {
  return `<g transform="${faceMatrix([x, y, z], P)}" class="nm-digits">${[-1, 0, 1].map((offset, i) => `<text id="${id}-${i}" x="${offset * spacing}" y="0" text-anchor="middle" font-size="${size}">–</text>`).join('')}</g>`
}

export function numerologyArt(P: Projection): string {
  const parts = numerologyParts(P), direction = towardViewer(P)
  const groove = `<path class="iso-line" data-tone="lo" d="${pathOf(roundedPlan({ x: -150, y: -87, w: 300, d: 174, r: 9 }, 8).map(([x, y]) => iso([x, y, 0], P)), true)}"/>`
  const screws = [-145, 145].flatMap(x => [-81, 81].map(y => screw(x, y, 0, P))).join('')
  const banks = parts.counters.map((bank, i) => `${ordered(bank, P)}${[-124, -52, 52, 124].filter(x => i === 0 ? x < 0 : x > 0).flatMap(x => [-60, -21].map(y => screw(x, y, 5, P))).join('')}${digitsAt(i === 0 ? 'nm-sum' : 'nm-result', i === 0 ? -88 : 88, -34, 8, 20, 21, P)}`).join('')
  const railScrews = [-125, 125].flatMap(x => [7, 47].map(y => screw(x, y, 6, P))).join('')
  const carriage = `<g id="nm-carriage">${ordered(parts.carriage, P)}${[-116, -60].flatMap(x => [6, 48].map(y => screw(x, y, 12, P))).join('')}${digitsAt('nm-current', -88, 33, 15, 16, 18, P)}</g>`
  const ticks = Array.from({ length: 40 }, (_, i) => line([[-79 + i * 4, 68, 1], [-79 + i * 4, i % 5 === 0 ? 76 : 71, 1]], P, i % 5 === 0 ? 'mid' : 'lo')).join('')
  const crown = Array.from({ length: 36 }, (_, i) => i * Math.PI / 18).filter(a => Math.cos(a) * direction[0] + Math.sin(a) * direction[1] > .1).map(a => line([[-116 + 9 * Math.cos(a), 73 + 9 * Math.sin(a), 2], [-116 + 9 * Math.cos(a), 73 + 9 * Math.sin(a), 12]], P, 'mid')).join('')
  return `<svg id="nm-svg" class="iso-svg" viewBox="0 0 700 420" role="img" aria-label="A mechanical reduction calculator"><ellipse class="machine-shadow" cx="350" cy="342" rx="234" ry="43"/>${ordered(parts.feet, P)}${parts.base.svg}${groove}${screws}${banks}${ordered(parts.rails, P)}${railScrews}${carriage}${ordered(parts.stops, P)}${parts.control.map(p => p.svg).join('')}${ticks}${crown}<text class="iso-engraving" transform="${faceMatrix([-25, -60, 1], P)}" font-size="3.5">DIGIT REDUCER</text></svg>`
}

export function calculatorPosition(P: Projection): [number, number] {
  const [x, y] = iso([-116, 73, 13], P)
  return [x / 700 * 100, y / 420 * 100]
}
