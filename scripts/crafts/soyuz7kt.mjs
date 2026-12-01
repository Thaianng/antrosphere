// Soyuz 7K-T "Soyuz Ferry" (Soyuz 37 = s/n 53, 1980), shared by Antrosphere and the teardown page (browser-safe:
// three.js only). Numbers: teardown/soyuz37-shared/FACTS.md §0b. Metres.
// Frame: +y = the stack axis from the PAO's engine (y = 0, the aft skirt's lip) to the docking probe's tip (7.48 m);
// +z = the side with the Vzor window and the SA's hatch-side windows (MODEL), x completes a right-handed set.
// Stack: PAO 2.26 m (body Ø 2.15, aft skirt flaring to Ø 2.72, the big ribbed radiator round the body, the transfer
// frame up front with thrusters and tanks, the KTDU-35 main + backup nozzles in the aft bulkhead); SA 2.24 m, the
// "headlight" bell, Ø 2.17 at the heat shield; BO 2.26 m long, Ø 2.26, nearly a sphere, with the 0.22 m docking collar
// and the 0.50 m probe [S AX, MHH]. No solar arrays (batteries only) [S MHH]. Igla: one dish on a short mast on the BO
// and two whips ahead of the probe (positions MODEL); the floodlight on the BO (Soyuz 37 had one [S KS]).
// Colours [E, photos]: BO and SA in khaki screen-vacuum insulation, the SA's heat shield dark, the PAO's radiator
// white with ribbed tubes, the skirt light grey.
import * as T from 'three'
import { finish, markPivot, pivot, markCutaway, metresTex } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const SZ = {
  pao: { y0: 0, y1: 2.26, r: 1.075, rSkirt: 1.36 },
  sa: { y0: 2.26, y1: 4.5, r: 1.085 },
  bo: { y0: 4.5, y1: 6.76, r: 1.13 },
  collar: { y0: 6.76, y1: 6.98, r: 0.675 },
  probe: { y0: 6.98, y1: 7.48 },
  L: 7.48,
}

// ------------------------------------------------------------ metres textures (uv1, physical scale; see finish.mjs)
const hasDOM = () => typeof document !== 'undefined'
const rngOf = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hash2 = (x, y, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return h - Math.floor(h) }
function pnoise(u, v, n, s) {
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), w = (a) => ((a % n) + n) % n
  const a = hash2(w(xi), w(yi), s), b = hash2(w(xi + 1), w(yi), s), c = hash2(w(xi), w(yi + 1), s), d = hash2(w(xi + 1), w(yi + 1), s)
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy
}
const pfbm = (u, v, n, oct, s) => { let h = 0, amp = 0.5, tot = 0; for (let o = 0; o < oct; o++) { h += amp * pnoise(u, v, n << o, s + 13 * o); tot += amp; amp *= 0.5 } return h / tot }
/** a CSS colour: the sRGB hex scaled by k (in sRGB, as a painter would mix it) */
const rgb = (hex, k = 1, a = 1) => { const c = {}; new T.Color(hex).getRGB(c, T.SRGBColorSpace); return `rgba(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0},${a})` }
function mtex(W, H, tileM, draw) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = W; c.height = H
  draw(c.getContext('2d'), W, H)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  return metresTex(t, tileM)
}
function grime(g, W, H, seed, k = 0.1, n = 3) {
  const img = g.getImageData(0, 0, W, H), d = img.data
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = 1 + k * (pfbm(x / W, y / H, n, 3, seed) - 0.5) * 2 + 0.04 * (hash2(x, y, seed) - 0.5)
    const o = (y * W + x) * 4
    d[o] *= f; d[o + 1] *= f; d[o + 2] *= f
  }
  g.putImageData(img, 0, 0)
}
/**
 * The screen-vacuum insulation as flown [E, photos of 7K-T/7K-TM in flight and of museum craft]: green-khaki cloth
 * cover in irregular panels (0.35-1.1 m), each its own shade, quilted on a square stitch grid (12-16 cm) so every cell
 * puffs up (light in the middle, shadowed at the stitches), panel seams stitched both sides, tape strips across some
 * seams, a low-frequency fade. One tile = tileM metres (2048 px).
 */
export function quiltTex({ base = '#7d7f62', seed = 37, tileM = 3.4, size = 2048, pitch = [0.12, 0.16] } = {}) {
  return mtex(size, size, tileM, (g, N) => {
    const r = rngOf(seed * 7919 + 5), px = N / tileM
    const tint = new T.Color(base)
    g.fillStyle = base; g.fillRect(0, 0, N, N)
    const rects = []
    const split = (x, y, w, h, d) => {
      const big = Math.max(w, h)
      if (d > 6 || big < px * (0.45 + 0.55 * r())) { rects.push([x, y, w, h]); return }
      const k = 0.3 + 0.4 * r()
      if (w > h * (0.8 + 0.4 * r())) { split(x, y, w * k, h, d + 1); split(x + w * k, y, w * (1 - k), h, d + 1) }
      else { split(x, y, w, h * k, d + 1); split(x, y + h * k, w, h * (1 - k), d + 1) }
    }
    split(0, 0, N, N, 0)
    for (const [x, y, w, h] of rects) {
      // the panel's shade: lighter/darker and a little yellower or greyer
      const c = tint.clone().multiplyScalar(0.88 + 0.22 * r())
      c.r *= 0.97 + 0.07 * r(); c.b *= 0.92 + 0.12 * r()
      g.fillStyle = `#${c.getHexString()}`; g.fillRect(x, y, w, h)
      // quilting: a square stitch grid; each cell puffed
      const p = (pitch[0] + (pitch[1] - pitch[0]) * r()) * px * (r() < 0.3 ? 2 : 1) // some panels quilted coarser
      const nx = Math.max(1, Math.round(w / p)), ny = Math.max(1, Math.round(h / p)), cw = w / nx, ch = h / ny
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const cx = x + (i + 0.5) * cw, cy = y + (j + 0.5) * ch
        const gr = g.createRadialGradient(cx - cw * 0.12, cy - ch * 0.12, 0, cx, cy, Math.max(cw, ch) * 0.72)
        gr.addColorStop(0, `rgba(255,255,230,${0.035 + 0.03 * r()})`); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, `rgba(20,22,10,${0.07 + 0.06 * r()})`)
        g.fillStyle = gr; g.fillRect(x + i * cw, y + j * ch, cw, ch)
      }
      g.fillStyle = 'rgba(30,32,18,0.2)'
      for (let i = 1; i < nx; i++) for (let s = y; s < y + h; s += 7) g.fillRect(x + i * cw - 0.7, s, 1.4, 4.5)
      for (let j = 1; j < ny; j++) for (let s = x; s < x + w; s += 7) g.fillRect(s, y + j * ch - 0.7, 4.5, 1.4)
      // creases
      for (let i = 0; i < 3 + 5 * r(); i++) {
        const a = r() * Math.PI, cx = x + r() * w, cy = y + r() * h, L = (0.1 + 0.4 * r()) * Math.max(w, h)
        g.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,240'},${0.04 + 0.05 * r()})`; g.lineWidth = 1 + 3 * r()
        g.beginPath(); g.moveTo(cx - Math.cos(a) * L / 2, cy - Math.sin(a) * L / 2); g.quadraticCurveTo(cx + (r() - 0.5) * 40, cy + (r() - 0.5) * 40, cx + Math.cos(a) * L / 2, cy + Math.sin(a) * L / 2); g.stroke()
      }
      // the panel seam: a dark gap, a lighter turned edge, stitching both sides
      g.strokeStyle = 'rgba(18,20,10,0.5)'; g.lineWidth = 2.5; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3)
      g.strokeStyle = 'rgba(255,255,235,0.16)'; g.lineWidth = 1.5; g.strokeRect(x + 4, y + 4, w - 8, h - 8)
      g.fillStyle = 'rgba(25,27,14,0.5)'
      for (let s = 0; s < w; s += 8) { g.fillRect(x + s, y + 8, 4, 1.3); g.fillRect(x + s, y + h - 9, 4, 1.3) }
      for (let s = 0; s < h; s += 8) { g.fillRect(x + 8, y + s, 1.3, 4); g.fillRect(x + w - 9, y + s, 1.3, 4) }
    }
    // tape strips across some seams (a paler, flatter cloth)
    for (let i = 0; i < 14; i++) {
      const [x, y, w, h] = rects[Math.floor(r() * rects.length)], L = (0.08 + 0.12 * r()) * px, tw = 0.035 * px
      g.fillStyle = rgb(base, 1.12, 0.9)
      if (r() < 0.5) g.fillRect(x + r() * w, y - L / 2, tw, L); else g.fillRect(x - L / 2, y + r() * h, L, tw)
    }
    grime(g, N, N, seed + 3, 0.12, 3)
  })
}
/** the PAO radiator [E, photos]: white enamel over the coolant tubes (raised ribs every 6 cm), panel joints */
function radiatorTex() {
  // one tile = 0.96 m round (16 tubes) x 1.16 m (the radiator's whole height)
  return mtex(1024, 1240, [0.96, 1.16], (g, W, H) => {
    const r = rngOf(911)
    g.fillStyle = '#e6e8e2'; g.fillRect(0, 0, W, H)
    for (let x = 0; x < W; x += 64) {
      g.fillStyle = rgb('#e6e8e2', 0.97 + 0.05 * r()); g.fillRect(x, 0, 64, H)
      const gr = g.createLinearGradient(x + 18, 0, x + 46, 0)
      gr.addColorStop(0, '#b8bcb5'); gr.addColorStop(0.45, '#fbfcf8'); gr.addColorStop(1, '#adb1aa')
      g.fillStyle = gr; g.fillRect(x + 18, 0, 28, H)
    }
    g.fillStyle = 'rgba(70,75,70,0.35)'; g.fillRect(0, 0, W, 8); g.fillRect(0, H - 8, W, 8); g.fillRect(0, H / 2 - 2, W, 4)
    g.fillStyle = 'rgba(60,60,55,0.4)'
    for (let x = 32; x < W; x += 64) for (const y of [16, H / 2 + 10, H - 18]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() }
    grime(g, W, H, 77, 0.06, 2)
  })
}

export const SZ_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const khaki = quiltTex({ base: '#6f7254', seed: 37 }), khakiD = quiltTex({ base: '#62644d', seed: 53, tileM: 2.4 })
  const coverQ = quiltTex({ base: '#73765a', seed: 71, tileM: 1.2, size: 1024, pitch: [0.1, 0.1] }), rad = radiatorTex()
  return {
    khaki: std('Screen-vacuum insulation blanket (khaki)', khaki ? 0xffffff : 0x6f7254, 0.9, 0.0, { map: khaki, side: T.DoubleSide }),
    khakiDark: std('Insulation blanket (khaki), darker panel', khakiD ? 0xffffff : 0x5f614b, 0.9, 0.0, { map: khakiD, side: T.DoubleSide }),
    coverBl: std('Insulation blanket (khaki) on covers and hatches', coverQ ? 0xffffff : 0x73765a, 0.9, 0.0, { map: coverQ }),
    rim: std('Cover rim (bare aluminium)', 0xa7abae, 0.38, 0.8),
    radiator: std('PAO radiator (white paint, coolant tubes)', rad ? 0xffffff : 0xe6e8e2, 0.5, 0.05, { map: rad, side: T.DoubleSide }),
    skirt: std('PAO skirt (light grey paint)', 0xc6c8c4, 0.55, 0.1, { side: T.DoubleSide }),
    frame: std('Transfer frame (aluminium)', 0xa9adb0, 0.4, 0.8, { side: T.DoubleSide }),
    tank: std('Propellant tank (titanium)', 0x9aa0a4, 0.35, 0.85),
    shield: std('SA heat shield (ablative)', 0x3a2e26, 0.85, 0.05, { side: T.DoubleSide }),
    nozzle: std('Nozzle', 0x4d4a46, 0.45, 0.8, { side: T.DoubleSide }),
    dark: std('Black hardware', 0x232427, 0.55, 0.3),
    steel: std('Docking steel', 0xc3c6c9, 0.3, 0.9),
    white: std('White paint (antennas)', 0xeeeee9, 0.5, 0.05, { side: T.DoubleSide }),
    glass: std('Window glass', 0x1d2a33, 0.08, 0.2, { emissive: 0x05090c }),
    lamp: std('Floodlight lens', 0xfff6dc, 0.1, 0.0, { emissive: 0x000000 }),
    hatch: std('Hatch cover (grey paint)', 0x8d8f86, 0.6, 0.1),
    // quilted cloth panels with stitched seams (blanketTex without tape) [E, cabin photos]
    cabin: ((t) => std('Cabin lining (light grey cloth)', t ? 0xffffff : 0xc9c6bb, 0.85, 0.0, { side: T.DoubleSide, map: t }))(quiltTex({ base: '#c9c6bb', seed: 41, tileM: 1.0, size: 1024, pitch: [0.08, 0.1] })),
    seat: std('Kazbek couch (grey)', 0x6b6d70, 0.7, 0.1),
    suit: std('Sokol suit (white cloth)', 0xe8e6de, 0.85, 0.0),
    battery: std('Battery case (green paint)', 0x4d5e46, 0.6, 0.1),
  }
}

/**
 * returns {root, groups:{pao, sa, bo, probe, inside}, anchors, mat, setLamp(k), setProbe(ext), setWhips(f)}
 * opts.crew (default true): two seated figures in the SA (seen in the section).
 */
export function buildSoyuz7KT(opts = {}) {
  const M = opts.mat ?? SZ_MAT()
  const Y = new T.Vector3(0, 1, 0)
  const root = new T.Group(); root.name = 'Soyuz 7K-T'
  const grp = (k, name) => { const g = new T.Group(); g.name = name; root.add(g); return g }
  const G = { pao: grp('pao', 'Instrument-assembly module (PAO)'), sa: grp('sa', 'Descent module (SA)'), bo: grp('bo', 'Orbital module (BO)'), probe: grp('probe', 'Docking probe'), inside: grp('inside', 'Inside') }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const polar = (r, az) => [Math.cos(az * Math.PI / 180) * r, Math.sin(az * Math.PI / 180) * r]
  const anchors = {}
  const whips = []
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  /** a mesh sat on a surface point p with its +y along the outward normal n */
  const onSurf = (g, name, geo, mat, p, n, lift = 0) => { const m = add(g, name, geo, mat); m.quaternion.setFromUnitVectors(Y, n.clone().normalize()); m.position.copy(p).addScaledVector(n.clone().normalize(), lift); return m }
  /**
   * A round cover or hatch laid on a curved hull (not a flat disc stuck on it): the cover (blanket over a 3.5 cm thick
   * lid) bent to the surface, a bare rim round its edge, a bolt circle, and a fixed frame ring on the hull. proj(q, l)
   * puts a point q on the hull lifted l. The lid, rim and bolts hang from a pivot_<pv> node: at the hinge when `hinge`
   * (a unit vector in the tangent plane, toward the hinge side), else at the cover's centre (a jettisoned cover).
   */
  const cover = (g, name, proj, p0, n, rad, pv, hinge = null, bolts = 12) => {
    n = n.clone().normalize()
    let t1 = new T.Vector3().crossVectors(Y, n); if (t1.lengthSq() < 1e-6) t1.set(1, 0, 0); t1.normalize()
    const t2 = new T.Vector3().crossVectors(n, t1).normalize()
    const q = (a, b, l) => proj(p0.clone().addScaledVector(t1, a).addScaledVector(t2, b), l)
    const loop = (r0, l) => new T.CatmullRomCurve3(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return q(Math.cos(a) * r0, Math.sin(a) * r0, l) }), true)
    add(g, `${name} frame ring`, new T.TubeGeometry(loop(rad + 0.035, 0.008), 96, 0.015, 8, true), M.rim)
    const at = hinge ? q(hinge.dot(t1) * (rad + 0.02), hinge.dot(t2) * (rad + 0.02), 0.02) : q(0, 0, 0.035)
    const hp = pivot(g, pv, at.toArray(), hinge ? new T.Vector3().crossVectors(n, hinge).normalize() : n)
    const put = (m) => { m.position.sub(at); hp.add(m); return m }
    const disc = new T.RingGeometry(0.002, rad, 48, 6)
    { const pos = disc.attributes.position; for (let i = 0; i < pos.count; i++) { const v = q(pos.getX(i), pos.getY(i), 0.035); pos.setXYZ(i, v.x, v.y, v.z) } disc.computeVertexNormals() }
    put(add(g, name, disc, M.coverBl))
    put(add(g, `${name} rim`, new T.TubeGeometry(loop(rad, 0.018), 96, 0.02, 8, true), M.rim))
    const bz = []
    for (let i = 0; i < bolts; i++) {
      const a = (i + 0.5) / bolts * Math.PI * 2, v = q(Math.cos(a) * (rad - 0.045), Math.sin(a) * (rad - 0.045), 0.035)
      bz.push(new T.CylinderGeometry(0.012, 0.014, 0.014, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, n)).translate(v.x + n.x * 0.005, v.y + n.y * 0.005, v.z + n.z * 0.005))
    }
    put(add(g, `${name} bolts`, mergeGeometries(bz), M.rim))
    if (hinge) put(add(g, `${name} hinge`, new T.CylinderGeometry(0.02, 0.02, rad * 0.8, 12).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, new T.Vector3().crossVectors(n, hinge).normalize())), M.dark, at.toArray()))
    return hp
  }

  // ===================================================================== PAO
  const P = SZ.pao
  {
    const g = G.pao
    // the aft skirt (Ø 2.72 at the lip) cones in to the Ø 2.15 body; the radiator wraps the body; the transfer frame
    // narrows to the SA's heat shield
    const yb = 0.62, yR1 = 1.78, yTF = 1.86
    add(g, 'PAO aft skirt', lathe([[P.rSkirt - 0.01, 0.0], [P.rSkirt, 0.04], [P.rSkirt, 0.22], [P.r + 0.005, yb]]), M.skirt)
    add(g, 'PAO aft skirt, inside', lathe([[P.rSkirt - 0.02, 0.02], [P.rSkirt - 0.02, 0.22], [P.r - 0.02, yb]]), M.frame)
    add(g, 'PAO radiator (instrument and propulsion bays)', new T.CylinderGeometry(P.r, P.r, yR1 - yb, 128, 1, true), M.radiator, [0, (yb + yR1) / 2, 0])
    add(g, 'PAO body, inside', new T.CylinderGeometry(P.r - 0.02, P.r - 0.02, yTF - yb, 64, 1, true), M.frame, [0, (yb + yTF) / 2, 0])
    // the frame ring between radiator and the transfer frame, the ring antenna on standoffs round it
    add(g, 'Radiator forward frame', new T.CylinderGeometry(P.r + 0.012, P.r + 0.012, yTF - yR1, 128, 1, true), M.frame, [0, (yR1 + yTF) / 2, 0])
    const tf = [[P.r, yTF], [P.r - 0.03, yTF + 0.04], [0.98, P.y1 - 0.05], [0.96, P.y1]]
    add(g, 'Transfer frame (unpressurised: thrusters, tanks, radio)', lathe(tf), M.khakiDark)
    // aft bulkhead with the KTDU-35: the main chamber on the axis, the backup beside it [S MHH]
    add(g, 'PAO aft bulkhead', new T.CircleGeometry(P.rSkirt - 0.012, 96).rotateX(Math.PI / 2), M.frame, [0, 0.06, 0])
    const nozzle = (name, x, z, rE, len) => {
      const n = add(g, name, lathe([[rE, -len], [rE * 0.82, -len * 0.6], [rE * 0.45, -len * 0.2], [rE * 0.4, -0.02], [rE * 0.55, 0.0]], 32), M.nozzle, [x, 0.06, z])
      add(g, name + ' mount', new T.CylinderGeometry(rE * 0.55, rE * 0.62, 0.12, 24), M.dark, [x, 0.12, z])
      return n
    }
    nozzle('KTDU-35 main chamber (4.09 kN)', 0.0, -0.18, 0.2, 0.42)
    nozzle('KTDU-35 backup chamber (4.03 kN)', 0.0, 0.32, 0.16, 0.34)
    // attitude thrusters: 4 blocks on the transfer frame, 4 on the skirt (DPO, 14 x 10 kgf + 8 x 1 kgf [S MHH])
    for (let k = 0; k < 4; k++) {
      const az = 45 + 90 * k
      const [x, z] = polar(1.0, az)
      const blk = add(g, 'Attitude thruster block', new T.BoxGeometry(0.16, 0.18, 0.2), M.dark, [x * 0.985, P.y1 - 0.14, z * 0.985])
      blk.rotation.y = -az * Math.PI / 180
      for (const dy of [-0.05, 0.05]) {
        const [nx, nz] = polar(1.0 + 0.1, az)
        tube(g, 'Attitude thruster (10 kgf)', [x * 0.985 + (nx - x) * 0.0, P.y1 - 0.14 + dy, z * 0.985], [nx, P.y1 - 0.14 + dy, nz], 0.022, M.nozzle, 10)
      }
      const [sx, sz] = polar(P.rSkirt - 0.06, az + 45)
      add(g, 'Skirt thruster block', new T.BoxGeometry(0.14, 0.12, 0.14), M.dark, [sx, 0.16, sz]).rotation.y = -(az + 45) * Math.PI / 180
    }
    // the ring antenna round the forward end and the two whips on the module's sides [S MHH]
    for (let k = 0; k < 8; k++) { const [x0, z0] = polar(P.r + 0.01, 22.5 + 45 * k), [x1, z1] = polar(P.r + 0.16, 22.5 + 45 * k); tube(g, 'Ring antenna standoff', [x0, yR1 - 0.05, z0], [x1, yR1 - 0.05, z1], 0.012, M.frame, 6) }
    add(g, 'Ring antenna', new T.TorusGeometry(P.r + 0.16, 0.014, 6, 96).rotateX(Math.PI / 2), M.white, [0, yR1 - 0.05, 0])
    for (const s of [-1, 1]) {
      const x0 = s * (P.r + 0.005)
      add(g, 'Whip antenna base', new T.CylinderGeometry(0.03, 0.04, 0.06, 12).rotateZ(Math.PI / 2), M.dark, [x0 + s * 0.025, 1.1, 0])
      tube(g, 'Whip antenna', [x0 + s * 0.05, 1.1, 0], [x0 + s * 0.55, 1.1 - 1.4, 0], 0.008, M.white, 6)
    }
    // tanks inside the transfer frame (seen in the section): four spheres
    for (let k = 0; k < 4; k++) { const [x, z] = polar(0.55, 45 + 90 * k); add(G.inside, 'Propellant tank (N2O4 / UDMH)', new T.SphereGeometry(0.28, 24, 16), M.tank, [x, 1.5, z]) }
    for (let k = 0; k < 4; k++) { const [x, z] = polar(0.55, 45 + 90 * k); tube(G.inside, 'Tank support strut', [x * 1.35, 1.5, z * 1.35], [x * 1.82, 1.5, z * 1.82], 0.03, M.frame, 8) }
    add(G.inside, 'Instrument container (pressurised)', new T.CylinderGeometry(0.9, 0.9, 0.62, 48), M.frame, [0, 0.93, 0])
    for (let k = 0; k < 6; k++) { const [x, z] = polar(0.55, 30 + 60 * k); add(G.inside, 'Chemical battery', new T.BoxGeometry(0.3, 0.24, 0.22), M.battery, [x, 0.62 + 0.62 + 0.12, z]).rotation.y = -(30 + 60 * k) * Math.PI / 180 }
    for (let k = 0; k < 4; k++) { const [x, z] = polar(0.9, 45 + 90 * k), [x1, z1] = polar(P.r - 0.02, 45 + 90 * k); tube(G.inside, 'Container mount', [x, 0.93, z], [x1, 0.93, z1], 0.035, M.frame, 8) }
    add(G.inside, 'Propulsion bay deck', new T.CylinderGeometry(1.2, 1.2, 0.03, 64), M.frame, [0, 0.4, 0])
    anchor('pao', g, P.r * 0.72, 1.2, P.r * 0.72)
    anchor('ktdu', g, 0.25, -0.2, 0.1)
    anchor('radiator', g, P.r * 0.95, 1.0, P.r * 0.35)
    anchor('whip', g, P.r + 0.35, 0.6, 0)
  }

  // ===================================================================== SA
  const S = SZ.sa
  const saProf = [[1.085, 2.36], [1.07, 2.55], [1.0, 3.0], [0.88, 3.55], [0.74, 4.05], [0.6, 4.36], [0.46, 4.48], [0.44, S.y1]]
  const saR = (y) => { for (let i = 1; i < saProf.length; i++) { const [r0, y0] = saProf[i - 1], [r1, y1] = saProf[i]; if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0) } return saProf[0][0] }
  const saPoint = (y, az, out = 0) => { const r = saR(y) + out; const [x, z] = polar(r, az); return new T.Vector3(x, y, z) }
  const saNormal = (y, az) => {
    const dr = (saR(y + 0.01) - saR(y - 0.01)) / 0.02
    const [x, z] = polar(1, az)
    return new T.Vector3(x, -dr, z).normalize()
  }
  {
    const g = G.sa
    const hs = pivot(g, 'SA_heat_shield', [0, S.y0 - 0.12, 0], [0, 1, 0])
    add(hs, 'SA heat shield (jettisoned before landing)', lathe([[0.01, S.y0 - 0.12], [0.6, S.y0 - 0.1], [0.95, S.y0 - 0.04], [1.08, S.y0 + 0.02], [1.09, S.y0 + 0.1], [1.085, 2.36]]), M.shield).position.y = -(S.y0 - 0.12)
    add(g, 'SA (descent module) body', lathe(saProf), M.khaki)
    add(g, 'SA, inside', lathe(saProf.map(([r, y]) => [r - 0.03, y])), M.cabin)
    add(g, 'SA/PAO joint ring', new T.TorusGeometry(1.03, 0.025, 8, 96).rotateX(Math.PI / 2), M.frame, [0, S.y0 + 0.005, 0])
    // the three windows: the centre one with the Vzor's hood (+z), two smaller beside it [S MHH]; the Vzor's ring of
    // eight ports round its hood [S AX]
    const yV = 3.3
    const pV = saPoint(yV, 90), nV = saNormal(yV, 90)
    onSurf(g, 'Vzor window', new T.CylinderGeometry(0.11, 0.11, 0.02, 32), M.glass, pV, nV, 0.0)
    const hood = onSurf(g, 'Vzor periscope hood', new T.CylinderGeometry(0.17, 0.2, 0.12, 32, 1, true), M.dark, pV, nV, 0.05)
    hood.userData.hood = true
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2
      const p = pV.clone().addScaledVector(new T.Vector3(0, 1, 0).applyAxisAngle(nV, a).cross(nV).normalize(), 0.0)
      const t = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, nV)).applyAxisAngle(nV, a)
      onSurf(g, 'Vzor horizon port', new T.CylinderGeometry(0.025, 0.025, 0.04, 12), M.glass, p.addScaledVector(t, 0.2), nV, 0.06)
    }
    for (const az of [55, 125]) {
      const p = saPoint(3.6, az), n = saNormal(3.6, az)
      onSurf(g, 'SA window', new T.CylinderGeometry(0.09, 0.09, 0.02, 32), M.glass, p, n, 0.0)
      onSurf(g, 'SA window frame', new T.TorusGeometry(0.1, 0.015, 8, 32).rotateX(Math.PI / 2), M.frame, p, n, 0.004)
    }
    // the two parachute container covers (main + backup) on the side, the six descent thrusters [S MHH]
    const saProj = (q, l) => saPoint(q.y, Math.atan2(q.z, q.x) * 180 / Math.PI, l)
    for (const [az, rr, name, pv] of [[230, 0.32, 'Main parachute container cover', 'SA_main_chute_cover'], [310, 0.24, 'Backup parachute container cover', 'SA_backup_chute_cover']]) {
      cover(g, name, saProj, saPoint(3.65, az), saNormal(3.65, az), rr, pv, null, rr > 0.3 ? 14 : 10)
    }
    for (let k = 0; k < 6; k++) {
      const az = 15 + 60 * k
      const p = saPoint(4.25, az), n = saNormal(4.25, az)
      onSurf(g, 'SA descent thruster (15 kgf)', new T.CylinderGeometry(0.03, 0.045, 0.06, 12), M.nozzle, p, n, 0.01)
    }
    // the hatch ring up into the BO
    add(g, 'SA/BO hatch ring', new T.CylinderGeometry(0.45, 0.47, 0.1, 64, 1, true), M.frame, [0, S.y1 + 0.03, 0])
    anchor('sa', g, 0.9, 3.0, 0.4)
    anchor('vzor', g, pV.x, pV.y + 0.12, pV.z + 0.2)
    anchor('shield', g, 0.7, S.y0 - 0.08, 0.7)
    anchor('chute', g, ...saPoint(3.65, 230, 0.05).toArray())
  }

  // ===================================================================== BO
  const B = SZ.bo
  const yc = (B.y0 + B.y1) / 2 + 0.05
  {
    const g = G.bo
    // a sphere Ø 2.26 cut by the SA's hatch ring (aft) and the docking collar (forward)
    const thA = Math.PI - Math.asin(0.46 / B.r), thF = Math.asin(SZ.collar.r / B.r)
    const sphere = new T.SphereGeometry(B.r, 96, 48, 0, Math.PI * 2, thF, thA - thF)
    add(g, 'BO (orbital module) hull', sphere, M.khaki, [0, yc, 0])
    add(g, 'BO, inside', new T.SphereGeometry(B.r - 0.03, 64, 32, 0, Math.PI * 2, thF, thA - thF), M.cabin, [0, yc, 0])
    const yAft = yc + Math.cos(thA) * B.r, yFwd = yc + Math.cos(thF) * B.r
    add(g, 'BO aft neck', new T.CylinderGeometry(0.46, 0.46, yAft - (S.y1 + 0.02) + 0.01, 64, 1, true), M.frame, [0, (yAft + S.y1 + 0.02) / 2, 0])
    // four windows, the crew boarding hatch (on the pad), the Igla dish on its mast, the floodlight
    const onBO = (name, geo, mat, el, az, lift = 0) => {
      const n = new T.Vector3(Math.cos(el) * Math.cos(az * Math.PI / 180), Math.sin(el), Math.cos(el) * Math.sin(az * Math.PI / 180))
      return onSurf(g, name, geo, mat, new T.Vector3(0, yc, 0).addScaledVector(n, B.r), n, lift)
    }
    for (const [el, az] of [[0.25, 20], [0.25, 160], [-0.2, 200], [-0.2, 340]]) {
      onBO('BO window', new T.CylinderGeometry(0.1, 0.1, 0.02, 32), M.glass, el, az, -0.002)
      onBO('BO window frame', new T.TorusGeometry(0.11, 0.015, 8, 32).rotateX(Math.PI / 2), M.frame, el, az, 0.002)
    }
    {
      const el = -0.05, az = 270 * Math.PI / 180, c = new T.Vector3(0, yc, 0)
      const n = new T.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az))
      const boProj = (q, l) => q.clone().sub(c).normalize().multiplyScalar(B.r + l).add(c)
      // hinged on its forward edge (MODEL)
      const up = new T.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize()
      const hp = cover(g, 'Boarding hatch (used on the pad)', boProj, c.clone().addScaledVector(n, B.r), n, 0.33, 'BO_boarding_hatch', up, 16)
      // a handle on the lid
      const h0 = boProj(c.clone().addScaledVector(n, B.r).addScaledVector(up, -0.12).add(new T.Vector3(-0.1, 0, 0)), 0.035)
      const h1 = boProj(c.clone().addScaledVector(n, B.r).addScaledVector(up, -0.12).add(new T.Vector3(0.1, 0, 0)), 0.035)
      const off = (v) => v.clone().addScaledVector(n, 0.05)
      for (const v of [h0, h1]) { const m = tube(g, 'Boarding hatch handle post', v.toArray(), off(v).toArray(), 0.01, M.rim, 8); m.position.sub(hp.position); hp.add(m) }
      { const m = tube(g, 'Boarding hatch handle', off(h0).toArray(), off(h1).toArray(), 0.012, M.rim, 8); m.position.sub(hp.position); hp.add(m) }
    }
    // Igla: a gimballed dish on a short mast [S AX "single-dish tower"; MODEL place]
    const igN = new T.Vector3(Math.cos(0.5) * Math.cos(Math.PI * 0.75), Math.sin(0.5), Math.cos(0.5) * Math.sin(Math.PI * 0.75)).normalize()
    const igBase = new T.Vector3(0, yc, 0).addScaledVector(igN, B.r - 0.01)
    const igTop = igBase.clone().addScaledVector(igN, 0.55)
    tube(g, 'Igla antenna mast', igBase.toArray(), igTop.toArray(), 0.03, M.frame, 10)
    const ig = add(g, 'Igla rendezvous dish', new T.SphereGeometry(0.28, 32, 10, 0, Math.PI * 2, 0, 0.75), M.white)
    ig.quaternion.setFromUnitVectors(Y, igN.clone().negate())
    ig.position.copy(igTop).addScaledVector(igN, 0.28 - 0.005)
    // floodlight [S KS]: a lamp housing on a bracket, lens toward +y (ahead)
    const flN = new T.Vector3(0.35, 0.55, 0.76).normalize()
    const flP = new T.Vector3(0, yc, 0).addScaledVector(flN, B.r)
    tube(g, 'Floodlight bracket', flP.toArray(), flP.clone().addScaledVector(flN, 0.12).toArray(), 0.035, M.frame, 8)
    const lampG = new T.Group(); lampG.name = 'Floodlight'; lampG.position.copy(flP).addScaledVector(flN, 0.2); g.add(lampG)
    add(lampG, 'Floodlight housing', new T.CylinderGeometry(0.1, 0.1, 0.2, 24), M.dark, [0, 0, 0])
    const lens = add(lampG, 'Floodlight lens', new T.CircleGeometry(0.085, 24).rotateX(-Math.PI / 2), M.lamp, [0, 0.101, 0])
    anchors.lamp = lens
    anchor('bo', g, 0.8, yc + 0.3, 0.6)
    anchor('igla', g, ...igTop.clone().addScaledVector(igN, 0.2).toArray())
    // the docking collar (Ø 1.35 base) [S AX]
    add(g, 'Docking collar', lathe([[B.r * Math.sin(thF) + 0.005, yFwd - 0.03], [SZ.collar.r - 0.02, SZ.collar.y0 + 0.05], [0.54, SZ.collar.y1 - 0.03], [0.5, SZ.collar.y1]], 96), M.steel)
    add(g, 'Docking collar face', new T.RingGeometry(0.2, 0.505, 96).rotateX(-Math.PI / 2), M.steel, [0, SZ.collar.y1, 0])
    for (let k = 0; k < 8; k++) { const [x, z] = polar(0.44, 22.5 + 45 * k); add(g, 'Docking latch', new T.BoxGeometry(0.08, 0.06, 0.05), M.dark, [x, SZ.collar.y1 + 0.03, z]).rotation.y = -(22.5 + 45 * k) * Math.PI / 180 }
    // the forward Igla whips, either side of the probe [MODEL]
    // MODEL: hinged at the base so they lie back flat by the time the collar meets a port (setWhips(1)); straight out
    // they would reach 0.75 m past the collar face, into the station's end
    for (const s of [-1, 1]) {
      const hw = pivot(g, s < 0 ? 'igla_whip_L' : 'igla_whip_R', [s * 0.48, SZ.collar.y1, 0], [0, 0, 1])
      tube(hw, 'Igla whip antenna', [0, 0, 0], [s * 0.47, 0.75, 0], 0.008, M.white, 6)
      whips.push([hw, s])
    }
    G.bo.userData.yc = yc
  }

  // ===================================================================== the probe (telescopes; head with latches)
  const probe = new T.Group(); probe.name = 'Probe (extends)'; G.probe.add(probe); markPivot(probe, 'docking_probe_extend')
  {
    add(G.probe, 'Probe base (inside the collar)', new T.CylinderGeometry(0.2, 0.22, 0.1, 32), M.steel, [0, SZ.collar.y1 + 0.05, 0])
    add(probe, 'Probe rod', new T.CylinderGeometry(0.05, 0.07, SZ.probe.y1 - SZ.probe.y0 - 0.06, 16), M.steel, [0, (SZ.probe.y1 - SZ.probe.y0 - 0.06) / 2 + 0.08, 0])
    add(probe, 'Probe head (latches)', new T.SphereGeometry(0.075, 20, 12), M.steel, [0, SZ.probe.y1 - SZ.probe.y0 + 0.01, 0])
    probe.position.y = SZ.probe.y0 - 0.02
    anchor('probe', G.probe, 0.15, SZ.probe.y1, 0)
  }
  // the transfer hatch tunnel (the 7K-T has an internal tunnel through the docking unit [S])
  add(G.inside, 'Transfer tunnel (Ø 0.8 m)', new T.CylinderGeometry(0.4, 0.4, 0.3, 48, 1, true), M.frame, [0, SZ.collar.y0 + 0.08, 0])

  // ===================================================================== crew (two in the SA: the visit flight) [S]
  if (opts.crew !== false) {
    const g = G.inside
    for (const s of [-1, 1]) {
      const c = new T.Group(); c.name = s < 0 ? 'Commander seat (Gorbatko)' : 'Research cosmonaut seat (Phạm Tuân)'
      c.position.set(s * 0.36, 2.62, -0.1); c.rotation.x = -0.25; g.add(c)
      add(c, 'Kazbek couch', new T.BoxGeometry(0.5, 0.12, 1.4), M.seat, [0, 0, 0])
      add(c, 'Torso', new T.CapsuleGeometry(0.16, 0.42, 6, 14), M.suit, [0, 0.2, 0.15]).rotation.x = Math.PI / 2
      add(c, 'Helmet', new T.SphereGeometry(0.13, 20, 14), M.suit, [0, 0.21, 0.62])
      for (const dx of [-0.1, 0.1]) add(c, 'Legs', new T.CapsuleGeometry(0.07, 0.42, 4, 10), M.suit, [dx, 0.22, -0.42]).rotation.x = Math.PI / 2
    }
    // the couch frame on the heat-shield bulkhead
    add(g, 'Couch frame (shock absorbers)', new T.BoxGeometry(1.3, 0.1, 0.4), M.frame, [0, S.y0 + 0.05 + 0.05, -0.1])
    for (const s of [-1, 1]) tube(g, 'Couch shock strut', [s * 0.36, S.y0 + 0.15, -0.1], [s * 0.36, 2.58, -0.1], 0.04, M.frame, 8)
    add(g, 'Instrument panel (Neptun)', new T.BoxGeometry(0.9, 0.08, 0.4), M.dark, [0, 3.55, 0.45]).rotation.x = 0.9
    tube(g, 'Panel bracket', [0, 3.55, 0.45], [0, 3.55, saR(3.55) - 0.03], 0.03, M.frame, 8)
  }

  // ===================================================================== helpers for the page
  const setLamp = (k) => { M.lamp.emissive.setRGB(k * 3, k * 2.8, k * 2.4) }
  /** fold the forward Igla whips: 0 out (free flight), 1 laid back clear of the port (docked) [MODEL] */
  const setWhips = (f) => { for (const [hw, s] of whips) hw.rotation.z = -s * 1.25 * f }
  const setProbe = (ext) => { probe.position.y = SZ.probe.y0 - 0.02 - (1 - ext) * 0.3 }
  // module separation planes (the live page moves these groups by name; the export re-origins them at the plane)
  markPivot(G.pao, 'PAO_separation', [0, SZ.pao.y1, 0], [0, 1, 0])
  markPivot(G.sa, 'SA_separation', [0, SZ.sa.y0, 0], [0, 1, 0])
  markPivot(G.bo, 'BO_separation', [0, SZ.bo.y0, 0], [0, 1, 0])
  // inside-only surfaces: hidden when the outside is filmed (the export groups them under _cutaway_*)
  for (const g of [G.pao, G.sa, G.bo]) for (const m of g.children) if (/, inside$/.test(m.name)) markCutaway(m)
  markCutaway(G.inside)
  finish(root, opts.finish)
  return { root, groups: G, anchors, mat: M, setLamp, setProbe, setWhips, saR }
}
