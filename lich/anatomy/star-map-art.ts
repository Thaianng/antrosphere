import { disc, faceMatrix, line, ringLine, screw, slab, type Part } from './parts.ts'
import { crownKnurl, crownParts, orderedParts, polar, ringSegments } from './instrument.ts'
import type { Projection } from './iso.ts'

export const STAR_MAP_CAMERA: Projection = { origin: [350, 290], scale: 1.32, azimuth: 90, elevation: 60 }
export const SKY_RADIUS = 121
type StarMapParts = { foundation: Part[]; rim: Part[]; plate: Part[]; carrier: Part[]; controls: Part[] }

/** A planisphere bench: feet and deck, twenty-four compass bezel segments, twelve bearing segments,
 *  twelve guide mounts, a supported sky plate, a three-part azimuth carriage, and twelve peripheral datum sockets. */
export function starMapParts(P: Projection): StarMapParts {
  const foundation: Part[] = []
  for (const x of [-110, 110]) for (const y of [-110, 110]) foundation.push(disc(`foot ${x} ${y}`, x, y, 8, -24, 10, P, 'lo'), disc(`foot collar ${x} ${y}`, x, y, 9, -14, 2, P, 'mid'))
  foundation.push(disc('planisphere deck', 0, 0, 178, -12, 12, P, 'mid'), disc('bearing bed', 0, 0, 138, 0, 3, P, 'lo'))
  const rim = [...ringSegments('compass bezel', 139, 154, 24, 0, 6, P), ...ringSegments('sky bearing', 130, 138, 12, 3, 5, P)]
  for (let i = 0; i < 12; i++) {
    const [x, y] = polar(99, i * Math.PI / 6)
    foundation.push(disc(`sky mount ${i}`, x, y, 6, 3, 4, P, 'mid'), disc(`sky mount collar ${i}`, x, y, 7, 7, 1, P, 'hi'))
    const [a, b] = polar(165, i * Math.PI / 6)
    foundation.push(slab(`datum socket ${i}`, { x: a - 4, y: b - 4, w: 8, d: 8, r: 1 }, 0, 2, P, 'mid'))
  }
  const plate = [disc('sky plate', 0, 0, 125, 8, 4, P, 'mid')]
  const carrier = [disc('azimuth carriage', 0, -147, 6, 6, 3, P, 'mid'), disc('sight collar', 0, -147, 4, 9, 2, P, 'hi'), disc('sight witness', 0, -147, 2, 11, 1, P, 'lit')]
  const controls = crownParts(-120, 120, 0, P)
  return { foundation, rim, plate, carrier, controls }
}

export function starMapArt(P: Projection, directions: string[]): string {
  const parts = starMapParts(P)
  const ticks = Array.from({ length: 144 }, (_, i) => {
    const [x, y] = polar(154, i * Math.PI / 72), [a, b] = polar(i % 18 === 0 ? 139 : i % 6 === 0 ? 144 : 150, i * Math.PI / 72)
    return line([[x, y, 6], [a, b, 6]], P, i % 18 === 0 ? 'hi' : 'mid')
  }).join('')
  const labels = directions.map((text, i) => { const [x, y] = polar(164, i * Math.PI / 2 - Math.PI / 2); return `<g transform="${faceMatrix([x, y + 2, 2], P)}"><text class="instrument-digits" text-anchor="middle" font-size="7">${text}</text></g>` }).join('')
  const bearings = Array.from({ length: 24 }, (_, i) => {
    const [x, y] = polar(134, -i * Math.PI / 12 - Math.PI / 2)
    return `<g transform="${faceMatrix([x, y + 1.4, 8], P)}"><text class="iso-engraving" text-anchor="middle" font-size="3.3">${i * 15}°</text></g>`
  }).join('')
  const screws = Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(146, i * Math.PI / 12 + Math.PI / 24); return screw(x, y, 6, P) }).join('')
  const sockets = Array.from({ length: 12 }, (_, i) => { const [x, y] = polar(165, i * Math.PI / 6); return i % 3 === 0 ? '' : screw(x, y, 2, P) }).join('')
  const sky = `<g transform="${faceMatrix([0, 0, 12], P)}"><defs><clipPath id="pm-sky-clip"><circle r="${SKY_RADIUS}"/></clipPath></defs><g clip-path="url(#pm-sky-clip)"><image id="pm-sky" x="-${SKY_RADIUS}" y="-${SKY_RADIUS}" width="${SKY_RADIUS * 2}" height="${SKY_RADIUS * 2}"/><g id="pm-tracks" class="pm-tracks"></g><g id="pm-target" class="pm-target"><circle r="3"/><circle r="6"/></g></g></g>`
  return `<svg id="pm-svg" class="iso-svg" viewBox="0 0 700 610" role="img"><ellipse class="machine-shadow" cx="350" cy="505" rx="258" ry="48"/>${orderedParts(parts.foundation.slice(0, 9), P)}${ringLine(0, 0, 173, 0, P, 'lo')}${orderedParts(parts.rim.slice(12, 24), P)}${orderedParts(parts.foundation.slice(9), P)}${orderedParts(parts.rim.slice(24), P)}${orderedParts(parts.rim.slice(0, 12), P)}${ringLine(0, 0, 144, 6, P, 'lo')}${ticks}${labels}${bearings}${screws}${sockets}${orderedParts(parts.plate, P)}${sky}${ringLine(0, 0, SKY_RADIUS, 12, P, 'hi')}<g id="pm-carriage">${orderedParts(parts.carrier, P)}</g>${orderedParts(parts.controls, P)}${crownKnurl(-120, 120, 0, P)}</svg>`
}
