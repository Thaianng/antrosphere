// The visiting vehicles of 2 December 2025 at silhouette level (FACTS §1.3), each built along +y from its docking or
// berthing face at y = 0, in true metres. Shapes [E] from photos; envelopes [S]/[E] as tagged in FACTS:
//   Soyuz MS / Progress MS  ~7.2-7.5 m, Ø 2.72 m service module, array span ~10.6 m [E]
//   HTV-X                   8.0 m, Ø 4.4 m, arrays 18.2 m tip to tip [S]/[E]
//   Cygnus XL               ~7.9 m [E], Ø ~3.07 m [S], two round UltraFlex arrays [E] (Ø 3.7 m [M])
// The two Dragons come from dragon.mjs (C206, the real Crew-11 capsule; CRS-33 drawn with the same outer shape [M]).
// Each returns a Group whose meshes use the material keys of the station's exterior set (mat(key)).
import * as T from 'three'
import { V, TAU, bucket, lathe, rod, boxAt, face } from './iss-kit.mjs'

const docking = (B, probe = true) => {
  // the SSVP active docking unit: a ring and, on the active side, the probe [E]
  B.add('metal', lathe([[0.55, 0], [0.62, 0], [0.62, 0.18], [0.5, 0.3], [0.5, 0.42]], 32))
  if (probe) B.add('metal', rod(V(0, 0.02, 0), V(0, 0.4, 0), 0.06, 8))
}
/** a rigid wing of `n` panels from x = x0 outward along +x (side ±1), at height y, panel w x h */
function wing(B, side, x0, y, len, w, n = 4) {
  B.add('metal', rod(V(side * x0, y, 0), V(side * (x0 + 0.35), y, 0), 0.04, 6))
  const pl = (len - 0.35) / n
  for (let i = 0; i < n; i++) {
    const cx = side * (x0 + 0.35 + pl * (i + 0.5))
    B.add('solar', face(V(cx, y, 0.004), V(1, 0, 0), V(0, 1, 0), pl - 0.04, w, V(0, 0, 1), [0, 0, 1, 2]))
    B.add('solarBack', face(V(cx, y, -0.004), V(1, 0, 0), V(0, 1, 0), pl - 0.04, w, V(0, 0, -1)))
  }
  B.add('metal', boxAt(V(side * (x0 + len / 2 + 0.17), y, 0), V(1, 0, 0), V(0, 1, 0), len - 0.35, 0.04, 0.03))
}

/** Soyuz MS: orbital module (BO), descent module (SA), instrument-assembly module (PAO), two 4-panel wings */
export function soyuzMS(mat, { progress = false } = {}) {
  const B = bucket(progress ? 'Progress MS' : 'Soyuz MS')
  docking(B)
  if (!progress) {
    B.add('soyuzGreen', lathe([[0.5, 0.42], [0.85, 0.55], [1.08, 1.05], [1.13, 1.7], [1.06, 2.3], [0.88, 2.72], [0.72, 2.95]], 40))
    B.add('soyuzGreen', lathe([[0.72, 2.95], [0.8, 3.1], [1.0, 3.8], [1.085, 4.7], [1.085, 5.05], [0.95, 5.12]], 40))
    // Kurs antennas on the BO and the periscope bump on the SA [E]
    for (const a of [0, 2.1, 4.2]) {
      const p = V(Math.cos(a) * 1.08, 1.4, Math.sin(a) * 1.08)
      B.add('metal', rod(p, p.clone().multiplyScalar(1.5).setY(1.6), 0.02, 5))
    }
    B.add('soyuzGreen', boxAt(V(0, 4.0, 1.05), V(1, 0, 0), V(0, 1, 0), 0.3, 0.4, 0.2))
  } else {
    B.add('white', lathe([[0.5, 0.42], [0.9, 0.55], [1.1, 0.9], [1.1, 2.9], [0.95, 3.05]], 40))
    B.add('grey', lathe([[0.95, 3.05], [0.95, 3.4], [1.12, 3.9], [1.12, 4.9], [1.0, 5.05]], 40))
    B.add('metal', rod(V(0, 1.6, 1.1), V(0, 1.6, 1.55), 0.03, 6))
  }
  const y0 = progress ? 5.05 : 5.12
  B.add('grey', lathe([[0.95, y0], [1.12, y0 + 0.15], [1.12, y0 + 0.5], [1.36, y0 + 0.75], [1.36, y0 + 2.0], [1.26, y0 + 2.2], [0, y0 + 2.2]], 40))
  // the radiator band round the PAO (white with dark stripes, MODEL)
  B.add('radiator', new T.CylinderGeometry(1.365, 1.365, 0.9, 40, 1, true).translate(0, y0 + 1.25, 0))
  const yw = y0 + 1.6
  for (const s of [-1, 1]) wing(B, s, 1.33, yw, 3.95, 1.2, 4)
  const g = B.meshes(mat, new T.Group())
  g.name = progress ? 'Progress MS' : 'Soyuz MS'
  return g
}

/** HTV-X: CBM, the pressurised logistics module, the service module, two arrays */
export function htvx(mat) {
  const B = bucket('HTV-X1')
  B.add('metal', lathe([[0.95, 0], [1.05, 0], [1.05, 0.25], [1.0, 0.3]], 40))
  B.add('white', lathe([[1.0, 0.3], [1.6, 0.45], [2.2, 0.95], [2.2, 4.4], [2.15, 4.5]], 48))
  B.add('grey', lathe([[2.15, 4.5], [2.2, 4.6], [2.2, 7.55], [1.8, 7.95], [0, 8.0]], 48))
  // the dark band of the service module's equipment panels (MODEL)
  B.add('dark', new T.CylinderGeometry(2.205, 2.205, 1.4, 48, 1, true).translate(0, 6.1, 0))
  for (const s of [-1, 1]) {
    B.add('metal', rod(V(s * 2.15, 6.6, 0), V(s * 2.6, 6.6, 0), 0.06, 6))
    const n = 5
    const len = 6.9 - 0.45
    for (let i = 0; i < n; i++) {
      const cx = s * (2.6 + (len / n) * (i + 0.5))
      B.add('solar', face(V(cx, 6.6, 0.004), V(1, 0, 0), V(0, 0, 1).cross(V(1, 0, 0)).normalize(), len / n - 0.05, 2.5, V(0, 0, 1), [0, 0, 1, 3]))
      B.add('solarBack', face(V(cx, 6.6, -0.004), V(1, 0, 0), V(0, 1, 0), len / n - 0.05, 2.5, V(0, 0, -1)))
    }
  }
  const g = B.meshes(mat, new T.Group())
  g.name = 'HTV-X1'
  return g
}

/** Cygnus XL: CBM, the pressurised cargo module, the service module, two round UltraFlex arrays */
export function cygnusXL(mat) {
  const B = bucket('Cygnus XL')
  B.add('metal', lathe([[0.95, 0], [1.05, 0], [1.05, 0.25], [1.0, 0.3]], 40))
  B.add('cygnus', lathe([[1.0, 0.3], [1.3, 0.42], [1.535, 0.85], [1.535, 5.6], [1.42, 5.8]], 48))
  B.add('kapton', lathe([[1.42, 5.8], [1.42, 7.1], [1.1, 7.6], [0.5, 7.9], [0, 7.9]], 40))
  for (const s of [-1, 1]) {
    const hub = V(s * 1.42, 6.6, 0)
    const c = V(s * (1.42 + 0.5 + 1.85), 6.6, 0)
    B.add('metal', rod(hub, c.clone().setX(s * (1.42 + 0.5)), 0.05, 6))
    // the fan: 10 gores (dark blue cells) round a hub, edge-on to the boom's axis
    const fan = new T.CircleGeometry(1.85, 30)
    fan.translate(c.x, c.y, 0.006)
    B.add('fan', fan)
    const back = new T.CircleGeometry(1.85, 30).rotateY(Math.PI)
    back.translate(c.x, c.y, -0.006)
    B.add('solarBack', back)
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * TAU
      B.add('metal', rod(c, c.clone().add(V(Math.cos(a) * 1.85, Math.sin(a) * 1.85, 0.01)), 0.012, 4))
    }
  }
  const g = B.meshes(mat, new T.Group())
  g.name = 'Cygnus XL'
  return g
}
