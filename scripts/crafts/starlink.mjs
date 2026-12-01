// SpaceX Starlink, two versions: v1.5 (flat-panel bus 2.8 x 1.3 m, one 2.8 x 8.1 m array, krypton Hall thruster,
// laser links) and V2 Mini (bus 4.1 x 2.7 m, two 4.1 x 12.8 m arrays, argon Hall thruster). Browser-safe, three.js only.
// Numbers and tags: scripts/crafts/STARLINK-FACTS.md. Metres, +Y up.
// Frame: +Y = zenith, the face the arrays stow on; -Y = nadir, the antenna face; X = bus long axis, thruster on -X.
// Arrays: hinged on the bus's top long edge(s) (z = +W/2, and -W/2 on V2 Mini), axis parallel to X; each array is an
// accordion of rigid panels that folds flat onto the bus top (the flat-pack stack). setArray(k): 0 stowed .. 1 deployed
// (the yoke swings over first, then the accordion opens). setTilt(deg): turns the opened array about its own long axis.
import * as T from 'three'
import { finish, blanketTex, foilTex } from './finish.mjs'

export const STARLINK = {
  'v1.5': {
    label: 'Starlink v1.5', mass: 300,
    bus: { L: 2.8, W: 1.3, T: 0.16 },
    array: { count: 1, W: 2.8, L: 8.1, n: 7, t: 0.015 },
    ku: { n: 4, a: 0.62, z: 0.25 },
    ka: { n: 2, R: 0.16, z: -0.36, xs: [-0.7, 0.7] },
    laser: { r: 0.07 },
    thr: { R: 0.06, gas: 'krypton' },
  },
  v2mini: {
    label: 'Starlink V2 Mini', mass: 800,
    bus: { L: 4.1, W: 2.7, T: 0.22 },
    array: { count: 2, W: 4.1, L: 12.8, n: 10, t: 0.018 },
    ku: { n: 5, a: 0.75, z: 0.5 },
    ka: { n: 3, R: 0.2, z: -0.7, xs: [-1.3, 0, 1.3] },
    laser: { r: 0.09 },
    thr: { R: 0.08, gas: 'argon' },
  },
}

// ------------------------------------------------------------ canvas textures at a physical scale (uv1, metres)
const hasDOM = () => typeof document !== 'undefined'
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
/** a canvas drawn by fn, as a metres texture: rides uv1, one repeat = tileM metres (finish() builds uv1) */
function mTex(N, tileM, fn, srgb = true) {
  if (!hasDOM()) return null
  const c = document.createElement('canvas'); c.width = c.height = N
  fn(c.getContext('2d'), N)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.channel = 1
  t.userData.tileM = tileM
  t.anisotropy = 8
  return t
}
/** solar cells: 6 x 12 cells per 0.5 m tile (≈83 x 42 mm), dark blue-black, silver fingers, busbars, interconnect gaps */
const cellTex = () => mTex(1024, 0.5, (g, N) => {
  const r = rng(11)
  g.fillStyle = '#7d8590'; g.fillRect(0, 0, N, N)
  const cw = N / 6, ch = N / 12
  for (let j = 0; j < 12; j++) for (let i = 0; i < 6; i++) {
    const x = i * cw + 3, y = j * ch + 3, w = cw - 6, h = ch - 6
    const k = 0.9 + 0.2 * r()
    const gr = g.createLinearGradient(x, y, x + w, y + h)
    gr.addColorStop(0, `rgb(${16 * k | 0},${24 * k | 0},${46 * k | 0})`)
    gr.addColorStop(1, `rgb(${11 * k | 0},${17 * k | 0},${34 * k | 0})`)
    g.fillStyle = gr; g.fillRect(x, y, w, h)
    g.fillStyle = 'rgba(170,180,195,0.16)'
    for (let fy = y + 4; fy < y + h; fy += 5) g.fillRect(x, fy, w, 1)
    g.fillStyle = 'rgba(200,205,215,0.55)'
    g.fillRect(x + w * 0.3, y, 3, h); g.fillRect(x + w * 0.7, y, 3, h)
    // cropped corners (space-cell outline)
    g.fillStyle = '#7d8590'
    for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + (cx === x ? 7 : -7), cy); g.lineTo(cx, cy + (cy === y ? 7 : -7)); g.fill() }
  }
  // interconnect tabs across the row gaps
  g.fillStyle = '#b9bec6'
  for (let j = 0; j <= 12; j++) for (let i = 0; i < 6; i++) { g.fillRect(i * cw + cw * 0.3 - 2, j * ch - 4, 7, 8); g.fillRect(i * cw + cw * 0.7 - 2, j * ch - 4, 7, 8) }
})
/** array back: charcoal composite face sheet, honeycomb insert dots every 0.25 m, kapton-taped harness runs */
const backTex = () => mTex(1024, 1.0, (g, N) => {
  const r = rng(23)
  g.fillStyle = '#34373b'; g.fillRect(0, 0, N, N)
  // fine weave
  for (let y = 0; y < N; y += 4) for (let x = (y / 4) % 2 ? 0 : 4; x < N; x += 8) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, y, 4, 4) }
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 * r()})`; g.fillRect(r() * N, r() * N, 2 + r() * 6, 1 + r() * 2) }
  // inserts
  for (let y = N / 8; y < N; y += N / 4) for (let x = N / 8; x < N; x += N / 4) { g.fillStyle = '#9aa0a7'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.fillStyle = '#55595e'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill() }
  // harness runs: two wire bundles along v, taped down with amber kapton every ~10 cm
  for (const x of [N * 0.36, N * 0.62]) {
    g.fillStyle = '#d9d6cc'; g.fillRect(x - 6, 0, 12, N)
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 4, 0, 2, N)
    for (let y = 20; y < N; y += 102) { g.fillStyle = '#b8862e'; g.fillRect(x - 16, y, 32, 22); g.fillStyle = 'rgba(255,230,160,0.35)'; g.fillRect(x - 16, y, 32, 4) }
  }
  // stencil label
  g.fillStyle = 'rgba(235,235,230,0.55)'; g.font = 'bold 22px monospace'; g.fillText('SA-PNL  P/N 0412-118', N * 0.66, N * 0.92)
})
/** bus skin: SpaceX black paint, panel seams every 0.5 m with fastener rows, faint scuffs */
const busTex = () => mTex(1024, 1.0, (g, N) => {
  const r = rng(37)
  g.fillStyle = '#25272b'; g.fillRect(0, 0, N, N)
  for (let i = 0; i < 4; i++) { const x = (i % 2) * N / 2, y = (i >> 1) * N / 2; g.fillStyle = `rgba(255,255,255,${0.01 + 0.02 * r()})`; g.fillRect(x, y, N / 2, N / 2) }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '200,200,210'},${0.035 * r()})`; g.fillRect(r() * N, r() * N, 3 + r() * 30, 1 + r() * 2) }
  for (const s of [0, N / 2]) {
    g.fillStyle = '#0d0e10'; g.fillRect(s - 2, 0, 4, N); g.fillRect(0, s - 2, N, 4)
    g.fillStyle = '#6a6e74'
    for (let k = 10; k < N; k += 26) { g.beginPath(); g.arc(s + 9, k, 2.6, 0, 7); g.arc(s - 9, k + 13, 2.6, 0, 7); g.fill(); g.beginPath(); g.arc(k, s + 9, 2.6, 0, 7); g.arc(k + 13, s - 9, 2.6, 0, 7); g.fill() }
  }
})
/** dielectric mirror film: 0.5 m wide sheets, darker seams, slight tone and wrinkle streaks */
const mirrorTex = () => mTex(1024, 1.0, (g, N) => {
  const r = rng(53)
  for (let i = 0; i < 2; i++) {
    const x = i * N / 2
    const gr = g.createLinearGradient(x, 0, x + N / 2, N)
    gr.addColorStop(0, i ? '#c7ced6' : '#bcc5cf'); gr.addColorStop(1, i ? '#b6bfc9' : '#c9d0d8')
    g.fillStyle = gr; g.fillRect(x, 0, N / 2, N)
  }
  for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '40,50,70' : '255,255,255'},${0.05 + 0.06 * r()})`; g.lineWidth = 1 + 2 * r(); const x = r() * N, y = r() * N, L = 30 + 160 * r(), a = (r() - 0.5) * 0.6 + Math.PI / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke() }
  g.fillStyle = '#4a5260'; g.fillRect(0, 0, 5, N); g.fillRect(N / 2 - 2, 0, 5, N)
  g.fillStyle = 'rgba(90,100,115,0.6)'; g.fillRect(0, N / 2 - 1, N, 3)
})
/** Ku phased-array radome: square element lattice ≈14 mm (λ/2 near 11 GHz), 18 per 0.25 m tile, subarray borders */
const kuTex = () => mTex(1024, 0.25, (g, N) => {
  g.fillStyle = '#2f3237'; g.fillRect(0, 0, N, N)
  const n = 18, s = N / n
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i * s + s * 0.2, y = j * s + s * 0.2
    g.fillStyle = '#4a4e55'; g.fillRect(x, y, s * 0.6, s * 0.6)
    g.fillStyle = '#5d626a'; g.fillRect(x + 2, y + 2, s * 0.6 - 4, 3)
    g.fillStyle = '#26282c'; g.beginPath(); g.arc(x + s * 0.3, y + s * 0.42, 2.5, 0, 7); g.fill()
  }
  g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, N, 3); g.fillRect(0, 0, 3, N)
})

export const STARLINK_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const tex = (t, c) => (t ? { map: t, color: 0xffffff } : { color: c })
  const mli = blanketTex({ base: '#26272a', seed: 71, tileM: 0.35, seam: 0.8 })
  const wrap = foilTex({ base: '#a8aeb5', seed: 19, tileM: 0.4 })
  return {
    bus: std('Bus structure (SpaceX black paint)', 0x25272b, 0.62, 0.15, tex(busTex(), 0x25272b)),
    mirror: std('Dielectric mirror film (top)', 0xc3cad2, 0.14, 0.95, tex(mirrorTex(), 0xc3cad2)),
    ku: std('Ku phased array antenna radome', 0x34373c, 0.7, 0.05, tex(kuTex(), 0x34373c)),
    kuFrame: std('Antenna frame (black anodised aluminium)', 0x1e1f22, 0.45, 0.6),
    dish: std('Ka/E-band gateway dish (white paint)', 0xe6e6e1, 0.45, 0.05, { side: T.DoubleSide }),
    gimbal: std('Gimbal (grey anodised aluminium)', 0x8c9096, 0.4, 0.75),
    cells: std('Solar array front (cells)', 0xffffff, 0.22, 0.35, tex(cellTex(), 0x15203a)),
    back: std('Solar array back (composite face sheet)', 0x34373b, 0.75, 0.1, tex(backTex(), 0x34373b)),
    frame: std('Array panel frame (aluminium)', 0x9fa4aa, 0.38, 0.85),
    hinge: std('Hinge steel', 0xb9bcc0, 0.3, 0.9),
    drive: std('Array drive (black anodised aluminium)', 0x1f2023, 0.45, 0.6),
    harness: std('Cable harness (silver foil wrap)', 0xa8aeb5, 0.35, 0.8, tex(wrap, 0xa8aeb5)),
    mli: std('Black MLI blanket', 0x26272a, 0.8, 0.0, tex(mli, 0x26272a)),
    glass: std('Optical window glass', 0x16202c, 0.05, 0.3, { emissive: 0x03060a }),
    baffle: std('Star tracker baffle (black anodised)', 0x111214, 0.6, 0.4, { side: T.DoubleSide }),
    thruster: std('Hall thruster body (bare aluminium)', 0xa9adb2, 0.35, 0.85),
    channel: std('Hall thruster discharge channel (boron nitride, white)', 0xe9e6dc, 0.7, 0.0, { side: T.DoubleSide }),
    pole: std('Hall thruster magnetic pole (iron)', 0x4b4d52, 0.4, 0.8),
    cathode: std('Hollow cathode (tungsten)', 0x6f6c68, 0.35, 0.85),
    lug: std('Launch stack fitting (titanium)', 0x8e9297, 0.35, 0.85),
  }
}

/**
 * opts.version 'v1.5' | 'v2mini'; opts.array (0..1, default 1); opts.tilt (deg); opts.finish; opts.mat.
 * returns {root, groups:{bus, antennas, propulsion, avionics, lasers, arrays:[pivot...]}, anchors, mat, setArray(k), setTilt(deg), dims}
 */
export function buildStarlink(opts = {}) {
  const ver = opts.version ?? 'v1.5'
  const S = STARLINK[ver]
  if (!S) throw new Error(`unknown Starlink version ${ver}`)
  const M = opts.mat ?? STARLINK_MAT()
  const Y = new T.Vector3(0, 1, 0)
  const { L, W, T: H } = S.bus
  const root = new T.Group(); root.name = S.label
  const grp = (name) => { const g = new T.Group(); g.name = name; root.add(g); return g }
  const G = { bus: grp('Bus'), antennas: grp('Antennas'), propulsion: grp('Propulsion'), avionics: grp('Star trackers'), lasers: grp('Laser terminals'), arrays: [] }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 12, open = false) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides, 1, open), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 48) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }

  // ===================================================================== bus: a flat box, y 0..H
  {
    const g = G.bus
    add(g, 'Bus structure', new T.BoxGeometry(L, H, W), M.bus, [0, H / 2, 0])
    // the top: dielectric mirror film over the whole face (seams in the texture)
    add(g, 'Dielectric mirror film (top face)', new T.PlaneGeometry(L - 0.04, W - 0.04).rotateX(-Math.PI / 2), M.mirror, [0, H + 0.0008, 0])
    // edge rails along the four long and short edges of the top and bottom (machined frame)
    for (const y of [0.006, H - 0.006]) {
      for (const s of [-1, 1]) add(g, 'Bus edge rail', new T.BoxGeometry(L, 0.012, 0.02), M.kuFrame, [0, y, s * (W / 2 - 0.0)])
      for (const s of [-1, 1]) add(g, 'Bus edge rail', new T.BoxGeometry(0.02, 0.012, W), M.kuFrame, [s * L / 2, y, 0])
    }
    // launch stack fittings: lugs on the ends near the corners (the stack is held without a dispenser) [EOP; M]
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      add(g, 'Launch stack fitting', new T.BoxGeometry(0.05, H * 0.8, 0.07), M.lug, [sx * (L / 2 + 0.025), H / 2, sz * (W / 2 - 0.06)])
    }
    anchor('bus', g, L * 0.3, H, -W * 0.25)
  }
  // ===================================================================== nadir face: Ku phased arrays, Ka/E gateway dishes
  {
    const g = G.antennas, K = S.ku
    for (let i = 0; i < K.n; i++) {
      const x = (i - (K.n - 1) / 2) * (K.a + 0.04)
      add(g, `Ku phased array antenna ${i + 1}`, new T.BoxGeometry(K.a, 0.025, K.a), M.ku, [x, -0.0125, K.z])
      add(g, 'Ku array frame', new T.BoxGeometry(K.a + 0.02, 0.012, K.a + 0.02), M.kuFrame, [x, -0.006, K.z])
      if (i === 0) anchor('ku', g, x, -0.05, K.z)
    }
    const A = S.ka
    A.xs.forEach((x, i) => {
      const R = A.R, z = A.z
      // low-profile (the next satellite in the stack sits just below): ≈0.13 m proud of the nadir face [M]
      add(g, 'Gateway antenna gimbal base', new T.CylinderGeometry(R * 0.45, R * 0.5, 0.03, 32), M.gimbal, [x, -0.015, z])
      const yv = -0.03 - R * 0.15, d = R * 0.24
      tube(g, 'Gateway antenna gimbal post', [x, -0.03, z], [x, yv, z], R * 0.13, M.gimbal, 16)
      add(g, `Ka/E-band gateway dish ${i + 1}`, lathe(Array.from({ length: 9 }, (_, k) => { const r = R * k / 8; return [r, -d * (r / R) ** 2] }), 48), M.dish, [x, yv, z])
      add(g, 'Gateway dish rim', new T.TorusGeometry(R, 0.006, 6, 48).rotateX(Math.PI / 2), M.dish, [x, yv - d, z])
      const yf = yv - R * 0.42
      add(g, 'Gateway dish feed', new T.CylinderGeometry(R * 0.08, R * 0.1, R * 0.1, 16), M.gimbal, [x, yf, z])
      for (let k = 0; k < 3; k++) {
        const a = k * 2.0944
        tube(g, 'Gateway dish feed strut', [x + Math.cos(a) * R * 0.97, yv - d, z + Math.sin(a) * R * 0.97], [x + Math.cos(a) * R * 0.07, yf, z + Math.sin(a) * R * 0.07], 0.004, M.gimbal, 6)
      }
      if (i === 0) anchor('ka', g, x, yf, z)
    })
  }
  // ===================================================================== Hall thruster on the -X end
  {
    const g = G.propulsion, R = S.thr.R, x0 = -L / 2, yc = H / 2
    add(g, 'Thruster mounting flange', new T.CylinderGeometry(R * 1.2, R * 1.2, 0.012, 40).rotateZ(Math.PI / 2), M.kuFrame, [x0 - 0.006, yc, 0])
    add(g, `Hall thruster body (${S.thr.gas})`, new T.CylinderGeometry(R, R, 0.07, 40).rotateZ(Math.PI / 2), M.thruster, [x0 - 0.012 - 0.035, yc, 0])
    const xe = x0 - 0.012 - 0.07
    add(g, 'Hall thruster discharge channel', new T.RingGeometry(R * 0.55, R * 0.86, 48).rotateY(-Math.PI / 2), M.channel, [xe - 0.0006, yc, 0])
    add(g, 'Hall thruster magnetic pole (inner)', new T.CylinderGeometry(R * 0.5, R * 0.5, 0.012, 32).rotateZ(Math.PI / 2), M.pole, [xe - 0.005, yc, 0])
    add(g, 'Hall thruster outer pole ring', new T.TorusGeometry(R * 0.93, R * 0.07, 8, 48).rotateY(Math.PI / 2), M.pole, [xe, yc, 0])
    // hollow cathode beside the thruster, on a little bracket
    add(g, 'Hollow cathode', new T.CylinderGeometry(R * 0.16, R * 0.16, 0.08, 16).rotateZ(Math.PI / 2), M.cathode, [x0 - 0.012 - 0.04, yc, R + R * 0.16])
    add(g, 'Cathode keeper (orifice)', new T.CylinderGeometry(R * 0.1, R * 0.16, 0.012, 16).rotateZ(Math.PI / 2), M.pole, [x0 - 0.012 - 0.086, yc, R + R * 0.16])
    add(g, 'Cathode bracket', new T.BoxGeometry(0.012 + 0.03, R * 0.3, R * 0.5), M.kuFrame, [x0 - 0.021, yc, R + R * 0.16])
    anchor('thruster', g, xe - 0.1, yc, 0)
  }
  // ===================================================================== laser terminals: two on +X, one on -X
  {
    const g = G.lasers, r = S.laser.r, yc = H / 2
    const spots = [[1, W * 0.27], [1, -W * 0.27], [-1, -W * 0.3]]
    spots.forEach(([sx, z], i) => {
      const x0 = sx * L / 2
      add(g, 'Laser terminal base', new T.CylinderGeometry(r, r, 0.03, 32).rotateZ(Math.PI / 2), M.kuFrame, [x0 + sx * 0.015, yc, z])
      add(g, 'Laser terminal housing (black MLI)', new T.CylinderGeometry(r * 0.8, r * 0.9, r * 0.9, 32).rotateZ(Math.PI / 2), M.mli, [x0 + sx * (0.03 + r * 0.45), yc, z])
      const c = new T.Vector3(x0 + sx * (0.03 + r * 0.9 + r * 0.55), yc, z)
      add(g, 'Laser terminal gimbal head', new T.SphereGeometry(r * 0.75, 32, 16), M.gimbal, c.toArray())
      const dir = new T.Vector3(sx * 0.8, 0.35, (i === 2 ? -1 : Math.sign(z)) * 0.45).normalize()
      const ap = add(g, `Optical terminal aperture ${i + 1}`, new T.CircleGeometry(r * 0.38, 32), M.glass)
      ap.position.copy(c).addScaledVector(dir, r * 0.75 * Math.cos(Math.asin(0.38 / 0.75)) + 0.001)
      ap.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir)
      const hood = add(g, 'Aperture hood', new T.CylinderGeometry(r * 0.42, r * 0.42, r * 0.22, 32, 1, true), M.baffle)
      hood.quaternion.setFromUnitVectors(Y, dir); hood.position.copy(ap.position).addScaledVector(dir, r * 0.06)
      anchor(`laser${i + 1}`, g, ...c.clone().addScaledVector(dir, r * 2).toArray())
    })
  }
  // ===================================================================== star trackers: two, looking out and up
  // v1.5: on the -Z side (no array there); V2 Mini (arrays on both long edges): on the -X end beside the thruster
  {
    const g = G.avionics, onSide = S.array.count === 1
    const n = onSide ? new T.Vector3(0, 0, -1) : new T.Vector3(-1, 0, 0)
    const spots = onSide ? [[L * 0.18, 0], [L * 0.32, 0]] : [[0, W * 0.2], [0, W * 0.34]]
    spots.forEach(([x, z], k) => {
      const i = k + 1, yc = 0.085
      const face = onSide ? new T.Vector3(x, yc, -W / 2) : new T.Vector3(-L / 2, yc, z)
      const box = add(g, 'Star tracker electronics', new T.BoxGeometry(0.07, 0.09, 0.09), M.mli)
      box.position.copy(face).addScaledVector(n, 0.035)
      box.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), n)
      const side = onSide ? new T.Vector3(i === 1 ? 0.3 : -0.3, 0, 0) : new T.Vector3(0, 0, i === 1 ? -0.3 : 0.3)
      const dir = n.clone().multiplyScalar(0.74).add(new T.Vector3(0, 0.62, 0)).add(side).normalize()
      const base = face.clone().addScaledVector(n, 0.07)
      tube(g, `Star tracker baffle ${i}`, base.toArray(), base.clone().addScaledVector(dir, 0.11).toArray(), 0.035, M.baffle, 24, true)
      const lens = add(g, 'Star tracker lens', new T.CircleGeometry(0.0345, 24), M.glass)
      lens.position.copy(base).addScaledVector(dir, 0.02); lens.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir)
      const lip = add(g, 'Star tracker baffle lip', new T.TorusGeometry(0.035, 0.004, 6, 24), M.baffle)
      lip.position.copy(base).addScaledVector(dir, 0.11); lip.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir)
      if (i === 1) anchor('startracker', g, ...base.clone().addScaledVector(dir, 0.15).toArray())
    })
  }
  // ===================================================================== solar arrays
  const A = S.array, t = A.t, p = A.L / A.n, c = 0.008, f = 0.03 // panel thickness, fold length, stow clearance, frame width
  const m = A.count === 1 ? W / 2 - p / 2 : W / 2 - p - 0.02 // yoke reach so the stowed stack sits over the bus (or its half)
  const ym = -(t / 2 + c) // the yoke end sits below the hinge so the flipped stack clears the bus top by c
  const rolls = [], folds = [], pivots = []
  for (let a = 0; a < A.count; a++) {
    const side = a === 0 ? 1 : -1, tag = side > 0 ? '+Z' : '-Z'
    // fixed on the bus: two drive motors on the hinge line, a harness down the side face to the motor
    for (const sx of [-1, 1]) add(G.bus, 'Array drive motor', new T.CylinderGeometry(0.04, 0.04, 0.12, 24).rotateZ(Math.PI / 2), M.drive, [sx * (L / 2 - 0.08), H, side * W / 2])
    {
      const zf = side * (W / 2 + 0.011), xm = L / 2 - 0.14
      const pts = [[-L / 2 + 0.25, H * 0.35], [-L * 0.1, H * 0.35], [L * 0.2, H * 0.35], [xm - 0.12, H * 0.35], [xm, H * 0.7], [xm + 0.02, H - 0.035]].map(([x, y]) => new T.Vector3(x, y, zf))
      add(G.bus, 'Cable harness (bus to array drive)', new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.011, 10, false), M.harness)
      add(G.bus, 'Harness clamp', new T.BoxGeometry(0.03, 0.03, 0.02), M.kuFrame, [-L / 2 + 0.25, H * 0.35, side * (W / 2 + 0.01)])
    }
    const pv = new T.Group(); pv.name = `pivot_array_${tag}`; pv.userData.pivot = `array_${tag}`; pv.userData.axis = [side, 0, 0]
    pv.position.set(0, H, side * W / 2); pv.rotation.order = 'YXZ'; pv.rotation.y = side > 0 ? 0 : Math.PI
    root.add(pv); pivots.push(pv); G.arrays.push(pv)
    // the hinge tube (turns with the array), the yoke arms out to the first panel
    add(pv, 'Array hinge tube', new T.CylinderGeometry(0.022, 0.022, A.W - 0.2, 24).rotateZ(Math.PI / 2), M.drive)
    for (const sx of [-1, 1]) {
      const x = sx * (A.W / 2 - 0.3), len = Math.hypot(m, ym) + 0.04
      const arm = add(pv, 'Array yoke arm', new T.BoxGeometry(0.06, 0.014, len), M.frame, [x, ym / 2, m / 2])
      arm.rotation.x = Math.atan2(-ym, m)
    }
    // roll joint at the yoke end (the array's own long axis = local z), then the accordion
    const roll = new T.Group(); roll.name = `array_roll_${tag}`; roll.position.set(0, ym, m); pv.add(roll); rolls.push(roll)
    add(roll, 'Array root bar', new T.BoxGeometry(A.W - 0.3, t, 0.05), M.frame, [0, 0, 0.025])
    let parent = roll, hz = 0, hy = 0
    for (let i = 0; i < A.n; i++) {
      const gi = new T.Group(); gi.name = i === 0 ? `array_panel_1_${tag}` : `pivot_array_${tag}_fold_${i}`
      gi.position.set(0, hy, hz); parent.add(gi)
      if (i > 0) { gi.userData.pivot = `array_${tag}_fold_${i}`; gi.userData.axis = [1, 0, 0]; folds.push({ g: gi, s: i % 2 ? 1 : -1 }) }
      // body span in y (see header): panel 0 centred; odd panels [0, t]; even panels [-t, 0]
      const y0 = i === 0 ? -t / 2 : i % 2 ? 0 : -t, yC = y0 + t / 2, z0 = i === 0 ? 0.05 : 0, len = p - z0
      add(gi, 'Array panel core (back face)', new T.BoxGeometry(A.W - 2 * f, t * 0.7, len - 2 * f), M.back, [0, yC, z0 + len / 2]) // recessed in the frame: no z-fight with the cells
      for (const sx of [-1, 1]) add(gi, 'Array panel frame rail', new T.BoxGeometry(f, t, len), M.frame, [sx * (A.W / 2 - f / 2), yC, z0 + len / 2])
      for (const zz of [z0 + f / 2, p - f / 2]) add(gi, 'Array panel frame rail', new T.BoxGeometry(A.W - 2 * f, t, f), M.frame, [0, yC, zz])
      // the cells: on the local +y face of every panel (all face the sun when open)
      add(gi, `Solar cells, panel ${i + 1}`, new T.PlaneGeometry(A.W - 2 * f, len - 2 * f).rotateX(-Math.PI / 2), M.cells, [0, y0 + t - 0.0005, z0 + len / 2])
      // the hinge to the next panel: on the bottom face after panel 0 and odd... (alternating, see header)
      if (i < A.n - 1) {
        const hyN = i === 0 ? -t / 2 : i % 2 ? t : -t
        for (const sx of [-1, 0, 1]) add(gi, 'Panel hinge knuckle', new T.CylinderGeometry(0.007, 0.007, 0.14, 12).rotateZ(Math.PI / 2), M.hinge, [sx * (A.W / 2 - 0.25), hyN, p])
        hy = hyN
      }
      hz = p; parent = gi
      if (i === A.n - 1) anchor(`arrayTip${tag}`, gi, 0, 0.1, p * 0.5)
    }
    anchor(`arrayHinge${tag}`, pv, A.W * 0.3, 0.05, 0)
  }

  const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
  let tiltDeg = opts.tilt ?? 0, kNow = 1
  const setTilt = (deg) => { tiltDeg = deg; for (const r of rolls) r.rotation.z = (deg * Math.PI / 180) * ease((kNow - 0.8) / 0.2) }
  const setArray = (k) => {
    kNow = k
    const kf = ease(k / 0.35), ku = ease((k - 0.25) / 0.75)
    for (const pv of pivots) pv.rotation.x = -Math.PI * (1 - kf)
    for (const { g, s } of folds) g.rotation.x = s * Math.PI * (1 - ku)
    setTilt(tiltDeg)
  }
  setArray(opts.array ?? 1)
  finish(root, opts.finish)
  return { root, groups: G, anchors, mat: M, setArray, setTilt, dims: S, version: ver }
}
export const buildStarlinkV15 = (opts = {}) => buildStarlink({ ...opts, version: 'v1.5' })
export const buildStarlinkV2Mini = (opts = {}) => buildStarlink({ ...opts, version: 'v2mini' })
export const buildStarlinkStowed = (opts = {}) => buildStarlink({ ...opts, array: 0 })
export const buildStarlinkV2MiniStowed = (opts = {}) => buildStarlink({ ...opts, version: 'v2mini', array: 0 })
