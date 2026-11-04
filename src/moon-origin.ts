import * as THREE from 'three'

/** Frames baked by scripts/moon-impact-sim.py and packed by scripts/moon-impact-export.py. */
type ImpactMeta = { particles: number; simParticles: number; frames: number; ext: number; uMin: number; uMax: number; hours: number[]; diskMoons: number[]; centres: [number, number, number][] }

export type MoonImpact = {
  /** Length of the bake, in hours after launch. */
  duration: number
  setTime(hours: number): void
  /** Direction towards the Sun, in world space. */
  setSun(direction: THREE.Vector3): void
  /** Draws over whatever the current render target already holds (stars, say); keeps that target and the clear colour. */
  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera): void
  /** Planet centre in Earth radii at the current time. */
  centre(target: THREE.Vector3): THREE.Vector3
  /** Bound debris outside the planet at the current time, in lunar masses. */
  diskMoons(): number
  dispose(): void
}

const PARTICLE_VERTEX = /* glsl */`
  in vec3 child;
  in vec3 posA;
  in vec3 posB;
  in float heatA;
  in float heatB;
  in float denseA;
  in float denseB;
  in float flags;
  uniform float blend, ext, radius, pixelScale, debrisSpread, uMin, uMax, sizeScale;
  uniform vec3 planet;
  out vec3 vView;
  out float vRadius, vKelvin, vFlags, vSeed, vDense, vChild;
  void main() {
    vFlags = flags;
    vSeed = fract(float(gl_InstanceID) * 0.61803398875);
    vDense = mix(denseA, denseB, blend);
    // Specific heat near 1 kJ/kg/K for rock and 0.45 for iron, so iron runs hotter at the same energy. An illustration, not a phase calculation.
    vKelvin = uMin * pow(uMax / uMin, mix(heatA, heatB, blend)) * (mod(flags, 2.0) > 0.5 ? 2.2 : 1.0);
    vChild = step(0.001, dot(child, child));
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vView = vec3(0.0); vRadius = 0.0;
    if (posA.x > 0.99999 || posB.x > 0.99999) return;
    vec3 p = (mix(posA, posB, blend) * 2.0 - 1.0) * ext;
    float thin = 1.0 - smoothstep(0.35, 0.75, vDense); // filler particles only thicken thin debris, never solid rock
    if (vChild > 0.5 && thin < 0.02) return;
    p += child * debrisSpread * thin;
    float r = radius * sizeScale * mix(0.42, 1.0, smoothstep(0.25, 0.8, vDense)) * mix(1.0, 0.55, vChild);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vView = view.xyz; vRadius = r;
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp(2.0 * r * pixelScale / max(-view.z, 1e-3), 1.0, 512.0);
  }`

/** First pass: the nearest sphere surface per pixel, with its heat and material. */
const DEPTH_FRAGMENT = /* glsl */`
  precision highp float;
  in vec3 vView;
  in float vRadius, vKelvin, vFlags, vDense;
  uniform mat4 projection;
  void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0; c.y = -c.y;
    float d = dot(c, c);
    if (d > 1.0 || vDense < 0.22) discard; // thin debris is drawn as soft glow instead
    vec3 surface = vView + vec3(c, sqrt(1.0 - d)) * vRadius;
    vec4 clip = projection * vec4(surface, 1.0);
    gl_FragDepth = clip.z / clip.w * 0.5 + 0.5;
    gl_FragColor = vec4(surface.z, vKelvin, vFlags, 1.0);
  }`

const FULLSCREEN_VERTEX = /* glsl */`
  out vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`

/** Depth-aware blur: spheres melt into one surface but separate layers stay apart. Empty pixels take their neighbours' depth so the outline smooths too. */
const BLUR_FRAGMENT = /* glsl */`
  precision highp float;
  in vec2 vUv;
  uniform sampler2D source;
  uniform vec2 direction;
  uniform float radius, pixelScale;
  void main() {
    vec4 centre = texture(source, vUv);
    float z0 = centre.a > 0.01 ? centre.r / max(centre.a, 1e-4) : 0.0;
    vec4 sum = vec4(0.0); float weight = 0.0, reference = 0.0, seen = 0.0;
    // Stride follows the particle's size on screen, so the smoothing keeps its size in space as the camera moves.
    float z = z0 != 0.0 ? z0 : -20.0;
    float stride = clamp(radius * pixelScale / max(-z, 0.1) / 5.0, 1.0, 12.0);
    float coverage = 0.0, coverageWeight = 0.0;
    for (int i = -7; i <= 7; i++) {
      float g = exp(-float(i * i) / 22.0);
      vec4 s = texture(source, vUv + direction * float(i) * stride);
      coverage += s.a * g; coverageWeight += g;
      if (s.a < 0.01) continue;
      float sz = s.r / s.a;
      float w = g;
      if (z0 != 0.0) { float dz = (sz - z0) / (radius * 2.5); w *= exp(-dz * dz); }
      sum += vec4(sz, s.g / s.a, s.b / s.a, 0.0) * w; weight += w;
    }
    float a = coverage / coverageWeight;
    vec3 value = weight > 1e-5 ? sum.rgb / weight : vec3(0.0);
    gl_FragColor = vec4(value * a, a); // premultiplied by coverage, so the next pass averages empty pixels correctly
  }`

export const NOISE = /* glsl */`
  float hash31(vec3 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float value3(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * value3(p); p = p * 2.03 + vec3(17.1, 3.3, 9.7); a *= 0.5; } return s; }`

/** Molten rock by temperature, in linear light: dull red, orange, then pale yellow. Stops short of white so detail survives in the hottest rock. */
export const LAVA = /* glsl */`
  vec3 lava(float k) {
    float t = clamp((log(max(k, 1.0)) - log(1800.0)) / (log(16000.0) - log(1800.0)), 0.0, 1.0);
    vec3 c = mix(vec3(0.3, 0.018, 0.0), vec3(0.95, 0.15, 0.01), smoothstep(0.0, 0.4, t));
    c = mix(c, vec3(1.7, 0.6, 0.09), smoothstep(0.35, 0.72, t));
    return mix(c, vec3(2.4, 1.45, 0.55), smoothstep(0.72, 1.0, t));
  }`

/** Last pass: rebuilds a surface from the smoothed depth, then lights rock and molten crust. */
const SHADE_FRAGMENT = /* glsl */`
  precision highp float;
  in vec2 vUv;
  uniform sampler2D source;
  uniform vec2 texel;
  uniform vec3 sunView, planet;
  uniform mat4 inverseProjection, cameraWorld;
  uniform float time;
  ${NOISE}
  ${LAVA}
  vec3 at(vec2 uv, float z) {
    vec4 v = inverseProjection * vec4(uv * 2.0 - 1.0, -1.0, 1.0);
    vec3 d = v.xyz / v.w;
    return d * (z / d.z);
  }
  vec3 viewAt(vec2 uv) { vec4 s = texture(source, uv); return at(uv, s.a > 0.01 ? s.r / s.a : -1e4); }
  void main() {
    vec4 s = texture(source, vUv);
    float alpha = smoothstep(0.34, 0.56, s.a);
    if (alpha <= 0.0) discard;
    float kelvin = s.g / s.a, flags = s.b / s.a;
    vec3 p = at(vUv, s.r / s.a);
    vec3 l = viewAt(vUv - vec2(texel.x, 0.0)), r = viewAt(vUv + vec2(texel.x, 0.0)), d = viewAt(vUv - vec2(0.0, texel.y)), u = viewAt(vUv + vec2(0.0, texel.y));
    vec3 dx = abs(r.z - p.z) < abs(p.z - l.z) ? r - p : p - l;
    vec3 dy = abs(u.z - p.z) < abs(p.z - d.z) ? u - p : p - d;
    vec3 n = cross(dx, dy); n = length(n) > 1e-7 ? normalize(n) : vec3(0.0, 0.0, 1.0);
    if (n.z < 0.0) n = -n;
    vec3 world = (cameraWorld * vec4(p, 1.0)).xyz - planet;
    // Rock grain and relief. The noise is fixed to the planet's centre, so it does not follow the flow exactly: hot rock reads as churning.
    float flow = time * 0.35;
    float grainA = fbm(world * 7.0 + flow), grainB = fbm(world * 7.0 + flow + vec3(0.02, 0.0, 0.0)), grainC = fbm(world * 7.0 + flow + vec3(0.0, 0.02, 0.0));
    vec3 viewTangent = normalize(vec3(grainB - grainA, grainC - grainA, 0.002));
    n = normalize(n + 0.28 * vec3(viewTangent.xy, 0.0));
    float iron = mod(flags, 2.0), impactor = step(1.5, flags);
    vec3 rock = mix(vec3(0.062, 0.052, 0.045), vec3(0.095, 0.07, 0.052), impactor);
    rock = mix(rock, rock * 1.9, smoothstep(0.42, 0.68, grainA));
    rock = mix(rock, vec3(0.14, 0.13, 0.125), iron);
    float light = max(dot(n, sunView), 0.0);
    // A cooler crust breaks into glowing cracks; above a few thousand kelvin no crust survives at all.
    float warm = smoothstep(2300.0, 6000.0, kelvin), molten = smoothstep(5200.0, 10500.0, kelvin);
    float cracks = smoothstep(0.54, 0.40, grainA);
    float crust = (1.0 - molten) * (1.0 - cracks * warm);
    float cells = fbm(world * 2.6 - flow * 0.6); // slow, large overturning cells keep a fully molten planet from reading as one flat disc
    vec3 glow = lava(kelvin) * warm * mix(cracks * cracks, (0.16 + 0.75 * smoothstep(0.32, 0.72, grainA)) * (0.35 + 1.3 * smoothstep(0.3, 0.68, cells)), molten);
    float limb = pow(1.0 - max(n.z, 0.0), 2.5);
    glow += lava(kelvin) * warm * limb * 0.25;
    vec3 color = rock * crust * (0.012 + 0.95 * light) + glow;
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Thin debris and hot vapour as soft light, hidden where the molten surface stands in front of it. */
const GLOW_FRAGMENT = /* glsl */`
  precision highp float;
  in vec3 vView;
  in float vKelvin, vDense, vSeed, vChild;
  uniform sampler2D source;
  uniform vec2 screen;
  uniform vec3 sunView;
  ${LAVA}
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    if (d > 1.0) discard;
    vec4 surface = texture(source, gl_FragCoord.xy / screen);
    if (surface.a > 0.4 && vView.z < surface.r / surface.a - 0.05) discard;
    float soft = (1.0 - d) * (1.0 - d);
    float thin = 1.0 - smoothstep(0.3, 0.9, vDense);
    float warm = smoothstep(1800.0, 5200.0, vKelvin);
    vec3 cool = vec3(0.03, 0.027, 0.024) * (0.5 + vSeed); // rock dust, lit but not glowing
    vec3 hot = lava(vKelvin) * 0.2;
    vec3 c = mix(cool, hot, warm) * thin * mix(1.0, 0.55, vChild) * (0.6 + 0.8 * vSeed);
    gl_FragColor = vec4(c * soft, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Plays the baked giant-impact simulation with screen-space fluid rendering: particles melt into one molten surface, while thin debris is soft glow.
 * The app loads a reduced pack and the films the full one, through the same code. */
export async function createMoonImpact({ url, children = 3, resolution = 1 }: { url: string; children?: number; resolution?: number }): Promise<MoonImpact> {
  const [meta, data] = await Promise.all([
    fetch(`${url}.json`).then(r => { if (!r.ok) throw new Error(`${url}.json: HTTP ${r.status}`); return r.json() as Promise<ImpactMeta> }),
    fetch(`${url}.bin`).then(r => { if (!r.ok) throw new Error(`${url}.bin: HTTP ${r.status}`); return r.arrayBuffer() }),
  ])
  const N = meta.particles, frameBytes = N * 8
  if (data.byteLength !== frameBytes * meta.frames + N) throw new Error(`${url}.bin: unexpected size ${data.byteLength}`)
  const positions = (k: number): Uint16Array => new Uint16Array(data, k * frameBytes, N * 3)
  const heats = (k: number): Uint8Array => new Uint8Array(data, k * frameBytes + N * 6, N)
  const densities = (k: number): Uint8Array => new Uint8Array(data, k * frameBytes + N * 7, N)
  const flagBytes = new Uint8Array(data, frameBytes * meta.frames, N)

  const instanced = (array: Uint16Array | Uint8Array, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(array.slice(), size, true); a.setUsage(THREE.DynamicDrawUsage); return a
  }
  const posA = instanced(positions(0), 3), posB = instanced(positions(0), 3), heatA = instanced(heats(0), 1), heatB = instanced(heats(0), 1), denseA = instanced(densities(0), 1), denseB = instanced(densities(0), 1)
  const flagAttribute = new THREE.InstancedBufferAttribute(Float32Array.from(flagBytes), 1)
  const particleGeometry = (copies: number): THREE.InstancedBufferGeometry => {
    const g = new THREE.InstancedBufferGeometry(), offsets = new Float32Array(copies * 3)
    for (let i = 1; i < copies; i++) { // golden-angle directions: a fixed, even spread with no random seed to carry between renders
      const z = 1 - 2 * (i - 0.5) / (copies - 1), a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - z * z)), l = 0.55 + 0.45 * (i % 2)
      offsets.set([Math.cos(a) * s * l, Math.sin(a) * s * l, z * l], i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(copies * 3), 3))
    g.setAttribute('child', new THREE.BufferAttribute(offsets, 3))
    g.setAttribute('posA', posA); g.setAttribute('posB', posB); g.setAttribute('heatA', heatA); g.setAttribute('heatB', heatB); g.setAttribute('denseA', denseA); g.setAttribute('denseB', denseB)
    g.setAttribute('flags', flagAttribute); g.instanceCount = N
    return g
  }
  const solidGeometry = particleGeometry(1), glowGeometry = particleGeometry(children + 1)

  const radius = 0.046 * Math.cbrt(60000 / meta.simParticles) // the same mass per particle at any bake size
  const reduced = Math.cbrt(meta.simParticles / N) // a reduced pack draws fewer, larger particles
  const shared = {
    blend: { value: 0 }, ext: { value: meta.ext }, pixelScale: { value: 1 }, debrisSpread: { value: radius * 3.2 }, uMin: { value: meta.uMin }, uMax: { value: meta.uMax },
    planet: { value: new THREE.Vector3() }, projection: { value: new THREE.Matrix4() }, radius: { value: radius * reduced },
  }
  const depthMaterial = new THREE.ShaderMaterial({ vertexShader: PARTICLE_VERTEX, fragmentShader: DEPTH_FRAGMENT, uniforms: { ...shared, sizeScale: { value: 1.2 } }, blending: THREE.NoBlending })
  const blurMaterial = new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERTEX, fragmentShader: BLUR_FRAGMENT, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    uniforms: { source: { value: null }, direction: { value: new THREE.Vector2() }, radius: shared.radius, pixelScale: shared.pixelScale } })
  const shared3 = { sunView: { value: new THREE.Vector3(0, 0, 1) }, planet: shared.planet, source: { value: null as THREE.Texture | null } }
  const shadeMaterial = new THREE.ShaderMaterial({ vertexShader: FULLSCREEN_VERTEX, fragmentShader: SHADE_FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { ...shared3, texel: { value: new THREE.Vector2() }, inverseProjection: { value: new THREE.Matrix4() }, cameraWorld: { value: new THREE.Matrix4() }, time: { value: 0 } } })
  const glowMaterial = new THREE.ShaderMaterial({ vertexShader: PARTICLE_VERTEX, fragmentShader: GLOW_FRAGMENT, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, ...shared3, sizeScale: { value: 2.6 }, screen: { value: new THREE.Vector2() } } })

  const solid = new THREE.Points(solidGeometry, depthMaterial), glow = new THREE.Points(glowGeometry, glowMaterial)
  solid.frustumCulled = glow.frustumCulled = false
  const depthScene = new THREE.Scene(), glowScene = new THREE.Scene(), passScene = new THREE.Scene()
  depthScene.add(solid); glowScene.add(glow)
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMaterial); quad.frustumCulled = false; passScene.add(quad)
  const passCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

  const makeTarget = (depth: boolean): THREE.WebGLRenderTarget => new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: depth, stencilBuffer: false, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, generateMipmaps: false })
  const depthTarget = makeTarget(true), blurA = makeTarget(false), blurB = makeTarget(false)
  const size = new THREE.Vector2(), clear = new THREE.Color(), sun = new THREE.Vector3(1, 0.3, 0.5).normalize(), centreNow = new THREE.Vector3()
  let loaded = -1, hoursNow = 0, diskNow = 0
  const setTime = (hours: number): void => {
    const h = meta.hours; hoursNow = THREE.MathUtils.clamp(hours, h[0], h[h.length - 1])
    let a = 0, b = h.length - 1
    while (b - a > 1) { const m = (a + b) >> 1; if (h[m] <= hoursNow) a = m; else b = m }
    const k = a, k1 = b, f = (hoursNow - h[k]) / Math.max(h[k1] - h[k], 1e-6)
    if (k !== loaded) {
      loaded = k
      posA.array.set(positions(k)); posB.array.set(positions(k1)); heatA.array.set(heats(k)); heatB.array.set(heats(k1)); denseA.array.set(densities(k)); denseB.array.set(densities(k1))
      for (const attribute of [posA, posB, heatA, heatB, denseA, denseB]) attribute.needsUpdate = true
    }
    shared.blend.value = f
    const ca = meta.centres[k], cb = meta.centres[k1]
    centreNow.set(ca[0] + (cb[0] - ca[0]) * f, ca[1] + (cb[1] - ca[1]) * f, ca[2] + (cb[2] - ca[2]) * f)
    shared.planet.value.copy(centreNow)
    diskNow = meta.diskMoons[k] + (meta.diskMoons[k1] - meta.diskMoons[k]) * f
  }
  setTime(meta.hours[0])

  const pass = (renderer: THREE.WebGLRenderer, material: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null): void => {
    quad.material = material; renderer.setRenderTarget(target); renderer.render(passScene, passCamera)
  }
  return {
    duration: meta.hours[meta.hours.length - 1], setTime,
    setSun: direction => { sun.copy(direction).normalize() },
    render(renderer, camera) {
      const output = renderer.getRenderTarget()
      if (output) size.set(output.width, output.height); else renderer.getDrawingBufferSize(size)
      const w = Math.max(4, Math.round(size.x * resolution)), h = Math.max(4, Math.round(size.y * resolution))
      if (depthTarget.width !== w || depthTarget.height !== h) { depthTarget.setSize(w, h); blurA.setSize(w, h); blurB.setSize(w, h) }
      camera.updateMatrixWorld()
      shared.pixelScale.value = h * camera.projectionMatrix.elements[5] * 0.5
      shared.projection.value.copy(camera.projectionMatrix)
      shared3.sunView.value.copy(sun).transformDirection(camera.matrixWorldInverse)
      shadeMaterial.uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse)
      shadeMaterial.uniforms.cameraWorld.value.copy(camera.matrixWorld)
      shadeMaterial.uniforms.texel.value.set(1 / w, 1 / h)
      shadeMaterial.uniforms.time.value = hoursNow
      glowMaterial.uniforms.screen.value.copy(size)

      const autoClear = renderer.autoClear, alpha = renderer.getClearAlpha(); renderer.getClearColor(clear)
      renderer.setClearColor(0x000000, 0); renderer.autoClear = true
      renderer.setRenderTarget(depthTarget); renderer.render(depthScene, camera)
      let from = depthTarget, to = blurA
      for (let i = 0; i < 2; i++) { // two rounds of a separable blur
        for (const [x, y] of [[1 / w, 0], [0, 1 / h]]) {
          blurMaterial.uniforms.source.value = from.texture; blurMaterial.uniforms.direction.value.set(x, y)
          pass(renderer, blurMaterial, to)
          from = to; to = to === blurA ? blurB : blurA
        }
      }
      renderer.setClearColor(clear, alpha); renderer.autoClear = false
      shared3.source.value = from.texture
      pass(renderer, shadeMaterial, output)
      renderer.render(glowScene, camera)
      renderer.autoClear = autoClear
    },
    centre: target => target.copy(centreNow),
    diskMoons: () => diskNow,
    dispose() {
      solidGeometry.dispose(); glowGeometry.dispose(); quad.geometry.dispose()
      for (const m of [depthMaterial, blurMaterial, shadeMaterial, glowMaterial]) m.dispose()
      depthTarget.dispose(); blurA.dispose(); blurB.dispose()
    },
  }
}
