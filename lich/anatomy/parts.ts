import { extrude, roundedPlan, iso, pathOf, type Plan, type Point3, type Projection, type SolidPaths, type Plane } from './iso.ts'

export type Tone = 'lo' | 'mid' | 'hi' | 'lit'
export type Part = { name: string; ring: Plane[]; z: number; height: number; svg: string }

export function solid(paths: SolidPaths, tone: Tone): string {
  return `<g class="iso-solid" data-tone="${tone}"><path class="iso-fill" d="${paths.fill}"/>${paths.shades.map((d, i) => `<path class="iso-shade s${i}" d="${d}"/>`).join('')}<path class="iso-top" d="${paths.top}"/><path class="iso-line iso-edge" data-tone="${tone}" d="${paths.outline}"/><path class="iso-line iso-crease" data-tone="lo" d="${paths.crease}"/>${paths.bevel ? `<path class="iso-line iso-bevel" data-tone="mid" d="${paths.bevel}"/>` : ''}</g>`
}

export function slab(name: string, plan: Plan, z: number, height: number, P: Projection, tone: Tone): Part {
  const ring = roundedPlan(plan, 5)
  return { name, ring, z, height, svg: solid(extrude(ring, z, height, P, { convex: true, bevel: 0.6 }), tone) }
}

export function circle(x: number, y: number, radius: number, count: number): Plane[] {
  return Array.from({ length: count }, (_, i): Plane => [x + radius * Math.cos(i * 2 * Math.PI / count), y + radius * Math.sin(i * 2 * Math.PI / count)])
}

export function disc(name: string, x: number, y: number, radius: number, z: number, height: number, P: Projection, tone: Tone): Part {
  const ring = circle(x, y, radius, 72)
  return { name, ring, z, height, svg: solid(extrude(ring, z, height, P, { convex: true, bevel: 0.5 }), tone) }
}

export function sector(name: string, inner: number, outer: number, from: number, to: number, z: number, height: number, P: Projection, tone: Tone): Part {
  const arc = (radius: number): Plane[] => Array.from({ length: 9 }, (_, i): Plane => {
    const a = from + (to - from) * i / 8
    return [radius * Math.cos(a), radius * Math.sin(a)]
  })
  const ring = [...arc(outer), ...arc(inner).reverse()]
  return { name, ring, z, height, svg: solid(extrude(ring, z, height, P, { convex: false, bevel: 0 }), tone) }
}

export function line(points: Point3[], P: Projection, tone: Tone): string {
  return `<path class="iso-line" data-tone="${tone}" d="${pathOf(points.map(p => iso(p, P)), false)}"/>`
}

export function ringLine(x: number, y: number, radius: number, z: number, P: Projection, tone: Tone): string {
  const points = circle(x, y, radius, 96).map(([a, b]): Point3 => [a, b, z])
  return `<path class="iso-line" data-tone="${tone}" d="${pathOf(points.map(p => iso(p, P)), true)}"/>`
}

export function screw(x: number, y: number, z: number, P: Projection): string {
  const [sx, sy] = iso([x, y, z], P)
  return `${ringLine(x, y, 1.5, z, P, 'mid')}<circle class="iso-screw" cx="${sx}" cy="${sy}" r="0.65"/>`
}

export function sphere(at: Point3, radius: number, P: Projection, tone: Tone, id: string): string {
  const [x, y] = iso(at, P), r = radius * P.scale * Math.sqrt(1.6)
  return `<g class="iso-ball" data-tone="${tone}"><defs><radialGradient id="${id}" cx="30%" cy="25%" r="80%"><stop offset="0" class="ball-light"/><stop offset="0.38" class="ball-mid"/><stop offset="0.7" class="ball-dark"/><stop offset="1" class="ball-edge"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/><circle class="iso-line iso-edge" data-tone="${tone}" cx="${x}" cy="${y}" r="${r}"/></g>`
}

export function translation(at: Point3, P: Projection): string {
  const [x, y] = iso(at, P), [ox, oy] = iso([0, 0, 0], P)
  return `translate(${x - ox} ${y - oy})`
}

export function faceMatrix(at: Point3, P: Projection): string {
  const [x, y] = iso(at, P), [a, b] = iso([at[0] + 1, at[1], at[2]], P), [c, d] = iso([at[0], at[1] + 1, at[2]], P)
  return `matrix(${a - x} ${b - y} ${c - x} ${d - y} ${x} ${y})`
}
