// Flight physics: a point-mass rocket in the launch plane (x east, y up at the pad, origin = Earth's centre, inertial),
// fixed step, so the same build + the same commands always give the same flight (replays and film renders rely on it).
import { FUELS, MU, RE, G0, OMEGA, V_ROT, air, dragCd, type FuelId, type Engine } from './data.ts'

export interface StageBuild { fuel: FuelId; prop: number; engines: number }            // prop in tonnes; stages[0] = bottom
export interface Build { stages: StageBuild[]; payload: number; q: Record<FuelId, number>; tested: Record<FuelId, boolean> }   // q = engine quality from the test stand
export interface StageInfo { fuel: FuelId; eng: Engine; n: number; prop: number; dry: number; d: number; len: number; tankLen: number; ve: number; fVac: number; fSl: number; mdot: number; m0: number; m1: number; dv: number; twr: number; burn: number }
export interface Rocket { stages: StageInfo[]; mass: number; payload: number; fairing: number; d: number; len: number; fairLen: number; fairD: number; dv: number; area: number }

export function design(b: Build): Rocket {
  const st: StageInfo[] = []; let above = b.payload + Math.max(25, b.payload * 0.35)
  const fairing = above - b.payload
  // diameters: stage 1 about 4.5 times longer than wide; upper stages no wider than the one below, no flatter than 1:1
  let d = 0
  for (let i = 0; i < b.stages.length; i++) {
    const s = b.stages[i], f = FUELS[s.fuel], eng = i ? f.upper : f.first, vol = s.prop * 1000 / f.density / 0.92
    const own = Math.cbrt(4 * vol / (Math.PI * (i ? 2 : 4.5))); d = i ? Math.min(d, Math.max(own, d * 0.62)) : Math.max(own, 0.6 * Math.sqrt(s.engines))
    const tankLen = Math.max(4 * vol / (Math.PI * d * d), d * 0.5), engLen = i ? d * 0.75 : d * 0.55
    st.push({ fuel: s.fuel, eng, n: s.engines, prop: s.prop * 1000, dry: s.prop * 1000 * f.tank + s.engines * eng.mass, d, tankLen, len: tankLen + engLen, ve: eng.ve * b.q[s.fuel], fVac: eng.fVac * s.engines * b.q[s.fuel], fSl: eng.fSl * s.engines * b.q[s.fuel], mdot: eng.fVac * s.engines / eng.ve, m0: 0, m1: 0, dv: 0, twr: 0, burn: 0 })
  }
  for (let i = st.length - 1; i >= 0; i--) { const s = st[i]; s.m1 = above + s.dry; s.m0 = s.m1 + s.prop; above = s.m0; s.dv = s.ve * Math.log(s.m0 / s.m1); s.twr = (i ? s.fVac : s.fSl) / (s.m0 * G0); s.burn = s.prop / s.mdot }
  const top = st[st.length - 1]?.d ?? 1, fairD = Math.max(0.75, Math.min(top, 1.6)), fairLen = fairD * 2.4
  const dm = Math.max(0.75, ...st.map(s => s.d))
  return { stages: st, mass: above, payload: b.payload, fairing, d: st[0]?.d ?? 1, len: st.reduce((a, s) => a + s.len, 0) + fairLen, fairLen, fairD, dv: st.reduce((a, s) => a + s.dv, 0), area: Math.PI / 4 * dm * dm }
}

export type CmdKey = 'stage' | 'cut' | 'fire' | 'pitch' | 'auto' | 'pro'
export interface Cmd { t: number; k: CmdKey; v?: number }
export type EvKey = 'ignite' | 'liftoff' | 'noLift' | 'burnout' | 'cut' | 'fire' | 'sep' | 'maxq' | 'fairing' | 'space' | 'apogee' | 'orbit' | 'boom' | 'break' | 'crash' | 'burnup'
export interface Ev { t: number; k: EvKey; i?: number; v?: number }
export interface Sample { t: number; x: number; y: number; vx: number; vy: number; att: number; thr: number; st: number; m: number; prop: number; q: number; h: number; vs: number; vi: number; vh: number; vz: number; g: number; apo: number; peri: number; phi: number; alpha: number; fair: number }
export interface Dropped { t: number; i: number; tr: Float64Array; n: number; spin: number }   // spent stage (i ≥ 0) or fairing (−1): x, y every DT_S

export const DT = 0.05, DT_S = 0.1
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export class Flight {
  r: Rocket; t = 0; x = 0; y = RE; vx = V_ROT; vy = 0; att = 0; tgt = 0; st = 0; prop: number[]; lit = true; thr = 0; fair = 1
  held = true; over = false; auto = false; pro = false; events: Ev[] = []; samples: Sample[] = []; cmds: Cmd[]; drops: Dropped[] = []
  maxH = 0; maxQ = 0; maxV = 0; minAfter = 0; orbitAt = -1; ignT = 0; waitStage = -1; private ci = 0; private n = 0; private qPeak = false; private apoDone = false
  b: Build; kind: 'up' | 'orbit'
  constructor(b: Build, kind: 'up' | 'orbit', cmds: Cmd[] = []) { this.b = b; this.kind = kind; this.r = design(b); this.prop = this.r.stages.map(s => s.prop); this.cmds = cmds; this.ev('ignite', 0); this.push() }
  ev(k: EvKey, i?: number, v?: number) { this.events.push({ t: this.t, k, i, v }) }
  has(k: EvKey) { return this.events.some(e => e.k === k) }
  get mass() { let m = this.r.payload + (this.fair ? this.r.fairing : 0); for (let i = this.st; i < this.prop.length; i++) m += this.r.stages[i].dry + this.prop[i]; return m }
  get cur() { return this.r.stages[this.st] }
  elements(x = this.x, y = this.y, vx = this.vx, vy = this.vy) { const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, en = v2 / 2 - MU / r, L = x * vy - y * vx, a = -MU / (2 * en), e = Math.sqrt(Math.max(0, 1 + 2 * en * L * L / (MU * MU))); return en < 0 ? { apo: a * (1 + e) - RE, peri: a * (1 - e) - RE, e, a, en } : { apo: Infinity, peri: L * L / MU / (1 + e) - RE, e, a, en } }

  /** Queue a player command at the current time. */
  cmd(k: CmdKey, v?: number) { this.cmds.push({ t: this.t, k, v }) }
  private apply(c: Cmd) {
    if (c.k === 'pitch') { this.tgt = c.v! * Math.PI / 180; this.pro = false }
    else if (c.k === 'pro') this.pro = !!c.v
    else if (c.k === 'auto') this.auto = !!c.v
    else if (c.k === 'cut') this.cutoff()
    else if (c.k === 'fire') { if (!this.lit && this.prop[this.st] > 0 && !this.held) { this.lit = true; this.ignT = this.t; this.ev('fire', this.st) } }
    else if (c.k === 'stage') this.stage()
  }
  private cutoff() { if (this.lit && this.cur && !FUELS[this.cur.fuel].solid && this.prop[this.st] > 0) { this.lit = false; this.ev('cut', this.st) } }
  cue = 0; cueCut = false   // flight director: suggested tilt (rad from vertical), and 'orbit reached, cut the engine'
  private stage() {
    if (this.held || this.st >= this.r.stages.length - 1) return
    this.drop(this.st); this.st++; this.lit = true; this.ignT = this.t + 0.8; this.waitStage = -1; this.ev('sep', this.st - 1)
  }
  private drop(i: number) {   // spent hardware coasts with gravity and drag; tracked 400 s for the picture only
    const s = i < 0 ? null : this.r.stages[i], m = s ? s.dry + this.prop[i] : this.r.fairing / 2, A = s ? s.d * s.len * 0.5 : 2, N = 4000, tr = new Float64Array(N * 2)
    let x = this.x, y = this.y; const u = this.up(), k = i < 0 ? 4 : -2.2; let vx = this.vx + Math.sin(this.att) * 0 + (u.x * Math.cos(this.att) + u.y * Math.sin(this.att)) * k, vy = this.vy + (u.y * Math.cos(this.att) - u.x * Math.sin(this.att)) * k, n = 0
    for (; n < N; n++) { tr[n * 2] = x; tr[n * 2 + 1] = y; const r = Math.hypot(x, y), h = r - RE; if (h < 0) break; const a = air(h), wx = OMEGA * y, wy = -OMEGA * x, dx = vx - wx, dy = vy - wy, v = Math.hypot(dx, dy), D = 0.5 * a.rho * v * A * 0.9 / m, g = MU / (r * r * r), k2 = 1 / (1 + D * DT_S); vx = wx + (dx - g * x * DT_S) * k2; vy = wy + (dy - g * y * DT_S) * k2; x += vx * DT_S; y += vy * DT_S }
    this.drops.push({ t: this.t, i, tr, n, spin: i < 0 ? 0.9 : 0.12 + 0.07 * i })
  }
  up() { const r = Math.hypot(this.x, this.y); return { x: this.x / r, y: this.y / r } }

  private steer(h: number, q: number, vSurf: number, sPro: number, vh: number, vz: number, acc: number, dry = false) {   // dry: only compute the target, for the flight director shown to a hand-flying player
    if (this.kind === 'up') { this.tgt = 0; if (!this.lit && h > 2000) this.tgt = wrap(sPro); this.autoStage(); return }
    const ht = 200e3, r = RE + h
    if (h < 55e3 || (this.st === 0 && this.r.stages.length > 1 && q > 300)) {
      const prog = 84 * Math.PI / 180 * Math.min(1, Math.max(0, (h - 500) / 95e3)) ** 0.55
      const lim = q > 800 ? Math.min(6, 90e3 / q) * Math.PI / 180 : 0.35
      this.tgt = vSurf < 45 ? 0 : sPro + Math.max(-lim, Math.min(lim, prog - sPro))
    } else if (this.lit) {
      // direct insertion: reach 200 km level exactly when the horizontal speed reaches circular speed
      const vc = Math.sqrt(MU / (RE + ht)); let need = Math.max(5, vc - vh), T = 0
      for (let i = this.st; i < this.r.stages.length && need > 0; i++) { const s = this.r.stages[i], m0 = i === this.st ? this.mass : s.m0 - (this.fair ? 0 : this.r.fairing), dv = s.ve * Math.log(m0 / (m0 - this.prop[i])); if (need < dv) { T += m0 / s.mdot * (1 - Math.exp(-need / s.ve)); need = 0 } else { T += this.prop[i] / s.mdot; need -= dv } }
      T = Math.max(T, 18)
      const av = 6 * (ht - h) / (T * T) - 4 * vz / T, g = MU / (r * r) - vh * vh / r, s = Math.max(-0.35, Math.min(0.97, (av + g) / Math.max(acc, 1)))
      this.tgt = Math.PI / 2 - Math.asin(s)
      const el = this.elements(); if (el.peri > 170e3 || (el.peri > 160e3 && vh > vc)) { if (dry) { this.cueCut = true; return } if (FUELS[this.cur.fuel].solid) return; this.cutoff(); this.auto = false; this.pro = true }
    } else this.tgt = sPro
    if (!dry) this.autoStage()
  }
  private autoStage() { if (this.prop[this.st] <= 0 && this.st < this.r.stages.length - 1) { if (this.waitStage < 0) this.waitStage = this.t + 1.2; else if (this.t >= this.waitStage) this.stage() } }

  step() {
    if (this.over) return
    while (this.ci < this.cmds.length && this.cmds[this.ci].t <= this.t + 1e-9) this.apply(this.cmds[this.ci++])
    const r = Math.hypot(this.x, this.y), h = r - RE, ux = this.x / r, uy = this.y / r, ex = uy, ey = -ux   // up, east
    const wx = OMEGA * this.y, wy = -OMEGA * this.x, sx = this.vx - wx, sy = this.vy - wy, vs = Math.hypot(sx, sy)
    const vz = this.vx * ux + this.vy * uy, vh = this.vx * ex + this.vy * ey, vhs = sx * ex + sy * ey
    const a = air(h), q = 0.5 * a.rho * vs * vs, sPro = vs > 1 ? Math.atan2(vhs, vz) : 0
    const s = this.cur, m = this.mass
    let F = 0, md = 0
    if (this.lit && s && this.prop[this.st] > 0 && this.t >= this.ignT) {
      const ramp = Math.min(1, (this.t - this.ignT) / (this.st ? 0.5 : 1.2)); F = (s.fVac - (s.fVac - s.fSl) * Math.min(1, a.p / 101325)) * ramp; md = s.mdot * ramp
      if (!FUELS[s.fuel].solid && F / m > 5 * G0) { const k = Math.max(0.4, 5 * G0 * m / F); F *= k; md *= k }   // engines throttle back above 5 g
      const dm = Math.min(md * DT, this.prop[this.st]); this.prop[this.st] -= dm
      if (this.prop[this.st] <= 1e-6) { this.prop[this.st] = 0; this.ev('burnout', this.st) }
    }
    this.thr = F / (s ? Math.max(1, s.fVac) : 1)
    if (!this.b.tested[s.fuel] && this.lit && this.t - this.ignT > (this.st ? 1.5 : 2.6)) { this.ev('boom', this.st); this.end(); return }
    if (this.held) {
      const th = OMEGA * (this.t + DT); this.x = RE * Math.sin(th); this.y = RE * Math.cos(th); this.vx = V_ROT * Math.cos(th); this.vy = -V_ROT * Math.sin(th)
      if (F > m * G0 && this.t > 1.5) { this.held = false; this.ev('liftoff') }
      else if (this.prop[0] <= 0) { this.ev('noLift'); this.end(); return }
      this.tick(q, 0, 0); return
    }
    if (this.auto) this.steer(h, q, vs, sPro, vh, vz, F / m)
    else {
      if (this.kind === 'orbit') { const k = this.tgt; this.steer(h, q, vs, sPro, vh, vz, F / m, true); this.cue = this.tgt; this.tgt = k }
      if (this.pro) this.tgt = h > 60e3 ? Math.atan2(vh, vz) : sPro
    }
    const free = F === 0 && q > 60, want = free ? sPro : this.tgt, rate = (free ? 12 : h < 60e3 ? 4 : 5) * Math.PI / 180 * DT, dA = wrap(want - this.att); this.att = wrap(this.att + Math.max(-rate, Math.min(rate, dA)))
    const alpha = vs > 20 ? wrap(this.att - sPro) : 0
    if (q > 2000 && q / 1000 * Math.abs(alpha) * 57.2958 > 260 && Math.abs(alpha) < 2.6) { this.ev('break', this.st, 1); this.end(); return }   // Saturn-class limit is of this order (kPa·deg)
    if (q > 170e3) { this.ev('break', this.st, 2); this.end(); return }
    if (this.fair && h > 105e3 && vz > 0) { this.fair = 0; this.drop(-1); this.ev('fairing') }
    // thrust along the body; drag against the air-relative wind; RK4 on gravity + drag
    const ax = F / m * (ux * Math.cos(this.att) + ex * Math.sin(this.att)), ay = F / m * (uy * Math.cos(this.att) + ey * Math.sin(this.att)), A = this.r.area / m * (1 + 6 * Math.abs(Math.sin(alpha)))
    const f = (x: number, y: number, vx: number, vy: number): [number, number] => { const R2 = x * x + y * y, R = Math.sqrt(R2), g = MU / (R2 * R), hh = R - RE; if (hh > 600e3) return [ax - g * x, ay - g * y]; const at = air(hh), dx = vx - OMEGA * y, dy = vy + OMEGA * x, v = Math.hypot(dx, dy), D = 0.5 * at.rho * v * dragCd(v / at.a) * A; return [ax - g * x - D * dx, ay - g * y - D * dy] }
    const H = DT, x0 = this.x, y0 = this.y, u0 = this.vx, w0 = this.vy
    const k1 = f(x0, y0, u0, w0), u1 = u0 + k1[0] * H / 2, w1 = w0 + k1[1] * H / 2, k2 = f(x0 + u0 * H / 2, y0 + w0 * H / 2, u1, w1), u2 = u0 + k2[0] * H / 2, w2 = w0 + k2[1] * H / 2, k3 = f(x0 + u1 * H / 2, y0 + w1 * H / 2, u2, w2), u3 = u0 + k3[0] * H, w3 = w0 + k3[1] * H, k4 = f(x0 + u2 * H, y0 + w2 * H, u3, w3)
    this.x += H / 6 * (u0 + 2 * u1 + 2 * u2 + u3); this.y += H / 6 * (w0 + 2 * w1 + 2 * w2 + w3); this.vx += H / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); this.vy += H / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
    const h2 = Math.hypot(this.x, this.y) - RE
    this.maxH = Math.max(this.maxH, h2); this.maxV = Math.max(this.maxV, vh); if (q > this.maxQ) this.maxQ = q
    if (!this.qPeak && h > 3000 && q < this.maxQ * 0.97 && this.maxQ > 5000) { this.qPeak = true; this.ev('maxq', 0, this.maxQ) }
    if (h2 >= 100e3 && h < 100e3 && !this.has('space')) this.ev('space')
    if (!this.apoDone && h2 < h && h > 1000) { this.apoDone = true; this.ev('apogee', 0, h) }
    if (this.kind === 'orbit' && this.orbitAt < 0 && F === 0 && h > 120e3 && this.elements().peri > 160e3) { this.orbitAt = this.t; this.ev('orbit') }
    if (h2 < 72e3 && vz < 0 && vs > 5500) { this.ev('burnup'); this.tick(q, F / m, alpha); this.end(); return }
    if (h2 <= 0) { this.ev('crash', 0, vs); this.tick(q, F / m, alpha); this.end(); return }
    this.tick(q, F / m, alpha)
  }
  private tick(q: number, acc: number, alpha: number) { this.t = Math.round((this.t + DT) * 1e6) / 1e6; this.n++; if (this.n % 2 === 0) this.push(q, acc, alpha) }
  private end() { this.push(); this.over = true }
  private push(q = 0, acc = 0, alpha = 0) {
    const r = Math.hypot(this.x, this.y), ux = this.x / r, uy = this.y / r, e = this.elements()
    this.samples.push({ t: this.t, x: this.x, y: this.y, vx: this.vx, vy: this.vy, att: this.att, thr: this.thr, st: this.st, m: this.mass, prop: this.prop[this.st] / this.r.stages[this.st].prop, q, h: r - RE, vs: Math.hypot(this.vx - OMEGA * this.y, this.vy + OMEGA * this.x), vi: Math.hypot(this.vx, this.vy), vh: this.vx * uy - this.vy * ux, vz: this.vx * ux + this.vy * uy, g: acc / G0, apo: e.apo, peri: e.peri, phi: Math.atan2(this.x, this.y) - OMEGA * this.t, alpha, fair: this.fair })
  }
  run(until: number) { while (!this.over && this.t < until - 1e-9) this.step() }
  /** State at time t from the record (Hermite in position). */
  at(t: number): Sample {
    const S = this.samples, last = S[S.length - 1]; if (t >= last.t) return last
    let i = Math.min(S.length - 2, Math.max(0, Math.floor(t / DT_S))); while (i > 0 && S[i].t > t) i--; while (i < S.length - 2 && S[i + 1].t <= t) i++
    const a = S[i], b = S[i + 1], H = b.t - a.t || 1, u = Math.max(0, (t - a.t) / H), o = { ...a } as any
    for (const k in o) if (k !== 'st' && k !== 'fair') { const p = (a as any)[k], n = (b as any)[k]; o[k] = k === 'att' || k === 'alpha' ? p + wrap(n - p) * u : Number.isFinite(p) && Number.isFinite(n) ? p + (n - p) * u : n }
    const u2 = u * u, u3 = u2 * u, h0 = 2 * u3 - 3 * u2 + 1, h1 = u3 - 2 * u2 + u, h2 = 3 * u2 - 2 * u3, h3 = u3 - u2
    o.x = h0 * a.x + h1 * H * a.vx + h2 * b.x + h3 * H * b.vx; o.y = h0 * a.y + h1 * H * a.vy + h2 * b.y + h3 * H * b.vy; o.t = t; o.h = Math.hypot(o.x, o.y) - RE; o.phi = Math.atan2(o.x, o.y) - OMEGA * t
    if (b.st !== a.st) o.prop = a.prop
    return o
  }
}
