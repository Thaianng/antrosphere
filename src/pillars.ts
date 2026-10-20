import * as THREE from 'three'
import { TIME, type nebula } from './galaxy.ts'

const VOLUME_URL = '/nebulae/m16-clouds.bin'
const CLOUD_SIZE = 160
const SIZE = 256
export const PILLARS_RADIUS_LY = 1.97

/** NASA/STScI positioned geometry, resampled by scripts/pillars-volume.py; x-right, y-up, z-depth. */
export function decodePillarsVolume(buffer: ArrayBuffer): Uint16Array {
  if (buffer.byteLength < 8 || new TextDecoder().decode(new Uint8Array(buffer, 0, 4)) !== 'M16F')
    throw new TypeError('M16 volume: missing M16F header; rebuild with scripts/pillars-volume.py')
  const size = new DataView(buffer).getUint32(4, true)
  if (size !== SIZE || buffer.byteLength !== 8 + size ** 3 * 2)
    throw new RangeError(`M16 volume: expected ${SIZE}³ samples, received size=${size}, bytes=${buffer.byteLength}`)
  return new Uint16Array(buffer.slice(8))
}

/** Extinction, ionized gas, transmitted starlight and colour variation, baked from the positioned geometry. */
export function decodePillarsClouds(buffer: ArrayBuffer): Uint8Array {
  if (buffer.byteLength < 8 || new TextDecoder().decode(new Uint8Array(buffer, 0, 4)) !== 'M16C')
    throw new TypeError('M16 clouds: missing M16C header; rebuild with scripts/pillars-clouds.py')
  const size = new DataView(buffer).getUint32(4, true)
  if (size !== CLOUD_SIZE || buffer.byteLength !== 8 + size ** 3 * 4)
    throw new RangeError(`M16 clouds: expected ${CLOUD_SIZE}³ RGBA samples, received size=${size}, bytes=${buffer.byteLength}`)
  return new Uint8Array(buffer.slice(8))
}

async function fetchPillarsAsset(url: string): Promise<ArrayBuffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url)
      if (!response.ok || !response.body)
        throw new Error(`M16 asset request failed: GET ${url}, HTTP ${response.status}: ${(await response.text()).slice(0, 300)}`)
      return await response.arrayBuffer()
    } catch (error) {
      if (attempt === 3) throw error
      console.warn('Retrying M16 asset request', { url, attempt, error })
      await new Promise<void>(resolve => setTimeout(resolve, attempt * 400))
    }
  }
}

const vertexShader = /* glsl */ `
varying vec3 vPos;
void main(){
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w * 0.99999;
}`

const fragmentShader = /* glsl */ `
precision highp sampler3D;
uniform sampler3D volume;
uniform sampler3D turbulence;
uniform sampler2D dustMap;
uniform vec3 camL;
uniform float opacity;
uniform float steps;
uniform float time;
varying vec3 vPos;
float hash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture(turbulence, (i + f + 0.5) / 32.0).r; }
float cloudNoise(vec3 p){ return noise(p) * 0.55 + noise(p * 2.03 + 7.0) * 0.3 + noise(p * 4.13 + 23.0) * 0.15; }
void main(){
  vec3 ro = camL, rd = normalize(vPos - ro);
  vec3 bounds = vec3(1.25, 1.45, 1.15);
  vec3 fogLo = (-3.0 - ro) / rd, fogHi = (3.0 - ro) / rd;
  vec3 fogNear = min(fogLo, fogHi), fogFar = max(fogLo, fogHi);
  float fogA = max(0.0, max(max(fogNear.x, fogNear.y), fogNear.z));
  float fogB = min(min(fogFar.x, fogFar.y), fogFar.z);
  vec3 fogColor = vec3(0.0);
  float fogT = 1.0;
  float fogStep = max(0.0, fogB - fogA) / 20.0;
  for (int j = 0; j < 20; j++) {
    vec3 q = ro + rd * (fogA + (float(j) + 0.5) * fogStep);
    float broad = cloudNoise(q * 1.8 + vec3(time * 0.002, time * 0.0007, 13.0));
    float n = cloudNoise(q * 4.7 + broad * 2.0);
    float envelope = exp(-dot(q * vec3(0.45, 0.5, 0.65), q * vec3(0.45, 0.5, 0.65)));
    float density = envelope * (1.0 - smoothstep(1.8, 3.0, length(q))) * (0.7 + smoothstep(0.25, 0.8, n) * 1.3);
    float warm = smoothstep(0.38, 0.8, broad + q.x * 0.08 - q.y * 0.06);
    vec3 color = mix(vec3(0.02, 0.09, 0.15), vec3(0.22, 0.07, 0.035), warm) * (0.3 + pow(n * 1.8, 2.0));
    float alpha = 1.0 - exp(-density * fogStep);
    fogColor += fogT * color * alpha;
    fogT *= 1.0 - alpha;
  }
  vec3 lo = (-bounds - ro) / rd, hi = (bounds - ro) / rd;
  vec3 nearT = min(lo, hi), farT = max(lo, hi);
  float a = max(0.0, max(max(nearT.x, nearT.y), nearT.z));
  float b = min(min(farT.x, farT.y), farT.z);
  if (b <= a) { gl_FragColor = vec4(fogColor * opacity, (1.0 - fogT) * opacity); return; }
  float dt = (b - a) / steps;
  float t = a + dt * hash(vec3(gl_FragCoord.xy, 19.0));
  vec3 acc = vec3(0.0);
  float T = 1.0;
  for (int i = 0; i < 192; i++) {
    if (t >= b || T < 0.008) break;
    vec3 p = ro + rd * t;
    vec3 warp = (texture(turbulence, (p * 35.0 + vec3(time * 0.012, 0.0, 0.0)) / 32.0).rgb - 0.5) * 0.013;
    vec4 cloud = texture(volume, (p + warp) / bounds * 0.5 + 0.5);
    float detail = noise(p * 73.0);
    float dust = cloud.r * (0.35 + detail * 1.3) * smoothstep(-0.88, -0.38, p.y);
    float haze = cloud.g * 0.8;
    float sigma = dust * 24.0 + haze;
    if (sigma > 0.001) {
      // Use only an interior dust patch: projecting the whole reference would duplicate its pillars.
      vec2 uv = vec2(p.x * 0.6 + p.z * 0.25, p.y * 0.5 - p.z * 0.2) + 0.5;
      vec3 grain = texture2D(dustMap, vec2(0.68, 0.4) + clamp(uv, 0.0, 1.0) * vec2(0.08, 0.16)).rgb;
      vec3 dustLight = vec3(0.018, 0.012, 0.025) + grain * 1.3 + vec3(0.45, 0.28, 0.12) * pow(cloud.b, 2.2);
      vec3 gasLight = mix(vec3(0.08, 0.27, 0.36), vec3(0.46, 0.19, 0.09), cloud.a) * 1.3;
      vec3 source = dustLight * dust * 24.0 + gasLight * haze;
      float alpha = 1.0 - exp(-sigma * dt);
      acc += T * source / sigma * alpha;
      T *= 1.0 - alpha;
    }
    t += dt;
  }
  gl_FragColor = vec4((acc + T * fogColor) * opacity, (1.0 - T * fogT) * opacity);
}`

/** Orbitable gas layers around NASA geometry; density, turbulence, colour and illumination are illustrative. */
export function pillars(steps: number): ReturnType<typeof nebula> & { ready: Promise<void> } {
  const strength = { value: 1 }
  const texture = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1)
  texture.format = THREE.RGBAFormat
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.ClampToEdgeWrapping
  texture.unpackAlignment = 1
  const values = Uint8Array.from({ length: 32 ** 3 * 4 }, (_, index) => {
    const hash = Math.imul(index ^ (index >>> 13), 1274126177)
    return (hash ^ (hash >>> 16)) & 255
  })
  const turbulence = new THREE.Data3DTexture(values, 32, 32, 32)
  turbulence.format = THREE.RGBAFormat
  turbulence.minFilter = turbulence.magFilter = THREE.LinearFilter
  turbulence.wrapS = turbulence.wrapT = turbulence.wrapR = THREE.RepeatWrapping
  turbulence.needsUpdate = true
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { volume: { value: texture }, turbulence: { value: turbulence }, dustMap: { value: null }, camL: { value: new THREE.Vector3() }, opacity: strength, steps: { value: steps }, time: TIME },
  })
  const box = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), material)
  box.scale.setScalar(PILLARS_RADIUS_LY)
  box.frustumCulled = false
  box.renderOrder = -6
  box.visible = false
  const object = new THREE.Group().add(box)
  const cam = new THREE.Vector3()
  const ready = Promise.all([fetchPillarsAsset(VOLUME_URL), fetchPillarsAsset('/nebulae/m16-material.jpg')]).then(async ([packed, image]) => {
    const buffer = await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const bitmap = await createImageBitmap(new Blob([image], { type: 'image/jpeg' }), { imageOrientation: 'flipY' })
    const dustMap = new THREE.Texture(bitmap)
    dustMap.colorSpace = THREE.SRGBColorSpace
    dustMap.needsUpdate = true
    material.uniforms.dustMap.value = dustMap
    texture.image = { data: decodePillarsClouds(buffer), width: CLOUD_SIZE, height: CLOUD_SIZE, depth: CLOUD_SIZE }
    texture.needsUpdate = true
    box.visible = true
  })
  function update(camera: THREE.Camera): void {
    box.updateWorldMatrix(true, false)
    material.uniforms.camL.value.copy(box.worldToLocal(cam.copy(camera.position)))
  }
  return { object, strength, ready, update }
}
