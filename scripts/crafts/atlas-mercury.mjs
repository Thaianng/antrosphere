// Mercury-Atlas launch vehicle (Atlas LV-3B, vehicle 109-D for Friendship 7, 20 Feb 1962) with the Mercury spacecraft
// on top, shared by Antrosphere and the teardown page (browser-safe: three.js only). Metres; +y up, y = 0 at the booster
// nozzle exits. Numbers: teardown/mercury-shared/FACTS.md sections 3 and 6.
//  - the "balloon" tank: stainless steel 0.38-1.22 mm thick, held round by its own pressure; LOX on top, RP-1 below, one
//    intermediate bulkhead bulging up into the LOX; a 10 ft (3.05 m) cylinder 12.25 m long under a 10 deg cone that
//    narrows to 70 in at the adapter [S SP-45, lengths E from the SP-45 three-view];
//  - "1 1/2 stages": the booster section (skirt, two nacelle fairings 16 ft across, two LR89 booster engines in the
//    booster plane, here +-x) slides off aft on its tracks at staging; the LR105 sustainer in the middle and the two
//    LR101 verniers (on +-z, 90 deg from the boosters) stay with the tank and burn to orbit [S];
//  - two equipment pods in the booster plane (a long one on +x beside the cable raceway and LOX duct, a stub on -x) [S/E];
//  - the adapter flaring from 70 in to the capsule's 74.5 in clamp ring over 4 ft 3 in [S].
// Finish: bare stainless, no paint; frost on the LOX tank on the pad (materials.frost fades it) [E]. No lettering: none
// is sourced for 109-D [?]. buildAtlasMercury() returns named groups; nothing moves by itself.
import * as T from 'three'
import { finish } from './finish.mjs'
import { buildMercury, MC, MERCURY_MAT } from './mercury.mjs'

export const AT = {
  r: 1.525, // 10 ft
  ring: 4.69, // thrust ring (bottom of the cylinder) above the nozzle exits [E]
  cyl1: 16.94, // top of the 10-ft cylinder = ring + 12.25 [E]
  top: 20.52, // cone top / adapter joint: 67 ft 4 in [S]
  rTop: 0.89, // 70 in [S]
  bulk: 9.02, // intermediate bulkhead equator (11.5 m below the joint) [E]
  bulkRise: 1.0, // [?]
  skirt: 1.03, // booster skirt bottom (3.66 m below the ring) [E]
  flare: 2.25, // nacelles reach the full 16 ft here [E]
  nac: { x: 1.59, r: 0.85 }, // nacelle axis and radius: outer edge 2.44 m (16 ft span) [S/E]
  boost: { x: 1.48, rExit: 0.53, len: 1.7 }, // LR89: chambers 2.96 m apart, exit 42 in [E/D]
  sus: { rExit: 0.57, yExit: 0.3, len: 2.1 }, // LR105: exit 45 in [D]
  vern: { z: 1.6, y: 4.55 }, // LR101 on +-z at the thrust ring [S]
  adapter: [20.52, 21.82], // 70 in -> 74.5 in clamp ring over 1.30 m [S]
  sc: 21.82 - 0.658, // spacecraft y = 0 (retropack aft face): the clamp ring is 0.658 m above it
  podLong: [4.69, 11.8], // +x [E]
  podStub: [4.69, 8.3], // -x [E]
}
AT.H = AT.sc + MC.yTip // 29.07 (29.06 [S])
export const atlasR = (y) => {
  if (y < AT.ring) return AT.r
  if (y < AT.cyl1) return AT.r
  if (y < AT.top) return AT.r + (AT.rTop - AT.r) * (y - AT.cyl1) / (AT.top - AT.cyl1)
  return AT.rTop + (MC.rMax + 0.01 - AT.rTop) * Math.min(1, (y - AT.adapter[0]) / (AT.adapter[1] - AT.adapter[0]))
}

function canvasTex(w, h, draw, srgb = true) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

export const ATLAS_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // bare stainless: circumferential welds every ~1 m, faint vertical seams, a slight quilting of the thin skin
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const steel = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#c9ccce'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,64,70'},${0.03 + 0.05 * rnd()})`; g.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 60, 30 + rnd() * 160) }
    g.fillStyle = 'rgba(70,72,76,.35)'
    for (let j = 0; j < 12; j++) g.fillRect(0, (j / 12) * h, w, 3)
    g.fillStyle = 'rgba(70,72,76,.18)'
    for (let j = 0; j < 8; j++) g.fillRect((j / 8) * w, 0, 2, h)
  })
  const frost = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#eef3f6'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < 0.6 ? '255,255,255' : '170,185,198'},${0.15 + 0.3 * rnd()})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 6, 0, 7); g.fill() }
  })
  return {
    steel: std('Atlas stainless skin', 0xffffff, 0.32, 0.85, { map: steel, envMapIntensity: 0.6 }),
    frost: std('LOX frost', 0xffffff, 0.9, 0.0, { map: frost, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    fairing: std('Booster fairing (stainless)', 0xd3d6d8, 0.38, 0.8, { envMapIntensity: 0.6 }),
    pod: std('Equipment pod', 0xbfc3c5, 0.4, 0.75),
    shield: std('Booster heat shield (aft)', 0x6c6a66, 0.75, 0.3),
    adapter: std('Spacecraft adapter', 0xd0d3d4, 0.4, 0.6),
    inside: std('Tank inside', 0x9ea3a6, 0.5, 0.6, { side: T.BackSide }),
    dome: std('Bulkhead', 0xb5babd, 0.4, 0.7, { side: T.DoubleSide }),
    rp1: std('RP-1 (kerosene)', 0xd9c48a, 0.15, 0.0, { transparent: true, opacity: 0.55 }),
    lox: std('Liquid oxygen', 0x8fb5e6, 0.12, 0.0, { transparent: true, opacity: 0.6 }),
    engine: std('Engine', 0x2f3033, 0.45, 0.75),
    nozzleIn: std('Nozzle (inside)', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    pipe: std('Line', 0x9aa0a4, 0.35, 0.85),
    helium: std('Helium bottle (titanium)', 0x8d8f92, 0.35, 0.8),
    box: std('Guidance / telemetry equipment', 0x5d665c, 0.6, 0.3),
  }
}

/** opts: {mat, capsuleMat}; returns {root, groups, mercury, capsule, levels, anchors, booster, frost} */
export function buildAtlasMercury(opts = {}) {
  const M = opts.mat ?? ATLAS_MAT()
  const root = new T.Group(); root.name = 'Atlas LV-3B 109-D + Friendship 7'
  root.userData = { units: 'metres', origin: 'booster nozzle exits on the axis', up: '+y', heightMetres: AT.H, illustration: 'diameter, height, adapter [S]; section lengths, nacelles, pods [E] from the SP-45 three-view' }
  const G = {}
  const grp = (k, name, parent = root) => { const g = new T.Group(); g.name = name; parent.add(g); G[k] = g; return g }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 8) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const R = AT.r
  /** a bell nozzle + chamber, exit at y0, pointing down */
  const engine = (g, name, x, z, y0, rE, len, rT) => {
    const yt = y0 + len
    add(g, `${name} nozzle`, lathe([[rE, y0], [rE * 0.82, y0 + len * 0.35], [rT * 1.6, y0 + len * 0.8], [rT, yt], [rT * 1.5, yt + 0.12], [rT * 1.6, yt + 0.45], [rT * 1.1, yt + 0.6], [0, yt + 0.62]], 48), M.engine, [x, 0, z])
    add(g, `${name} nozzle inside`, lathe([[rE - 0.01, y0 + 0.01], [rE * 0.82 - 0.01, y0 + len * 0.35], [rT * 1.6 - 0.01, y0 + len * 0.8], [rT - 0.01, yt]], 40), M.nozzleIn, [x, 0, z])
    add(g, `${name} turbopump`, new T.CylinderGeometry(0.16, 0.16, 0.45, 16), M.engine, [x + 0.25 * Math.sign(x || 1), yt + 0.5, z + 0.2]).rotation.x = Math.PI / 2
    return yt
  }

  // ======================================================================= booster section (drops at staging)
  const booster = grp('booster', 'Booster section')
  add(booster, 'Booster skirt', lathe([[R, AT.skirt], [R, AT.ring]], 128), M.fairing)
  add(booster, 'Booster skirt inside', lathe([[R - 0.02, AT.skirt], [R - 0.02, AT.ring]], 64), M.inside)
  add(booster, 'Aft heat shield', new T.RingGeometry(0.75, R, 64).rotateX(Math.PI / 2), M.shield, [0, AT.skirt + 0.02, 0])
  for (const sx of [1, -1]) {
    const n = AT.nac
    // the nacelle fairing: full 0.85 m radius below AT.flare, tapering into the skin at the thrust ring
    const prof = [[n.r, AT.skirt], [n.r, AT.flare], [n.r * 0.86, AT.flare + 0.8], [n.r * 0.6, AT.flare + 1.7], [0.3, AT.ring], [0.0, AT.ring + 0.15]]
    const m = add(booster, 'Booster nacelle fairing', lathe(prof, 48), M.fairing, [sx * n.x, 0, 0])
    m.scale.z = 0.95
    add(booster, 'Nacelle base', new T.CircleGeometry(n.r, 48).rotateX(Math.PI / 2), M.shield, [sx * n.x, AT.skirt + 0.01, 0])
    engine(booster, 'LR89 booster engine', sx * AT.boost.x, 0, 0, AT.boost.rExit, AT.boost.len, 0.19)
  }
  // five titanium helium spheres ride in the booster section [S]
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.6
    add(booster, 'Helium sphere', new T.SphereGeometry(0.26, 20, 14), M.helium, [0.95 * Math.sin(a) * 0.55, AT.ring - 0.55, 0.95 * Math.cos(a)])
  }
  anchor('boosterEng', booster, AT.boost.x + 0.4, 0.5, 0.45)
  anchor('nacelle', booster, AT.nac.x + AT.nac.r, 1.8, 0)
  anchor('helium', booster, 0.3, AT.ring - 0.55, 0.95)

  // ======================================================================= sustainer + verniers (stay with the tank)
  const sustainer = grp('sustainer', 'Sustainer + verniers')
  add(sustainer, 'Thrust cone', lathe([[R - 0.03, AT.ring], [0.5, AT.ring - 1.0], [0.25, AT.ring - 1.5]], 64), M.dome)
  engine(sustainer, 'LR105 sustainer engine', 0, 0, AT.sus.yExit, AT.sus.rExit, AT.sus.len, 0.13)
  const verniers = []
  for (const sz of [1, -1]) {
    const vg = new T.Group(); vg.name = 'LR101 vernier'; vg.position.set(0, AT.vern.y, sz * AT.vern.z); sustainer.add(vg)
    add(vg, 'LR101 vernier nozzle', lathe([[0.12, -0.42], [0.08, -0.2], [0.045, -0.05], [0.07, 0.05], [0.0, 0.12]], 24), M.engine)
    add(vg, 'Vernier stub fairing', new T.BoxGeometry(0.32, 0.3, 0.2), M.fairing, [0, 0.12, -sz * 0.1])
    verniers.push(vg)
  }
  anchor('sustainer', sustainer, 0.35, AT.sus.yExit + 0.6, 0.35)
  anchor('vernier', sustainer, 0, AT.vern.y - 0.2, AT.vern.z + 0.15)

  // ======================================================================= the balloon tank, with levels
  const tank = grp('tank', 'Balloon tank')
  const skinPts = [[R, AT.ring], [R, AT.cyl1], [AT.rTop, AT.top]]
  const skin = add(tank, 'Tank skin (stainless 0.4-1.2 mm)', lathe(skinPts, 160), M.steel)
  skin.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 1) a[i] = v * 1.4 })
  add(tank, 'Tank inside', lathe(skinPts.map(([r, y]) => [r - 0.015, y]), 96), M.inside)
  const frost = add(tank, 'LOX frost', lathe([[R + 0.006, AT.bulk - 0.3], [R + 0.006, AT.cyl1], [AT.rTop + 0.006, AT.top - 0.05]], 128), M.frost)
  frost.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 6 : 4) })
  // the intermediate bulkhead, bulging up into the LOX; the forward dome with the boil-off valve
  const dome = (y, rise, r, up = 1) => lathe(Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [r * Math.sin(u * Math.PI / 2), y + up * rise * Math.cos(u * Math.PI / 2)] }), 64)
  add(tank, 'Intermediate bulkhead', dome(AT.bulk, AT.bulkRise, R - 0.02), M.dome)
  add(tank, 'Forward dome', dome(AT.top - 0.02, 0.45, AT.rTop - 0.02), M.dome)
  add(tank, 'LOX boil-off valve', new T.CylinderGeometry(0.07, 0.09, 0.18, 12), M.pipe, [0, AT.top + 0.5, 0])
  for (const y of [6.5, 12.5, 15]) add(tank, 'Slosh baffle', new T.RingGeometry(R - 0.32, R - 0.002, 64).rotateX(-Math.PI / 2), M.dome, [0, y, 0])
  tube(tank, 'LOX duct (outside the RP-1 tank)', [R + 0.14, AT.bulk + 0.4, -0.45], [R + 0.14, AT.ring - 0.2, -0.45], 0.11, M.pipe, 14)
  tube(tank, 'Cable and plumbing raceway', [AT.rTop + 0.06, AT.top - 0.1, 0.32], [R + 0.06, AT.cyl1, 0.5], 0.06, M.fairing, 6)
  tube(tank, 'Cable and plumbing raceway', [R + 0.06, AT.cyl1, 0.5], [R + 0.06, AT.podLong[1], 0.5], 0.06, M.fairing, 6)
  const levels = {}
  const lvl = (k, name, mat, y0, y1, rOf) => {
    const g = new T.Group(); g.name = `${k} level`; tank.add(g)
    const pts = []
    for (let i = 0; i <= 24; i++) { const y = y0 + (y1 - y0) * i / 24; pts.push([rOf(y) - 0.04, y]) }
    const body = add(g, name, lathe([[0, y0], ...pts, [0, y1]], 64), mat)
    // clip from the top with a plane: the liquid's surface
    const plane = new T.Plane(new T.Vector3(0, -1, 0), y1)
    body.material = mat.clone()
    body.material.clippingPlanes = [plane]
    levels[k] = { y0, y1, plane, mesh: body, set(f) { this.plane.constant = this.y0 + (this.y1 - this.y0) * Math.max(0, Math.min(1, f)); body.visible = f > 0.002 } }
  }
  lvl('lox', 'Liquid oxygen', M.lox, AT.bulk + 0.5, AT.top - 0.1, atlasR)
  lvl('rp1', 'RP-1', M.rp1, AT.ring + 0.05, AT.bulk - 0.05, () => R)
  anchor('lox', tank, 0, 14.5, R)
  anchor('rp1', tank, 0, 6.8, R)
  anchor('bulk', tank, 0, AT.bulk + 0.6, R - 0.3)
  anchor('skin', tank, R * 0.7, 13, R * 0.7)
  anchor('cone', tank, 0, 18.7, 1.25)

  // ======================================================================= pods (booster plane)
  const pods = grp('pods', 'Equipment pods')
  const pod = (name, sx, y0, y1) => {
    const L = y1 - y0
    const sh = new T.Shape()
    sh.moveTo(-0.27, 0); sh.lineTo(0.27, 0); sh.lineTo(0.27, L - 0.9); sh.quadraticCurveTo(0.27, L, 0, L); sh.quadraticCurveTo(-0.27, L, -0.27, L - 0.9); sh.lineTo(-0.27, 0)
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.38, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 10 })
    const m = add(pods, name, geo, M.pod, [sx * (R - 0.04), y0, 0])
    m.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2
    return m
  }
  pod('Equipment pod (guidance, telemetry)', 1, AT.podLong[0], AT.podLong[1])
  pod('Stub pod', -1, AT.podStub[0], AT.podStub[1])
  anchor('pod', pods, R + 0.42, 9.5, 0)

  // ======================================================================= adapter
  const adapter = grp('adapter', 'Spacecraft adapter')
  add(adapter, 'Spacecraft adapter', lathe([[AT.rTop, AT.adapter[0]], [MC.rMax + 0.01, AT.adapter[1]]], 128), M.adapter)
  add(adapter, 'Adapter inside', lathe([[AT.rTop - 0.015, AT.adapter[0]], [MC.rMax - 0.005, AT.adapter[1]]], 64), M.inside)
  add(adapter, 'Clamp ring (Marman)', new T.TorusGeometry(MC.rMax + 0.015, 0.025, 8, 64).rotateX(Math.PI / 2), M.pipe, [0, AT.adapter[1] - 0.02, 0])
  anchor('adapter', adapter, 0, AT.adapter[1] - 0.4, MC.rMax)

  // ======================================================================= the spacecraft
  const mercury = buildMercury({ flight: 'MA6', mat: opts.capsuleMat ?? MERCURY_MAT('MA6') })
  const capsule = new T.Group(); capsule.name = 'Spacecraft'; capsule.position.y = AT.sc; root.add(capsule)
  capsule.add(mercury.root)
  finish(root, opts.finish)
  return { root, groups: G, mercury, capsule, levels, anchors, booster, verniers, frost, mats: M }
}
