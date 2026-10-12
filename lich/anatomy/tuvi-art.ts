import { disc, faceMatrix, line, ringLine, screw, slab, type Part } from './parts.ts'
import { crownKnurl, crownParts, orderedParts, polar, ringSegments } from './instrument.ts'
import type { Projection } from './iso.ts'

export const TUVI_CAMERA: Projection = { origin: [350, 275], scale: 1.4, azimuth: 90, elevation: 60 }
export const PALACE_CENTRES: [number, number][] = Array.from({ length: 12 }, (_, b) => polar(126, Math.PI / 2 + b * Math.PI / 6))
type TuViParts = { foundation: Part[]; dial: Part[]; palaces: Part[][]; crown: Part[] }

/** Twelve bolted cartridges surround a selector dial: feet, deck, twelve bezel segments, spindle,
 *  seventy-two cartridge parts, four datum stops and a crown. Star pins are the chart's actual data. */
export function tuviParts(P: Projection): TuViParts {
  const foundation: Part[] = []
  for (const x of [-104, 104]) for (const y of [-104, 104]) foundation.push(disc(`foot ${x} ${y}`, x, y, 8, -24, 10, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 9, -14, 2, P, 'mid'))
  foundation.push(disc('palace instrument deck', 0, 0, 168, -12, 12, P, 'mid'))
  const dial = [disc('selector face', 0, 0, 58, 0, 3, P, 'lo'), ...ringSegments('selector bezel', 58, 68, 12, 0, 6, P)]
  const palaces = PALACE_CENTRES.map(([x, y], b): Part[] => [
    slab(`palace mount ${b}`, { x: x - 25, y: y - 20, w: 50, d: 40, r: 3 }, 0, 3, P, 'lo'),
    slab(`palace cartridge ${b}`, { x: x - 22, y: y - 16, w: 44, d: 32, r: 2 }, 3, 4, P, 'mid'),
    slab(`palace window ${b}`, { x: x - 19, y: y - 12, w: 38, d: 24, r: 1 }, 7, 1, P, 'hi'),
    slab(`palace rear keeper ${b}`, { x: x - 22, y: y - 19, w: 44, d: 3, r: .5 }, 3, 7, P, 'mid'),
    slab(`palace front keeper ${b}`, { x: x - 22, y: y + 16, w: 44, d: 3, r: .5 }, 3, 7, P, 'mid'),
    disc(`palace witness ${b}`, x + 18, y - 8, 1.8, 8, 1, P, 'lit'),
  ])
  for (let i = 0; i < 12; i++) { const [x, y] = polar(80, Math.PI / 2 + i * Math.PI / 6); foundation.push(disc(`datum stud ${i}`, x, y, 3, 0, 3, P, 'mid')) }
  const crown = crownParts(0, 0, 3, P)
  return { foundation, dial, palaces, crown }
}

export function tuviArt(P: Projection): string {
  const parts = tuviParts(P)
  const cartridges = parts.palaces.map((parts, b) => {
    const [x, y] = PALACE_CENTRES[b]
    const screws = [-20, 20].flatMap(dx => [-17.5, 17.5].map(dy => screw(x + dx, y + dy, 10, P))).join('')
    return `<g id="vm-palace-${b}" class="vm-palace">${orderedParts(parts, P)}${screws}<g transform="${faceMatrix([x, y, 8], P)}"><text id="vm-branch-${b}" class="instrument-digits" x="0" y="-3" font-size="7" text-anchor="middle"></text><g id="vm-stars-${b}" class="vm-star-pins"></g></g></g>`
  }).join('')
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const [x, y] = polar(68, i * Math.PI / 60), [a, b] = polar(i % 10 === 0 ? 58 : i % 5 === 0 ? 64.5 : 65.5, i * Math.PI / 60)
    return line([[x, y, 6], [a, b, 6]], P, i % 10 === 0 ? 'hi' : 'mid')
  }).join('')
  const outerTicks = Array.from({ length: 120 }, (_, i) => {
    const [x, y] = polar(168, i * Math.PI / 60), [a, b] = polar(i % 10 === 0 ? 163 : 165, i * Math.PI / 60)
    return line([[x, y, 0], [a, b, 0]], P, i % 10 === 0 ? 'mid' : 'lo')
  }).join('')
  const terminals = Array.from({ length: 12 }, (_, i) => { const [x, y] = polar(80, Math.PI / 2 + i * Math.PI / 6); return screw(x, y, 3, P) }).join('')
  const needle = `<g transform="${faceMatrix([0, 0, 4], P)}"><g id="vm-selector" class="vm-selector"><path d="M0 54L4 40L1 -10L-1 -10L-4 40Z"/></g></g>`
  const centre = `<g transform="${faceMatrix([0, 0, 3], P)}"><text id="vm-cuc" class="instrument-digits" text-anchor="middle" y="-23" font-size="10"></text><text id="vm-centre-name" class="iso-engraving" text-anchor="middle" y="25" font-size="6"></text></g>`
  return `<svg id="vm-svg" class="iso-svg" viewBox="0 0 700 560" role="img"><ellipse class="machine-shadow" cx="350" cy="475" rx="252" ry="48"/>${orderedParts(parts.foundation.slice(0, 9), P)}${ringLine(0, 0, 163, 0, P, 'lo')}${outerTicks}<g id="vm-links"></g>${orderedParts(parts.foundation.slice(9), P)}${terminals}${orderedParts(parts.dial, P)}${ticks}${cartridges}${needle}${centre}${orderedParts(parts.crown, P)}${crownKnurl(0, 0, 3, P)}</svg>`
}
