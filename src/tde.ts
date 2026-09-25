// A Sun-like star torn apart by a supermassive black hole (Sagittarius A*, 4.3 million M☉, unless told otherwise).
// Units: the hole's Schwarzschild radius rs (12.7 million km for Sgr A*) and rs/c (42.4 s), so GM = 1/2.
// The star falls in on a parabola and holds together until the tidal radius; from there every parcel of gas is a test
// particle in the Paczyński–Wiita potential (ISCO at 3 rs, strong apsidal precession near the hole). About half the gas
// is bound and comes back months later; where the returning stream crosses itself it shocks and settles into a disk
// at ~2 pericentre radii (modelled as: circularise on the second pericentre passage), then drains into the hole.
const GM = 0.5
const BETA = 1.2 // penetration factor: pericentre = R_T / β
const R0 = 150 // start of the plunge

export const St = { Star: 0, Free: 1, Disk: 2, Gone: 3 } as const

/** Pseudo-random numbers with a seed, so the self-check is repeatable. */
function rng(seed: number) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646 }

/** mass in M☉. A lighter hole has a smaller rs, so the star and its tidal radius are bigger in rs units. */
export function makeTDE(N: number, seed = 7, mass = 4.3e6) {
  const rsKm = 2.953 * mass, tauS = rsKm / 299792.458 // km, and seconds per time unit
  const R_STAR = 695700 / rsKm // 0.055 rs for Sgr A*
  const R_T = R_STAR * Math.cbrt(mass) // tidal radius, ~8.9 rs for Sgr A*
  const rand = rng(seed)
  const pos = new Float64Array(N * 3), vel = new Float64Array(N * 3), off = new Float64Array(N * 3)
  const st = new Uint8Array(N), peri = new Uint8Array(N), rv = new Float64Array(N)
  const dr = new Float64Array(N), dphi = new Float64Array(N), dw = new Float64Array(N), dy = new Float64Array(N)
  // the star: uniform ball, centre of mass on a parabola in the x-z plane
  for (let i = 0; i < N; i++) {
    let x, y, z
    do { x = rand() * 2 - 1; y = rand() * 2 - 1; z = rand() * 2 - 1 } while (x * x + y * y + z * z > 1)
    off.set([x * R_STAR, y * R_STAR, z * R_STAR], i * 3)
  }
  const rp = R_T / BETA, p = 2 * rp, nu = -Math.acos(p / R0 - 1), k = Math.sqrt(GM / p)
  const com = [R0 * Math.cos(nu), 0, R0 * Math.sin(nu)]
  const cv = [-k * Math.sin(nu), 0, k * (1 + Math.cos(nu))]
  const s = { tau: 0, released: -1, firstReturn: -1, bound: 0, returned: 0, consumed: 0, escaped: 0, conv: 0 }

  const acc = (x: number, y: number, z: number, out: number[]) => {
    const r = Math.hypot(x, y, z), f = -GM / ((r - 1) * (r - 1) * r)
    out[0] = f * x; out[1] = f * y; out[2] = f * z
  }
  const a = [0, 0, 0]
  /** Advance one orbit by dT with adaptive leapfrog; returns the number of pericentre passages crossed. */
  function orbit(P: Float64Array | number[], V: Float64Array | number[], o: number, dT: number, i = -1) {
    let t = 0, n = 0
    while (t < dT && n < 4000) {
      const r = Math.hypot(P[o], P[o + 1], P[o + 2])
      if (r < 3) return -1 // inside the ISCO: plunges into the hole
      if (r > 3e4) return -2 // unbound and gone
      const h = Math.min(dT - t, 0.015 * Math.sqrt((r * r * r) / GM) * (1 - 1 / r))
      acc(P[o], P[o + 1], P[o + 2], a)
      V[o] += a[0] * h / 2; V[o + 1] += a[1] * h / 2; V[o + 2] += a[2] * h / 2
      P[o] += V[o] * h; P[o + 1] += V[o + 1] * h; P[o + 2] += V[o + 2] * h
      acc(P[o], P[o + 1], P[o + 2], a)
      V[o] += a[0] * h / 2; V[o + 1] += a[1] * h / 2; V[o + 2] += a[2] * h / 2
      t += h; n++
      if (i >= 0) {
        const r2 = P[o] * V[o] + P[o + 1] * V[o + 1] + P[o + 2] * V[o + 2]
        if (rv[i] < 0 && r2 >= 0 && ++peri[i] >= 2) return 1 // came back round: circularise
        rv[i] = r2
      }
    }
    return 0
  }

  function step(dT: number) {
    s.tau += dT
    s.conv = 0
    if (s.released < 0) {
      // small hops so the break-up happens right at the tidal radius (the energy spread, and so the return time, depend on it)
      let left = dT
      while (left > 0 && Math.hypot(com[0], com[1], com[2]) >= R_T) { const h = Math.min(left, 0.25); orbit(com, cv, 0, h); left -= h }
      if (Math.hypot(com[0], com[1], com[2]) < R_T) {
        s.released = s.tau - left
        for (let i = 0; i < N; i++) {
          const o = i * 3
          for (let c = 0; c < 3; c++) { pos[o + c] = com[c] + off[o + c]; vel[o + c] = cv[c] }
          st[i] = St.Free
          rv[i] = -1
          const r = Math.hypot(pos[o], pos[o + 1], pos[o + 2]), E = (vel[o] ** 2 + vel[o + 1] ** 2 + vel[o + 2] ** 2) / 2 - GM / (r - 1)
          if (E < 0) s.bound++
        }
      } else {
        for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = com[c] + off[i * 3 + c]
      }
      return
    }
    for (let i = 0; i < N; i++) {
      const o = i * 3
      if (st[i] === St.Free) {
        const res = orbit(pos, vel, o, dT, i)
        if (res === -1) { st[i] = St.Gone; s.consumed++ }
        else if (res === -2) { st[i] = St.Gone; s.escaped++ }
        else if (res === 1) {
          // stream self-intersection: settle on a circular orbit at ~2 pericentre radii, same sense of rotation
          st[i] = St.Disk
          s.returned++; s.conv++
          if (s.firstReturn < 0) s.firstReturn = s.tau
          dr[i] = 2 * rp * (0.75 + 0.5 * rand())
          dphi[i] = Math.atan2(pos[o + 2], pos[o])
          const L = pos[o + 2] * vel[o] - pos[o] * vel[o + 2]
          dw[i] = Math.sign(L) * Math.sqrt(GM * dr[i]) / ((dr[i] - 1) * dr[i])
          dy[i] = (rand() - 0.5) * 0.12 * dr[i]
        }
      } else if (st[i] === St.Disk) {
        // viscous drain: ~60 orbits to fall from the circularisation radius to the ISCO
        dr[i] *= Math.exp((-dT * Math.abs(dw[i])) / (2 * Math.PI * 60))
        dphi[i] += dw[i] * Math.min(dT, 60) // (drawn spin capped: at months per second it would strobe)
        if (dr[i] < 3) { st[i] = St.Gone; s.consumed++; continue }
        pos[o] = dr[i] * Math.cos(dphi[i]); pos[o + 1] = dy[i] * (dr[i] / 18); pos[o + 2] = dr[i] * Math.sin(dphi[i])
      }
    }
  }
  const comR = () => Math.hypot(com[0], com[1], com[2])
  /** Where the star has gone, as fractions: swallowed (or draining through the disk), still falling back, leaving for good. */
  function budget() {
    let disk = 0, back = 0
    for (let i = 0; i < N; i++) {
      if (st[i] === St.Disk) disk++
      else if (st[i] === St.Free) {
        const o = i * 3, r = Math.hypot(pos[o], pos[o + 1], pos[o + 2])
        if ((vel[o] ** 2 + vel[o + 1] ** 2 + vel[o + 2] ** 2) / 2 - GM / (r - 1) < 0) back++
      }
    }
    const swallowed = (s.consumed + disk) / N
    return { swallowed, back: back / N, away: 1 - swallowed - back / N }
  }
  /** The whole state, to come back to when scrubbing backwards (one copy is ~0.5 MB for 6,000 particles). */
  const arrays = [pos, vel, st, peri, rv, dr, dphi, dw, dy]
  const snapshot = () => ({ a: arrays.map((x) => x.slice()), s: { ...s }, com: com.slice(), cv: cv.slice() })
  function restore(k: ReturnType<typeof snapshot>) {
    arrays.forEach((x, i) => x.set(k.a[i] as never))
    Object.assign(s, k.s); com.splice(0, 3, ...k.com); cv.splice(0, 3, ...k.cv)
  }
  return { N, pos, st, s, step, comR, rp, rsKm, tauS, budget, snapshot, restore }
}
