import { iso, roundedPlan, pathOf, towardViewer, depthOf, type Point3, type Projection } from './iso.ts'
import { disc, faceMatrix, line, ringLine, screw, sector, slab, sphere, type Part } from './parts.ts'

export const CALENDAR_CAMERA: Projection = { origin: [320, 180], scale: 1.08, azimuth: 42, elevation: 36 }
export const EARTH_TRACK = 97
export const MOON_TRACK = 24
export const EARTH_BALL: Point3 = [0, 0, 41]
export const MOON_BALL: Point3 = [0, 0, 36]

/** A surface plate on four feet; 24 track segments; a solar spindle; a travelling lunar table; two mounted globes;
 *  four carriage shoes, three bearings, a date crown, a phase window and their fasteners. */
export function calendarParts(P: Projection): { base: Part[]; sun: Part[]; earth: Part[]; moon: Part[] } {
  const base: Part[] = []
  for (const x of [-136, 136]) for (const y of [-116, 116]) {
    base.push(disc(`foot ${x} ${y}`, x, y, 7, -27, 13, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 8, -14, 2, P, 'mid'))
  }
  base.push(slab('surface plate', { x: -150, y: -130, w: 300, d: 260, r: 13 }, -12, 12, P, 'mid'))
  for (let i = 0; i < 24; i++) base.push(sector(`solar track ${i}`, 87, 108, i * Math.PI / 12 + 0.007, (i + 1) * Math.PI / 12 - 0.007, 0, 4, P, 'mid'))
  base.push(slab('phase window', { x: -121, y: 91, w: 38, d: 31, r: 4 }, 0, 2, P, 'hi'))
  base.push(slab('engraved plate', { x: 71, y: 104, w: 45, d: 14, r: 2 }, 0, 1, P, 'lo'))
  base.push(disc('crown mount', 121, 62, 10, 0, 2, P, 'lo'), disc('date crown', 121, 62, 8, 2, 8, P, 'hi'), disc('crown cap', 121, 62, 6.3, 10, 1, P, 'mid'))
  const sun = [disc('solar foot', 0, 0, 12, 0, 3, P, 'mid'), disc('solar bearing', 0, 0, 5, 3, 5, P, 'hi'), disc('solar spindle', 0, 0, 2, 8, 38, P, 'mid')]
  const earth: Part[] = []
  for (const x of [-7, 7]) for (const y of [-7, 7]) earth.push(slab(`carriage shoe ${x} ${y}`, { x: x - 3, y: y - 3, w: 6, d: 6, r: 1 }, 4, 2, P, 'lo'))
  earth.push(slab('lunar carriage', { x: -13, y: -13, w: 26, d: 26, r: 3 }, 6, 4, P, 'mid'), disc('table pillar', 0, 0, 6, 10, 8, P, 'mid'), disc('lunar table', 0, 0, 32, 18, 3, P, 'hi'), disc('earth bearing', 0, 0, 4, 21, 3, P, 'mid'), disc('earth spindle', 0, 0, 1.7, 24, 7, P, 'mid'))
  const moon = [disc('moon shoe', 0, 0, 3, 21, 3, P, 'mid'), disc('moon spindle', 0, 0, 1, 24, 8, P, 'hi')]
  return { base, sun, earth, moon }
}

export function calendarArt(P: Projection): string {
  const parts = calendarParts(P)
  const feet = parts.base.slice(0, 8).sort((a, b) => a.ring[0][0] + a.ring[0][1] - b.ring[0][0] - b.ring[0][1]).map(p => p.svg).join('')
  const track = parts.base.slice(9, 33).map((p, i) => {
    const a = (i + 0.5) * Math.PI / 12
    const ticks = [-0.07, 0, 0.07].map((offset, j) => line([[108 * Math.cos(a + offset), 108 * Math.sin(a + offset), 4], [(j === 1 ? 87 : 105) * Math.cos(a + offset), (j === 1 ? 87 : 105) * Math.sin(a + offset), 4]], P, 'mid')).join('')
    return { svg: `<g data-term="${(i + 12) % 24}">${p.svg}${ticks}</g>`, depth: depthOf([97 * Math.cos(a), 97 * Math.sin(a), 2], P) }
  }).sort((a, b) => a.depth - b.depth).map(part => part.svg).join('')
  const bolts = [-136, 136].flatMap(x => [-116, 116].map(y => screw(x, y, 0, P))).join('')
  const phase = `<g transform="${faceMatrix([-102, 107, 2], P)}"><circle class="phase-well" r="12"/><path id="cm-phase-disc" class="phase-lit"/><circle class="phase-rim" r="12"/></g>`
  const facing = towardViewer(P)
  const crown = parts.base.slice(35).map(p => p.svg).join('') + Array.from({ length: 28 }, (_, i) => i * Math.PI / 14).filter(a => Math.cos(a) * facing[0] + Math.sin(a) * facing[1] > 0.15).map(a => {
    return line([[121 + 8 * Math.cos(a), 62 + 8 * Math.sin(a), 2], [121 + 8 * Math.cos(a), 62 + 8 * Math.sin(a), 10]], P, 'mid')
  }).join('')
  const stageTicks = Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12
    return line([[30 * Math.cos(a), 30 * Math.sin(a), 21], [27.7 * Math.cos(a), 27.7 * Math.sin(a), 21]], P, 'mid')
  }).join('')
  const earth = parts.earth.map(p => p.svg).join('') + ringLine(0, 0, 30, 21, P, 'mid') + ringLine(0, 0, 24, 21, P, 'lo') + stageTicks + [-9, 9].flatMap(x => [-9, 9].map(y => screw(x, y, 10, P))).join('')
  const groove = `<path class="iso-line" data-tone="lo" d="${pathOf(roundedPlan({ x: -144, y: -124, w: 288, d: 248, r: 9 }, 8).map(([x, y]) => iso([x, y, 0], P)), true)}"/>`
  return `<svg id="cm-svg" class="iso-svg" viewBox="0 0 640 385" role="img" aria-label="Sun, Earth and Moon on a mechanical calendar"><ellipse class="machine-shadow" cx="320" cy="295" rx="225" ry="61"/>${feet}${parts.base[8].svg}${groove}${bolts}${track}${parts.base[33].svg}${phase}${parts.base[34].svg}<text class="iso-engraving" transform="${faceMatrix([75, 114, 1], P)}" font-size="3.4">LUNA / SOL</text>${crown}<g id="cm-systems"><g id="cm-sun">${parts.sun.map(p => p.svg).join('')}${sphere([0, 0, 62], 16, P, 'hi', 'cm-solar-shade')}</g><g id="cm-earth">${earth}<g id="cm-bodies"><g id="cm-globe">${sphere(EARTH_BALL, 10, P, 'hi', 'cm-earth-shade')}</g><g id="cm-moon">${parts.moon.map(p => p.svg).join('')}${sphere(MOON_BALL, 4, P, 'lit', 'cm-moon-shade')}</g></g></g></g></svg>`
}

/** A lit hemisphere projected into the phase window, with its terminator kept on the circular rim. */
export function phaseDisc(lit: number, waxing: boolean): string {
  const direction = waxing ? 1 : -1, radius = 11, terminator = 1 - 2 * lit
  const points = Array.from({ length: 41 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 40
    return [direction * radius * Math.cos(a), radius * Math.sin(a)]
  })
  const inner = Array.from({ length: 41 }, (_, i) => {
    const a = Math.PI / 2 - i * Math.PI / 40
    return [direction * radius * terminator * Math.cos(a), radius * Math.sin(a)]
  })
  return [...points, ...inner].map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join('') + 'Z'
}
