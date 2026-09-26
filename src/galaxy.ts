// Visuals beyond the Solar System: particle galaxies, 3D star field, stars, black holes, nebulae, exoplanets.
import * as THREE from 'three'

const LOGV = /* glsl */ `#include <common>
#include <logdepthbuf_pars_vertex>`
const LOGF = /* glsl */ `#include <common>
#include <logdepthbuf_pars_fragment>`
const NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }`

/** Deterministic PRNG so the galaxy looks the same on every visit. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r())

// ───────────── Particle galaxies ─────────────
// Positions in light years (local frame, disk in the x-y plane, z = north). Sizes are world sizes in light years,
// converted to pixels in the shader; sub-pixel particles keep their total light so the galaxy's brightness is
// the same from every distance.
const particleVert = /* glsl */ `
attribute vec3 color; attribute float size;
uniform float pxPerRad; uniform float unit; uniform float fadeNear; uniform float fadeFar;
varying vec3 vCol; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.99999;
  float dist = -mv.z;
  float px = size * unit * pxPerRad / max(dist, 1e-6);
  gl_PointSize = clamp(px, 1.5, 256.0);
  // sub-pixel: keep total light; huge (we're inside the cloud): fade out rather than stack into a white-out
  vA = min(1.0, px * px / 2.25) * smoothstep(110.0, 28.0, px) * smoothstep(fadeNear, fadeFar, dist / unit) * step(0.0, dist);
  vCol = color;
}`
const particleFrag = /* glsl */ `
uniform float opacity; uniform float dark;
varying vec3 vCol; varying float vA;
void main(){
  vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;
  float g = exp(-r2 * 4.0) * vA * opacity;
  gl_FragColor = dark > 0.5 ? vec4(vCol, g) : vec4(vCol * g, 1.0);
}`
function particles(pos: number[], col: number[], size: number[], dark = false, opacity = 1) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1))
  const m = new THREE.ShaderMaterial({
    vertexShader: particleVert, fragmentShader: particleFrag, transparent: true, depthTest: false, depthWrite: false,
    blending: dark ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { pxPerRad: PX_PER_RAD, unit: UNIT_LY, opacity: { value: opacity }, dark: { value: dark ? 1 : 0 }, fadeNear: { value: 0 }, fadeFar: { value: 1e-9 } },
  })
  const p = new THREE.Points(g, m)
  p.frustumCulled = false
  p.renderOrder = dark ? -7 : -8
  return p
}
/** Shared uniforms: pixels per radian of the camera (set on resize/zoom) and scene units per light year. */
export const PX_PER_RAD = { value: 1000 }
export const UNIT_LY = { value: 1 }

export interface SpiralOpts {
  seed: number; n: number; scale: number // disk scale length (ly)
  arms: [number, number][] // [angle offset (rad), weight]
  pitch: number // deg
  anchor: number // radius (ly) where arm 0 crosses angle π
  bar?: [number, number] // half-length (ly), angle (rad)
  bulge: number // ly
  maxR: number
}
/** Spiral galaxy as bright star clouds + dark dust lanes. Returns a group in ly units. */
export function spiralGalaxy(o: SpiralOpts) {
  const r = rng(o.seed), k = 1 / Math.tan((o.pitch * Math.PI) / 180)
  const P: number[] = [], C: number[] = [], S: number[] = []
  const D: number[] = [], DC: number[] = [], DS: number[] = []
  const armAngle = (i: number, rad: number) => Math.PI + Math.log(rad / o.anchor) * k + o.arms[i][0]
  const wSum = o.arms.reduce((s, a) => s + a[1], 0)
  const pickArm = () => { let x = r() * wSum; for (let i = 0; i < o.arms.length; i++) if ((x -= o.arms[i][1]) <= 0) return i; return 0 }
  const push = (x: number, y: number, z: number, c: [number, number, number], s: number, b: number) => { P.push(x, y, z); C.push(c[0] * b, c[1] * b, c[2] * b); S.push(s) }
  const expoR = (min: number) => { let rad; do rad = min - o.scale * Math.log(r() + 1e-9); while (rad > o.maxR); return rad }
  for (let i = 0; i < o.n; i++) {
    const t = r()
    if (t < 0.56) { // young stars along the arms
      const a = pickArm(), rad = expoR(o.bulge * 0.9), th = armAngle(a, rad)
      const spread = 220 + 0.028 * rad
      const x = Math.cos(th) * rad + gauss(r) * spread, y = Math.sin(th) * rad + gauss(r) * spread
      const hot = r() < 0.012
      push(x, y, gauss(r) * 180, hot ? [1, 0.38, 0.55] : [0.62, 0.76, 1], hot ? 200 + r() * 150 : 80 + r() * 120, hot ? 1.8 : 0.7 + 0.8 * r())
    } else if (t < 0.84) { // old disk, smooth and yellowish
      const rad = expoR(0), th = r() * Math.PI * 2
      push(Math.cos(th) * rad, Math.sin(th) * rad, gauss(r) * 700, [1, 0.88, 0.72], 120 + r() * 160, 0.22 + 0.25 * r())
    } else { // bulge and bar
      let x = gauss(r) * o.bulge, y = gauss(r) * o.bulge * 0.8
      const z = gauss(r) * o.bulge * 0.6
      if (o.bar && r() < 0.6) { const [L, ang] = o.bar, u = gauss(r) * L * 0.45, v = gauss(r) * L * 0.12; x = Math.cos(ang) * u - Math.sin(ang) * v; y = Math.sin(ang) * u + Math.cos(ang) * v }
      push(x, y, z, [1, 0.78, 0.5], 120 + r() * 160, 0.25 + 0.3 * r())
    }
  }
  for (let i = 0; i < o.n * 0.2; i++) { // dust on the inner edge of each arm
    const a = pickArm(), rad = expoR(o.bulge * 1.4), th = armAngle(a, rad) - 0.09
    const spread = 160 + 0.018 * rad
    D.push(Math.cos(th) * rad + gauss(r) * spread, Math.sin(th) * rad + gauss(r) * spread, gauss(r) * 120)
    DC.push(0.05, 0.035, 0.03); DS.push(260 + r() * 320)
  }
  const g = new THREE.Group()
  g.add(particles(P, C, S, false, 0.55), particles(D, DC, DS, true, 0.55))
  return g
}
/** Irregular dwarf galaxy (Magellanic Clouds): a lumpy bar plus clumps of star formation. */
export function irregularGalaxy(seed: number, n: number, size: number) {
  const r = rng(seed), P: number[] = [], C: number[] = [], S: number[] = []
  const clumps = Array.from({ length: 7 }, () => [gauss(r) * size * 0.35, gauss(r) * size * 0.25])
  for (let i = 0; i < n; i++) {
    let x = gauss(r) * size * 0.4, y = gauss(r) * size * 0.15
    let c: [number, number, number] = [1, 0.9, 0.78], s = size * 0.02
    if (r() < 0.35) { const k = clumps[Math.floor(r() * clumps.length)]; x = k[0] + gauss(r) * size * 0.06; y = k[1] + gauss(r) * size * 0.06; c = r() < 0.1 ? [1, 0.4, 0.6] : [0.65, 0.78, 1] }
    else if (r() < 0.5) { y = gauss(r) * size * 0.3; x = gauss(r) * size * 0.5; s *= 1.5 }
    const b = 0.5 + r()
    P.push(x, y, gauss(r) * size * 0.08); C.push(c[0] * b, c[1] * b, c[2] * b); S.push(s * (0.6 + r()))
  }
  const g = new THREE.Group()
  g.add(particles(P, C, S, false, 0.55))
  return g
}

// ───────────── 3D star field (HYG) ─────────────
// Apparent magnitude is computed from the camera, so the constellations deform as you fly away from the Sun.
const starVert = /* glsl */ `
attribute float absMag; attribute vec3 color; attribute vec3 vel;
uniform float scale; uniform float limit; uniform float unit; uniform float fade; uniform float years; uniform float near;
varying vec3 vCol; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position + vel * years, 1.0); // straight-line drift at the star's measured velocity
  gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.999995;
  float pc = max(-mv.z, 0.0) / (unit * 3.26156);
  float m = absMag + 5.0 * log(max(pc, 1e-9)) / log(10.0) - 5.0;
  float f = pow(10.0, -0.4 * (m - limit));
  gl_PointSize = clamp(1.6 * sqrt(f) * scale, 1.2 * scale, 9.0 * scale);
  // close to a star its sphere takes over; beyond the catalogue's reach the particle galaxy does
  vA = clamp(f * 0.35, 0.0, 1.0) * fade * smoothstep(near, near * 10.0, pc) * step(0.0, -mv.z);
  vCol = color * clamp(f * 0.1, 1.0, 3.0);
}`
const starFrag = /* glsl */ `
varying vec3 vCol; varying float vA;
void main(){ vec2 c = gl_PointCoord * 2.0 - 1.0; float r2 = dot(c, c); if (r2 > 1.0) discard;
  gl_FragColor = vec4(vCol * exp(-r2 * 6.0) * vA, 1.0); }`
/** B−V colour index → temperature (Ballesteros 2012). */
export const bvToK = (bv: number) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62))
/** Shared cosmic clock: years from now (stars drift, the galaxy turns). */
export const COSMIC_YR = { value: 0 }
/** Catalogue rows: x, y, z (ly, equatorial), absolute magnitude, B−V, vx, vy, vz (km/s). toScene maps ly → scene;
 *  kmsToScene maps a km/s vector → scene units per year. */
export function starField(flat: number[], toScene: (x: number, y: number, z: number, out: THREE.Vector3) => THREE.Vector3, kmsToScene: (x: number, y: number, z: number, out: THREE.Vector3) => THREE.Vector3, kelvinToRgb: (k: number) => [number, number, number], dpr: number) {
  const n = flat.length / 8, pos = new Float32Array(n * 3), vel = new Float32Array(n * 3), mag = new Float32Array(n), col = new Float32Array(n * 3), v = new THREE.Vector3()
  for (let i = 0; i < n; i++) {
    toScene(flat[i * 8], flat[i * 8 + 1], flat[i * 8 + 2], v).toArray(pos, i * 3)
    kmsToScene(flat[i * 8 + 5], flat[i * 8 + 6], flat[i * 8 + 7], v).toArray(vel, i * 3)
    mag[i] = flat[i * 8 + 3]
    col.set(kelvinToRgb(bvToK(flat[i * 8 + 4])).map((c) => c * c), i * 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('absMag', new THREE.BufferAttribute(mag, 1))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('vel', new THREE.BufferAttribute(vel, 3))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: starVert, fragmentShader: starFrag, depthWrite: false, // depth-tested (they sit at the far plane) so a planet hides the stars behind it, blending: THREE.AdditiveBlending, transparent: true,
    uniforms: { scale: { value: dpr }, limit: { value: 6.5 }, unit: UNIT_LY, fade: { value: 0 }, years: COSMIC_YR, near: { value: 0.002 } }, // near: parsecs within which a point gives way to the real object
  }))
  p.frustumCulled = false
  p.renderOrder = -9
  return p
}

// ───────────── Markers for exoplanet host stars ─────────────
const markerVert = /* glsl */ `
attribute vec3 vel; uniform float scale; uniform float fade; uniform float unit; uniform float years; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position + vel * years, 1.0);
  gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.99999;
  gl_PointSize = 8.0 * scale; vA = fade * smoothstep(0.05, 0.5, -mv.z / unit); }`
const markerFrag = /* glsl */ `
varying float vA;
void main(){ float r = length(gl_PointCoord * 2.0 - 1.0); float ring = smoothstep(0.62, 0.72, r) * smoothstep(1.0, 0.86, r);
  gl_FragColor = vec4(vec3(0.35, 1.0, 0.75) * ring * vA * 0.55, 1.0); }`
export function hostMarkers(pos: Float32Array, vel: Float32Array, dpr: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('vel', new THREE.BufferAttribute(vel, 3))
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: markerVert, fragmentShader: markerFrag, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true,
    uniforms: { scale: { value: dpr }, fade: { value: 0 }, unit: UNIT_LY, years: COSMIC_YR },
  }))
  p.frustumCulled = false
  p.renderOrder = -6
  return p
}

// ───────────── Stars as spheres (fly-to targets) ─────────────
const sphereVert = /* glsl */ `${LOGV}
varying vec3 vN; varying vec3 vV; varying vec3 vObj;
void main(){ vN = normalize(normalMatrix * normal); vObj = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
  #include <logdepthbuf_vertex>
}`
const starSurfFrag = /* glsl */ `${LOGF}
uniform vec3 color; uniform float time; uniform float cells; uniform float gd; uniform float spots; uniform float gain;
varying vec3 vN; varying vec3 vV; varying vec3 vObj;
${NOISE}
void main(){
  #include <logdepthbuf_fragment>
  float mu = max(dot(normalize(vN), normalize(vV)), 0.0);
  float limb = 0.35 + 0.65 * pow(mu, 0.6);
  vec3 p = normalize(vObj); // the pole is local +y
  float f = fbm(p * cells + time * (cells < 6.0 ? 0.004 : 0.05));
  // Sun-like granulation is fine-grained; a supergiant's surface is a few huge cells, bright centres and dark lanes
  float gran = cells < 6.0 ? 0.3 + 1.3 * smoothstep(0.3, 0.72, f) : 0.8 + 0.4 * f;
  // gravity darkening: a fast rotator's bulging equator is cooler, so dimmer (∝ T⁴) and redder
  float eq = 1.0 - p.y * p.y, cool = 1.0 - gd * eq;
  vec3 c = color * pow(cool, 4.0) / pow(1.0 - 0.5 * gd, 4.0);
  c = mix(c, c * vec3(1.15, 0.9, 0.72), gd * eq * 2.0);
  c *= 1.0 - 0.4 * spots * smoothstep(0.62, 0.78, fbm(p * 2.5 + 3.0)); // a few large, soft starspots
  gl_FragColor = vec4(c * limb * gran * gain, 1.0);
}`
const glowVert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv * 2.0 - 1.0; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy;
  gl_Position = projectionMatrix * mv; }`
const glowFrag = /* glsl */ `
uniform vec3 color; uniform float strength; varying vec2 vUv;
void main(){ float r = length(vUv); if (r > 1.0) discard;
  float g = exp(-r * 9.0) * 0.9 + exp(-r * 3.5) * 0.15;
  float spikes = (exp(-abs(vUv.x) * 90.0) + exp(-abs(vUv.y) * 90.0)) * exp(-r * 3.0) * 0.25;
  gl_FragColor = vec4(color * (g + spikes) * strength * smoothstep(1.0, 0.6, r), 1.0); }`
/** surface: an imaged star's look (see STAR_SURFACES), with `axis` its pole in the parent's frame. */
export function starBody(rgb: [number, number, number], radius: number, surface?: { cells?: number; flat?: number; gd?: number; spots?: boolean; axis?: THREE.Vector3 }) {
  const g = new THREE.Group()
  const c = new THREE.Vector3(...rgb)
  const surf = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 32), new THREE.ShaderMaterial({ vertexShader: sphereVert, fragmentShader: starSurfFrag, uniforms: {
    color: { value: c }, time: TIME, cells: { value: surface?.cells ?? 14 }, gd: { value: surface?.gd ?? 0 }, spots: { value: surface?.spots ? 1 : 0 }, gain: { value: surface ? 0.9 : 2.2 }, // an imaged star a little dimmer, so its surface isn't lost in the glare
  } }))
  if (surface?.axis) surf.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), surface.axis)
  if (surface?.flat) surf.scale.set(1, 1 / surface.flat, 1) // flattened at the poles
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(radius * 16, radius * 16), new THREE.ShaderMaterial({
    vertexShader: glowVert, fragmentShader: glowFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { color: { value: c }, strength: { value: 1.4 } },
  }))
  glow.frustumCulled = false
  glow.renderOrder = 3
  g.add(surf, glow)
  return { group: g, surf }
}
export const TIME = { value: 0 }

// ───────────── Exoplanets ─────────────
/** Guessing a look from size and temperature: nobody has seen these worlds' surfaces. */
export function planetLook(R: number | null, M: number | null, T: number | null): [number, number, number] {
  const r = R ?? (M ? Math.pow(M, 0.55) : 1)
  const t = T ?? 300
  if (r > 6) return t > 1200 ? [0.55, 0.28, 0.2] : [0.82, 0.7, 0.52] // hot Jupiter / cool gas giant
  if (r > 2.2) return t > 900 ? [0.5, 0.45, 0.5] : [0.45, 0.72, 0.85] // warm / icy Neptune
  if (t > 700) return [0.62, 0.36, 0.25] // lava world
  if (t > 190 && t < 330) return [0.45, 0.55, 0.62] // temperate rock
  return t < 190 ? [0.78, 0.8, 0.84] : [0.6, 0.52, 0.45]
}

/** A surface for a planet no one has ever seen (no exoplanet has been imaged as more than a dot), generated on the GPU
 *  from its size and temperature: 3D noise on the sphere per pixel, so it gains detail as you close in and has no seam.
 *  A Lambert material underneath, so the host star lights it as before; `seed` keeps each planet the same. */
const PLANET_GLSL = /* glsl */ `
uniform int pk; uniform vec3 pBase; uniform float pCap; uniform vec3 pSeed;
varying vec3 vPObj;
${NOISE}
int pEx = 0; // extra octaves the closer you are: detail keeps coming as you zoom in
float fbmN(vec3 p, int n){ n += pEx; float s = 0.0, a = 0.5, m = 0.0; for (int i = 0; i < 16; i++) { if (i >= n) break; s += a * noise(p); m += a; p *= 2.03; a *= 0.5; } return s / m; }
float ridge(float f, float k){ return pow(1.0 - abs(2.0 * f - 1.0), k); }
vec3 planetCol(vec3 q, out float glow){
  vec3 x = normalize(q), P = x + pSeed; glow = 0.0;
  pEx = int(clamp(log2(0.004 / max(length(fwidth(q)), 1e-9)), 0.0, 7.0)); // pixel size on the unit sphere → octaves still worth adding
  if (pk <= 2) { // 0 gas giant, 1 hot giant, 2 Neptune-like: zones and belts bent by turbulence, streaks along the latitudes
    float turb = fbmN(P * 3.0 + 7.0, 6) - 0.5, fine = fbmN(vec3(P.x * 6.0, P.y * 22.0, P.z * 6.0), 6) - 0.5;
    float band = sin((x.y + turb * (pk == 2 ? 0.12 : 0.22)) * (pk == 2 ? 5.0 : 9.0) * 3.14159 + pSeed.x * 10.0);
    float v = smoothstep(-1.0, 1.0, band + fine * (pk == 2 ? 0.4 : 0.9));
    vec3 zone = mix(pBase, vec3(1.0, 0.97, 0.9), 0.3);
    if (pk == 2) return mix(pBase * 0.85, zone, v);
    if (pk == 1) { glow = 0.35 + 0.65 * (1.0 - v); return mix(vec3(0.2, 0.08, 0.06), vec3(0.5, 0.22, 0.14), v); } // deeper belts show hotter layers
    return mix(pBase * vec3(0.72, 0.6, 0.52), zone, v);
  }
  float h = fbmN(P * 2.2 + 3.0, 9), rough = fbmN(P * 7.0, 7);
  if (pk == 3) { // temperate: oceans, bare continents (no one knows what grows there), ice caps, snow on high ground, cloud
    vec3 c = mix(mix(vec3(0.03, 0.1, 0.26), vec3(0.08, 0.26, 0.42), smoothstep(0.4, 0.53, h)), mix(vec3(0.42, 0.36, 0.28), vec3(0.62, 0.55, 0.45), rough), smoothstep(0.525, 0.535, h));
    float ice = max(smoothstep(pCap - 0.02, pCap + 0.02, abs(x.y) + 0.25 * (fbmN(P * 4.0 + 13.0, 6) - 0.5)), smoothstep(0.66, 0.69, h) * smoothstep(pCap - 0.35, pCap - 0.2, abs(x.y)));
    c = mix(c, vec3(0.9, 0.93, 0.97), ice);
    return mix(c, vec3(0.95, 0.96, 0.98), 0.75 * smoothstep(0.52, 0.7, fbmN(vec3(P.x * 3.5 - 4.0, P.y * 5.0, P.z * 3.5), 7)));
  }
  if (pk == 4) return mix(mix(vec3(0.78, 0.83, 0.9), vec3(0.93, 0.95, 0.98), rough), vec3(0.55, 0.38, 0.3), 0.8 * ridge(fbmN(P * 4.0 + 5.0, 7), 10.0)); // ice, Europa-like lineae
  if (pk == 5) { // lava: dark crust, molten rock in the cracks and lowlands
    glow = max(ridge(fbmN(P * 5.0 + 5.0, 7), 16.0), smoothstep(0.36, 0.3, h));
    return mix(vec3(0.1, 0.085, 0.08), vec3(0.24, 0.2, 0.18), rough);
  }
  return mix(mix(vec3(0.3, 0.26, 0.24), pBase, smoothstep(0.38, 0.5, h)), vec3(0.78, 0.66, 0.52), 0.4 * rough); // dry: basalt plains, pale uplands
}`
export function planetMaterial(R: number, T: number | null, seed: number) {
  const t = T ?? 300
  const pk = R > 6 ? (t > 1000 ? 1 : 0) : R > 2.2 ? 2 : t > 700 ? 5 : t < 190 ? 4 : t < 330 ? 3 : 6
  const u = {
    pk: { value: pk }, pBase: { value: new THREE.Vector3(...planetLook(R, null, T)) },
    pCap: { value: 0.95 - Math.max(0, (330 - t) / 140) * 0.35 }, // sin(latitude) where the ice starts: bigger caps on colder worlds
    pSeed: { value: new THREE.Vector3((seed % 97) * 1.37, (seed % 89) * 0.91, (seed % 83) * 1.13) },
  }
  const m = new THREE.MeshLambertMaterial()
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u)
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPObj = position;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + PLANET_GLSL)
      .replace('#include <map_fragment>', 'float pGlow; diffuseColor.rgb *= pow(planetCol(vPObj, pGlow), vec3(2.2));') // sRGB-ish colours to linear
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(pGlow, 0.39 * pGlow * pGlow, 0.12 * pGlow * pGlow * pGlow);') // its own heat
  }
  m.customProgramCacheKey = () => 'planet' // one program for all of them; the uniforms are per planet
  return m
}

// ───────────── Black holes: ray-traced Schwarzschild lensing + accretion disk ─────────────
const bhVert = /* glsl */ `
uniform float near; varying vec2 vUv;
void main(){
  if (near > 0.5) { gl_Position = vec4(uv * 2.0 - 1.0, 0.0, 1.0); return; } // camera inside the bounding sphere: fullscreen
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += position.xy;
  gl_Position = projectionMatrix * mv; gl_Position.z = 0.0;
}`
const bhFrag = /* glsl */ `
uniform vec3 camRel; uniform mat3 viewToBH; uniform mat4 projInv; uniform vec2 res; uniform float time; uniform float disk; uniform vec3 hot; uniform vec3 cool;
${NOISE}
void main(){
  vec2 ndc = gl_FragCoord.xy / res * 2.0 - 1.0;
  vec4 v = projInv * vec4(ndc, -1.0, 1.0); // near plane: far-plane unprojection loses float32 precision
  vec3 d = normalize(viewToBH * normalize(v.xyz / v.w));
  vec3 p = camRel;
  const float R = 40.0;
  float b = dot(p, d), c = dot(p, p) - R * R;
  if (c > 0.0) { float q = b * b - c; if (q < 0.0 || b > 0.0) discard; p += d * (-b - sqrt(q)); }
  vec3 h = cross(p, d); float h2 = dot(h, h);
  vec3 col = vec3(0.0); float a = 0.0;
  for (int i = 0; i < 260; i++) {
    float r2 = dot(p, p), r = sqrt(r2);
    if (r < 1.0) { a = 1.0; break; } // swallowed: the shadow
    float dt = clamp(0.07 * r, 0.015, 1.5);
    vec3 prev = p;
    d += -1.5 * h2 * p / (r2 * r2 * r) * dt; // photon bending (Rs = 1)
    p += d * dt;
    col += (1.0 - a) * vec3(1.0, 0.75, 0.5) * exp(-pow(abs(r - 1.5) * 9.0, 2.0)) * 0.02 * dt * max(disk, 0.35); // photon ring
    if (disk > 0.0 && prev.y * p.y < 0.0) {
      vec3 x = mix(prev, p, prev.y / (prev.y - p.y));
      float rr = length(x.xz);
      if (rr > 3.0 && rr < 16.0) {
        vec3 phi = normalize(vec3(-x.z, 0.0, x.x));
        float vel = sqrt(0.5 / rr);
        float dop = 1.0 / (sqrt(1.0 - vel * vel) * (1.0 + vel * dot(phi, normalize(d)))); // beaming toward the camera
        float ang = atan(x.z, x.x);
        float swirl = 0.55 + 0.45 * fbm(vec3(rr * 1.6, ang * 3.0 + time * 0.6 / rr, 1.0));
        float I = pow(3.0 / rr, 2.2) * smoothstep(3.0, 3.6, rr) * smoothstep(16.0, 10.0, rr) * swirl * pow(dop, 3.0);
        vec3 tint = mix(cool, hot, clamp(dop * 3.2 / rr, 0.0, 1.0));
        col += (1.0 - a) * tint * I * 0.8 * disk;
        a += (1.0 - a) * clamp(I * 0.9 * disk, 0.0, 0.95); // a faint flow is thin, too: the sky shows through it
      }
    }
    if (r > R + 1.0 && dot(p, d) > 0.0) break;
  }
  gl_FragColor = vec4(col, a); // premultiplied
}`
export function blackHole(rsUnits: number, disk = 1) {
  const R = 40 * rsUnits
  const m = new THREE.ShaderMaterial({
    vertexShader: bhVert, fragmentShader: bhFrag, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    uniforms: { camRel: { value: new THREE.Vector3() }, viewToBH: { value: new THREE.Matrix3() }, projInv: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2(1, 1) }, time: TIME, near: { value: 0 }, disk: { value: disk }, hot: { value: new THREE.Vector3(1, 0.93, 0.85) }, cool: { value: new THREE.Vector3(1, 0.45, 0.12) } },
  })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), m)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  const orient = new THREE.Quaternion() // disk frame (disk in its x-z plane)
  const _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _w = new THREE.Vector3()
  /** Per frame: camera position relative to the hole and the view→disk rotation, computed in doubles on the CPU. */
  function update(camera: THREE.PerspectiveCamera, res: THREE.Vector2) {
    mesh.getWorldPosition(_w)
    mesh.parent!.getWorldQuaternion(_q).multiply(orient).invert()
    const rel = _v.subVectors(camera.position, _w).applyQuaternion(_q).divideScalar(rsUnits)
    m.uniforms.camRel.value.copy(rel)
    m.uniforms.near.value = rel.length() < 48 ? 1 : 0
    const rot = new THREE.Matrix4().makeRotationFromQuaternion(_q.multiply(camera.quaternion))
    m.uniforms.viewToBH.value.setFromMatrix4(rot)
    m.uniforms.projInv.value.copy(camera.projectionMatrixInverse)
    m.uniforms.res.value.copy(res)
  }
  return { mesh, orient, update }
}

// ───────────── Nebulae: volumetric clouds ─────────────
// Gas and dust densities are baked once into a 3D texture (64³; H II regions 128³ on the GPU), then ray-marched through a box: glowing gas adds light,
// dust absorbs it (and the stars and galaxy behind). Fine wisps come from a noise octave added in the shader.
const volVert = /* glsl */ `
varying vec3 vPos;
void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`
const volFrag = /* glsl */ `
precision highp sampler3D;
uniform sampler3D vol; uniform vec3 camL; uniform vec3 colA; uniform vec3 colB; uniform float opacity; uniform float gain; uniform float dustK; uniform float seed; uniform vec3 starL; uniform float rimK;
varying vec3 vPos;
${NOISE}
void main(){
  vec3 ro = camL, rd = normalize(vPos - camL);
  vec3 t0 = (-1.0 - ro) / rd, t1 = (1.0 - ro) / rd;
  vec3 tmin = min(t0, t1), tmax = max(t0, t1);
  float a = max(max(max(tmin.x, tmin.y), tmin.z), 0.0), b = min(min(tmax.x, tmax.y), tmax.z);
  if (b <= a) discard;
  float k = rimK > 0.0 ? smoothstep(3.5, 1.2, length(camL)) : 0.0; // close to an H II region: more steps and finer detail
  int N = int(mix(96.0, 176.0, k));
  float dt = (b - a) / float(N);
  vec3 rimCol = mix(colA, vec3(1.0, 0.95, 0.85), 0.55); // ionization fronts glow hotter than the gas behind them
  float t = a + dt * hash(vec3(gl_FragCoord.xy, seed)); // jittered start hides banding
  vec3 acc = vec3(0.0); float T = 1.0;
  for (int i = 0; i < 176; i++) {
    if (i >= N) break;
    vec3 p = ro + rd * t;
    float d = noise(p * 7.0 + seed) * 0.6 + noise(p * 15.0 - seed) * 0.4; // wisps finer than the texture
    vec4 v;
    float gas, dust;
    if (rimK > 0.0) {
      // H II region: warp the lookup with fine noise and threshold hard, so the blurry 64³ field gets crisp, crinkled edges
      vec3 w = vec3(noise(p * 11.0 + 1.7), noise(p * 11.0 + 5.3), noise(p * 11.0 + 9.1)) - 0.5;
      float fine = noise(p * 31.0 - seed) - 0.5;
      if (k > 0.0) { // up close: a second, finer warp and two more octaves, so edges keep crinkling instead of going soft
        w += (vec3(noise(p * 41.0 + 3.1), noise(p * 41.0 + 7.7), noise(p * 41.0 + 11.3)) - 0.5) * 0.35 * k;
        fine += ((noise(p * 67.0 + seed) - 0.5) * 0.6 + (noise(p * 131.0 - seed) - 0.5) * 0.35) * k;
      }
      v = texture(vol, (p + w * 0.07) * 0.5 + 0.5);
      gas = v.r * (0.35 + 0.9 * smoothstep(0.25, 0.75, d + fine * 0.5));
      dust = smoothstep(0.3, 0.45, v.g + (d - 0.5) * 0.35 + fine * 0.12) * (0.4 + v.g);
      if (k > 0.0) { // knot the gas into cells and cut the dust into sharp lanes at the fine scale
        float c = noise(p * 53.0 + seed * 2.0) * 0.6 + noise(p * 109.0 - seed) * 0.4;
        gas *= mix(1.0, (0.15 + 1.1 * smoothstep(0.35, 0.7, c)) * 0.6, k); // bulk glow dimmer, so the thin fronts carry the picture
        v.a = mix(v.a, smoothstep(0.25, 0.6, v.a + (c - 0.5) * 0.4 + fine * 0.2) * 1.8, k);
        dust *= mix(1.0, 0.3 + 1.6 * smoothstep(0.4, 0.6, c + fine * 0.3), k);
      }
    } else {
      v = texture(vol, p * 0.5 + 0.5);
      gas = v.r * smoothstep(0.15, 0.85, d * 0.7 + v.r * 0.6);
      dust = v.g * smoothstep(0.2, 0.8, d * 0.6 + v.g * 0.5);
    }
    vec3 e = mix(colB, colA, v.b) * gas * gain;
    if (rimK > 0.0) {
      // thin filaments (ridged noise) and the bright skin where starlight eats into the dust: dust thinner toward the stars = a lit face
      float fil = 1.0 - abs(2.0 * noise(p * 23.0 + seed * 3.0) - 1.0);
      if (k > 0.0) fil = mix(fil, fil * (1.0 - abs(2.0 * noise(p * 59.0 - seed) - 1.0)) * 1.6, k);
      dust *= 0.6 + 0.8 * fil;
      vec3 L = normalize(starL - p);
      float face = max(v.g - texture(vol, (p + L * 0.035) * 0.5 + 0.5).g, 0.0);
      e += rimCol * (v.a * (0.3 + 0.7 * fil) * 2.0 + face * 6.0 * smoothstep(0.1, 0.6, d)) * rimK;
      e += colA * dust * 0.04 / (1.0 + 6.0 * dot(starL - p, starL - p)); // dust faintly lit by the cluster, so lanes have depth
    }
    acc += T * e * dt;
    T *= exp(-(dust * dustK + gas * 0.6) * dt);
    if (T < 0.02) break;
    t += dt;
  }
  gl_FragColor = vec4(acc * opacity, (1.0 - T) * opacity);
}`
/** Value noise + fbm on the CPU (the cloud's shape is baked into the particles once). */
function hash3(x: number, y: number, z: number, s: number) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 2246822519)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function vnoise(x: number, y: number, z: number, s: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z)
  const f = (t: number) => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z)
  const L = (a: number, b: number, t: number) => a + (b - a) * t
  const c = (i: number, j: number, k: number) => hash3(X + i, Y + j, Z + k, s)
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w)
}
function fbm3(x: number, y: number, z: number, s: number, oct = 4) {
  let t = 0, a = 0.5, norm = 0
  for (let i = 0; i < oct; i++) { t += a * vnoise(x, y, z, s + i); x *= 2.03; y *= 2.03; z *= 2.03; norm += a; a *= 0.5 }
  return t / norm
}
const sstep = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t) }
type RGB = [number, number, number]
export type NebulaShape = 'cloud' | 'ring' | 'cluster' | 'snr' | 'plerion' | 'globular' | 'starcloud'
const VOX = 64
/** A nebula in light-year units (radius = size / 2); for rings, local +z is the axis we look down. */
/** The renderer, for baking H II regions on the GPU. */
let GPU: THREE.WebGLRenderer | null = null
export const setNebulaRenderer = (r: THREE.WebGLRenderer) => (GPU = r)
const HII_VOX = 128
const hiiFrag = /* glsl */ `
uniform float layer; uniform vec3 ctr; uniform vec3 openDir; uniform float S;
${NOISE}
float sst(float a, float b, float x){ float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float fb(vec3 p, float s, int o){ float t = 0.0, a = 0.5, n = 0.0; for (int i = 0; i < 6; i++) { if (i >= o) break; t += a * noise(p + vec3(s * 1.731 + float(i) * 5.1)); n += a; p *= 2.03; a *= 0.5; } return t / n; }
// turbulent molecular cloud: warped fbm under a soft envelope
// the cloud's outline is lumpy, never a ball
float envF(vec3 q){ float r = length(q) * (0.75 + 0.6 * fb(normalize(q + 1e-4) * 1.3, S + 90.0, 3)); return exp(-r * r * 1.6) * sst(1.0, 0.7, r); }
float rhoF(vec3 q){ float w = fb(q * 1.3 + vec3(3.0, 0.0, 0.0), S + 50.0, 2) * 1.4;
  return envF(q) * sst(0.35, 0.75, fb(q * 2.4 + vec3(w, -w, w), S, 5)); }
void main(){
  // H II region: the young cluster at ctr has blown an ionized bubble into its dusty birth cloud, breaking out where the
  // cloud is thin (a "blister", open toward us, as for M42 and M17). The bubble wall is the ionization front (bright rim);
  // dense clumps survive inside, and so does the gas in their shadow, so they stand as pillars pointing at the stars.
  // Colour index: [O III] teal near the stars, Hα / [S II] out at the wall.
  vec3 q = vec3(gl_FragCoord.xy, layer + 0.5) / ${HII_VOX}.0 * 2.0 - 1.0;
  vec3 pp = q - ctr; float d = max(length(pp), 1e-4); vec3 u = pp / d;
  float Rs = 0.45 * (1.0 + 0.7 * (fb(u * 1.7, S + 3.0, 2) - 0.5)) * (1.0 + 1.3 * max(dot(u, openDir), 0.0));
  float rho = rhoF(q), shield = max(rhoF(q - pp * 0.1), rhoF(q - pp * 0.22));
  float inside = sst(Rs + 0.03, Rs - 0.03, d), survive = sst(0.5, 0.8, max(rho, shield * 0.95));
  float dust = rho * (1.0 - inside * (1.0 - survive)) * 1.5;
  // emission goes as density squared: the hot bubble is thin and faint, the dense skin at the front is bright, and gas
  // streaming out through the opening thins away with the cloud's envelope
  float env = envF(q);
  // ...threaded with thin, folded filaments (ridged noise), as shocks and turbulence leave it
  float wq = fb(q * 3.0, S + 70.0, 2) * 0.8, ridge = pow(1.0 - abs(2.0 * fb(q * 6.0 + vec3(wq), S + 80.0, 4) - 1.0), 4.0);
  float gas = inside * (1.0 - survive) * env * (0.3 + 1.1 * exp(-pow((d - Rs) / 0.08, 2.0))) * (0.25 + 0.8 * fb(q * 3.0, S + 60.0, 3) + 1.4 * ridge);
  float front = exp(-pow((d - Rs) / 0.03, 2.0)) * sst(0.15, 0.5, rho);
  gl_FragColor = clamp(vec4(gas, dust, sst(0.15, 0.95, d / Rs), front * 1.2), 0.0, 1.0);
}`
/** Bakes an H II region's 128³ field on the GPU, one slice per draw (milliseconds; the CPU took seconds for 64³). */
function bakeHII(ctr: number[], open: number[], S: number) {
  const rt = new THREE.WebGL3DRenderTarget(HII_VOX, HII_VOX, HII_VOX, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })
  const mat = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: hiiFrag,
    uniforms: { layer: { value: 0 }, ctr: { value: new THREE.Vector3(...ctr) }, openDir: { value: new THREE.Vector3(...open) }, S: { value: S } } })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), scene = new THREE.Scene().add(quad), cam = new THREE.Camera()
  quad.frustumCulled = false
  const r = GPU!, prev = r.getRenderTarget()
  for (let z = 0; z < HII_VOX; z++) { mat.uniforms.layer.value = z; r.setRenderTarget(rt, z); r.render(scene, cam) }
  r.setRenderTarget(prev)
  mat.dispose(); quad.geometry.dispose()
  return rt.texture
}

/** open: for an H II region, the direction (local, unit) its bubble breaks out toward, i.e. toward us. */
export function nebula(size: number, colA: RGB, colB: RGB, seed: number, shape: NebulaShape = 'cloud', open?: number[]) {
  const r = rng(Math.round(seed * 1000) + 11), R = size / 2, S = Math.round(seed * 7)
  const D = [gauss(r), gauss(r), gauss(r)], dl = Math.hypot(...D) || 1 // the side where the surroundings are thinnest: the shell runs out further there
  const data = new Uint8Array(VOX * VOX * VOX * 4)
  const Ctr = [0.18 * gauss(r), 0.18 * gauss(r), 0.18 * gauss(r)] // where the ionizing cluster sits
  const b = (x: number) => Math.round(Math.min(1, Math.max(0, x)) * 255)
  if (shape !== 'cloud') for (let k = 0, o = 0; k < VOX; k++) for (let j = 0; j < VOX; j++) for (let i = 0; i < VOX; i++, o += 4) {
    const x = ((i + 0.5) / VOX) * 2 - 1, y = ((j + 0.5) / VOX) * 2 - 1, z = ((k + 0.5) / VOX) * 2 - 1
    let gas = 0, dust = 0, t = 0
    if (shape === 'ring') {
      // Planetary nebula: a barrel-shaped shell seen down its axis, blue-green [O III] inside, red [N II] at the rim.
      const zz = z / 1.3, rad = Math.hypot(x, y, zz) || 1e-6, waist = (1 - Math.abs(zz / rad)) ** 3
      const clump = fbm3(x * 4, y * 4, zz * 4, S, 3)
      gas = Math.exp(-(((rad - 0.6) / 0.1) ** 2)) * (0.05 + 0.95 * waist) * sstep(0.25, 0.65, clump) * 1.3 + 0.12 * sstep(0.5, 0.2, rad)
      t = sstep(0.7, 0.5, rad)
    } else if (shape === 'snr' || shape === 'plerion') {
      // Supernova remnant: a lopsided blast shell (the gas around was never uniform), broken into Rayleigh–Taylor
      // clumps and thin filaments where the ejecta pile into the shocked gas, a few knots punching out beyond it.
      // A plerion (the Crab) is instead filled by its pulsar's wind: a blue synchrotron glow in a cage of red filaments.
      const rad = Math.hypot(x, y, z) || 1e-6, ux = x / rad, uy = y / rad, uz = z / rad
      const rs = 0.6 * (1 + (0.14 * (ux * D[0] + uy * D[1] + uz * D[2])) / dl + 0.3 * (fbm3(ux * 1.6, uy * 1.6, uz * 1.6, S + 3, 2) - 0.5))
      const w = (fbm3(x * 2, y * 2, z * 2, S + 5, 2) - 0.5) * 0.6
      const ridge = (1 - Math.abs(2 * fbm3(x * 3.2 + w, y * 3.2 - w, z * 3.2 + w, S + 21, 4) - 1)) ** 7 // thin threads
      const clump = sstep(0.48, 0.72, fbm3(x * 6, y * 6, z * 6, S + 11, 3))
      const shell = Math.exp(-(((rad - rs) / (shape === 'plerion' ? 0.16 : 0.07)) ** 2))
      const knot = sstep(0.72, 0.85, vnoise(ux * 4 + 9, uy * 4, uz * 4, S + 31)) * Math.exp(-(((rad - rs * 1.18) / 0.06) ** 2))
      gas = shell * (0.08 + 0.5 * clump + 1.3 * ridge) + knot * (0.4 + clump)
      if (shape === 'plerion') gas += 0.5 * sstep(rs, rs * 0.3, rad) * (0.55 + 0.45 * fbm3(x * 3, y * 3, z * 3, S + 41, 3))
      else gas += 0.06 * sstep(rs, 0.2, rad) * clump // ejecta still coasting inside
      t = sstep(0.25, 0.75, ridge * 1.5 + 0.3 * clump) * sstep(rs * 0.5, rs * 0.85, rad) // filaments in the second colour
    } else {
      const rr = x * x + y * y + z * z
      const w = fbm3(x * 1.3 + 3, y * 1.3, z * 1.3, S + 50, 2) * 1.3
      const f = fbm3(x * 2.2 + w, y * 2.2 + w, z * 2.2 - w, S)
      const env = Math.exp(-rr * 2.4) * sstep(1, 0.55, Math.sqrt(rr)) * (0.35 + 0.65 * sstep(0.35, 0.65, fbm3(x * 1.1, y * 1.1, z * 1.1, S + 7, 2)))
      if (shape === 'cluster') gas = env * sstep(0.4, 0.75, f) * 0.9 // reflection nebula: thin blue wisps
      else if (shape === 'starcloud') { gas = env * (0.35 + 0.6 * f); dust = env * sstep(0.55, 0.7, fbm3(x * 2.5 - 5, y * 2.5, z * 2.5 + 2, S + 90, 3)) * 2; t = f } // unresolved stars glowing behind dark lanes
      else if (shape === 'globular') gas = 0 // just stars
      else {
        gas = env * sstep(0.38, 0.72, f) * 1.4
        dust = env * sstep(0.58, 0.74, fbm3(x * 1.8 - 5, y * 1.8, z * 1.8 + 2, S + 90, 3)) * 1.6 // lanes, globules and pillars
        t = sstep(0.45, 0.8, f + 0.25 * (1 - Math.sqrt(rr)))
      }
    }
    data[o] = b(gas); data[o + 1] = b(dust); data[o + 2] = b(t); data[o + 3] = 255
  }
  let tex: THREE.Texture
  if (shape === 'cloud') tex = bakeHII(Ctr, open ?? [D[0] / dl, D[1] / dl, D[2] / dl], S)
  else {
    const t3 = new THREE.Data3DTexture(data, VOX, VOX, VOX)
    t3.format = THREE.RGBAFormat
    t3.minFilter = t3.magFilter = THREE.LinearFilter
    t3.wrapS = t3.wrapT = t3.wrapR = THREE.ClampToEdgeWrapping
    t3.needsUpdate = true
    tex = t3
  }
  const strength = { value: 1 }
  const cluster = shape === 'cluster'
  const box = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
    vertexShader: volVert, fragmentShader: volFrag, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { vol: { value: tex }, camL: { value: new THREE.Vector3() }, starL: { value: new THREE.Vector3(...Ctr) }, rimK: { value: shape === 'cloud' ? 1 : 0 }, colA: { value: new THREE.Vector3(...colA) }, colB: { value: new THREE.Vector3(...(cluster ? colA : colB)) }, opacity: strength, gain: { value: shape === 'ring' || shape === 'snr' ? 2.2 : cluster ? 2.2 : shape === 'cloud' ? 2.4 : 1.6 }, dustK: { value: 7 }, seed: { value: seed } },
  }))
  box.frustumCulled = false
  box.renderOrder = -6
  const squash = shape === 'ring' ? [1, 1, 1] : shape === 'snr' ? [1, 0.9 + 0.2 * r(), 0.9 + 0.15 * r()] : [0.8 + 0.4 * r(), 0.7 + 0.3 * r(), 0.55 + 0.3 * r()] // no nebula is a perfect ball
  box.scale.set(R * squash[0], R * squash[1], R * squash[2])
  // the young, hot stars whose ultraviolet makes the gas glow (in a cluster, the cluster itself; in a ring, the white dwarf)
  const P: number[] = [], C: number[] = [], Z: number[] = []
  const nStars = shape === 'ring' || shape === 'plerion' ? 1 : shape === 'snr' ? 0 : shape === 'globular' ? 4000 : shape === 'starcloud' ? 5000 : cluster ? 160 : 70, spread = cluster ? 0.35 : 0.22
  if (shape === 'globular' || shape === 'starcloud') {
    // old stars, yellow-white with some red giants; a globular crowds them to the core (Plummer profile)
    for (let i = 0; i < nStars; i++) {
      const u = r(), g = r() < 0.15, br = (g ? 1.6 : 0.8) * (shape === 'starcloud' ? 1.8 : 1) * (0.3 + r() ** 3 * 2), c = g ? [1, 0.7, 0.45] : r() < 0.3 ? [0.75, 0.85, 1] : [1, 0.93, 0.8]
      const rad = shape === 'globular' ? Math.min(0.9, 0.06 / Math.sqrt(Math.max(1e-4, u ** (-2 / 3) - 1))) * R : 0
      const d = [gauss(r), gauss(r), gauss(r)], dn = Math.hypot(...d) || 1
      if (shape === 'globular') P.push((d[0] / dn) * rad, (d[1] / dn) * rad, (d[2] / dn) * rad); else P.push(d[0] * 0.3 * R * squash[0], d[1] * 0.3 * R * squash[1], d[2] * 0.3 * R * squash[2])
      C.push(c[0] * br, c[1] * br, c[2] * br); Z.push((shape === 'globular' ? 0.004 : 0.0015) * (1 + r()) * R)
    }
  } else for (let i = 0; i < nStars; i++) {
    const hot = shape === 'ring' || shape === 'plerion' || r() < 0.6, br = shape === 'ring' || shape === 'plerion' ? 3 : (cluster ? 2.5 : 1.6) * (0.3 + r() ** 3 * 2)
    const c = hot ? [0.7, 0.82, 1] : [1, 0.92, 0.8]
    if (shape === 'ring' || shape === 'plerion') P.push(0, 0, 0) // the white dwarf / the pulsar
    else { const k = shape === 'cloud' ? 0.5 : 1; P.push((Ctr[0] * (1 - k) * 2 + gauss(r) * spread * k) * R, (Ctr[1] * (1 - k) * 2 + gauss(r) * spread * k) * R, (Ctr[2] * (1 - k) * 2 + gauss(r) * spread * 0.8 * k) * R) }
    C.push(c[0] * br, c[1] * br, c[2] * br); Z.push((0.004 + 0.003 * r()) * R)
  }
  const stars = particles(P, C, Z)
  ;(stars.material as THREE.ShaderMaterial).uniforms.opacity = strength
  stars.renderOrder = -5
  const object = new THREE.Group().add(box, stars)
  const cam = new THREE.Vector3()
  function update(camera: THREE.Camera) {
    box.updateWorldMatrix(true, false)
    box.material.uniforms.camL.value.copy(box.worldToLocal(cam.copy(camera.position)))
  }
  return { object, strength, update }
}
