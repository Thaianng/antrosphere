// Apollo Lunar Module LM-5 "Eagle" (Apollo 11), true metres, built in code for Antrosphere and the teardown page.
// Facts: teardown/saturnv-shared/FACTS.md §4 (Grumman LM News Reference, LM-5 structures handout, SP-4029, Mission
// Report MSC-00171). Frame: y up from the footpad bottoms (gear deployed); +z = NASA +Z (forward: front hatch, ladder,
// porch); +x = NASA -Y (the crew's left; three.js is right-handed with y up). Interstage plane y = 3.23.
//  Descent stage: the cross of two beam pairs closed by end bulkheads (5 compartments: DPS in the centre, oxidizer
//    tanks fore and aft (+-z), fuel tanks left and right (+-x)), struts across the beam ends making the octagon; gold
//    Kapton blanket on the sides, black Inconel/H-film top deck; DPS on its gimbal with the radiation-cooled extension;
//    4 cantilever legs (primary strut, 2 secondaries, outrigger), 0.94 m footpads, 1.71 m probes on 3 legs (none on
//    the ladder leg), ladder (9 rungs) and porch; MESA in quad IV, EASEP in quad II, S-band erectable in quad I.
//  Ascent stage: the 2.34 m crew cylinder with the triangular windows and the front hatch, the midsection over the
//    fixed APS (tilted 1.5 deg to +z), the two APS tanks outside it, the aft equipment bay, 4 RCS quads at 45 deg, the
//    docking tunnel and drogue, rendezvous radar, S-band steerable dish, VHF antennas.
// Several sizes are [E] fits to the published envelope (FACTS §4); they are flagged where they are set.
import * as T from 'three'
import { finish, markPivot, markCutaway, kaptonTex, paintPanelTex } from './finish.mjs'

export const LM = {
  H: 6.985, // gear deployed [S]
  IF: 3.23, // interstage plane [S] descent stage height 10 ft 7 in
  deck: 1.40, // lower deck [E]: FACTS gives 1.65 m between decks; deepened so the 1.3 m tanks fit inside
  beam: 2.06, // beam ends from the centre [S] 81 in
  half: 0.70, // half-width of the centre compartment and the arms [E] (tank Ø 1.3 must fit)
  tank: { r: 0.65, y0: 1.47, y1: 3.17, at: 1.38 }, // DPS tanks Ø 1.3, centre radius [E]; 1.906 m³ each [S]
  pad: { r: 0.47, at: 4.25, h: 0.20 }, // footpad Ø 0.94 [S], centre radius [D]
  probe: 1.71, // [S]
  dps: { gimbal: 2.78, throat: 2.30, exit: 0.95, rT: 0.105, rE: 0.72, rC: 0.20 }, // [E] from thrust/Pc/area ratio
  cabin: { r: 1.17, z0: 0.57, z1: 1.64, y: 4.75 }, // Ø 2.34 × 1.07 [S]; placement [E]
  mid: { x: 0.75, z0: -0.80, z1: 0.57, y0: 3.70, y1: 5.75 }, // 1.37 deep [S], height [E]
  aps: { top: 4.49, exit: 3.30, rE: 0.395, rT: 0.065, tilt: 1.5 }, // 1.19 long, Ø 0.79, 1.5 deg [S]
  apsTank: { r: 0.62, x: 1.50, y: 4.30, z: -0.20 }, // 1.02 m³ spheres [S], outside the midsection; side [E]
  tunnel: { r: 0.41, y0: 5.75, y1: 6.22, z: -0.10 }, // Ø 0.81 [S]
  rcs: { r: 1.72, y: 5.45 }, // quads at the 45 deg corners [S], radius/height [E]
}
const D2R = Math.PI / 180
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n)

export const LM_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  // textured: a metres texture (finish.mjs) at its physical size, white tint; flat colour without a DOM (fitcheck)
  const tex = (name, tx, color, roughness, metalness, kind, extra = {}) => {
    const m = std(name, tx ? 0xffffff : color, roughness, metalness, { map: tx, ...extra })
    if (kind) m.userData.kind = kind
    return m
  }
  // the blankets as flown (LM-5 photos): amber Kapton crumpled in long soft wrinkles, about 1 m of blanket per repeat
  const amber = kaptonTex({ base: '#c8902e', seed: 3, tileM: 1.7, wrinkles: 0.6 })
  const amberDark = kaptonTex({ base: '#a8741c', seed: 4, tileM: 1.7, wrinkles: 0.6 })
  const hBlack = kaptonTex({ base: '#1c1b1a', seed: 6, tileM: 1.5, wrinkles: 0.8 })
  const hSilver = kaptonTex({ base: '#b4b7ba', seed: 7, tileM: 1.5, wrinkles: 0.8 })
  // ascent stage: the grey panels are riveted aluminium sheet in a 0.5 x 0.7 m grid; the black panels black-painted
  const grey = paintPanelTex({ base: '#c4c1b6', panelW: 0.5, panelH: 0.7, seam: 0.6, rivetPitch: 0.04, grime: 0.12, streaks: 0.1, tone: 0.05, seed: 11, tileM: 2.0 })
  const blackP = paintPanelTex({ base: '#2a2b2e', panelW: 0.45, panelH: 0.6, seam: 0.8, rivetPitch: 0.04, grime: 0.15, streaks: 0.1, tone: 0.06, seed: 12, tileM: 1.8 })
  return {
    foil: tex('LM amber Kapton blanket (aluminised inside)', amber, 0xd29a2c, 0.34, 0.9, 'foil'),
    foilDark: tex('LM amber Kapton, shaded fold', amberDark, 0xa8741c, 0.42, 0.85, 'foil'),
    black: tex('LM Inconel / H-film, black', hBlack, 0x1c1c1e, 0.5, 0.55, 'foil'),
    hSilver: tex('LM H-film, silver side out', hSilver, 0xb4b7ba, 0.3, 0.85, 'foil'),
    skin: tex('LM ascent stage aluminium sheet', grey, 0xb4b1a6, 0.45, 0.3, 'paint'),
    skinDark: tex('LM ascent stage black panels', blackP, 0x26272a, 0.55, 0.35, 'paint'),
    silver: std('LM struts, aluminium', 0xc6c9cc, 0.3, 0.9),
    steel: std('LM fittings, steel', 0x6b6f73, 0.45, 0.75),
    ti: std('LM titanium tank', 0x8f959a, 0.38, 0.85),
    tankIn: std('LM tank wall, inside', 0x7d8287, 0.5, 0.6, { side: T.BackSide }),
    cabinIn: std('LM cabin wall, inside', 0x8d949a, 0.7, 0.2, { side: T.BackSide }),
    panel: std('LM instrument panel grey', 0x4a4f54, 0.6, 0.3),
    nozzle: std('LM DPS columbium extension', 0x3d3935, 0.5, 0.7),
    nozzleIn: std('LM nozzle wall, inside', 0x3a2c22, 0.6, 0.6, { side: T.DoubleSide }),
    ablative: std('LM APS ablative nozzle', 0x2a2724, 0.7, 0.2),
    glass: std('LM window (blue-red coated)', 0x1d2540, 0.08, 0.9),
    white: std('LM white paint / plaque', 0xe8e6df, 0.6, 0.0),
    gold: std('LM gold-plated antenna', 0xc9a14a, 0.3, 0.95),
    oxid: std('Nitrogen tetroxide (N2O4)', 0x9a3f1c, 0.08, 0.0, { transparent: true, opacity: 0.86 }),
    fuel: std('Aerozine 50', 0xe9e3c4, 0.08, 0.0, { transparent: true, opacity: 0.8 }),
  }
}

/** opts.mat (from LM_MAT()); returns {root, desc, asc, groups, anchors, tanks, legs, probes, dpsBell, apsBell, rcs} */
export function buildLM(opts = {}) {
  const M = opts.mat ?? LM_MAT()
  const root = new T.Group(); root.name = 'Apollo LM-5 Eagle'
  root.userData = { units: 'metres', origin: 'footpad bottoms on the axis', up: '+y', forward: '+z (NASA +Z)', heightMetres: LM.H, illustration: 'FACTS.md §4; [E] fits flagged in LM' }
  const desc = new T.Group(); desc.name = 'Descent stage'; root.add(desc)
  const asc = new T.Group(); asc.name = 'Ascent stage'; root.add(asc)
  const G = {}
  for (const [k, p] of [['desc', desc], ['tanks', desc], ['dps', desc], ['gear', desc], ['bays', desc], ['asc', asc], ['cabin', asc], ['aps', asc], ['rcs', asc]]) { G[k] = new T.Group(); G[k].name = k; p.add(G[k]) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const box = (g, name, [x0, y0, z0], [x1, y1, z1], mat) => add(g, name, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
  const lathe = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o }

  // ===================================================================== descent stage
  const { beam: B, half: W, deck: D0, IF } = LM
  const OCT = [[W, B], [B, W], [B, -W], [W, -B], [-W, -B], [-B, -W], [-B, W], [-W, B]] // plan, (x, z)
  const prism = (pts, y0, y1) => {
    const s = new T.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath()
    return new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0)
  }
  {
    // the blanket over the sides: each face a quad, the four arm ends and the four diagonal quadrant faces. The blanket
    // billows: each face is a fine grid pushed out (up to ~5 cm) by smooth noise that dies away at its edges, so
    // the corners still meet; the creases themselves are in the Kapton texture.
    const billow = (w, h, amp, seed) => {
      const geo = new T.PlaneGeometry(w, h, Math.max(4, Math.round(w / 0.06)), Math.max(4, Math.round(h / 0.06)))
      const pos = geo.attributes.position
      const n = (x, y) => Math.sin(x * 3.1 + seed) * Math.sin(y * 2.6 + seed * 1.3) + 0.45 * Math.sin((x + 0.7 * y) * 6.3 + seed * 2.1) + 0.25 * Math.sin((x - 1.6 * y) * 11.7 + seed * 0.7)
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i)
        const sm = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
        const ex = sm((w / 2 - Math.abs(x)) / 0.22), ey = sm((h / 2 - Math.abs(y)) / 0.22)
        pos.setZ(i, amp * Math.max(0, ex) * Math.max(0, ey) * Math.max(0.1, 0.55 + 0.45 * n(x, y)))
      }
      geo.computeVertexNormals()
      return geo
    }
    const sideFace = (name, i, y0, y1, mat, out = 0, seed = i) => {
      const [ax, az] = OCT[i], [bx, bz] = OCT[(i + 1) % 8]
      const len = Math.hypot(bx - ax, bz - az)
      const ry = Math.atan2(bx - ax, bz - az) - Math.PI / 2
      const p = add(G.desc, name, billow(len, y1 - y0, /Inconel/.test(name) ? 0.008 : 0.035, seed * 1.7 + 0.3), mat, [(ax + bx) / 2, (y0 + y1) / 2, (az + bz) / 2])
      p.rotation.y = ry
      if (out) p.position.addScaledVector(new T.Vector3(Math.sin(ry), 0, Math.cos(ry)), out)
      return p
    }
    for (let i = 0; i < 8; i++) {
      const diag = i % 2 === 0 // faces 0,2,4,6 are the diagonal quadrant faces
      if (diag) {
        // quadrant faces: amber Kapton, a silver H-film skirt along the bottom (LM-5 photos)
        sideFace('Quadrant blanket (amber Kapton)', i, D0 + 0.26, IF - 0.34, M.foil)
        sideFace('Quadrant skirt (H-film, silver)', i, D0, D0 + 0.26, M.hSilver)
      } else {
        // beam ends (behind each leg): black H-film over the upper part round the outrigger fittings, amber below
        sideFace('Beam-end blanket (amber Kapton)', i, D0, IF - 0.95, M.foil)
        sideFace('Beam-end blanket (H-film, black)', i, IF - 0.95, IF - 0.34, M.black)
      }
      // the upper band of each face: black Inconel mesh panels (stiffer: they hardly billow)
      sideFace('Upper side panel (Inconel mesh, black)', i, IF - 0.34, IF, M.black, 0, i + 11)
    }
    add(G.desc, 'Top deck (Inconel / H-film)', prism(OCT, IF - 0.04, IF), M.black)
    // the base heat shield with the opening for the DPS
    const s = new T.Shape(); OCT.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath()
    const hole = new T.Path(); hole.absarc(0, 0, 0.86, 0, Math.PI * 2, true); s.holes.push(hole)
    add(G.desc, 'Base heat shield (titanium, black blanket)', new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, D0, 0), M.black)
    // the cross: two pairs of parallel beams (seen in the cut), the end bulkheads
    for (const sx of [-1, 1]) {
      markCutaway(box(G.desc, 'Main beam (along z)', [sx * W - 0.02, D0, -B + 0.02], [sx * W + 0.02, IF - 0.04, B - 0.02], M.silver)) // ends 2 cm inside the blanket faces
      markCutaway(box(G.desc, 'Main beam (along x)', [-B + 0.02, D0, sx * W - 0.02], [B - 0.02, IF - 0.04, sx * W + 0.02], M.silver))
    }
    for (const [x, z] of [[0, B], [0, -B], [B, 0], [-B, 0]]) { const cx = x - Math.sign(x) * 0.02, cz = z - Math.sign(z) * 0.02; markCutaway(box(G.desc, 'End bulkhead', [cx - (x ? 0.015 : W), D0, cz - (z ? 0.015 : W)], [cx + (x ? 0.015 : W), IF - 0.04, cz + (z ? 0.015 : W)], M.steel)) } // 2 cm inside the blanket (it poked 1.5 cm through)
    // the bellows of 25-layer H-film round the nozzle, and the ascent-engine blast deflector on the centre top
    add(G.dps, 'Nozzle bellows (H-film)', lathe([[0.86, D0 + 0.02], [0.8, D0 - 0.04], [0.74, D0 - 0.02]], 48), M.black)
    add(G.desc, 'APS blast deflector (titanium, Teflon coated)', new T.CylinderGeometry(0.62, 0.66, 0.05, 48), M.steel, [0, IF + 0.025, 0])
    // the 4 interstage fittings (explosive nuts and bolts)
    for (const [x, z] of [[0.45, 0.72], [-0.45, 0.72], [0.72, -0.62], [-0.72, -0.62]]) add(G.desc, 'Interstage fitting (explosive bolt)', new T.CylinderGeometry(0.06, 0.08, 0.12, 12), M.steel, [x, IF + 0.06, z])
    anchor('bolt', G.desc, 0.72, IF + 0.08, -0.62)
    anchor('desc', G.desc, B, 2.5, 0.0)
  }

  // the DPS tanks: titanium, cylindrical with spherical ends, axis vertical, in the four arm bays
  const tanks = { ox: [], fu: [] }
  {
    const { r, y0, y1, at } = LM.tank
    const prof = (rr, a, b) => {
      const pts = []
      for (const u of range(0, 1, 10)) pts.push([rr * Math.sin(u * Math.PI / 2), a + rr * (1 - Math.cos(u * Math.PI / 2))])
      for (const u of range(0, 1, 10)) pts.push([rr * Math.cos(u * Math.PI / 2), b - rr + rr * Math.sin(u * Math.PI / 2)])
      return pts
    }
    const outer = prof(r, y0, y1), inner = prof(r - 0.012, y0 + 0.012, y1 - 0.012)
    for (const [x, z, kind] of [[0, at, 'ox'], [0, -at, 'ox'], [at, 0, 'fu'], [-at, 0, 'fu']]) {
      const ox = kind === 'ox'
      add(G.tanks, ox ? 'DPS oxidizer tank (N2O4)' : 'DPS fuel tank (Aerozine 50)', lathe(outer, 48), M.ti, [x, 0, z])
      markCutaway(add(G.tanks, 'Tank wall, inside', lathe(inner, 48), M.tankIn, [x, 0, z]))
      const liq = add(G.tanks, ox ? 'N2O4 (oxidizer)' : 'Aerozine 50 (fuel)', lathe(inner.map(([a, b]) => [a - 0.006, b]), 48), ox ? M.oxid : M.fuel, [x, 0, z])
      liq.userData.profile = inner
      tanks[kind].push(liq)
      tube(G.tanks, 'Propellant feed line', [x * 0.62, y0 + 0.05, z * 0.62], [x * 0.18, LM.dps.gimbal - 0.15, z * 0.18], 0.035, M.steel)
    }
    anchor('ox', G.tanks, 0.45, 2.3, LM.tank.at + 0.2)
    anchor('fu', G.tanks, LM.tank.at + 0.3, 2.6, 0.2)
    // supercritical helium (double-walled sphere) and the ambient helium bottle, in quad III
    add(G.tanks, 'Supercritical helium tank (double-walled)', new T.SphereGeometry(0.30, 24, 16), M.ti, [-1.15, 2.35, -1.15])
    add(G.tanks, 'Ambient helium bottle', new T.SphereGeometry(0.16, 16, 12), M.ti, [-1.05, 1.75, -1.32])
    { const d = Math.SQRT1_2; tube(G.tanks, 'Helium tank mount', [-1.15 - 0.27 * d, 2.35, -1.15 - 0.27 * d], [-1.15 - 0.37 * d, 2.35, -1.15 - 0.37 * d], 0.05, M.steel, 12) }
    tube(G.tanks, 'Helium bottle strut', [-1.05, 1.75, -1.32], [-1.15, 2.35, -1.15], 0.03, M.steel, 8)
    anchor('he', G.tanks, -1.15, 2.4, -1.15)
  }

  // the DPS: gimbal ring at the throat end, ablative chamber, columbium radiation-cooled extension (crushable)
  let dpsBell
  {
    const { gimbal, throat, exit, rT, rE, rC } = LM.dps
    const pts = []
    pts.push([0.0, gimbal + 0.12], [0.24, gimbal + 0.12], [0.24, gimbal - 0.05], [rC, gimbal - 0.08], [rC, throat + 0.12])
    for (const u of range(0, 1, 6)) pts.push([rC + (rT - rC) * Math.sin(u * Math.PI / 2), throat + 0.12 - 0.12 * u])
    for (const u of range(0, 1, 24)) pts.push([rT + (rE - rT) * Math.pow(u, 0.62), throat - (throat - exit) * u])
    dpsBell = new T.Group(); dpsBell.name = 'DPS (gimbal ±6°)'; dpsBell.position.set(0, gimbal, 0); G.dps.add(dpsBell); markPivot(dpsBell, 'DPS_gimbal')
    const geo = lathe(pts.map(([r, y]) => [r, y - gimbal]), 64)
    add(dpsBell, 'Descent engine (DPS): chamber and columbium extension', geo, M.nozzle)
    add(dpsBell, 'DPS nozzle, inside', lathe(pts.map(([r, y]) => [Math.max(0, r - 0.01), y - gimbal]), 64), M.nozzleIn)
    add(dpsBell, 'Gimbal ring', new T.TorusGeometry(0.27, 0.03, 8, 48).rotateX(Math.PI / 2), M.steel, [0, 0, 0])
    add(dpsBell, 'Throttle valve / injector', new T.CylinderGeometry(0.16, 0.2, 0.22, 24), M.steel, [0, 0.24, 0])
    anchor('dps', dpsBell, 0.55, exit + 0.35 - gimbal, 0.0)
    anchor('dpsTop', dpsBell, 0.2, 0.15, 0.0)
  }

  // landing gear: 4 cantilever legs (front = ladder leg, rear, both sides)
  const legs = []
  const probes = []
  {
    const P = LM.pad
    for (const [ux, uz, name] of [[0, 1, 'forward'], [0, -1, 'aft'], [1, 0, 'left'], [-1, 0, 'right']]) {
      const g = new T.Group(); g.name = `Landing gear, ${name}`; G.gear.add(g)
      const wx = -uz, wz = ux // lateral
      const at = (r, y, s = 0) => [ux * r + wx * s, y, uz * r + wz * s]
      // outrigger truss at the beam end
      tube(g, 'Outrigger', at(B, IF - 0.1, -0.55), at(B + 0.32, IF - 0.25), 0.045, M.foil)
      tube(g, 'Outrigger', at(B, IF - 0.1, 0.55), at(B + 0.32, IF - 0.25), 0.045, M.foil)
      tube(g, 'Outrigger', at(B, D0 + 0.4, 0), at(B + 0.32, IF - 0.25), 0.045, M.foil)
      // primary strut: upper cylinder (blanketed) and the piston down to the pad's ball joint
      const top = at(B + 0.32, IF - 0.25), foot = at(P.at, P.h + 0.05), mid = at(B + 0.32 + (P.at - B - 0.32) * 0.55, IF - 0.25 + (P.h + 0.05 - IF + 0.25) * 0.55)
      tube(g, 'Primary strut (crushable honeycomb inside)', top, mid, 0.085, M.foil, 16)
      tube(g, 'Primary strut piston', mid, foot, 0.06, M.silver, 16)
      // secondary struts from the lower deck corners to the strut's lower end
      const low = at(B + 0.32 + (P.at - B - 0.32) * 0.72, IF - 0.25 + (P.h + 0.05 - IF + 0.25) * 0.72)
      tube(g, 'Secondary strut', at(B - 0.05, D0 + 0.05, -W), low, 0.04, M.silver)
      tube(g, 'Secondary strut', at(B - 0.05, D0 + 0.05, W), low, 0.04, M.silver)
      tube(g, 'Deployment truss', at(B, D0 + 0.55, 0), low, 0.03, M.foil)
      // footpad: 0.94 m dish, aluminium honeycomb between spun skins
      add(g, 'Footpad ball joint', new T.SphereGeometry(0.075, 16, 12), M.silver, at(P.at, P.h + 0.04))
      add(g, 'Footpad (Ø 0.94 m)', lathe([[0, 0], [0.38, 0.0], [0.47, 0.07], [0.47, 0.12], [0.18, P.h], [0, P.h]], 40), M.silver, at(P.at, 0))
      // contact probe (none on the ladder leg)
      if (name !== 'forward') {
        const pg = new T.Group(); pg.name = 'Contact probe pivot'; pg.position.set(...at(P.at + 0.32, 0.06)); g.add(pg); markPivot(pg, `contact_probe_${name}`)
        tube(pg, 'Lunar surface sensing probe (1.71 m)', [0, 0, 0], [0, -LM.probe, 0], 0.012, M.silver, 6)
        pg.userData.out = [ux, uz]
        probes.push(pg)
      }
      // the leg folds about the primary strut's upper fitting on the outrigger (axis: across the leg)
      markPivot(g, `landing_gear_${name}`, at(B + 0.32, IF - 0.25), [wx, 0, wz])
      legs.push(g)
      anchor('pad_' + name, g, ...at(P.at, 0.2))
    }
    anchor('gear', G.gear, 0, 1.2, 3.3)
    // ladder on the forward primary strut: 9 rungs 0.23 m apart, rails 0.51 m apart, bottom 0.76 m above the pad
    {
      const a = new T.Vector3(0, IF - 0.35, B + 0.38), b = new T.Vector3(0, 0.76 + 0.2, LM.pad.at - 0.12)
      const dir = b.clone().sub(a).normalize(), out = new T.Vector3(0, -dir.z, dir.y).multiplyScalar(-0.11)
      for (const s of [-0.255, 0.255]) tube(G.gear, 'Ladder rail', a.clone().add(out).setX(s).toArray(), b.clone().add(out).setX(s).toArray(), 0.018, M.silver, 8)
      const len = a.distanceTo(b)
      for (let i = 0; i < 9; i++) { const p = b.clone().addScaledVector(dir, -(0.12 + i * 0.23 * len / 2.3)).add(out); tube(G.gear, 'Ladder rung', [-0.255, p.y, p.z], [0.255, p.y, p.z], 0.012, M.silver, 6) }
      anchor('ladder', G.gear, 0.3, 1.8, 3.0)
    }
    // porch over the forward outrigger, 0.81 × 1.14 m, corrugated top
    box(G.gear, 'Porch (0.81 × 1.14 m)', [-0.57, IF + 0.02, B - 0.05], [0.57, IF + 0.06, B + 0.76], M.silver)
    for (const s of [-0.57, 0.57]) tube(G.gear, 'Porch handrail', [s, IF + 0.06, B + 0.7], [s * 0.8, IF + 0.75, B + 0.1], 0.015, M.silver, 6)
  }

  // the quadrant bays: MESA (quad IV, forward, viewer's left), S-band erectable (quad I), EASEP (quad II)
  {
    const quad = (sx, sz) => [sx * (W + B) / 2 * 0.98, sz * (W + B) / 2 * 0.98] // centre of a diagonal face
    // each bay is closed by a blanketed cover laid over the face (a thin pad, the same Kapton as the blanket round it,
    // a darker fold for the stowage doors), not a box standing proud of it
    const face = (g, name, [x, z], sx, sz, w, h, y, mat) => {
      const m = add(g, name, new T.BoxGeometry(w, h, 0.035), mat, [x + sx * 0.035, y, z + sz * 0.035])
      m.rotation.y = Math.atan2(sx, sz); return m
    }
    const [mx, mz] = quad(-1, 1)
    face(G.bays, 'MESA (TV camera, sample boxes, tools)', [mx, mz], -1, 1, 1.0, 1.1, 2.3, M.foilDark)
    anchor('mesa', G.bays, mx - 0.1, 2.4, mz + 0.1)
    const [sx_, sz_] = quad(1, 1)
    face(G.bays, 'S-band erectable antenna stowage', [sx_, sz_], 1, 1, 0.8, 0.9, 2.4, M.foilDark)
    const [ex, ez] = quad(1, -1)
    face(G.bays, 'EASEP bay (seismometer, laser reflector)', [ex, ez], 1, -1, 0.95, 1.0, 2.35, M.foilDark)
    anchor('easep', G.bays, ex + 0.1, 2.4, ez - 0.1)
    // the plaque on the forward leg strut
    add(legs[0], 'Plaque ("We came in peace for all mankind")', new T.PlaneGeometry(0.23, 0.19), M.white, [0, 2.05, B + 0.95])
  }
  // landing radar antenna under the descent stage (aft)
  box(G.desc, 'Landing radar antenna', [-0.35, D0 - 0.12, -1.55], [0.35, D0, -1.0], M.black)
  // 4 RCS plume deflectors on the descent stage under the down-firing jets
  for (const a of [45, 135, 225, 315]) { const r = 1.55; add(G.desc, 'RCS plume deflector', new T.BoxGeometry(0.28, 0.02, 0.28), M.steel, [Math.sin(a * D2R) * r, IF + 0.02, Math.cos(a * D2R) * r]) }

  // ===================================================================== ascent stage
  {
    const c = LM.cabin
    // crew compartment: a cylinder along z (Ø 2.34, 1.07 deep), the front face faceted with the windows and the hatch
    const cyl = add(G.asc, 'Crew compartment (Ø 2.34 m cylinder)', new T.CylinderGeometry(c.r, c.r, c.z1 - c.z0, 48, 1, true).rotateX(Math.PI / 2), M.skin, [0, c.y, (c.z0 + c.z1) / 2])
    add(G.cabin, 'Crew compartment, inside', new T.CylinderGeometry(c.r - 0.03, c.r - 0.03, c.z1 - c.z0, 48, 1, true).rotateX(Math.PI / 2), M.cabinIn, [0, c.y, (c.z0 + c.z1) / 2])
    // front face: a black bulkhead, two canted triangular windows above the 0.81 m square hatch
    const fs = new T.Shape(); fs.absarc(0, 0, c.r, 0, Math.PI * 2, false)
    add(G.asc, 'Front face (black Inconel / H-film)', new T.ExtrudeGeometry(fs, { depth: 0.04, bevelEnabled: false, curveSegments: 48 }), M.skinDark, [0, c.y, c.z1 - 0.02])
    add(G.asc, 'Front hatch (0.81 m square)', new T.BoxGeometry(0.81, 0.81, 0.05), M.skin, [0, c.y - c.r + 0.55, c.z1 + 0.03])
    for (const s of [-1, 1]) {
      const tri = new T.Shape(); tri.moveTo(0, 0); tri.lineTo(s * 0.62, 0.05); tri.lineTo(s * 0.08, 0.62); tri.closePath()
      const w = add(G.asc, 'Triangular window (double pane)', new T.ExtrudeGeometry(tri, { depth: 0.03, bevelEnabled: false }), M.glass, [s * 0.18, c.y + 0.02, c.z1 + 0.03])
      w.rotation.set(-0.35, s * 0.25, 0)
    }
    { const h = Math.sqrt(c.r * c.r - 0.55 * 0.55) + 0.004, dw = add(G.asc, 'Docking window', new T.PlaneGeometry(0.18, 0.28), M.glass, [-0.55, c.y + h, c.z0 + 0.25])
      dw.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(-0.55, h, 0).normalize()) }
    // black panels where the forward RCS quads' plumes sweep the cabin cylinder (LM-5 photos): curved patches on the skin
    for (const sx of [-1, 1]) {
      const dx = sx * Math.sin(45 * D2R) * LM.rcs.r, dy = LM.rcs.y - c.y
      const th = Math.atan2(dx, -dy)
      add(G.asc, 'Cabin side panel by the RCS quad (black)', new T.CylinderGeometry(c.r + 0.006, c.r + 0.006, 0.86, 12, 1, true, th - 0.42, 0.84).rotateX(Math.PI / 2), M.skinDark, [0, c.y, (c.z0 + c.z1) / 2 - 0.05])
    }
    // cabin floor, the two crew stations' panels, the APS cover inside
    box(G.cabin, 'Cabin floor', [-1.0, c.y - c.r + 0.25, c.z0], [1.0, c.y - c.r + 0.3, c.z1], M.panel)
    box(G.cabin, 'Main display panels (CDR, LMP)', [-0.95, c.y - 0.05, c.z1 - 0.18], [0.95, c.y + 0.55, c.z1 - 0.06], M.panel)
    box(G.cabin, 'Side console (DSKY, guidance)', [-0.15, c.y - 0.45, c.z1 - 0.5], [0.15, c.y - 0.05, c.z1 - 0.18], M.panel)
    anchor('cabin', G.cabin, 0.6, c.y + 0.2, c.z1 - 0.3)
    anchor('window', G.asc, -0.4, c.y + 0.35, c.z1 + 0.05)
    anchor('hatch', G.asc, 0.4, c.y - c.r + 0.5, c.z1 + 0.05)
    // the midsection over the APS; aft equipment bay; the tunnel
    const m = LM.mid
    box(G.asc, 'Midsection (pressurised, over the APS)', [-m.x, m.y0, m.z0], [m.x, m.y1, m.z1], M.skin)
    box(G.cabin, 'APS engine cover (inside the cabin)', [-0.36, m.y0 + 0.05, -0.36], [0.36, m.y0 + 0.75, 0.36], M.panel)
    box(G.asc, 'Upper deck over the cabin', [-0.95, c.y + c.r - 0.25, m.z0], [0.95, m.y1, m.z1 + 0.05], M.skin)
    box(G.asc, 'Aft equipment bay (unpressurised rack)', [-0.95, 4.0, -1.64], [0.95, 5.6, m.z0], M.skinDark)
    for (const s of [-1, 1]) add(G.asc, s > 0 ? 'GOX tank' : 'Helium tank', new T.SphereGeometry(0.2, 16, 12), M.ti, [s * 0.5, 4.3, -1.75])
    anchor('aft', G.asc, 0.7, 5.0, -1.7)
    const tu = LM.tunnel
    add(G.asc, 'Docking tunnel (Ø 0.81 m) + overhead hatch', new T.CylinderGeometry(tu.r, tu.r, tu.y1 - tu.y0, 32), M.skin, [0, (tu.y0 + tu.y1) / 2, tu.z])
    add(G.asc, 'Drogue ring', new T.TorusGeometry(tu.r, 0.03, 8, 40).rotateX(Math.PI / 2), M.steel, [0, tu.y1, tu.z])
    anchor('tunnel', G.asc, 0.4, tu.y1, tu.z)
    // the lower ring frame from the interstage plane to the cabin
    for (const [x, z] of [[0.75, 0.55], [-0.75, 0.55], [0.75, -0.75], [-0.75, -0.75]]) tube(G.asc, 'Ascent stage lower frame', [x, IF + 0.02, z], [x * 0.95, m.y0 + 0.05, z * 0.95], 0.04, M.steel)
    box(G.asc, 'Ascent stage base (interstage fittings)', [-0.85, IF, -0.8], [0.85, IF + 0.06, 0.75], M.skinDark)
    // antennas
    const rr = add(G.asc, 'Rendezvous radar dish (Ø 0.61 m)', new T.SphereGeometry(0.31, 24, 10, 0, Math.PI * 2, 0, 0.9), M.gold, [0.0, c.y + c.r + 0.25, c.z0 + 0.55])
    rr.rotation.x = 1.0
    { const d = new T.Vector3(0, 1, 0).applyEuler(rr.rotation), e = rr.position.clone().addScaledVector(d, 0.29)
      tube(G.asc, 'Rendezvous radar mast', [0, c.y + c.r - 0.03, c.z0 + 0.55], e.toArray(), 0.035, M.silver, 10) }
    anchor('rr', G.asc, 0.25, c.y + c.r + 0.3, c.z0 + 0.6)
    tube(G.asc, 'S-band steerable antenna boom', [-0.9, m.y1 - 0.1, -0.5], [-1.25, m.y1 + 0.35, -0.6], 0.025, M.silver)
    const sb = add(G.asc, 'S-band steerable dish (Ø 0.66 m)', new T.SphereGeometry(0.33, 24, 10, 0, Math.PI * 2, 0, 0.85), M.white, [-1.3, m.y1 + 0.5, -0.6])
    sb.rotation.set(0.5, 0, 0.6)
    { const d = new T.Vector3(0, 1, 0).applyEuler(sb.rotation), e = sb.position.clone().addScaledVector(d, 0.335)
      tube(G.asc, 'S-band dish gimbal arm', [-1.25, m.y1 + 0.35, -0.6], e.toArray(), 0.025, M.silver, 8) }
    anchor('sband', G.asc, -1.3, m.y1 + 0.5, -0.6)
    for (const s of [-1, 1]) tube(G.asc, 'VHF in-flight antenna', [s * 0.6, m.y1, -0.4], [s * 0.75, LM.H - 0.05, -0.55], 0.012, M.silver, 6)
    add(G.asc, 'Docking target', new T.CylinderGeometry(0.12, 0.12, 0.3, 12), M.white, [0.55, m.y1 + 0.15, 0.25])
  }
  // APS: fixed (no gimbal), 15.6 kN, tilted 1.5 deg toward +z; the two 1.02 m³ tanks outside the midsection
  let apsBell
  {
    const a = LM.aps
    apsBell = new T.Group(); apsBell.name = 'APS (fixed, 1.5° tilt)'; apsBell.position.set(0, a.top, 0); apsBell.rotation.x = a.tilt * D2R; G.aps.add(apsBell)
    const L = a.top - a.exit
    const pts = [[0, 0], [0.2, 0], [0.2, -0.12], [0.14, -0.3], [a.rT, -0.38]]
    for (const u of range(0, 1, 20)) pts.push([a.rT + (a.rE - a.rT) * Math.pow(u, 0.6), -0.38 - (L - 0.38) * u])
    add(apsBell, 'Ascent engine (APS), ablative', lathe(pts, 48), M.ablative)
    add(apsBell, 'APS nozzle, inside', lathe(pts.map(([r, y]) => [Math.max(0, r - 0.01), y]), 48), M.nozzleIn)
    anchor('aps', apsBell, 0.35, -0.7, 0)
    const t = LM.apsTank
    for (const [s, kind] of [[-1, 'ox'], [1, 'fu']]) {
      const ox = kind === 'ox'
      add(G.aps, ox ? 'APS oxidizer tank (1.02 m³)' : 'APS fuel tank (1.02 m³)', new T.SphereGeometry(t.r, 32, 20), M.ti, [s * t.x, t.y, t.z])
      markCutaway(add(G.aps, 'Tank wall, inside', new T.SphereGeometry(t.r - 0.012, 32, 20), M.tankIn, [s * t.x, t.y, t.z]))
      const prof = range(0, 1, 20).map((u) => [(t.r - 0.02) * Math.sin(u * Math.PI), t.y - (t.r - 0.02) * Math.cos(u * Math.PI)])
      const liq = add(G.aps, ox ? 'N2O4 (APS)' : 'Aerozine 50 (APS)', lathe(prof, 32), ox ? M.oxid : M.fuel, [s * t.x, 0, t.z])
      liq.userData.profile = prof
      tanks['aps' + (ox ? 'Ox' : 'Fu')] = [liq]
      // the tank fairing (skin over the tank, cut away in the section)
      add(G.asc, 'APS tank fairing', new T.SphereGeometry(t.r + 0.06, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), M.skin, [s * t.x, t.y + 0.02, t.z])
      tube(G.aps, 'APS feed line', [s * (t.x - t.r + 0.05), t.y - 0.3, t.z], [s * 0.2, a.top + 0.05, 0], 0.03, M.steel)
    }
    anchor('apsTank', G.aps, -t.x - 0.4, t.y + 0.3, t.z)
  }
  // RCS: 4 quads at the 45 deg corners, 4 thrusters of 445 N each (up, down, two sideways)
  const rcs = []
  {
    const q = LM.rcs
    for (const a of [45, 135, 225, 315]) {
      const g = new T.Group(); g.name = 'RCS quad'; g.position.set(Math.sin(a * D2R) * q.r, q.y, Math.cos(a * D2R) * q.r); g.rotation.y = a * D2R; G.rcs.add(g)
      add(g, 'RCS quad housing', new T.BoxGeometry(0.26, 0.26, 0.2), M.skinDark)
      tube(g, 'RCS quad strut', [0, 0, -0.1], [0, 0, -0.55], 0.03, M.steel)
      const jets = []
      for (const [dx, dy, dz] of [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]]) {
        const n = add(g, 'RCS thruster (445 N)', new T.CylinderGeometry(0.035, 0.07, 0.18, 12), M.nozzle, [dx * 0.2, dy * 0.2, dz * 0.2])
        n.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(dx, dy, dz))
        jets.push(n)
      }
      g.userData.jets = jets
      rcs.push(g)
    }
    anchor('rcs', G.rcs, Math.sin(45 * D2R) * q.r + 0.2, q.y + 0.15, Math.cos(45 * D2R) * q.r)
  }
  // the cabin interior (walls, floor, panels, the APS cover) is seen only in a section
  markCutaway(G.cabin)
  // staging: the ascent stage lifts off the interstage plane (its fittings and explosive nuts)
  markPivot(asc, 'ascent_stage', [0, IF, 0], [0, 1, 0])
  finish(root, opts.finish)
  return { root, desc, asc, groups: G, anchors, tanks, legs, probes, dpsBell, apsBell, rcs }
}
