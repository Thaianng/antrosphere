// The stage director: puts rocket, plume, smoke, balloon, test stand or Newton's cannon in the world and points the camera.
import * as T from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { FUELS, MU, RE, OMEGA, air, type FuelId } from './data.ts'
import { Flight, design, DT_S, type Build, type Rocket, type Sample } from './sim.ts'
import { World, BASE, beam } from './world.ts'
import { RocketMesh, Plume, engineRing } from './rocket.ts'
import { Fx, place, bodyAngle } from './fx.ts'

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp, ss = T.MathUtils.smoothstep
export type CamKey = 'auto' | 'pad' | 'far' | 'chase' | 'board' | 'globe'
export const CAMS: [CamKey, string][] = [['auto', 'Tự động'], ['pad', 'Chân bệ'], ['far', 'Ống kính xa'], ['chase', 'Bay kèm'], ['board', 'Gắn trên thân'], ['globe', 'Nhìn từ xa']]
export interface Shot { c: T.Vector3[]; t: number[]; hit: boolean; esc: boolean; lap: boolean; v: number }

/** Playback speed chosen from what is happening (also used for film renders). */
export function autoWarp(f: Flight, t: number) {
  const lift = f.events.find(e => e.k === 'liftoff')?.t; if (lift === undefined || lift > t) return t < 6 ? 1 : 5
  if (f.over && t >= f.t) return 1
  const s = f.at(t); if (t < lift + 11) return 1
  for (const e of f.events) if (e.t <= t && t - e.t < (e.k === 'orbit' || e.k === 'space' ? 5 : 3) && /sep|space|fairing|orbit|boom|break|crash/.test(e.k)) return 1.3
  if (f.orbitAt >= 0 && t > f.orbitAt) return t - f.orbitAt < 25 ? 2 : 30
  if (s.thr > 0.02) return f.kind === 'up' ? 2.5 : t < lift + 60 ? 3 : 6
  if (f.kind === 'orbit') return s.h > 80e3 ? 10 : 5
  return s.vz > 400 ? 8 : Math.abs(s.vz) < 120 ? 3 : 10
}

export class Show {
  w: World; fx: Fx; plume = new Plume(); rocket: RocketMesh | null = null; r: Rocket | null = null; kind: 'up' | 'orbit' = 'up'
  yaw = 0; tilt = 0; zoom = 1; cam: CamKey = 'auto'; shown: CamKey = 'pad'; focus = V(0, 0, 0); portrait = false; fit = 1   // fit > 1 pulls back when a card covers part of the frame
  stand = new T.Group(); standEng = new T.Group(); standPlume = new Plume(); balloon = new T.Group(); env!: T.Mesh; globe = new T.Group(); traj: Line2 | null = null; shell: T.Mesh; private pose = { p: V(40, 12, 60), l: V(0, 8, 0), f: 40, init: false }; private key = ''
  constructor(w: World) {
    this.w = w; this.fx = new Fx(w); for (const g of [this.stand, this.balloon, this.globe]) { g.visible = false; w.near.add(g) }
    this.makeStand(); this.makeBalloon(); this.shell = new T.Mesh(new T.SphereGeometry(1, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(30, 12, 3) })); this.globe.add(this.shell)
    const m = new T.Mesh(new T.ConeGeometry(190e3, 200e3, 40, 12), new T.MeshStandardMaterial({ roughness: 0.95, vertexColors: true })), p = m.geometry.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.16 * Math.sin(i * 12.9) * Math.sin(i * 4.1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); const q = y > 35e3 ? [0.95, 0.97, 1] : y > -40e3 ? [0.42, 0.38, 0.34] : [0.2, 0.28, 0.14]; c.set(q, i * 3) } m.geometry.setAttribute('color', new T.BufferAttribute(c, 3)); m.geometry.computeVertexNormals(); m.position.y = 92e3; this.globe.add(m)
  }
  setRocket(b: Build, kind: 'up' | 'orbit', force = false) {
    const k = JSON.stringify([b.stages, b.payload, kind]); if (k === this.key && !force) return; this.key = k; this.kind = kind; this.r = design(b)
    if (this.rocket) { this.plume.mesh.removeFromParent(); this.plume.light.removeFromParent(); this.rocket.dispose(); for (const s of this.rocket.stages) s.g.removeFromParent(); for (const s of this.rocket.fair) s.removeFromParent(); this.rocket.pay.removeFromParent() }
    this.rocket = new RocketMesh(this.r, kind); for (const o of [...this.rocket.stages.map(s => s.g), ...this.rocket.fair, this.rocket.pay]) this.w.near.add(o)
  }
  private only(x: 'rocket' | 'stand' | 'balloon' | 'globe') { this.stand.visible = x === 'stand'; this.balloon.visible = x === 'balloon'; this.globe.visible = x === 'globe'; const on = x === 'rocket' || x === 'stand'; if (this.rocket) for (const o of [...this.rocket.stages.map(s => s.g), ...this.rocket.fair, this.rocket.pay]) o.visible = on; if (x !== 'rocket') { this.plume.mesh.visible = false; this.plume.light.intensity = 0 } if (x !== 'stand') { this.standPlume.mesh.visible = false; this.standPlume.light.intensity = 0 } this.w.near0 = x === 'globe' ? 2e5 : 0.5; this.w.far0 = x === 'globe' ? 3e8 : 4e4 }
  private look(p: T.Vector3, l: T.Vector3, fov: number, up?: T.Vector3) { const c = this.w.cam; c.position.copy(p); c.up.copy(up ?? V(0, 1, 0)); c.lookAt(l); c.fov = this.portrait ? clamp(2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.45 * this.fit) * 180 / Math.PI, 1, 100) : fov }
  private glide(p: T.Vector3, l: T.Vector3, f: number, dt: number) { const o = this.pose, k = o.init ? 1 - Math.exp(-dt * 3.2) : 1; o.init = true; o.p.lerp(p, k); o.l.lerp(l, k); o.f += (f - o.f) * k; this.look(o.p, o.l, o.f) }
  resetPose() { this.pose.init = false }

  /** Rocket waiting on the pad. */
  idle(time: number, dt: number) {
    if (!this.r || !this.rocket) return; this.only('rocket'); this.attach(V(0, BASE, 0), 0, 0); const L = this.r.len, H = Math.max(L, 9), y = 0.62 + this.yaw + Math.sin(time * 0.07) * 0.12, e = clamp(0.1 + this.tilt, 0.02, 1.2), d = (H * 1.95 + 8) * this.zoom
    this.w.setTower(L, this.r.d, 0); this.plume.mesh.visible = false; this.plume.light.intensity = 0; const l = V(0, BASE + L * 0.47, 0); this.glide(V(Math.sin(y) * Math.cos(e) * d, Math.max(1.6, l.y * 0.55 + Math.sin(e) * d), Math.cos(y) * Math.cos(e) * d), l, 40, dt)
    this.fx.begin(V(0, 0, 0)); this.vent(time); this.focus.set(0, L * 0.4, 0); this.draw(time)
  }
  private vent(time: number) { if (!this.r) return; const s = this.r.stages[0]; if (FUELS[s.fuel].solid) return; for (let i = 0; i < 26; i++) { const a = (time * 0.35 + i / 26) % 1; this.fx.puff(V(s.d * 0.5 + a * 3.2, BASE + s.len * 0.86 - a * a * 1.8, 0.3 + Math.sin(i * 7) * 0.25 + a * 0.8), 0.16 + a * 0.85, i + a, i % 4, 0, 0, 1, 1, 1, 0.3 * (1 - a) * Math.min(1, a * 8)) } }
  private attach(p: T.Vector3, ang: number, from: number, hideFair = false) { const R = this.rocket!, ax = V(Math.sin(ang), Math.cos(ang), 0), put = (o: T.Object3D, y: number) => { o.position.copy(p).addScaledVector(ax, y); o.rotation.set(0, 0, -ang); o.visible = true }; R.stages.forEach((s, i) => { if (i >= from) put(s.g, s.y); R.heat(i, 0) }); put(R.pay, R.topY); for (const f of R.fair) { put(f, R.topY); if (hideFair) f.visible = false } R.deploy(0) }

  /** One frame of a flight: t = flight time (may run past the end), rt = screen time for slow camera drifts. */
  flight(f: Flight, t: number, rt: number) {
    if (this.r === null || JSON.stringify([f.b.stages, f.b.payload, f.kind]) !== this.key) this.setRocket(f.b, f.kind)
    this.only('rocket'); const R = this.rocket!, r = this.r!, s = f.at(t), p = place(s), ang = bodyAngle(s), ax = V(Math.sin(ang), Math.cos(ang), 0), lift = f.events.find(e => e.k === 'liftoff')?.t ?? 1e9, endE = f.events.find(e => /boom|break|crash|burnup/.test(e.k)), dead = endE && t >= endE.t
    const fairT = f.events.find(e => e.k === 'fairing')?.t ?? 1e9
    this.attach(p, ang, s.st, t >= fairT); if (dead) { for (const g of R.stages) g.g.visible = false; for (const g of R.fair) g.visible = false; R.pay.visible = false }
    if (f.orbitAt >= 0) R.deploy(ss(t, f.orbitAt + 6, f.orbitAt + 22))
    for (const d of f.drops) if (t >= d.t) { const a = t - d.t, i = a / DT_S, k = Math.min(d.n - 2, i | 0), fr = i - k, x = d.tr[k * 2] + (d.tr[k * 2 + 2] - d.tr[k * 2]) * fr, y = d.tr[k * 2 + 1] + (d.tr[k * 2 + 3] - d.tr[k * 2 + 1]) * fr, gone = k >= d.n - 2, q = place({ x, y, t }), A = bodyAngle(f.at(d.t)), X = V(Math.sin(A), Math.cos(A), 0)
      if (d.i >= 0) { const g = R.stages[d.i], c = q.clone().addScaledVector(X, g.y + g.len / 2), B = A + d.spin * Math.max(0, a - 0.6) * (d.i % 2 ? 1 : -1) * ss(a, 0.6, 5); g.g.visible = !gone; g.g.rotation.set(0, 0, -B); g.g.position.set(c.x - Math.sin(B) * g.len / 2, c.y - Math.cos(B) * g.len / 2, 0) }
      else R.fair.forEach((g, j) => { const sd = j ? -1 : 1; g.visible = !gone && a < 60; g.position.copy(q).addScaledVector(X, R.topY).add(V(0, 0, sd * (0.4 * Math.min(a, 1) + 3.2 * a))); g.rotation.set(sd * a * 0.55, 0, -A, 'ZXY') }) }
    // exhaust
    const pr = air(s.h).p / 101325, e = 1 - Math.pow(pr, 0.25), st = R.stages[s.st]; this.w.setTower(r.len, r.d, ss(t, 0.2, 2)); const low = p.y < 60 ? Math.max(1.4, p.y) + s.vz * 0.02 : Infinity
    if (!dead && s.thr > 0.02) { R.heat(s.st, Math.min(1, s.thr)); this.plume.set(st.g, 0, st.ring, r.stages[s.st].fuel, Math.min(1, s.thr * 1.15), e, t, V(0, 0, 0), low) } else { this.plume.mesh.visible = false; this.plume.light.intensity = 0 }
    // camera
    const cur = R.len - R.stages[s.st].y, mid = p.clone().addScaledVector(ax, R.stages[s.st].y + cur * 0.5), cam = this.cam === 'auto' ? this.autoCam(f, t, s, lift) : this.cam; this.shown = cam; this.camera(cam, p, mid, ax, s, r, cur, lift, t, rt, !!dead)
    if (this.plume.mesh.visible) { this.w.cam.updateMatrixWorld(); this.plume.mesh.updateWorldMatrix(true, false); (this.plume.m.uniforms.uO.value as T.Vector3).copy(this.w.cam.position).applyMatrix4(this.plume.mesh.matrixWorld.clone().invert()) }
    this.fx.begin(p); if (s.h < 90e3) this.fx.flight(f, t)
    if (f.r.stages.length > 1) for (const ev of f.events) if (ev.k === 'sep' && t >= ev.t && t - ev.t < 2) { const q = place(f.at(ev.t + (t - ev.t) * 0.4)), a = t - ev.t; for (let i = 0; i < 30; i++) this.fx.puff(q.clone().add(V(Math.sin(i * 5) * r.d * (0.5 + a * 5), Math.cos(i * 3) * r.d * a * 2 + R.stages[ev.i! + 1].y, Math.cos(i * 5) * r.d * (0.5 + a * 5))), r.d * (0.3 + a * 1.6), i, i % 4, 0, a < 0.12 ? 3 : 0, 1, 1, 1, 0.35 * (1 - a / 2) ** 2) }
    if (dead && endE) { const fuel = f.prop.reduce((a, b) => a + b, 0), R0 = clamp(Math.cbrt(Math.max(fuel, 400)) * 0.42, 4, 26), v = endE.k === 'crash' || endE.k === 'boom' ? V(0, 0, 0) : V(s.vh * Math.cos(s.phi) - 456, s.vz, 0).clampLength(0, 260); this.fx.blast(mid.clone(), t - endE.t, R0, ss(s.h, 15e3, 60e3), v, endE.k === 'boom' || s.h < 400 ? 0 : -1e9) }
    this.focus.copy(p); this.draw(t, this.w.sunAt(p))
  }
  private autoCam(f: Flight, t: number, s: Sample, lift: number): CamKey {
    if (t < lift + 2.6) return 'pad'; if (t < lift + 12) return 'far'
    const sp = f.events.filter(e => e.k === 'sep' && e.t <= t).pop(); if (sp && t - sp.t < 9) return 'chase'
    if (s.thr > 0 && s.h > 9000 && s.h < 17000) return 'board'
    const sv = f.events.find(e => e.k === 'space'); if (sv && t > sv.t + 6 && t < sv.t + 20 && f.kind === 'up') return 'board'
    if (f.orbitAt >= 0 && t > f.orbitAt + 60) return 'globe'
    return 'chase'
  }
  private camera(c: CamKey, p: T.Vector3, mid: T.Vector3, ax: T.Vector3, s: Sample, r: Rocket, cur: number, lift: number, t: number, rt: number, dead: boolean) {
    const L = r.len, up = V(Math.sin(s.phi), Math.cos(s.phi), 0), east = V(Math.cos(s.phi), -Math.sin(s.phi), 0), sh = t < lift + 8 && s.thr > 0 ? 0.012 * Math.exp(-Math.max(0, t - lift) / 3) : 0, jit = V(Math.sin(t * 91) * sh, Math.sin(t * 77 + 1) * sh, 0)
    if (c === 'pad') { const l = V(0, BASE + L * 0.42, 0); l.lerp(mid, ss(t, lift, lift + 2)); l.x += jit.x * L; l.y += jit.y * L; this.look(V(L * 0.72 + 9, 1.9, L * 1.05 + 13), l, 46); return }
    if (c === 'far') { const x = -330, z = 820, q = V(x, this.w.ground(x, z) + 9, z), D = q.distanceTo(mid); this.look(q, mid.clone().addScaledVector(ax, -L * 0.35), clamp(2 * Math.atan(L * 1.9 * this.zoom / D) * 57.3, 0.8, 40)); return }
    if (c === 'board') { const h = r.d * 0.5, top = p.clone().addScaledVector(ax, this.rocket!.topY - cur * 0.04), side = V(0, 0, 1).applyAxisAngle(ax, 0.75 + this.yaw * 0.3); this.look(top.clone().addScaledVector(side, h + 1.5 + r.d * 0.5), top.clone().addScaledVector(side, h * 0.7 + r.d * 0.35).addScaledVector(ax, -cur * 0.8 - 2), 62, side.clone()); return }
    if (c === 'globe') { const d = 2.1e7 * this.zoom, q = V(0.16, 0.86, 0.5).applyAxisAngle(V(0, 1, 0), this.yaw).normalize().multiplyScalar(d); this.w.near0 = 1000; this.w.far0 = 1e8; this.look(V(q.x, q.y - RE, q.z), V(0, -RE, 0), 45); return }
    const size = dead ? Math.max(r.len, 30) * 2.4 : Math.max(cur, r.d * 3), hi = ss(s.h, 20e3, 110e3), y = -0.42 + 0.75 * hi + this.yaw + Math.sin(rt * 0.09) * 0.16, e = clamp((s.h < 3000 ? -0.1 : 0.08 + 0.1 * hi) + this.tilt, -1.2, 1.35), d = (size * 2.05 + 3) * this.zoom
    const pos = mid.clone().addScaledVector(V(0, 0, 1), Math.cos(y) * Math.cos(e) * d).addScaledVector(east, Math.sin(y) * Math.cos(e) * d).addScaledVector(up, Math.sin(e) * d); if (Math.hypot(pos.x, pos.z) < 40000) pos.y = Math.max(pos.y, this.w.ground(pos.x, pos.z) - (pos.x ** 2 + pos.z ** 2) / (2 * RE) + (dead ? 6 : 2)); this.look(pos, mid, 42, up)
  }
  private draw(time: number, lit = 1) { this.w.prepare(); this.fx.end(this.w, lit); this.w.render(time, this.focus) }

  // --- engine test stand ---
  private makeStand() {
    const st = new T.MeshStandardMaterial({ color: 0xf4b31a, roughness: 0.5, metalness: 0.2 }), dk = new T.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.55, metalness: 0.5 }), cn = new T.MeshStandardMaterial({ color: 0xa9a294, roughness: 0.95 }), wh = new T.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.4 }), g = this.stand, add = (ge: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const k = new T.Mesh(ge, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k }
    g.position.set(-7, 0, 27); add(new T.BoxGeometry(6, 0.5, 4.4), cn, -1.4, 0.25); add(new T.BoxGeometry(0.9, 3.6, 3.6), cn, -3.6, 2)
    for (const z of [-1.25, 1.25]) { for (const [a, b] of [[V(-3.2, 0.5, z), V(0.2, 0.5, z)], [V(-3.2, 3.5, z), V(0.2, 3.5, z)], [V(0.2, 0.5, z), V(0.2, 3.5, z)], [V(-3.2, 0.5, z), V(0.2, 3.5, z)], [V(-1.5, 0.5, z), V(-1.5, 3.5, z)]]) add(beam(a, b, 0.18), st) } for (const [x, y] of [[0.2, 3.5], [0.2, 0.5], [-1.5, 3.5]]) add(beam(V(x, y, -1.25), V(x, y, 1.25), 0.18), st)
    for (const z of [-0.8, 0.8]) { add(new T.CylinderGeometry(0.5, 0.5, 2.2, 24), wh, -2.2, 5, z); add(new T.SphereGeometry(0.5, 24, 12), wh, -2.2, 6.1, z); add(new T.CylinderGeometry(0.08, 0.08, 2.4, 8), dk, -2.2, 3, z) }
    add(new T.CylinderGeometry(0.24, 0.24, 2.2, 20), dk, -1.9, 2, 0).rotation.z = Math.PI / 2
    this.standEng.position.set(0.95, 2, 0); this.standEng.rotation.z = Math.PI / 2; g.add(this.standEng)
  }
  private standFuel = ''
  /** Static fire: thr 0…1, age of explosion or −1. */
  test(fuel: FuelId, thr: number, boom: number, time: number, dt: number) {
    this.only('stand'); if (this.rocket) this.attach(V(0, BASE, 0), 0, 0); if (this.standFuel !== fuel) { this.standFuel = fuel; this.standEng.clear(); const m = new RocketMesh(design({ stages: [{ fuel, prop: 3, engines: 1 }], payload: 10, q: { bp: 1, eth: 1, ker: 1, hyd: 1 }, tested: { bp: true, eth: true, ker: true, hyd: true } }), 'up').stages[0], b = m.g.children.find(c => (c as T.Mesh).material === m.glow) as T.Mesh; const k = new T.Mesh(b.geometry, m.glow); const sz = 0.62 / m.ring.r; k.scale.setScalar(sz); k.position.y = 1.2; k.castShadow = true; this.standEng.add(k); this.standEng.userData.glow = m.glow }
    this.standEng.visible = boom < 0; (this.standEng.userData.glow as T.MeshStandardMaterial).emissiveIntensity = thr * 5; const ring = { ...engineRing(1, 2), r: 0.55 }
    const l = V(-7 + 1.8, 2.6, 27); this.glide(V(-7 + 6.5 + Math.sin(time * 0.15) * 0.5, 2.7, 27 + 13.5), l, 42, dt); this.standPlume.set(this.standEng, 0, ring, fuel, thr, 0.04, time, this.w.cam.position)
    this.fx.begin(V(0, 0, 0)); if (thr > 0.05) for (let i = 0; i < 260; i++) { const a = (time * 0.42 + i / 260) % 1, age = a / 0.42, x = 5 + 16 * (1 - Math.exp(-age * 1.5)) + i % 3; this.fx.puff(V(-7 + x, 1.2 + age * 1.5 + Math.sin(i * 3.3) * (0.3 + age * 0.9), 27 + Math.sin(i * 9.7) * (0.4 + age * 1.7) - age * 1.2), 0.6 + age * 1.5, i, i % 4, 0, age < 0.25 ? 2 : 0, fuel === 'bp' ? 0.6 : 0.95, fuel === 'bp' ? 0.57 : 0.95, fuel === 'bp' ? 0.52 : 0.96, 0.4 * thr * Math.min(1, age * 4) * (1 - a) ** 1.5) }
    if (boom >= 0) this.fx.blast(V(-7, 2, 27), boom, 5.5, 0, V(0, 0, 0), 0, 1); this.w.setTower(this.r?.len ?? 10, this.r?.d ?? 1, 0); this.focus.set(-7, 2, 27); this.draw(time)
  }

  // --- weather balloon ---
  private makeBalloon() {
    const pts: T.Vector2[] = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI; const u = 1 - a / Math.PI; pts.push(new T.Vector2(Math.sin(a) * (1 - 0.3 * u ** 3), -Math.cos(a) * (1 + 0.35 * u ** 3))) }
    this.env = new T.Mesh(new T.LatheGeometry(pts, 48), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, transmission: 0, transparent: true, opacity: 0.86, side: T.DoubleSide, clearcoat: 0.6 })); this.balloon.add(this.env)
    const add = (g: T.BufferGeometry, c: number, y: number, x = 0) => { const k = new T.Mesh(g, new T.MeshStandardMaterial({ color: c, roughness: 0.5 })); k.position.set(x, y, 0); k.castShadow = true; this.balloon.add(k) }
    add(new T.CylinderGeometry(0.03, 0.03, 9, 6), 0x444444, -4.5); add(new T.ConeGeometry(1, 0.9, 20, 1, true), 0xff5a1f, -4.2); add(new T.BoxGeometry(1.1, 0.9, 0.9), 0xf2efe8, -9.4); add(new T.BoxGeometry(1.14, 0.22, 0.94), 0xd8402a, -9.4); add(new T.CylinderGeometry(0.03, 0.03, 1.2, 6), 0x222222, -10.4, 0.3)
  }
  ride(h: number, time: number) {
    this.only('balloon'); const k = h / 1000, r = 2.6 * Math.pow(1.225 / air(h).rho, 1 / 3) * 0.62, x = 40 * k * 10, b = V(x, h + 14, 40); this.balloon.position.copy(b); this.env.scale.setScalar(Math.min(r, 8)); this.env.position.y = Math.min(r, 8) * 1.2; this.balloon.rotation.set(Math.sin(time * 0.8) * 0.03, time * 0.1, Math.cos(time * 0.7) * 0.04)
    const y = 0.25 + this.yaw, sz = Math.min(r, 8), d = (27 + sz * 2.6) * this.zoom, e = 0.06 + this.tilt; this.look(b.clone().add(V(Math.sin(y) * d * Math.cos(e), -2 + Math.sin(e) * d, Math.cos(y) * d * Math.cos(e))), b.clone().add(V(0, sz * 0.9 - 2, 0)), 48); this.fx.begin(b); this.focus.copy(b); this.draw(time)
  }

  // --- Newton's cannon ---
  static shot(v: number): Shot {
    let x = 0, y = RE + 200e3, vx = v, vy = 0, t = 0, ang = 0, la = 0, hit = false, esc = false, lap = false; const c = [V(x, y - RE, 0)], T_ = [0], H = 2; let n = 0
    while (t < 60000) { const g = (x: number, y: number) => { const r = Math.hypot(x, y), k = -MU / (r * r * r); return [k * x, k * y] }, a = g(x, y); vx += a[0] * H / 2; vy += a[1] * H / 2; x += vx * H; y += vy * H; const b = g(x, y); vx += b[0] * H / 2; vy += b[1] * H / 2; t += H; const q = Math.atan2(x, y); ang += Math.atan2(Math.sin(q - la), Math.cos(q - la)); la = q; const r = Math.hypot(x, y); if (++n % 8 === 0) { c.push(V(x, y - RE, 0)); T_.push(t) } if (r < RE) { hit = true; break } if (r > 9 * RE) { esc = true; break } if (ang > 2 * Math.PI) { lap = true; break } }
    c.push(V(x, y - RE, 0)); T_.push(t); return { c, t: T_, hit, esc, lap, v }
  }
  cannon(shots: { s: Shot; col: number }[], cur: number, time: number, dt: number, cam = 1) {
    this.only('globe'); this.w.near0 = 5e5; this.w.far0 = 4e8
    const y = this.yaw, dir = V(0.16, 0.86, 0.5).applyAxisAngle(V(0, 1, 0), y).normalize(), d = 2.0e7 * this.zoom * cam, ctr = V(0, -RE, 0); this.glide(ctr.clone().addScaledVector(dir, d), ctr, 45, dt)
    this.globe.children.filter(o => o.userData.line).forEach(o => { (o as Line2).geometry.dispose(); ((o as Line2).material as LineMaterial).dispose(); this.globe.remove(o) }); const cp = this.w.cam.position, ce = V(0, -RE, 0), oc = cp.clone().sub(ce)
    const hid = (p: T.Vector3) => { const q = p.clone().sub(cp), L = q.length(); q.divideScalar(L); const b = oc.dot(q), c = oc.lengthSq() - RE * RE, D = b * b - c; return D > 0 && -b - Math.sqrt(D) < L && -b > 0 }
    shots.forEach(({ s, col }, i) => { const last = i === shots.length - 1, pos: number[] = [], cl: number[] = [], c = new T.Color(col), n = last ? s.t.findIndex(q => q > cur) : -1, end = last ? (n < 0 ? s.c.length : n) : s.c.length; for (let k = 0; k < end; k++) { pos.push(s.c[k].x, s.c[k].y, s.c[k].z); const a = (hid(s.c[k]) ? 0.1 : 1) * (last ? 6 : 4); cl.push(c.r * a, c.g * a, c.b * a) }
      if (pos.length >= 6) { const g = new LineGeometry(); g.setPositions(pos); g.setColors(cl); const m = new LineMaterial({ linewidth: last ? 5 : 3, vertexColors: true, transparent: true, opacity: last ? 1 : 0.8, depthTest: false }); m.resolution.set(this.w.w, this.w.h); const l = new Line2(g, m); l.userData.line = true; l.frustumCulled = false; this.globe.add(l) }
      if (last) { const e = Math.max(0, end - 1), q = s.c[e]; this.shell.position.copy(q); this.shell.scale.setScalar(95e3); this.shell.visible = !hid(q) } }); if (!shots.length) this.shell.visible = false
    this.fx.begin(V(0, 0, 0)); this.focus.set(0, 3e6, 0); this.draw(time)
  }
}
export const groundTrackLon = (s: Sample) => Math.atan2(s.x, s.y) - OMEGA * s.t
