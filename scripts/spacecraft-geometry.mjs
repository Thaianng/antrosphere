// Shared geometry and GLB export support for attributed spacecraft illustrations.
// Illustrative deployed configurations, from the ESA and JAXA diagrams linked in SPACECRAFT-SOURCES.md.
// These are not engineering meshes and must retain the illustration label in the gallery.
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) { blob.arrayBuffer().then(result => { this.result = result; this.onloadend?.() }) }
  readAsDataURL(blob) { blob.arrayBuffer().then(result => { this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`; this.onloadend?.() }) }
}
export const metal = new T.MeshStandardMaterial({ name: 'Brushed aluminium', color: 0xc2c8cf, metalness: .8, roughness: .35 })
export const foil = new T.MeshStandardMaterial({ name: 'Multilayer gold insulation', color: 0xb28b35, metalness: .78, roughness: .44 })
export const white = new T.MeshStandardMaterial({ name: 'White thermal blanket', color: 0xdfded1, roughness: .74 })
export const dark = new T.MeshStandardMaterial({ name: 'Instrument baffles', color: 0x171c23, roughness: .6 })
export const blue = new T.MeshStandardMaterial({ name: 'Photovoltaic cells', color: 0x172f56, metalness: .55, roughness: .27 })
export function craft(name) {
  const root = new T.Group(); root.name = `${name} · illustrative reconstruction`
  const add = (name, geometry, material, at = [0, 0, 0]) => { const mesh = new T.Mesh(geometry, material); mesh.name = name; mesh.position.set(...at); root.add(mesh); return mesh }
  const box = (name, size, material, at) => add(name, new T.BoxGeometry(...size), material, at)
  const rod = (name, from, to, radius = .025) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), d = b.clone().sub(a)
    const mesh = add(name, new T.CylinderGeometry(radius, radius, d.length(), 10), metal, a.clone().add(b).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return mesh
  }
  const blanket = (size, at) => {
    const geometry = new T.BoxGeometry(...size, 18, 18, 18), p = geometry.attributes.position
    // A continuous deterministic field on all faces: no random seams or cracks.
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), wave = 1 + .008 * Math.sin(x * 43 + y * 19) * Math.sin(z * 37 - y * 29)
      p.setXYZ(i, x * wave, y * wave, z * wave)
    }
    geometry.computeVertexNormals(); return add('Crinkled thermal blanket', geometry, foil, at)
  }
  const wing = (side, span, length, center, mirrorStrips = false) => {
    rod('Solar array hinge', [side * .58, 0, 0], [side * (center - span / 2), 0, 0], .04)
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
  const dish = (radius, at) => {
    const profile = Array.from({ length: 20 }, (_, i) => { const r = radius * i / 19; return new T.Vector2(r, r * r / (radius * 2)) })
    const mesh = add('Parabolic high-gain antenna', new T.LatheGeometry(profile, 64), white, at)
    mesh.material = white.clone(); mesh.material.side = T.DoubleSide
    for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; rod('Antenna feed strut', [at[0] + Math.cos(a) * radius * .9, at[1] + radius * .4, at[2] + Math.sin(a) * radius * .9], [at[0], at[1] + radius * .88, at[2]], .012) }
    add('Antenna feed', new T.CylinderGeometry(.045, .07, .13, 16), metal, [at[0], at[1] + radius * .88, at[2]])
  }
  const thrusters = (w, h, d) => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const nozzle = add('Attitude control thruster', new T.CylinderGeometry(.032, .068, .13, 12, 1, true), dark, [x * w, -h, z * d]); nozzle.rotation.z = x * .4
      box('Thruster mounting', [.13, .06, .13], metal, [x * w, -h + .08, z * d])
    }
  }
  return { root, add, box, rod, blanket, wing, dish, thrusters }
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
  if (upright) group.rotation.x = Math.PI / 2
  craft.root.add(group); return group
}
