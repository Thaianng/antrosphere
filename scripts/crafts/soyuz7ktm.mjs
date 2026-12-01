// Soyuz 7K-TM, the ASTP Soyuz (Soyuz 19, Leonov and Kubasov, 15-21 July 1975), shared by Antrosphere and the teardown
// pages (browser-safe: three.js only). Metres, the frame of buildSoyuz7KT (soyuz7kt.mjs): +y up the stack from the PAO's
// aft lip (y = 0) to the APAS petal tips (7.48 m [S MHH: Soyuz 19 length 7.48]); +z the Vzor side.
// Numbers and tags: scripts/crafts/ASTP-FACTS.md ([S] sourced, [D] derived, [E] read off a photo, [M] MODEL).
// Built on buildSoyuz7KT (reused as built, then changed on this instance only):
//  - the probe, its collar and latches, the Igla dish and whips, the PAO whips come off [S MHH/RSW: 7K-TM docks with
//    APAS-75; Apollo did the rendezvous, the 7K-T whips stood in for the arrays];
//  - APAS-75 (apas75.mjs, Soviet ball-screw attenuators) on a short adapter on the BO [S];
//  - two solar wings back on the PAO aft end, three panels each, 8.37 m tip to tip [S MHH span; E panels from AS-19 photos]
//    with root and panel fold hinges (pivot_solar_wing_L/R, pivot_solar_panel_L2...), whip antennas at the tips [E];
//  - "modified coloration for compatibility with Apollo rendezvous sensors" [S MHH]: the insulation is the teal green of
//    the AST-16 photos [E] instead of the 7K-T khaki;
//  - Apollo-compatible VHF antenna, 121.75 MHz whip, two light beacons, two white visual targets on the BO [S RSW list;
//    E/M places].
// buildSoyuz7KTM(opts): opts.arrays 0 (stowed) .. 1 (deployed, default), opts.apasExtend 0..1, opts.crew (true), finish.
// Returns {root, groups:{pao, sa, bo, inside, apas, arrays}, anchors, mat, apas, setArrays(f), setBeacons(k), setLamp(k),
// apasFace (the interface plane, root space: {y, normal})}.
import * as T from 'three'
import { finish, markPivot, pivot, metresTex } from './finish.mjs'
import { buildSoyuz7KT, SZ_MAT, SZ, quiltTex } from './soyuz7kt.mjs'
import { buildAPAS75, APAS, APAS_MAT } from './apas75.mjs'

export const TM = {
  apasY: 6.88, // APAS unit origin on the stack axis: petal tips at 6.88 + 0.60 = 7.48 [D]
  wing: { y: 0.68, chord: 1.2, rRoot: 1.42, yoke: 0.1, panel: 0.86, gap: 0.04, n: 3, t: 0.024 }, // tip at 4.18 = 8.37/2 [S/D]; chord, panels [E]
  teal: '#557f68', tealDark: '#4b6f5c', // [E photos AST-16]
}
const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'

/** the solar cell face of one panel (uv0: u across the span 0.86 m, v along the chord 1.2 m) [E photos] */
function cellTex() {
  if (!hasDOM()) return null
  const W = 860, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d'), px = W / TM.wing.panel
  g.fillStyle = '#b9bcbf'; g.fillRect(0, 0, W, H)
  // cells 43 x 75 mm [E: ~20 x 16 per panel], blue-black with a little sheen, silver interconnects
  const cw = 0.043 * px, ch = 0.075 * px, m = 0.025 * px
  let s = 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let j = 0; j * ch + m < H - m; j++) for (let i = 0; i * cw + m < W - m; i++) {
    const x = m + i * cw, y = m + j * ch, k = 0.85 + 0.25 * r()
    if (i === 10) continue // the centre bar (the two cell strings either side)
    g.fillStyle = `rgb(${(24 * k) | 0},${(30 * k) | 0},${(52 * k) | 0})`; g.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3)
    g.fillStyle = 'rgba(190,195,205,0.35)'; for (let q = 1; q < 4; q++) g.fillRect(x + 2, y + q * ch / 4, cw - 4, 0.8)
  }
  // white bus bars where strings turn (irregular, as in the photos)
  g.fillStyle = '#d9dcdc'
  for (let k = 0; k < 9; k++) { const y = m + Math.floor(r() * 15) * ch; const x0 = m + Math.floor(r() * 18) * cw; g.fillRect(x0, y - 1.5, cw * (2 + Math.floor(r() * 5)), 3) }
  g.fillRect(m + 10 * cw, m, cw, H - 2 * m)
  g.strokeStyle = '#8d9195'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}
/** a white visual target with a black cross (uv0) [E photos] */
function targetTex() {
  if (!hasDOM()) return null
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  g.fillStyle = '#eeeeea'; g.fillRect(0, 0, N, N)
  g.fillStyle = '#1b1b1b'; g.fillRect(N / 2 - 6, 30, 12, N - 60); g.fillRect(30, N / 2 - 6, N - 60, 12)
  g.beginPath(); g.arc(N / 2, N / 2, 26, 0, 7); g.fill(); g.fillStyle = '#eeeeea'; g.beginPath(); g.arc(N / 2, N / 2, 14, 0, 7); g.fill()
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace
  return t
}

/** the 7K-T materials recoloured for the ASTP Soyuz, plus the arrays and the APAS */
export const SOYUZ7KTM_MAT = () => {
  const M = SZ_MAT()
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // sizes trimmed against the 7K-T's 2048 px pair to keep the GLB near the 7K-T's (the darker panel is the transfer frame only)
  const q1 = quiltTex({ base: TM.teal, seed: 19, tileM: 3.4, size: 1536 }), q2 = quiltTex({ base: TM.tealDark, seed: 75, tileM: 2.4, size: 1024 })
  const q3 = quiltTex({ base: '#5a846d', seed: 23, tileM: 1.2, size: 1024, pitch: [0.1, 0.1] })
  M.khaki = std('Screen-vacuum insulation blanket (ASTP green)', q1 ? 0xffffff : 0x557f68, 0.88, 0.0, { map: q1, side: T.DoubleSide })
  M.khakiDark = std('Insulation blanket (ASTP green), darker panel', q2 ? 0xffffff : 0x4b6f5c, 0.88, 0.0, { map: q2, side: T.DoubleSide })
  M.coverBl = std('Insulation blanket (ASTP green) on covers and hatches', q3 ? 0xffffff : 0x5a846d, 0.88, 0.0, { map: q3 })
  const cells = cellTex(), tgt = targetTex()
  Object.assign(M, {
    cells: std('Solar cells (silicon, blue-black)', cells ? 0xffffff : 0x1c2236, 0.32, 0.35, { map: cells, userData: { kind: null } }),
    panelBack: std('Solar panel back (white paint over fibreglass)', 0xd8d8d2, 0.7, 0.0, { userData: { kind: 'paint' } }),
    panelFrame: std('Solar panel frame (aluminium)', 0xb4b8bc, 0.4, 0.8, { userData: { kind: 'brushed' } }),
    sensor: std('Sun sensor plate (white paint)', 0xe9e9e4, 0.55, 0.05, { side: T.DoubleSide, userData: { kind: 'paint' } }),
    target: std('Visual target (white, black cross)', tgt ? 0xffffff : 0xeeeeea, 0.6, 0.0, { map: tgt, userData: { kind: null } }),
    beacon: std('Light beacon lens', 0xfff4dc, 0.15, 0.0, { emissive: 0x000000, userData: { kind: null } }),
    apas: APAS_MAT(),
  })
  return M
}

/** returns {root, groups, anchors, mat, apas, setArrays, setBeacons, setLamp, apasFace} */
export function buildSoyuz7KTM(opts = {}) {
  const M = opts.mat ?? SOYUZ7KTM_MAT()
  const s = buildSoyuz7KT({ ...opts, mat: M, finish: false })
  const { root, groups: G, anchors } = s
  root.name = 'Soyuz 7K-TM (ASTP Soyuz 19)'
  // ---------------------------------------------------------------- what the 7K-TM does not carry
  const OFF = /^(Docking collar|Docking collar face|Docking latch|Probe base \(inside the collar\)|Igla antenna mast|Igla rendezvous dish|Whip antenna|Whip antenna base|Transfer tunnel \(Ø 0\.8 m\)|pivot_igla_whip_[LR])$/
  const drop = []
  root.traverse((o) => { if (OFF.test(o.name)) drop.push(o) })
  for (const o of drop) o.parent?.remove(o)
  root.remove(G.probe)
  delete anchors.probe; delete anchors.igla; delete anchors.whip
  // the crew of Soyuz 19
  G.inside.traverse((o) => {
    if (o.name === 'Commander seat (Gorbatko)') o.name = 'Commander seat (Leonov)'
    if (o.name === 'Research cosmonaut seat (Phạm Tuân)') o.name = 'Flight engineer seat (Kubasov)'
  })
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }

  // ---------------------------------------------------------------- APAS-75 on the BO
  const B = SZ.bo, yc = G.bo.userData.yc
  const apas = buildAPAS75({ mat: M.apas, side: 'soviet', extend: opts.apasExtend ?? 0, name: 'APAS-75 docking unit (Soyuz, ball-screw attenuators)' })
  apas.root.position.y = TM.apasY
  apas.root.rotation.y = Math.PI / 6 // MODEL: the petals' clocking round the axis is not documented
  const ga = new T.Group(); ga.name = 'APAS-75 (Soyuz side)'; G.bo.add(ga); ga.add(apas.root)
  // the adapter skirt from the sphere up to the APAS base: covered in the same insulation [E photos]
  {
    const yS = yc + Math.sqrt(B.r * B.r - 0.72 * 0.72)
    add(ga, 'APAS adapter (insulation blanket)', new T.LatheGeometry([[0.655, yc + 0.876], [0.72, yS - 0.02], [APAS.rBase + 0.02, TM.apasY + APAS.yBase + 0.03], [APAS.rBase + 0.005, TM.apasY + APAS.yBase + 0.06]].map(([r, y]) => new T.Vector2(r, y)), 96), M.khaki)
  }
  anchor('apas', ga, 0.0, TM.apasY + 0.62, 0.0)
  anchor('apasSide', ga, 0.9, TM.apasY + 0.3, 0.6)

  // ---------------------------------------------------------------- two solar wings on the PAO aft end
  const W = TM.wing, P = SZ.pao
  const wings = [], panelPivots = []
  const arrays = new T.Group(); arrays.name = 'Solar arrays'; G.pao.add(arrays)
  for (const sx of [-1, 1]) {
    const L = sx < 0 ? 'L' : 'R'
    // root fitting on the body: two struts from the skirt cone and the radiator frame to the hinge block [M]
    const hinge = new T.Vector3(sx * W.rRoot, W.y, 0)
    const sk = new T.Vector3(sx * (P.r + 0.16), 0.34, 0), bd = new T.Vector3(sx * (P.r + 0.005), 1.0, 0)
    add(arrays, 'Solar wing root block', new T.BoxGeometry(0.12, 0.16, 0.12), M.panelFrame, hinge.toArray())
    tube(arrays, 'Solar wing root strut', sk.toArray(), hinge.toArray(), 0.03, M.panelFrame, 10)
    tube(arrays, 'Solar wing root strut', bd.toArray(), hinge.clone().add(new T.Vector3(0, 0.05, 0)).toArray(), 0.03, M.panelFrame, 10)
    add(arrays, 'Solar wing root pad', new T.CylinderGeometry(0.05, 0.05, 0.03, 16).rotateZ(Math.PI / 2), M.dark, [sx * (P.r + 0.015), 1.0, 0])
    // sun sensor plates by the root [E photo]
    {
      const tri = new T.Shape(); tri.moveTo(0, 0); tri.lineTo(0.22, 0); tri.lineTo(0, 0.3); tri.lineTo(0, 0)
      const m = add(arrays, 'Sun sensor plate', new T.ShapeGeometry(tri), M.sensor, [sx * (W.rRoot + 0.02), W.y + 0.62, 0.0])
      m.rotation.set(0, sx < 0 ? Math.PI : 0, 0)
      tube(arrays, 'Sun sensor plate post', [sx * (W.rRoot), W.y + 0.08, 0], [sx * (W.rRoot + 0.02), W.y + 0.64, 0], 0.012, M.panelFrame, 8)
    }
    // the wing: rotates about +y at the root (stowing folds the pack back against the body [M])
    const wp = pivot(arrays, `solar_wing_${L}`, hinge.toArray(), [0, 1, 0])
    wings.push([wp, sx])
    let parent = wp, x0 = sx * 0.06
    tube(wp, 'Solar wing yoke', [x0, 0, 0], [sx * (W.yoke + 0.02), 0, 0], 0.03, M.panelFrame, 10)
    for (const dy of [-0.45, 0.45]) tube(wp, 'Solar wing yoke arm', [x0, 0, 0], [sx * (W.yoke + 0.02), dy, 0], 0.018, M.panelFrame, 8)
    let xs = sx * (W.yoke + 0.02)
    for (let k = 0; k < W.n; k++) {
      // each panel hangs from a hinge at its inner edge; hinge k+1 folds accordion-wise [M]
      let pp = parent
      if (k > 0) {
        pp = pivot(parent, `solar_panel_${L}${k + 1}`, [xs, 0, 0], [0, 1, 0])
        panelPivots.push([pp, sx, k])
        xs = 0
      }
      const g = new T.Group(); g.name = `Solar panel ${L}${k + 1}`; pp.add(g)
      g.position.set(xs + sx * W.panel / 2, 0, 0)
      const front = add(g, 'Solar panel cells', new T.PlaneGeometry(W.panel - 0.01, W.chord - 0.01), M.cells, [0, 0, W.t / 2 + 0.0005])
      if (sx > 0) front.rotation.z = Math.PI // keep the bus bar pattern mirrored like the photo
      add(g, 'Solar panel substrate', new T.BoxGeometry(W.panel, W.chord, W.t), M.panelBack)
      for (const dy of [-1, 1]) add(g, 'Solar panel frame (edge)', new T.BoxGeometry(W.panel, 0.03, W.t + 0.008), M.panelFrame, [0, dy * (W.chord / 2 - 0.015), 0])
      for (const dx of [-1, 1]) add(g, 'Solar panel frame (edge)', new T.BoxGeometry(0.03, W.chord, W.t + 0.008), M.panelFrame, [dx * (W.panel / 2 - 0.015), 0, 0])
      // hinge knuckles at the inner edge (where it folds)
      for (const dy of [-0.4, 0.4]) add(g, 'Solar panel hinge', new T.CylinderGeometry(0.016, 0.016, 0.09, 10), M.dark, [-sx * (W.panel / 2 + 0.006), dy, 0])
      if (k < W.n - 1) for (const dy of [-0.4, 0.4]) add(g, 'Solar panel hinge leaf', new T.BoxGeometry(0.05, 0.08, 0.008), M.panelFrame, [sx * (W.panel / 2 + 0.02), dy, -W.t / 2 - 0.004])
      parent = g; xs = sx * (W.panel / 2 + W.gap)
      if (k === W.n - 1) {
        // tip: a cross bar with two short stubs and the long whip [E photos AST-16]
        const tx = sx * (W.panel / 2 + 0.02)
        tube(g, 'Array tip bar', [tx, -W.chord / 2 + 0.05, 0], [tx, W.chord / 2 - 0.05, 0], 0.012, M.panelFrame, 8)
        for (const dy of [-0.5, 0.5]) tube(g, 'Array tip stub antenna', [tx, dy, 0], [tx + sx * 0.22, dy, 0], 0.006, M.white, 6)
        tube(g, 'Array tip whip antenna', [tx, W.chord / 2 - 0.08, 0], [tx + sx * 0.9, W.chord / 2 + 0.75, 0], 0.006, M.white, 6)
      }
    }
  }
  anchor('arrayL', arrays, -2.8, W.y, 0.8)
  anchor('arrayR', arrays, 2.8, W.y, 0.8)

  // ---------------------------------------------------------------- BO: ASTP antennas, beacons, targets
  const onBO = (el, az) => { const n = new T.Vector3(Math.cos(el) * Math.cos(az * D2R), Math.sin(el), Math.cos(el) * Math.sin(az * D2R)); return [new T.Vector3(0, yc, 0).addScaledVector(n, B.r), n] }
  const beacons = []
  {
    const g = G.bo
    // the Apollo-compatible VHF antenna: a mast with crossed dipoles [E photo; function per RSW list, place M]
    const [p, n] = onBO(0.55, 200)
    const top = p.clone().addScaledVector(n, 0.62)
    tube(g, 'VHF antenna mast (Apollo-compatible, 259.7/296.8 MHz)', p.clone().addScaledVector(n, -0.01).toArray(), top.toArray(), 0.02, M.frame, 10)
    const tq = new T.Quaternion().setFromUnitVectors(Y, n)
    for (const a of [0, Math.PI / 2]) {
      const d = new T.Vector3(Math.cos(a), 0, Math.sin(a)).applyQuaternion(tq)
      tube(g, 'VHF crossed dipole', top.clone().addScaledVector(d, -0.2).toArray(), top.clone().addScaledVector(d, 0.2).toArray(), 0.006, M.white, 6)
    }
    add(g, 'VHF antenna hub', new T.SphereGeometry(0.03, 12, 8), M.dark, top.toArray())
    // the 121.75 MHz whip [S RSW; E place]
    const [p2, n2] = onBO(-0.35, 120)
    add(g, 'Whip antenna base (121.75 MHz)', new T.CylinderGeometry(0.03, 0.04, 0.05, 12), M.dark, p2.clone().addScaledVector(n2, 0.02).toArray()).quaternion.setFromUnitVectors(Y, n2)
    tube(g, 'Whip antenna (121.75 MHz)', p2.clone().addScaledVector(n2, 0.04).toArray(), p2.clone().addScaledVector(n2, 1.1).add(new T.Vector3(0, -0.3, 0)).toArray(), 0.007, M.white, 6)
    // two light beacons [S MHH/RSW] and two visual targets [E photos], places M
    for (const [el, az] of [[0.62, 60], [0.62, 300]]) {
      const [pb, nb] = onBO(el, az)
      add(g, 'Light beacon base', new T.CylinderGeometry(0.05, 0.055, 0.04, 16), M.dark, pb.clone().addScaledVector(nb, 0.015).toArray()).quaternion.setFromUnitVectors(Y, nb)
      const l = add(g, 'Light beacon', new T.SphereGeometry(0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.beacon, pb.clone().addScaledVector(nb, 0.035).toArray())
      l.quaternion.setFromUnitVectors(Y, nb); beacons.push(l)
    }
    for (const [el, az] of [[0.1, 75], [0.1, 105]]) {
      const [pt, nt] = onBO(el, az)
      const m = add(g, 'Visual target', new T.CylinderGeometry(0.1, 0.1, 0.012, 32), M.target, pt.clone().addScaledVector(nt, 0.004).toArray())
      m.quaternion.setFromUnitVectors(Y, nt)
    }
    anchor('vhf', g, ...top.toArray())
  }

  // ---------------------------------------------------------------- helpers
  const setArrays = (f) => {
    f = Math.max(0, Math.min(1, f))
    for (const [wp, sx] of wings) wp.quaternion.setFromAxisAngle(Y, sx * (1 - f) * Math.PI / 2)
    for (const [pp, sx, k] of panelPivots) pp.quaternion.setFromAxisAngle(Y, (k % 2 ? 1 : -1) * sx * (1 - f) * Math.PI * 0.98)
  }
  setArrays(opts.arrays ?? 1)
  const setBeacons = (k) => { M.beacon.emissive.setRGB(k * 3, k * 2.9, k * 2.6) }
  markPivot(G.bo, 'BO_separation', [0, SZ.bo.y0, 0], [0, 1, 0])
  G.apas = ga; G.arrays = arrays
  delete G.probe
  finish(root, opts.finish)
  return { root, groups: G, anchors, mat: M, apas, setArrays, setBeacons, setLamp: s.setLamp, saR: s.saR, apasFace: { y: TM.apasY + APAS.yIF, normal: [0, 1, 0] }, dims: TM }
}
