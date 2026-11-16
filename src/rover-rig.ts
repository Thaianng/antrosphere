import * as THREE from 'three'

/**
 * Rocker-bogie rig for models/perseverance.glb (rebuilt in Blender, 16/11/2026).
 * Rover frame: +z front, +x left, +y up. Each side has a rocker (body pivot → front wheel and bogie pivot)
 * and a bogie (middle and rear wheel); the corner wheels steer about vertical axes. The differential keeps the
 * two rockers equal and opposite relative to the body, so the body pitches by their average.
 */
export interface RoverRig {
  /** Roll the wheels on by `distance` metres (negative backs up) and set corner steering in radians (+ turns left). */
  drive(distance: number, steer?: number): void
  /** Put the rover at (x, z) heading `yaw` (radians about +y; 0 faces +z) and settle all six wheels onto the ground. */
  settle(heightAt: (x: number, z: number) => number, x: number, z: number, yaw: number): void
  /** Solved joint angles (radians) and the largest wheel gap to the ground after the last settle, in metres. */
  readonly state: { pitch: number, roll: number, rocker: number, bogieL: number, bogieR: number, gap: number }
}

export const WHEEL_RADIUS = 0.263
const SIDES = ['L', 'R'] as const, WHEELS = ['LF', 'LM', 'LB', 'RF', 'RM', 'RB'] as const

export function rigRover(root: THREE.Object3D): RoverRig | null {
  const node = (name: string) => root.getObjectByName(name)
  const rocker = SIDES.map(s => node('rig_rocker_' + s)), bogie = SIDES.map(s => node('rig_bogie_' + s))
  const wheels = WHEELS.map(w => node('wheel_' + w)), steers = WHEELS.map(w => node('rig_steer_' + w))
  const diff = node('rig_diff')
  if ([...rocker, ...bogie, ...wheels].some(n => !n)) return null
  // Ancestor chain from just below the root down to each wheel, so a solve step only recomposes ~4 matrices.
  const chain = wheels.map(w => { const c: THREE.Object3D[] = []; for (let o = w!; o !== root; o = o.parent!) c.unshift(o); return c })
  let spin = 0, steer = 0
  // Unknowns: body height, pitch, roll, rocker (left; right is its negative), bogie left, bogie right.
  const q = [0, 0, 0, 0, 0, 0], state = { pitch: 0, roll: 0, rocker: 0, bogieL: 0, bogieR: 0, gap: 0 }
  const limits = [Infinity, .5, .5, .35, .5, .5]
  const m = new THREE.Matrix4(), base = new THREE.Matrix4(), v = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ')
  let px = 0, pz = 0, yaw = 0, started = false

  const apply = (p: number[]): void => {
    e.set(p[1], yaw, p[2]); root.quaternion.setFromEuler(e); root.position.set(px, p[0], pz); root.updateMatrix()
    rocker[0]!.rotation.x = p[3]; rocker[1]!.rotation.x = -p[3]
    bogie[0]!.rotation.x = p[4]; bogie[1]!.rotation.x = p[5]
    for (const n of [...rocker, ...bogie]) n!.updateMatrix()
    if (diff) { diff.rotation.y = -.15 * p[3]; diff.updateMatrix() }
  }
  const residual = (ground: (x: number, z: number) => number, out: number[]): void => {
    base.copy(root.parent ? root.parent.matrixWorld : m.identity()).multiply(root.matrix)
    chain.forEach((c, i) => {
      m.copy(base); for (const o of c) m.multiply(o.matrix)
      v.setFromMatrixPosition(m); out[i] = v.y - WHEEL_RADIUS - ground(v.x, v.z)
    })
  }

  const r0 = new Array(6).fill(0), r1 = new Array(6).fill(0), J = Array.from({ length: 6 }, () => new Array(6).fill(0))
  return {
    state,
    drive(distance, s = steer) {
      spin += distance / WHEEL_RADIUS; steer = s
      wheels.forEach(w => { w!.rotation.x = spin })
      steers.forEach((n, i) => { if (n) n.rotation.y = WHEELS[i].endsWith('F') ? s : WHEELS[i].endsWith('B') ? -s : 0 })
    },
    settle(ground, x, z, heading) {
      px = x; pz = z; yaw = heading
      if (!started) { q[0] = ground(x, z); started = true } // first call: start level on the ground under the centre
      for (const n of steers) n?.updateMatrix(); for (const w of wheels) w!.updateMatrix()
      // Damped Gauss-Newton; warm-started from the last pose, so a rover driving along needs 2–3 steps.
      for (let it = 0; it < 6; it++) {
        apply(q); residual(ground, r0)
        if (Math.max(...r0.map(Math.abs)) < 2e-4) break
        for (let j = 0; j < 6; j++) {
          const h = 1e-3, keep = q[j]; q[j] += h; apply(q); residual(ground, r1); q[j] = keep
          for (let i = 0; i < 6; i++) J[i][j] = (r1[i] - r0[i]) / h
        }
        const A = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => { let s = i === j ? 1e-5 : 0; for (let k = 0; k < 6; k++) s += J[k][i] * J[k][j]; return s }))
        const b = Array.from({ length: 6 }, (_, i) => { let s = 0; for (let k = 0; k < 6; k++) s -= J[k][i] * r0[k]; return s })
        const d = solve(A, b)
        for (let j = 0; j < 6; j++) q[j] = THREE.MathUtils.clamp(q[j] + d[j], -limits[j], limits[j])
      }
      apply(q); residual(ground, r0)
      Object.assign(state, { pitch: q[1], roll: q[2], rocker: q[3], bogieL: q[4], bogieR: q[5], gap: Math.max(...r0.map(Math.abs)) })
      root.updateMatrixWorld(true)
    },
  }
}

/** Gaussian elimination with partial pivoting for the small normal equations. */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r
    ;[A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]]
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; for (let k = c; k < n; k++) A[r][k] -= f * A[c][k]; b[r] -= f * b[c] }
  }
  const x = new Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = s / A[r][r] }
  return x
}
