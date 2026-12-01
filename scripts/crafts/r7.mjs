// R-7 8K71PS (M1-1PS, the Sputnik launcher), outside and in, shared by Antrosphere and the teardown page
// (browser-safe: three.js only). Metres; +y up the vehicle axis, y = 0 at the nozzle exit plane, tip at 29.167.
// Strap-ons (Blocks B, V, G, D) at azimuths 0/90/180/270 deg about +y (0 = +x, the pitch plane is x-y).
// Numbers: teardown/r7-shared/FACTS.md (stations solved from the propellant volumes, LPRE nozzle sizes, the corrected
// 26.0 m core and 19.6 m strap-ons, the 3.17 m nose in two parts) on top of lib3d/craft/REFERENCES.md section 3.
//  - core (Block A): Ø 2.05 tail, a long straight taper to Ø 2.95 at the load belt (z 19.5) where the four strap-on
//    noses bear in ball sockets, a slight taper to Ø 2.66, the instrument compartment, the nose cone (adapter with the
//    antennas folded back, 0.80 m cap over PS-1). LOX on top, kerosene below, the H2O2 / LN2 toroids, RD-108.
//  - strap-ons: the inner line runs straight up the core, the outer one tapers: each cross-section is a circle whose
//    centre moves in as it narrows (the lathes are sheared). Conical LOX tank on top, kerosene below, toroids, the
//    tail with its two vernier fairings and the triangular air rudder, RD-107, the ball head and the nose vent.
// buildR7() returns named groups and the moving parts; nothing here moves by itself.
import * as T from 'three'
import { finish, paintPanelTex, frostTex, markPivot, markCutaway } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { buildSputnik, SPUTNIK_MAT } from './sputnik.mjs'

export const R7 = {
  H: 29.167, CORE: 26.0, SO_L: 19.6, BELT: 19.5,
  nose: { y0: 26.0, split: 28.37, tip: 29.167, r0: 1.33, rSplit: 0.456 }, // ogive; rSplit = noseR(split)
  psY: 28.45, // PS-1 centre [E]
  core: {
    tail: 0.9, // the tail skirt's lower edge; the bells hang below it
    lox: { y0: 14.3, y1: 23.8 }, ker: { y0: 5.45, y1: 13.35 }, tor: { y0: 3.65, y1: 5.45 }, ins: { y0: 23.9, y1: 26.0 },
  },
  so: { tail: 0.8, lox: { y0: 8.4, y1: 15.9 }, ker: { y0: 5.0, y1: 7.9 }, tor: { y0: 3.6, y1: 5.0 }, cone: 16.0, tip: 19.3 },
  ball: { r: 1.6, y: 19.45 }, // strap-on ball head in the core's socket (radius from the axis, height)
  gap: 0.035,
  // chambers (LPRE): main exit 0.720, throat 0.1658, cylinder 0.43; vernier exit 0.310, throat 0.0715, cylinder 0.18
  main: { rExit: 0.36, rThroat: 0.0829, rCyl: 0.215, yThroat: 0.83, yCyl: 0.98, yHead: 1.45 },
  vern: { rExit: 0.155, rThroat: 0.036, rCyl: 0.09, yThroat: 0.38, yCyl: 0.46, yHead: 0.66 },
  mainOff: 0.42, // the four main chambers on a square, 0.42 m off the block axis on each diagonal [E]
  coreVern: 1.16, // core verniers between the strap-ons (az 45 + 90k) at this radius [E]
  soVern: [1.0, 0.74], // strap-on verniers: outboard, either side [E]
  tna: { y: 2.45 }, // turbopump shaft height [E]
  rudder: { y0: 0.75, y1: 2.8, span: 1.25 }, // [E] FACTS 1b
}
const SEG = 128
const D2R = Math.PI / 180
const lerp = (a, b, u) => a + (b - a) * u
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)

/** the nose: one ogive (convex, pointed) from the core top to the tip, after the 8K71PS drawings; cut at the cap joint */
export function noseR(y) {
  const n = R7.nose
  const u = Math.min(1, Math.max(0, (y - n.y0) / (n.tip - n.y0)))
  return n.r0 * (1 - u ** 1.45)
}
/** the core's outer radius at height y */
export function coreR(y) {
  const n = R7.nose
  if (y < 5.45) return 1.025
  if (y < R7.BELT) return lerp(1.025, 1.475, (y - 5.45) / (R7.BELT - 5.45))
  if (y < n.y0) return lerp(1.475, n.r0, (y - R7.BELT) / (n.y0 - R7.BELT))
  if (y < n.tip) return noseR(y)
  return 0
}
/** a strap-on's radius at height y (its own nozzle exit plane = the core's) */
export function soR(y) {
  if (y < 5.0) return 1.34
  if (y < 14.5) return lerp(1.34, 1.0, (y - 5.0) / 9.5)
  if (y < R7.so.tip) { const u = (y - 14.5) / (R7.so.tip - 14.5); return 1.0 - 0.775 * (u * 0.55 + 0.45 * u * u) }
  return 0.225
}
/** distance of a strap-on's section centre from the vehicle axis at height y (its inner line hugs the core) */
export const soC = (y) => coreR(Math.max(y, 0.9)) + soR(y) + R7.gap

/** give every unnamed group a name from what it holds (the GLB export and Unreal's outliner show node names) */
export function nameGroups(root) {
  const all = []
  root.traverse(o => { if (!o.isMesh && !o.name) all.push(o) })
  for (const o of all.reverse()) { // children first, so a parent can take a child's name
    const m = o.children.find(c => c.name)
    o.name = m ? `${m.name.replace(/ \(group\)$/, '')} (group)` : 'part'
  }
  return root
}

/** after finish(): frostTex's lumps read as dark stains at full strength; keep a third (once per material) */
export function softenFrost(M) {
  const m = M?.frost
  if (m?.normalMap && !m.userData.softened) { m.normalScale.multiplyScalar(0.3); m.userData.softened = true }
}

const lathe = (pts, seg = SEG) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg, Math.PI)
/** a lathe whose ring at height y is moved out along +x by c(y) (the strap-ons' oblique sections) */
function shear(geo, c) {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + c(p.getY(i)))
  geo.computeVertexNormals()
  return geo
}

/**
 * Exhaust soot on a paint tile whose v covers one whole tail section (v = 0 at the bottom of the canvas = the tail
 * end): a dark band rising from the base, ragged streaks above it, heavier on a few sheets. Draws on the colour canvas.
 */
export function sootTex(t, { k = 1, reach = 0.55, seed = 3 } = {}) {
  if (!t?.image?.getContext) return t
  const c = t.image, g = c.getContext('2d'), N = c.width, H = c.height
  let s = seed * 48271 + 7
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const gr = g.createLinearGradient(0, H, 0, H * (1 - reach))
  gr.addColorStop(0, `rgba(28,24,20,${0.78 * k})`); gr.addColorStop(0.25, `rgba(34,30,26,${0.45 * k})`); gr.addColorStop(1, 'rgba(40,36,30,0)')
  g.fillStyle = gr; g.fillRect(0, H * (1 - reach), N, H * reach)
  // streaks up the skin (the plume's backflow licks up between the sheets), wrapped round u
  for (let i = 0; i < 260; i++) {
    const x = r() * N, w = 2 + r() * 14, L = H * reach * (0.3 + 0.9 * r()), a = (0.08 + 0.22 * r()) * k
    const sg = g.createLinearGradient(0, H, 0, H - L)
    sg.addColorStop(0, `rgba(22,19,16,${a})`); sg.addColorStop(1, 'rgba(22,19,16,0)')
    g.fillStyle = sg
    for (const xx of [x, x - N]) g.fillRect(xx, H - L, w, L)
  }
  // blotches near the base
  for (let i = 0; i < 90; i++) {
    const x = r() * N, y = H - r() * H * reach * 0.5, rad = 8 + r() * 60
    for (const xx of [x, x - N, x + N]) {
      const bg = g.createRadialGradient(xx, y, 0, xx, y, rad)
      bg.addColorStop(0, `rgba(20,18,15,${(0.12 + 0.2 * r()) * k})`); bg.addColorStop(1, 'rgba(20,18,15,0)')
      g.fillStyle = bg; g.fillRect(xx - rad, y - rad, rad * 2, rad * 2)
    }
  }
  t.needsUpdate = true
  return t
}

/**
 * frostTex keeps grey 'thin' patches that read as dark stains on a whole tank; on the pad the rime is an even white
 * coat. Lift everything below a pale ice tone (the lumps and sparkle above it stay), then add soft vertical run-off.
 */
export function rime(t) {
  if (!t?.image?.getContext) return t
  const c = t.image, g = c.getContext('2d'), N = c.width
  g.globalCompositeOperation = 'lighten'; g.fillStyle = '#d3dee6'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'source-over'
  let s = 9173
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 160; i++) {
    const x = r() * N, y0 = r() * N, L = N * (0.05 + 0.25 * r()), w = 1 + r() * 4
    const gr = g.createLinearGradient(0, y0, 0, y0 + L)
    gr.addColorStop(0, `rgba(170,186,198,${0.08 + 0.12 * r()})`); gr.addColorStop(1, 'rgba(170,186,198,0)')
    g.fillStyle = gr
    for (const yy of [y0, y0 - N]) for (const xx of [x, x - N]) g.fillRect(xx, yy, w, L)
  }
  t.needsUpdate = true
  return t
}

export const MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // kind 'paint' set outright: names with 'skin' / 'tank' would otherwise read as brushed metal
  const painted = (name, t, base, rough = 0.6, metal = 0.08) => std(name, t ? 0xffffff : base, rough, metal, { map: t, userData: { kind: 'paint' } })
  return {
    // welded AMg6 sheet in ~1.3 x 2 m panels, rivet rows at the frames, light exhaust/handling grime [E, photos]
    paint: ((t) => std('R-7 light grey paint', t ? 0xffffff : 0xd6d6cf, 0.55, 0.08, { map: t }))(paintPanelTex({ base: '#d6d6cf', panelW: 1.3, panelH: 2.0, seam: 0.45, rivetPitch: 0.045, grime: 0.3, streaks: 0.3, seed: 7, tileM: 2.6, size: 2048 })),
    // the integral tanks: big welded sheets (weld lines, no rivets), a little run-off grime [photos: R-7 / Vostok-K on the pad]
    paintTank: painted('R-7 tank section paint (welded sheet)', paintPanelTex({ base: '#d3d4ce', panelW: 1.7, panelH: 2.3, seam: 0.4, rivets: false, grime: 0.32, streaks: 0, tone: 0.03, seed: 11, tileM: 3.4, size: 2048 }), 0xd3d4ce, 0.58),
    // the dry bays (tail, toroid bay, intertank, instrument bay, strap-on noses): riveted skin on stringers and frames
    paintBay: painted('R-7 dry bay paint (riveted skin)', paintPanelTex({ base: '#d0d1cb', panelW: 0.55, panelH: 0.7, seam: 0.6, rivetPitch: 0.03, grime: 0.4, streaks: 0.45, tone: 0.045, seed: 13, tileM: 2.2, size: 2048 }), 0xd0d1cb, 0.62),
    // the tail sections: riveted, sooted from the base up (one tile = the whole 2.8 m section height)
    paintTail: painted('R-7 tail section paint (riveted, sooted)', sootTex(paintPanelTex({ base: '#cbccc6', panelW: 0.55, panelH: 0.7, seam: 0.6, rivetPitch: 0.03, grime: 0.55, streaks: 0.5, tone: 0.05, seed: 17, tileM: 2.8, size: 2048 }), { k: 1, reach: 0.6, seed: 5 }), 0x9c9d98, 0.7),
    // pre-launch rime over the LOX tanks: its own meshes ('LOX frost (pre-launch)') so it can be hidden
    frost: painted('R-7 LOX frost (pre-launch)', rime(frostTex({ seed: 5, tileM: 2.4, cover: 1, size: 2048 })), 0xeef3f7, 0.85, 0),
    paintIn: std('R-7 tank wall inside (AMg6)', 0xa9aeb1, 0.5, 0.6, { side: T.BackSide }),
    seam: std('R-7 joint ring', 0x55595b, 0.5, 0.4),
    steel: std('R-7 steel', 0x5a5e61, 0.45, 0.75),
    bright: std('R-7 machined steel', 0x9a9c9e, 0.32, 0.85),
    noseSkin: ((t) => std('R-7 nose fairing (bare grey metal)', t ? 0xffffff : 0xa4aaaf, 0.42, 0.65, { map: t, userData: { kind: 'paint' } }))(paintPanelTex({ base: '#a4aaaf', panelW: 0.6, panelH: 0.8, seam: 0.5, rivetPitch: 0.03, grime: 0.15, streaks: 0.15, tone: 0.05, seed: 19, tileM: 1.8, size: 1024 })),
    hot: std('R-7 heat-resistant tail skin', 0x8c8f92, 0.3, 0.85),
    alu: std('R-7 aluminium alloy', 0xb7bcc0, 0.42, 0.75),
    bulk: std('R-7 tank bulkhead', 0x9ea4a8, 0.45, 0.7, { side: T.DoubleSide }),
    nozzle: std('R-7 chamber and nozzle', 0x2c2a28, 0.5, 0.75),
    nozzleIn: std('R-7 nozzle wall, inside', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    copper: std('R-7 copper / brass fitting', 0xa8693a, 0.4, 0.8),
    black: std('R-7 black enamel equipment', 0x1c1e20, 0.55, 0.2),
    grey: std('R-7 grey equipment', 0x6d7378, 0.55, 0.35),
    green: std('R-7 instrument green', 0x4d6355, 0.6, 0.2),
    lox: std('Liquid oxygen', 0x8fb7ff, 0.06, 0.0, { transparent: true, opacity: 0.85 }),
    ker: std('Kerosene (T-1)', 0xd9c48a, 0.08, 0.0, { transparent: true, opacity: 0.85 }),
    h2o2: std('Hydrogen peroxide (80 %)', 0xe8eef0, 0.1, 0.0, { transparent: true, opacity: 0.85 }),
    ln2: std('Liquid nitrogen', 0xcfe6f2, 0.1, 0.0, { transparent: true, opacity: 0.85 }),
  }
}

/** opts.mat (from MAT()), opts.ps (from SPUTNIK_MAT()); returns the groups and moving parts (see the end) */
export function buildR7(opts = {}) {
  const M = opts.mat ?? MAT()
  const root = new T.Group(); root.name = 'R-7 8K71PS (Sputnik launcher)'
  root.userData = { units: 'metres', origin: 'nozzle exit plane on the core axis', up: '+y', heightMetres: R7.H, illustration: 'FACTS.md stations (several [E], solved from propellant volumes); small plumbing approximated' }
  const G = {}
  for (const k of ['hull', 'nose', 'ps', 'gyro', 'lox', 'ker', 'eng', 'side']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const pipe = (g, name, pts, r, mat) => add(g, name, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 8), mat)
  const ring = (g, name, r, t, y, mat, x = 0) => add(g, name, new T.TorusGeometry(r, t, 6, 96).rotateX(Math.PI / 2), mat, [x, y, 0])
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  // pre-launch frost over the LOX tanks: on by default for a bare build (the GLB export), off when a page passes its
  // own materials (the live pages draw their own fading rime); opts.frost forces it either way
  const frostOn = (opts.frost ?? !opts.mat) && M.frost
  /** rime over a LOX tank barrel in bands (thin lines show at the frames), 7 mm proud of the skin */
  const frostBands = (parent, y0, y1, rf, geoOf) => {
    const g = new T.Group(); g.name = 'LOX frost (pre-launch)'; parent.add(g)
    const n = Math.max(1, Math.round((y1 - y0) / 1.6)), gap = 0.05
    for (let i = 0; i < n; i++) {
      const a = y0 + (y1 - y0) * i / n + (i ? gap / 2 : 0), b = y0 + (y1 - y0) * (i + 1) / n - (i < n - 1 ? gap / 2 : 0)
      add(g, 'LOX frost (pre-launch)', geoOf(range(a, b, Math.max(3, Math.ceil((b - a) / 0.2))).map(y => [rf(y) + 0.007, y])), M.frost)
    }
    return g
  }

  /** a tank's inside as a lathe profile: domes (depth d) at both ends, the wall dr inside the skin radius rf(y) */
  const tankProfile = (y0, y1, rf, d = 0.35, dr = 0.012) => {
    const pts = []
    for (const u of range(0, 1, 12)) { const y = y0 + d * (1 - Math.cos(u * Math.PI / 2)); pts.push([(rf(y) - dr) * Math.sin(u * Math.PI / 2), y]) }
    for (const y of range(y0 + d, y1 - d, 24).slice(1, -1)) pts.push([rf(y) - dr, y])
    for (const u of range(0, 1, 12)) { const y = y1 - d + d * Math.sin(u * Math.PI / 2); pts.push([(rf(y) - dr) * Math.cos(u * Math.PI / 2), y]) }
    return pts
  }
  /** the dome bulkheads of an integral tank (the wall is the skin) */
  const bulkheads = (g, name, y0, y1, rf, d = 0.35, c = null) => {
    for (const [ya, yb, s] of [[y0, y0 + d, -1], [y1, y1 - d, 1]]) {
      const pts = range(0, 1, 14).map(u => {
        const y = yb + s * d * Math.sin(u * Math.PI / 2)
        return [(rf(yb) - 0.006) * Math.cos(u * Math.PI / 2), y]
      })
      const geo = lathe(pts, 96)
      add(g, name + (s < 0 ? ' lower dome' : ' upper dome'), c ? shear(geo, c) : geo, M.bulk)
      void ya
    }
  }

  // ======================================================================= core, Block A
  const C = R7.core
  {
    // the skin from the tail skirt to the nose joint, one lathe, painted outside, bare metal inside
    // painted in zones as built: the riveted dry bays, the welded tank barrels, the sooted tail
    const zones = [
      [C.tail, C.tor.y0, M.paintTail ?? M.paint, 'Core skin: tail section (Block A)'],
      [C.tor.y0, C.ker.y0, M.paintBay ?? M.paint, 'Core skin: H2O2 / LN2 bay'],
      [C.ker.y0, C.ker.y1, M.paintTank ?? M.paint, 'Core skin: kerosene tank'],
      [C.ker.y1, C.lox.y0, M.paintBay ?? M.paint, 'Core skin: intertank'],
      [C.lox.y0, C.lox.y1, M.paintTank ?? M.paint, 'Core skin: LOX tank'],
      [C.lox.y1, R7.CORE, M.paintBay ?? M.paint, 'Core skin: instrument bay'],
    ]
    const pts = []
    for (const [a, b, mat, name] of zones) {
      const ys = range(a, b, Math.max(4, Math.ceil((b - a) / 0.25)))
      if (R7.BELT > a && R7.BELT < b) { ys.push(R7.BELT); ys.sort((p, q) => p - q) }
      const zp = ys.map(y => [coreR(y), y])
      add(G.hull, name, lathe(zp), mat)
      pts.push(...(pts.length ? zp.slice(1) : zp))
    }
    markCutaway(add(G.hull, 'Core skin, inside', lathe(pts.map(([r, y]) => [r - 0.004, y])), M.paintIn))
    if (frostOn) frostBands(G.hull, C.lox.y0 + 0.06, C.lox.y1 - 0.06, coreR, (p) => lathe(p))
    add(G.hull, 'Core tail skirt edge', lathe([[1.0, C.tail - 0.06], [1.04, C.tail - 0.06], [1.04, C.tail + 0.05], [1.025, C.tail + 0.08]], 96), M.hot)
    for (const y of [C.tor.y1, C.ker.y1, C.lox.y0, R7.BELT, C.lox.y1, C.ins.y0, R7.CORE]) {
      const r = coreR(y)
      add(y >= C.ins.y0 ? G.gyro : G.hull, 'Section joint ring', lathe([[r + 0.002, y - 0.02], [r + 0.009, y - 0.01], [r + 0.009, y + 0.01], [r + 0.002, y + 0.02]], 128), M.seam)
    }
    // the load belt with its four ball sockets (the strap-on noses bear here), anti-roll pins beside them
    add(G.lox, 'Load belt (silovoy poyas)', lathe([[1.40, R7.BELT - 0.22], [1.465, R7.BELT - 0.16], [1.465, R7.BELT + 0.16], [1.40, R7.BELT + 0.22]], 128), M.steel) // inside the skin: the belt is a frame, not a band
    for (let i = 0; i < 4; i++) {
      const g = new T.Group(); g.name = 'Ball socket mount'; g.rotation.y = -i * 90 * D2R; G.lox.add(g)
      add(g, 'Ball socket (sharovaya pyata)', new T.CylinderGeometry(0.17, 0.2, 0.26, 24).rotateZ(Math.PI / 2), M.bright, [1.55, R7.ball.y, 0])
      add(g, 'Anti-roll pin', new T.CylinderGeometry(0.03, 0.03, 0.22, 10).rotateZ(Math.PI / 2), M.bright, [1.55, R7.ball.y - 0.3, 0.16])
    }
    // frames and stringers inside the dry bays
    // the skin's radius as the lathe draws it (straight between its points)
    const skinR = (y) => { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (y >= y0 && y <= y1 && y1 > y0) return r0 + (r1 - r0) * (y - y0) / (y1 - y0) } return coreR(y) }
    for (const y of [1.4, 2.0, 2.6, 3.2, 13.6, 14.0, 24.4, 25.0, 25.6]) ring(G.hull, 'Skin frame', skinR(y) - 0.0185, 0.015, y, M.paintIn)
  }
  // ---------------- tanks: LOX on top, kerosene below; the toroids under the kerosene
  const coreTank = (k, name, t, liq) => {
    bulkheads(G[k], name, t.y0, t.y1, coreR)
    const prof = tankProfile(t.y0, t.y1, coreR)
    const m = add(G[k], name + ' (liquid)', lathe([[0, prof[0][1] + 0.01], ...prof, [0, prof[prof.length - 1][1] - 0.01]], 96), liq)
    m.userData.profile = prof
    return m
  }
  const tanks = {
    coreLox: { liquid: coreTank('lox', 'Core LOX tank (64.7 t)', C.lox, M.lox), spec: C.lox },
    coreKer: { liquid: coreTank('ker', 'Core kerosene tank (27.1 t)', C.ker, M.ker), spec: C.ker },
  }
  // the LOX downcomer runs down the axis, through the kerosene tank in a tunnel, to the pump
  tube(G.lox, 'LOX downcomer (through the kerosene tank)', [0, C.lox.y0 + 0.02, 0], [0, C.tor.y0 - 0.1, 0], 0.11, M.alu, 24)
  tube(G.ker, 'Kerosene tunnel wall', [0, C.ker.y0 + 0.3, 0], [0, C.ker.y1 - 0.3, 0], 0.13, M.bulk, 24)
  pipe(G.ker, 'Kerosene feed line', [[0.55, C.ker.y0 + 0.08, 0.3], [0.62, C.tor.y0 + 0.4, 0.42], [0.5, R7.tna.y + 0.4, 0.4], [0.32, R7.tna.y + 0.1, 0.32]], 0.07, M.alu)
  pipe(G.lox, 'LOX feed to the pump', [[0, C.tor.y0 - 0.1, 0], [0, R7.tna.y + 0.6, 0], [-0.12, R7.tna.y + 0.25, -0.3]], 0.1, M.alu)
  tube(G.lox, 'LOX vent and fill line', [0.4, C.lox.y1 - 0.05, -0.3], [1.2, C.lox.y1 - 0.4, -0.5], 0.035, M.bright)
  // H2O2 toroid and LN2 tank, then the intertank's equipment
  const toroids = (g, t, r, c = null) => {
    const h = t.y1 - t.y0, ym = (t.y0 + t.y1) / 2
    const tor = new T.TorusGeometry(r * 0.56, r * 0.3, 20, 64).rotateX(Math.PI / 2).scale(1, (h * 0.46) / (r * 0.3), 1).translate(0, ym, 0)
    const ln = new T.SphereGeometry(r * 0.26, 32, 16).scale(1, 1.4, 1).translate(0, ym, 0)
    const shift = (geo) => { if (c) { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + c(p.getY(i))) } return geo }
    add(g, 'H2O2 toroid (turbine gas)', shift(tor), M.alu)
    add(g, 'LN2 tank (tank pressurisation)', shift(ln), M.bright)
  }
  toroids(G.ker, C.tor, 1.025)
  // ---------------- instrument compartment (gyros, programme mechanism, Tral telemetry, batteries)
  {
    const y0 = C.ins.y0 + 0.12
    add(G.gyro, 'Instrument deck', new T.CylinderGeometry(1.25, 1.25, 0.03, 64), M.grey, [0, y0, 0])
    add(G.gyro, 'Upper bulkhead', new T.CylinderGeometry(coreR(R7.CORE - 0.035) - 0.006, coreR(R7.CORE - 0.065) - 0.006, 0.03, 64), M.grey, [0, R7.CORE - 0.05, 0])
    const bx = (name, s, at, mat = M.green) => add(G.gyro, name, new T.BoxGeometry(...s), mat, at)
    for (const [name, x, z] of [['Gyro horizon (pitch)', 0.45, 0.35], ['Gyro vertical (yaw, roll)', -0.45, 0.35]]) {
      bx(name + ' case', [0.34, 0.34, 0.34], [x, y0 + 0.2, z], M.grey)
      add(G.gyro, name + ' rotor housing', new T.SphereGeometry(0.15, 24, 16), M.bright, [x, y0 + 0.45, z])
    }
    bx('Programme mechanism (pitch program)', [0.5, 0.36, 0.3], [0, y0 + 0.2, -0.55])
    bx('Lateral / normal acceleration pendulums', [0.24, 0.3, 0.24], [0.78, y0 + 0.17, -0.25], M.grey)
    bx('Tral telemetry transmitter', [0.44, 0.4, 0.3], [-0.75, y0 + 0.22, -0.3])
    for (let i = 0; i < 4; i++) bx('Battery', [0.3, 0.26, 0.2], [-0.25 + i * 0.25, y0 + 0.14, 0.82], M.black)
    bx('Converter', [0.3, 0.26, 0.3], [0.6, y0 + 0.15, 0.75], M.grey)
    for (const a of [30, 150, 270]) { const g = new T.Group(); g.name = 'Cable trunk run'; g.rotation.y = -a * D2R; G.gyro.add(g); tube(g, 'Cable trunk to the tail', [coreR(14) - 0.08, 1.2, 0], [coreR(23.9) - 0.08, y0, 0], 0.03, M.black) }
  }
  anchor('gyro', G.gyro, 0.45, C.ins.y0 + 0.6, 0.35)
  anchor('lox', G.lox, 0.7, 18.5, 0.4)
  anchor('belt', G.lox, 1.5, R7.BELT + 0.15, 0.25)
  anchor('ker', G.ker, 0.65, 9.5, 0.4)
  anchor('tor', G.ker, 0.55, 4.55, 0.2)

  // ======================================================================= engines: one helper for a chamber
  const engines = { core: null, so: [] }
  const chamber = (g, name, at, s, mat) => {
    // gas side: exit -> bell -> throat -> converging -> cylinder -> head; outside a little thicker
    const pts = [[s.rExit, 0], [s.rExit * 0.8, s.yThroat * 0.28], [s.rExit * 0.55, s.yThroat * 0.6], [s.rThroat * 1.25, s.yThroat * 0.9], [s.rThroat, s.yThroat], [s.rThroat * 1.3, s.yThroat + (s.yCyl - s.yThroat) * 0.4], [s.rCyl, s.yCyl], [s.rCyl, s.yHead - 0.05], [s.rCyl * 0.85, s.yHead], [0, s.yHead + 0.01]]
    const c = new T.Group(); c.name = name + ' assembly'; c.position.set(...at); g.add(c)
    add(c, name, lathe(pts.map(([r, y]) => [r + 0.012, y]), 48), M.nozzle)
    const inner = add(c, name + ', inside', lathe(pts, 48), M.nozzleIn); inner.userData.chamberInner = true
    // the bands clamp the outer wall: its radius at y, interpolated along the profile
    const rAt = (y) => { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && y1 !== y0) return r0 + (r1 - r0) * (y - y0) / (y1 - y0) } return s.rExit }
    for (const y of [s.yThroat * 0.35, s.yThroat * 0.7]) ring(c, 'Regenerative jacket band', rAt(y) + 0.012 + 0.004, 0.008, y, M.steel)
    add(c, 'Injector head', new T.CylinderGeometry(s.rCyl * 0.9, s.rCyl, 0.08, 24), M.bright, [0, s.yHead + 0.03, 0])
    return c
  }
  /** a turbopump on a frame above the chambers, centred at x (block frame); returns the rotor */
  const turbopump = (g, x, pre) => {
    const y = R7.tna.y
    const S = new T.Group(); S.name = pre + ' turbopump'; S.position.set(x, y, 0); g.add(S)
    const along = (geo) => geo.rotateZ(Math.PI / 2)
    add(S, pre + ' turbopump: 2-stage turbine', along(new T.CylinderGeometry(0.2, 0.2, 0.22, 32)), M.grey)
    add(S, pre + ' LOX pump', along(new T.CylinderGeometry(0.19, 0.21, 0.22, 32)), M.grey, [0.27, 0, 0])
    add(S, pre + ' kerosene pump', along(new T.CylinderGeometry(0.17, 0.19, 0.2, 32)), M.grey, [-0.26, 0, 0])
    add(S, pre + ' H2O2 / LN2 pumps (geared shaft, 18,100 rpm)', along(new T.CylinderGeometry(0.08, 0.08, 0.16, 20)), M.bright, [-0.47, 0.08, 0])
    const rotor = new T.Group(); rotor.name = pre + ' turbopump rotor'; S.add(rotor)
    const blades = []
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; blades.push(new T.BoxGeometry(0.03, 0.06, 0.04).rotateX(a + 0.4).translate(0, Math.cos(a) * 0.21, Math.sin(a) * 0.21)) }
    add(rotor, pre + ' turbine buckets', mergeGeometries(blades), M.bright)
    add(rotor, pre + ' shaft', along(new T.CylinderGeometry(0.03, 0.03, 0.85, 12)), M.bright)
    add(S, pre + ' gas generator (H2O2 on a catalyst)', new T.CylinderGeometry(0.09, 0.09, 0.36, 20), M.copper, [0.05, 0.3, 0.22])
    // the turbine exhaust duct to its own small nozzle at the base (450 m/s, ~7 kN)
    pipe(g, pre + ' turbine exhaust duct', [[x, y - 0.18, -0.1], [x + 0.05, y - 0.8, -0.32], [x + 0.06, 0.6, -0.5], [x + 0.06, 0.1, -0.58]], 0.06, M.steel)
    add(g, pre + ' turbine exhaust nozzle', new T.CylinderGeometry(0.06, 0.11, 0.18, 20), M.nozzle, [x + 0.06, 0.04, -0.58])
    // engine frame: a ring under the pump on struts to the chamber heads
    return rotor
  }
  // ---------------- RD-108 (core): 4 main chambers on a square, 4 verniers between the strap-ons
  {
    const g = G.eng
    const mains = []
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mains.push(chamber(g, 'RD-108 main chamber', [R7.mainOff * sx, 0, R7.mainOff * sz], R7.main))
    const verns = []
    for (let i = 0; i < 4; i++) {
      const a = (45 + i * 90) * D2R
      const hg = new T.Group(); hg.position.set(Math.cos(a) * R7.coreVern, 0.7, Math.sin(a) * R7.coreVern); hg.rotation.y = -a; g.add(hg)
      // the vernier swings about a radial axis (local x): it steers sideways, in the tangential plane
      hg.name = 'RD-108 vernier mount'
      const sw = new T.Group(); hg.add(sw)
      markPivot(sw, `core_vernier_${i + 1}_gimbal`, null, [1, 0, 0]); sw.name = 'RD-108 vernier gimbal'
      chamber(sw, 'RD-108 vernier chamber (±45°)', [0, -0.7, 0], R7.vern)
      add(sw, 'Vernier gimbal trunnion', new T.CylinderGeometry(0.05, 0.05, 0.34, 12).rotateZ(Math.PI / 2), M.bright, [0, 0.0, 0])
      add(hg, 'Vernier fairing', new T.CylinderGeometry(0.2, 0.24, 0.9, 20, 1, true, Math.PI * 0.5, Math.PI), M.paint, [-0.05, 0.45, 0])
      verns.push(sw)
    }
    const rotor = turbopump(g, 0, 'RD-108')
    ring(g, 'RD-108 frame ring', 0.62, 0.035, 1.9, M.steel)
    for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * D2R; tube(g, 'RD-108 frame strut', [Math.cos(a) * 0.62, 1.9, Math.sin(a) * 0.62], [Math.cos(a) * 0.95, C.tor.y0 - 0.1, Math.sin(a) * 0.95], 0.025, M.steel, 8) }
    for (const c of mains) pipe(g, 'RD-108 propellant manifold', [[c.position.x, R7.main.yHead + 0.06, c.position.z], [c.position.x * 0.5, R7.tna.y - 0.25, c.position.z * 0.5], [0, R7.tna.y - 0.18, 0]], 0.045, M.alu)
    engines.core = { mains, verns, rotor }
  }
  anchor('eng', G.eng, 0.42, 1.1, 0.42)
  anchor('tna', G.eng, 0.0, R7.tna.y + 0.2, 0.25)
  anchor('cvern', G.eng, Math.cos(45 * D2R) * R7.coreVern, 0.3, Math.sin(45 * D2R) * R7.coreVern)

  // ======================================================================= the four strap-ons
  const S = R7.so
  const boosters = []
  const soTanks = { lox: [], ker: [] }
  for (let b = 0; b < 4; b++) {
    const az = b * 90
    const yaw = new T.Group(); yaw.name = `Strap-on ${['B', 'V', 'G', 'D'][b]}`; yaw.rotation.y = -az * D2R; G.side.add(yaw)
    // the pivot sits at the ball head: separation turns the block about it, then lets go
    const pivot = new T.Group(); pivot.name = 'Strap-on ball-head pivot'; pivot.position.set(R7.ball.r, R7.ball.y, 0); yaw.add(pivot)
    markPivot(pivot, `strapon_${['B', 'V', 'G', 'D'][b]}_ball_head`)
    const body = new T.Group(); body.name = 'Strap-on body'; body.position.set(-R7.ball.r, -R7.ball.y, 0); pivot.add(body)
    const c = soC
    const sl = (pts, seg = SEG) => shear(lathe(pts, seg), c)
    // skin
    const pts = []
    for (const [a, b, mat, name] of [
      [S.tail, S.tor.y0, M.paintTail ?? M.paint, 'Strap-on skin: tail section'],
      [S.tor.y0, S.ker.y0, M.paintBay ?? M.paint, 'Strap-on skin: H2O2 / LN2 bay'],
      [S.ker.y0, S.ker.y1, M.paintTank ?? M.paint, 'Strap-on skin: kerosene tank'],
      [S.ker.y1, S.lox.y0, M.paintBay ?? M.paint, 'Strap-on skin: intertank'],
      [S.lox.y0, S.lox.y1, M.paintTank ?? M.paint, 'Strap-on skin: LOX tank'],
      [S.lox.y1, S.tip, M.paintBay ?? M.paint, 'Strap-on skin: nose cone'],
    ]) {
      const ys = range(a, b, Math.max(4, Math.ceil((b - a) / (a >= 14 ? 0.12 : 0.25))))
      if (14.5 > a && 14.5 < b) { ys.push(14.5); ys.sort((p, q) => p - q) }
      const zp = ys.map(y => [soR(y), y])
      add(body, name, sl(zp), mat)
      pts.push(...(pts.length ? zp.slice(1) : zp))
    }
    markCutaway(add(body, 'Strap-on skin, inside', sl(pts.map(([r, y]) => [r - 0.004, y])), M.paintIn))
    if (frostOn) frostBands(body, S.lox.y0 + 0.06, S.lox.y1 - 0.06, soR, (p) => sl(p))
    add(body, 'Strap-on tail (heat-resistant steel)', sl([[1.3, S.tail - 0.06], [1.345, S.tail - 0.06], [1.345, S.tail + 0.05], [1.34, S.tail + 0.08]], 96), M.hot)
    for (const y of [S.tor.y1, S.ker.y1, S.lox.y0, S.lox.y1, 2.75, 3.55]) add(body, 'Strap-on joint ring', sl([[soR(y) + 0.002, y - 0.02], [soR(y) + 0.009, y - 0.01], [soR(y) + 0.009, y + 0.01], [soR(y) + 0.002, y + 0.02]], 96), M.seam)
    // nose: the steep support cone ends in the ball head; the vent nozzle on the inboard side
    add(body, 'Ball head (sharovaya opora)', new T.SphereGeometry(0.13, 24, 16), M.bright, [R7.ball.r, R7.ball.y, 0])
    tube(body, 'Ball-head strut', [c(S.tip), S.tip - 0.05, 0], [R7.ball.r + 0.05, R7.ball.y - 0.05, 0], 0.07, M.bright, 16)
    const ventY = 16.6
    const vent = add(body, 'Nose vent nozzle (LOX-tank gas pushes the nose away)', new T.CylinderGeometry(0.05, 0.08, 0.12, 16).rotateZ(Math.PI / 2), M.nozzle, [c(ventY) - soR(ventY) - 0.03, ventY, 0])
    // tanks
    for (const [k, t, name, liq] of [['lox', S.lox, 'Strap-on LOX tank (27.3 t)', M.lox], ['ker', S.ker, 'Strap-on kerosene tank (11.0 t)', M.ker]]) {
      bulkheads(body, name, t.y0, t.y1, soR, 0.3, c)
      const prof = tankProfile(t.y0, t.y1, soR, 0.3)
      const m = add(body, name + ' (liquid)', sl([[0, prof[0][1] + 0.01], ...prof, [0, prof[prof.length - 1][1] - 0.01]], 96), liq)
      m.userData.profile = prof
      soTanks[k].push(m)
    }
    tube(body, 'Strap-on LOX downcomer', [c(S.lox.y0), S.lox.y0, 0], [c(S.tor.y0) - 0.05, S.tor.y0 - 0.1, 0], 0.09, M.alu, 20)
    toroids(body, S.tor, 1.34, c)
    // RD-107: 4 main chambers, 2 verniers outboard either side; the turbopump over them
    const cx = c(0.9)
    const mains = []
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) mains.push(chamber(body, 'RD-107 main chamber', [cx + R7.mainOff * sx, 0, R7.mainOff * sz], R7.main))
    const verns = []
    for (const s of [1, -1]) {
      const hg = new T.Group(); hg.position.set(cx + R7.soVern[0], 0.7, s * R7.soVern[1]); body.add(hg)
      hg.name = 'RD-107 vernier mount'
      const sw = new T.Group(); hg.add(sw)
      markPivot(sw, `strapon_${['B', 'V', 'G', 'D'][b]}_vernier_${s > 0 ? 'L' : 'R'}_gimbal`, null, [0, 0, 1]); sw.name = 'RD-107 vernier gimbal'
      chamber(sw, 'RD-107 vernier chamber (±45°)', [0, -0.7, 0], R7.vern)
      add(sw, 'Vernier gimbal trunnion', new T.CylinderGeometry(0.05, 0.05, 0.34, 12).rotateX(Math.PI / 2), M.bright)
      add(hg, 'Vernier fairing', new T.CylinderGeometry(0.22, 0.26, 1.1, 20, 1, true), M.paint, [0.05, 0.55, 0])
      verns.push(sw)
    }
    const rotor = turbopump(body, cx, 'RD-107')
    ring(body, 'RD-107 frame ring', 0.62, 0.035, 1.9, M.steel, cx)
    for (const m of mains) { const d = Math.hypot(m.position.x - cx, m.position.z); tube(body, 'RD-107 frame strut', [cx + (m.position.x - cx) / d * 0.62, 1.9, m.position.z / d * 0.62], [m.position.x, R7.main.yHead + 0.05, m.position.z], 0.03, M.steel, 8) }
    for (const m of mains) pipe(body, 'RD-107 propellant manifold', [[m.position.x, R7.main.yHead + 0.06, m.position.z], [(m.position.x + cx) / 2, R7.tna.y - 0.25, m.position.z * 0.5], [cx, R7.tna.y - 0.18, 0]], 0.045, M.alu)
    // the triangular air rudder on the outboard side, hinged on a radial axis
    const rd = R7.rudder
    const rg = new T.Group(); rg.name = 'Air rudder hinge'; rg.position.set(cx + 1.34, (rd.y0 + rd.y1) * 0.4, 0); body.add(rg)
    markPivot(rg, `strapon_${['B', 'V', 'G', 'D'][b]}_air_rudder`)
    const tri = new T.Shape([new T.Vector2(0, rd.y0), new T.Vector2(rd.span, rd.y0), new T.Vector2(rd.span, rd.y0 + 0.25), new T.Vector2(0, rd.y1)].map(v => new T.Vector2(v.x, v.y - (rd.y0 + rd.y1) * 0.4)))
    add(rg, 'Air rudder (electric drive)', new T.ExtrudeGeometry(tri, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 }).translate(0, 0, -0.03), M.paint)
    { const x0 = c(1.4) + soR(1.4) - 0.03, x1 = cx + 1.345; add(body, 'Rudder drive', new T.BoxGeometry(x1 - x0, 0.3, 0.2), M.grey, [(x0 + x1) / 2, 1.4, 0]) }
    // the lower tie to the core (pyro-locks) on the inboard side
    tube(body, 'Lower tie rod with pyro-lock', [c(3.5) - soR(3.5) + 0.02, 3.5, 0], [coreR(3.5) + 0.01, 3.5, 0], 0.05, M.steel, 12)
    add(body, 'Pyro-lock', new T.CylinderGeometry(0.07, 0.07, 0.14, 12).rotateZ(Math.PI / 2), M.copper, [(c(3.5) - soR(3.5) + coreR(3.5)) / 2, 3.5, 0])
    const a = {}
    const an = (k, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_so_${k}`; o.position.set(x, y, z); body.add(o); a[k] = o }
    an('lox', c(12) - 0.2, 12, 0.35); an('ker', c(6.4) - 0.1, 6.4, 0.4); an('ball', R7.ball.r, R7.ball.y, 0.1); an('vent', c(ventY) - soR(ventY) - 0.03, ventY, 0.06)
    an('eng', cx + 0.42, 0.9, 0.42); an('vern', cx + R7.soVern[0], 0.25, R7.soVern[1]); an('rudder', cx + 1.34 + 0.8, 1.0, 0.05); an('tna', cx, R7.tna.y + 0.2, 0.25); an('tie', (c(3.5) - soR(3.5) + coreR(3.5)) / 2, 3.5, 0.1)
    boosters.push({ yaw, pivot, body, verns, rotor, rudder: rg, vent, anchors: a, cx, mains })
  }
  tanks.soLox = { liquid: soTanks.lox, spec: S.lox }
  tanks.soKer = { liquid: soTanks.ker, spec: S.ker }
  for (const k of ['lox', 'ker', 'ball', 'vent', 'eng', 'vern', 'rudder', 'tna', 'tie']) anchors['so_' + k] = boosters[0].anchors[k]

  // ======================================================================= the nose: adapter (antennas inside) + cap, PS-1
  // (opts.top === 'none': the 8K72K Vostok-K, whose upper stack scripts/crafts/vostok-k.mjs builds on the core top)
  const N = R7.nose
  if (opts.top === 'none') {
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
    nameGroups(root)
    return { root, groups: G, boosters, engines, tanks, anchors, cap: null, ps: null }
  }
  {
    const pts = range(N.y0, N.split, 32).map(y => [coreR(y), y])
    add(G.nose, 'Nose adapter (perekhodnoy otsek)', lathe(pts), M.noseSkin)
    markCutaway(add(G.nose, 'Nose adapter, inside', lathe(pts.map(([r, y]) => [r - 0.004, y])), M.paintIn))
    add(G.nose, 'Separation fitting (PS-1 seat)', new T.CylinderGeometry(0.1, 0.16, 0.12, 24), M.bright, [0, R7.psY - 0.29 - 0.06, 0])
    add(G.nose, 'Separation spring', new T.CylinderGeometry(0.05, 0.05, 0.22, 12), M.copper, [0, R7.psY - 0.29 - 0.17, 0])
    for (let i = 0; i < 8; i++) { const a = (i * 45 + 22.5) * D2R, y = 26.9; add(G.nose, 'Antenna latch', new T.BoxGeometry(0.05, 0.08, 0.05), M.dark ?? M.black, [Math.cos(a) * (coreR(y) - 0.06), y, Math.sin(a) * (coreR(y) - 0.06)]) }
  }
  const cap = new T.Group(); cap.name = 'Protective cap'; G.nose.add(cap)
  // the cap leaves first (split at its joint ring), then PS-1 springs off its seat
  markPivot(cap, 'nose_cap_separation', [0, N.split, 0], [0, 1, 0])
  {
    const pts = range(N.split, N.tip, 24).map(y => [coreR(y), y])
    add(cap, 'Protective cap (0.80 m)', lathe(pts, 96), M.noseSkin)
    markCutaway(add(cap, 'Protective cap, inside', lathe(pts.map(([r, y]) => [r - 0.004, y]), 96), M.paintIn))
    add(cap, 'Cap joint ring', lathe([[N.rSplit + 0.002, N.split - 0.02], [N.rSplit + 0.008, N.split], [N.rSplit + 0.002, N.split + 0.02]], 96), M.seam)
  }
  const ps = buildSputnik({ mat: opts.psMat ?? SPUTNIK_MAT() })
  ps.root.position.set(0, R7.psY, 0)
  ps.fold(1)
  G.ps.add(ps.root)
  markPivot(G.ps, 'ps1_separation', [0, R7.psY - 0.29, 0], [0, 1, 0])
  anchor('ps', G.ps, 0.2, R7.psY + 0.12, 0.1)
  anchor('cap', G.nose, 0.2, N.split + 0.35, 0.1)
  anchor('adapter', G.nose, 0.7, 27.0, 0.3)

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  nameGroups(root)
  finish(root, opts.finish)
  softenFrost(M)
  return { root, groups: G, boosters, engines, tanks, anchors, cap, ps }
}
