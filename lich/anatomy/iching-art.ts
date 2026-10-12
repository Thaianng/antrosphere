import { depthOf, iso, pathOf, roundedPlan, towardViewer, type Projection } from './iso.ts'
import { disc, faceMatrix, line, ringLine, screw, slab, type Part } from './parts.ts'

export const ICHING_CAMERA: Projection = { origin: [350, 220], scale: 1.42, azimuth: 90, elevation: 38 }
export const COIN_CENTRES: [number, number][] = [[-112, -17], [-72, -17], [-32, -17]]

type IChingParts = { feet: Part[]; base: Part; tray: Part[]; frame: Part[]; coins: Part[]; rows: Part[][]; control: Part[] }

/** A three-coin casting bench: eight foot parts, a base, four tray washers and four mounts, a tray, four rims and two lanes,
 *  three coin seats and three coins; a rack bed, four guides, six seats, eighteen line pieces and six markers;
 *  a three-part release crown, a ruler and a maker plate. Each line's centre bridge closes for yang and opens for yin. */
export function ichingParts(P: Projection): IChingParts {
  const feet: Part[] = [], tray: Part[] = [], frame: Part[] = []
  for (const x of [-142, 142]) for (const y of [-78, 78]) feet.push(disc(`foot ${x} ${y}`, x, y, 7, -24, 10, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 8, -14, 2, P, 'mid'))
  const base = slab('casting bench', { x: -155, y: -92, w: 310, d: 184, r: 12 }, -12, 12, P, 'mid')
  for (const x of [-132, -12]) for (const y of [-60, 30]) tray.push(disc(`tray washer ${x} ${y}`, x, y, 5, 0, 1, P, 'lo'), disc(`tray mount ${x} ${y}`, x, y, 4, 1, 5, P, 'mid'))
  tray.push(slab('coin tray', { x: -143, y: -71, w: 142, d: 114, r: 7 }, 6, 4, P, 'mid'))
  tray.push(slab('tray back rim', { x: -138, y: -67, w: 132, d: 4, r: 1 }, 10, 6, P, 'mid'))
  for (const x of [-139, -9]) tray.push(slab(`tray side rim ${x}`, { x, y: -63, w: 4, d: 98, r: 1 }, 10, 6, P, 'mid'))
  for (const x of [-93, -53]) tray.push(slab(`coin lane ${x}`, { x, y: -63, w: 2, d: 98, r: 0.5 }, 10, 3, P, 'mid'))
  tray.push(slab('tray front rim', { x: -138, y: 35, w: 132, d: 4, r: 1 }, 10, 6, P, 'mid'))
  COIN_CENTRES.forEach(([x, y], i) => tray.push(disc(`coin seat ${i}`, x, y, 15, 10, 1, P, 'lo')))
  const coins = COIN_CENTRES.map(([x, y], i) => disc(`coin ${i}`, x, y, 12.5, 11, 1.6, P, 'hi'))
  frame.push(slab('line rack', { x: 10, y: -70, w: 124, d: 137, r: 5 }, 0, 3, P, 'mid'))
  for (const x of [14, 124]) frame.push(slab(`rack side guide ${x}`, { x, y: -64, w: 6, d: 124, r: 1.5 }, 3, 7, P, 'mid'))
  frame.push(slab('rack end guide -66', { x: 20, y: -66, w: 104, d: 3, r: 0.8 }, 3, 7, P, 'mid'))
  const rows = Array.from({ length: 6 }, (_, i): Part[] => {
    const y = 45 - i * 19
    frame.push(slab(`line seat ${i}`, { x: 24, y: y - 1, w: 96, d: 11, r: 1 }, 3, 2, P, 'lo'))
    frame.push(disc(`line marker ${i}`, 127, y + 4, 2, 10, 0.5, P, 'mid'))
    return [slab(`line left ${i}`, { x: 27, y, w: 39, d: 9, r: 0.5 }, 5, 4, P, 'hi'), slab(`line right ${i}`, { x: 78, y, w: 39, d: 9, r: 0.5 }, 5, 4, P, 'hi'), slab(`line bridge ${i}`, { x: 66, y, w: 12, d: 9, r: 0 }, 5, 4, P, 'lit')]
  })
  frame.push(slab('rack end guide 59', { x: 20, y: 59, w: 104, d: 3, r: 0.8 }, 3, 7, P, 'mid'))
  const control = [disc('release foot', -113, 66, 11, 0, 2, P, 'mid'), disc('release crown', -113, 66, 9, 2, 10, P, 'hi'), disc('release cap', -113, 66, 7.5, 12, 1, P, 'mid'), slab('throw ruler', { x: -87, y: 61, w: 77, d: 9, r: 1 }, 0, 1, P, 'lo'), slab('maker plate', { x: 38, y: 77, w: 72, d: 8, r: 1 }, 0, 1, P, 'lo')]
  return { feet, base, tray, frame, coins, rows, control }
}

function ordered(parts: Part[], P: Projection): string {
  const depth = (p: Part): number => depthOf([p.ring.reduce((s, v) => s + v[0], 0) / p.ring.length, p.ring.reduce((s, v) => s + v[1], 0) / p.ring.length, p.z + p.height / 2], P)
  return [...parts].sort((a, b) => depth(a) - depth(b)).map(p => p.svg).join('')
}

export function ichingArt(P: Projection): string {
  const parts = ichingParts(P), direction = towardViewer(P)
  const groove = `<path class="iso-line" data-tone="lo" d="${pathOf(roundedPlan({ x: -150, y: -87, w: 300, d: 174, r: 9 }, 8).map(([x, y]) => iso([x, y, 0], P)), true)}"/>`
  const screws = [-145, 145].flatMap(x => [-81, 81].map(y => screw(x, y, 0, P))).join('')
  const trayScrews = [-134, -10].flatMap(x => [-62, 34].map(y => screw(x, y, 10, P))).join('')
  const rackScrews = [17, 127].flatMap(x => [-61, 56].map(y => screw(x, y, 10, P))).join('')
  const seats = COIN_CENTRES.map(([x, y]) => ringLine(x, y, 14, 11, P, 'mid')).join('')
  const coinArt = parts.coins.map((coin, i) => `<g id="im-coin-${i}" class="im-coin">${coin.svg}${ringLine(COIN_CENTRES[i][0], COIN_CENTRES[i][1], 10.5, 12.6, P, 'mid')}<g transform="${faceMatrix([COIN_CENTRES[i][0], COIN_CENTRES[i][1], 12.6], P)}"><g id="im-face-${i}" class="im-face"></g></g></g>`).join('')
  const rack = parts.rows.map((row, i) => `<g id="im-line-${i}" class="im-line" visibility="hidden">${row[0].svg}${row[1].svg}<g id="im-bridge-${i}">${row[2].svg}</g></g>`).reverse().join('')
  const ticks = Array.from({ length: 19 }, (_, i) => line([[-84 + i * 4, 61, 1], [-84 + i * 4, i % 3 === 0 ? 69.5 : 64, 1]], P, i % 3 === 0 ? 'mid' : 'lo')).join('')
  const crown = Array.from({ length: 36 }, (_, i) => i * Math.PI / 18).filter(a => Math.cos(a) * direction[0] + Math.sin(a) * direction[1] > 0.1).map(a => line([[-113 + 9 * Math.cos(a), 66 + 9 * Math.sin(a), 2], [-113 + 9 * Math.cos(a), 66 + 9 * Math.sin(a), 12]], P, 'mid')).join('')
  return `<svg id="im-svg" class="iso-svg" viewBox="0 0 700 420" role="img" aria-label="A three-coin casting bench"><ellipse class="machine-shadow" cx="350" cy="342" rx="234" ry="43"/>${ordered(parts.feet, P)}${parts.base.svg}${groove}${screws}${parts.tray.map(p => p.svg).join('')}${trayScrews}${seats}${coinArt}${parts.frame.slice(0, -1).map(p => p.svg).join('')}${rackScrews}${rack}${parts.frame.at(-1)!.svg}${parts.control.map(p => p.svg).join('')}${ticks}${crown}<text class="iso-engraving" transform="${faceMatrix([43, 83, 1], P)}" font-size="3.5">THREE COINS / SIX LINES</text></svg>`
}

export function castingPosition(P: Projection): [number, number] {
  const [x, y] = iso([-113, 66, 13], P)
  return [x / 700 * 100, y / 420 * 100]
}
