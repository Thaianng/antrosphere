import { iso, pathOf, roundedPlan, type Projection } from './iso.ts'
import { benchBase, benchFeet, crownKnurl, crownParts, orderedParts } from './instrument.ts'
import { faceMatrix, line, screw, slab, disc, type Part } from './parts.ts'

type PickDayParts = { fixed: Part[]; shutters: Part[] }
export const GATE_CENTRES = [-104, -52, 0, 52, 104]

/** Five independent slide gates, each on its own bed and two guides, with a witness lamp and bolted end stops. */
export function pickDayParts(P: Projection): PickDayParts {
  const fixed = [...benchFeet(P), benchBase(P)], shutters: Part[] = []
  GATE_CENTRES.forEach((x, i) => {
    fixed.push(slab(`gate bed ${i}`, { x: x - 19, y: -52, w: 38, d: 100, r: 3 }, 0, 3, P, 'lo'))
    for (const dx of [-16, 13]) fixed.push(slab(`gate guide ${i} ${dx}`, { x: x + dx, y: -48, w: 3, d: 92, r: .5 }, 3, 5, P, 'mid'))
    for (const y of [-51, 44]) fixed.push(slab(`gate stop ${i} ${y}`, { x: x - 16, y, w: 32, d: 3, r: .5 }, 3, 6, P, 'mid'))
    fixed.push(disc(`witness lamp seat ${i}`, x, 34, 5, 3, 1, P, 'mid'), disc(`witness lamp ${i}`, x, 34, 3.5, 4, 1, P, 'hi'))
    shutters.push(slab(`sliding gate ${i}`, { x: x - 11, y: -8, w: 22, d: 28, r: 1.5 }, 3, 3, P, 'hi'))
  })
  fixed.push(slab('date display bed', { x: -116, y: -79, w: 232, d: 18, r: 2 }, 0, 2, P, 'mid'), slab('date display', { x: -108, y: -77, w: 216, d: 14, r: 1 }, 2, 1, P, 'lo'))
  fixed.push(...crownParts(-118, 71, 0, P), slab('filter ruler', { x: -87, y: 67, w: 199, d: 8, r: 1 }, 0, 1, P, 'lo'))
  return { fixed, shutters }
}

export function pickDayArt(P: Projection): string {
  const parts = pickDayParts(P)
  const groove = `<path class="iso-line" data-tone="lo" d="${pathOf(roundedPlan({ x: -150, y: -87, w: 300, d: 174, r: 9 }, 8).map(([x, y]) => iso([x, y, 0], P)), true)}"/>`
  const base = orderedParts(parts.fixed.slice(0, 9), P)
  const hardware = orderedParts(parts.fixed.slice(9), P)
  const screws = [-145, 145].flatMap(x => [-81, 81].map(y => screw(x, y, 0, P))).join('') + GATE_CENTRES.flatMap(x => [-46, 44].map(y => screw(x - 14.5, y, 8, P))).join('')
  const gates = parts.shutters.map((p, i) => `<g id="dm-gate-${i}" class="dm-gate">${p.svg}${line([[GATE_CENTRES[i] - 11, 6, 6], [GATE_CENTRES[i] + 11, 6, 6]], P, 'mid')}</g>`).join('')
  const ticks = Array.from({ length: 49 }, (_, i) => line([[-84 + i * 4, 67, 1], [-84 + i * 4, i % 5 === 0 ? 74.5 : 70, 1]], P, i % 5 === 0 ? 'mid' : 'lo')).join('')
  return `<svg id="dm-svg" class="iso-svg" viewBox="0 0 700 420" role="img"><ellipse class="machine-shadow" cx="350" cy="342" rx="234" ry="43"/>${base}${groove}${hardware}${screws}${gates}${ticks}${crownKnurl(-118, 71, 0, P)}<g transform="${faceMatrix([0, -66, 3], P)}"><text id="dm-date" class="instrument-digits" text-anchor="middle" font-size="8"></text></g></svg>`
}
