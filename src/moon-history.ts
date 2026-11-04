import * as THREE from 'three'
import { LAVA, NOISE } from './moon-origin'

/** A basin-forming impact: centre (lat, lon east, degrees), rim diameter in km, the moment it strikes on the stage clock, and the size of the impactor drawn. */
type Basin = { name: string; lat: number; lon: number; diameter: number; at: number }

/** Stage clock of the young Moon. A dramatic scale, not a linear one: use it through {@link MOON_STAGES}.
 * 0 to 2, the magma ocean freezes under a pale crust. 2 to 7, the great basins are struck, in their relative order. 7 to 9.5, lava floods them. 10, today's map, exactly. */
export const MOON_STAGES = { molten: 0, crust: 2, firstBasin: 2.4, imbrium: 5.2, orientale: 6.2, floodStart: 7, floodEnd: 9.5, today: 10 } as const

export const MOON_BASINS: readonly Basin[] = [
  { name: 'Nectaris', lat: -15.2, lon: 35.5, diameter: 860, at: MOON_STAGES.firstBasin },
  { name: 'Crisium', lat: 17, lon: 59.1, diameter: 1060, at: 3.1 },
  { name: 'Serenitatis', lat: 28, lon: 17.5, diameter: 920, at: 3.8 },
  { name: 'Humorum', lat: -24.4, lon: -38.6, diameter: 820, at: 4.4 },
  { name: 'Imbrium', lat: 32.8, lon: -15.6, diameter: 1200, at: MOON_STAGES.imbrium },
  { name: 'Orientale', lat: -19.4, lon: -92.8, diameter: 930, at: MOON_STAGES.orientale },
]

export type MoonHistory = {
  /** Radius 1; +z faces Earth, +y is north, +x is lunar east. */
  object: THREE.Object3D
  setStage(stage: number): void
  /** Direction towards the Sun, in world space. */
  setSun(direction: THREE.Vector3): void
  /** Unit vector to a basin's centre, in the Moon's frame. */
  basinDirection(name: string): THREE.Vector3
  dispose(): void
}

const direction = (lat: number, lon: number): THREE.Vector3 => {
  const a = THREE.MathUtils.degToRad(lat), o = THREE.MathUtils.degToRad(lon)
  return new THREE.Vector3(Math.cos(a) * Math.sin(o), Math.sin(a), Math.cos(a) * Math.cos(o))
}
const MOON_RADIUS_KM = 1737.4

const VERTEX = /* glsl */`
  out vec2 vMapUv;
  out vec3 vWorldNormal;
  void main() {
    vMapUv = uv; vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`

const FRAGMENT = /* glsl */`
  precision highp float;
  in vec2 vMapUv;
  uniform sampler2D colourMap, heightMap, mareMap;
  uniform float stage, heightMin, heightMax, reliefScale;
  uniform vec3 sun;
  uniform mat3 moonToWorld;
  uniform vec3 basinDir[${MOON_BASINS.length}];
  uniform float basinRadius[${MOON_BASINS.length}], basinAt[${MOON_BASINS.length}];
  ${NOISE}
  ${LAVA}
  float heightKm(vec2 uv) { return mix(heightMin, heightMax, texture(heightMap, uv).r); }
  void main() {
    float lon = (vMapUv.x - 0.5) * 6.28318530718, lat = (vMapUv.y - 0.5) * 3.14159265359;
    vec3 dir = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));
    vec3 east = vec3(cos(lon), 0.0, -sin(lon)), north = cross(dir, east);

    // Relief from the measured heights.
    vec2 texel = vec2(1.0 / 4096.0, 1.0 / 2048.0);
    float km = heightKm(vMapUv);
    float dEast = (heightKm(vMapUv + vec2(texel.x, 0.0)) - heightKm(vMapUv - vec2(texel.x, 0.0))) / (2.0 * texel.x * 6.28318 * max(cos(lat), 0.05) * ${MOON_RADIUS_KM.toFixed(1)});
    float dNorth = (heightKm(vMapUv + vec2(0.0, texel.y)) - heightKm(vMapUv - vec2(0.0, texel.y))) / (2.0 * texel.y * 3.14159 * ${MOON_RADIUS_KM.toFixed(1)});
    vec3 today = texture(colourMap, vMapUv).rgb;
    float mare = texture(mareMap, vMapUv).r;

    // What the basalt covers today is unknown ground. The far side's real highlands stand in for it, half a world away on the same map; the very young crust starts smoother.
    vec2 farUv = vMapUv + vec2(0.5, 0.0);
    float tex = fbm(dir * 24.0) * 0.6 + fbm(dir * 70.0) * 0.4;
    vec3 highland = mix(vec3(0.3, 0.29, 0.275) * (0.72 + 0.6 * tex), texture(colourMap, farUv).rgb, smoothstep(1.2, 3.0, stage));

    // Basins: outside one before it strikes, the ground keeps no trace of it.
    float fine0 = fbm(dir * 6.0), scar = 0.0, bowl = 0.0, rim = 0.0; vec3 flashGlow = vec3(0.0); float ejecta = 0.0;
    for (int i = 0; i < ${MOON_BASINS.length}; i++) {
      float since = stage - basinAt[i];
      float angle = acos(clamp(dot(dir, basinDir[i]), -1.0, 1.0)) / basinRadius[i]; // 1 at the rim
      float inside = 1.0 - smoothstep(1.05, 1.5, angle);
      if (since < 0.0) { scar = max(scar, inside); continue; }
      float heat = exp(-since / 0.2);
      bowl = max(bowl, (1.0 - smoothstep(0.6, 1.02, angle + (fine0 - 0.5) * 0.5)) * mix(0.3, 1.0, mare)); // a raw floor of cooled impact melt, until the lava comes
      float wave = since * 7.0; // the ring of melt and ejecta outrunning the rim
      float ring = exp(-pow((angle - wave) / 0.22, 2.0)) * smoothstep(0.0, 0.03, since) * (1.0 - smoothstep(1.6, 3.2, angle));
      float spoke = 0.45 + 0.9 * fbm(vec3(normalize(dir - basinDir[i] * dot(dir, basinDir[i])) * 9.0 + float(i) * 3.1));
      rim += exp(-pow((angle - 1.03) / 0.05, 2.0)) * (0.5 + fine0);
      ejecta += exp(-since / 0.7) * (1.0 - smoothstep(1.0, 3.2, angle)) * smoothstep(0.9, 1.15, angle) * spoke * smoothstep(wave + 0.1, wave - 0.1, angle);
      float melt = (1.0 - smoothstep(0.55, 1.0, angle)) * heat;
      float melted = pow(0.25 + 1.3 * fbm(dir * 16.0 - since * 0.8), 1.0 + since * 9.0); // a whole sheet of melt at first, then glowing cracks in a dark skin
      flashGlow += lava(3600.0) * melt * melted * 1.5 + lava(5200.0) * ring * heat * 1.3 * spoke;
      flashGlow += vec3(2.4, 1.65, 1.0) * exp(-since / 0.03) * exp(-angle * angle * 7.0);
    }
    scar = clamp(scar, 0.0, 1.0);
    float relief = 1.0 - scar;
    // Where the stand-in ground shows, so does its relief.
    float young = smoothstep(1.4, 3.0, stage);
    float standIn = max(mare, scar) * (1.0 - bowl);
    float farEast = (heightKm(farUv + vec2(texel.x, 0.0)) - heightKm(farUv - vec2(texel.x, 0.0))) / (2.0 * texel.x * 6.28318 * max(cos(lat), 0.05) * ${MOON_RADIUS_KM.toFixed(1)});
    float farNorth = (heightKm(farUv + vec2(0.0, texel.y)) - heightKm(farUv - vec2(0.0, texel.y))) / (2.0 * texel.y * 3.14159 * ${MOON_RADIUS_KM.toFixed(1)});
    dEast = young * mix(dEast * relief, farEast, standIn * (1.0 - smoothstep(${MOON_STAGES.floodStart.toFixed(1)}, ${MOON_STAGES.floodEnd.toFixed(1)}, stage)));
    dNorth = young * mix(dNorth * relief, farNorth, standIn * (1.0 - smoothstep(${MOON_STAGES.floodStart.toFixed(1)}, ${MOON_STAGES.floodEnd.toFixed(1)}, stage)));
    vec3 normal = normalize(dir - (east * dEast + north * dNorth) * reliefScale);

    // Magma ocean, then a crust of light feldspar rafts that close over it.
    float cover = smoothstep(0.1, 2.0, stage);
    float drift = stage * 0.22;
    float rafts = fbm(dir * 5.0 + drift) * 0.62 + fbm(dir * 17.0 - drift) * 0.38;
    float threshold = mix(0.8, 0.14, cover);
    float crust = smoothstep(threshold, threshold + 0.025, rafts);
    float cells = fbm(dir * 3.4 - drift * 1.4), fine = fbm(dir * 11.0 + drift);
    vec3 magma = lava(mix(2900.0, 2200.0, cover)) * (0.2 + 1.25 * smoothstep(0.3, 0.72, cells)) * (0.35 + 1.5 * smoothstep(0.3, 0.72, fine));
    float edge = crust * (1.0 - crust) * 4.0;

    // Flooding: lava reaches the lowest ground first, in pulses, and cools from red to basalt.
    float flood = clamp((stage - ${MOON_STAGES.floodStart.toFixed(1)}) / ${(MOON_STAGES.floodEnd - MOON_STAGES.floodStart).toFixed(1)}, 0.0, 1.0);
    float level = mix(-6.5, -0.2, flood) + 0.28 * sin(flood * 22.0);
    float filled = mare * smoothstep(0.1, -0.1, km - level - (fbm(dir * 40.0) - 0.5) * 0.9);
    float front = mare * (1.0 - smoothstep(0.0, 0.55, abs(km - level)));
    float settle = smoothstep(${MOON_STAGES.floodEnd.toFixed(1)}, ${MOON_STAGES.today.toFixed(1)}, stage);
    // Only the maria are stood in for: today's highlands are measured. Their craters arrive as the bombardment does.
    vec3 ground = mix(highland, today, 1.0 - mare);
    ground = mix(highland, ground, smoothstep(1.4, 3.6, stage));
    ground = mix(ground, highland, scar * 0.7);
    ground = mix(ground, highland * vec3(0.4, 0.375, 0.36), bowl * (1.0 - filled));
    ground = mix(ground, today, filled);
    ground += highland * (ejecta * 0.6 + rim * 0.3 * (1.0 - filled));
    ground = mix(ground, today, settle);

    float light = max(dot(moonToWorld * normal, sun), 0.0);
    vec3 lit = ground * (0.015 + 1.15 * light);
    float veins = smoothstep(0.03, 0.0, abs(fine - 0.5)) * (1.0 - smoothstep(1.2, 2.3, stage)) * crust;
    vec3 color = mix(magma, lit, crust) + lava(2600.0) * (edge * (1.0 - cover * 0.8) + veins * 0.5);
    float cooling = front * flood * (1.0 - settle);
    color = mix(color, lava(2900.0) * (0.45 + 1.0 * fine), clamp(cooling * smoothstep(0.0, 0.03, flood) * 1.4, 0.0, 1.0)) + flashGlow;
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Sparks of the impact curtain: ballistic, leaving from the rim's inside at the moment of each strike. */
const SPARK_VERTEX = /* glsl */`
  in vec3 seed;
  uniform float since, angularRadius, pixelScale;
  uniform vec3 centre;
  out float vLife;
  void main() {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vLife = 0.0;
    float life = since / (0.12 + 0.3 * seed.y);
    if (since <= 0.0 || life >= 1.0) return;
    vec3 east = normalize(cross(vec3(0.03, 1.0, 0.0), centre)), north = cross(centre, east);
    float azimuth = seed.x * 6.28318;
    vec3 out_ = east * cos(azimuth) + north * sin(azimuth);
    float reach = angularRadius * (0.2 + 2.8 * seed.y * seed.y) * life;
    float rise = (0.05 + 0.5 * seed.z * seed.y) * angularRadius * 4.0 * life * (1.0 - life);
    vec3 p = normalize(centre * cos(reach) + out_ * sin(reach)) * (1.0 + rise);
    vLife = 1.0 - life;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((0.006 + 0.012 * seed.z) * pixelScale / max(-view.z, 1e-3), 1.0, 12.0);
  }`

const SPARK_FRAGMENT = /* glsl */`
  precision highp float;
  in float vLife;
  ${LAVA}
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    if (d > 1.0 || vLife <= 0.0) discard;
    gl_FragColor = vec4(lava(mix(2000.0, 9000.0, vLife * vLife)) * (1.0 - d) * (1.0 - d) * 1.4, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** The young Moon from magma to today's face, on the real LRO colours and LOLA heights. Shared by the app and the films.
 * Basin positions are real; the look of the crust, the flash and the sparks are illustration. */
export async function createMoonHistory({ baseUrl, colourFile = 'moons/luna-8k.webp', sparks = 5000 }: { baseUrl: string; colourFile?: string; sparks?: number }): Promise<MoonHistory> {
  const loader = new THREE.TextureLoader()
  const load = (file: string, colour = false): Promise<THREE.Texture> => loader.loadAsync(`${baseUrl}textures/${file}`).then(t => {
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t
  })
  const [colourMap, heightMap, mareMap] = await Promise.all([load(colourFile, true), load('moons/luna-height.webp'), load('moons/luna-mare.webp')])
  const moonToWorld = new THREE.Matrix3()
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: {
    colourMap: { value: colourMap }, heightMap: { value: heightMap }, mareMap: { value: mareMap }, stage: { value: 0 }, heightMin: { value: -10 }, heightMax: { value: 11 }, reliefScale: { value: 4 },
    sun: { value: new THREE.Vector3(0.6, 0.2, 0.8).normalize() }, moonToWorld: { value: moonToWorld },
    basinDir: { value: MOON_BASINS.map(b => direction(b.lat, b.lon)) }, basinRadius: { value: MOON_BASINS.map(b => b.diameter / 2 / MOON_RADIUS_KM) }, basinAt: { value: MOON_BASINS.map(b => b.at) },
  } })
  const object = new THREE.Group()
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), material)
  sphere.rotation.y = -Math.PI / 2 // the map's centre, longitude 0, faces +z
  object.add(sphere)

  const seeds = new Float32Array(sparks * 3)
  for (let i = 0; i < sparks * 3; i++) seeds[i] = Math.abs(Math.sin((i + 1) * 12.9898) * 43758.5453) % 1 // fixed, so renders repeat
  const sparkGeometry = new THREE.BufferGeometry()
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparks * 3), 3)); sparkGeometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 3))
  const sparkMaterial = new THREE.ShaderMaterial({ vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { since: { value: -1 }, angularRadius: { value: 0.3 }, centre: { value: new THREE.Vector3(0, 0, 1) }, pixelScale: { value: 1000 } } })
  const sparkPoints = new THREE.Points(sparkGeometry, sparkMaterial); sparkPoints.frustumCulled = false; object.add(sparkPoints)

  // The impactor: a dark rock on a falling line, sized from the estimate for Imbrium (Brown University, 2016).
  const rockGeometry = new THREE.IcosahedronGeometry(1, 16)
  const positions = rockGeometry.getAttribute('position')
  for (let i = 0; i < positions.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(positions, i)
    p.multiplyScalar(0.8 + 0.3 * Math.abs(Math.sin(p.x * 5.3) * Math.cos(p.y * 4.1 + p.z * 3.7)))
    positions.setXYZ(i, p.x, p.y, p.z)
  }
  rockGeometry.computeVertexNormals()
  const rock = new THREE.Mesh(rockGeometry, new THREE.ShaderMaterial({ vertexShader: `out vec3 vN; void main() { vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `precision highp float; in vec3 vN; uniform vec3 sun; void main() { gl_FragColor = vec4(vec3(0.14, 0.12, 0.105) * (0.03 + max(dot(normalize(vN), sun), 0.0)), 1.0); #include <tonemapping_fragment>
#include <colorspace_fragment>
}`, uniforms: { sun: material.uniforms.sun } }))
  rock.visible = false; object.add(rock)

  const sun = material.uniforms.sun.value as THREE.Vector3
  const setStage = (stage: number): void => {
    material.uniforms.stage.value = stage
    sphere.updateWorldMatrix(true, false); moonToWorld.setFromMatrix4(object.matrixWorld)
    let next: Basin | undefined, last: Basin | undefined
    for (const b of MOON_BASINS) { if (b.at <= stage) last = b; else if (!next) next = b }
    const u = sparkMaterial.uniforms
    if (last) { u.since.value = stage - last.at; u.centre.value.copy(direction(last.lat, last.lon)); u.angularRadius.value = last.diameter / 2 / MOON_RADIUS_KM } else u.since.value = -1
    // Falls during the last 0.22 of the clock before a strike, from far along the line towards a low approach.
    const falling = next && next.at - stage < 0.22 ? next : undefined
    rock.visible = !!falling
    if (falling) {
      const centre = direction(falling.lat, falling.lon), side = new THREE.Vector3().crossVectors(centre, new THREE.Vector3(0.2, 1, 0.1)).normalize()
      const line = centre.clone().multiplyScalar(0.72).addScaledVector(side, 0.7).normalize()
      const f = (falling.at - stage) / 0.22
      rock.position.copy(centre).addScaledVector(line, f * 2.6)
      rock.scale.setScalar(falling.diameter * 0.104 / MOON_RADIUS_KM) // radius: about 250 km across for Imbrium, the others in proportion
      rock.rotation.set(stage * 9, stage * 7, 0)
    }
  }
  setStage(0)
  return {
    object, setStage,
    setSun: d => { sun.copy(d).normalize() },
    basinDirection: name => direction(MOON_BASINS.find(b => b.name === name)!.lat, MOON_BASINS.find(b => b.name === name)!.lon),
    dispose() { for (const g of [sphere.geometry, sparkGeometry, rockGeometry]) g.dispose(); material.dispose(); sparkMaterial.dispose(); (rock.material as THREE.Material).dispose(); colourMap.dispose(); heightMap.dispose(); mareMap.dispose() },
  }
}
