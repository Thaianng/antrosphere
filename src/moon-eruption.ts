import * as THREE from 'three'
import { LAVA, NOISE } from './moon-origin'

/** Moon's surface gravity, m/s2. With no air, every droplet flies a clean parabola. */
const LUNAR_G = 1.62

export type MoonEruption = {
  /** Lives in metres, with y up; place it on the ground with its origin at the middle of the fissure. */
  object: THREE.Object3D
  /** Seconds since the eruption began. The fountain builds over the first half minute of this clock. */
  setTime(seconds: number): void
  dispose(): void
}

const SPRAY_VERTEX = /* glsl */`
  in vec4 launch; // x along the fissure, launch speed, azimuth, phase
  in float size;
  uniform float time, gravity, fissure, build, pixelScale;
  out float vAge, vSeed;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vAge = 2.0; vSeed = launch.w;
    float speed = launch.y * build;
    float flight = 2.0 * speed * 0.985 / gravity; // near-vertical launch, always landing at height 0
    float t = mod(time + launch.w * 400.0, max(flight, 1.0));
    if (speed < 1.0) return;
    float lean = 0.11;
    vec3 v = vec3(cos(launch.z) * lean, 0.985, sin(launch.z) * lean) * speed;
    vec3 p = vec3(launch.x * fissure, 0.0, 0.0) + v * t;
    p.y -= 0.5 * gravity * t * t;
    vAge = t / max(flight, 1.0);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(size * pixelScale / max(-view.z, 1.0), 1.0, 22.0);
  }`

/** Molten at launch, then a skin of glass: a droplet in vacuum loses its glow in flight and lands dark. */
const SPRAY_FRAGMENT = /* glsl */`
  precision highp float;
  in float vAge, vSeed;
  ${LAVA}
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    if (d > 1.0 || vAge > 1.5) discard;
    float kelvin = mix(3400.0, 1250.0, smoothstep(0.0, 0.8, vAge + vSeed * 0.15));
    vec3 c = lava(kelvin) * mix(1.5, 0.7, vAge);
    gl_FragColor = vec4(c * (1.0 - d) * (1.0 - d) * (0.6 + 0.8 * vSeed), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const LAKE_VERTEX = /* glsl */`
  out vec2 vPlace;
  void main() { vPlace = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

/** Lava along the fissure, with a fan of glass beads building up around it: the orange soil Apollo 17 walked on. */
const LAKE_FRAGMENT = /* glsl */`
  precision highp float;
  in vec2 vPlace;
  uniform float time, fissure, build, reach, deposit;
  ${NOISE}
  ${LAVA}
  void main() {
    float along = max(abs(vPlace.x) - fissure, 0.0), width = fissure * 0.012 + 6.0 * build;
    float dist = length(vec2(along, vPlace.y));
    float grain = fbm(vec3(vPlace * 0.04, time * 0.05)), fine = fbm(vec3(vPlace * 0.25, time * 0.1));
    float lake = 1.0 - smoothstep(width * 0.6, width * (1.2 + grain), dist);
    vec3 molten = lava(mix(1700.0, 3300.0, lake)) * (0.4 + 1.5 * smoothstep(0.3, 0.7, grain)) * build;
    float fan = (1.0 - smoothstep(reach * 0.15, reach * (0.9 + 0.4 * grain), dist)) * deposit;
    vec3 soil = vec3(0.34, 0.15, 0.05) * (0.55 + 0.9 * fine);
    float alpha = max(lake, fan * 0.9);
    if (alpha <= 0.003) discard;
    vec3 color = mix(soil * 0.5, molten, lake);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** The dense heart of the fountain, too many droplets to count: a sheet of light along the fissure, tall where the vents run strongest. It faces the camera around y. */
const CURTAIN_VERTEX = /* glsl */`
  out vec2 vPlace;
  void main() { vPlace = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const CURTAIN_FRAGMENT = /* glsl */`
  precision highp float;
  in vec2 vPlace;
  uniform float time, fissure, height, build;
  ${NOISE}
  ${LAVA}
  void main() {
    float along = vPlace.x / fissure;
    float vents = 0.5 + 0.5 * cos(along * 7.0) * (0.6 + 0.4 * sin(along * 19.0 + 1.3));
    float top = height * build * (0.35 + 0.65 * vents) * (1.0 - smoothstep(0.8, 1.0, abs(along)));
    float y = vPlace.y / max(top, 1.0);
    float rise = fbm(vec3(along * 26.0, vPlace.y * 0.006 - time * 0.09, time * 0.03));
    float streak = fbm(vec3(along * 34.0, vPlace.y * 0.003 - time * 0.06, 3.0));
    float body = (1.0 - smoothstep(0.1, 1.0, y + (rise - 0.5) * 0.7)) * (0.6 + 0.7 * streak);
    if (body <= 0.002) discard;
    vec3 c = lava(mix(3700.0, 1500.0, smoothstep(0.0, 0.85, y))) * body * body * 0.95;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** A lunar fire fountain along a fissure. Parabolas under the Moon's real gravity, up to the height asked for; how the lava looks is illustration. */
export function createMoonEruption({ height = 1500, fissureHalfLength = 520, droplets = 120000, resolutionHeight = 1080 }: { height?: number; fissureHalfLength?: number; droplets?: number; resolutionHeight?: number } = {}): MoonEruption {
  const random = (i: number): number => { const h = Math.sin((i + 1) * 12.9898) * 43758.5453; return h - Math.floor(h) } // fixed, so renders repeat
  const top = Math.sqrt(2 * LUNAR_G * height) / 0.985
  const launch = new Float32Array(droplets * 4), sizes = new Float32Array(droplets)
  for (let i = 0; i < droplets; i++) {
    const a = random(i * 4), b = random(i * 4 + 1), c = random(i * 4 + 2), d = random(i * 4 + 3)
    launch.set([a * 2 - 1, top * (0.25 + 0.75 * Math.pow(b, 0.6)) * (0.75 + 0.25 * Math.cos((a * 2 - 1) * 7.0)), c * Math.PI * 2, d], i * 4)
    sizes[i] = 6 + 16 * random(i * 7 + 5) ** 3
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(droplets * 3), 3))
  geometry.setAttribute('launch', new THREE.BufferAttribute(launch, 4)); geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
  const time = { value: 0 }, build = { value: 0 }, fissure = { value: fissureHalfLength }
  const sprayMaterial = new THREE.ShaderMaterial({ vertexShader: SPRAY_VERTEX, fragmentShader: SPRAY_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time, build, fissure, gravity: { value: LUNAR_G }, pixelScale: { value: resolutionHeight } } })
  const spray = new THREE.Points(geometry, sprayMaterial); spray.frustumCulled = false; spray.renderOrder = 2
  const reach = height * 2.2
  const lakeGeometry = new THREE.PlaneGeometry((fissureHalfLength + reach) * 2, reach * 2, 1, 1); lakeGeometry.rotateX(-Math.PI / 2); lakeGeometry.translate(0, 0.6, 0)
  const deposit = { value: 0 }
  const lakeMaterial = new THREE.ShaderMaterial({ vertexShader: LAKE_VERTEX, fragmentShader: LAKE_FRAGMENT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    uniforms: { time, build, fissure, reach: { value: reach }, deposit } })
  const lake = new THREE.Mesh(lakeGeometry, lakeMaterial); lake.renderOrder = 1
  const light = new THREE.PointLight(0xff6a22, 0, reach * 2, 2); light.position.set(0, height * 0.35, 0)
  const curtainGeometry = new THREE.PlaneGeometry(fissureHalfLength * 2, height * 1.1, 1, 1); curtainGeometry.translate(0, height * 0.55, 0)
  const curtainMaterial = new THREE.ShaderMaterial({ vertexShader: CURTAIN_VERTEX, fragmentShader: CURTAIN_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { time, build, fissure, height: { value: height } } })
  const curtain = new THREE.Mesh(curtainGeometry, curtainMaterial); curtain.renderOrder = 1
  const object = new THREE.Group(); object.add(lake, curtain, spray, light)
  return {
    object,
    setTime(seconds) {
      time.value = seconds
      const b = THREE.MathUtils.smoothstep(seconds, 0, 30); build.value = b
      deposit.value = THREE.MathUtils.smoothstep(seconds, 5, 90)
      light.intensity = 3e6 * b
    },
    dispose() { geometry.dispose(); lakeGeometry.dispose(); curtainGeometry.dispose(); sprayMaterial.dispose(); lakeMaterial.dispose(); curtainMaterial.dispose() },
  }
}
