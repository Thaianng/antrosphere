// The world: sky + Earth pass, local terrain, launch site, post. Pad frame in metres: x east, y up, z south, origin at the pad.
import * as T from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { loadAssets, site, veg } from './assets.ts'
import { SKY_VERT, SKY_FRAG, GROUND_VERT, GROUND_FRAG } from './atmo.ts'
import { RE, SITE } from './data.ts'

export const SUN = new T.Vector3(0.5, 0.66, 0.62).normalize()
/** The photographed sky (Poly Haven, kloofendal_38d): turned so that its sun sits on SUN, and scaled to the radiance of the computed air. */
const SKY_TURN = Math.atan2(0.62, 0.5) / (2 * Math.PI) + 0.5 - 0.59967, SKY_K = 3.6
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
  u: Record<string, T.IUniform>; sky!: T.ShaderMaterial; sunL = new T.DirectionalLight(0xfff1de, 17); amb = new T.HemisphereLight(0xaecbff, 0xcbb48a, 1); h0 = 0; maps!: { o: HMap; i: HMap }; showGround = true
  near0 = 0.5; far0 = 4e4; shiftX = 0; shiftY = 0; w = 1; h = 1; grounds: T.ShaderMaterial[] = []; pad = new T.Group(); tower = new T.Group(); towerMods: T.InstancedMesh[] = []; cap!: T.Object3D; arm = new T.Group(); table = new T.Group(); env!: T.Texture; exposure = 0.27
  constructor(canvas: HTMLCanvasElement, film = false) {
    this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: film }); this.r.toneMapping = T.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap
    this.u = { uH: { value: 0.01 }, uUp: { value: V(0, 1, 0) }, uSun: { value: SUN }, uEcef: { value: ECEF }, tCloud: { value: null }, uTime: { value: 0 }, uCloudK: { value: 1 }, tSand: { value: null }, tSandN: { value: null }, tGrav: { value: null }, tGravN: { value: null } }
    const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(this.r, rt)
    this.comp.addPass(new WorldPass(this)); this.bloom = new UnrealBloomPass(new T.Vector2(4, 4), 0.28, 0.5, 11); this.comp.addPass(this.bloom); const op = new OutputPass(); op.material.fragmentShader = op.material.fragmentShader.replace('// color space', 'vec3 gc=gl_FragColor.rgb;float gy=dot(gc,vec3(.2126,.7152,.0722));gc=max(mix(vec3(gy),gc,1.13),0.);gl_FragColor.rgb=mix(gc,gc*gc*(3.-2.*gc),.22);\n// color space'); this.comp.addPass(op)
    const s = this.sunL; s.castShadow = true; s.shadow.mapSize.set(4096, 4096); s.shadow.camera.left = s.shadow.camera.bottom = -85; s.shadow.camera.right = s.shadow.camera.top = 85; s.shadow.camera.near = 1; s.shadow.camera.far = 400; s.shadow.bias = -0.0003; s.shadow.normalBias = 0.035; s.shadow.radius = 2.2
    this.near.add(s, s.target, this.amb)
  }
  async load(base = '', prog: (f: number) => void = () => {}) {
    const L = new T.TextureLoader(); let n = 0
    const tex = async (f: string, rep = 0) => { const t = await L.loadAsync(base + 'tex/' + f); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; if (rep) t.wrapS = T.RepeatWrapping; if (rep > 1) t.wrapT = T.RepeatWrapping; prog(++n / 22); return t }
    const [day, night, spec, cl, indo, stars, so, si, oh, ih, sky, sand, sandN, grav, gravN, cc, cn, cr] = await Promise.all([tex('earth_day.webp', 1), tex('earth_night.webp', 1), tex('earth_spec.webp', 1), tex('clouds.webp', 1), tex('indochina.jpg'), tex('stars.webp', 1), tex('site_o.jpg'), tex('site_i.jpg'), tex('site_o_h.png'), tex('site_i_h.png'), tex('sky.webp', 1), tex('g_sand.webp', 2), tex('g_sand_n.webp', 2), tex('g_grav.webp', 2), tex('g_grav_n.webp', 2), tex('g_conc.webp', 2), tex('g_conc_n.webp', 2), tex('g_conc_r.webp', 2), loadAssets(base, () => prog(++n / 22))])
    sky.generateMipmaps = false; sky.minFilter = T.LinearFilter; Object.assign(this.u.tSand, { value: sand }); this.u.tSandN.value = sandN; this.u.tGrav.value = grav; this.u.tGravN.value = gravN
    this.u.tCloud.value = cl
    this.sky = new T.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthTest: false, depthWrite: false, uniforms: { ...this.u, tDay: { value: day }, tNight: { value: night }, tSpec: { value: spec }, tIndo: { value: indo }, tStars: { value: stars }, tSky: { value: sky }, uHdr: { value: V(1, SKY_TURN, SKY_K * 1.5) }, uPI: { value: this.cam.projectionMatrixInverse }, uCamR: { value: new T.Matrix3() }, uStars: { value: 4 } } })
    const q = new T.Mesh(new T.PlaneGeometry(2, 2), this.sky); q.frustumCulled = false; this.skyScene.add(q)
    const dec = (t: T.Texture, half: number): HMap => { const im = t.image as HTMLImageElement, c = document.createElement('canvas'); c.width = c.height = im.width; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.width).data, h = new Float32Array(im.width * im.width); for (let i = 0; i < h.length; i++) h[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 16; return { n: im.width, half, h } }
    this.maps = { o: dec(oh, 48000), i: dec(ih, 5000) }; this.h0 = samp(this.maps.i, 0, 0)
    this.terrain(so, oh, si, ih); this.environment(sky); this.apron(cc, cn, cr); this.site(); this.plants(); prog(1)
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
  private environment(sky: T.Texture) {   // light from the photographed sky and the sunlit ground, for every metal and paint surface
    const s = new T.Scene(), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', uniforms: { s: { value: SUN }, t: { value: sky }, k: { value: V(1, SKY_TURN, SKY_K) } }, fragmentShader: 'varying vec3 v;uniform vec3 s,k;uniform sampler2D t;void main(){vec3 d=normalize(v);vec3 q=pow(textureLod(t,vec2(atan(d.z,d.x)/6.2831853+.5-k.y,asin(clamp(d.y,.02,1.))*.63662),0.).rgb,vec3(2.4))*4.*k.z;q=min(q,vec3(9.));vec3 g=mix(vec3(1.7,1.55,1.3),vec3(1.15,1.,.8),clamp(-d.y*2.,0.,1.));vec3 c=mix(g,q,smoothstep(-.01,.03,d.y));c+=vec3(1.,.95,.85)*pow(max(dot(d,s),0.),500.)*40.;gl_FragColor=vec4(c,1.);}' })
    s.add(new T.Mesh(new T.SphereGeometry(50, 64, 32), m)); const p = new T.PMREMGenerator(this.r); this.env = p.fromScene(s, 0.004, 0.1, 100, { size: 512 }).texture; this.near.environment = this.env; p.dispose()
  }
  /** Concrete apron: scanned slabs, joints, stains, scorch and painted rings drawn in metres, so they stay sharp up close. */
  private apron(map: T.Texture, nor: T.Texture, rgh: T.Texture) {
    const half = 190, g = new T.PlaneGeometry(half * 2, half * 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * half * 2 / 4.2, uv.getY(i) * half * 2 / 4.2)
    map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true; for (const t of [map, nor, rgh]) t.anisotropy = 16
    const m = new T.MeshStandardMaterial({ map, normalMap: nor, roughnessMap: rgh, roughness: 1, transparent: true, normalScale: new T.Vector2(0.9, 0.9) })
    m.onBeforeCompile = q => {
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=vec2(position.x,-position.y);')
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vM;float hh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}float ff(vec2 p){return nn(p)*.5+nn(p*2.1+7.)*.28+nn(p*4.3+3.)*.14+nn(p*9.1)*.08;}
float ln(float d,float w){float e=fwidth(d);return clamp((w-abs(d))/e+.5,0.,1.)*clamp(w*2./e,0.,1.);}`)
      .replace('#include <map_fragment>', `vec2 M=vM;float r=length(M);vec3 c1=texture2D(map,vMapUv).rgb,cm=textureLod(map,vMapUv,10.).rgb,c2=texture2D(map,vMapUv*.231+.37).rgb;
vec3 k=c1/cm*mix(vec3(1.),c2/cm,.5);float big=ff(M*.05),mid=ff(M*.31+4.),fine=nn(M*3.);vec2 sl=floor(M/5.);
vec3 col=vec3(.39,.375,.345)*mix(vec3(1.),k,.8)*(.86+.22*hh(sl))*(.78+.44*big);
vec2 jd=abs(fract(M/5.)-.5)*5.;float jt=max(ln(2.5-jd.x,.018),ln(2.5-jd.y,.018));col*=1.-.72*jt;col*=1.-.16*smoothstep(2.15,2.5,max(jd.x,jd.y))*mid*2.;
col=mix(col,vec3(.5,.43,.32),smoothstep(.5,.72,ff(M*.09+20.))*.35);                                             // drifted sand
col*=1.-.45*smoothstep(.62,.8,ff(M*.21+60.));                                                                   // oil and water marks
float wear=smoothstep(.22,.5,ff(M*1.7+9.)+.12*fine);float yl=ln(r-34.,.3)*step(.4,fract(atan(M.y,M.x)*34./5.));col=mix(col,vec3(.86,.47,.03),yl*wear*.92);col=mix(col,vec3(.86),ln(r-36.,.17)*wear*.9);
float lane=ln(abs(M.y-12.)-4.2,.09)*step(M.x,-37.)+ln(M.y-12.,.08)*step(M.x,-37.)*step(.5,fract(M.x/6.));col=mix(col,vec3(.84),clamp(lane,0.,1.)*wear*.85);
float an=atan(M.y,M.x),ray=.72+.5*ff(M*.35+31.)*(.6+.8*ff(vec2(an*9.,r*.05)));float sc=exp(-r/8.5)*1.5+exp(-abs(M.y)/5.)*exp(-abs(M.x)/17.)*.75;col*=mix(vec3(1.),vec3(.2,.185,.175),clamp(sc*ray*.85,0.,1.));
float m0=max(abs(M.x),abs(M.y)),ed=62.+4.*(ff(M*.16)-.5)*2.+1.6*(fine-.5),road=M.x<-50.?(1.-smoothstep(5.2,6.4,abs(M.y-12.)+(ff(M*.4)-.5)*1.6))*smoothstep(-190.,-165.,M.x):0.;
diffuseColor.rgb=col;diffuseColor.a=max(road,1.-smoothstep(-1.2,1.2,m0-ed));`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(.62,.98,texture2D(roughnessMap,vRoughnessMapUv).g)-.12*smoothstep(.62,.8,ff(vM*.21+60.));`)
    }
    const ap = new T.Mesh(g, m); ap.rotation.x = -Math.PI / 2; ap.receiveShadow = true; ap.position.y = 0.02; ap.renderOrder = -2; this.pad.add(ap)
    const shade = new T.Mesh(new T.PlaneGeometry(420, 420), new T.ShadowMaterial({ opacity: 0.62 })); shade.rotation.x = -Math.PI / 2; shade.receiveShadow = true; shade.position.y = -0.02; shade.renderOrder = -3; this.pad.add(shade)
  }
  private site() {
    const P = this.pad, M = new T.Matrix4(); this.near.add(P)
    const prep = (o: T.Object3D) => { o.traverse(k => { const m = k as T.Mesh; if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; for (const a of [m.material].flat() as T.MeshStandardMaterial[]) { a.side = T.FrontSide; for (const t of [a.map, a.normalMap, a.roughnessMap]) if (t) t.anisotropy = 8; if (a.name === 'lamp') { a.emissive.setRGB(1, 0.93, 0.78); a.emissiveIntensity = 5 } if (a.name === 'scorched' || a.name === 'grate') a.side = T.DoubleSide } }); return o }
    P.add(prep(site.static)); this.table.add(prep(site.table)); P.add(this.table)
    // tower: one 3 m bay, instanced upwards; its frame alternates red and white
    prep(site.bay); site.bay.updateMatrixWorld(true); site.bay.traverse(o => { const m = o as T.Mesh; if (!m.isMesh) return; const im = new T.InstancedMesh(m.geometry, m.material as T.Material, 24), tint = (m.material as T.Material).name === 'tower'; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; for (let i = 0; i < 24; i++) { im.setMatrixAt(i, M.makeTranslation(0, i * 3, 0).multiply(m.matrixWorld)); if (tint) im.setColorAt(i, new T.Color(i % 2 ? 0xe9e6de : 0xc22a14)) } this.towerMods.push(im); this.tower.add(im) })
    prep(site.cap); site.cap.traverse(o => { const m = o as T.Mesh; if (m.isMesh && (m.material as T.Material).name === 'tower') { m.material = (m.material as T.MeshStandardMaterial).clone(); (m.material as T.MeshStandardMaterial).color.set(0xc22a14) } }); this.cap = site.cap; this.tower.add(this.cap)
    this.arm.add(prep(site.arm)); const br = new T.MeshStandardMaterial({ color: 0x7d858c, roughness: 0.5, metalness: 0.4 }); for (const y of [0.05, 1.1]) { const k = new T.Mesh(new T.BoxGeometry(0.7, 0.12, 0.5), br); k.position.set(2.35, y, 0); k.castShadow = k.receiveShadow = true; this.hinge.add(k) } this.tower.add(this.arm, this.hinge); P.add(this.tower); prep(site.stand)
    // chain-link fence
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; x.strokeStyle = '#fff'; x.lineWidth = 5; for (let i = -2; i < 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 128, 128); x.moveTo(i * 64 + 128, 0); x.lineTo(i * 64, 128); x.stroke() }
    const ft = new T.CanvasTexture(c); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.anisotropy = 16; const fm = new T.MeshStandardMaterial({ color: 0xaab0b2, roughness: 0.45, metalness: 0.6, map: ft, alphaMap: ft, transparent: true, side: T.DoubleSide, depthWrite: false }), pan: T.BufferGeometry[] = [], post: T.BufferGeometry[] = []
    const run = (ax: number, az: number, bx: number, bz: number) => { const L = Math.hypot(bx - ax, bz - az), g = new T.PlaneGeometry(L, 2.3), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L / 0.16, u.getY(i) * 2.3 / 0.16); g.rotateY(-Math.atan2(bz - az, bx - ax)); g.translate((ax + bx) / 2, 1.2, (az + bz) / 2); pan.push(g); const n = Math.round(L / 3); for (let i = 0; i <= n; i++) { const X = ax + (bx - ax) * i / n, Z = az + (bz - az) * i / n; post.push(new T.CylinderGeometry(0.035, 0.035, 2.75, 8).translate(X, 1.3, Z)) } for (const y of [2.36, 2.5, 2.62]) post.push(beam(V(ax, y, az), V(bx, y, bz), y < 2.4 ? 0.04 : 0.012)) }
    run(-82, -82, 90, -82); run(90, -82, 90, 90); run(90, 90, -82, 90); run(-82, 90, -82, 21); run(-82, 3, -82, -82)
    const f = new T.Mesh(mergeGeometries(pan)!, fm); f.renderOrder = 2; P.add(f); const q = new T.Mesh(mergeGeometries(post)!, new T.MeshStandardMaterial({ color: 0x8f979b, roughness: 0.45, metalness: 0.7 })); q.castShadow = true; P.add(q)
  }
  hinge = new T.Group()
  /** Scrub, grass and stones from scans: dense models near the pad, light ones further out, in 140 m blocks so the ones out of view cost nothing. */
  private plants() {
    const R = rng(3), C = 140, M = new T.Matrix4(), Q = new T.Quaternion(), ax = V(0, 1, 0), cells = new Map<string, { id: string; m: T.Matrix4; c: T.Color }[]>(), shadow: T.Matrix4[] = [], put = (id: string, x: number, z: number, s: number, sy = s, sink = 0.05, col = 1) => { const k = `${id}|${Math.floor(x / C)}|${Math.floor(z / C)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k)!.push({ id, m: new T.Matrix4().compose(V(x, this.ground(x, z) - sink * s, z), Q.setFromAxisAngle(ax, R() * 6.28), V(s, sy, s)), c: new T.Color().setRGB(col * (0.92 + R() * 0.16), col, col * (0.85 + R() * 0.15)) }) }
    const land = (x: number, z: number) => x < 470 && this.ground(x, z) + this.h0 > 1.2, road = (x: number, z: number) => x < 0 && Math.abs(z - 12) < 9, dens = (x: number, z: number) => Math.sin(x * 0.021 + 1) * Math.sin(z * 0.027) + Math.sin(x * 0.06 + z * 0.05) * 0.5
    const near = ['bush_a', 'bush_b', 'bush_c', 'bush_d', 'bush_e', 'bush_f', 'bush_g'], far = ['bush_a', 'bush_b', 'bush_d']
    const shade = (x: number, z: number, r: number) => shadow.push(new T.Matrix4().compose(V(x - SUN.x * r * 0.6, this.ground(x, z) + 0.03, z - SUN.z * r * 0.6), Q.identity(), V(r, 1, r)))
    for (let t = 0, n = 0; n < 1300 && t < 40000; t++) { const a = R() * 6.2832, r = 68 + 260 * R() ** 1.1, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 67 || !land(x, z) || road(x, z) || dens(x, z) < 0.15 - R() * 0.95) continue; const id = near[R() * 7 | 0], s = id < 'bush_e' ? 0.9 + R() * 1.5 : 0.8 + R() * 1.1; put(id, x, z, s, s * (0.8 + R() * 0.35)); shade(x, z, s * 1.3); n++ }
    for (let t = 0, n = 0; n < 46 && t < 9000; t++) { const a = R() * 6.2832, r = 105 + 420 * R(), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 96 || !land(x, z) || road(x, z) || dens(x, z) < 0.2) continue; const s = 0.8 + R() * 0.6; put(R() < 0.5 ? 'bush_h' : 'bush_i', x, z, s, s, 0.04); shade(x, z, s * 2.6); n++ }
    for (let t = 0, n = 0; n < 2600 && t < 90000; t++) { const a = R() * 6.2832, r = 330 + 900 * R() ** 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!land(x, z) || road(x, z) || dens(x, z) < 0.15 - R() * 0.5) continue; const s = 1.4 + R() * R() * 2.8; put(far[R() * 3 | 0], x, z, s, s * (0.7 + R() * 0.4)); shade(x, z, s * 1.3); n++ }
    for (let t = 0, n = 0; n < 1000 && t < 40000; t++) { const a = R() * 6.2832, r = 64 + 210 * R() ** 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 64.5 || !land(x, z) || road(x, z)) continue; const s = 0.55 + R() * 0.6; put(R() < 0.5 ? 'grass_a' : 'grass_b', x, z, s, s * (0.55 + R() * 0.4), 0.02, 1.1); n++ }
    const ids = { rock_a: 0, rock_b: 0, rock_c: 0 }; void ids
    for (const [x, z, s] of [[-74, 44, 1.5], [-88, 52, 1.8], [-96, 30, 1.3], [-118, -34, 1.7], [-104, -50, 1.4], [108, -60, 1.6], [122, -38, 1.9], [100, 70, 1.5], [-30, -118, 1.8], [40, -126, 1.6], [64, -112, 1.3]]) { put('tree_a', x, z, s, s * (0.9 + R() * 0.2), 0.03); shade(x, z, s * 2.6) }
    for (let i = 0; i < 70; i++) { const a = R() * 6.2832, r = 70 + 300 * R(), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.max(Math.abs(x), Math.abs(z)) < 68 || !land(x, z) || road(x, z)) continue; const s = 0.12 + R() * R() * 0.7; put('rock_a', x, z, s, s, 0.35); shade(x, z, s * 1.2) }
    for (const l of cells.values()) for (const p of veg[l[0].id] ?? []) { const im = new T.InstancedMesh(p.geo, p.mat, l.length); l.forEach((e, i) => { im.setMatrixAt(i, e.m); im.setColorAt(i, e.c) }); im.computeBoundingSphere(); im.receiveShadow = true; im.castShadow = l.some(e => Math.hypot(e.m.elements[12], e.m.elements[14]) < 130); this.pad.add(im) }
    const g = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), sm = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float r=dot(v,v);gl_FragColor=vec4(0.,0.,0.,.62*pow(max(1.-r,0.),1.4));}' }), shadow.length); shadow.forEach((m, i) => sm.setMatrixAt(i, m)); sm.frustumCulled = false; sm.renderOrder = -1; this.pad.add(sm); void M
  }
  /** Tower height and distance for a rocket of length len and diameter d; armOut 0 = at the rocket, 1 = swung away. */
setTower(len: number, d: number, armOut = 0) { const k = T.MathUtils.clamp((d / 2 + 0.75) / 2.5, 0.42, 1.3), n = Math.min(24, Math.ceil((len + BASE + 2.5) / 3)); this.table.scale.set(k, 1, k); for (const m of this.towerMods) m.count = n; this.cap.position.y = n * 3; this.tower.position.set(-(d / 2 + 6.35), 0, 0); const y = BASE + len * 0.72; this.hinge.position.y = y; this.arm.position.set(2.75, y, 0); this.arm.rotation.y = -armOut * 1.45; this.arm.scale.x = 0.87 }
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
    ;(this.sky.uniforms.uHdr.value as T.Vector3).x = (1 - T.MathUtils.smoothstep(r - RE, 1800, 8000)) * T.MathUtils.smoothstep(c.fov, 9, 22)
    this.showGround = r - RE < 900e3 && Math.hypot(p.x, p.z) < 2.5e6; this.pad.visible = p.length() < 60000
    const alt = Math.max(0, focus.y / 1000), k = Math.exp(-alt / 9), lit = this.sunAt(focus)
    this.sunL.intensity = (17 + 4 * (1 - k)) * lit; this.sunL.target.position.copy(focus); this.sunL.position.copy(focus).addScaledVector(SUN, 200); this.amb.intensity = (0.9 + 0.5 * k) * (0.15 + 0.85 * lit); this.near.environmentIntensity = (0.35 + 0.65 * k) * (0.1 + 0.9 * lit)
    this.r.toneMappingExposure = this.exposure; this.comp.render()
  }
  /** Screen position (CSS px) of a pad-frame point, or null when behind the camera or behind the Earth. */
  project(v: T.Vector3) {
    const p = this.cam.position, d = v.clone().sub(p), L = d.length(); d.divideScalar(L); const o = V(p.x, p.y + RE, p.z), b = o.dot(d), c = o.lengthSq() - (RE - 2000) ** 2, q = b * b - c; if (q > 0 && -b - Math.sqrt(q) > 0 && -b - Math.sqrt(q) < L * 0.998) return null
    const s = v.clone().applyMatrix4(this.cam.matrixWorldInverse); if (s.z > 0) return null; s.applyMatrix4(this.cam.projectionMatrix); return { x: (s.x + 1) / 2 * this.w, y: (1 - s.y) / 2 * this.h }
  }
}
