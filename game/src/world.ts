// The world: sky + Earth pass, local terrain, launch site, post. Pad frame in metres: x east, y up, z south, origin at the pad.
import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SKY_VERT, SKY_FRAG, GROUND_VERT, GROUND_FRAG } from './atmo.ts'
import { RE, SITE } from './data.ts'

export const SUN = new T.Vector3(0.5, 0.66, 0.62).normalize()
export const BASE = 2.4   // the rocket stands on a launch table this high
const D = Math.PI / 180, la = SITE.lat * D, lo = SITE.lon * D
const Ex = new T.Vector3(-Math.sin(lo), Math.cos(lo), 0), Ux = new T.Vector3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)), Sx = new T.Vector3().crossVectors(Ex, Ux)
export const ECEF = new T.Matrix3().set(Ex.x, Ux.x, Sx.x, Ex.y, Ux.y, Sx.y, Ex.z, Ux.z, Sx.z)
const ECEF_T = ECEF.clone().transpose()
/** Geographic point → pad frame, metres. */
export const geo = (lat: number, lon: number, h = 0) => new T.Vector3(Math.cos(lat * D) * Math.cos(lon * D), Math.cos(lat * D) * Math.sin(lon * D), Math.sin(lat * D)).applyMatrix3(ECEF_T).multiplyScalar(RE + h).add(new T.Vector3(0, -RE, 0))
export const rng = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 }
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
export const beam = (a: T.Vector3, b: T.Vector3, w: number) => { const k = new T.BoxGeometry(w, a.distanceTo(b), w); k.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())); k.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return k }

interface HMap { n: number; half: number; h: Float32Array }
const samp = (m: HMap, x: number, z: number) => { const u = Math.min(m.n - 1.001, Math.max(0, (x / m.half + 1) / 2 * m.n - 0.5)), v = Math.min(m.n - 1.001, Math.max(0, (z / m.half + 1) / 2 * m.n - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * m.n + i; return (m.h[k] * (1 - a) + m.h[k + 1] * a) * (1 - b) + (m.h[k + m.n] * (1 - a) + m.h[k + m.n + 1] * a) * b }

class WorldPass extends Pass {
  w: World
  constructor(w: World) { super(); this.w = w; this.needsSwap = false }
  render(r: T.WebGLRenderer, _w: T.WebGLRenderTarget, read: T.WebGLRenderTarget) {
    const w = this.w, c = w.cam; r.setRenderTarget(read); r.autoClear = false; r.clear(true, true, true)
    r.render(w.skyScene, c)
    if (w.showGround) { c.near = 3; c.far = 4e6; c.updateProjectionMatrix(); r.render(w.far, c); r.clearDepth() }
    c.near = w.near0; c.far = w.far0; c.updateProjectionMatrix(); r.render(w.near, c)
  }
}

export class World {
  r: T.WebGLRenderer; cam = new T.PerspectiveCamera(45, 1, 0.5, 4e4); skyScene = new T.Scene(); far = new T.Scene(); near = new T.Scene(); comp: EffectComposer; bloom: UnrealBloomPass
  u: Record<string, T.IUniform>; sky!: T.ShaderMaterial; sunL = new T.DirectionalLight(0xfff3e2, 17); amb = new T.HemisphereLight(0xaecbff, 0xcbb48a, 5); h0 = 0; maps!: { o: HMap; i: HMap }; showGround = true
  near0 = 0.5; far0 = 4e4; shiftX = 0; shiftY = 0; w = 1; h = 1; grounds: T.ShaderMaterial[] = []; pad = new T.Group(); tower = new T.Group(); towerMods!: T.InstancedMesh; arm = new T.Group(); table = new T.Group(); env!: T.Texture; exposure = 0.27
  constructor(canvas: HTMLCanvasElement, film = false) {
    this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: film }); this.r.toneMapping = T.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap
    this.u = { uH: { value: 0.01 }, uUp: { value: V(0, 1, 0) }, uSun: { value: SUN }, uEcef: { value: ECEF }, tCloud: { value: null }, uTime: { value: 0 }, uCloudK: { value: 1 } }
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt)
    this.comp.addPass(new WorldPass(this)); this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.28, 0.5, 11); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass())
    const s = this.sunL; s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.left = s.shadow.camera.bottom = -70; s.shadow.camera.right = s.shadow.camera.top = 70; s.shadow.camera.near = 1; s.shadow.camera.far = 400; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.06
    this.near.add(s, s.target, this.amb)
  }
  async load(base = '', prog: (f: number) => void = () => {}) {
    const L = new T.TextureLoader(); let n = 0
    const tex = async (f: string, rep = false) => { const t = await L.loadAsync(base + 'tex/' + f); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; if (rep) t.wrapS = T.RepeatWrapping; prog(++n / 11); return t }
    const [day, night, spec, cl, indo, stars, so, si, oh, ih] = await Promise.all([tex('earth_day.webp', true), tex('earth_night.webp', true), tex('earth_spec.webp', true), tex('clouds.webp', true), tex('indochina.jpg'), tex('stars.webp', true), tex('site_o.jpg'), tex('site_i.jpg'), tex('site_o_h.png'), tex('site_i_h.png')])
    this.u.tCloud.value = cl
    this.sky = new T.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false, uniforms: { ...this.u, tDay: { value: day }, tNight: { value: night }, tSpec: { value: spec }, tIndo: { value: indo }, tStars: { value: stars }, uPI: { value: this.cam.projectionMatrixInverse }, uCamR: { value: new T.Matrix3() }, uStars: { value: 4 } } })
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.sky); q.frustumCulled = false; this.skyScene.add(q)
    const dec = (t: T.Texture, half: number): HMap => { const im = t.image as HTMLImageElement, c = document.createElement('canvas'); c.width = c.height = im.width; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.width).data, h = new Float32Array(im.width * im.width); for (let i = 0; i < h.length; i++) h[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 16; return { n: im.width, half, h } }
    this.maps = { o: dec(oh, 48000), i: dec(ih, 5000) }; this.h0 = samp(this.maps.i, 0, 0)
    this.terrain(so, oh, si, ih); this.environment(); this.site(); prog(1)
  }
  /** Ground height above the pad, metres (no curvature). */
  ground(x: number, z: number) {
    const m = Math.max(Math.abs(x), Math.abs(z)), r = Math.hypot(x, z), C = 187.5; let h: number
    const og = (x: number, z: number) => { const i = Math.floor(x / C), j = Math.floor(z / C), a = x / C - i, b = z / C - j, f = (i: number, j: number) => samp(this.maps.o, i * C, j * C); return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b }
    if (m >= 4874) h = og(x, z); else { h = samp(this.maps.i, x, z); const w = T.MathUtils.smoothstep(m, 4200, 4860); if (w > 0) h = h * (1 - w) + og(x, z) * w }
    h -= this.h0; const s = T.MathUtils.smoothstep(r, 210, 520); return r < 520 ? h * s - 0.12 * (1 - s) : h
  }
  private terrain(so: T.Texture, oh: T.Texture, si: T.Texture, ih: T.Texture) {
    const mk = (half: number, seg: number, hole: number, img: T.Texture, ht: T.Texture, tHalf: number, edge: number) => {
      const n = seg + 1, P = new Float32Array(n * n * 3), U = new Float32Array(n * n * 2), I: number[] = [], st = half * 2 / seg
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * st, z = -half + j * st, k = j * n + i; P[k * 3] = x; P[k * 3 + 1] = this.ground(x, z) - (x * x + z * z) / (2 * RE); P[k * 3 + 2] = z; U[k * 2] = (x / tHalf + 1) / 2; U[k * 2 + 1] = 1 - (z / tHalf + 1) / 2 }
      for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) { const x = -half + (i + 0.5) * st, z = -half + (j + 0.5) * st; if (hole && Math.max(Math.abs(x), Math.abs(z)) < hole) continue; const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('guv', new T.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals()
      const m = new T.ShaderMaterial({ vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, transparent: edge > 0, uniforms: { ...this.u, tImg: { value: img }, tHt: { value: ht }, uCam: { value: new T.Vector3() }, uEdge: { value: edge } } })
      this.grounds.push(m); const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = hole ? 0 : 1; this.far.add(me)
    }
    mk(48000, 512, 4875, so, oh, 48000, 48000); mk(4875, 312, 0, si, ih, 5000, 0)
  }
  private environment() {   // a small sky dome only for reflections on metal and paint
    const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', uniforms: { s: { value: SUN } }, fragmentShader: 'varying vec3 v;uniform vec3 s;void main(){float y=normalize(v).y;vec3 c=y>0.?mix(vec3(2.6,3.,3.5),vec3(.35,.75,1.9),pow(y,.45)):mix(vec3(2.2,1.95,1.5),vec3(1.5,1.2,.8),-y);c+=vec3(1.,.95,.85)*pow(max(dot(normalize(v),s),0.),350.)*60.;gl_FragColor=vec4(c,1.);}' })
    s.add(new T.Mesh(new T.SphereGeometry(50, 48, 24), m)); const p = new T.PMREMGenerator(this.r); this.env = p.fromScene(s, 0.01).texture; this.near.environment = this.env; p.dispose()
  }
  private site() {
    const P = this.pad; this.near.add(P); const std = (c: number, r = 0.8, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m })
    // apron: concrete slabs fading into sand, a road leaving to the west
    const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d')!, R = rng(7), half = 190, S = 1024 / half, px = (m: number) => 1024 + m * S
    g.fillStyle = '#b9b2a2'; g.fillRect(0, 0, 2048, 2048)
    for (let i = -40; i < 40; i++) for (let j = -40; j < 40; j++) { const v = 150 + R() * 24; g.fillStyle = `rgb(${v},${v - 5},${v - 17})`; g.fillRect(px(i * 5) + 0.7, px(j * 5) + 0.7, 5 * S - 1.2, 5 * S - 1.2) }
    for (let i = 0; i < 5000; i++) { const a = R() * 7, r = 1024 * R(); g.fillStyle = `rgba(${R() < 0.5 ? '70,62,52' : '225,214,190'},${0.02 + R() * 0.06})`; g.beginPath(); g.arc(1024 + Math.cos(a) * r, 1024 + Math.sin(a) * r, 2 + R() * 22, 0, 7); g.fill() }
    const sc = g.createRadialGradient(1024, 1024, 0, 1024, 1024, 30 * S); sc.addColorStop(0, 'rgba(38,34,32,.75)'); sc.addColorStop(0.35, 'rgba(60,54,48,.5)'); sc.addColorStop(1, 'rgba(80,70,60,0)'); g.fillStyle = sc; g.fillRect(0, 0, 2048, 2048)
    g.strokeStyle = '#f4b31a'; g.lineWidth = 0.6 * S; g.setLineDash([3 * S, 2 * S]); g.beginPath(); g.arc(1024, 1024, 34 * S, 0, 7); g.stroke(); g.setLineDash([]); g.strokeStyle = 'rgba(250,250,245,.9)'; g.lineWidth = 0.35 * S; g.beginPath(); g.arc(1024, 1024, 36 * S, 0, 7); g.stroke()
    const im = g.getImageData(0, 0, 2048, 2048), d = im.data
    for (let y = 0; y < 2048; y++) for (let x = 0; x < 2048; x++) { const X = (x - 1024) / S, Z = (y - 1024) / S, r = Math.max(Math.abs(X), Math.abs(Z)), e = 62 + 2.2 * Math.sin(X * 0.31) + 2 * Math.sin(Z * 0.43 + 1) + 1.5 * Math.sin((X + Z) * 1.1), road = X < -50 && Math.abs(Z - 12) < 5.5 + 0.5 * Math.sin(X * 0.6) ? Math.min(1, (190 + X) / 25) : 0; d[(y * 2048 + x) * 4 + 3] = 255 * Math.max(road, Math.min(1, Math.max(0, (e - r) / 2.5))) }
    g.putImageData(im, 0, 0)
    const at = new T.CanvasTexture(c); at.colorSpace = T.SRGBColorSpace; at.anisotropy = 16
    const ap = new T.Mesh(new T.PlaneGeometry(half * 2, half * 2), new T.MeshStandardMaterial({ map: at, transparent: true, roughness: 0.95 })); ap.rotation.x = -Math.PI / 2; ap.receiveShadow = true; ap.position.y = 0.02; P.add(ap)
    const shade = new T.Mesh(new T.PlaneGeometry(420, 420), new T.ShadowMaterial({ opacity: 0.5 })); shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; shade.position.y = -0.02; P.add(shade)
    const add = (ge: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, parent: T.Object3D = P) => { const k = new T.Mesh(ge, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; parent.add(k); return k }
    const steel = std(0x9aa4ad, 0.45, 0.7), white = std(0xeeeae0, 0.45), red = std(0xd8402a, 0.5), dark = std(0x3b3f45, 0.6, 0.4), conc = std(0xa9a294, 0.95), yel = std(0xf4b31a, 0.5)
    // launch table: a ring on four legs over a flame deflector
    P.add(this.table); const tb = this.table; add(new T.TorusGeometry(2.6, 0.32, 10, 40), dark, 0, BASE - 0.25, 0, tb).rotation.x = Math.PI / 2
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; add(new T.BoxGeometry(0.55, BASE, 0.55), yel, Math.cos(a) * 2.6, BASE / 2 - 0.1, Math.sin(a) * 2.6, tb); add(new T.BoxGeometry(1.1, 0.3, 1.1), conc, Math.cos(a) * 2.6, 0.15, Math.sin(a) * 2.6, tb) }
    add(new T.CylinderGeometry(0.1, 2, 1.3, 4), dark, 0, 0.65, 0, tb).rotation.y = Math.PI / 4
    // tower: one 3 m truss module, instanced upwards
    const B: T.BufferGeometry[] = [], w = 1.5, co = [[-w, -w], [w, -w], [w, w], [-w, w]]
    for (let i = 0; i < 4; i++) { const [x, z] = co[i], [x2, z2] = co[(i + 1) % 4]; B.push(beam(V(x, 0, z), V(x, 3, z), 0.2), beam(V(x, 3, z), V(x2, 3, z2), 0.13), beam(V(x, 0, z), V(x2, 3, z2), 0.08), beam(V(x2, 0, z2), V(x, 3, z), 0.08)) }
    const deck = new T.BoxGeometry(2.9, 0.06, 2.9); deck.translate(0, 2.97, 0); B.push(deck)
    const M = new T.Matrix4(); this.towerMods = new T.InstancedMesh(mergeGeometries(B)!, std(0xffffff, 0.5, 0.25), 24); this.towerMods.castShadow = this.towerMods.receiveShadow = true; for (let i = 0; i < 24; i++) { this.towerMods.setMatrixAt(i, M.makeTranslation(0, i * 3, 0)); this.towerMods.setColorAt(i, new T.Color(i % 2 ? 0xf3eee4 : 0xd8402a)) }
    this.towerMods.frustumCulled = false; this.tower.add(this.towerMods); P.add(this.tower)
    const arms: T.BufferGeometry[] = []; for (const z of [-0.5, 0.5]) { arms.push(beam(V(0, 0, z), V(4, 0, z), 0.13), beam(V(0, 0.8, z), V(4, 0.8, z), 0.13)); for (let i = 0; i < 4; i++) arms.push(beam(V(i, 0, z), V(i + 1, 0.8, z), 0.07), beam(V(i, 0.8, z), V(i, 0, z), 0.07)) } const fl = new T.BoxGeometry(4, 0.06, 1); fl.translate(2, 0, 0); arms.push(fl)
    add(mergeGeometries(arms)!, yel, 0, 0, 0, this.arm); this.tower.add(this.arm)
    // tank farm, lightning masts, bunker, floodlights, trucks
    for (let i = 0; i < 3; i++) { const x = -38 + i * 11, z = -40; add(new T.SphereGeometry(3.6, 40, 24), white, x, 5.2, z); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; add(new T.CylinderGeometry(0.16, 0.16, 5.4, 8), steel, x + Math.cos(a) * 3.2, 2.7, z + Math.sin(a) * 3.2) } add(new T.TorusGeometry(3.62, 0.12, 6, 48), i === 1 ? yel : red, x, 5.2, z).rotation.x = Math.PI / 2 }
    for (let i = 0; i < 4; i++) { const x = 6 + i * 4.2; add(new T.CylinderGeometry(1.5, 1.5, 9, 28), white, x, 2.1, -42).rotation.x = Math.PI / 2; for (const s of [-4.5, 4.5]) add(new T.SphereGeometry(1.5, 28, 14), white, x, 2.1, -42 + s).scale.z = 0.45; add(new T.BoxGeometry(2.4, 0.8, 1), conc, x, 0.4, -45); add(new T.BoxGeometry(2.4, 0.8, 1), conc, x, 0.4, -39) }
    add(new T.TubeGeometry(new T.CatmullRomCurve3([V(-27, 1, -36), V(-27, 0.6, -20), V(-12, 0.6, -14), V(-8, 0.6, -5), V(-6, 0.6, 0)]), 60, 0.22, 8), white, 0, 0, 0); add(new T.TubeGeometry(new T.CatmullRomCurve3([V(12, 1, -37), V(8, 0.6, -24), V(-7, 0.6, -14), V(-6, 0.6, -2)]), 60, 0.18, 8), steel, 0, 0, 0)
    for (const [x, z] of [[-50, -24], [50, -30], [-56, 48]]) { add(new T.CylinderGeometry(0.16, 0.7, 46, 8), steel, x, 23, z); add(new T.CylinderGeometry(0.05, 0.12, 8, 6), white, x, 50, z) }
    const lampM = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 5 })
    for (const [x, z, a] of [[-26, 44, 0.5], [40, 12, -1.3], [4, 50, 0]]) { add(new T.CylinderGeometry(0.14, 0.2, 9, 8), dark, x, 4.5, z); const b = add(new T.BoxGeometry(3, 1.6, 0.3), dark, x, 9.4, z); b.rotation.set(0.25, a, 0); const e = add(new T.BoxGeometry(2.8, 1.4, 0.1), lampM, x, 9.4, z - 0.15); e.rotation.copy(b.rotation) }
    add(new T.BoxGeometry(16, 4, 9), conc, -52, 1.6, 34).rotation.y = 0.35
    for (const [x, z, a, col] of [[-20, 20, 0.3, 0xf3f1ea], [-24, 25, 0.3, 0xd8402a], [-33, 22, 1.2, 0xf3f1ea]]) { const k = new T.Group(); k.position.set(x, 0, z); k.rotation.y = a; P.add(k); const pm = std(col, 0.35, 0.1); add(new T.BoxGeometry(5, 0.85, 1.95), pm, 0, 0.85, 0, k); add(new T.BoxGeometry(1.9, 0.75, 1.8), pm, -0.2, 1.6, 0, k); add(new T.BoxGeometry(1.95, 0.5, 1.84), std(0x18242c, 0.1, 0.5), -0.2, 1.62, 0, k); for (const wx of [-1.6, 1.6]) for (const wz of [-0.9, 0.9]) add(new T.CylinderGeometry(0.42, 0.42, 0.28, 18), std(0x1a1a1a), wx, 0.42, wz, k).rotation.x = Math.PI / 2 }
    // fence and shrubs give the eye a scale
    const fence: T.BufferGeometry[] = [], post = (x: number, z: number) => { const q = new T.CylinderGeometry(0.05, 0.05, 2.4, 5); q.translate(x, 1.1, z); fence.push(q) }
    for (let i = 0; i < 44; i++) { const t = -82 + i * 4; post(t, -82); post(t, 82); post(90, t); if (Math.abs(t - 12) > 8) post(-82, t) } add(mergeGeometries(fence)!, steel, 0, 0, 0)
    const leaf: T.BufferGeometry[] = [], RR = rng(3); for (let i = 0; i < 46; i++) { const q = new T.PlaneGeometry(0.75, 0.42); q.rotateX(RR() * 3); q.rotateY(RR() * 6); q.rotateZ(RR() * 2); const a = RR() * 6.28, e = Math.acos(RR()), r = 0.45 + RR() * 0.55; q.translate(Math.cos(a) * Math.sin(e) * r, Math.cos(e) * r * 0.75 + 0.1, Math.sin(a) * Math.sin(e) * r); leaf.push(q) }
    const N = 2600, sh = new T.InstancedMesh(mergeGeometries(leaf)!, new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide }), N), q0 = new T.Quaternion(), ax = V(0, 1, 0); let k = 0
    for (let t = 0; k < N && t < 60000; t++) { const a = RR() * 6.2832, r = 95 + 900 * RR() ** 1.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 520 || (x < 0 && Math.abs(z - 12) < 9)) continue; const cl = Math.sin(x * 0.021 + 1) * Math.sin(z * 0.027) + Math.sin(x * 0.06 + z * 0.05) * 0.5; if (cl < 0.15 - RR() * 0.5) continue; const s = 0.6 + RR() * RR() * 2.6; sh.setMatrixAt(k, M.compose(V(x, this.ground(x, z) - 0.1, z), q0.setFromAxisAngle(ax, a * 9), V(s, s * (0.7 + RR() * 0.5), s))); sh.setColorAt(k++, new T.Color().setHSL(0.2 + RR() * 0.1, 0.35 + RR() * 0.2, 0.16 + RR() * 0.12)) }
    sh.count = k; sh.frustumCulled = false; P.add(sh)
  }
  /** Tower height and distance for a rocket of length len and diameter d; armOut 0 = at the rocket, 1 = swung away. */
  setTower(len: number, d: number, armOut = 0) { const k = T.MathUtils.clamp((d / 2 + 0.75) / 2.5, 0.42, 1.3); this.table.scale.set(k, 1, k); this.towerMods.count = Math.min(24, Math.ceil((len + BASE + 2.5) / 3)); this.tower.position.set(-(d / 2 + 5.4), 0, 0); this.arm.position.set(1.5, BASE + len * 0.72, 0); this.arm.rotation.y = -armOut * 1.9; this.arm.scale.x = 3.9 / 4 }
  size(w: number, h: number, dpr: number) { this.w = w; this.h = h; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.comp.setPixelRatio(dpr); this.comp.setSize(w, h); this.cam.aspect = w / h }
  private applyShift() { if (this.shiftX || this.shiftY) this.cam.setViewOffset(this.w, this.h, -this.shiftX * this.w, -this.shiftY * this.h, this.w, this.h); else if (this.cam.view) this.cam.clearViewOffset() }
  /** 1 in sunlight, 0 in the Earth's shadow, at a point in the pad frame. */
  sunAt(p: T.Vector3) { const y = p.y + RE, r = Math.hypot(p.x, y, p.z), mu = (p.x * SUN.x + y * SUN.y + p.z * SUN.z) / r, dip = -Math.sqrt(Math.max(0, 1 - (RE / Math.max(r, RE)) ** 2)); return T.MathUtils.smoothstep(mu, dip - 0.02, dip + 0.05) }
  /** Put the matrices in place for the current camera (also needed before project()). */
  prepare() { const c = this.cam; c.updateMatrixWorld(true); this.applyShift(); c.near = this.near0; c.far = this.far0; c.updateProjectionMatrix() }
  render(time: number, focus: T.Vector3) {
    const c = this.cam, p = c.position, y = p.y + RE, r = Math.hypot(p.x, y, p.z), low = r - RE < 2000
    this.prepare()
    this.u.uH.value = Math.max(0.0015, (low ? p.y + (p.x * p.x + p.z * p.z) / (2 * RE) : r - RE) / 1000 + this.h0 / 1000)
    ;(this.u.uUp.value as T.Vector3).set(p.x / r, y / r, p.z / r); this.u.uTime.value = time
    ;(this.sky.uniforms.uCamR.value as T.Matrix3).setFromMatrix4(c.matrixWorld); (this.sky.uniforms.uPI.value = this.sky.uniforms.uPI.value === c.projectionMatrixInverse ? new T.Matrix4() : this.sky.uniforms.uPI.value).copy(c.projectionMatrixInverse)
    for (const g of this.grounds) (g.uniforms.uCam.value as T.Vector3).copy(p)
    this.showGround = r - RE < 900e3 && Math.hypot(p.x, p.z) < 2.5e6; this.pad.visible = p.length() < 60000
    const alt = Math.max(0, focus.y / 1000), k = Math.exp(-alt / 9), lit = this.sunAt(focus)
    this.sunL.intensity = (17 + 4 * (1 - k)) * lit; this.sunL.target.position.copy(focus); this.sunL.position.copy(focus).addScaledVector(SUN, 200); this.amb.intensity = (1.6 + 2.6 * k) * (0.15 + 0.85 * lit); this.near.environmentIntensity = (0.3 + 0.7 * k) * (0.1 + 0.9 * lit)
    this.r.toneMappingExposure = this.exposure; this.comp.render()
  }
  /** Screen position (CSS px) of a pad-frame point, or null when behind the camera or behind the Earth. */
  project(v: T.Vector3) {
    const p = this.cam.position, d = v.clone().sub(p), L = d.length(); d.divideScalar(L); const o = V(p.x, p.y + RE, p.z), b = o.dot(d), c = o.lengthSq() - (RE - 2000) ** 2, q = b * b - c; if (q > 0 && -b - Math.sqrt(q) > 0 && -b - Math.sqrt(q) < L * 0.998) return null
    const s = v.clone().applyMatrix4(this.cam.matrixWorldInverse); if (s.z > 0) return null; s.applyMatrix4(this.cam.projectionMatrix); return { x: (s.x + 1) / 2 * this.w, y: (1 - s.y) / 2 * this.h }
  }
}
