import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

/** Standing on the Moon near its western limb (5°S, 80°W): a procedural mare plain with an impact-crater population,
 * scanned Poly Haven rocks (CC0), terrain shadows ray-marched through a heightfield, the Sun crossing a black sky and
 * Earth hanging low in the east, changing phase but nearly fixed in place. One lunar day (sunrise to sunrise) is the
 * synodic month, 29.53 Earth days (NASA NSSDCA Moon fact sheet). The terrain is illustrative, not a surveyed site.
 * World frame at the observer: +y up, east = -z, north = -x, metres. */
export const SYNODIC_DAYS = 29.530589
export const SITE = { latitude: -5, longitude: -80 }
/** Mars variant: Jezero crater floor near Perseverance's landing site (18.44°N, 77.45°E). One sol is 1.0275 Earth days
 * (NASA NSSDCA Mars fact sheet). The Sun follows an equinox path; the crater rim on the horizon is illustrative. */
export const SOL_DAYS = 1.0275
export const MARS_SITE = { latitude: 18.44, longitude: 77.45 }
export const EAST = new THREE.Vector3(0, 0, -1), NORTH = new THREE.Vector3(-1, 0, 0), UP = new THREE.Vector3(0, 1, 0)
const MOON_RADIUS = 1737400, MARS_RADIUS = 3389500, DEG = Math.PI / 180

export type MoonSurfaceOptions = { base?: string; quality?: 'cinematic' | 'balanced'; body?: 'moon' | 'mars' }
export type MoonSurface = {
  readonly root: THREE.Group
  /** Sky, Sun and Earth as seen from the ground; hide them when a film leaves the surface. */
  readonly celestial: THREE.Group
  /** Terrain and rocks; fade with setGroundOpacity while climbing away. */
  readonly ground: THREE.Group
  setGroundOpacity(opacity: number): void
  /** Rotation from selenographic body axes (+x toward Earth at 0°,0°; +y north; lon +90° at -z) to this world frame. */
  readonly bodyToWorld: THREE.Matrix4
  readonly sunDir: THREE.Vector3
  readonly earthDir: THREE.Vector3
  /** Days since local sunrise; any real number, wraps each synodic month (each sol on Mars). */
  setTime(days: number, smear?: number, spinDays?: number): void
  /** Keeps the sky, Sun, Earth and shadow box centred on the camera. */
  update(camera: THREE.Camera): void
  /** Half-width of the sun's shadow box in metres around the camera's ground point (default 80); shrink it for close-ups of hardware. */
  setShadowExtent(half: number, focus?: THREE.Vector3): void
  heightAt(x: number, z: number): number
  sunElevation(): number
  /** Exposure that keeps the earthshine-lit night readable (an auto-exposing camera, not the eye). */
  exposure(): number
  dispose(): void
}

function mulberry(seed: number): () => number {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
const lattice = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h) }
function valueNoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const a = lattice(ix, iy), b = lattice(ix + 1, iy), c = lattice(ix, iy + 1), d = lattice(ix + 1, iy + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

type Crater = { x: number; z: number; r: number; depth: number; rim: number; fresh: number }
/** Size-frequency N(>R) ≈ 3000·R⁻² per km² (R in metres), a saturated mare surface; denser bands near the observer. */
function craterField(EXTENT: number, density: number): { list: Crater[]; cells: Map<number, Crater[]> } {
  const random = mulberry(9), list: Crater[] = [], cells = new Map<number, Crater[]>(), CELL = 25
  const add = (minR: number, maxR: number, radius: number): void => {
    const areaKm2 = Math.PI * radius * radius / 1e6, count = Math.round(density * 3000 * (minR ** -2 - maxR ** -2) * areaKm2)
    for (let i = 0; i < count; i++) {
      const r = 1 / Math.sqrt(minR ** -2 - random() * (minR ** -2 - maxR ** -2)), a = random() * Math.PI * 2, d = radius * Math.sqrt(random())
      const x = Math.cos(a) * d, z = Math.sin(a) * d
      if (Math.hypot(x, z) < r * 1.25 + 4) continue // the observer stands on open ground
      if (Math.hypot(x + 2.5, z + 15) < r * 1.3 + 2.5) continue // and so does the boulder in front
      const fresh = random() ** 3, ratio = 0.06 + 0.16 * fresh + 0.04 * random()
      list.push({ x, z, r, depth: 2 * r * ratio, rim: 2 * r * (0.012 + 0.03 * fresh), fresh })
    }
  }
  add(0.6, 3, 420); add(3, 12, 1600); add(12, 600, EXTENT)
  for (const c of list) {
    const reach = c.r * 2.4
    for (let i = Math.floor((c.x - reach) / CELL); i <= Math.floor((c.x + reach) / CELL); i++)
      for (let j = Math.floor((c.z - reach) / CELL); j <= Math.floor((c.z + reach) / CELL); j++) {
        const key = i * 100003 + j, bucket = cells.get(key)
        if (bucket) bucket.push(c); else cells.set(key, [c])
      }
  }
  return { list, cells }
}

export async function createMoonSurface(renderer: THREE.WebGLRenderer, { base = '/', quality = 'cinematic', body = 'moon' }: MoonSurfaceOptions = {}): Promise<MoonSurface> {
  const fine = quality === 'cinematic', mars = body === 'mars'
  // Mars: an older, wind-filled crater floor (far fewer small craters), the crater rim rising beyond ~8 km.
  const EXTENT = mars ? 16000 : 6000, RADIUS = mars ? MARS_RADIUS : MOON_RADIUS, PERIOD = mars ? SOL_DAYS : SYNODIC_DAYS, site = mars ? MARS_SITE : SITE
  const { cells } = craterField(EXTENT, mars ? 0.18 : 1)
  /** Height and albedo boost (fresh ejecta) at a point. */
  const sample = (x: number, z: number): [number, number] => {
    let h = (valueNoise(x / 420, z / 420) - 0.5) * 9 + (valueNoise(x / 90 + 7, z / 90) - 0.5) * 2.2 + (valueNoise(x / 17 + 3, z / 17 + 5) - 0.5) * 0.45
    let bright = 0
    const bucket = cells.get(Math.floor(x / 25) * 100003 + Math.floor(z / 25))
    if (bucket) for (const c of bucket) {
      const d = Math.hypot(x - c.x, z - c.z) / c.r
      if (d >= 2.4) continue
      if (d < 1) h += c.depth * (d * d - 1) + c.rim
      else h += c.rim * d ** -3 * Math.min(1, (2.4 - d) / 0.6)
      if (d < 1.9) bright = Math.max(bright, c.fresh * (1 - Math.max(0, d - 0.8) / 1.1))
    }
    if (mars) { const r = Math.hypot(x, z); if (r > 6000) h += 420 * THREE.MathUtils.smoothstep(r, 7000, 15000) * (0.45 + valueNoise(x / 2600 + 3, z / 2600 + 9) + 0.35 * valueNoise(x / 700, z / 700)) }
    return [h - (x * x + z * z) / (2 * RADIUS), mars ? bright * 0.4 : bright] // curvature: the horizon is only ~2.4 km away at eye height on the Moon
  }
  const heightAt = (x: number, z: number): number => sample(x, z)[0]

  // Radial terrain mesh: rings spaced like the angular segments, so triangles stay square from 0.4 m out to the edge.
  const segments = fine ? 720 : 360, q = 1 + 2 * Math.PI / segments, rings: number[] = [0]
  for (let r = 0.4; r < EXTENT; r *= q) rings.push(r)
  rings.push(EXTENT)
  const count = 1 + (rings.length - 1) * segments, position = new Float32Array(count * 3), color = new Float32Array(count * 3), uv = new Float32Array(count * 2)
  const put = (i: number, x: number, z: number): void => {
    const [h, b] = sample(x, z), tone = 0.86 + 0.22 * valueNoise(x / 60 + 11, z / 60) + 0.42 * b
    position.set([x, h, z], i * 3); color.set([tone, tone, tone], i * 3); uv.set([x / 3, z / 3], i * 2)
  }
  put(0, 0, 0)
  for (let k = 1; k < rings.length; k++) for (let s = 0; s < segments; s++) {
    const a = (s + (k % 2) * 0.5) / segments * Math.PI * 2
    put(1 + (k - 1) * segments + s, Math.cos(a) * rings[k], Math.sin(a) * rings[k])
  }
  const index: number[] = []
  for (let s = 0; s < segments; s++) index.push(0, 1 + (s + 1) % segments, 1 + s)
  for (let k = 1; k < rings.length - 1; k++) {
    const a0 = 1 + (k - 1) * segments, b0 = a0 + segments, shift = k % 2
    for (let s = 0; s < segments; s++) {
      const a = a0 + s, a1 = a0 + (s + 1) % segments, b = b0 + (s + shift) % segments, b1 = b0 + (s + shift + 1) % segments
      index.push(a, a1, b, a1, b1, b)
    }
  }
  const ground = new THREE.BufferGeometry()
  ground.setAttribute('position', new THREE.BufferAttribute(position, 3)); ground.setAttribute('color', new THREE.BufferAttribute(color, 3)); ground.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  ground.setIndex(count > 65535 ? new THREE.Uint32BufferAttribute(index, 1) : new THREE.Uint16BufferAttribute(index, 1)); ground.computeVertexNormals()

  // Two heightfields for the shadow march: 0.6 m texels near the observer, 12 m to the edge.
  const field = (size: number, extent: number): THREE.DataTexture => {
    const data = new Float32Array(size * size)
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) data[j * size + i] = heightAt(((i + 0.5) / size - 0.5) * extent, ((j + 0.5) / size - 0.5) * extent)
    const t = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.FloatType)
    t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t
  }
  const NEAR_EXTENT = 620, nearField = field(1024, NEAR_EXTENT), farField = field(1024, EXTENT * 2)
  const shared = { hNear: { value: nearField }, hFar: { value: farField }, sunW: { value: new THREE.Vector3(0, 1, 0) }, extents: { value: new THREE.Vector2(NEAR_EXTENT, EXTENT * 2) },
    hazeC: { value: new THREE.Color(0) }, hazeK: { value: mars ? 1 / 6500 : 0 } } // Mars: dust veils the distance (aerial perspective toward the horizon sky)
  /** Multiplies the Sun (directional light 0) by the terrain's own shadow; penumbra from the 0.27° solar radius. */
  const terrainShadows = (material: THREE.MeshStandardMaterial): void => {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, shared)
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMoonW;')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
        vec4 moonW = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          moonW = instanceMatrix * moonW;
        #endif
        vMoonW = (modelMatrix * moonW).xyz;`)
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vMoonW; uniform sampler2D hNear; uniform sampler2D hFar; uniform vec3 sunW; uniform vec2 extents; uniform vec3 hazeC; uniform float hazeK;
        float moonHeight(vec2 p) {
          vec2 a = p / extents.x + 0.5;
          if (all(greaterThan(a, vec2(0.002))) && all(lessThan(a, vec2(0.998)))) return texture2D(hNear, a).r;
          return texture2D(hFar, p / extents.y + 0.5).r;
        }
        float terrainShadow(vec3 p) {
          if (sunW.y < -0.02) return 0.0;
          // March from the heightfield's own surface so mesh/texel mismatch cannot self-shadow (acne at grazing sun).
          vec3 o = vec3(p.x, max(p.y, moonHeight(p.xz)), p.z);
          float lit = 1.0, t = 0.4;
          for (int i = 0; i < 44; i++) {
            vec3 q = o + sunW * t;
            if (abs(q.x) > extents.y * 0.5 || abs(q.z) > extents.y * 0.5) break;
            lit = min(lit, 212.0 * (q.y - moonHeight(q.xz) + 0.12 + 0.002 * t) / t);
            t *= 1.22;
          }
          return smoothstep(0.0, 1.0, lit) * smoothstep(-0.02, 0.0, sunW.y);
        }`).replace('#include <lights_fragment_begin>', 'float terrSh = terrainShadow(vMoonW);\n' + THREE.ShaderChunk.lights_fragment_begin.replace(
        'getDirectionalLightInfo( directionalLight, directLight );',
        'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= ( UNROLLED_LOOP_INDEX == 0 ? terrSh : 1.0 );'))
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n\tgl_FragColor.rgb = mix(gl_FragColor.rgb, hazeC, 1.0 - exp(-length(vMoonW - cameraPosition) * hazeK));')
    }
    material.customProgramCacheKey = () => 'moon-terrain-shadow'
  }

  const loader = new THREE.TextureLoader(), load = async (file: string, srgb = false): Promise<THREE.Texture> => {
    const t = await loader.loadAsync(base + file); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const ground_ = mars ? 'textures/mars-ground/gravelly_sand_' : 'textures/moon-ground/moon_01_'
  const [diffuse, normal, rough, stars, earthDay, earthNight, earthClouds] = await Promise.all([
    load(ground_ + (mars ? 'diff_2k.jpg' : 'diff_grey_2k.jpg'), true), load(ground_ + 'nor_gl_2k.jpg'), load(ground_ + 'rough_2k.jpg'),
    load('textures/8k_stars_milky_way.webp', true), load('textures/earth/11.webp', true), load('textures/8k_earth_nightmap.webp', true), load('textures/8k_earth_clouds.webp')])
  const groundMaterial = new THREE.MeshStandardMaterial({ map: diffuse, normalMap: normal, normalScale: new THREE.Vector2(1.3, 1.3), roughnessMap: rough, roughness: 1, metalness: 0, vertexColors: true, color: mars ? new THREE.Color(0.95, 0.74, 0.6) : new THREE.Color(0.58, 0.6, 0.64) })
  terrainShadows(groundMaterial)
  // Break the 3 m tiling (it lines up into horizontal bands at grazing light): blend a second, rotated 8 m sample, soften with distance.
  const withShadows = groundMaterial.onBeforeCompile
  groundMaterial.onBeforeCompile = (shader, r) => {
    withShadows.call(groundMaterial, shader, r)
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', `
      vec2 uvB = mat2(0.8, 0.6, -0.6, 0.8) * vNormalMapUv * 0.37 + vec2(0.31, 0.17);
      vec3 nA = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0, nB = texture2D(normalMap, uvB).xyz * 2.0 - 1.0;
      nB.xy = mat2(0.8, -0.6, 0.6, 0.8) * nB.xy;
      float nearGround = 1.0 - smoothstep(3.0, 22.0, length(vMoonW - cameraPosition));
      vec3 mapN = vec3((nA.xy * 0.85 + nB.xy * 0.3) * (0.12 + 0.88 * nearGround), 1.0);`))
  }
  groundMaterial.customProgramCacheKey = () => 'moon-ground'
  const terrain = new THREE.Mesh(ground, groundMaterial)
  terrain.receiveShadow = true; terrain.frustumCulled = false

  // Rocks: a hero boulder in the east-facing view, scattered blocks, and a field of pebbles near the observer.
  const gltf = new GLTFLoader(), rockFiles = [1, 2, 3, 4, 5, 6, 7].map(i => `moon_rock_0${i}`)
  const kits = await Promise.all(rockFiles.map(async name => {
    const scene = (await gltf.loadAsync(`${base}models/moon-rocks/${name}/${name}.gltf`)).scene
    let mesh: THREE.Mesh | undefined
    scene.traverse(o => { if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh })
    if (!mesh) throw new Error(`No mesh in ${name}`)
    const source = mesh.material as THREE.MeshStandardMaterial
    const material = new THREE.MeshStandardMaterial({ map: source.map, normalMap: source.normalMap, roughnessMap: source.roughnessMap, roughness: 1, metalness: 0, color: mars ? new THREE.Color(0.62, 0.46, 0.36) : new THREE.Color(0.74, 0.76, 0.8) })
    terrainShadows(material)
    const geometry = mesh.geometry.clone(); geometry.computeBoundingBox()
    const box = geometry.boundingBox!, size = box.getSize(new THREE.Vector3())
    geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2); geometry.scale(1 / Math.max(size.x, size.z), 1 / Math.max(size.x, size.z), 1 / Math.max(size.x, size.z))
    return { geometry, material }
  }))
  const random = mulberry(41), placements: THREE.Matrix4[][] = kits.map(() => [])
  const place = (kit: number, x: number, z: number, width: number, sink: number): void => {
    const y = Math.min(heightAt(x, z), heightAt(x + width * 0.4, z), heightAt(x - width * 0.4, z), heightAt(x, z + width * 0.4), heightAt(x, z - width * 0.4))
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y - sink * width, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((random() - 0.5) * 0.3, random() * Math.PI * 2, (random() - 0.5) * 0.3)),
      new THREE.Vector3(width, width * (0.75 + 0.5 * random()), width))
    placements[kit].push(m)
  }
  place(0, -2.5, -15, 2.6, 0.12)
  for (let i = 0; i < (fine ? 160 : 70); i++) { const a = random() * Math.PI * 2, d = 12 + 380 * random() ** 1.6; place(i % kits.length, Math.cos(a) * d, Math.sin(a) * d, 0.35 + 1.8 * random() ** 3, 0.18) }
  for (let i = 0; i < (fine ? 1400 : 500); i++) { const a = random() * Math.PI * 2, d = 1.2 + 26 * random() ** 1.3; place(1 + i % 3, Math.cos(a) * d, Math.sin(a) * d, 0.03 + 0.2 * random() ** 4, 0.3) }
  const rocks = kits.map((kit, i) => {
    const mesh = new THREE.InstancedMesh(kit.geometry, kit.material, Math.max(1, placements[i].length))
    placements[i].forEach((m, j) => mesh.setMatrixAt(j, m)); mesh.count = placements[i].length
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh
  })

  // Black sky with the Milky Way, shown only when the auto-exposing camera opens up for the night.
  // Mars by day: a butterscotch dusty sky, brightest at the horizon, with a cool blue-white glow hugging the Sun (forward scattering).
  const skyDay = { sun: { value: new THREE.Vector3(0, 1, 0) }, day: { value: mars ? 1 : 0 } }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { map: { value: stars }, gain: { value: 0 }, ...skyDay },
    vertexShader: 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: `uniform sampler2D map;uniform float gain;uniform vec3 sun;uniform float day;varying vec3 vDir;
      vec3 marsSky(vec3 d,vec3 s){float up=max(d.y,0.),lit=smoothstep(-.12,.25,s.y),cosA=dot(d,s);
        vec3 c=mix(vec3(.62,.42,.27),vec3(.26,.17,.11),pow(up,.55))*(.35+.65*lit);
        float halo=exp(-acos(clamp(cosA,-1.,1.))*5.);c=mix(c,vec3(.55,.66,.85)*(1.4+2.*(1.-lit)),halo*smoothstep(-.15,.05,s.y)*.85);
        return c*smoothstep(-.2,.02,s.y)*1.6;}
      void main(){vec3 d=normalize(vDir);vec2 uv=vec2(atan(d.z,d.x)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5);
      vec3 c=texture2D(map,uv).rgb;c=max(c-.02,0.)*1.4*gain;if(day>0.)c+=marsSky(d,normalize(sun));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }))
  sky.renderOrder = -100; sky.frustumCulled = false

  const glowTexture = (() => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256
    const g = canvas.getContext('2d')!, gradient = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    for (let i = 0; i <= 16; i++) { const r = i / 16; gradient.addColorStop(r, `rgba(255,255,255,${(Math.exp(-r * 14) * (1 - r)).toFixed(4)})`) }
    g.fillStyle = gradient; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(canvas)
  })()
  const DISTANCE = 4e6
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(DISTANCE * Math.tan((mars ? 0.175 : 0.267) * DEG), 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(60, 57, 52), depthWrite: false, toneMapped: true }))
  const sunGlare = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color: new THREE.Color(3, 2.85, 2.6), blending: THREE.AdditiveBlending, depthWrite: false }))
  sunGlare.scale.setScalar(DISTANCE * Math.tan(5 * DEG)); sunDisc.renderOrder = -60; sunGlare.renderOrder = -59

  // Earth from the Moon: about 1.9° across, lit by the same Sun, spinning once per day (smeared in a time-lapse).
  const earthUniforms = { day: { value: earthDay }, night: { value: earthNight }, clouds: { value: earthClouds }, sun: { value: new THREE.Vector3() }, spin: { value: 0 }, smear: { value: 0 }, gain: { value: 1 } }
  const earth = new THREE.Mesh(new THREE.SphereGeometry(DISTANCE * Math.tan(0.95 * DEG), 96, 64), new THREE.ShaderMaterial({ uniforms: earthUniforms, depthWrite: false,
    vertexShader: 'varying vec3 vN;varying vec3 vL;varying vec3 vV;void main(){vN=normalize(mat3(modelMatrix)*normal);vL=position;vec4 w=modelMatrix*vec4(position,1.);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D day;uniform sampler2D night;uniform sampler2D clouds;uniform vec3 sun;uniform float spin;uniform float smear;uniform float gain;varying vec3 vN;varying vec3 vL;varying vec3 vV;
      void main(){vec3 n=normalize(vN),p=normalize(vL);float lat=asin(clamp(p.y,-1.,1.));vec3 d=vec3(0.),ni=vec3(0.);float cl=0.;
        for(int i=0;i<6;i++){float lon=atan(p.z,-p.x)+spin+smear*(float(i)/5.-.5);vec2 uv=vec2(fract(lon/6.2831853+.5),lat/3.14159265+.5);d+=texture2D(day,uv).rgb;ni+=texture2D(night,uv).rgb;cl+=texture2D(clouds,uv).r;}
        d/=6.;ni/=6.;cl/=6.;float l=dot(n,normalize(sun)),lit=smoothstep(-.05,.12,l);vec3 surf=mix(d,vec3(1.),cl*.85)*max(l,0.)*3.2;
        float rim=pow(1.-max(dot(n,vV),0.),3.);vec3 c=surf+ni*vec3(1.,.75,.45)*(1.-lit)*(1.-cl)*.18+vec3(.25,.5,1.)*rim*smoothstep(-.25,.4,l)*1.4;gl_FragColor=vec4(c*gain,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }))
  earth.renderOrder = -55; earth.visible = !mars

  const sunLight = new THREE.DirectionalLight(0xfff6ea, 3.4), earthLight = new THREE.DirectionalLight(0xb9ccff, 0)
  sunLight.castShadow = true; sunLight.shadow.mapSize.set(fine ? 4096 : 2048, fine ? 4096 : 2048)
  const box = sunLight.shadow.camera as THREE.OrthographicCamera
  box.left = box.bottom = -80; box.right = box.top = 80; box.near = 1; box.far = 2000
  sunLight.shadow.bias = -0.0004; sunLight.shadow.normalBias = 0.03
  const fill = mars ? new THREE.HemisphereLight(0xd9a477, 0x6b4630, 0.9) : new THREE.HemisphereLight(0x8090a0, 0x504a44, 0.015)
  const root = new THREE.Group(), celestial = new THREE.Group(), groundGroup = new THREE.Group()
  celestial.add(sky, sunDisc, sunGlare, earth); groundGroup.add(terrain, ...rocks)
  root.add(celestial, groundGroup, sunLight, sunLight.target, earthLight, earthLight.target, fill)
  const fading = [groundMaterial, ...kits.map(k => k.material)]

  // Selenographic axes → world, so the Sun and Earth stay consistent with the globe used in films.
  const lat = site.latitude * DEG, lon = site.longitude * DEG
  const upB = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon))
  const eastB = new THREE.Vector3(-Math.sin(lon), 0, -Math.cos(lon)), northB = new THREE.Vector3().crossVectors(upB, eastB)
  const bodyToWorld = new THREE.Matrix4().makeBasis(EAST, NORTH, UP).multiply(new THREE.Matrix4().makeBasis(eastB, northB, upB).transpose())
  const earthDir = new THREE.Vector3(1, 0, 0).applyMatrix4(bodyToWorld).normalize(), sunDir = new THREE.Vector3()
  const earthNorth = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), 23.4 * DEG).transformDirection(bodyToWorld)
  let days = 0, night = 0, shadowFocus: THREE.Vector3 | null = null

  const surface: MoonSurface = {
    root, celestial, ground: groundGroup, bodyToWorld, sunDir, earthDir, heightAt,
    setGroundOpacity(opacity: number): void {
      groundGroup.visible = opacity > 0.002
      for (const m of fading) { const on = opacity < 0.998; if (m.alphaHash !== on) { m.alphaHash = on; m.needsUpdate = true } m.opacity = opacity }
    },
    setTime(d: number, smear = 0, spinDays = d): void {
      days = d
      const subsolar = (site.longitude + 90) * DEG - 2 * Math.PI * d / PERIOD
      sunDir.set(Math.cos(subsolar), 0.02, -Math.sin(subsolar)).applyMatrix4(bodyToWorld).normalize()
      shared.sunW.value.copy(sunDir); earthUniforms.sun.value.copy(sunDir); skyDay.sun.value.copy(sunDir)
      earthUniforms.spin.value = 2 * Math.PI * spinDays * (SYNODIC_DAYS + 1) / SYNODIC_DAYS; earthUniforms.smear.value = Math.min(Math.PI * 2, smear)
      const elevation = Math.asin(sunDir.y)
      night = THREE.MathUtils.smoothstep(-elevation, -0.004, 0.006)
      // Earthshine: full Earth lights the night side very faintly; boosted here so an auto-exposed camera can read it (illustrative).
      const phase = (1 - sunDir.dot(earthDir)) / 2
      sunLight.intensity = 3.4 * THREE.MathUtils.smoothstep(elevation, -0.0047, 0.0047)
      earthLight.intensity = 3.4 * 2.5e-3 * phase
      fill.intensity = mars ? 0.9 * THREE.MathUtils.smoothstep(elevation, -0.15, 0.3) : 0.004 + 0.012 * (1 - night)
      // Haze takes the horizon sky's colour and brightness (matches marsSky at d.y = 0).
      const lit = THREE.MathUtils.smoothstep(sunDir.y, -0.12, 0.25)
      shared.hazeC.value.setRGB(0.62, 0.42, 0.27).multiplyScalar((0.35 + 0.65 * lit) * THREE.MathUtils.smoothstep(sunDir.y, -0.2, 0.02) * 1.6)
      ;(sky.material as THREE.ShaderMaterial).uniforms.gain.value = night * 0.02
      earthUniforms.gain.value = 2 / (1 + night * 24)
      const visible = THREE.MathUtils.smoothstep(elevation, -0.0105, 0.005)
      sunGlare.material.opacity = visible; sunGlare.visible = sunDisc.visible = visible > 0
    },
    setShadowExtent(half: number, focus?: THREE.Vector3): void {
      box.left = box.bottom = -half; box.right = box.top = half; box.near = Math.min(1, half / 20); box.far = Math.max(40, half * 25); box.updateProjectionMatrix()
      sunLight.shadow.normalBias = 0.03 * half / 80; shadowFocus = focus ?? null
    },
    update(camera: THREE.Camera): void {
      const eye = camera.getWorldPosition(new THREE.Vector3())
      sky.position.copy(eye); sky.scale.setScalar(1000)
      sunDisc.position.copy(eye).addScaledVector(sunDir, DISTANCE); sunDisc.lookAt(eye); sunGlare.position.copy(sunDisc.position)
      earth.position.copy(eye).addScaledVector(earthDir, DISTANCE); earth.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), earthDir, earthNorth))
      const focus = shadowFocus?.clone() ?? new THREE.Vector3(eye.x, heightAt(eye.x, eye.z), eye.z)
      sunLight.target.position.copy(focus); sunLight.position.copy(focus).addScaledVector(sunDir, Math.min(1000, box.far * 0.5))
      earthLight.target.position.copy(focus); earthLight.position.copy(focus).addScaledVector(earthDir, 1000)
    },
    sunElevation: () => Math.asin(sunDir.y) / DEG,
    exposure: () => 1 + night * 24,
    dispose(): void {
      ground.dispose(); groundMaterial.dispose(); nearField.dispose(); farField.dispose(); glowTexture.dispose()
      for (const t of [diffuse, normal, rough, stars, earthDay, earthNight, earthClouds]) t.dispose()
      for (const k of kits) { k.geometry.dispose(); k.material.dispose() }
      sky.geometry.dispose(); (sky.material as THREE.Material).dispose(); earth.geometry.dispose(); (earth.material as THREE.Material).dispose()
      sunDisc.geometry.dispose(); (sunDisc.material as THREE.Material).dispose(); sunGlare.material.dispose(); sunLight.shadow.map?.dispose()
    },
  }
  surface.setTime(days)
  void renderer
  return surface
}
