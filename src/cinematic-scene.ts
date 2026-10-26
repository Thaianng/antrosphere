import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createCinematicGrade } from './graphics-grade'
import type { GraphicsProfile } from './graphics-quality'
import { IMPACT_CONTACT, type ImpactFrame } from './cinematic-impact'
import * as S from './cinematic-shaders'
import { PHYSICAL_BODIES } from './body-physics'
import type { Encounter } from './impact-physics'
import { siteBasis, type ImpactSurface } from './impact-site'
import { sampleLabContact } from './impact-contact'
import { calculateOutcome, type ImpactOutcome } from './impact-outcome'
import { impactDisplay } from './impact-display'
import { createProjectileGeometry, projectileContactVertex } from './projectile-shape'
import { createImpactSitePicker } from './impact-site-picker'

export type ImpactPalette = 'molten' | 'ocean' | 'ice'
export type ImpactScene = ReturnType<typeof createImpactScene>
const PALETTES: Record<ImpactPalette, number> = { molten: 0, ocean: 1, ice: 2 }
const CLASSIC_DIRECTION = new THREE.Vector3(.77, -.24, .59).normalize()

/** One renderer, one render loop; every resource belongs to this scene's lifetime. */
export function createImpactScene(renderer: THREE.WebGLRenderer, interaction: HTMLElement, graphics: GraphicsProfile) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 0.1, 180)
  let encounter: Encounter | null = null, physicalScale = true
  const controls = new OrbitControls(camera, interaction)
  controls.enableDamping = true; controls.dampingFactor = 0.075; controls.enablePan = false
  controls.minDistance = 6.2; controls.maxDistance = 80; controls.rotateSpeed = 0.45
  controls.zoomSpeed = 0.8
  const reset = (): void => {
    let distance = innerWidth < 600 ? Math.max(20, 12 / (innerWidth / innerHeight)) : 15.4
    controls.target.set(0.1, 0, 0)
    if (encounter) {
      const box = new THREE.Box3().setFromCenterAndSize(primaryPosition, new THREE.Vector3(5.8, 5.8, 5.8))
      const point = new THREE.Vector3()
      for (let i = 0; i < pathGeometry.drawRange.count; i++) box.expandByPoint(point.fromArray(pathPositions, i * 3))
      const size = box.getSize(new THREE.Vector3()), halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      box.getCenter(controls.target)
      const availableWidth = innerWidth > 820 ? .65 : .9, availableHeight = innerWidth < 600 ? .4 : .7
      distance = Math.max(18, Math.max(size.x / (halfFov * innerWidth / innerHeight * availableWidth), size.y / (halfFov * availableHeight)) * .58 + size.z * .5)
    }
    if (encounter) camera.setViewOffset(innerWidth, innerHeight, innerWidth > 820 ? innerWidth * .14 : innerHeight < 560 ? innerWidth * .18 : 0, innerWidth > 820 || innerHeight < 560 ? 0 : innerHeight * .13, innerWidth, innerHeight)
    else camera.clearViewOffset()
    camera.position.set(.8, 1.1, distance)
    if (encounter) camera.position.add(controls.target)
    controls.update(); controls.saveState()
  }
  reset()
  const direction = CLASSIC_DIRECTION.clone()
  const primaryPosition = new THREE.Vector3(-1.25, 0.25, -0.45)
  const impactPosition = primaryPosition.clone().addScaledVector(direction, 2.72)
  const tangent = new THREE.Vector3().crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize()
  const bitangent = new THREE.Vector3().crossVectors(direction, tangent).normalize()
  const approachTangent = tangent.clone(), projectilePosition = new THREE.Vector3(), effectOrigin = new THREE.Vector3(), wakeDirection = new THREE.Vector3()
  const projectileHit = direction.clone().negate(), fragmentRotation = new THREE.Quaternion()
  const heat = { value: 0 }, fracture = { value: 0 }, impactLight = { value: 0 }, palette = { value: 0 }
  const projectileHeat = { value: 0 }, projectileRelief = { value: 1 }, projectilePalette = { value: 0 }, effectHeat = { value: 0 }
  const useReference = { value: 0 }, reliefAmount = { value: 1 }
  const fragmentSpread = { value: 0 }, projectileMaterial = { value: 0 }, vapor = { value: 0 }
  const scarKind = { value: 0 }, scarGrowth = { value: 0 }, scarRadius = { value: .08 }, scarAge = { value: 0 }, scarHeat = { value: 0 }, scarStretch = { value: 1 }
  let siteSurface: ImpactSurface = 'rock', contact = sampleLabContact(0)
  const contactVertex = new THREE.Vector3()
  let displayModel: ReturnType<typeof impactDisplay> | null = null
  let outcome: ImpactOutcome | null = null, projectileShape: ReturnType<typeof createProjectileGeometry> | null = null, shapeKey = ''
  let pickHandler: ((latitude: number, longitude: number) => void) | null = null
  const resources: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(resource: T): T => { resources.push(resource); return resource }
  let texturesVersion = 0
  const sitePicker = keep(createImpactSitePicker(interaction, camera, primaryPosition, 2.8, {
    enabled: () => encounter !== null,
    onPick: (latitude, longitude) => pickHandler?.(latitude, longitude),
    onMask: () => { texturesVersion++; if (encounter) { siteSurface = sitePicker.surface(encounter.input); outcome = calculateOutcome(encounter, siteSurface) } },
  }))
  const textureLoader = new THREE.TextureLoader()
  const surfaceMap = keep(textureLoader.load('/textures/2k_moon.webp', () => { texturesVersion++ }))
  const oceanMap = keep(textureLoader.load('/textures/earth/06.webp', () => { texturesVersion++ }))
  surfaceMap.colorSpace = oceanMap.colorSpace = THREE.SRGBColorSpace
  surfaceMap.anisotropy = oceanMap.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const referenceMap: THREE.IUniform<THREE.Texture> = { value: surfaceMap }
  const targetMaps = new Map<string, THREE.Texture>()
  let randomSeed = 87291
  const random = (): number => { randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0; return randomSeed / 4294967296 }
  const noiseBytes = new Uint8Array(64 ** 3)
  for (let i = 0; i < noiseBytes.length; i++) noiseBytes[i] = Math.floor(random() * 256)
  const noiseMap = keep(new THREE.Data3DTexture(noiseBytes, 64, 64, 64))
  noiseMap.format = THREE.RedFormat; noiseMap.minFilter = noiseMap.magFilter = THREE.LinearFilter
  noiseMap.wrapS = noiseMap.wrapT = noiseMap.wrapR = THREE.RepeatWrapping; noiseMap.unpackAlignment = 1; noiseMap.needsUpdate = true
  const unit = (): THREE.Vector3 => { const y = random() * 2 - 1, angle = random() * Math.PI * 2; return new THREE.Vector3(Math.sqrt(1 - y * y) * Math.cos(angle), y, Math.sqrt(1 - y * y) * Math.sin(angle)) }
  const craters = (): THREE.Vector4[] => Array.from({ length: 28 }, () => {
    const p = unit(); return new THREE.Vector4(p.x, p.y, p.z, 0.035 + random() ** 2 * 0.22)
  })
  const segments = graphics.debrisCount > 500 ? 192 : graphics.debrisCount > 200 ? 144 : 96
  const sphere = keep(new THREE.SphereGeometry(1, segments, segments / 2))
  let labSphere: THREE.SphereGeometry | null = null
  const bodies: { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; shell: THREE.Mesh; radius: number }[] = []
  for (let i = 0; i < 2; i++) {
    const radius = i === 0 ? 2.8 : 1.38
    const material = keep(new THREE.ShaderMaterial({ vertexShader: S.PLANET_VERTEX, fragmentShader: S.PLANET_FRAGMENT,
      uniforms: { seed: { value: 7.1 + i * 19.3 }, bodyIndex: { value: i }, craters: { value: craters() }, heat: i === 0 ? heat : projectileHeat, fracture, palette: i === 0 ? palette : projectilePalette, reliefAmount: i === 0 ? reliefAmount : projectileRelief,
        useReference: i === 0 ? useReference : { value: 0 }, referenceMap, surfaceMap: { value: surfaceMap }, oceanMap: { value: oceanMap }, noiseMap: { value: noiseMap },
        hitDirection: { value: i === 0 ? direction : projectileHit }, impactPosition: { value: impactPosition }, impactLight,
        fragmentSpread: i === 0 ? { value: 0 } : fragmentSpread, projectileMaterial: i === 0 ? { value: 0 } : projectileMaterial, scarKind: i === 0 ? scarKind : { value: 0 }, scarGrowth,
        scarRadius, scarAge, scarHeat, scarStretch, scarTangent: { value: approachTangent } } }))
    const mesh = new THREE.Mesh(sphere, material)
    mesh.position.copy(primaryPosition); mesh.scale.setScalar(radius); scene.add(mesh)
    const shellMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.ATMOSPHERE_VERTEX, fragmentShader: S.ATMOSPHERE_FRAGMENT,
      uniforms: { palette, heat }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
    const shell = new THREE.Mesh(sphere, shellMaterial); shell.scale.setScalar(1.018); mesh.add(shell)
    if (i === 1) {
      const coreMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.ATMOSPHERE_VERTEX, fragmentShader: S.CORE_FRAGMENT, uniforms: { heat: projectileHeat, noiseMap: { value: noiseMap } } }))
      const core = new THREE.Mesh(sphere, coreMaterial); core.scale.setScalar(.84); mesh.add(core)
    }
    bodies.push({ mesh, shell, radius })
  }
  const rockGeometry = keep(new THREE.IcosahedronGeometry(1, 1))
  const rockPositions = rockGeometry.getAttribute('position')
  for (let i = 0; i < rockPositions.count; i++) {
    const x = rockPositions.getX(i), y = rockPositions.getY(i), z = rockPositions.getZ(i)
    const relief = 1 + Math.sin(x * 12.1 + y * 7.7 + z * 3.4) * 0.22
    rockPositions.setXYZ(i, x * relief, y * relief * 0.8, z * relief)
  }
  rockGeometry.computeVertexNormals()
  const rockMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.DEBRIS_VERTEX, fragmentShader: S.DEBRIS_FRAGMENT,
    uniforms: { impactPosition: { value: impactPosition }, heat: effectHeat, noiseMap: { value: noiseMap } } }))
  const rocks = keep(new THREE.InstancedMesh(rockGeometry, rockMaterial, graphics.debrisCount))
  rocks.frustumCulled = false; scene.add(rocks)
  const fragments = Array.from({ length: graphics.debrisCount }, (_, i) => {
    const angle = random() * Math.PI * 2, spread = 0.35 + random() * 1.65
    return { direction: direction.clone().multiplyScalar(0.4 + random()).addScaledVector(tangent, Math.cos(angle) * spread).addScaledVector(bitangent, Math.sin(angle) * spread).normalize(),
      speed: i < 16 ? .3 + random() * .3 : 0.07 + random() * 0.23, size: i < 3 ? .32 + random() * .2 : i < 16 ? .13 + random() * .18 : 0.018 + random() ** 3 * 0.09,
      spin: random() * 5, delay: random() * 4, stretch: 0.5 + random() * 0.9 }
  })
  const makeParticles = (count: number, smoke: boolean) => {
    const positions = new Float32Array(count * 3), sizes = new Float32Array(count), warmth = new Float32Array(count)
    for (let i = 0; i < count; i++) { sizes[i] = smoke ? 0.6 + random() * 1.2 : 0.012 + random() * 0.055; warmth[i] = random() }
    const geometry = keep(new THREE.BufferGeometry())
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1)); geometry.setAttribute('warmth', new THREE.BufferAttribute(warmth, 1))
    const material = keep(new THREE.ShaderMaterial({ vertexShader: S.PARTICLE_VERTEX, fragmentShader: S.PARTICLE_FRAGMENT,
      uniforms: { opacity: { value: 0 }, heat: effectHeat, vapor, smoke: { value: smoke }, pixelScale: { value: 100 } },
      transparent: true, depthWrite: false, blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending }))
    const points = new THREE.Points(geometry, material); points.frustumCulled = false; points.renderOrder = smoke ? 2 : 3; scene.add(points)
    const seeds = Array.from({ length: count }, () => ({ angle: random() * Math.PI * 2, speed: 0.03 + random() * 0.3, spread: random(), delay: random() * 6 }))
    return { positions, geometry, material, seeds }
  }
  const sparks = makeParticles(graphics.debrisCount * 4, false), smoke = makeParticles(Math.round(graphics.debrisCount * 0.65), true)
  const glowMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.QUAD_VERTEX, fragmentShader: S.GLOW_FRAGMENT, uniforms: { heat: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  const glow = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 4.2)), glowMaterial)
  glow.position.copy(impactPosition); glow.renderOrder = 1; scene.add(glow)
  const contactMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.CONTACT_VERTEX, fragmentShader: S.CONTACT_FRAGMENT,
    uniforms: { strength: { value: 0 }, age: { value: 0 }, vapor, noiseMap: { value: noiseMap } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))
  const contactCloud = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 48, 24)), contactMaterial)
  contactCloud.visible = false; contactCloud.renderOrder = 1; scene.add(contactCloud)
  const ringColor = new THREE.Color(1.7, .55, .1)
  const ringMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.QUAD_VERTEX, fragmentShader: `uniform float opacity;uniform vec3 ringColor;varying vec2 vUv;void main(){float r=length(vUv-.5)*2.;float a=exp(-pow((r-.74)*37.,2.));gl_FragColor=vec4(ringColor,a*opacity);}`,
    uniforms: { opacity: { value: 0 }, ringColor: { value: ringColor } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }))
  const ring = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1)), ringMaterial)
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction); ring.position.copy(impactPosition); scene.add(ring)
  const aimMaterial = keep(new THREE.ShaderMaterial({ vertexShader: S.QUAD_VERTEX, fragmentShader: S.TARGET_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  const aim = new THREE.Mesh(keep(new THREE.PlaneGeometry(.36, .36)), aimMaterial); aim.visible = false; scene.add(aim)
  const pathGeometry = keep(new THREE.BufferGeometry()), pathPositions = new Float32Array(12000 * 3)
  pathGeometry.setAttribute('position', new THREE.BufferAttribute(pathPositions, 3)); pathGeometry.setDrawRange(0, 0)
  const pathMaterial = keep(new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.18,.72,.9,.65);}', transparent: true, depthWrite: false }))
  const path = new THREE.Line(pathGeometry, pathMaterial); path.frustumCulled = false; path.visible = false; scene.add(path)
  const starsGeometry = keep(new THREE.BufferGeometry()), starPositions = new Float32Array(1400 * 3)
  for (let i = 0; i < starPositions.length; i += 3) { const p = unit().multiplyScalar(65); starPositions.set([p.x, p.y, p.z], i) }
  starsGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
  scene.add(new THREE.Points(starsGeometry, keep(new THREE.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=1.15;}',
    fragmentShader: 'void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.45,.55,.7,(1.-smoothstep(.1,.5,d))*.65);}',
    transparent: true, depthWrite: false, depthTest: false,
  }))))
  const composer = keep(new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: graphics.samples })))
  const bloom = keep(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.35, 1.15))
  const grade = keep(createCinematicGrade()), output = keep(new OutputPass())
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(grade); composer.addPass(output)
  let width = 0, height = 0, frames = 0, disposed = false, particlePixelScale = 100
  let lastSeconds = NaN, lastPalette = -1, lastTextures = -1, renderedWidth = 0, renderedHeight = 0
  const lastCamera = new THREE.Vector3(), lastQuaternion = new THREE.Quaternion()
  const dummy = new THREE.Object3D(), position = new THREE.Vector3(), fragmentDirection = new THREE.Vector3()
  const shaderErrors: string[] = []
  const previousShaderError = renderer.debug.onShaderError
  const dispose = (): void => { if (disposed) return; disposed = true; projectileShape?.geometry.dispose(); controls.dispose(); resources.reverse().forEach(r => r.dispose()); scene.clear() }
  const render = (frame: ImpactFrame, dt: number): void => {
    if (disposed) throw new Error('Cannot render a disposed impact scene.')
    if (document.hidden) return
    const w = innerWidth, h = innerHeight
    if (width !== w || height !== h) {
      width = w; height = h; camera.aspect = w / h; camera.updateProjectionMatrix()
      if (encounter) camera.setViewOffset(w, h, w > 820 ? w * .14 : h < 560 ? w * .18 : 0, w > 820 || h < 560 ? 0 : h * .13, w, h)
      else camera.clearViewOffset()
      const pixelRatio = Math.min(renderer.getPixelRatio(), Math.sqrt(graphics.impactPixels / (w * h)))
      composer.setPixelRatio(pixelRatio)
      composer.setSize(w, h)
      particlePixelScale = h * pixelRatio * .8
      // Resizing the phone/address bar must preserve the observer position.
    }
    controls.update(dt); frames++
    if (encounter && camera.position.distanceTo(primaryPosition) < 2.8 + Math.max(.00001, (displayModel?.footprint ?? .18) * .15)) {
      position.copy(camera.position).sub(primaryPosition)
      if (position.lengthSq() < 1e-8) position.copy(direction)
      camera.position.copy(primaryPosition).addScaledVector(position.normalize(), 2.8 + Math.max(.00001, (displayModel?.footprint ?? .18) * .15))
      camera.lookAt(controls.target)
    }
    // A paused, settled scene needs no repeated GPU work; uploads, orbit and seeking invalidate it.
    if (lastSeconds === frame.seconds && lastPalette === palette.value && lastTextures === texturesVersion
      && renderedWidth === w && renderedHeight === h && lastCamera.distanceToSquared(camera.position) < 1e-12
      && lastQuaternion.angleTo(camera.quaternion) < 1e-7) return
    const physical = encounter ? PHYSICAL_BODIES[encounter.input.target] : null
    if (encounter && physical) {
      const altitude = outcome && outcome.regime !== 'crater' && outcome.regime !== 'water-impact' ? Math.max(0, outcome.eventAltitudeKm) * 2.8 / physical.radiusKm : 0
      impactPosition.copy(primaryPosition).addScaledVector(direction, 2.8 + altitude)
      glow.position.copy(impactPosition); ring.position.copy(impactPosition)
    }
    displayModel = encounter && outcome && projectileShape ? impactDisplay(encounter, outcome, projectileShape.support, physicalScale) : null
    contact = sampleLabContact(frame.seconds, outcome ?? undefined)
    rocks.visible = !encounter || contact.rockEjecta && contact.active
    const effectScale = displayModel?.effectScale ?? 1
    const hasAftermath = !encounter || outcome?.regime !== 'outside-model' && outcome?.regime !== 'low-speed'
    const contactHeat = hasAftermath ? encounter ? contact.heat : frame.heat : 0
    const contactFlash = hasAftermath ? encounter ? contact.flash : frame.flash : 0
    heat.value = encounter ? 0 : contactHeat; fracture.value = encounter ? 0 : frame.fracture
    effectHeat.value = projectileHeat.value = contactHeat
    impactLight.value = (contactHeat * .8 + contactFlash * (encounter ? 1.5 : .7)) * (encounter ? effectScale : 1)
    fragmentSpread.value = encounter ? contact.breakup * 1.4 : frame.fracture * .45
    scarKind.value = encounter && outcome?.regime !== 'outside-model' && outcome?.regime !== 'low-speed' && outcome?.regime !== 'airburst' ? siteSurface === 'rock' ? outcome?.transientCraterKm ? 1 : 0 : siteSurface === 'atmosphere' ? 2 : 3 : 0
    scarGrowth.value = encounter && scarKind.value > 0 ? contact.growth : 0; scarHeat.value = encounter ? contactHeat * Math.exp(-contact.age / 9) : 0; scarAge.value = outcome ? contact.age / Math.max(.001, outcome.formationSeconds) * 8 : contact.age
    scarRadius.value = displayModel ? (displayModel.craterRadius || displayModel.disturbanceRadius) / 2.8 : .04 + effectScale * .3
    scarStretch.value = encounter ? 1 + Math.max(0, (15 - encounter.input.angleDeg) / 10) * .9 : 1
    vapor.value = encounter ? siteSurface === 'water' ? 1 : siteSurface === 'atmosphere' ? .85 : 0 : 0
    if (displayModel) { aim.scale.setScalar(Math.max(.0001, displayModel.effectScale * 12)); aim.position.copy(impactPosition).addScaledVector(direction, displayModel.footprint * .01) }
    aim.visible = !!encounter && frame.seconds < IMPACT_CONTACT
    path.visible = !!encounter && frame.seconds < IMPACT_CONTACT + .1
    ringColor.setRGB(siteSurface === 'water' && encounter ? .18 : 1.7, siteSurface === 'water' && encounter ? .9 : .55, siteSurface === 'water' && encounter ? 1.5 : .1)
    sparks.material.uniforms.pixelScale.value = smoke.material.uniforms.pixelScale.value = particlePixelScale * (encounter ? effectScale : 1)
    if (encounter && physical) {
      const point = contact.vacuumPoint ?? contact.point!, unitScale = 2.8 / physical.radiusKm
      const rotation = outcome!.eventRotation, cosine = Math.cos(rotation), sine = Math.sin(rotation)
      const x = point.x * cosine + point.y * sine, y = -point.x * sine + point.y * cosine
      projectilePosition.copy(primaryPosition).addScaledVector(direction, x * unitScale).addScaledVector(approachTangent, y * unitScale)
      const vx = point.vx * cosine + point.vy * sine, vy = -point.vx * sine + point.vy * cosine
      wakeDirection.copy(direction).multiplyScalar(-vx).addScaledVector(approachTangent, -vy).normalize()
      const radius = displayModel!.radius * Math.cbrt(contact.massFraction)
      bodies[1].mesh.position.copy(projectilePosition)
      if (siteSurface !== 'atmosphere') bodies[1].mesh.position.addScaledVector(direction, -encounter.summary.projectileRadiusKm * unitScale * Math.cbrt(contact.massFraction)).addScaledVector(contactVertex, -radius)
      if (contact.active && (outcome!.regime === 'crater' || outcome!.regime === 'water-impact')) {
        const stopDistance = outcome!.entry.final.speedKmS * outcome!.shockSeconds * contact.penetration * unitScale
        bodies[1].mesh.position.addScaledVector(wakeDirection, -stopDistance)
      }
      bodies[1].mesh.scale.setScalar(radius)
      bodies[1].mesh.visible = true
    } else {
      bodies[1].mesh.visible = true
      bodies[1].mesh.position.copy(primaryPosition).addScaledVector(direction, frame.separation)
      bodies[1].mesh.scale.setScalar(bodies[1].radius)
    }
    const elapsed = encounter ? contact.age : Math.max(0, frame.seconds - IMPACT_CONTACT)
    effectOrigin.copy(encounter && !contact.active ? bodies[1].mesh.position : impactPosition)
    contactCloud.visible = !!encounter && hasAftermath && contact.active && contact.flash > .05
    if (displayModel) {
      contactCloud.position.copy(impactPosition).addScaledVector(direction, displayModel.footprint * .12)
      const progress = contact.penetration || Math.min(1, elapsed / Math.max(.001, outcome?.shockSeconds ?? 1))
      contactCloud.scale.setScalar(Math.max(displayModel.footprint, displayModel.effectScale * .45) * (.35 + 1.5 * progress))
      contactMaterial.uniforms.strength.value = contactFlash * .85
      contactMaterial.uniforms.age.value = outcome ? elapsed / outcome.shockSeconds : elapsed
      glow.position.copy(impactPosition).addScaledVector(direction, displayModel.footprint * .3)
    }
    // Ejecta velocities scale with sqrt(g D). Use the same local length exaggeration and excavation clock.
    const craterDiameterM = (outcome?.transientCraterKm ?? 0) * 1000
    const localLengthScale = craterDiameterM > 0 ? scarRadius.value * 2.8 / (craterDiameterM / 2) : 0
    const displayGravity = encounter ? encounter.summary.gravityMS2 * localLengthScale : 0
    const ejectaSpeedScale = encounter ? Math.sqrt(encounter.summary.gravityMS2 * craterDiameterM) * localLengthScale : 1
    for (let i = 0; i < fragments.length; i++) {
      const fragment = fragments[i]
      const age = Math.max(0, elapsed - fragment.delay * (encounter ? (outcome?.formationSeconds ?? 1) / 24 : 1))
      fragmentDirection.copy(fragment.direction).applyQuaternion(fragmentRotation)
      position.copy(impactPosition).addScaledVector(fragmentDirection, age * fragment.speed * (encounter ? ejectaSpeedScale : effectScale))
      if (encounter) position.addScaledVector(direction, -.5 * displayGravity * age * age)
      position.addScaledVector(tangent, Math.sin(age * 0.11 + fragment.spin) * age * 0.018 * effectScale)
      if (encounter) position.addScaledVector(approachTangent, age * .12 * Math.cos(encounter.input.angleDeg * Math.PI / 180) * effectScale)
      dummy.position.copy(position); dummy.rotation.set(age * .04 + fragment.spin, age * .08, fragment.spin)
      const airborne = !encounter || age < 2 * fragmentDirection.dot(direction) * fragment.speed * (encounter ? ejectaSpeedScale : effectScale) / Math.max(1e-9, displayGravity)
      const size = age > 0 && airborne && rocks.visible ? fragment.size * (encounter ? Math.min(1, age / Math.max(.001, outcome!.shockSeconds)) : Math.min(1, age / 2)) * effectScale : 0
      dummy.scale.set(size, size * fragment.stretch, size * .8); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix)
    }
    rocks.instanceMatrix.needsUpdate = true
    for (const particles of [sparks, smoke]) {
      const smoky = particles === smoke
      for (let i = 0; i < particles.seeds.length; i++) {
        const seed = particles.seeds[i], age = Math.max(0, elapsed - seed.delay * (encounter ? outcome!.shockSeconds * .1 : 1))
        if (encounter) {
          const ambient = outcome!.atmosphere?.[0] ?? 2700
          const energy = contact.depositedEnergyJ + contact.targetEnergyJ
          // Sedov-type dimensional expansion is a plume illustration, not a stratified fluid solution.
          const blastM = (Math.max(0, energy) / ambient) ** .2 * Math.max(0, age) ** .4
          const enlargement = physicalScale ? 1 : displayModel!.radius / (encounter.summary.projectileRadiusKm * displayModel!.unitScale)
          const distance = contact.active ? Math.min(blastM / 1000 * displayModel!.unitScale * enlargement, effectScale * 30) * seed.speed : effectScale * seed.spread * 6
          position.copy(effectOrigin).addScaledVector(contact.active ? direction : wakeDirection, distance * (smoky ? 1.8 : .7))
            .addScaledVector(tangent, Math.cos(seed.angle + age * .01) * distance * seed.spread)
            .addScaledVector(bitangent, Math.sin(seed.angle + age * .01) * distance * seed.spread)
        } else {
          const distance = age * seed.speed * (smoky ? 1.3 : 1.5) * effectScale
          position.copy(impactPosition).addScaledVector(direction, distance * (0.3 + seed.spread))
            .addScaledVector(tangent, Math.cos(seed.angle + age * .018) * distance * 1.3)
            .addScaledVector(bitangent, Math.sin(seed.angle + age * .018) * distance * 1.3)
        }
        particles.positions.set([position.x, position.y, position.z], i * 3)
      }
      particles.geometry.getAttribute('position').needsUpdate = true
      particles.material.uniforms.opacity.value = encounter ? (hasAftermath ? Math.max(contact.plume, contact.active ? 0 : contact.heat) : 0) * (smoky ? .38 : .85) : frame.ejecta * (smoky ? .12 : .62) * (1 - Math.max(0, frame.seconds - 45) / 30)
    }
    glow.position.copy(effectOrigin); glow.quaternion.copy(camera.quaternion); glow.scale.setScalar(effectScale); glowMaterial.uniforms.heat.value = contactHeat * (encounter ? .08 : .045) + contactFlash * (encounter ? .8 : .22)
    ring.scale.setScalar((2 + elapsed * .65) * effectScale); ringMaterial.uniforms.opacity.value = (hasAftermath ? encounter ? contact.plume : frame.ejecta : 0) * Math.exp(-elapsed * .15) * (encounter ? .2 : .055)
    composer.render(dt)
    lastSeconds = frame.seconds; lastPalette = palette.value; lastTextures = texturesVersion
    renderedWidth = w; renderedHeight = h; lastCamera.copy(camera.position); lastQuaternion.copy(camera.quaternion)
  }
  // Force the actual material paths to link before exposing a successful dialog.
  renderer.debug.onShaderError = (gl, program, vertex, fragment): void => { shaderErrors.push(`${gl.getProgramInfoLog(program)} ${gl.getShaderInfoLog(vertex)} ${gl.getShaderInfoLog(fragment)}`) }
  contactCloud.visible = true // Compile the first-contact material before playback reaches the event.
  try { renderer.compile(scene, camera); if (shaderErrors.length) throw new Error(`Cinematic shader failed: ${shaderErrors[0]}`) }
  catch (error) { dispose(); throw error }
  finally { contactCloud.visible = false; renderer.debug.onShaderError = previousShaderError }
  return {
    render, reset, dispose,
    sample: (seconds: number) => sampleLabContact(seconds, outcome ?? undefined),
    setPhysicalScale(value: boolean): void { physicalScale = value; lastSeconds = NaN; if (encounter && outcome && projectileShape) displayModel = impactDisplay(encounter, outcome, projectileShape.support, physicalScale) },
    surface: (): ImpactSurface => siteSurface,
    outcome: (): ImpactOutcome | null => outcome,
    display: () => displayModel,
    setPickHandler(handler: (latitude: number, longitude: number) => void): void { pickHandler = handler },
    setPalette: (value: ImpactPalette): void => { palette.value = projectilePalette.value = PALETTES[value] },
    setEncounter(value: Encounter | null): void {
      const previousTarget = encounter?.input.target
      encounter = value; lastSeconds = NaN; path.visible = value !== null; useReference.value = value ? 1 : 0
      controls.minDistance = value ? .0001 : 6.2
      camera.near = value ? .000001 : .1; camera.updateProjectionMatrix()
      projectileRelief.value = value ? .08 : 1
      if (value) {
        const nextKey = `${value.input.projectileId ?? 'custom'}:${value.input.kind}`
        if (nextKey !== shapeKey) {
          projectileShape?.geometry.dispose()
          projectileShape = createProjectileGeometry(value.input.projectileId ?? 'custom', value.input.kind); shapeKey = nextKey
        }
        bodies[1].mesh.geometry = projectileShape!.geometry
        bodies[1].mesh.children.forEach(child => { child.visible = false })
        projectileMaterial.value = value.input.kind === 'comet' ? 1 : value.input.kind === 'rock' ? 2 : 3
        const body = PHYSICAL_BODIES[value.input.target]
        if (!labSphere) labSphere = keep(new THREE.SphereGeometry(1, 256, 128))
        bodies[0].mesh.geometry = labSphere
        if (!targetMaps.has(value.input.target)) {
          const map = keep(textureLoader.load(body.texture, () => { texturesVersion++ }))
          map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = surfaceMap.anisotropy; targetMaps.set(value.input.target, map)
        }
        referenceMap.value = targetMaps.get(value.input.target)!
        reliefAmount.value = 0 // A reference sphere keeps the selected contact height consistent; local scar relief is calculated separately.
        palette.value = value.input.target === 'earth' ? 1 : body.surface === 'fluid' ? 2 : 0
        projectilePalette.value = value.input.kind === 'comet' ? 2 : 0
        const basis = siteBasis(value.input.latitudeDeg, value.input.longitudeDeg, value.input.azimuthDeg)
        direction.fromArray(basis.normal); approachTangent.fromArray(basis.tangent)
        contactVertex.copy(projectileContactVertex(projectileShape!.geometry, direction))
        tangent.copy(approachTangent); bitangent.fromArray(basis.bitangent)
        projectileHit.copy(direction).negate(); fragmentRotation.setFromUnitVectors(CLASSIC_DIRECTION, direction)
        siteSurface = sitePicker.surface(value.input); outcome = calculateOutcome(value, siteSurface)
        impactPosition.copy(primaryPosition).addScaledVector(direction, 2.8)
        for (let i = 0; i < 256; i++) {
          const frame = sampleLabContact(i / 255 * IMPACT_CONTACT, outcome)
          const point = frame.vacuumPoint ?? frame.point!, scale = 2.8 / body.radiusKm
          const cosine = Math.cos(outcome.eventRotation), sine = Math.sin(outcome.eventRotation)
          position.copy(primaryPosition).addScaledVector(direction, (point.x * cosine + point.y * sine) * scale).addScaledVector(approachTangent, (-point.x * sine + point.y * cosine) * scale)
          pathPositions.set([position.x, position.y, position.z], i * 3)
        }
        pathGeometry.setDrawRange(0, 256); pathGeometry.getAttribute('position').needsUpdate = true
      } else {
        bodies[0].mesh.geometry = sphere; bodies[1].mesh.geometry = sphere
        bodies[1].mesh.children.forEach(child => { child.visible = true }); projectileMaterial.value = 0; outcome = null
        direction.copy(CLASSIC_DIRECTION); projectileHit.copy(direction).negate(); fragmentRotation.identity()
        tangent.crossVectors(direction, new THREE.Vector3(0, 1, 0)).normalize(); bitangent.crossVectors(direction, tangent).normalize(); approachTangent.copy(tangent)
        reliefAmount.value = 1; impactPosition.copy(primaryPosition).addScaledVector(direction, 2.72)
      }
      glow.position.copy(impactPosition); ring.position.copy(impactPosition)
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), direction)
      aim.position.copy(primaryPosition).addScaledVector(direction, 2.825); aim.quaternion.copy(ring.quaternion)
      if (!value || value.input.target !== previousTarget) reset()
    },
    focusProjectile(): void {
      const mesh = bodies[1].mesh
      controls.target.copy(mesh.position)
      const distance = Math.max(.0001, mesh.scale.x * (projectileShape?.support ?? 1) * 4.7)
      camera.position.copy(mesh.position).addScaledVector(direction, distance).addScaledVector(approachTangent, distance * .4)
      controls.update()
    },
    focusImpact(): void {
      const distance = physicalScale && encounter ? Math.max(.0005, (displayModel?.effectScale ?? .01) * 12) : 4.2
      controls.target.copy(impactPosition); camera.position.copy(impactPosition).addScaledVector(direction, distance).addScaledVector(approachTangent, distance * .43).addScaledVector(bitangent, distance * .19); controls.update()
    },
    orbit: (horizontal: number, vertical: number): void => {
      const offset = camera.position.clone().sub(controls.target), spherical = new THREE.Spherical().setFromVector3(offset)
      spherical.theta += horizontal; spherical.phi = THREE.MathUtils.clamp(spherical.phi + vertical, .12, Math.PI - .12)
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical)); controls.update()
    },
    state: () => {
      camera.updateMatrixWorld()
      const screen = primaryPosition.clone().project(camera)
      return { frames, renderedSeconds: lastSeconds, camera: camera.position.toArray(), palette: Object.keys(PALETTES)[palette.value], projectile: projectilePosition.toArray(),
        marker: { supportVertex: contactVertex.toArray(), position: bodies[1].mesh.position.toArray(), radius: bodies[1].mesh.scale.x, visible: bodies[1].mesh.visible },
        target: { radius: bodies[0].mesh.scale.x, visible: bodies[0].mesh.visible },
        morphology: projectileShape ? { id: encounter?.input.projectileId ?? 'custom', profile: projectileShape.profile, aspectRatio: projectileShape.aspectRatio, fragments: projectileShape.fragments, support: projectileShape.support } : null,
        effects: { rockEjecta: rocks.visible, physicalScale },
        feedback: encounter ? { visible: contactCloud.visible, strength: contactMaterial.uniforms.strength.value, radius: contactCloud.scale.x, point: impactPosition.toArray(), depthTest: contactMaterial.depthTest, display: displayModel } : null,
        contact: encounter ? { ...contact, outcome: outcome ? { regime: outcome.regime, family: outcome.family, transientCraterKm: outcome.transientCraterKm, eventAltitudeKm: outcome.eventAltitudeKm, shockSeconds: outcome.shockSeconds, formationSeconds: outcome.formationSeconds, entry: { ablatedMassKg: outcome.entry.ablatedMassKg, samples: outcome.entry.points.length } } : null, surface: siteSurface, scarGrowth: scarGrowth.value, scarRadius: scarRadius.value } : null,
        targetScreen: { x: (screen.x + 1) * innerWidth / 2, y: (1 - screen.y) * innerHeight / 2, radius: 2.8 * innerHeight / (2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(primaryPosition)) },
        site: encounter ? { normal: direction.toArray(), point: primaryPosition.clone().addScaledVector(direction, 2.8).toArray(), latitude: encounter.input.latitudeDeg, longitude: encounter.input.longitudeDeg } : null,
        experiment: encounter ? { input: encounter.input, results: encounter.summary, durationSeconds: encounter.durationSeconds, markerScale: displayModel?.projectileScale ?? 1 } : null }
    },
  }
}
