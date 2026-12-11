// Shared helpers for the detailed ISS builders (iss-station.mjs, iss-interior.mjs, iss-visitors.mjs): geometry in
// metres, faces placed by centre + texture axes, a bucket that merges everything per material, and the bake of a
// finished subtree into one mesh per material. Browser-safe, no DOM needed.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const TAU = Math.PI * 2
export const D2R = Math.PI / 180
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const Y = V(0, 1, 0)

export const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
export function mesh(geo, mat, name) {
  const m = new T.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  if (name) m.name = name
  return m
}
/** a cylinder from a to b (geometry) */
export function rod(a, b, r, seg = 8, r2 = r) {
  const d = new T.Vector3().subVectors(b, a)
  const g = new T.CylinderGeometry(r2, r, d.length(), seg, 1)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.clone().normalize()))
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return g
}
/** a geometry built along +y from 0, turned so +y runs along dir and moved to origin */
export function along(geo, origin, dir, spin = 0) {
  if (spin) geo.rotateY(spin)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, dir.clone().normalize()))
  geo.translate(origin.x, origin.y, origin.z)
  return geo
}
/** a box centred at c with its axes along U, Vv, N (unit, orthogonal), sizes w, h, d */
export function boxAt(c, U, Vv, w, h, d) {
  const g = new T.BoxGeometry(w, h, d)
  const N = new T.Vector3().crossVectors(U, Vv)
  g.applyMatrix4(new T.Matrix4().makeBasis(U, Vv, N).setPosition(c))
  return g
}
/**
 * A flat rectangle centred at c: u along U (width w), v along Vv (height h). The visible side faces `facing`; when
 * U x Vv points away from it the u axis is flipped, so the picture reads unmirrored from the facing side.
 */
export function face(c, U, Vv, w, h, facing, uv = [0, 0, 1, 1]) {
  let u = U.clone()
  const n = new T.Vector3().crossVectors(u, Vv)
  if (n.dot(facing) < 0) u.negate()
  const g = new T.PlaneGeometry(w, h)
  g.applyMatrix4(new T.Matrix4().makeBasis(u, Vv, new T.Vector3().crossVectors(u, Vv)).setPosition(c))
  const a = g.attributes.uv
  for (let i = 0; i < a.count; i++) a.setXY(i, uv[0] + a.getX(i) * (uv[2] - uv[0]), uv[1] + a.getY(i) * (uv[3] - uv[1]))
  return g
}
/** a quad through 4 points (in order round the edge), visible toward `inward` (a point on the visible side) */
export function quad(p, inward, uvs = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  const n = new T.Vector3().subVectors(p[1], p[0]).cross(new T.Vector3().subVectors(p[2], p[0]))
  const toIn = new T.Vector3().subVectors(inward, p[0])
  const order = n.dot(toIn) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
  const pos = []
  const uv = []
  for (const i of order) {
    pos.push(p[i].x, p[i].y, p[i].z)
    uv.push(...uvs[i])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
/** a T.Shape drawn in (u, v) metres put on a plane through c with axes U, Vv, visible toward facing; uv in metres / uvK */
export function shapeAt(shape, c, U, Vv, facing, uvK = 1) {
  let u = U.clone()
  if (new T.Vector3().crossVectors(u, Vv).dot(facing) < 0) u.negate()
  const g = new T.ShapeGeometry(shape, 6)
  const a = g.attributes.uv
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) / uvK, a.getY(i) / uvK)
  // ShapeGeometry's x is the shape's u: when u was flipped, mirror x first so the shape lands where it was drawn
  if (u.dot(U) < 0) g.scale(-1, 1, 1).applyMatrix4(new T.Matrix4().makeScale(1, 1, 1))
  g.applyMatrix4(new T.Matrix4().makeBasis(u, Vv, new T.Vector3().crossVectors(u, Vv)).setPosition(c))
  if (u.dot(U) < 0) flipWinding(g)
  g.computeVertexNormals()
  return g
}
function flipWinding(g) {
  const idx = g.index
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1)
      idx.setX(i + 1, idx.getX(i + 2))
      idx.setX(i + 2, b)
    }
    idx.needsUpdate = true
  }
}
/** rounded rectangle path (centred at cx, cy) into a Shape or Path */
export function rrectPath(p, cx, cy, w, h, r) {
  const x0 = cx - w / 2
  const y0 = cy - h / 2
  p.moveTo(x0 + r, y0)
  p.lineTo(x0 + w - r, y0)
  p.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r)
  p.lineTo(x0 + w, y0 + h - r)
  p.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h)
  p.lineTo(x0 + r, y0 + h)
  p.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r)
  p.lineTo(x0, y0 + r)
  p.quadraticCurveTo(x0, y0, x0 + r, y0)
  return p
}
export const circlePath = (p, cx, cy, r, n = 32) => {
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU
    if (i === 0) p.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
    else p.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
  }
  return p
}

/** strip a geometry to position/normal/uv(/uv1), non-indexed, so geometries from anywhere merge */
export function clean(g, keepUv1 = false) {
  let q = g.index ? g.toNonIndexed() : g.clone()
  if (!q.attributes.normal) q.computeVertexNormals()
  if (!q.attributes.uv) q.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2))
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv', ...(keepUv1 ? ['uv1'] : [])].includes(k)) q.deleteAttribute(k)
  q.morphAttributes = {}
  return q
}
export const mergeAll = (list) => (list.length === 1 ? clean(list[0]) : mergeGeometries(list.map((g) => clean(g))))

/**
 * A bucket: add(matKey, geometry) many times, then meshes(mats) -> one mesh per material key. mats is a function
 * key -> material (made lazily). Names the mesh "<prefix> · <material name>".
 */
export function bucket(prefix) {
  const by = new Map()
  return {
    add(k, g) {
      if (!g) return
      if (!by.has(k)) by.set(k, [])
      by.get(k).push(g)
    },
    meshes(mat, group) {
      for (const [k, list] of by) {
        const m = mat(k)
        const me = mesh(mergeAll(list), m, `${prefix} · ${m.name || k}`)
        me.userData.uvMade = true
        group.add(me)
      }
      return group
    },
    get size() {
      return by.size
    },
  }
}

/**
 * Bake a finished subtree: every mesh under `src` (visible ones) into one mesh per material, in the coordinates of
 * `src`'s parent space (src's own matrix included). Keeps uv1 when every piece of a material has it.
 */
export function bake(src, name) {
  src.updateMatrixWorld(true)
  const inv = new T.Matrix4()
  if (src.parent) inv.copy(src.parent.matrixWorld).invert()
  const by = new Map()
  src.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return
    for (let p = o; p; p = p.parent) if (!p.visible) return
    const g = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
    if (!by.has(o.material)) by.set(o.material, [])
    by.get(o.material).push(g)
  })
  const out = new T.Group()
  out.name = name
  for (const [m, list] of by) {
    const uv1 = list.every((g) => g.attributes.uv1)
    const geo = mergeGeometries(list.map((g) => clean(g, uv1)))
    if (!geo) continue
    if (uv1) geo.userData.uv1Fixed = true
    out.add(mesh(geo, m, `${name} · ${m.name}`))
  }
  return out
}

/** a deterministic random generator */
export function rng(seed) {
  let s = seed % 2147483647 || 1
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
/** a string hash -> small integer */
export const hash = (s) => {
  let h = 7
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}
