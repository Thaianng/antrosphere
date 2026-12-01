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
import { finish, metresTex, markPivot, markCutaway } from './finish.mjs'
import { buildMercury, MC, MERCURY_MAT, tilePair, tileTextures, OWN_RELIEF, applyOwnRelief } from './mercury.mjs'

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

/**
 * Bare stainless at its real size: the skin rolled into hoops ~0.9 m tall, butt-welded round (a straw-tinted weld bead)
 * and once along each hoop (staggered hoop to hoop); faint roll grain round the tank, a slight quilting of the thin skin
 * between the welds. One tile: tw round x 1.8 m (two hoops). Returns {map, normal}.
 */
function steelTiles({ seed = 11, tw = 2.4, base = '#c7cacd', hoop = 0.9, seam = 1 } = {}) {
  const th = hoop * 2
  const W = 2048, H = Math.round(W * th / tw)
  let k = seed
  const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647)
  const pair = tilePair(W, H, (g, h) => {
    const pu = W / tw, pv = H / th
    g.fillStyle = base; g.fillRect(0, 0, W, H)
    // the two hoops: a slight difference of tone and sheen
    for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '70,74,80'},${0.03 + 0.04 * rnd()})`; g.fillRect(0, j * H / 2, W, H / 2) }
    // roll grain: long thin streaks round the tank
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '60,64,70'},${0.025 + 0.04 * rnd()})`
      g.fillRect(rnd() * W, rnd() * H, 80 + rnd() * 600, 1 + rnd() * 1.5)
    }
    // handling marks, faint stains
    for (let i = 0; i < 60; i++) {
      const x = rnd() * W, y = rnd() * H, r = 15 + rnd() * 90
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, `rgba(${rnd() < 0.5 ? '120,110,95' : '90,95,105'},${0.04 + 0.05 * rnd()})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    // quilting: the skin bellies a little between the hoop welds
    for (let j = 0; j < 2; j++) {
      const y0 = j * H / 2, gr = h.createLinearGradient(0, y0, 0, y0 + H / 2)
      gr.addColorStop(0, 'rgb(118,118,118)'); gr.addColorStop(0.5, 'rgb(140,140,140)'); gr.addColorStop(1, 'rgb(118,118,118)')
      h.fillStyle = gr; h.fillRect(0, y0, W, H / 2)
    }
    // circumferential welds (at the tile edge and mid-tile)
    const bw = 0.012 * pv
    for (const y of [0, H / 2, H]) {
      const gr = g.createLinearGradient(0, y - bw * 1.8, 0, y + bw * 1.8)
      gr.addColorStop(0, 'rgba(190,160,90,0)'); gr.addColorStop(0.3, 'rgba(176,150,96,0.35)'); gr.addColorStop(0.5, 'rgba(110,104,100,0.55)'); gr.addColorStop(0.7, 'rgba(120,130,170,0.3)'); gr.addColorStop(1, 'rgba(120,130,170,0)')
      g.fillStyle = gr; g.fillRect(0, y - bw * 1.8, W, bw * 3.6)
      const hg = h.createLinearGradient(0, y - bw / 2, 0, y + bw / 2)
      hg.addColorStop(0, 'rgb(118,118,118)'); hg.addColorStop(0.5, 'rgb(200,200,200)'); hg.addColorStop(1, 'rgb(118,118,118)')
      h.fillStyle = hg; h.fillRect(0, y - bw / 2, W, bw)
      // weld ripples
      g.fillStyle = 'rgba(70,66,62,0.25)'
      for (let x = 0; x < W; x += 0.004 * pu) g.fillRect(x, y - bw / 2, 1, bw)
    }
    // one longitudinal weld per hoop, staggered
    for (const [j, u] of [[0, 0.22], [1, 0.71]]) {
      const x = u * W, y0 = j * H / 2, bwu = 0.01 * pu
      g.fillStyle = `rgba(150,130,95,${0.35 * seam})`; g.fillRect(x - bwu, y0, bwu * 2, H / 2)
      g.fillStyle = `rgba(95,95,100,${0.45 * seam})`; g.fillRect(x - bwu / 3, y0, bwu * 0.66, H / 2)
      h.fillStyle = `rgb(${128 + 57 * seam | 0},${128 + 57 * seam | 0},${128 + 57 * seam | 0})`; h.fillRect(x - bwu / 2, y0, bwu, H / 2)
    }
  })
  return tileTextures(pair, tw, th, 0.0012)
}

export const ATLAS_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  let s = 11
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // bare stainless (tank, skirt, nacelles) at its real size; frost as a metres texture
  const tank = steelTiles({ seed: 11 })
  const skirt = steelTiles({ seed: 29, tw: 2.0, hoop: 0.75, base: '#c9cbcd', seam: 0.3 })
  // frost: soft white lumps with a faint blue cast, sparkle (1.6 m tile; generic paint relief)
  const frost = (() => {
    if (typeof document === 'undefined') return null
    const N = 1024, c = document.createElement('canvas'); c.width = c.height = N
    const g = c.getContext('2d')
    g.fillStyle = '#eef3f6'; g.fillRect(0, 0, N, N)
    for (let i = 0; i < 1400; i++) {
      const x = rnd() * N, y = rnd() * N, r = 4 + rnd() * 26
      for (const dx of [0, -N, N]) for (const dy of [0, -N, N]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
        gr.addColorStop(0, rnd() < 0.6 ? 'rgba(255,255,255,0.5)' : 'rgba(190,204,214,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
        g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r)
      }
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + 0.5 * rnd()})`; g.fillRect(rnd() * N, rnd() * N, 1, 1) }
    const t = metresTex(new T.CanvasTexture(c), 1.6)
    t.colorSpace = T.SRGBColorSpace
    return t
  })()
  const steel = std('Atlas stainless skin', tank.map ? 0xffffff : 0xc9ccce, 0.32, 0.85, { map: tank.map, envMapIntensity: 0.6 })
  const fairing = std('Booster fairing (stainless)', skirt.map ? 0xffffff : 0xd3d6d8, 0.38, 0.8, { map: skirt.map, envMapIntensity: 0.6 })
  OWN_RELIEF.set(steel, tank.normal); OWN_RELIEF.set(fairing, skirt.normal)
  const frostM = std('LOX frost', frost ? 0xffffff : 0xeef3f6, 0.9, 0.0, { map: frost, transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
  frostM.userData.kind = 'paint' // a soft orange-peel, not a cloth weave
  return {
    steel, frost: frostM, fairing,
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
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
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
  markCutaway(add(booster, 'Booster skirt inside', lathe([[R - 0.02, AT.skirt], [R - 0.02, AT.ring]], 64), M.inside))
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
  // staging: the booster section slides aft off its tracks from the thrust ring
  markPivot(booster, 'booster_section', [0, AT.ring, 0], [0, -1, 0])

  // ======================================================================= sustainer + verniers (stay with the tank)
  const sustainer = grp('sustainer', 'Sustainer + verniers')
  add(sustainer, 'Thrust cone', lathe([[R - 0.03, AT.ring], [0.5, AT.ring - 1.0], [0.25, AT.ring - 1.5]], 64), M.dome)
  engine(sustainer, 'LR105 sustainer engine', 0, 0, AT.sus.yExit, AT.sus.rExit, AT.sus.len, 0.13)
  const verniers = []
  for (const sz of [1, -1]) {
    const vg = new T.Group(); vg.name = 'LR101 vernier'; vg.position.set(0, AT.vern.y, sz * AT.vern.z); sustainer.add(vg)
    add(vg, 'LR101 vernier nozzle', lathe([[0.12, -0.42], [0.08, -0.2], [0.045, -0.05], [0.07, 0.05], [0.0, 0.12]], 24), M.engine)
    add(vg, 'Vernier stub fairing', new T.BoxGeometry(0.32, 0.3, 0.2), M.fairing, [0, 0.12, -sz * 0.1])
    verniers.push(markPivot(vg, `vernier_${sz > 0 ? 'pz' : 'nz'}`, null, [1, 0, 0]))
  }
  anchor('sustainer', sustainer, 0.35, AT.sus.yExit + 0.6, 0.35)
  anchor('vernier', sustainer, 0, AT.vern.y - 0.2, AT.vern.z + 0.15)

  // ======================================================================= the balloon tank, with levels
  const tank = grp('tank', 'Balloon tank')
  const skinPts = [[R, AT.ring], [R, AT.cyl1], [AT.rTop, AT.top]]
  const skin = add(tank, 'Tank skin (stainless 0.4-1.2 mm)', lathe(skinPts, 160), M.steel)
  void skin
  markCutaway(add(tank, 'Tank inside', lathe(skinPts.map(([r, y]) => [r - 0.015, y]), 96), M.inside))
  const frost = add(tank, 'LOX frost', lathe([[R + 0.006, AT.bulk - 0.3], [R + 0.006, AT.cyl1], [AT.rTop + 0.006, AT.top - 0.05]], 128), M.frost)
  // the intermediate bulkhead, bulging up into the LOX; the forward dome with the boil-off valve
  const dome = (y, rise, r, up = 1) => lathe(Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [r * Math.sin(u * Math.PI / 2), y + up * rise * Math.cos(u * Math.PI / 2)] }), 64)
  markCutaway(add(tank, 'Intermediate bulkhead', dome(AT.bulk, AT.bulkRise, R - 0.02), M.dome))
  markCutaway(add(tank, 'Forward dome', dome(AT.top - 0.02, 0.45, AT.rTop - 0.02), M.dome))
  add(tank, 'LOX boil-off valve', new T.CylinderGeometry(0.07, 0.09, 0.18, 12), M.pipe, [0, AT.top + 0.5, 0])
  for (const y of [6.5, 12.5, 15]) markCutaway(add(tank, 'Slosh baffle', new T.RingGeometry(R - 0.32, R - 0.002, 64).rotateX(-Math.PI / 2), M.dome, [0, y, 0]))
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
  // the spacecraft leaves the adapter at the clamp ring (posigrades)
  markPivot(capsule, 'spacecraft', [0, AT.adapter[1], 0], [0, 1, 0])
  finish(root, opts.finish)
  applyOwnRelief(root)
  return { root, groups: G, mercury, capsule, levels, anchors, booster, verniers, frost, mats: M }
}
