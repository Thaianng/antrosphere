// Sputnik 1 (PS-1), outside and in, shared by Antrosphere and the teardown page (browser-safe: three.js only).
// Metres; sphere centre at the origin, +y = the front pole (the antenna hemisphere; it points up the rocket in the
// nose and along the flight path in orbit). Numbers: lib3d/craft/REFERENCES.md section 1 and teardown/r7-shared/FACTS.md
// section 5: one 2 mm AMg6 pressure shell (two halves, the front one smaller, 36 M8 studs on the joint frames), a 1 mm
// heat screen over the front half only, dry nitrogen at 1.3 atm; inside, the octagonal power unit (450 across the flats
// x 270 along the axis, 51 kg, three silver-zinc packs) with the D-200 transmitter block (100 x 130 x 390) in its
// central hole, the fan and diffuser in the rear half, the thermal and pressure switches, the separation switch on the
// rear pole. Four whip antennas (2 x 2.4 m, 2 x 2.9 m) root on the front half, 35 deg from the axis when deployed,
// folded back tighter inside the rocket's conical adapter under 8 latches (TSR). fold(k): 0 deployed, 1 stowed.
import * as T from 'three'
import { finish, pivot, markPivot, markCutaway } from './finish.mjs'

export const PS1 = {
  R: 0.29, // outer radius (0.580 m)
  shell: 0.002, // AMg6 pressure shell
  screen: 0.001, // heat screen over the front half
  joint: 0.04, // the joint sits this far forward of the equator (the front half is the smaller) [E 30-50 mm]
  studs: 36,
  antennas: [[2.4, 0], [2.4, 180], [2.9, 90], [2.9, 270]], // length m, azimuth deg about +y (0 = +x)
  rootPolar: 52, // degrees from the front pole [E, NASM photos]
  sweep: 35, // deployed: degrees from the aft axis (the two arms of a pair 70 deg apart)
  stow: 21, // stowed: along the adapter cone's 23 deg half-angle, a little inside it [E]
  power: { flats: 0.45, h: 0.27 }, // octagonal power unit
  tx: [0.10, 0.39, 0.13], // transmitter block: x, along the axis, z
  massKg: 83.6,
}
const D2R = Math.PI / 180

export const SPUTNIK_MAT = () => {
  const std = (name, color, roughness, metalness = 0, extra = {}) => new T.MeshStandardMaterial({ name, color, roughness, metalness, ...extra })
  return {
    // mirror-polished: no paint relief (userData.kind null), just a whisper of roughness
    shell: std('PS-1 polished AMg6 shell', 0xd9dde0, 0.1, 1.0, { envMapIntensity: 1.2, userData: { kind: null } }),
    shellIn: std('PS-1 shell inside (anodised)', 0x9aa0a4, 0.5, 0.7, { side: T.BackSide }),
    rod: std('PS-1 antenna rod (spring steel)', 0xc4c8cc, 0.2, 1.0),
    dark: std('PS-1 fittings', 0x26282a, 0.45, 0.5),
    battery: std('PS-1 power unit case (silver-zinc packs)', 0x6f7a6a, 0.55, 0.35),
    cell: std('PS-1 battery cells', 0x9b8a5a, 0.6, 0.2),
    tx: std('PS-1 D-200 transmitter block', 0x3d4a5c, 0.5, 0.4),
    copper: std('PS-1 cable / copper', 0xa8693a, 0.4, 0.8),
    fan: std('PS-1 fan', 0x8a9096, 0.4, 0.7),
  }
}

/** returns {root, groups:{shell, inside, ant}, fold(k), anchors} */
export function buildSputnik(opts = {}) {
  const M = opts.mat ?? SPUTNIK_MAT()
  const root = new T.Group(); root.name = 'Sputnik 1 (PS-1)'
  root.userData = { units: 'metres', origin: 'sphere centre', up: '+y = front pole (antennas)', diameterMetres: 2 * PS1.R, massKg: PS1.massKg }
  const G = { shell: new T.Group(), inside: new T.Group(), ant: new T.Group() }
  for (const [k, g] of Object.entries(G)) { g.name = k; root.add(g) }
  const add = (g, name, geo, mat, at = [0, 0, 0]) => { const m = new T.Mesh(geo, mat); m.name = name; m.position.set(...at); g.add(m); return m }
  const Y = new T.Vector3(0, 1, 0)
  const tube = (g, name, a, b, r, mat, sides = 10) => {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A)
    const m = add(g, name, new T.CylinderGeometry(r, r, d.length(), sides), mat, A.clone().add(B).multiplyScalar(0.5).toArray())
    m.quaternion.setFromUnitVectors(Y, d.normalize()); return m
  }
  const anchors = {}
  const anchor = (k, g, x, y, z) => { const o = new T.Object3D(); o.name = `anchor_${k}`; o.position.set(x, y, z); g.add(o); anchors[k] = o }
  const R = PS1.R
  // the two half-shells: the front one (above the joint) and the rear one; each a thin double-sided skin
  // each half in its own pivot at the joint plane (the shell opens there on the bench); meshes relative to the joint
  const halves = { front: pivot(G.shell, 'front_half_shell', [0, PS1.joint, 0], [0, 1, 0]), rear: pivot(G.shell, 'rear_half_shell', [0, PS1.joint, 0], [0, -1, 0]) }
  const cap = (g, name, th0, th1, r, mat) => add(g, name, new T.SphereGeometry(r, 96, 48, 0, Math.PI * 2, th0, th1 - th0), mat, [0, -PS1.joint, 0])
  const thJ = Math.acos(PS1.joint / R) // polar angle of the joint from +y
  cap(halves.front, 'Front half-shell (2 mm AMg6)', 0, thJ, R, M.shell)
  cap(halves.rear, 'Rear half-shell (2 mm AMg6)', thJ, Math.PI, R, M.shell)
  markCutaway(cap(halves.front, 'Front half-shell, inside', 0, thJ, R - PS1.shell, M.shellIn))
  markCutaway(cap(halves.rear, 'Rear half-shell, inside', thJ, Math.PI, R - PS1.shell, M.shellIn))
  cap(halves.front, 'Heat screen (1 mm, front half only)', 0, thJ - 0.03, R + 0.0016, M.shell)
  // the joint frames: a flange ring each side, 36 studs through them
  const rJ = Math.sqrt(R * R - PS1.joint ** 2)
  add(G.shell, 'Joint frames (stykovochnye shpangouty)', new T.TorusGeometry(rJ + 0.002, 0.006, 8, 192).rotateX(Math.PI / 2), M.shell, [0, PS1.joint, 0])
  for (let i = 0; i < PS1.studs; i++) {
    const a = (i / PS1.studs) * Math.PI * 2
    add(G.shell, 'M8 stud', new T.CylinderGeometry(0.004, 0.004, 0.022, 8), M.dark, [Math.cos(a) * (rJ + 0.004), PS1.joint, Math.sin(a) * (rJ + 0.004)])
  }
  // separation switch boss on the rear pole, fill valve near it, the cable entry
  add(G.shell, 'Separation switch (rear pole)', new T.CylinderGeometry(0.03, 0.034, 0.016, 32), M.dark, [0, -R - 0.004, 0])
  add(G.shell, 'Nitrogen fill valve', new T.CylinderGeometry(0.012, 0.014, 0.014, 16), M.dark, [0.12, -R * 0.89, 0.06]).lookAt(0, 0, 0)
  anchor('shell', G.shell, R * 0.7, R * 0.7, 0)

  // ---------------- inside: the power unit, the transmitter in its hole, fan and switches
  {
    const P = PS1.power
    const rc = P.flats / 2 / Math.cos(Math.PI / 8) // circumradius of the octagon
    const oct = new T.CylinderGeometry(rc, rc, P.h, 8, 1, false, Math.PI / 8)
    add(G.inside, 'Power unit: octagonal case, 3 silver-zinc packs (51 kg)', oct, M.battery)
    // the three packs as cell rows visible on the cut face: 5 big filament cells + rows of small anode cells
    for (let i = 0; i < 3; i++) {
      const a = (i * 120 + 30) * D2R
      add(G.inside, 'Battery pack (silver-zinc)', new T.BoxGeometry(0.11, P.h - 0.03, 0.15), M.cell, [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14]).rotation.y = -a
    }
    const [tx, ty, tz] = PS1.tx
    add(G.inside, 'D-200 transmitter block (20.005 + 40.002 MHz, 1 W)', new T.BoxGeometry(tx, ty, tz), M.tx, [0, 0.01, 0])
    for (const y of [0.15, -0.13]) add(G.inside, 'Shock mount', new T.BoxGeometry(0.14, 0.012, 0.16), M.dark, [0, y + 0.01, 0])
    // bracket from the transmitter to the front half (ZS)
    tube(G.inside, 'Transmitter bracket', [0, 0.205, 0], [0, R - 0.01, 0], 0.012, M.dark)
    for (const a of [0, 120, 240]) tube(G.inside, 'Bracket strut', [0, 0.2, 0], [Math.cos(a * D2R) * 0.12, Math.sqrt(R * R - 0.12 ** 2) - 0.02, Math.sin(a * D2R) * 0.12], 0.006, M.dark)
    // fan and diffuser in the rear half, blowing the nitrogen along the shell
    add(G.inside, 'Fan duct', new T.CylinderGeometry(0.045, 0.045, 0.05, 24), M.fan, [0, -0.2, 0])
    add(G.inside, 'Diffuser cone', new T.CylinderGeometry(0.045, 0.1, 0.035, 32, 1, true), M.fan, [0, -0.24, 0]).material = M.fan
    const fan = new T.Group(); fan.name = 'Fan rotor'; fan.position.set(0, -0.2, 0); G.inside.add(fan)
    for (let i = 0; i < 5; i++) add(fan, 'Fan blade', new T.BoxGeometry(0.075, 0.004, 0.018).rotateX(0.5).translate(0.038, 0, 0), M.fan).rotation.y = i * 72 * D2R
    add(G.inside, 'DTK-34 thermal switch', new T.CylinderGeometry(0.018, 0.018, 0.04, 16), M.copper, [0.03, 0.01 + ty / 2 + 0.019, 0.03])
    add(G.inside, 'Barometric switch', new T.CylinderGeometry(0.02, 0.02, 0.025, 16), M.copper, [-0.08, 0.19, -0.04])
    // cables from the packs to the transmitter and on to the four antenna roots
    for (const p of PS1.antennas) {
      const a = p[1] * D2R, th = PS1.rootPolar * D2R
      tube(G.inside, 'Antenna feed cable', [Math.cos(a) * 0.04, 0.19, Math.sin(a) * 0.04], [Math.cos(a) * Math.sin(th) * (R - 0.01), Math.cos(th) * (R - 0.01), Math.sin(a) * Math.sin(th) * (R - 0.01)], 0.003, M.copper, 6)
    }
    G.inside.userData.fan = fan
  }
  anchor('power', G.inside, 0.18, 0.02, 0.1)
  anchor('tx', G.inside, 0, 0.17, 0.06)
  anchor('fan', G.inside, 0, -0.22, 0.05)

  // ---------------- antennas: hinge at the root, rod along the hinge's local -y; fold() turns the hinge
  const hinges = []
  for (const [L, az] of PS1.antennas) {
    const a = az * D2R, th = PS1.rootPolar * D2R
    const radial = new T.Vector3(Math.cos(a), 0, Math.sin(a))
    const rootP = new T.Vector3(0, Math.cos(th), 0).addScaledVector(radial, Math.sin(th)).multiplyScalar(R)
    add(G.ant, 'Antenna saddle', new T.CylinderGeometry(0.016, 0.016, 0.014, 20), M.dark, rootP.toArray()).quaternion.setFromUnitVectors(Y, rootP.clone().normalize())
    const h = new T.Group(); h.name = `Antenna hinge (${L} m, az ${az})`; markPivot(h, `antenna_${L}m_az${az}`); h.position.copy(rootP).addScaledVector(rootP.clone().normalize(), 0.012); G.ant.add(h)
    const rod = new T.Group(); rod.name = `Antenna (${L} m) rod`; h.add(rod)
    const seg = (y0, y1, r) => add(rod, `Antenna (${L} m)`, new T.CylinderGeometry(r, r, y1 - y0, 10).translate(0, -(y0 + y1) / 2, 0), M.rod)
    add(rod, 'Hinge block', new T.BoxGeometry(0.028, 0.06, 0.022).translate(0, -0.02, 0), M.dark)
    seg(0.0, 0.62, 0.0055); seg(0.62, 1.5, 0.0042); seg(1.5, L, 0.0032)
    hinges.push({ h, radial, L })
  }
  const fold = (k) => {
    // the rod lies at an angle s from the aft axis (-y), leaning out along its radial
    const s = (PS1.sweep + (PS1.stow - PS1.sweep) * Math.min(1, Math.max(0, k))) * D2R
    for (const { h, radial } of hinges) {
      const dir = new T.Vector3(0, -Math.cos(s), 0).addScaledVector(radial, Math.sin(s))
      h.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir)
    }
  }
  fold(0)
  anchor('ant', G.ant, Math.sin(PS1.sweep * D2R) * 1.2, -Math.cos(PS1.sweep * D2R) * 1.2, 0)
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true } })
  finish(root, opts.finish)
  return { root, groups: G, fold, anchors, halves }
}
