// Voskhod 2 (3KD No. 4, Belyaev and Leonov, 18 Mar 1965) with the Volga inflatable airlock, shared by Antrosphere and the
// teardown pages (browser-safe: three.js only). Metres; +y up the axis, y = 0 at the TDU-1 nozzle exit (as buildVostok).
// Numbers and tags: scripts/crafts/VOSKHOD2-FACTS.md ([S] sourced, [D] derived, [E] estimate, MODEL = layout chosen to
// read right, not documented).
// What it is: the Vostok 3KA (buildVostok, reused as built) with the 3KD changes:
//  - no ejection seat: two couches turned 90 deg about the vertical, two cosmonauts in Berkut suits [S];
//  - the entry hatch replaced by a 0.65 m transfer hatch opening into the cabin, a real hole in the sphere [S size];
//  - the backup solid retro-rocket on top of the descent module, here on the parachute hatch lid [S top; MODEL mount];
//  - the Volga airlock round the hatch: mounting flange on the hull (stays), base ring, double-walled fabric tube rigid
//    on 36 air booms (3 groups of 12), upper ring with the 0.70 m outer hatch, handrail, cine cameras, lights, the
//    backup control panel, four air spheres [S]. 2.5 m long deployed, 0.74 m stowed, 1.2 / 1.0 m outer / inner [S].
// buildVoskhod2(opts): opts.airlock 0 = stowed (launch) .. 1 = inflated (orbit, default); opts.jettisoned = metres the
// airlock has moved off its flange. Returns {root, groups, anchors, mat, setAirlock(f), setJettison(d),
// setOuterHatch(a), setTransferHatch(a), ...}; nothing moves by itself.
import * as T from 'three'
import { finish, paintPanelTex, metresTex, withRelief, pivot, markPivot, markCutaway } from './finish.mjs'
import { buildVostok, VOSTOK_MAT, VK, dirOf, N_ENTRY, N_CHUTE } from './vostok.mjs'

export const V2 = {
  // the Volga, in the airlock frame: +y along the hatch axis (N_ENTRY), h measured from the sphere centre
  rOut: 0.60, rIn: 0.50, // 1.2 / 1.0 m [S]
  hFlange: 1.02, // top of the mounting flange on the hull (MODEL)
  hFab: 1.22, // top of the base ring = foot of the fabric (MODEL)
  ringUp: 0.16, // upper rigid ring height (MODEL)
  Ldep: 2.24, // fabric length deployed: 1.15 + 2.5 m [S] - ring heights -> 2.24 [D]
  Lstow: 0.50, // fabric length stowed: 1.15 + 0.74 m [S] -> 0.50 [D]
  nBoom: 36, // 3 groups x 12 [D: RuWiki 12 per group; RSW / Hall & Shayler "about 40"]
  rBoom: 0.05, // the booms fill the 0.10 m wall [D]
  nFold: 8, // accordion pleats stowed (MODEL)
  hatchIn: 0.65, hatchOut: 0.70, // transfer / outer hatch clear diameters [S RSW table / text]
  retro: { r: 0.15, L: 0.6 }, // backup solid motor 0.25-0.30 m x 0.60 m, 143-145 kg [S], drawn 0.30 m
}
const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)
const clamp01 = (x) => Math.max(0, Math.min(1, x))
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const seeded = (seed) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// ------------------------------------------------------------------------------------------- textures
/**
 * The Volga's outer cover over the booms: off-white fabric, a double row of stitches in every valley between booms
 * (the cover is sewn down between them), soft shading toward the valleys, a little soiling. One tile = `lobes` booms
 * round x tileV along the tube; boom centres at u = k / lobes, valleys half way. Carries its own height (stitches,
 * seam grooves) for finish() to bake with the cloth weave.
 */
function fabricTex({ base = '#dcdbd4', lobes = 4, tile = [0.419, 0.448], seed = 5, seamDark = 1, size = 1024 } = {}) {
  if (typeof document === 'undefined') return null
  const N = size, r = seeded(seed * 9973 + 7)
  const c = document.createElement('canvas'); c.width = c.height = N
  const g = c.getContext('2d')
  const img = g.createImageData(N, N), d = img.data
  const H = new Float32Array(N * N), R = new Float32Array(N * N)
  const B = new T.Color(base)
  const pitch = lobes ? N / lobes : N
  const stitchL = 7, stitchGap = 5 // px along v (about 3 mm and 2 mm at 0.448 m / 1024)
  // per-pixel noise lattice for mottling (periodic)
  const LAT = 16, lat = Array.from({ length: LAT * LAT }, () => r())
  const mott = (u, v) => {
    const x = u * LAT, y = v * LAT, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
    const at = (i, j) => lat[((j % LAT) + LAT) % LAT * LAT + ((i % LAT) + LAT) % LAT]
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
    return at(xi, yi) * (1 - sx) * (1 - sy) + at(xi + 1, yi) * sx * (1 - sy) + at(xi, yi + 1) * (1 - sx) * sy + at(xi + 1, yi + 1) * sx * sy
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    // distance (px) to the nearest valley line
    const q = lobes ? ((x - pitch / 2) % pitch + pitch) % pitch : N // px past the valley line
    const dv = lobes ? Math.min(q, pitch - q) : N
    let h = 0, k = 0.97 + 0.06 * mott(x / N, y / N), rough = 0.92
    // seam: a groove on the valley line, two stitch rows 9 px either side
    if (dv < 2.5) { h -= 0.25; k *= 1 - 0.14 * seamDark }
    for (const off of [9, -9]) {
      const sx = Math.abs(q - (off > 0 ? off : pitch + off))
      if (lobes && sx < 1.6) {
        const sy = (y + (off > 0 ? 0 : 6)) % (stitchL + stitchGap)
        if (sy < stitchL) { h += 0.35; k *= 0.93; rough = 0.8 } else { h -= 0.15; k *= 0.9 }
      }
    }
    // soft shading toward the valley (the fabric dips between booms)
    if (lobes) k *= 1 - 0.035 * seamDark * Math.exp(-dv / 22)
    const o = (y * N + x) * 4
    d[o] = Math.min(255, B.r * k * 255); d[o + 1] = Math.min(255, B.g * k * 255); d[o + 2] = Math.min(255, B.b * k * 255); d[o + 3] = 255
    H[y * N + x] = h; R[y * N + x] = rough
  }
  g.putImageData(img, 0, 0)
  // light soiling: a few faint handling marks
  for (let i = 0; i < 18; i++) {
    const x = r() * N, y = r() * N, rad = N * (0.03 + 0.08 * r())
    const gr = g.createRadialGradient(x, y, 0, x, y, rad)
    gr.addColorStop(0, `rgba(90,85,70,${0.03 + 0.04 * r()})`); gr.addColorStop(1, 'rgba(90,85,70,0)')
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2)
  }
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace
  return withRelief(metresTex(tex, tile), H, R, N, 1.4 * (N / 1024), 1)
}
/** small canvas texture (uv0) for a label or a cast face */
function canvasTex(w, h, draw) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  return t
}

/** VM: the Vostok materials (shared where the part is the same stuff, which keeps the GLB small) */
export const VOSKHOD2_MAT = (VM = VOSTOK_MAT()) => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const cover = fabricTex({ seed: 5, seamDark: 0.45 })
  // one riveted paint map for the rings, the hatch lids and (tinted) the backup retro case; 512 px over 0.62 m
  const ring = paintPanelTex({ base: '#c6c8c4', panelW: 0.31, panelH: 0.2, seam: 0.35, rivetPitch: 0.025, grime: 0.25, streaks: 0.1, tone: 0.03, seed: 61, tileM: 0.62, size: 512 })
  const cine = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#26282a'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c9c4'; g.font = 'bold 30px Arial'; g.textBaseline = 'middle'; g.fillText('С-97', 14, h / 2) })
  return {
    cover: std('Volga outer cover over the air booms (white-grey fabric)', cover ? 0xffffff : 0xdcdbd4, 0.9, 0, { map: cover, side: T.DoubleSide, userData: { kind: 'cloth' } }),
    // plain cloth (finish's weave at 0.25 m tiles; its uv1 is laid in 0.25 m tiles)
    liner: std('Volga pressure shell, inside (rubberised fabric)', 0xa9a597, 0.85, 0, { side: T.DoubleSide, userData: { kind: 'cloth' } }),
    ring: std('Volga ring (painted AMg)', ring ? 0xffffff : 0xc6c8c4, 0.5, 0.35, { map: ring, userData: { kind: 'paint' } }),
    ringIn: VM.hull, // bare AMg
    flange: VM.steel,
    hatch: std('Hatch lid (painted AMg)', ring ? 0xffffff : 0xc6c8c4, 0.5, 0.35, { map: ring, userData: { kind: 'paint' } }),
    seal: std('Hatch seal (rubber)', 0x1c1c1c, 0.85, 0, { userData: { kind: null } }),
    rail: std('Handrail (anodised aluminium tube)', 0xb9bdc0, 0.35, 0.8, { userData: { kind: 'brushed' } }),
    bottle: std('Air sphere (blue-grey paint)', 0x5b6f86, 0.45, 0.3, { userData: { kind: 'paint' } }),
    cam: VM.dark,
    camFace: std('S-97 cine camera nameplate', 0xffffff, 0.6, 0.2, { map: cine, userData: { kind: null } }),
    lens: std('Camera lens glass', 0x0a0e12, 0.05, 0.3),
    lamp: std('Airlock lamp lens', 0xfff4d8, 0.3, 0, { emissive: new T.Color(0xfff1cc), emissiveIntensity: 0.6, userData: { kind: null } }),
    panel: VM.panel,
    toggles: VM.steel,
    // the ring map tinted to a grey-green (colour x map: #8b8f86 over #c6c8c4)
    retro: std('Backup solid retro-rocket case (painted)', ring ? 0xb3b5ac : 0x8b8f86, 0.6, 0.3, { map: ring, userData: { kind: 'paint' } }),
    retroNoz: VM.nozzle,
    retroIn: VM.nozzleIn,
    pyro: VM.dark,
    couch: VM.seat,
    cushion: std('Couch liner (cloth)', 0x6f6a5a, 0.9, 0, { userData: { kind: 'cloth' } }),
    suit: std('Berkut suit cover (white fabric)', 0xe1dfd6, 0.85, 0, { userData: { kind: 'cloth' } }),
    glove: std('Berkut gloves (grey)', 0x8a8b86, 0.8, 0, { userData: { kind: 'cloth' } }),
    hose: std('Suit hose (grey rubber)', 0x5a5c5e, 0.7, 0, { userData: { kind: null } }),
    box: VM.box,
  }
}

// ------------------------------------------------------------------------------------------- the fabric tube
/**
 * Where the fabric is for deploy fraction f. The tube unfolds from the base ring up: the fabric below the front e is
 * straight with its booms full; the rest stays pleated and limp under the upper ring, compressed Ldep -> Lstow.
 * [S: the booms push the tube out, 7 min to inflate; MODEL: the order of unfolding]
 */
function fabState(f) {
  const e = smooth(0, 1, f), c = V2.Lstow / V2.Ldep
  const done = smooth(0.97, 1, e) // fully out: no pleats left at the top either
  const y = (s) => V2.Ldep * (Math.min(s, e) + c * Math.max(0, s - e))
  const q = (s) => smooth(e - 0.06, e, s) * (1 - done) // 1 = still pleated (all of it at e = 0)
  return { L: y(1), y, q, A: 0.085 }
}
/** radial offset of the outer cover at angle th, deflated -> inflated (booms side by side round a 0.55 m circle) */
function lobeR(th, s, infl) { // infl 0..1 at this s
  const pitch = 2 * Math.PI / V2.nBoom
  const t = th / pitch, dth = Math.abs(t - Math.round(t)) * pitch
  const x = 0.55 * dth
  const env = 0.55 + Math.sqrt(Math.max(0, V2.rBoom ** 2 - x * x))
  // deflated: the cover hangs nearly round, with soft creases
  const limp = 0.583 + 0.008 * Math.sin(th * 4 + s * 17) * Math.sin(th * 3 - s * 7)
  return limp + (env - limp) * infl
}
/** fold offset (inward) at s along the tube, angle th; A = depth where pleated (times q(s) by the caller) */
function foldOf(s, th, A) {
  if (A <= 0) return 0
  const taper = smooth(0, 0.035, s) * smooth(0, 0.035, 1 - s)
  // the folds wander a little round the tube, as fabric does
  const ph = 0.42 * Math.sin(2 * th + 0.7) + 0.2 * Math.sin(5 * th + 2.1) + 0.1 * Math.sin(9 * th + 0.4)
  const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * (V2.nFold * s + ph))
  return A * taper * w * (0.6 + 0.4 * Math.sin(3 * th + s * 9 + 1.3 * Math.sin(th * 7)))
}
/**
 * A deformable grid round the axis: rows along s (s0..s1 of the tube), columns round. uv0 (u round, v along), uv1 in
 * fabric tiles measured on the deployed tube (the cloth keeps its length when folded, so the weave stays true).
 */
function tubeGrid(nTh, nS, s0, s1, tileU, tileV, rRef) {
  const pos = new Float32Array((nTh + 1) * (nS + 1) * 3), uv = new Float32Array((nTh + 1) * (nS + 1) * 2), uv1 = new Float32Array((nTh + 1) * (nS + 1) * 2)
  const idx = []
  const circ = 2 * Math.PI * rRef, nU = Math.max(1, Math.round(circ / tileU))
  for (let j = 0; j <= nS; j++) for (let i = 0; i <= nTh; i++) {
    const k = j * (nTh + 1) + i
    uv[k * 2] = i / nTh; uv[k * 2 + 1] = j / nS
    uv1[k * 2] = nU * i / nTh; uv1[k * 2 + 1] = (s0 + (s1 - s0) * j / nS) * V2.Ldep / tileV
  }
  for (let j = 0; j < nS; j++) for (let i = 0; i < nTh; i++) {
    const a = j * (nTh + 1) + i, b = a + 1, c = a + nTh + 1, d = c + 1
    idx.push(a, c, b, b, c, d)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setAttribute('uv1', new T.BufferAttribute(uv1, 2))
  g.setIndex(idx)
  g.userData = { uv1Fixed: true, nTh, nS, s0, s1 }
  return g
}
/** fill a tubeGrid's positions with radius rFn(th, s) at height h0 + yFn(s); normals averaged across the u seam */
function shapeGrid(g, h0, yFn, rFn) {
  const { nTh, nS, s0, s1 } = g.userData, p = g.attributes.position.array
  for (let j = 0; j <= nS; j++) {
    const s = s0 + (s1 - s0) * j / nS
    for (let i = 0; i <= nTh; i++) {
      const th = (i % nTh) / nTh * Math.PI * 2, r = rFn(th, s), k = (j * (nTh + 1) + i) * 3
      p[k] = Math.cos(th) * r; p[k + 1] = h0 + yFn(s); p[k + 2] = Math.sin(th) * r
    }
  }
  g.attributes.position.needsUpdate = true
  g.computeVertexNormals()
  const n = g.attributes.normal.array
  for (let j = 0; j <= nS; j++) {
    const a = j * (nTh + 1) * 3, b = (j * (nTh + 1) + nTh) * 3
    const x = n[a] + n[b], y = n[a + 1] + n[b + 1], z = n[a + 2] + n[b + 2], l = Math.hypot(x, y, z) || 1
    n[a] = n[b] = x / l; n[a + 1] = n[b + 1] = y / l; n[a + 2] = n[b + 2] = z / l
  }
  g.attributes.normal.needsUpdate = true
  g.computeBoundingSphere(); g.computeBoundingBox()
}

// ------------------------------------------------------------------------------------------- builder
export function buildVoskhod2(opts = {}) {
  const VM = opts.vostokMat ?? VOSTOK_MAT()
  const M = opts.mat ?? VOSKHOD2_MAT(VM)
  const v = buildVostok({ mat: VM, finish: opts.finish })
  const { root, sa, pa } = v
  root.name = 'Voskhod 2 (3KD) with the Volga airlock'
  root.userData = {
    units: 'metres', origin: 'TDU-1 nozzle exit on the axis', up: '+y', heightMetres: VK.H,
    illustration: 'VOSKHOD2-FACTS.md; Vostok 3KA base from buildVostok. Volga sizes [S]; fold count, bottle/camera placement and the backup-retro mount are MODEL',
  }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5)
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = { ...v.anchors }
  for (const k of ['gagarin', 'seat', 'hatch']) delete anchors[k]
  const anchor = (k, g, p) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.copy(p); g.add(o); anchors[k] = o; return o }
  const hs = (r) => Math.sqrt(VK.rSA * VK.rSA - r * r) // height of the outer skin at radius r from the hatch axis

  // ======================================================================= 3KA -> 3KD changes in the descent module
  // the ejection seat, its rails, the Vostok entry hatch and the Vostok cabin boxes go [S: no ejection seat]
  v.seatFrame.removeFromParent()
  v.hatchEntry.removeFromParent()
  for (const o of [...sa.children]) if (/^Entry \/ ejection hatch rim|^Cabin equipment/.test(o.name)) o.removeFromParent()
  // a real 0.65 m opening round the hatch axis in every shell layer (skin, heat shield, hull, lining)
  const qHatch = new T.Quaternion().setFromUnitVectors(Y, N_ENTRY)
  const rHole = 0.322
  for (const o of sa.children) {
    if (!o.isMesh) continue
    const p = o.geometry.parameters
    if (o.geometry.type !== 'SphereGeometry' || p.radius < 1 || p.phiLength !== Math.PI * 2 || p.thetaLength !== Math.PI) continue
    const a = Math.asin(rHole / p.radius)
    o.geometry = new T.SphereGeometry(p.radius, p.widthSegments, p.heightSegments, 0, Math.PI * 2, a, Math.PI - a)
    o.rotation.set(0, 0, 0); o.quaternion.copy(qHatch)
  }
  // the airlock frame: +y along the hatch axis, origin at the sphere centre
  const mount = new T.Group(); mount.name = 'Airlock mount (hatch axis frame)'; mount.quaternion.copy(qHatch); sa.add(mount)
  {
    // coaming through the wall, the frame ring outside, the flange the Volga bolts to (stays with the ship)
    add(mount, 'Transfer hatch coaming', lathe([[0.31, 1.03], [0.338, 1.03], [0.338, hs(0.338) + 0.006], [0.31, hs(0.31) + 0.006], [0.31, 1.03]], 96), M.flange)
    add(mount, 'Transfer hatch frame ring', lathe([[0.336, hs(0.336) - 0.004], [0.4, hs(0.4) - 0.004], [0.4, hs(0.4) + 0.012], [0.336, hs(0.336) + 0.03], [0.336, hs(0.336) - 0.004]], 96), M.flange)
    add(mount, 'Airlock mounting flange on the hull', lathe([[0.55, hs(0.55) - 0.004], [0.66, hs(0.66) - 0.004], [0.66, V2.hFlange], [0.55, V2.hFlange], [0.55, hs(0.55) - 0.004]], 128), M.flange)
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) / 8 * Math.PI * 2
      add(mount, 'Flange stiffener', new T.BoxGeometry(0.05, 0.06, 0.012), M.flange, [Math.cos(a) * 0.675, hs(0.7) + 0.03, Math.sin(a) * 0.675]).rotation.y = -a
    }
    // the transfer hatch: a 0.65 m lid sealing under the coaming, hinged at the -x edge, opening into the cabin [S size]
    const ht = pivot(mount, 'hatch_transfer', [-0.345, 1.005, 0], [0, 0, 1])
    ht.name = 'pivot_hatch_transfer'
    add(ht, 'Transfer hatch lid (0.65 m, opens into the cabin)', new T.CylinderGeometry(0.345, 0.345, 0.04, 64), M.hatch, [0.345, 0.005, 0])
    add(ht, 'Transfer hatch seal', new T.TorusGeometry(0.325, 0.008, 6, 64).rotateX(Math.PI / 2), M.seal, [0.345, 0.029, 0])
    add(ht, 'Transfer hatch hinge', new T.CylinderGeometry(0.02, 0.02, 0.14, 12).rotateX(Math.PI / 2), M.pyro, [0, 0.005, 0])
    add(ht, 'Transfer hatch handle', new T.TorusGeometry(0.06, 0.012, 6, 16, Math.PI), M.rail, [0.42, -0.015, 0]).rotation.x = Math.PI
    v.hatchTransfer = ht
  }

  // ======================================================================= the Volga airlock (jettisoned whole)
  const J = pivot(mount, 'airlock_jettison', [0, V2.hFlange, 0], [0, 1, 0])
  J.name = 'Volga airlock (pivot_airlock_jettison)'
  J.userData.pivot = 'airlock_jettison'
  const yJ = (h) => h - V2.hFlange // airlock-local height
  // base ring: sits on the flange; the fabric is clamped on its top face
  const base = new T.Group(); base.name = 'Volga base ring'; J.add(base)
  add(base, 'Volga base ring', lathe([[0.49, 0], [0.62, 0], [0.62, 0.17], [0.605, 0.2], [0.5, 0.2], [0.49, 0.185], [0.49, 0]], 128), M.ring)
  add(base, 'Volga base ring clamp band', lathe([[0.62, 0.15], [0.628, 0.153], [0.628, 0.19], [0.605, 0.2], [0.62, 0.15]], 128), M.ringIn)
  // the pyro locks on the flange joint (main release, plus a backup cut by a pyro-driven rope [S])
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + 0.26
    add(base, 'Airlock release pyro-lock', new T.BoxGeometry(0.07, 0.08, 0.06), M.pyro, [Math.cos(a) * 0.64, 0.03, Math.sin(a) * 0.64]).rotation.y = -a
  }
  // four air spheres on the base ring that fill the booms and the airlock [S 4 tanks; MODEL place, size]
  const bottles = new T.Group(); bottles.name = 'Volga air supply (4 spheres)'; base.add(bottles)
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) / 4 * Math.PI * 2
    const c = Math.cos(a), s = Math.sin(a)
    add(bottles, 'Air sphere for the booms and the airlock', new T.SphereGeometry(0.1, 28, 18), M.bottle, [0.745 * c, 0.11, 0.745 * s])
    add(bottles, 'Air sphere strap', new T.TorusGeometry(0.102, 0.008, 6, 32).rotateX(Math.PI / 2), M.ringIn, [0.745 * c, 0.11, 0.745 * s])
    add(bottles, 'Air sphere bracket', new T.BoxGeometry(0.06, 0.05, 0.1), M.ringIn, [0.635 * c, 0.11, 0.635 * s]).rotation.y = -a
    tube(bottles, 'Air line to the booms', [0.66 * c + 0.02 * -s, 0.17, 0.66 * s + 0.02 * c], [0.62 * c + 0.02 * -s, 0.17, 0.62 * s + 0.02 * c], 0.008, M.ringIn, 8)
    tube(bottles, 'Air line to the booms', [0.66 * c + 0.02 * -s, 0.17, 0.66 * s + 0.02 * c], [0.7 * c, 0.19, 0.7 * s], 0.008, M.ringIn, 8)
  }
  // a Topaz TV camera on the base ring looking up the tube at the outer hatch [S 2 TV cameras; MODEL place]
  {
    const a = 1.2 * Math.PI
    const g = new T.Group(); g.name = 'Topaz TV camera (base ring)'; base.add(g)
    add(g, 'TV camera mount', new T.BoxGeometry(0.06, 0.08, 0.06), M.ringIn, [0.65 * Math.cos(a), 0.17, 0.65 * Math.sin(a)])
    const cam = add(g, 'Topaz-25 TV camera', new T.CylinderGeometry(0.045, 0.045, 0.2, 20), M.cam, [0.68 * Math.cos(a), 0.3, 0.68 * Math.sin(a)])
    add(g, 'TV camera lens', new T.CylinderGeometry(0.03, 0.03, 0.02, 16), M.lens, [0.68 * Math.cos(a), 0.41, 0.68 * Math.sin(a)])
    anchor('tvBase', g, cam.position)
  }
  // inside the base ring: a 16 mm cine camera and a lamp looking up the tube [S 2 inside cameras, 2 lights; MODEL place]
  const inner = (g, name, a, h, w, mat, up) => {
    const m = add(g, name, new T.BoxGeometry(0.1, w, 0.08), mat, [Math.cos(a) * 0.45, h, Math.sin(a) * 0.45])
    m.rotation.y = -a; return m
  }
  inner(base, '16 mm cine camera (inside, looking up)', 0.5, 0.1, 0.12, M.cam)
  add(base, 'Inside cine camera lens', new T.CylinderGeometry(0.022, 0.022, 0.02, 14), M.lens, [Math.cos(0.5) * 0.45, 0.17, Math.sin(0.5) * 0.45])
  inner(base, 'Airlock lamp (base ring)', 2.6, 0.1, 0.1, M.cam)
  add(base, 'Airlock lamp lens (base ring)', new T.CylinderGeometry(0.03, 0.03, 0.012, 16), M.lamp, [Math.cos(2.6) * 0.45, 0.156, Math.sin(2.6) * 0.45])
  // ---- the fabric: outer cover over the booms, the inner pressure shell (one moving shape)
  const fab = new T.Group(); fab.name = 'Volga fabric tube (36 air booms)'; J.add(fab)
  const gCover = tubeGrid(V2.nBoom * 6, 120, 0, 1, 0.419, 0.448, 0.6)
  const gLiner = tubeGrid(144, 120, 0, 1, 0.25, 0.25, 0.5)
  const cover = add(fab, 'Volga outer cover over 36 air booms', gCover, M.cover)
  const liner = add(fab, 'Volga pressure shell (inner wall)', gLiner, M.liner)

  // the backup control panel inside, midway between the hatches [S]; rides on the inner wall
  const panel = new T.Group(); panel.name = 'Airlock backup control panel'; fab.add(panel)
  add(panel, 'Airlock backup control panel', new T.BoxGeometry(0.26, 0.2, 0.05), M.panel, [0, 0, 0.025])
  for (let i = 0; i < 4; i++) add(panel, 'Panel toggle', new T.CylinderGeometry(0.006, 0.006, 0.03, 8).rotateX(Math.PI / 2), M.toggles, [-0.09 + 0.06 * i, 0.04, 0.06])
  add(panel, 'Panel gauge (airlock pressure)', new T.CylinderGeometry(0.03, 0.03, 0.012, 20).rotateX(Math.PI / 2), M.lens, [0, -0.05, 0.055])
  const thPanel = Math.PI * 0.75
  // ---- the upper rigid ring with the outer hatch
  const U = new T.Group(); U.name = 'Volga upper ring with the outer hatch'; J.add(U)
  add(U, 'Volga upper ring', lathe([[0.5, 0], [0.605, 0], [0.62, 0.02], [0.62, V2.ringUp - 0.02], [0.6, V2.ringUp], [0.36, V2.ringUp], [0.36, V2.ringUp - 0.04], [0.48, V2.ringUp - 0.05], [0.5, V2.ringUp - 0.07], [0.5, 0]], 128), M.ring)
  add(U, 'Volga upper ring clamp band', lathe([[0.62, 0.008], [0.628, 0.01], [0.628, 0.05], [0.62, 0.052], [0.62, 0.008]], 128), M.ringIn)
  add(U, 'Outer hatch seal', new T.TorusGeometry(0.355, 0.009, 6, 64).rotateX(Math.PI / 2), M.seal, [0, V2.ringUp - 0.04, 0])
  // the outer hatch: 0.70 m clear, opens inward [S]; hinged on the -x edge (MODEL side)
  const ho = pivot(U, 'airlock_outer_hatch', [-0.36, V2.ringUp - 0.03, 0], [0, 0, 1])
  {
    const lidR = 0.372
    const dome = add(ho, 'Outer hatch lid (0.70 m, opens inward)', lathe([[0, 0.035], [0.15, 0.03], [0.28, 0.02], [lidR, 0.0], [lidR, -0.03], [0, -0.03]], 64), M.hatch, [0.36, 0, 0])
    dome.userData.lid = true
    add(ho, 'Outer hatch rim', new T.TorusGeometry(lidR - 0.01, 0.012, 8, 64).rotateX(Math.PI / 2), M.ringIn, [0.36, 0.0, 0])
    add(ho, 'Outer hatch hinge', new T.CylinderGeometry(0.022, 0.022, 0.16, 12).rotateX(Math.PI / 2), M.pyro, [0, -0.005, 0])
    add(ho, 'Outer hatch hand grip', new T.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), M.rail, [0.36, 0.03, 0])
    add(ho, 'Outer hatch inner handle', new T.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), M.rail, [0.36, -0.03, 0]).rotation.x = Math.PI
    anchor('outerHatch', ho, new T.Vector3(0.36, 0.05, 0))
  }
  // hatch drives (electric, one per hatch) [S drives; MODEL place]
  add(U, 'Outer hatch drive', new T.CylinderGeometry(0.035, 0.035, 0.12, 16).rotateZ(Math.PI / 2), M.cam, [-0.43, V2.ringUp - 0.085, 0.12])
  // handrail round the hatch on the top [S railing on top; MODEL shape]
  {
    const posts = 6, rr = 0.49, hr = V2.ringUp + 0.12
    for (let k = 0; k < posts; k++) {
      const a = (0.3 + 1.4 * k / (posts - 1)) * Math.PI
      tube(U, 'Handrail post', [Math.cos(a) * rr, V2.ringUp, Math.sin(a) * rr], [Math.cos(a) * rr, hr, Math.sin(a) * rr], 0.011, M.rail, 8)
    }
    const arc = add(U, 'Handrail', new T.TorusGeometry(rr, 0.013, 8, 96, 1.4 * Math.PI).rotateX(Math.PI / 2), M.rail, [0, hr, 0])
    arc.rotation.y = -0.3 * Math.PI
  }
  // inside: the other 16 mm camera and lamp, looking down the tube
  inner(U, '16 mm cine camera (inside, looking down)', 3.6, 0.04, 0.1, M.cam)
  add(U, 'Inside cine camera lens', new T.CylinderGeometry(0.022, 0.022, 0.02, 14), M.lens, [Math.cos(3.6) * 0.45, -0.02, Math.sin(3.6) * 0.45])
  inner(U, 'Airlock lamp (upper ring)', 5.4, 0.04, 0.1, M.cam)
  add(U, 'Airlock lamp lens (upper ring)', new T.CylinderGeometry(0.03, 0.03, 0.012, 16), M.lamp, [Math.cos(5.4) * 0.45, -0.016, Math.sin(5.4) * 0.45])
  // outside: the S-97 cine camera on its boom (the one Leonov had to push down to bring back) [S]; a Topaz TV camera
  {
    const a = 0.25 * Math.PI, c = Math.cos(a), s = Math.sin(a)
    const g = new T.Group(); g.name = 'S-97 cine camera on its boom'; U.add(g)
    add(g, 'Camera boom foot', new T.BoxGeometry(0.06, 0.08, 0.06), M.ringIn, [0.648 * c, 0.08, 0.648 * s]).rotation.y = -a
    const tip = new T.Vector3(1.0 * c, 0.42, 1.0 * s)
    tube(g, 'Camera boom', [0.67 * c, 0.08, 0.67 * s], tip, 0.016, M.rail, 10)
    const body = add(g, 'S-97 cine camera', new T.BoxGeometry(0.14, 0.12, 0.2), M.cam, [tip.x, tip.y + 0.05, tip.z])
    body.rotation.set(0, Math.atan2(-tip.x, -tip.z), 0)
    const face = add(g, 'S-97 cine camera nameplate', new T.PlaneGeometry(0.12, 0.03), M.camFace)
    face.position.copy(body.position).add(new T.Vector3(-s * 0.071, 0.02, c * 0.071))
    face.rotation.set(0, Math.atan2(-s, c), 0)
    const lens = add(g, 'S-97 lens', new T.CylinderGeometry(0.03, 0.035, 0.06, 18), M.lens)
    lens.position.copy(body.position).add(new T.Vector3(-c, 0, -s).multiplyScalar(0.12))
    lens.quaternion.setFromUnitVectors(Y, new T.Vector3(-c, 0, -s))
    anchor('cineCam', g, body.position)
    const b = 1.15 * Math.PI
    const tv = new T.Group(); tv.name = 'Topaz TV camera (upper ring)'; U.add(tv)
    add(tv, 'TV camera mount', new T.BoxGeometry(0.06, 0.06, 0.06), M.ringIn, [0.648 * Math.cos(b), 0.09, 0.648 * Math.sin(b)])
    add(tv, 'Topaz-25 TV camera', new T.CylinderGeometry(0.045, 0.045, 0.18, 20), M.cam, [0.69 * Math.cos(b), 0.2, 0.69 * Math.sin(b)])
    add(tv, 'TV camera lens', new T.CylinderGeometry(0.03, 0.03, 0.02, 16), M.lens, [0.69 * Math.cos(b), 0.3, 0.69 * Math.sin(b)])
  }

  // ---- deploy state: moves the upper ring, reshapes the fabric
  let fNow = -1
  const setAirlock = (f) => {
    f = clamp01(f)
    if (f === fNow) return
    fNow = f
    const st = fabState(f), fd = (s, th) => foldOf(s, th, st.A * st.q(s))
    const h0 = yJ(V2.hFab)
    const rOuter = (th, s) => lobeR(th, s, 1 - st.q(s)) - fd(s, th)
    shapeGrid(gCover, h0, st.y, rOuter)
    shapeGrid(gLiner, h0, st.y, (th, s) => V2.rIn + 0.004 * st.q(s) * Math.sin(th * 4 + s * 17) - fd(s, th) - 0.002)
    U.position.set(0, h0 + st.L, 0)
    // the panel on the inner wall at mid-length
    const rp = V2.rIn - fd(0.5, thPanel) - 0.004
    panel.position.set(Math.cos(thPanel) * rp, h0 + st.y(0.5), Math.sin(thPanel) * rp)
    panel.rotation.set(0, -thPanel - Math.PI / 2, 0)
    anchors.fabric?.position.set(Math.cos(0.1) * 0.61, h0 + st.y(0.5), Math.sin(0.1) * 0.61)
  }
  const setJettison = (d) => {
    d = Math.max(0, d)
    J.position.set(0, V2.hFlange + d, 0)
    J.rotation.set(d * 0.05, 0, -d * 0.03) // a slow tumble from the uneven push of the locks (MODEL)
  }
  const setOuterHatch = (a) => { ho.rotation.z = -clamp01(a) * 100 * D2R }
  const setTransferHatch = (a) => { v.hatchTransfer.rotation.z = -clamp01(a) * 95 * D2R }
  anchor('fabric', fab, new T.Vector3())
  anchor('airlock', J, new T.Vector3(0.62, 0.6, 0))
  anchor('bottles', bottles, new T.Vector3(0.745 * Math.cos(Math.PI / 4), 0.11, 0.745 * Math.sin(Math.PI / 4)))
  anchor('flange', mount, new T.Vector3(0.66, V2.hFlange, 0))
  anchor('transferHatch', v.hatchTransfer, new T.Vector3(0.345, -0.02, 0))
  anchor('panelV2', panel, new T.Vector3(0, 0, 0.05))

  // ======================================================================= backup solid retro-rocket on top [S top]
  // on the parachute hatch lid (MODEL mount: the lid covers the top of the sphere); four nozzles canted outward at the top of the case
  // so the thrust pushes the ship the same way as the TDU-1 while the exhaust clears the sphere (MODEL layout)
  const retro = new T.Group(); retro.name = 'Backup solid retro-rocket'; v.hatchChute.add(retro)
  retro.quaternion.setFromUnitVectors(Y, N_CHUTE) // on the hatch's own axis, 12 deg off the pole
  {
    const R = V2.retro, yLid = VK.rSA + 0.01, y0 = yLid + 0.12
    add(retro, 'Backup retro motor case', lathe([[0, y0], [R.r - 0.02, y0], [R.r, y0 + 0.02], [R.r, y0 + R.L - 0.08], [R.r - 0.03, y0 + R.L - 0.02], [0.08, y0 + R.L]], 64), M.retro)
    add(retro, 'Backup retro case band', new T.TorusGeometry(R.r + 0.004, 0.008, 6, 48).rotateX(Math.PI / 2), M.retroNoz, [0, y0 + 0.2, 0])
    add(retro, 'Backup retro case band', new T.TorusGeometry(R.r + 0.004, 0.008, 6, 48).rotateX(Math.PI / 2), M.retroNoz, [0, y0 + 0.4, 0])
    add(retro, 'Backup retro igniter cap', new T.CylinderGeometry(0.05, 0.08, 0.05, 24), M.retroNoz, [0, y0 + R.L + 0.02, 0])
    // the mount: a ring and three legs to the lid
    add(retro, 'Backup retro mounting ring', new T.TorusGeometry(R.r - 0.01, 0.014, 8, 48).rotateX(Math.PI / 2), M.retroNoz, [0, y0 + 0.005, 0])
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2 + 0.3
      const foot = new T.Vector3(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27); foot.y = Math.sqrt(yLid * yLid - 0.27 * 0.27) - 0.004
      tube(retro, 'Backup retro mounting leg', foot, [Math.cos(a) * (R.r - 0.01), y0 + 0.005, Math.sin(a) * (R.r - 0.01)], 0.014, M.retroNoz, 8)
      add(retro, 'Backup retro leg foot', new T.CylinderGeometry(0.035, 0.035, 0.012, 16), M.retroNoz, [foot.x, foot.y + 0.002, foot.z]).quaternion.setFromUnitVectors(Y, foot.clone().normalize())
    }
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) / 4 * Math.PI * 2, out = new T.Vector3(Math.cos(a), 0, Math.sin(a))
      const dir = out.clone().multiplyScalar(Math.sin(40 * D2R)).add(new T.Vector3(0, -Math.cos(40 * D2R), 0)) // exhaust direction
      const at = out.clone().multiplyScalar(R.r - 0.005).add(new T.Vector3(0, y0 + R.L - 0.1, 0))
      const q = new T.Quaternion().setFromUnitVectors(Y, dir.clone().negate())
      const prof = [[0.05, 0], [0.032, 0.03], [0.022, 0.06], [0.035, 0.08]]
      const nz = add(retro, 'Backup retro nozzle', lathe(prof.map(([r, y]) => [r + 0.006, -y]).reverse(), 24), M.retroNoz)
      nz.position.copy(at.clone().addScaledVector(dir, 0.1)); nz.quaternion.copy(q)
      const ni = add(retro, 'Backup retro nozzle, inside', lathe(prof.map(([r, y]) => [r, -y]), 24), M.retroIn)
      ni.position.copy(nz.position); ni.quaternion.copy(q)
      tube(retro, 'Backup retro nozzle boss', at, at.clone().addScaledVector(dir, 0.03), 0.04, M.retroNoz, 16)
    }
    markPivot(retro, 'backup_retro', N_CHUTE.clone().multiplyScalar(y0).toArray(), N_CHUTE.toArray())
    anchor('backupRetro', retro, new T.Vector3(R.r + 0.02, y0 + 0.3, 0))
  }

  // ======================================================================= the cabin: two couches, two Berkut suits
  const cabin = new T.Group(); cabin.name = 'Cabin, Voskhod 2 (couches and crew)'; sa.add(cabin)
  /** a couch frame: +y the body axis (toward the head), +z the chest normal; origin at the small of the back */
  const couchAt = (x) => {
    const yb = new T.Vector3(0, 0.25, 1).normalize(), zb = new T.Vector3(0, 1, -0.25).normalize(), xb = new T.Vector3().crossVectors(yb, zb)
    const g = new T.Group(); g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(xb, yb, zb)); g.position.set(x, -0.4, 0.05)
    return g
  }
  const person = (g, who, backpack) => {
    const cap = (name, r, a, b, mat) => {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
      const m = add(g, name, new T.CapsuleGeometry(r, Math.max(0.01, d.length() - 2 * r), 6, 14), mat)
      m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
    }
    cap(`Berkut suit torso (${who})`, 0.18, [0, -0.25, 0.08], [0, 0.32, 0.08], M.suit)
    cap(`Berkut suit pelvis (${who})`, 0.15, [-0.1, -0.3, 0.1], [0.1, -0.3, 0.1], M.suit)
    for (const s of [-1, 1]) {
      cap(`Berkut suit thigh (${who})`, 0.09, [0.1 * s, -0.3, 0.14], [0.11 * s, -0.22, 0.56], M.suit)
      cap(`Berkut suit shin (${who})`, 0.075, [0.11 * s, -0.22, 0.58], [0.11 * s, -0.62, 0.62], M.suit)
      add(g, `Berkut boot (${who})`, new T.BoxGeometry(0.11, 0.1, 0.25), VM.boot, [0.11 * s, -0.68, 0.68])
      cap(`Berkut suit upper arm (${who})`, 0.065, [0.24 * s, 0.26, 0.1], [0.26 * s, 0.0, 0.2], M.suit)
      cap(`Berkut suit forearm (${who})`, 0.055, [0.26 * s, 0.0, 0.2], [0.19 * s, -0.12, 0.42], M.suit)
      add(g, `Berkut glove (${who})`, new T.SphereGeometry(0.055, 16, 10), M.glove, [0.18 * s, -0.14, 0.46])
    }
    const helm = add(g, `Berkut helmet (${who})`, new T.SphereGeometry(0.165, 32, 20), VM.helmet, [0, 0.6, 0.08])
    helm.rotation.set(0, Math.PI * 0.5, 0)
    add(g, `Berkut visor (${who})`, new T.SphereGeometry(0.168, 32, 16, -Math.PI * 0.35, Math.PI * 0.7, Math.PI * 0.3, Math.PI * 0.35), VM.visor, [0, 0.6, 0.08]).rotation.set(0, Math.PI * 0.5, 0)
    add(g, `Helmet neck ring (${who})`, new T.TorusGeometry(0.13, 0.02, 8, 32).rotateX(Math.PI / 2), M.rail, [0, 0.46, 0.08])
    // ventilation hose from the suit to the cabin supply (the suits ran on the ship's air until the KP-55 pack) [S]
    tube(g, `Suit ventilation hose (${who})`, [0.12, -0.05, 0.22], [0.3, -0.25, 0.1], 0.022, M.hose, 10)
    if (backpack) add(g, 'KP-55 backpack (stowed by the couch)', new T.BoxGeometry(0.36, 0.42, 0.12), M.box, [0.44, 0.0, -0.02])
  }
  const couch = (g, who) => {
    const b = (name, s, at, mat) => add(g, name, new T.BoxGeometry(...s), mat, at)
    b(`Elbrus couch back (${who})`, [0.52, 0.95, 0.06], [0, 0.12, -0.13], M.couch)
    b(`Couch back liner (${who})`, [0.46, 0.9, 0.04], [0, 0.12, -0.085], M.cushion)
    b(`Elbrus couch seat (${who})`, [0.52, 0.06, 0.42], [0, -0.42, 0.08], M.couch)
    b(`Couch headrest (${who})`, [0.36, 0.26, 0.06], [0, 0.68, -0.08], M.couch)
    b(`Couch leg rest (${who})`, [0.42, 0.06, 0.3], [0, -0.64, 0.5], M.couch)
    tube(g, `Couch leg-rest strut (${who})`, [0, -0.44, 0.12], [0, -0.62, 0.42], 0.02, M.couch, 8)
    tube(g, `Couch leg-rest strut (${who})`, [0, -0.62, 0.5], [0, -0.68, 0.63], 0.02, M.couch, 8)
    tube(g, `Couch seat hinge (${who})`, [-0.26, -0.39, -0.12], [0.26, -0.39, -0.12], 0.025, M.couch, 10)
  }
  const crew = []
  for (const [x, who] of [[-0.32, 'Belyaev, commander'], [0.32, 'Leonov']]) {
    const g = couchAt(x); g.name = `Couch and cosmonaut (${who})`; cabin.add(g)
    couch(g, who); person(g, who, who === 'Leonov')
    // two shock struts from the couch back down to the hull floor [S shock absorbers; MODEL layout]
    g.updateMatrix()
    for (const [bx, by] of [[-0.2, -0.3], [0.2, -0.3], [-0.2, 0.4], [0.2, 0.4]]) {
      const top = new T.Vector3(bx, by, -0.16).applyMatrix4(g.matrix)
      const foot = new T.Vector3(top.x, 0, top.z); foot.y = -Math.sqrt((VK.rHull - 0.012) ** 2 - top.x * top.x - top.z * top.z)
      tube(cabin, `Couch shock strut (${who})`, top, foot, 0.025, M.couch, 10)
      add(cabin, `Couch strut floor fitting (${who})`, new T.CylinderGeometry(0.05, 0.05, 0.02, 14), VM.steel, foot.toArray()).quaternion.setFromUnitVectors(Y, foot.clone().normalize().negate())
    }
    crew.push(g)
  }
  anchor('leonov', crew[1], new T.Vector3(0, 0.3, 0.3))
  anchor('belyaev', crew[0], new T.Vector3(0, 0.3, 0.3))
  // cabin equipment on the walls clear of the couches (MODEL layout)
  for (const [pol, az, s] of [[118, 90, [0.36, 0.26, 0.28]], [125, 270, [0.4, 0.24, 0.3]], [100, 180, [0.3, 0.3, 0.24]]]) {
    const d = dirOf(pol, az)
    const b = add(cabin, 'Cabin equipment (radio, life support, food)', new T.BoxGeometry(...s), M.box)
    const rc = Math.sqrt((VK.rHull - 0.012) ** 2 - (s[0] / 2) ** 2 - (s[2] / 2) ** 2) - s[1] / 2
    b.quaternion.setFromUnitVectors(Y, d.clone().negate()); b.position.copy(d).multiplyScalar(rc)
  }
  for (const o of [cabin]) markCutaway(o)

  // ======================================================================= instrument module: the Voskhod TV camera [S]
  {
    const a = 200 * D2R, y = 1.85, r = 1.11
    const g = new T.Group(); g.name = 'TV camera on the instrument module'; pa.add(g)
    const m = add(g, 'TV camera (instrument module)', new T.BoxGeometry(0.12, 0.14, 0.18), M.cam, [Math.cos(a) * (r + 0.085), y, Math.sin(a) * (r + 0.085)])
    m.rotation.y = -a + Math.PI / 2
    add(g, 'TV camera lens', new T.CylinderGeometry(0.03, 0.03, 0.03, 16), M.lens, [Math.cos(a) * (r + 0.085), y + 0.08, Math.sin(a) * (r + 0.085)])
    add(g, 'TV camera bracket', new T.BoxGeometry(0.05, 0.1, 0.12), VM.steel, [Math.cos(a) * (r + 0.005), y, Math.sin(a) * (r + 0.005)]).rotation.y = -a
  }

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  setAirlock(opts.airlock ?? 1)
  setJettison(opts.jettisoned ?? 0)
  finish(root, opts.finish)
  const groups = { sa, pa, airlock: J, mount, fabric: fab, upperRing: U, baseRing: base, bottles, backupRetro: retro, hatchTransfer: v.hatchTransfer, outerHatch: ho, chuteHatch: v.hatchChute, cabin, crew, straps: v.straps, mast: v.mast }
  return { root, groups, anchors, mat: M, vostokMat: VM, cover, liner, panel, setAirlock, setJettison, setOuterHatch, setTransferHatch, ...groups }
}
/** stowed for launch (the airlock folded on the hatch) */
export const buildVoskhod2Stowed = (opts = {}) => buildVoskhod2({ ...opts, airlock: 0 })
