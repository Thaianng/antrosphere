import * as THREE from 'three'
import { TIME } from './galaxy.ts'

/** The Orion Nebula (M42) as an orbitable volume, built from the ESA/Hubble mosaic heic0601a (scripts/orion-maps.py).
 *  M42 is a blister: ionized gas glows in a thin layer in front of the main ionization front, a bowl carved into the
 *  dark molecular cloud OMC-1 behind the Trapezium (Wen & O'Dell 1995). The layer's emission is the star-free mosaic,
 *  normalised so that seen from Earth it adds up to the photograph; from any other angle the bowl, the cloud behind
 *  it and the cluster in front show their depth. Bowl shape and the stars' depths are illustrative. */
export const ORION = { ra: 83.790542, dec: -5.413978, fov: 30.03 / 60, widthLy: 11.74 }
const DEPTH_NEAR = -3, DEPTH_FAR = 1 // ly, the range stored in m42-depth.png
const HALF_Z = 0.36 // box half-depth in image widths (±4.2 ly)

const vertexShader = /* glsl */ `
varying vec3 vPos;
void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w * 0.99999; }`

const fragmentShader = /* glsl */ `
uniform sampler2D gas; uniform sampler2D depth; uniform vec3 camL; uniform float opacity; uniform float time;
varying vec3 vPos;
float h1(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.3) * 0.2; }
const float W = ${ORION.widthLy.toFixed(3)}, H = 0.022; // image width (ly); emitting layer thickness (image widths, ~0.26 ly)
void main(){
  vec3 ro = camL, rd = normalize(vPos - ro), B = vec3(0.5, 0.5, ${HALF_Z});
  vec3 lo = (-B - ro) / rd, hi = (B - ro) / rd, n = min(lo, hi), f = max(lo, hi);
  float a = max(0.0, max(max(n.x, n.y), n.z)), b = min(min(f.x, f.y), f.z);
  if (b <= a) discard;
  const int N = 112; float dt = (b - a) / float(N), t = a + dt * h1(vec3(gl_FragCoord.xy, 7.0));
  vec3 acc = vec3(0.0); float T = 1.0;
  for (int i = 0; i < N; i++) {
    vec3 p = ro + rd * t; t += dt;
    vec2 uv0 = p.xy + 0.5;
    // The mosaic is cropped square; the real nebula fades out unevenly, so does this one (round, ragged, never the frame).
    float edge = (1.0 - smoothstep(0.5, 0.97, length(p.xy) * 2.0 + 0.35 * (fbm(p * 5.0 + 9.0) - 0.5))) * smoothstep(0.0, 0.04, min(min(uv0.x, uv0.y), min(1.0 - uv0.x, 1.0 - uv0.y)));
    float zf = mix(${DEPTH_NEAR.toFixed(1)}, ${DEPTH_FAR.toFixed(1)}, texture2D(depth, uv0).r) / W; // ly behind the sky plane → image widths
    float s = zf + p.z; // local +z points toward Earth (as SkyImage); s > 0: in front of the ionization front
    float clump = 0.35 + 1.3 * fbm(p * 38.0 + vec3(0.0, 0.0, time * 0.0004));
    // Away from the front the colour lookup drifts with a 3D field, so side-on the gas breaks into clouds instead of
    // smearing one image row along the line of sight; right at the front (most of the light seen from Earth) it stays sharp.
    vec2 warp = (vec2(fbm(p * 13.0), fbm(p * 13.0 + 5.3)) - 0.5) * 0.05 * min(abs(s) / (3.0 * H), 1.0);
    vec3 g = pow(texture2D(gas, uv0 + warp).rgb, vec3(2.2));
    vec3 em = vec3(0.0); float sigma = 0.0;
    if (s > 0.0) {
      // exp(-s/H)/H integrates to 1 along z: seen from Earth the column adds up to the mosaic's pixel.
      float rho = exp(-s / H) / H * clump;
      float fluff = smoothstep(0.45, 0.8, fbm(p * 21.0 + 2.0)) * exp(-s / (H * 5.0)) / H; // thicker cloudy glow, body side-on
      em = g * (rho * 1.3 + fluff * 0.12);
      sigma = rho * 0.02;
    } else {
      // OMC-1 behind the front: ~1 ly of dark dusty cloud with a ragged back, opaque within a few hundredths of a ly.
      float back = 0.07 + 0.05 * fbm(p * 9.0 + 4.0);
      float inCloud = smoothstep(0.0, 0.01, -s) * (1.0 - smoothstep(back - 0.02, back, -s));
      sigma = 70.0 * inCloud * (0.4 + clump);
      // its lit face, and on the far side a dim brown glow of nebular light scattered through the cloud's thin edges
      float lum = dot(g, vec3(0.2126, 0.7152, 0.0722));
      vec3 dusty = mix(vec3(lum), g, 0.45) * vec3(1.0, 0.72, 0.55); // reddened, desaturated by the dust it crossed
      em = g * 0.4 * exp(s / 0.008) / 0.008 + dusty * 0.22 * inCloud * exp(-(back + s) / 0.015) / 0.015;
    }
    em *= edge; sigma *= edge;
    float al = 1.0 - exp(-sigma * dt);
    acc += T * em * dt;
    T *= 1.0 - al;
    if (T < 0.01) break;
  }
  gl_FragColor = vec4(acc * opacity, (1.0 - T) * opacity);
}`

const starVert = /* glsl */ `
attribute float flux; attribute vec3 tint; uniform float px; uniform float opacity; varying vec3 vC;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.99998;
  float s = clamp(sqrt(flux) * 1.6, 1.5, 22.0); gl_PointSize = s; vC = pow(tint, vec3(2.2)) * min(flux, 40.0) * 0.06 * opacity * (1.0 + 0.0 * px); }`
const starFrag = /* glsl */ `
varying vec3 vC; void main(){ vec2 c = gl_PointCoord - 0.5; float r = dot(c, c) * 4.0; if (r > 1.0) discard;
  gl_FragColor = vec4(vC * (exp(-r * 6.0) * 2.5 + exp(-r * 1.5) * 0.25), 1.0); }`

async function get(url: string) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`M42 asset ${url}: HTTP ${r.status}`)
  return r
}

/** Unit box in image widths: x right (west), y up (north), z toward Earth, the frame SkyImage hangs the mosaic in. */
export function orion(base = '/') {
  const strength = { value: 1 }
  const tex = (img: ImageBitmap) => { const t = new THREE.Texture(img); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t }
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { gas: { value: null }, depth: { value: null }, camL: { value: new THREE.Vector3() }, opacity: strength, time: TIME },
  })
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 2 * HALF_Z), material)
  box.frustumCulled = false; box.renderOrder = -6; box.visible = false
  const starMat = new THREE.ShaderMaterial({ vertexShader: starVert, fragmentShader: starFrag, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { px: { value: 1 }, opacity: strength } })
  const stars = new THREE.Points(new THREE.BufferGeometry(), starMat)
  stars.frustumCulled = false; stars.renderOrder = -7; // under the gas: the molecular cloud hides the cluster from behind stars.visible = false
  const object = new THREE.Group().add(box, stars)
  const ready = Promise.all([get(base + 'nebulae/m42-gas.webp'), get(base + 'nebulae/m42-depth.png'), get(base + 'nebulae/m42-stars.bin')]).then(async ([g, d, s]) => {
    const [gi, di, sb] = await Promise.all([g.blob().then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), d.blob().then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), s.arrayBuffer()])
    material.uniforms.gas.value = tex(gi)
    material.uniforms.depth.value = tex(di)
    if (new TextDecoder().decode(new Uint8Array(sb, 0, 4)) !== 'M42S') throw new TypeError('M42 stars: bad header; rebuild with scripts/orion-maps.py')
    const n = new DataView(sb).getUint32(4, true), f = new Float32Array(sb, 8, n * 7)
    const pos = new Float32Array(n * 3), flux = new Float32Array(n), tint = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { pos.set(f.subarray(i * 7, i * 7 + 3), i * 3); flux[i] = f[i * 7 + 3]; tint.set(f.subarray(i * 7 + 4, i * 7 + 7), i * 3) }
    stars.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    stars.geometry.setAttribute('flux', new THREE.BufferAttribute(flux, 1))
    stars.geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3))
    box.visible = stars.visible = true
  })
  const cam = new THREE.Vector3()
  function update(camera: THREE.Camera) {
    box.updateWorldMatrix(true, false)
    material.uniforms.camL.value.copy(box.worldToLocal(cam.copy(camera.position)))
  }
  return { object, strength, ready, update }
}
