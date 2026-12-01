// V-2 (A-4), outside and in, shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Metres; +y up the vehicle axis, y = 0 at the tail base plane (nozzle exit), nose tip at y = 14.036. Fins at
// azimuths 0/90/180/270 deg about +y, fin I along +x (the pitch plane is x-y). The outer lines are a port of
// lib3d/craft/v2.py (same numbers: REFERENCES.md section 2); the internal layout comes from
// teardown/v2-shared/FACTS.md (stations, tank sizes, the 18-cup chamber, the horizontal-shaft turbopump).
// buildV2() returns named groups so the teardown page can cut, ghost and pose them; nothing here moves by itself.
import * as T from 'three'
import { finish, fibreTex, paintPanelTex, markPivot, markCutaway } from './finish.mjs'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V2 = {
  L: 14.036, R: 0.8255, RBASE: 0.559, // overall length, body radius, tail base ring (3 ft 8 in, Perring Fig. 21)
  OGIVE: 5.2, // the nose ogive runs back into the tank section (1.44 m at the instrument joint, full only at ~s 5.2)
  TAIL: 4.396, MID: 10.616, INS: 12.026, // section joints (tail/mid, mid/instrument, instrument/warhead)
  FIN_ROOT: 3.935, FIN_TIP_R: 1.782,
  // internals [FACTS.md]: tank stations are the tank shells' ends (domes included)
  alc: { y0: 7.59, y1: 10.56, r: 0.7875 }, // B-Stoff tank, forward, tapered with the nose
  lox: { y0: 4.44, y1: 7.42, r: 0.7365 }, // A-Stoff tank, aft; the alcohol duct (0.16 m) runs down its axis
  pump: { y: 3.09 }, // turbopump shaft height (shaft across the vehicle, along z)
  // gas side: exit 0.735, throat 0.402, chamber 0.948; outside 1.092 wide, 1.905 tall from the exit to the cup tops
  chamber: { yExit: 0.36, yThroat: 0.98, rThroat: 0.201, rExit: 0.3675, rMax: 0.474, yMax: 1.5, yHead: 1.9, yTop: 2.26 },
  cups: { inner: 6, outer: 12 }, // 18 pre-chambers ("Töpfe") on the chamber head
}
const SEG = 128
const D2R = Math.PI / 180
const OGIVE = V2.L - V2.OGIVE // warhead, instrument section and the front of the tank section: one tangent ogive

/** the body's outer radius at height y */
export function radius(y) {
  if (y <= V2.TAIL) { const x = y / V2.TAIL; return V2.RBASE + (V2.R - V2.RBASE) * Math.sin(x * Math.PI / 2) ** 0.9 }
  if (y <= OGIVE) return V2.R
  const L = V2.L - OGIVE, x = V2.L - y, rho = (V2.R ** 2 + L ** 2) / (2 * V2.R)
  return Math.max(0, Math.sqrt(Math.max(rho ** 2 - (L - x) ** 2, 0)) + V2.R - rho)
}
const lathe = (pts, seg = SEG) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)

/** give every unnamed group a name from what it holds (children first) */
function nameGroups(root) {
  const all = []
  root.traverse(o => { if (!o.isMesh && !o.name) all.push(o) })
  for (const o of all.reverse()) { const m = o.children.find(c => c.name); o.name = m ? `${m.name.replace(/ \(group\)$/, '')} (group)` : 'part' }
}

/**
 * Field camouflage at a physical scale: the "gezackt" (jagged) scheme in its three colours, olive green, earth grey and
 * cream (v2rocket.com, Markings / Colors / Camouflage), multiplied over a white riveted-panel tile from paintPanelTex so
 * the seams, rivets, grime and streaks show through. Patches are 0.3-1.2 m, jagged edged, wrapped so the tile repeats.
 * opts as paintPanelTex (panelW, panelH, tileM, seed ...) plus patch (metres, mean patch radius).
 */
export function camoTex({ patch = 0.55, seed = 3, ...o } = {}) {
  const t = paintPanelTex({ base: '#ffffff', seed, ...o })
  if (!t) return t
  const c = t.image, N = c.width
  const [tw, th] = t.userData.tileM
  const cam = document.createElement('canvas'); cam.width = cam.height = N
  const g = cam.getContext('2d')
  let s0 = seed * 69621 + 17
  const r = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647)
  g.fillStyle = '#5b6340'; g.fillRect(0, 0, N, N) // olive green ground
  const blob = (col, n, k) => {
    for (let i = 0; i < n; i++) {
      const cx = r() * N, cy = r() * N, R = patch * k * (0.55 + 0.9 * r()), el = 0.6 + 0.9 * r(), rot = r() * Math.PI
      const pts = []
      const m = 30 + Math.floor(r() * 16), p1 = r() * 6.3, p2 = r() * 6.3, a1 = 0.18 + 0.2 * r(), a2 = 0.1 + 0.12 * r()
      for (let j = 0; j < m; j++) {
        // an irregular blotch (two low harmonics) with a fine, uneven zigzag edge (alternate radii)
        const a = j / m * Math.PI * 2
        const rr = R * (1 + a1 * Math.sin(2 * a + p1) + a2 * Math.sin(3 * a + p2)) * (j % 2 ? 0.84 + 0.08 * r() : 1 + 0.06 * r())
        const x = Math.cos(a) * rr * el, y = Math.sin(a) * rr / el
        pts.push([(x * Math.cos(rot) - y * Math.sin(rot)) * N / tw, (x * Math.sin(rot) + y * Math.cos(rot)) * N / th])
      }
      g.fillStyle = col
      for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) {
        g.beginPath()
        pts.forEach(([x, y], j) => (j ? g.lineTo : g.moveTo).call(g, cx + dx + x, cy + dy + y))
        g.closePath(); g.fill()
      }
    }
  }
  const area = tw * th / (patch * patch)
  blob('#7a735f', Math.round(area * 0.1), 1.0) // earth grey
  blob('#c9c0a0', Math.round(area * 0.05), 0.8) // cream
  // a little overspray noise
  for (let i = 0; i < N * 4; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 * r()})`; g.fillRect(r() * N, r() * N, 2, 2) }
  const pg = c.getContext('2d')
  pg.globalCompositeOperation = 'multiply'; pg.drawImage(cam, 0, 0); pg.globalCompositeOperation = 'source-over'
  t.needsUpdate = true
  return t
}

export const MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    // body: gezackt camouflage on 0.9 x 1.2 m sheets with rivet rows; a caller that sets its own uv0 paint.map gets the
    // plain olive drab back (buildV2 tints it), as the teardown page does
    paint: ((t) => std('V-2 camouflage paint (olive green, earth grey, cream)', t ? 0xffffff : 0x4a5236, 0.68, 0.05, { map: t, userData: { kind: 'paint' } }))(camoTex({ panelW: 0.9, panelH: 1.2, seam: 0.45, rivetPitch: 0.035, grime: 0.35, streaks: 0.3, tone: 0.03, tileM: 3.6, size: 2048, patch: 0.55, seed: 3 })),
    // fins: riveted skin over the ribs, smaller sheets, the same scheme
    fin: ((t) => std('V-2 fin paint (camouflage, riveted skin)', t ? 0xffffff : 0x4a5236, 0.68, 0.05, { map: t, userData: { kind: 'paint' } }))(camoTex({ panelW: 0.35, panelH: 0.45, seam: 0.55, rivetPitch: 0.028, grime: 0.4, streaks: 0.35, tone: 0.04, tileM: 2.4, size: 2048, patch: 0.45, seed: 9 })),
    paintIn: std('V-2 skin inside, oxide-red primer (RAL 3009)', 0x6e3a2c, 0.75, 0.1, { side: T.BackSide }),
    seam: std('V-2 joint ring', 0x1d1f1a, 0.6, 0.2),
    steel: std('V-2 mild steel', 0x55585a, 0.45, 0.75),
    bright: std('V-2 machined steel', 0x9a9c9e, 0.32, 0.85),
    alu: std('V-2 aluminium alloy tank', 0xb7bcc0, 0.42, 0.75),
    wool: ((t) => std('V-2 glass-wool insulation', t ? 0xffffff : 0xd8c58a, 0.95, 0, { map: t }))(fibreTex({ base: '#d8c58a', seed: 3, tileM: 0.4 })),
    graphite: std('V-2 graphite jet vane', 0x1b1b1c, 0.78, 0.1),
    copper: std('V-2 copper / brass fitting', 0xa8693a, 0.4, 0.8),
    black: std('V-2 black enamel equipment', 0x1c1e20, 0.55, 0.2),
    grey: std('V-2 grey equipment', 0x6d7378, 0.55, 0.35),
    amatol: std('V-2 warhead fill (amatol)', 0xc9b26a, 0.85, 0),
    wood: std('V-2 igniter wooden cross', 0x9c7444, 0.8, 0),
    alcohol: std('B-Stoff alcohol', 0x9fd0e6, 0.08, 0.0, { transparent: true, opacity: 0.82 }),
    loxLiquid: std('A-Stoff liquid oxygen', 0x8fb7ff, 0.06, 0.0, { transparent: true, opacity: 0.85 }),
    peroxide: std('T-Stoff hydrogen peroxide', 0xe8eef0, 0.08, 0.0, { transparent: true, opacity: 0.85 }),
    chamberIn: std('V-2 chamber wall, inside', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
  }
}

/** opts.mat (from MAT()), returns {root, groups, vanes[], rudders[], rotor, tanks, anchors} */
export function buildV2(opts = {}) {
  const M = opts.mat ?? MAT()
  // a caller's own uv0 paint map (the teardown page's olive weathering) is drawn over the old olive drab, fins included
  if (M.paint.map && !M.paint.map.userData?.tileM) { M.paint.color.set(0x4a5236); M.fin = M.paint }
  const finMat = M.fin ?? M.paint
  const root = new T.Group(); root.name = 'V-2 (A-4)'
  root.userData = { units: 'metres', origin: 'tail base plane on the axis', up: '+y', lengthMetres: V2.L, diameterMetres: 2 * V2.R, finSpanMetres: 2 * V2.FIN_TIP_R, illustration: 'Handbook stations; internal layout per teardown/v2-shared/FACTS.md, small plumbing approximated' }
  const G = {}
  for (const k of ['hull', 'war', 'gyro', 'alc', 'lox', 'pump', 'eng', 'vane']) { G[k] = new T.Group(); G[k].name = k; root.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const pipe = (g, name, pts, r, mat) => add(g, name, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, r, 8), mat)
  const ring = (g, name, r, t, y, mat) => add(g, name, new T.TorusGeometry(r, t, 6, 96).rotateX(Math.PI / 2), mat, [0, y, 0])
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }

  // ------------------------------------------------------------ the skin, one shell per section (each section owns its skin)
  const skin = (g, name, y0, y1, n) => {
    const pts = range(y0, y1, n).map(y => [radius(y), y])
    add(g, name, lathe(pts), M.paint)
    markCutaway(add(g, name + ' inside', lathe(pts.map(([r, y]) => [r - 0.004, y])), M.paintIn))
  }
  skin(G.hull, 'Tail section skin (Heck)', 0, V2.TAIL, 60)
  skin(G.hull, 'Centre section skin (Mittelteil)', V2.TAIL, V2.MID, 30)
  skin(G.gyro, 'Instrument section skin (Geräteraum)', V2.MID, V2.INS, 24)
  skin(G.war, 'Warhead skin (Sprengkopf)', V2.INS, V2.L - 0.06, 40)
  add(G.war, 'Nose fuze', lathe([[radius(V2.L - 0.06), V2.L - 0.06], [0.035, V2.L - 0.03], [0.02, V2.L - 0.005], [0, V2.L]], 32), M.steel)
  for (const y of [V2.TAIL, V2.MID, V2.INS]) {
    const r = radius(y)
    add(y === V2.TAIL ? G.hull : y === V2.MID ? G.gyro : G.war, 'Section joint ring', lathe([[r + 0.0015, y - 0.012], [r + 0.006, y - 0.006], [r + 0.006, y + 0.006], [r + 0.0015, y + 0.012]], 96), M.seam)
  }
  add(G.hull, 'Tail base ring', lathe([[V2.RBASE - 0.05, -0.02], [V2.RBASE + 0.012, -0.02], [V2.RBASE + 0.012, 0.06], [V2.RBASE - 0.002, 0.08]], 96), M.steel)
  // frames inside the skin: rings every ~0.6 m and stringers (the skin is 0.6-1 mm steel on a frame)
  for (const y of [0.9, 1.7, 2.5, 3.3, 3.9, 4.6, 5.3, 6.0, 6.7, 7.4, 8.1, 8.8, 9.5, 10.2]) ring(G.hull, 'Skin frame', radius(y) - 0.02, 0.012, y, M.paintIn)
  // glass wool around both tanks (between the tank and the skin)
  add(G.hull, 'Glass-wool blanket', lathe(range(V2.lox.y0 + 0.1, V2.alc.y1 - 0.25, 24).map(y => [radius(y) - 0.035, y]), 96), M.wool)

  // ------------------------------------------------------------ fins, air rudders, jet vanes
  const finPts = []
  finPts.push([radius(0) - 0.02, 0], [V2.FIN_TIP_R, 0], [V2.FIN_TIP_R, 1.4])
  for (let k = 1; k <= 16; k++) {
    const u = k / 16, y = 1.4 + (V2.FIN_ROOT - 1.4) * u
    const r = V2.FIN_TIP_R - (V2.FIN_TIP_R - radius(V2.FIN_ROOT)) * (1 - Math.cos(u * Math.PI / 2)) ** 0.7
    finPts.push([Math.max(r, radius(y) - 0.02), y])
  }
  for (const y of range(V2.FIN_ROOT, 0, 12).slice(1, -1)) finPts.push([radius(y) - 0.02, y])
  const finShape = new T.Shape(finPts.map(([r, y]) => new T.Vector2(r, y)))
  const finGeo = new T.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -0.035)
  const rudders = [], vanes = []
  for (let i = 0; i < 4; i++) {
    const az = i * 90
    const f = add(G.hull, `Fin ${['I', 'II', 'III', 'IV'][i]}`, finGeo, finMat)
    f.rotation.y = -az * D2R
    // air rudder: hinged on a radial axis at the aft outer corner of the fin [E 0.48 x 0.34]
    const piv = new T.Group(); piv.name = 'Air rudder mount'; piv.rotation.y = -az * D2R; G.vane.add(piv)
    const arm = new T.Group(); arm.name = 'Air rudder hinge'; arm.position.set(V2.FIN_TIP_R - 0.16, 0.44, 0); piv.add(arm)
    add(arm, 'Air rudder (Luftruder, 0.42 x 0.28)', new T.BoxGeometry(0.28, 0.42, 0.05).translate(0, -0.21, 0), M.paint)
    rudders.push(markPivot(arm, `air_rudder_${az}`))
    // graphite jet vane in the exhaust, on the fin's azimuth, its shaft through the base ring
    const vp = new T.Group(); vp.name = 'Jet vane mount'; vp.rotation.y = -az * D2R; G.vane.add(vp)
    // the vane block on the tail ring, its shaft radial, the graphite blade (0.35 chord x 0.20 span) in the jet
    add(vp, 'Jet-vane bearing block', new T.BoxGeometry(0.12, 0.16, 0.14), M.steel, [V2.RBASE - 0.1, 0.2, 0])
    const v = new T.Group(); v.name = 'Jet vane'; v.position.set(0.0, 0.17, 0); vp.add(v)
    // the vane turns on its radial shaft: the export puts the node's origin on the shaft, in the bearing block
    markPivot(v, `jet_vane_${az}`, [V2.RBASE - 0.13, 0.17, 0], [1, 0, 0])
    const vs = new T.Shape([new T.Vector2(0.17, 0.175), new T.Vector2(0.37, 0.175), new T.Vector2(0.37, -0.1), new T.Vector2(0.3, -0.175), new T.Vector2(0.17, -0.175)])
    add(v, 'Graphite jet vane (Strahlruder)', new T.ExtrudeGeometry(vs, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }).translate(0, 0, -0.025), M.graphite)
    add(v, 'Jet-vane shaft', new T.CylinderGeometry(0.02, 0.02, 0.18, 10).rotateZ(Math.PI / 2), M.bright, [V2.RBASE - 0.13, 0, 0])
    vanes.push(v)
    // vane servo in the tail, on the base frame
    const sv = new T.Group(); sv.name = 'Vane servo mount'; sv.rotation.y = -az * D2R; G.vane.add(sv)
    add(sv, 'Servo (Rudermaschine: vane + rudder by chain)', new T.BoxGeometry(0.16, 0.26, 0.16), M.grey, [V2.RBASE + 0.12, 0.62, 0])
    tube(sv, 'Chain drive to the vane', [V2.RBASE + 0.1, 0.5, 0], [V2.RBASE - 0.06, 0.22, 0], 0.012, M.bright)
    tube(sv, 'Chain drive to the rudder', [V2.RBASE + 0.2, 0.62, 0], [V2.FIN_TIP_R - 0.3, 0.38, 0], 0.012, M.bright)
  }
  // radio Brennschluss antennas on fins II and IV [E]
  for (const az of [90, 270]) {
    const g = new T.Group(); g.rotation.y = -az * D2R; G.hull.add(g)
    tube(g, 'Brennschluss radio antenna', [V2.FIN_TIP_R + 0.01, 0.15, 0], [V2.FIN_TIP_R + 0.01, 1.3, 0], 0.008, M.bright)
  }

  // ------------------------------------------------------------ warhead: steel case, amatol fill, fuze tube
  {
    const pts = range(V2.INS + 0.03, V2.L - 0.25, 20).map(y => [radius(y) - 0.04, y])
    add(G.war, 'Amatol charge (~738 kg)', lathe([[0, pts[0][1]], ...pts, [0, pts[pts.length - 1][1]]], 64), M.amatol)
    tube(G.war, 'Nose fuze tube', [0, V2.INS + 0.1, 0], [0, V2.L - 0.06, 0], 0.035, M.steel)
    add(G.war, 'Warhead base plate', new T.CylinderGeometry(radius(V2.INS) - 0.01, radius(V2.INS) - 0.01, 0.03, 64), M.steel, [0, V2.INS + 0.015, 0])
  }
  anchor('war', G.war, 0.55, 13.0, 0.25)

  // ------------------------------------------------------------ instrument section: platform with gyros, mixer, radio, batteries
  {
    const y0 = V2.MID + 0.12
    add(G.gyro, 'Equipment platform', new T.CylinderGeometry(radius(y0) - 0.03, radius(y0) - 0.03, 0.025, 64), M.grey, [0, y0, 0])
    const bx = (name, s, at, mat = M.black) => add(G.gyro, name, new T.BoxGeometry(...s), mat, at)
    // the two gyros: Horizont (pitch) and Vertikant (yaw + roll), as cased gimbals
    for (const [name, x, z] of [['Horizont gyro (pitch)', 0.25, 0.22], ['Vertikant gyro (yaw, roll)', -0.25, 0.22]]) {
      bx(name + ' case', [0.26, 0.26, 0.26], [x, y0 + 0.16, z], M.grey)
      add(G.gyro, name + ' rotor housing', new T.SphereGeometry(0.12, 24, 16), M.bright, [x, y0 + 0.36, z])
    }
    bx('Mischgerät (mixing amplifier)', [0.36, 0.2, 0.24], [0, y0 + 0.11, -0.3])
    bx('Brennschluss radio receiver', [0.28, 0.24, 0.2], [0.42, y0 + 0.13, -0.18])
    bx('Battery 1', [0.26, 0.18, 0.18], [-0.42, y0 + 0.1, -0.16], M.grey)
    bx('Battery 2', [0.26, 0.18, 0.18], [-0.3, y0 + 0.1, 0.4], M.grey)
    for (let i = 0; i < 3; i++) add(G.gyro, 'Nitrogen bottle', new T.CapsuleGeometry(0.05, 0.3, 4, 12).rotateZ(Math.PI / 2), M.alu, [0.1, y0 + 0.07, -0.5 + i * 0.11])
    bx('Converter (Umformer)', [0.18, 0.16, 0.18], [0.0, y0 + 0.09, 0.42], M.grey)
    for (let i = 0; i < 4; i++) {
      // the four access hatches, as panel lines on the skin
      const a = (45 + i * 90) * D2R, y = (V2.MID + V2.INS) / 2, r = radius(y) + 0.002
      const hg = new T.Group(); hg.rotation.y = -a; G.gyro.add(hg)
      add(hg, 'Access hatch', new T.BoxGeometry(0.01, 0.7, 0.5), M.seam, [r, y, 0])
    }
    // cable runs down the skin to the tail
    for (const a of [20, 200]) {
      const hg = new T.Group(); hg.rotation.y = -a * D2R; G.gyro.add(hg)
      tube(hg, 'Cable duct', [V2.R - 0.06, 0.6, 0], [V2.R - 0.06, V2.MID + 0.1, 0], 0.025, M.black)
    }
  }
  anchor('gyro', G.gyro, 0.25, V2.MID + 0.55, 0.22)

  // ------------------------------------------------------------ the tanks: aluminium, domed ends; the alcohol pipe through the LOX tank
  const tankShell = (g, name, t) => {
    const h = t.y1 - t.y0, dome = 0.38 // [E] dome height
    // the wall follows the skin 5 cm in where the nose taper reaches it (the alcohol tank's forward end)
    const wall = y => Math.min(t.r, radius(y) - 0.05)
    const pts = []
    for (const u of range(0, 1, 12)) { const y = t.y0 + dome * (1 - Math.cos(u * Math.PI / 2)); pts.push([wall(y) * Math.sin(u * Math.PI / 2), y]) }
    for (const y of range(t.y0 + dome, t.y1 - dome, 16).slice(1, -1)) pts.push([wall(y), y])
    for (const u of range(0, 1, 12)) { const y = t.y1 - dome + dome * Math.sin(u * Math.PI / 2); pts.push([wall(y) * Math.cos(u * Math.PI / 2), y]) }
    const m = add(g, name, lathe(pts, 96), M.alu)
    for (const y of range(t.y0 + dome + 0.25, t.y1 - dome - 0.25, Math.max(1, Math.round((h - 2 * dome) / 0.6)))) ring(g, name + ' weld seam', wall(y) + 0.002, 0.006, y, M.steel)
    m.userData.profile = pts
    return m
  }
  const alcTank = tankShell(G.alc, 'Alcohol tank (B-Stoff)', V2.alc)
  const loxTank = tankShell(G.lox, 'Liquid-oxygen tank (A-Stoff)', V2.lox)
  // tank support: the tanks hang in the centre section on brackets
  for (const t of [V2.alc, V2.lox]) for (let i = 0; i < 4; i++) {
    const a = (i * 90 + 45) * D2R, g = new T.Group(); g.rotation.y = -a; (t === V2.alc ? G.alc : G.lox).add(g)
    tube(g, 'Tank suspension bracket', [t.r, (t.y0 + t.y1) / 2 + 0.6, 0], [V2.R - 0.04, (t.y0 + t.y1) / 2 + 0.9, 0], 0.02, M.steel)
  }
  tube(G.alc, 'Alcohol duct (0.16 m, through the LOX tank)', [0, V2.alc.y0 + 0.02, 0], [0, V2.lox.y0 - 0.05, 0], 0.08, M.alu, 20)
  pipe(G.alc, 'Alcohol feed line to the pump', [[0, V2.lox.y0 - 0.05, 0], [0, 3.95, 0], [0.12, 3.6, 0.36], [0.18, V2.pump.y + 0.02, 0.5]], 0.07, M.alu)
  pipe(G.lox, 'LOX feed line to the pump', [[0.22, V2.lox.y0 + 0.1, -0.3], [0.28, 4.0, -0.42], [0.22, 3.6, -0.5], [0.18, V2.pump.y + 0.02, -0.5]], 0.07, M.alu)
  tube(G.lox, 'LOX filler and vent', [-0.5, V2.lox.y1 - 0.1, 0], [-V2.R + 0.05, V2.lox.y1 - 0.25, 0], 0.03, M.bright)
  tube(G.alc, 'Alcohol filler', [0.5, V2.alc.y1 - 0.12, 0], [V2.R - 0.05, V2.alc.y1 - 0.28, 0], 0.03, M.bright)
  anchor('alc', G.alc, 0.5, 8.9, 0.55)
  anchor('lox', G.lox, 0.5, 5.6, 0.55)

  // ------------------------------------------------------------ the liquids (the page clips them at the level)
  const liquid = (g, name, tank, mat) => {
    const pts = tank.userData.profile.map(([r, y]) => [Math.max(0, r - 0.01), y])
    const m = add(g, name, lathe([[0, pts[0][1] + 0.01], ...pts, [0, pts[pts.length - 1][1] - 0.01]], 64), mat)
    m.userData.profile = pts
    return m
  }
  const tanks = {
    alc: { shell: alcTank, liquid: liquid(G.alc, 'Alcohol (75 % ethanol)', alcTank, M.alcohol), spec: V2.alc },
    lox: { shell: loxTank, liquid: liquid(G.lox, 'Liquid oxygen', loxTank, M.loxLiquid), spec: V2.lox },
  }

  // ------------------------------------------------------------ the propulsion bay: turbopump, steam generator, T/Z tanks, air bottles
  const rotor = new T.Group(); rotor.name = 'Turbine rotor'
  {
    const y = V2.pump.y
    // shaft along z: alcohol pump (+z), turbine in the middle, LOX pump (-z)
    const S = new T.Group(); S.position.set(0.18, y, 0); G.pump.add(S)
    const along = (geo) => geo.rotateX(Math.PI / 2)
    add(S, 'Turbine casing', along(lathe([[0, -0.12], [0.24, -0.12], [0.275, -0.06], [0.275, 0.06], [0.24, 0.12], [0, 0.12]], 48)), M.grey)
    add(S, 'Alcohol pump volute', along(new T.CylinderGeometry(0.22, 0.24, 0.24, 40)), M.grey, [0, 0, 0.3])
    add(S, 'LOX pump volute', along(new T.CylinderGeometry(0.22, 0.24, 0.24, 40)), M.grey, [0, 0, -0.3])
    add(S, 'Pump inlet (alcohol)', along(new T.CylinderGeometry(0.08, 0.1, 0.06, 24)), M.bright, [0, 0, 0.45])
    add(S, 'Pump inlet (LOX)', along(new T.CylinderGeometry(0.08, 0.1, 0.06, 24)), M.bright, [0, 0, -0.45])
    // the turbine wheel, seen when the casing is cut: a disc with buckets
    rotor.position.set(0, 0, 0); S.add(rotor)
    add(rotor, 'Turbine wheel', along(new T.CylinderGeometry(0.24, 0.24, 0.04, 48)), M.bright)
    const blades = []
    for (let i = 0; i < 36; i++) { const a = i * 10 * D2R; blades.push(new T.BoxGeometry(0.03, 0.05, 0.06).rotateZ(a + 0.4).translate(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0)) }
    add(rotor, 'Turbine buckets', mergeGeometries(blades), M.bright)
    add(rotor, 'Shaft', along(new T.CylinderGeometry(0.035, 0.035, 0.9, 16)), M.bright)
    for (const z of [0.3, -0.3]) for (let i = 0; i < 6; i++) {
      const a = i * 60 * D2R
      add(rotor, 'Pump impeller vane', new T.BoxGeometry(0.16, 0.02, 0.12).rotateZ(a).translate(Math.cos(a) * 0.09, Math.sin(a) * 0.09, z), M.copper)
    }
    // pump outlets down to the chamber head
    pipe(G.pump, 'Alcohol main line to the cooling jacket', [[0.18, y - 0.2, 0.3], [0.45, 2.4, 0.3], [0.52, 1.0, 0.3], [0.5, 0.42, 0.26]], 0.06, M.alu)
    pipe(G.pump, 'LOX main line to the head', [[0.18, y - 0.2, -0.3], [0.1, 2.6, -0.2], [0.0, V2.chamber.yTop + 0.05, -0.05]], 0.06, M.alu)
    // steam generator (H2O2 decomposed by permanganate), exhaust duct out of the tail
    add(G.pump, 'Steam generator', new T.CylinderGeometry(0.11, 0.11, 0.42, 24), M.copper, [-0.25, y + 0.05, 0.1])
    pipe(G.pump, 'Steam line to the turbine', [[-0.25, y + 0.2, 0.1], [-0.05, y + 0.32, 0.08], [0.18, y + 0.32, 0.0], [0.18, y + 0.22, 0.0]], 0.04, M.copper)
    pipe(G.pump, 'Turbine exhaust', [[0.45, y, 0], [0.56, y - 0.5, -0.1], [0.5, 1.0, -0.35], [0.42, 0.1, -0.3]], 0.05, M.steel)
  }
  // T-Stoff tank (the larger) and Z-Stoff tank beside the pump; 7 compressed-air bottles in a ring
  // the H2O2 tank: an ellipsoid ~0.65 m across over the pump, the Z-Stoff tank beside it
  const tTank = add(G.pump, 'T-Stoff tank (H2O2, 175 kg)', new T.SphereGeometry(0.325, 32, 20).scale(1, 0.78, 1), M.alu, [-0.22, 3.88, -0.18])
  add(G.pump, 'Z-Stoff tank (permanganate, 13 kg)', new T.CapsuleGeometry(0.1, 0.22, 6, 20), M.alu, [-0.5, 3.55, 0.34])
  pipe(G.pump, 'T-Stoff line', [[-0.22, 3.62, -0.18], [-0.26, 3.45, 0.0], [-0.25, y0p(), 0.1]], 0.022, M.bright)
  pipe(G.pump, 'Z-Stoff line', [[-0.5, 3.4, 0.34], [-0.38, 3.3, 0.22], [-0.25, y0p(), 0.1]], 0.018, M.bright)
  // 7 air bottles (7 L, 200 bar) in a cluster on the thrust frame
  for (const y of [3.5, 3.72]) add(G.pump, 'Air bottle strap', new T.TorusGeometry(0.625, 0.012, 6, 48, 120 * D2R).rotateX(Math.PI / 2).rotateY(-150 * D2R), M.grey, [0, y, 0])
  for (let i = 0; i < 7; i++) {
    const a = (150 + i * 20) * D2R
    add(G.pump, 'Compressed-air bottle (7 L, 200 bar)', new T.CapsuleGeometry(0.07, 0.36, 6, 16), M.grey, [Math.cos(a) * 0.56, 3.55 + (i % 2) * 0.12, Math.sin(a) * 0.56])
  }
  function y0p() { return V2.pump.y + 0.25 }
  anchor('pump', G.pump, 0.18, V2.pump.y + 0.32, 0.35)
  anchor('ttank', G.pump, -0.22, 4.05, -0.18)

  // ------------------------------------------------------------ thrust frame and the combustion chamber with 18 cups
  {
    const c = V2.chamber
    // thrust frame: a truss from the tail/centre joint ring down to the chamber head
    for (let i = 0; i < 8; i++) {
      const a = (i * 45 + 22.5) * D2R
      // a W truss: each top node runs to the two head nodes either side of it
      tube(G.eng, 'Thrust frame strut', [Math.cos(a) * 0.7, V2.TAIL - 0.05, Math.sin(a) * 0.7], [Math.cos(a + 22.5 * D2R) * 0.5, 2.09, Math.sin(a + 22.5 * D2R) * 0.5], 0.028, M.steel, 8)
      tube(G.eng, 'Thrust frame strut', [Math.cos(a) * 0.7, V2.TAIL - 0.05, Math.sin(a) * 0.7], [Math.cos(a - 22.5 * D2R) * 0.5, 2.09, Math.sin(a - 22.5 * D2R) * 0.5], 0.028, M.steel, 8)
    }
    ring(G.eng, 'Thrust frame ring (head)', 0.5, 0.03, 2.09, M.steel)
    ring(G.eng, 'Thrust frame ring (top)', 0.7, 0.035, V2.TAIL - 0.05, M.steel)
    // the chamber: pear-shaped, double wall (the alcohol runs in the jacket from the exit up to the head)
    const prof = [[c.rExit, c.yExit], [0.33, 0.55], [0.26, 0.82], [c.rThroat, c.yThroat], [0.26, 1.1], [0.4, 1.3], [c.rMax, c.yMax], [0.47, 1.64], [0.44, 1.74], [0.36, 1.83], [0.22, c.yHead], [0, c.yHead + 0.02]]
    // the jacket: up to 1.092 m outside at the chamber
    add(G.eng, 'Combustion chamber and nozzle (outer jacket)', lathe(prof.map(([r, y]) => [r + (y > 1.2 && y < 1.8 ? 0.072 : 0.03), y]), 96), M.steel)
    const inner = add(G.eng, 'Chamber wall, inside', lathe(prof, 96), M.chamberIn)
    inner.userData.chamberInner = true
    // 4 film-cooling manifold rings and 6 alcohol inlet pipes near the exit
    for (const [y, r] of [[0.78, 0.31], [1.02, 0.25], [1.25, 0.43], [1.5, 0.55]]) ring(G.eng, 'Film-cooling manifold', r, 0.016, y, M.bright)
    for (let i = 0; i < 6; i++) { const a = (i * 60 + 30) * D2R; tube(G.eng, 'Alcohol inlet pipe', [Math.cos(a) * 0.41, 0.5, Math.sin(a) * 0.41], [Math.cos(a) * 0.52, 0.32, Math.sin(a) * 0.52], 0.03, M.alu) }
    // 18 cups on the head: 6 inner, 12 outer, each with its LOX injector cap on top
    const cups = []
    const cup = (r, a, h) => {
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = c.yHead - 0.08 - r * 0.42
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(Math.sin(a) * r * 0.55, 0, -Math.cos(a) * r * 0.55); G.eng.add(g)
      add(g, 'Pre-chamber cup (Brennkopf)', lathe([[0.075, 0], [0.085, 0.06], [0.085, h], [0.06, h + 0.04], [0, h + 0.045]], 24), M.steel)
      add(g, 'LOX injector head', new T.CylinderGeometry(0.035, 0.05, 0.06, 16), M.copper, [0, h + 0.07, 0])
      cups.push(g)
    }
    // the cups' injector heads reach c.yTop (2.26)
    for (let i = 0; i < V2.cups.inner; i++) cup(0.13, (i / V2.cups.inner) * 2 * Math.PI, c.yTop - (c.yHead - 0.08 - 0.13 * 0.42) - 0.1)
    for (let i = 0; i < V2.cups.outer; i++) cup(0.31, ((i + 0.5) / V2.cups.outer) * 2 * Math.PI, c.yTop - (c.yHead - 0.08 - 0.31 * 0.42) - 0.2)
    // LOX manifold ring over the outer cups, fed by the LOX line
    ring(G.eng, 'LOX manifold', 0.24, 0.035, c.yTop - 0.02, M.alu)
    ring(G.eng, 'Alcohol inlet manifold (nozzle exit)', 0.52, 0.035, 0.32, M.alu)
    add(G.eng, 'Main alcohol valve', new T.CylinderGeometry(0.07, 0.07, 0.18, 20), M.copper, [0.4, 0.9, 0.3])
    add(G.eng, 'Main LOX valve', new T.CylinderGeometry(0.07, 0.07, 0.18, 20), M.copper, [0.0, c.yTop + 0.12, -0.08])
  }
  anchor('eng', G.eng, 0.5, 1.5, 0.1)
  anchor('cups', G.eng, 0.31, V2.chamber.yTop - 0.1, 0.1)
  anchor('vane', G.vane, 0.3, 0.1, 0)
  anchor('rudder', G.vane, V2.FIN_TIP_R - 0.15, 0.3, 0.05)
  anchor('fin', G.hull, 1.4, 1.6, 0)

  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  nameGroups(root)
  finish(root, opts.finish)
  return { root, groups: G, vanes, rudders, rotor, tanks, anchors, tTank }
}
