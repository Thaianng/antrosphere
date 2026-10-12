import { iso, ringSeam, towardViewer, roundedPlan, pathOf, type Projection } from './iso.ts'
import { disc, faceMatrix, line, ringLine, screw, slab, type Part } from './parts.ts'
import { BACK } from '../tarot-art.ts'

export const TAROT_CAMERA: Projection = { origin: [350, 205], scale: 1.44, azimuth: 40, elevation: 34 }
export const CARD_START = -46
export const CARD_END = 78

/** A card feeder on four feet: two rails and six pedestals, two end stops, three walls around the deck,
 *  a transfer lip, four carriage bearings, a travelling reading tray, a knurled release crown and their fasteners. */
export function tarotParts(P: Projection): { base: Part[]; deck: Part; carriage: Part[] } {
  const base: Part[] = []
  for (const x of [-130, 130]) for (const y of [-75, 75]) base.push(disc(`foot ${x} ${y}`, x, y, 7, -25, 13, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 8, -12, 2, P, 'mid'))
  base.push(slab('feeder base', { x: -145, y: -90, w: 290, d: 180, r: 12 }, -10, 10, P, 'mid'))
  for (const y of [-44.5, 44.5]) {
    for (const x of [-60, 16, 94]) base.push(disc(`rail pedestal ${x} ${y}`, x, y, 4, 1, 3, P, 'mid'))
    base.push(slab(`rail ${y}`, { x: -66, y: y - 2.5, w: 174, d: 5, r: 1 }, 4, 5, P, 'hi'))
  }
  base.push(slab('near end stop', { x: 108, y: -50, w: 6, d: 100, r: 2 }, 0, 9, P, 'mid'))
  base.push(slab('far end stop', { x: -72, y: -50, w: 6, d: 100, r: 2 }, 0, 9, P, 'mid'))
  base.push(slab('deck bed', { x: -127, y: -51, w: 53, d: 88, r: 4 }, 0, 2, P, 'mid'))
  base.push(slab('deck back wall', { x: -124, y: -47, w: 48, d: 3, r: 1 }, 2, 24, P, 'mid'))
  base.push(slab('deck left wall', { x: -125, y: -44, w: 3, d: 75, r: 1 }, 2, 24, P, 'mid'))
  base.push(slab('deck front wall', { x: -124, y: 31, w: 48, d: 3, r: 1 }, 2, 5, P, 'mid'))
  base.push(slab('transfer lip', { x: -77, y: -39, w: 6, d: 64, r: 0.4 }, 16.6, 1, P, 'lo'))
  base.push(slab('ruler strip', { x: -58, y: 60, w: 170, d: 8, r: 1 }, 0, 0.8, P, 'lo'))
  base.push(slab('maker plate', { x: -123, y: 61, w: 43, d: 13, r: 1 }, 0, 1, P, 'lo'))
  base.push(disc('release foot', 124, 61, 10, 0, 2, P, 'mid'), disc('release crown', 124, 61, 8, 2, 10, P, 'hi'), disc('release cap', 124, 61, 6.5, 12, 1, P, 'mid'))
  for (const y of [-44.5, 44.5]) for (const x of [-60, 16, 94]) base.push(disc(`rail washer ${x} ${y}`, x, y, 5, 0, 1, P, 'lo'))
  const deck = slab('78 card deck', { x: -119, y: -42, w: 42, d: 70, r: 2.5 }, 2, 15.6, P, 'hi')
  const carriage: Part[] = []
  for (const x of [-15, 15]) for (const y of [-44.5, 44.5]) carriage.push(disc(`carriage bearing ${x} ${y}`, x, y, 3, 9, 3, P, 'mid'))
  carriage.push(slab('reading tray', { x: -24, y: -43, w: 48, d: 86, r: 3 }, 12, 5.6, P, 'hi'), slab('active card', { x: -21, y: -35, w: 42, d: 70, r: 2.5 }, 17.6, 0.6, P, 'lit'))
  return { base, deck, carriage }
}

export function tarotArt(P: Projection): string {
  const parts = tarotParts(P), direction = towardViewer(P)
  const feet = parts.base.slice(0, 8).sort((a, b) => a.ring[0][0] + a.ring[0][1] - b.ring[0][0] - b.ring[0][1]).map(p => p.svg).join('')
  const stack = `<g id="tm-deck">${parts.deck.svg}${Array.from({ length: 77 }, (_, i) => `<path class="iso-line deck-seam" data-tone="mid" d="${ringSeam(parts.deck.ring, 2 + (i + 1) * 0.2, P)}"/>`).join('')}<g transform="${faceMatrix([-119, -42, 17.6], P)}"><svg width="42" height="70">${BACK}</svg></g></g>`
  const ruler = Array.from({ length: 33 }, (_, i) => line([[-55 + i * 5, 60, 0.8], [-55 + i * 5, i % 5 === 0 ? 68 : 61.8, 0.8]], P, 'mid')).join('')
  const bolts = [-133, 133].flatMap(x => [-78, 78].map(y => screw(x, y, 0, P))).join('')
  const crown = Array.from({ length: 32 }, (_, i) => i * Math.PI / 16).filter(a => Math.cos(a) * direction[0] + Math.sin(a) * direction[1] > 0.15).map(a => line([[124 + 8 * Math.cos(a), 61 + 8 * Math.sin(a), 2], [124 + 8 * Math.cos(a), 61 + 8 * Math.sin(a), 12]], P, 'mid')).join('')
  const railScrews = [-63, 105].flatMap(x => [-44.5, 44.5].map(y => screw(x, y, 9, P))).join('')
  const guideBolts = [-69, 111].flatMap(x => [-45, 45].map(y => screw(x, y, 9, P))).join('')
  const tray = parts.carriage.map(p => p.svg).join('') + [-21, 21].flatMap(x => [-39, 39].map(y => screw(x, y, 17.6, P))).join('')
  const groove = `<path class="iso-line" data-tone="lo" d="${pathOf(roundedPlan({ x: -139, y: -84, w: 278, d: 168, r: 8 }, 8).map(([x, y]) => iso([x, y, 0], P)), true)}"/>`
  const housing = parts.base.slice(19, 22).map(p => p.svg).join('')
  const pedestals = [9, 10, 11, 13, 14, 15].map(i => parts.base[i].svg).join('')
  return `<svg id="tm-svg" class="iso-svg" viewBox="0 0 720 420" role="img" aria-label="A mechanical Tarot card feeder"><ellipse class="machine-shadow" cx="350" cy="335" rx="225" ry="50"/>${feet}${parts.base[8].svg}${groove}${bolts}${parts.base.slice(29).map(p => p.svg).join('')}${housing}${stack}${parts.base[22].svg}${parts.base[18].svg}${pedestals}${parts.base[12].svg}${parts.base[16].svg}${parts.base[17].svg}${railScrews}${guideBolts}${parts.base[23].svg}${parts.base.slice(24, 29).map(p => p.svg).join('')}${ruler}<text class="iso-engraving" transform="${faceMatrix([-118, 71, 1], P)}" font-size="3.3">ARCANA / 78</text>${crown}${ringLine(124, 61, 4, 13, P, 'mid')}<g id="tm-carriage">${tray}<g id="tm-face" transform="${faceMatrix([0, 0, 18.2], P)}"></g></g></svg>`
}

export function releasePosition(P: Projection): [number, number] {
  const [x, y] = iso([124, 61, 13], P)
  return [x / 720 * 100, y / 420 * 100]
}
