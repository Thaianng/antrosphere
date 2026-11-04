import * as THREE from 'three'
import { LAVA, NOISE } from './moon-origin'

/** Frames baked by scripts/moon-accretion-sim.py and packed by scripts/moon-accretion-export.py. */
type DiskMeta = { bodies: number; simBodies: number; frames: number; ext: number; uMin: number; uMax: number; massStart: number; massMax: number; rp: number; hours: number[]; largest: [number, number, number][]; stats: [number, number, number][] }

export type MoonDisk = {
  /** Hours after the start of the impact at which this bake begins and ends. */
  start: number
  end: number
  setTime(hours: number): void
  setSun(direction: THREE.Vector3): void
  /** Earth's centre in world space; debris positions are relative to it. */
  setOrigin(origin: THREE.Vector3): void
  /** Draws over the current render target and keeps its colour; keeps the clear colour. */
  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera): void
  /** The largest body, in world space. */
  largest(target: THREE.Vector3): THREE.Vector3
  /** Mass of the largest body and of everything in orbit, in lunar masses, and the number of bodies left. */
  stats(): { largest: number; orbit: number; bodies: number }
  dispose(): void
}

const BODY_VERTEX = /* glsl */`
  in vec3 posA;
  in vec3 posB;
  in float heatA;
  in float heatB;
  in float massA;
  in float massB;
  uniform float blend, ext, pixelScale, uMin, uMax, massStart, massMax, bodyDensity, minPixels, grow;
  uniform vec3 origin;
  out vec3 vView, vCentre;
  out float vRadius, vKelvin, vSeed, vPixels, vBig;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vView = vCentre = vec3(0.0); vRadius = vKelvin = vSeed = vPixels = vBig = 0.0;
    float code = mix(massA, massB, blend) * 255.0;
    if (code < 0.02 || posA.x > 0.99999 || posB.x > 0.99999) return;
    // Mass shrinks to nothing during the last frame of a merged body. Radius from mass at the density of rock, in Earth radii.
    float fade = clamp(code, 0.0, 1.0);
    vBig = smoothstep(90.0, 160.0, code); // from about 0.01 to 0.1 lunar masses: a world with an edge, not a spark
    float mass = massStart * pow(massMax / massStart, max(code - 1.0, 0.0) / 254.0);
    float r = pow(0.75 * mass / (3.14159265 * bodyDensity), 1.0 / 3.0) * fade * grow;
    // Around Earth, frames can be a good part of an orbit apart: blend direction and distance, since a straight blend would cut the corner.
    vec3 a = (posA * 2.0 - 1.0) * ext, b = (posB * 2.0 - 1.0) * ext;
    vec3 between = mix(a, b, blend);
    vec3 p = (dot(between, between) > 1e-6 ? normalize(between) * mix(length(a), length(b), blend) : between) + origin;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vView = view.xyz; vRadius = r; vCentre = p;
    vSeed = fract(float(gl_InstanceID) * 0.61803398875);
    vKelvin = uMin * pow(uMax / uMin, mix(heatA, heatB, blend));
    gl_Position = projectionMatrix * view;
    vPixels = 2.0 * r * pixelScale / max(-view.z, 1e-3);
    gl_PointSize = clamp(vPixels, minPixels, 512.0);
  }`

/** Bodies as lit spheres of rock with a molten skin; those smaller than a pixel or two are left to the glow pass. */
const BODY_FRAGMENT = /* glsl */`
  precision highp float;
  in vec3 vView, vCentre;
  in float vRadius, vKelvin, vSeed, vPixels, vBig;
  uniform mat4 projection, cameraWorld;
  uniform vec3 sunView;
  uniform float time;
  ${NOISE}
  ${LAVA}
  void main() {
    if (vPixels < 1.2) discard;
    vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
    float d = dot(c, c);
    if (d > 1.0) discard;
    vec3 n = vec3(c, sqrt(1.0 - d));
    vec3 surface = vView + n * vRadius;
    vec4 clip = projection * vec4(surface, 1.0);
    gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
    vec3 local = mat3(cameraWorld) * n; // fixed to the body, not the camera
    float grain = fbm(local * 9.0 + vSeed * 40.0 + time * 0.02) * 0.65 + fbm(local * 26.0 + vSeed * 7.0) * 0.35;
    float cells = fbm(local * 2.4 + vSeed * 13.0 - time * 0.012);
    // Energy per mass is not temperature: melting and boiling rock absorb most of it, and the surface loses heat to space. A surface colour, not a phase calculation.
    float kelvin = vKelvin < 2000.0 ? vKelvin : 2000.0 + 500.0 * log(vKelvin / 2000.0);
    float warm = smoothstep(1100.0, 2400.0, kelvin);
    vec3 rock = mix(vec3(0.05, 0.043, 0.038), vec3(0.11, 0.09, 0.07), smoothstep(0.42, 0.68, grain));
    float cracks = smoothstep(0.5, 0.42, abs(grain - 0.5) + 0.42 - 0.012 + 0.03 * cells);
    vec3 glow = lava(kelvin) * warm * mix(cracks, 0.35 + 1.1 * smoothstep(0.34, 0.62, cells) * cracks, smoothstep(2200.0, 3200.0, kelvin));
    glow = mix(lava(kelvin) * warm * 1.6 * (0.45 + 0.55 * n.z), glow, smoothstep(40.0, 120.0, vPixels)); // too small on screen for the crust's pattern: it would only shimmer
    vec3 color = rock * (1.0 - warm * 0.85) * (0.012 + 0.95 * max(dot(n, sunView), 0.0)) + glow;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Small hot bodies, and the haze a real disk of melt and vapour would have between them: drawn together as soft light, so thousands of points read as one glowing disk. The haze is for the picture; the bake has no vapour. */
const GLOW_FRAGMENT = /* glsl */`
  precision highp float;
  in float vKelvin, vSeed, vPixels, vBig;
  uniform float strength;
  ${LAVA}
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    if (d > 1.0) discard;
    float soft = (1.0 - d) * (1.0 - d);
    float warm = smoothstep(800.0, 2600.0, vKelvin);
    vec3 cool = vec3(0.022, 0.02, 0.018) * (0.5 + vSeed);
    gl_FragColor = vec4(mix(cool, lava(vKelvin) * 0.14, warm) * soft * strength * (1.0 - vBig) * (0.6 + 0.8 * vSeed), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

const EARTH_VERTEX = /* glsl */`
  out vec3 vLocal, vNormal, vViewDir;
  void main() {
    vLocal = position; vNormal = normalize(normalMatrix * normal);
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vViewDir = normalize(-view.xyz);
    gl_Position = projectionMatrix * view;
  }`

/** The planet after the impact: fully molten, with the same lava as the impact film so a cut between them holds. */
const EARTH_FRAGMENT = /* glsl */`
  precision highp float;
  in vec3 vLocal, vNormal, vViewDir;
  uniform float time, kelvin;
  uniform vec3 sunView;
  ${NOISE}
  ${LAVA}
  void main() {
    vec3 p = normalize(vLocal);
    float a = time * 0.06;
    float grain = fbm(p * 7.0 + a), cells = fbm(p * 2.6 - a * 0.6);
    float limb = pow(1.0 - max(dot(normalize(vNormal), vViewDir), 0.0), 2.5);
    vec3 glow = lava(kelvin) * (0.16 + 0.75 * smoothstep(0.32, 0.72, grain)) * (0.35 + 1.3 * smoothstep(0.3, 0.68, cells));
    glow += lava(kelvin) * limb * 0.25;
    gl_FragColor = vec4(glow, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Plays the debris disk gathering into a Moon. The app loads a reduced pack and the films the full one, through the same code. */
export async function createMoonDisk({ url, spinHours = 6.2 }: { url: string; spinHours?: number }): Promise<MoonDisk> {
  const [meta, data] = await Promise.all([
    fetch(`${url}.json`).then(r => { if (!r.ok) throw new Error(`${url}.json: HTTP ${r.status}`); return r.json() as Promise<DiskMeta> }),
    fetch(`${url}.bin`).then(r => { if (!r.ok) throw new Error(`${url}.bin: HTTP ${r.status}`); return r.arrayBuffer() }),
  ])
  const N = meta.bodies, frameBytes = N * 8
  if (data.byteLength !== frameBytes * meta.frames) throw new Error(`${url}.bin: unexpected size ${data.byteLength}`)
  const positions = (k: number): Uint16Array => new Uint16Array(data, k * frameBytes, N * 3)
  const heats = (k: number): Uint8Array => new Uint8Array(data, k * frameBytes + N * 6, N)
  const masses = (k: number): Uint8Array => new Uint8Array(data, k * frameBytes + N * 7, N)
  const attribute = (a: Uint16Array | Uint8Array, size: number): THREE.InstancedBufferAttribute => {
    const b = new THREE.InstancedBufferAttribute(a.slice(), size, true); b.setUsage(THREE.DynamicDrawUsage); return b
  }
  const posA = attribute(positions(0), 3), posB = attribute(positions(0), 3), heatA = attribute(heats(0), 1), heatB = attribute(heats(0), 1), massA = attribute(masses(0), 1), massB = attribute(masses(0), 1)
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3))
  for (const [name, a] of Object.entries({ posA, posB, heatA, heatB, massA, massB })) geometry.setAttribute(name, a)
  geometry.instanceCount = N

  // Earth radii per Earth mass: 3300 kg/m3 in the bake's units.
  const bodyDensity = 3300 / (5.972e24 / Math.pow(6.371e6, 3))
  const shared = {
    blend: { value: 0 }, ext: { value: meta.ext }, pixelScale: { value: 1 }, uMin: { value: meta.uMin }, uMax: { value: meta.uMax }, massStart: { value: meta.massStart }, massMax: { value: meta.massMax },
    bodyDensity: { value: bodyDensity }, origin: { value: new THREE.Vector3() }, sunView: { value: new THREE.Vector3(0, 0, 1) }, time: { value: 0 },
  }
  const solidMaterial = new THREE.ShaderMaterial({ vertexShader: BODY_VERTEX, fragmentShader: BODY_FRAGMENT, blending: THREE.NoBlending,
    uniforms: { ...shared, minPixels: { value: 1 }, grow: { value: 1 }, projection: { value: new THREE.Matrix4() }, cameraWorld: { value: new THREE.Matrix4() } } })
  const glowMaterial = new THREE.ShaderMaterial({ vertexShader: BODY_VERTEX, fragmentShader: GLOW_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, minPixels: { value: 2 }, grow: { value: 5 }, strength: { value: Math.sqrt(meta.simBodies / N) } } })
  // A wide, faint sprite per body: where bodies crowd, these add up to a continuous disk; where they are few, they vanish.
  const hazeMaterial = new THREE.ShaderMaterial({ vertexShader: BODY_VERTEX.replace('float r = pow(0.75 * mass / (3.14159265 * bodyDensity), 1.0 / 3.0) * fade * grow;', 'float r = 0.34 * fade * grow;'), fragmentShader: GLOW_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, minPixels: { value: 2 }, grow: { value: 1 }, strength: { value: 1500 / N * 0.6 } } })
  const solid = new THREE.Points(geometry, solidMaterial), glow = new THREE.Points(geometry, glowMaterial), haze = new THREE.Points(geometry, hazeMaterial)
  solid.frustumCulled = glow.frustumCulled = haze.frustumCulled = false
  const earthMaterial = new THREE.ShaderMaterial({ vertexShader: EARTH_VERTEX, fragmentShader: EARTH_FRAGMENT, uniforms: { time: shared.time, kelvin: { value: 5200 }, sunView: shared.sunView } })
  const earth = new THREE.Mesh(new THREE.SphereGeometry(meta.rp, 96, 64), earthMaterial)
  const scene = new THREE.Scene(); scene.add(earth, solid, haze, glow); solid.renderOrder = 1; haze.renderOrder = 2; glow.renderOrder = 3

  const sun = new THREE.Vector3(1, 0.3, 0.5).normalize(), largestNow = new THREE.Vector3(), statsNow = { largest: 0, orbit: 0, bodies: 0 }
  let loaded = -1
  const setTime = (hours: number): void => {
    const h = meta.hours, now = THREE.MathUtils.clamp(hours, h[0], h[h.length - 1])
    let a = 0, b = h.length - 1
    while (b - a > 1) { const m = (a + b) >> 1; if (h[m] <= now) a = m; else b = m }
    if (a !== loaded) {
      loaded = a
      posA.array.set(positions(a)); posB.array.set(positions(b)); heatA.array.set(heats(a)); heatB.array.set(heats(b)); massA.array.set(masses(a)); massB.array.set(masses(b))
      for (const x of [posA, posB, heatA, heatB, massA, massB]) x.needsUpdate = true
    }
    const f = (now - h[a]) / Math.max(h[b] - h[a], 1e-6); shared.blend.value = f
    const la = meta.largest[a], lb = meta.largest[b], sa = meta.stats[a], sb = meta.stats[b]
    largestNow.set(la[0] + (lb[0] - la[0]) * f, la[1] + (lb[1] - la[1]) * f, la[2] + (lb[2] - la[2]) * f).add(shared.origin.value)
    statsNow.largest = sa[0] + (sb[0] - sa[0]) * f; statsNow.orbit = sa[1] + (sb[1] - sa[1]) * f; statsNow.bodies = Math.round(sa[2] + (sb[2] - sa[2]) * f)
    shared.time.value = now
    earth.rotation.z = (now / spinHours) * Math.PI * 2 // the disk's plane is the bake's xy plane, so Earth turns about z
  }
  setTime(meta.hours[0])

  return {
    start: meta.hours[0], end: meta.hours[meta.hours.length - 1], setTime,
    setSun: direction => { sun.copy(direction).normalize() },
    setOrigin: origin => { shared.origin.value.copy(origin); earth.position.copy(origin) },
    render(renderer, camera) {
      camera.updateMatrixWorld()
      const size = new THREE.Vector2(), output = renderer.getRenderTarget()
      if (output) size.set(output.width, output.height); else renderer.getDrawingBufferSize(size)
      shared.pixelScale.value = size.y * camera.projectionMatrix.elements[5] * 0.5
      solidMaterial.uniforms.projection.value.copy(camera.projectionMatrix)
      solidMaterial.uniforms.cameraWorld.value.copy(camera.matrixWorld)
      shared.sunView.value.copy(sun).transformDirection(camera.matrixWorldInverse)
      const autoClear = renderer.autoClear
      renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, camera); renderer.autoClear = autoClear
    },
    largest: target => target.copy(largestNow),
    stats: () => ({ ...statsNow }),
    dispose() { geometry.dispose(); earth.geometry.dispose(); solidMaterial.dispose(); glowMaterial.dispose(); hazeMaterial.dispose(); earthMaterial.dispose() },
  }
}
