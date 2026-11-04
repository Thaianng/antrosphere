// Shared geometry and GLB export support for attributed spacecraft illustrations.
// Illustrative deployed configurations, from the ESA and JAXA diagrams linked in SPACECRAFT-SOURCES.md.
// These are not engineering meshes and must retain the illustration label in the gallery.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.() }) }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.() }) }
}
export const metal = new T.MeshStandardMaterial({ name: 'Brushed aluminium', color: 0xc2c8cf, metalness: .8, roughness: .35 })
export const foil = new T.MeshStandardMaterial({ name: 'Multilayer gold insulation', color: 0xb28b35, metalness: .78, roughness: .44 })
export const white = new T.MeshStandardMaterial({ name: 'White thermal blanket', color: 0xdfded1, roughness: .74 })
export const dark = new T.MeshStandardMaterial({ name: 'Instrument baffles', color: 0x171c23, roughness: .6 })
export const blue = new T.MeshStandardMaterial({ name: 'Photovoltaic cells', color: 0x172f56, metalness: .55, roughness: .27 })
const binding = new T.MeshStandardMaterial({ name: 'Thermal blanket edge binding', color: 0x68522b, metalness: .2, roughness: .72 })
const glass = new T.MeshStandardMaterial({ name: 'Objective lens glass', color: 0x0b1626, metalness: .9, roughness: .04 })
const shade = new T.MeshStandardMaterial({ name: 'Instrument baffles', color: 0x171c23, roughness: .6, side: T.DoubleSide })
const nozzleMat = new T.MeshStandardMaterial({ name: 'Engine nozzle niobium', color: 0x4d4741, metalness: .85, roughness: .38, side: T.DoubleSide })
const lathe = (points, segments = 40) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), segments)
export function craft(name) {
  const root = new T.Group(); root.name = `${name} · illustrative reconstruction`
  const add = (name, geometry, material, at = [0, 0, 0]) => { const mesh = new T.Mesh(geometry, material); mesh.name = name; mesh.position.set(...at); root.add(mesh); return mesh }
  const box = (name, size, material, at) => {
    const minimum = Math.min(...size)
    const geometry = minimum / Math.max(...size) < .12 ? new T.BoxGeometry(...size) : mergeVertices(new RoundedBoxGeometry(...size, minimum < .1 ? 1 : 2, Math.min(.035, minimum * .06)))
    return add(name, geometry, material, at)
  }
  const rod = (name, from, to, radius = .025, ends = true) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a), length = d.length()
    const mesh = add(name, new T.CylinderGeometry(radius, radius, length, 12), metal, a.clone().add(b).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())
    // end fittings: tubes seat in collars instead of butting straight into the hardware
    if (ends && length > radius * 10) for (const t of [radius * 1.5 / length, 1 - radius * 1.5 / length]) {
      add(name + ' end fitting', new T.CylinderGeometry(radius * 1.6, radius * 1.6, radius * 3, 12), metal, a.clone().lerp(b, t).toArray()).quaternion.copy(mesh.quaternion)
    }
    return mesh
  }
  const blanket = (size, at) => {
    const radius = Math.min(...size) * .065
    const mesh = add('Padded multilayer thermal blanket', mergeVertices(new RoundedBoxGeometry(...size, 3, radius)), foil, at)
    // Crinkle scale follows real size, about 2.2 tiles a unit, rather than one tile per face.
    const uv = mesh.geometry.attributes.uv, tiles = Math.max(...size) * 2.2
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tiles, uv.getY(i) * tiles)
    // Folded bindings around the front/back covers; fine crinkles use surface maps.
    for (const side of [-1, 1]) {
      const w = size[0] / 2 - radius, h = size[1] / 2 - radius, r = radius * .6
      const shape = new T.Shape()
      shape.moveTo(-w + r, -h); shape.lineTo(w - r, -h); shape.quadraticCurveTo(w, -h, w, -h + r)
      shape.lineTo(w, h - r); shape.quadraticCurveTo(w, h, w - r, h)
      shape.lineTo(-w + r, h); shape.quadraticCurveTo(-w, h, -w, h - r)
      shape.lineTo(-w, -h + r); shape.quadraticCurveTo(-w, -h, -w + r, -h)
      const points = shape.getPoints(6).slice(0, -1).map(p => new T.Vector3(p.x, p.y, side * (size[2] / 2 + .002)))
      const curve = new T.CatmullRomCurve3(points, true)
      add('Folded blanket cover binding', new T.TubeGeometry(curve, 64, radius * .055, 5, true), binding, at)
    }
    return mesh
  }
  const wing = (side, span, length, center, mirrorStrips = false) => {
    // drive at the bus, a V yoke out to a hinge line along the panel's inner edge
    const inner = side * (center - span / 2)
    for (const z of [-length * .3, length * .3]) rod('Solar array yoke', [side * .3, 0, 0], [inner, 0, z], .03)
    add('Solar array hinge', new T.CylinderGeometry(.035, .035, length * .75, 16), metal, [inner, 0, 0]).rotation.x = Math.PI / 2
    box('Solar array frame', [span, .055, length], metal, [side * center, 0, 0])
    const cells = [], reflectors = []
    const nx = Math.floor(span / .12), nz = Math.floor(length / .12)
    for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {
      const g = new T.BoxGeometry(span / nx * .91, .01, length / nz * .89).translate(side * center + (x + .5) * span / nx - span / 2, .033, (z + .5) * length / nz - length / 2)
      ;(mirrorStrips && z % 2 ? reflectors : cells).push(g)
    }
    for (const [parts, mat, name] of [[cells, blue, 'Individual photovoltaic cells'], [reflectors, metal, 'Reflective aluminium strips']]) if (parts.length) {
      add(name, mergeGeometries(parts), mat); parts.forEach(g => g.dispose())
    }
    for (let x = -1; x <= 1; x++) box('Array crossbar', [.025, .065, length], metal, [side * center + x * span / 3, -.015, 0])
  }
  const dish = (radius, at, mount = radius * .5) => {
    // Mount column from the dish vertex down into the bus or mast below it.
    const [x, y, z] = at
    if (mount) {
      rod('Antenna mount', at, [x, y - mount, z], .035)
      // two-axis gimbal under the reflector
      add('Antenna gimbal elevation actuator', new T.CylinderGeometry(.055, .055, .2, 20), metal, [x, y - Math.min(.08, mount * .4), z]).rotation.z = Math.PI / 2
      add('Antenna gimbal azimuth actuator', new T.CylinderGeometry(.065, .065, .08, 20), metal, [x, y - Math.min(.16, mount * .7), z])
    }
    // back structure: hub, ring frame and radial ribs just under the reflector
    add('Reflector hub', new T.CylinderGeometry(radius * .14, radius * .09, radius * .08, 24), metal, [x, y - radius * .03, z])
    const ringR = radius * .6, ringY = y + ringR * ringR / (radius * 2) - radius * .045
    add('Reflector back ring', new T.TorusGeometry(ringR, Math.max(.005, radius * .012), 6, 48).rotateX(Math.PI / 2), metal, [x, ringY, z])
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rod('Reflector back rib', [x, y - radius * .045, z], [x + Math.cos(a) * ringR, ringY, z + Math.sin(a) * ringR], Math.max(.005, radius * .012), false) }
    const profile = Array.from({ length: 20 }, (_, i) => { const r = radius * i / 19; return new T.Vector2(r, r * r / (radius * 2)) })
    const mesh = add('Parabolic high-gain antenna', new T.LatheGeometry(profile, 64), white, at)
    mesh.material = white.clone(); mesh.material.side = T.DoubleSide
    add('Reflector rim', new T.TorusGeometry(radius, Math.max(.006, radius * .014), 8, 72).rotateX(Math.PI / 2), metal, [x, y + radius / 2, z])
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; rod('Antenna feed strut', [at[0] + Math.cos(a) * radius * .9, at[1] + radius * .4, at[2] + Math.sin(a) * radius * .9], [at[0], at[1] + radius * .88, at[2]], .012) }
    add('Antenna feed', new T.CylinderGeometry(.045, .07, .13, 16), metal, [at[0], at[1] + radius * .88, at[2]])
  }
  /** Bell nozzle with its throat at `at`, opening along `dir` (exit radius r, length h). */
  const jet = (name, at, dir, r, h) => {
    const throat = r * .35, bell = Array.from({ length: 14 }, (_, i) => { const s = i / 13; return [throat + (r - throat) * (1 - (1 - s) ** 2), -h * s] })
    const mesh = add(name, lathe([[throat * 1.5, h * .18], [throat, 0], ...bell.slice(1), [r * 1.04, -h], [r * 1.04, -h * .97]], 32), nozzleMat, at)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(...dir).normalize()); return mesh
  }
  /** Main rocket engine firing down: nozzle bell centred at `at`, chamber and injector dome above, stiffener rings, gimbal actuators. */
  const engine = (name, at, r, h) => {
    const [x, y, z] = at, top = y + h / 2, throat = r * .35, radius = s => throat + (r - throat) * (1 - (1 - s) ** 2)
    jet(name, [x, top, z], [0, -1, 0], r, h)
    add(name + ' combustion chamber', lathe([[0, h * .42], [throat * 1.2, h * .4], [throat * 1.65, h * .32], [throat * 1.65, h * .2], [throat * 1.5, h * .18]], 32), metal, [x, top, z])
    for (const s of [.3, .65]) add('Nozzle stiffener ring', new T.TorusGeometry(radius(s) + r * .015, r * .022, 6, 40).rotateX(Math.PI / 2), nozzleMat, [x, top - h * s, z])
    for (const side of [-1, 1]) rod('Engine gimbal actuator', [x + side * throat * 3.2, top + h * .4, z], [x + side * (radius(.22) + r * .02), top - h * .22, z], Math.max(.008, r * .045))
  }
  /** Attitude-control clusters at the four lower corners: a mounting block, nozzles down and out to both sides. */
  const thrusters = (w, h, d) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      box('Thruster cluster mounting', [.14, .1, .14], metal, [x * w, -h + .06, z * d])
      for (const dir of [[0, -1, 0], [x, 0, 0], [0, 0, z]]) jet('Attitude control thruster', [x * w + dir[0] * .07, -h + .06 + dir[1] * .05, z * d + dir[2] * .07], dir, .045, .11)
    }
  }
  /** Gridded ion engine facing `dir` from its rear plate at `at`. */
  const ion = (name, at, dir, r) => {
    const g = new T.Group(); g.name = name; g.position.set(...at); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...dir).normalize()); root.add(g)
    const part = (geometry, material, y) => { const m = new T.Mesh(geometry, material); m.name = name; m.position.y = y; g.add(m) }
    part(new T.CylinderGeometry(r, r * .9, r * .8, 32), metal, r * .4)
    part(new T.CircleGeometry(r * .92, 40).rotateX(-Math.PI / 2), dark, r * .81)
    for (const k of [.3, .6, .92]) part(new T.TorusGeometry(r * k, r * .025, 6, 40).rotateX(Math.PI / 2), metal, r * .82)
    const n = new T.Mesh(new T.CylinderGeometry(r * .12, r * .12, r * .5, 12), metal); n.name = name + ' neutraliser'; n.position.set(r * 1.08, r * .7, 0); g.add(n)
  }
  /** Hall-effect thruster firing down: magnetic body, glowing-ring discharge channel, centre pole. */
  const hall = (name, at, r) => {
    const [x, y, z] = at
    add(name, new T.CylinderGeometry(r, r * 1.05, r * .7, 32), metal, at)
    add(name + ' discharge channel', new T.RingGeometry(r * .5, r * .82, 40).rotateX(Math.PI / 2), dark, [x, y - r * .351, z])
    add(name + ' centre pole', new T.CylinderGeometry(r * .45, r * .45, r * .78, 24), metal, at)
  }
  /** Camera looking along +z: blanketed housing on a mounting plate, finned radiator, stepped lens barrel with a
   * recessed objective, flared sunshade with light-trap vanes, harness. at: housing centre; r: aperture radius. */
  const camera = (name, at, w = .19, h = .22, d = .35, r = .065) => {
    const [x, y, z] = at, front = z + d / 2, axis = mesh => { mesh.rotation.x = Math.PI / 2; return mesh }
    box(name + ' housing', [w, h, d], white, at)
    box('Camera mounting plate', [w * 1.2, .02, d * 1.08], metal, [x, y - h / 2 - .01, z])
    box('Camera radiator', [w * .92, .016, d * .82], metal, [x, y + h / 2 + .008, z - d * .06])
    for (let i = -2; i <= 2; i++) box('Radiator fin', [.008, .028, d * .74], metal, [x + i * w * .18, y + h / 2 + .028, z - d * .06])
    axis(add(name + ' lens barrel', lathe([[0, 0], [r * 1.25, 0], [r * 1.25, .025], [r * 1.08, .03], [r * 1.08, .07], [r * 1.18, .075], [r * 1.18, .095], [r * .92, .095]]), metal, [x, y, front]))
    axis(add(name + ' objective', new T.CylinderGeometry(r * .92, r * .92, .006, 40), glass, [x, y, front + .092]))
    const L = r * 1.8
    axis(add(name + ' sunshade', lathe([[r * 1.04, 0], [r * 1.55, L], [r * 1.62, L + .006], [r * 1.5, L + .006], [r * .98, .004]]), shade, [x, y, front + .095]))
    for (const t of [.3, .6, .88]) axis(add('Sunshade light-trap vane', new T.TorusGeometry(r * (1.01 + .5 * t), .004, 6, 40).rotateX(Math.PI / 2), shade, [x, y, front + .095 + L * t]))
    rod('Camera harness', [x + w * .3, y - h * .25, z - d / 2], [x + w * .3, y - h / 2 - .02, z - d / 2 - .04], .012)
  }
  /** Underside of a bus whose bottom face is at `y`: launch adapter ring with a bolted flange around the main engine,
   * propellant tank domes either side with feed lines to the engine, a low-gain antenna. */
  const underside = (y, r = .45) => {
    const ring = add('Launch adapter ring', new T.CylinderGeometry(r, r, .12, 64, 1, true), metal, [0, y - .06, 0]); ring.material = metal.clone(); ring.material.side = T.DoubleSide
    add('Separation flange', new T.TorusGeometry(r, .022, 8, 64).rotateX(Math.PI / 2), metal, [0, y - .12, 0])
    const bolts = Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16; return new T.CylinderGeometry(.012, .012, .03, 6).translate(Math.cos(a) * (r + .028), y - .12, Math.sin(a) * (r + .028)) })
    add('Flange bolts', mergeGeometries(bolts), metal); bolts.forEach(g => g.dispose())
    for (const side of [-1, 1]) {
      const tank = add('Propellant tank dome', new T.SphereGeometry(r * .42, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), metal, [side * r * 1.55, y + .01, 0])
      tank.scale.y = .55
      rod('Propellant feed line', [side * r * 1.55, y - r * .2, 0], [side * r * .3, y - .03, 0], .016)
    }
    rod('Low-gain antenna mast', [r * .6, y, r * 1.3], [r * .6, y - .2, r * 1.3], .015, false)
    add('Low-gain antenna', new T.ConeGeometry(.06, .1, 20), white, [r * .6, y - .25, r * 1.3]).rotation.x = Math.PI
  }
  return { root, add, box, rod, blanket, wing, dish, thrusters, camera, jet, engine, ion, hall, underside }
}

export async function exportCraft(id, root) {
  const binary = await new GLTFExporter().parseAsync(root, { binary: true })
  const { writeFile } = await import('node:fs/promises')
  await writeFile(new URL(`../public/models/${id}.glb`, import.meta.url), Buffer.from(binary))
  console.log(id, binary.byteLength)
}

/** Flat solar-cell faces avoid subpixel box edges glittering when arrays are viewed from afar. */
export function solarPanel(craft, width, length, at, upright = false) {
  const group = new T.Group(); group.name = 'Photovoltaic panel'; group.position.set(...at)
  group.add(new T.Mesh(new T.BoxGeometry(width, .04, length), dark))
  const nx = Math.max(2, Math.round(width / .13)), nz = Math.max(2, Math.round(length / .13)), cells = []
  for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) cells.push(new T.PlaneGeometry(width / nx * .94, length / nz * .94).rotateX(-Math.PI / 2).translate((x + .5) * width / nx - width / 2, .023, (z + .5) * length / nz - length / 2))
  group.add(new T.Mesh(mergeGeometries(cells), blue)); cells.forEach(g => g.dispose())
  // YXZ: a later rotation.y yaws the standing panel instead of tilting it.
  if (upright) { group.rotation.order = 'YXZ'; group.rotation.x = Math.PI / 2 }
  craft.root.add(group); return group
}
