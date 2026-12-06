// ASTP Docking Module (DM-2, flown on Apollo CSM-111, July 1975): the airlock/adapter between Apollo and Soyuz 19, shared
// by Antrosphere and the teardown pages (browser-safe: three.js only). Numbers and tags: scripts/crafts/ASTP-FACTS.md
// ([S] sourced, [D] derived, [E] read off a photo/drawing, [M] MODEL).
// Frame: +y along the axis from the Apollo end (y = 0, the face of the DM's docking ring that the CSM probe/latches meet)
// to the Soyuz end (the APAS petal tips at y = 3.15 m [S press kit "3.15 m (10 ft 4 in) long"]); +z = "top" (the side
// with the first gas-tank pair and the upper VHF/FM antenna).
//  - pressure vessel: welded aluminium cylinder (5/8 in) [S], Ø 1.38 [E], a tapered bulkhead and tunnel at the Apollo end
//    [S], a machined base and bulkhead at the Soyuz end [S]; outer cover of thin Inconel over MLI on a framework, max
//    Ø 1.42-1.46 [S "1.4 m maximum", 57.5 in on the NASA drawing], silver crinkled with dark tabs [E NASM backup DM];
//  - Apollo end: the drogue (cone) in the tunnel, the docking ring with 12 latch strikes for the CSM's 12 latches [S];
//    hatch 2 behind it; Soyuz end: APAS-75 (apas75.mjs, US unit, hydraulic attenuators, the active one) and hatch 3 [S]
//    (numbering [S MER/SP-4209]: hatch 1 CM tunnel, 2 DM Apollo end, 3 DM Soyuz end, 4 Soyuz BO);
//  - four identical O2/N2 spheres in two pairs under insulated covers (18.9 kg N2, 21.7 kg O2 at 900 psi) [S]; Ø 0.63 [D];
//    pairs on top and bottom along the axis [E drawing, NASM]; opts.tankCovers (default true) hides the bare spheres;
//  - two VHF/FM whips [S drawing], inside: the systems module (panels, VHF/FM, ECS), the MA-010 furnace, two stowage
//    lockers, handholds, floodlights, O2 masks [S list; E/M layout], all marked cutaway.
// buildAstpDM(opts): tankCovers (true), apasExtend (0), hatches 0..1 open (0), finish. Returns {root, groups, anchors,
// mat, apas, setHatches(a2, a3), setDrogue(out), apasFace, drogueFace, dims}.
// buildAstpStack(opts): Soyuz 7K-TM + DM docked at their APAS units (the Apollo CSM goes on drogueFace).
import * as T from 'three'
import { finish, pivot, markCutaway, foilTex } from './finish.mjs'
import { buildAPAS75, APAS, APAS_MAT } from './apas75.mjs'
import { buildSoyuz7KTM } from './soyuz7ktm.mjs'

export const DM = {
  L: 3.15, // [S]
  rV: 0.69, // pressure vessel [E]
  rC: 0.725, // insulation cover: Ø 1.45 [S 1.4 m "maximum" / 57.5 in drawing]
  ring: { y1: 0.14, rOut: 0.5, rIn: 0.405 }, // Apollo-end docking ring [E]
  cone: { y0: 0.14, y1: 0.58 }, // tapered bulkhead [S shape, E size]
  base: 2.42, // Soyuz-end machined base [E]
  apasY: 3.15 - 0.602, // APAS origin: petal tips at 3.15 [D]
  hatch2: 0.44, hatch3: 2.45, rHatch: 0.40, // [M places; passage Ø 0.80 S]
  tank: { r: 0.317, y: [1.38, 2.16], out: 0.08 }, // Ø 0.634 from 10.9 kg O2 at 900 psi, 293 K [D]; places [E]
}
const D2R = Math.PI / 180
const Y = new T.Vector3(0, 1, 0)
const hasDOM = () => typeof document !== 'undefined'
const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(0, r), y)), seg)
const polar = (r, az, y = 0) => new T.Vector3(Math.cos(az * D2R) * r, y, Math.sin(az * D2R) * r)

/** Inconel-over-MLI cover: a smooth silver skin (faint facets, low relief) with seams and the dark fastener tabs along them [E NASM photo] */
function coverTex() {
  const t = foilTex({ base: '#c4c8cc', seed: 17, tileM: 1.4, size: 1024, facets: 300, contrast: 0.45 })
  if (!t) return t
  const g = t.image.getContext('2d'), N = t.image.width, px = N / 1.4
  let s = 11
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  // panel seams: two along (v) and two round (u) per 1.4 m tile, each with tabs every ~0.12 m
  const tab = (x, y, w, h) => { g.fillStyle = `rgb(${92 + 20 * r() | 0},${66 + 12 * r() | 0},${46 + 8 * r() | 0})`; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x - w / 2, y + h / 2 - 2, w, 2) }
  for (const u of [0.02, 0.52]) {
    const x = u * N
    g.fillStyle = 'rgba(60,62,66,0.45)'; g.fillRect(x - 1.5, 0, 3, N)
    for (let y = 0.05 * px; y < N; y += 0.12 * px) tab(x, y, 0.035 * px, 0.045 * px)
  }
  for (const v of [0.3, 0.8]) {
    const y = v * N
    g.fillStyle = 'rgba(60,62,66,0.45)'; g.fillRect(0, y - 1.5, N, 3)
    for (let x = 0.09 * px; x < N; x += 0.12 * px) tab(x, y, 0.045 * px, 0.035 * px)
  }
  t.needsUpdate = true
  return t
}

export const DM_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  const cov = coverTex()
  return {
    cover: std('DM insulation cover (Inconel over MLI)', cov ? 0xffffff : 0xc4c8cc, 0.42, 0.85, { map: cov, side: T.DoubleSide, userData: { kind: 'foil', relief: 0.33 } }), // smooth Inconel skin, not crumpled foil
    frame: std('DM cover framework (aluminium)', 0xaeb3b7, 0.4, 0.8, { userData: { kind: 'brushed' } }),
    vessel: std('DM pressure vessel (welded aluminium)', 0xb6bbbf, 0.4, 0.8, { side: T.DoubleSide, userData: { kind: 'brushed' } }),
    ring: std('DM docking ring (machined aluminium)', 0xc9cdd1, 0.32, 0.85, { side: T.DoubleSide, userData: { kind: 'brushed' } }),
    drogue: std('Drogue cone (aluminium, light grey)', 0xbcc0c2, 0.45, 0.6, { side: T.DoubleSide, userData: { kind: 'brushed' } }),
    steel: std('DM latch strikes and fittings (steel)', 0x8c9196, 0.35, 0.9, { userData: { kind: 'brushed' } }),
    tank: std('O2/N2 storage sphere (polished titanium)', 0xd8dbdd, 0.28, 0.75, { userData: { kind: 'brushed' } }),
    strut: std('Tank support strut (aluminium tube)', 0xa9aeb2, 0.4, 0.8, { userData: { kind: 'brushed' } }),
    whip: std('VHF/FM antenna (white paint)', 0xeeeee8, 0.5, 0.05, { userData: { kind: 'paint' } }),
    dark: std('Black hardware', 0x26282b, 0.55, 0.3),
    hatch: std('DM hatch (aluminium, grey paint)', 0x9aa0a4, 0.5, 0.4, { userData: { kind: 'paint' } }),
    seal: std('Hatch seal (rubber)', 0x18191a, 0.8, 0.0, { userData: { kind: null } }),
    cabin: std('DM interior wall (beige paint)', 0xcdc6b2, 0.7, 0.05, { side: T.DoubleSide, userData: { kind: 'paint' } }),
    panel: std('DM control and display panel (grey paint)', 0x5c6266, 0.55, 0.3, { userData: { kind: 'paint' } }),
    locker: std('Stowage locker (aluminium, grey paint)', 0x8b9094, 0.55, 0.4, { userData: { kind: 'paint' } }),
    furnace: std('MA-010 multipurpose furnace (aluminium case)', 0xa4a9ad, 0.4, 0.75, { userData: { kind: 'brushed' } }),
    lamp: std('DM floodlight lens', 0xfff6e0, 0.2, 0.0, { emissive: 0x000000, userData: { kind: null } }),
    apas: APAS_MAT(),
  }
}

export function buildAstpDM(opts = {}) {
  const M = opts.mat ?? DM_MAT()
  const root = new T.Group(); root.name = 'ASTP Docking Module (DM-2)'
  const grp = (name) => { const g = new T.Group(); g.name = name; root.add(g); return g }
  const G = { body: grp('DM body'), apollo: grp('Apollo end (drogue, hatch 2)'), soyuz: grp('Soyuz end (APAS-75, hatch 3)'), tanks: grp('Gas storage tanks'), inside: grp('Inside') }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = a.isVector3 ? a : new T.Vector3(...a), B = b.isVector3 ? b : new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat)
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); g.add(o); anchors[k] = o; return o }
  const R = DM.ring, C = DM.cone

  // ---------------------------------------------------------------- body: vessel, cover, framework
  {
    const g = G.body
    // the pressure vessel (seen at the ends and in the section): tunnel, tapered bulkhead, cylinder, base
    add(g, 'DM pressure vessel', lathe([[R.rOut - 0.04, R.y1], [R.rOut - 0.02, C.y0 + 0.04], [DM.rV, C.y1], [DM.rV, DM.base], [DM.rV - 0.03, DM.base + 0.03]]), M.vessel)
    // the insulation cover on its framework: cone over the bulkhead, cylinder, a short taper at the Soyuz end
    add(g, 'DM insulation cover', lathe([[R.rOut + 0.012, R.y1 + 0.005], [R.rOut + 0.03, C.y0 + 0.03], [DM.rC, C.y1 + 0.03], [DM.rC, DM.base - 0.03], [DM.rC - 0.035, DM.base + 0.02]], 128), M.cover)
    for (const y of [C.y1 + 0.03, 1.2, 1.8, DM.base - 0.03]) add(g, 'DM cover frame ring', new T.TorusGeometry(DM.rC + 0.004, 0.009, 8, 128).rotateX(Math.PI / 2), M.frame, [0, y, 0])
    // the machined base at the Soyuz end (flange the APAS base sits in)
    add(g, 'DM Soyuz-end machined base', lathe([[DM.rC - 0.035, DM.base + 0.02], [DM.rC - 0.04, DM.base + 0.06], [APAS.rBase + 0.03, DM.base + 0.08], [APAS.rBase + 0.005, DM.base + 0.09]]), M.ring)
    // the inside wall (section only)
    add(g, 'DM, inside', lathe([[R.rIn + 0.005, R.y1], [R.rOut - 0.06, C.y0 + 0.05], [DM.rV - 0.03, C.y1 + 0.02], [DM.rV - 0.03, DM.base]]), M.cabin)
  }

  // ---------------------------------------------------------------- Apollo end: docking ring, 12 latch strikes, drogue, hatch 2
  {
    const g = G.apollo
    add(g, 'DM docking ring (Apollo end)', lathe([[R.rIn, 0.0], [R.rOut - 0.005, 0.0], [R.rOut, 0.005], [R.rOut, R.y1], [R.rIn, R.y1]]), M.ring)
    add(g, 'DM docking ring seal face', new T.RingGeometry(R.rIn + 0.01, R.rOut - 0.02, 96).rotateX(Math.PI / 2), M.ring, [0, -0.0005, 0])
    // the CSM's 12 latches close on the ring's lip: 12 strike plates on the outside [S 12 latches]
    for (let k = 0; k < 12; k++) {
      const az = (k + 0.5) * 30, p = polar(R.rOut + 0.012, az, 0.045)
      const m = add(g, 'Docking latch strike', new T.BoxGeometry(0.05, 0.06, 0.024), M.steel, p.toArray()); m.rotation.y = -az * D2R + Math.PI / 2
    }
    // the drogue: a cone in the tunnel, the probe head's socket at its apex, three mounting lugs [S fn, E size]
    const dp = pivot(g, 'drogue', [0, 0.02, 0], Y) // removable: lift it out along -y
    add(dp, 'Drogue cone', lathe([[R.rIn - 0.004, 0.0], [R.rIn - 0.02, 0.02], [0.08, 0.3], [0.055, 0.32]], 96), M.drogue)
    add(dp, 'Drogue apex socket', new T.CylinderGeometry(0.055, 0.045, 0.07, 32, 1, true), M.steel, [0, 0.355, 0])
    add(dp, 'Drogue socket bottom', new T.CircleGeometry(0.045, 32).rotateX(-Math.PI / 2), M.dark, [0, 0.39, 0])
    for (let k = 0; k < 3; k++) {
      const az = 90 + 120 * k, p = polar(R.rIn - 0.01, az, 0.03)
      const m = add(dp, 'Drogue mounting lug', new T.BoxGeometry(0.06, 0.05, 0.03), M.steel, p.toArray()); m.rotation.y = -az * D2R + Math.PI / 2
    }
    // hatch 2 in the tunnel bulkhead behind the drogue: hinged on its +x edge [M]
    add(g, 'Hatch 2 bulkhead', new T.RingGeometry(DM.rHatch + 0.01, 0.625, 96).rotateX(Math.PI / 2), M.vessel, [0, DM.hatch2, 0])
    add(g, 'Hatch 2 frame ring', new T.TorusGeometry(DM.rHatch + 0.012, 0.012, 8, 96).rotateX(Math.PI / 2), M.ring, [0, DM.hatch2, 0])
    const h2 = pivot(g, 'hatch_2', [DM.rHatch - 0.01, DM.hatch2 + 0.03, 0], [0, 0, 1])
    add(h2, 'Hatch 2', new T.CylinderGeometry(DM.rHatch - 0.01, DM.rHatch - 0.01, 0.04, 64), M.hatch, [-(DM.rHatch - 0.01), -0.01, 0])
    add(h2, 'Hatch 2 seal', new T.TorusGeometry(DM.rHatch - 0.02, 0.008, 6, 64).rotateX(Math.PI / 2), M.seal, [-(DM.rHatch - 0.01), -0.03, 0])
    add(h2, 'Hatch 2 handle', new T.BoxGeometry(0.2, 0.03, 0.03), M.dark, [-(DM.rHatch - 0.01), -0.045, 0])
    add(h2, 'Hatch 2 hinge', new T.CylinderGeometry(0.015, 0.015, 0.16, 10).rotateX(Math.PI / 2), M.steel, [0, 0, 0])
    G.hatch2 = h2; G.drogue = dp
    anchor('drogue', g, 0, -0.4, 0.3)
  }

  // ---------------------------------------------------------------- Soyuz end: APAS-75 (active, US) and hatch 3
  const apas = buildAPAS75({ mat: M.apas, side: 'us', extend: opts.apasExtend ?? 0, name: 'APAS-75 docking unit (DM, hydraulic attenuators)' })
  apas.root.position.y = DM.apasY
  G.soyuz.add(apas.root)
  {
    const g = G.soyuz
    add(g, 'Hatch 3 bulkhead', new T.RingGeometry(DM.rHatch + 0.005, APAS.rBase + 0.004, 96).rotateX(Math.PI / 2), M.vessel, [0, DM.hatch3, 0])
    const h3 = pivot(g, 'hatch_3', [-(DM.rHatch - 0.01), DM.hatch3 - 0.03, 0], [0, 0, 1])
    add(h3, 'Hatch 3', new T.CylinderGeometry(DM.rHatch - 0.01, DM.rHatch - 0.01, 0.04, 64), M.hatch, [DM.rHatch - 0.01, 0.01, 0])
    add(h3, 'Hatch 3 seal', new T.TorusGeometry(DM.rHatch - 0.02, 0.008, 6, 64).rotateX(Math.PI / 2), M.seal, [DM.rHatch - 0.01, 0.03, 0])
    add(h3, 'Hatch 3 handle', new T.BoxGeometry(0.2, 0.03, 0.03), M.dark, [DM.rHatch - 0.01, 0.045, 0])
    add(h3, 'Hatch 3 hinge', new T.CylinderGeometry(0.015, 0.015, 0.16, 10).rotateX(Math.PI / 2), M.steel, [0, 0, 0])
    G.hatch3 = h3
    anchor('apas', g, 0, DM.L + 0.3, 0)
    anchor('apasSide', g, 1.0, DM.apasY + 0.2, 0.6)
  }

  // ---------------------------------------------------------------- gas tanks: two pairs, top (+z) and bottom (-z)
  const covers = []
  {
    const g = G.tanks, T0 = DM.tank, rc = DM.rC + T0.out + T0.r
    for (const [az, gas] of [[90, 'N2'], [270, 'O2']]) {
      const n = polar(1, az)
      for (const y of T0.y) {
        const c = n.clone().multiplyScalar(rc).setY(y)
        add(g, `${gas} storage sphere (900 psi)`, new T.SphereGeometry(T0.r, 40, 24), M.tank, c.toArray())
        add(g, 'Tank girth band', new T.TorusGeometry(T0.r + 0.004, 0.012, 8, 64).rotateX(Math.PI / 2), M.strut, c.toArray())
        add(g, 'Tank boss', new T.CylinderGeometry(0.045, 0.05, 0.05, 16), M.steel, c.clone().addScaledVector(n, T0.r + 0.02).toArray()).quaternion.setFromUnitVectors(Y, n)
        // four struts from the girth band to the cover framework
        for (const [dy, dt] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
          const t = new T.Vector3(-n.z, 0, n.x)
          const a = c.clone().addScaledVector(t, dt * (T0.r - 0.03)).add(new T.Vector3(0, dy * 0.12, 0)).addScaledVector(n, -0.12)
          const b = new T.Vector3(0, y + dy * 0.3, 0).addScaledVector(n, DM.rC * 0.92).addScaledVector(t, dt * 0.28)
          tube(g, 'Tank support strut', a, b, 0.014, M.strut, 8)
        }
        // the gas line down to the vessel
        tube(g, 'Gas line', c.clone().addScaledVector(n, -T0.r + 0.005), new T.Vector3(0, y, 0).addScaledVector(n, DM.rC - 0.005), 0.01, M.steel, 8)
      }
      // the pair's insulated cover (flight): a capsule over both spheres [S "shielded by insulated covers"; shape M]
      const cv = add(g, `Tank pair insulated cover (${gas})`, new T.CapsuleGeometry(T0.r + 0.045, T0.y[1] - T0.y[0], 12, 48), M.cover, n.clone().multiplyScalar(rc).setY((T0.y[0] + T0.y[1]) / 2).toArray())
      cv.scale.set(1, 1, 1.1) // flattened onto the body (its axis is y, n is +-z)
      covers.push(cv)
    }
    if (opts.tankCovers !== false) {
      // covered: the spheres and their hardware are inside, section-only
      for (const m of g.children) if (!/insulated cover/.test(m.name)) markCutaway(m)
    } else for (const cv of covers) g.remove(cv)
    anchor('tanks', g, 0, 1.8, rc + 0.6)
  }

  // ---------------------------------------------------------------- VHF/FM antennas [S drawing]
  {
    const g = G.body
    for (const [az, y, tilt, name] of [[135, 1.78, 0.0, 'upper'], [-45, 1.0, 0.5, 'lower']]) {
      const n = polar(1, az), base = n.clone().multiplyScalar(DM.rC).setY(y)
      const dir = n.clone().add(new T.Vector3(0, -tilt, 0)).normalize()
      add(g, `VHF/FM antenna base (${name})`, new T.CylinderGeometry(0.03, 0.04, 0.05, 12), M.dark, base.clone().addScaledVector(n, 0.02).toArray()).quaternion.setFromUnitVectors(Y, n)
      tube(g, `VHF/FM antenna (${name})`, base.clone().addScaledVector(n, 0.04), base.clone().addScaledVector(n, 0.04).addScaledVector(dir, 0.6), 0.006, M.whip, 6)
      add(g, 'VHF/FM antenna tip', new T.SphereGeometry(0.012, 10, 6), M.whip, base.clone().addScaledVector(n, 0.04).addScaledVector(dir, 0.6).toArray())
    }
  }

  // ---------------------------------------------------------------- inside (section only)
  {
    const g = G.inside
    // the systems module along -x: panels, VHF/FM transceiver, ECS [S list, M layout]
    const sm = add(g, 'DM systems module (control and display panels, VHF/FM, ECS)', new T.BoxGeometry(0.28, 1.2, 0.8), M.locker, [-(DM.rV - 0.03 - 0.14), 1.45, 0])
    add(g, 'DM control and display panel', new T.BoxGeometry(0.02, 0.5, 0.6), M.panel, [-(DM.rV - 0.03 - 0.29), 1.6, 0])
    sm.userData.note = 'systems module'
    add(g, 'MA-010 multipurpose furnace', new T.BoxGeometry(0.36, 0.42, 0.32), M.furnace, [DM.rV - 0.03 - 0.18, 1.2, -0.15])
    for (const [y, z] of [[1.85, 0.2], [1.85, -0.25]]) add(g, 'Stowage locker (TV equipment, LiOH cartridges)', new T.BoxGeometry(0.3, 0.36, 0.34), M.locker, [DM.rV - 0.03 - 0.15, y, z])
    for (const y of [0.8, 2.2]) {
      tube(g, 'Handhold', [0.25, y, DM.rV - 0.11], [-0.25, y, DM.rV - 0.11], 0.012, M.steel, 8)
      for (const x of [0.25, -0.25]) tube(g, 'Handhold post', [x, y, DM.rV - 0.11], [x, y, DM.rV - 0.036], 0.01, M.steel, 8)
    }
    for (const [y, az] of [[0.9, 120], [2.1, 240]]) {
      const n = polar(1, az), p = n.clone().multiplyScalar(DM.rV - 0.06).setY(y)
      add(g, 'Floodlight housing', new T.CylinderGeometry(0.06, 0.06, 0.06, 20), M.dark, p.toArray()).quaternion.setFromUnitVectors(Y, n.clone().negate())
      add(g, 'Floodlight lens', new T.CircleGeometry(0.05, 20), M.lamp, p.clone().addScaledVector(n, -0.031).toArray()).quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n.clone().negate())
    }
    add(g, 'Oxygen mask stowage', new T.BoxGeometry(0.22, 0.14, 0.1), M.locker, [0.3, 2.3, -(DM.rV - 0.03 - 0.05)])
    add(g, 'Fire extinguisher', new T.CapsuleGeometry(0.05, 0.25, 4, 16), M.hatch, [-0.35, 2.25, -(DM.rV - 0.03 - 0.12)])
    add(g, 'Fire extinguisher bracket', new T.BoxGeometry(0.12, 0.04, 0.07), M.steel, [-0.35, 2.25, -(DM.rV - 0.03 - 0.035)])
    add(g, 'J-box (Soyuz audio link)', new T.BoxGeometry(0.16, 0.12, 0.09), M.panel, [0.3, 0.9, -(DM.rV - 0.03 - 0.045)])
    markCutaway(g)
    for (const m of G.body.children) if (/, inside$/.test(m.name)) markCutaway(m)
  }

  const setHatches = (a2 = 0, a3 = 0) => { G.hatch2.rotation.z = a2 * 1.6; G.hatch3.rotation.z = -a3 * 1.6 }
  const setDrogue = (out = 0) => { G.drogue.position.y = 0.02 - out * 0.6 }
  setHatches(opts.hatches ?? 0, opts.hatches ?? 0)
  finish(root, opts.finish)
  return { root, groups: G, anchors, mat: M, apas, setHatches, setDrogue, apasFace: { y: DM.apasY + APAS.yIF, normal: [0, 1, 0] }, drogueFace: { y: 0, normal: [0, -1, 0] }, dims: DM }
}

/**
 * Soyuz 7K-TM and the DM docked at their APAS units (both guide rings retracted, petals interleaved), Soyuz frame:
 * +y up the Soyuz axis, the DM beyond its APAS with its Apollo end at stack.drogueY (the CSM's docking face).
 * opts.soyuz / opts.dm pass through. Returns {root, soyuz, dm, drogueY}.
 */
export function buildAstpStack(opts = {}) {
  const soyuz = buildSoyuz7KTM(opts.soyuz ?? {})
  const dm = buildAstpDM(opts.dm ?? {})
  const root = new T.Group(); root.name = 'Apollo-Soyuz stack (Soyuz 19 + DM)'
  root.add(soyuz.root)
  const w = new T.Group(); w.name = 'DM (docked)'; root.add(w)
  // DM flipped end for end (its +y down the Soyuz axis), turned 30 deg so its petals sit between the Soyuz petals
  w.position.y = soyuz.apasFace.y + dm.apasFace.y
  w.rotation.y = Math.PI / 6
  dm.root.rotation.x = Math.PI
  w.add(dm.root)
  return { root, soyuz, dm, drogueY: w.position.y }
}
