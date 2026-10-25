import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { BODY_INTERIORS, type InteriorId } from './body-interiors'
import { createInteriorMaterial } from './interior-material'

/** Quarter-section geometry exposes real nested shells and two capped meridians. */
export function createInteriorScene(renderer: THREE.WebGLRenderer, interaction: HTMLElement, id: InteriorId) {
  const body = BODY_INTERIORS[id], scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(40, 1, .05, 100)
  const controls = new OrbitControls(camera, interaction)
  controls.enableDamping = true; controls.dampingFactor = .08; controls.enablePan = false
  controls.minDistance = 4; controls.maxDistance = 40; controls.rotateSpeed = .45
  const resources: { dispose(): void }[] = []
  const keep = <T extends { dispose(): void }>(value: T): T => { resources.push(value); return value }
  const clock = { value: 0 }, bytes = new Uint8Array(64 ** 3)
  let seed = 47219
  for (let i = 0; i < bytes.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; bytes[i] = seed >>> 24 }
  const noise = keep(new THREE.Data3DTexture(bytes, 64, 64, 64))
  noise.format = THREE.RedFormat; noise.minFilter = noise.magFilter = THREE.LinearFilter
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.unpackAlignment = 1; noise.needsUpdate = true
  let texturesVersion = 0
  const texture = keep(new THREE.TextureLoader().load(id === 'sun' ? '/textures/2k_sun.webp' : `/textures/2k_${id}.webp`, () => { texturesVersion++ }))
  texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  scene.add(new THREE.AmbientLight(0xc5ddff, .3))
  const light = new THREE.DirectionalLight(0xfff4de, 3.2); light.position.set(-3, 7, 8); scene.add(light)
  const fill = new THREE.DirectionalLight(0x80c6ff, 1.2); fill.position.set(5, 1, -3); scene.add(fill)
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), id === 'sun' ? .6 : .15, .65, 1.05)
  const output = new OutputPass()
  composer.addPass(bloom); composer.addPass(output)
  resources.push(composer, bloom, output)
  const layers: THREE.Group[] = []
  let previous = 0
  for (const [index, layer] of body.layers.entries()) {
    const inner = previous * 2.8, outer = layer.radius * 2.8
    const group = new THREE.Group()
    const mode = id === 'sun' ? 'plasma' : layer.id === 'fluid' ? 'fluid' : layer.id === 'core' ? 'rock' : 'atmosphere'
    const material = keep(createInteriorMaterial({ color: layer.color, mode, noise, time: clock, glow: id === 'sun' ? index === 0 ? 5 : index === 3 ? 1 : .3 : .025,
      map: index === body.layers.length - 1 ? texture : null }))
    const shell = new THREE.Mesh(keep(new THREE.SphereGeometry(outer, 96, 64, index === 0 ? 0 : Math.PI, index === 0 ? Math.PI * 2 : Math.PI * 1.5)), material)
    group.add(shell)
    const faceMaterial = keep(createInteriorMaterial({ color: layer.color, mode, noise, time: clock, glow: id === 'sun' ? index === 1 ? 1.1 : .5 : .018 }))
    const faceGeometry = keep(new THREE.RingGeometry(inner, outer, 96, 6, -Math.PI / 2, Math.PI))
    const faceA = new THREE.Mesh(faceGeometry, faceMaterial), faceB = new THREE.Mesh(faceGeometry, faceMaterial)
    faceB.rotation.y = -Math.PI / 2
    if (index > 0) group.add(faceA, faceB)
    const rimPoints = Array.from({ length: 65 }, (_, i) => {
      const angle = -Math.PI / 2 + i * Math.PI / 64
      return new THREE.Vector3(Math.cos(angle) * outer, Math.sin(angle) * outer, .012)
    })
    const rimGeometry = keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPoints), 96, .005, 6, false))
    const rimMaterial = keep(new THREE.MeshStandardMaterial({ color: layer.color, emissive: layer.color, emissiveIntensity: id === 'sun' ? .8 : .2, roughness: .3, metalness: .12 }))
    const rimA = new THREE.Mesh(rimGeometry, rimMaterial), rimB = new THREE.Mesh(rimGeometry, rimMaterial)
    rimB.rotation.y = -Math.PI / 2; if (index > 0) group.add(rimA, rimB)
    scene.add(group); layers.push(group); previous = layer.radius
  }
  // A thin optical limb softens the outside silhouette without filling the cutaway.
  const limbMaterial = keep(new THREE.MeshBasicMaterial({ color: id === 'sun' ? 0xff6c19 : 0x6edbe4, side: THREE.BackSide,
    transparent: true, opacity: id === 'sun' ? .65 : .3, blending: THREE.AdditiveBlending, depthWrite: false }))
  limbMaterial.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLimbNormal; varying vec3 vLimbView;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvLimbNormal=normalMatrix*normal;vLimbView=-mvPosition.xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLimbNormal; varying vec3 vLimbView;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=pow(1.-abs(dot(normalize(vLimbNormal),normalize(vLimbView))),3.);')
  }
  const limb = new THREE.Mesh(keep(new THREE.SphereGeometry(2.85, 96, 64, Math.PI, Math.PI * 1.5)), limbMaterial)
  layers[layers.length - 1].add(limb)
  // Moving energy tracers are schematic; they do not claim photon trajectories or measured fluid motion.
  const count = 110, positions = new Float32Array(count * 3)
  const tracerGeometry = keep(new THREE.BufferGeometry())
  tracerGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const tracerMaterial = keep(new THREE.PointsMaterial({ color: id === 'sun' ? 0xfff1b0 : 0xa1f3ed, size: .035, transparent: true, opacity: .8, depthWrite: false }))
  const tracers = new THREE.Points(tracerGeometry, tracerMaterial); scene.add(tracers)
  let elapsed = 0, paused = true, disposed = false, width = 0, height = 0, frames = 0, selected = -1
  let lastTextures = -1, lastSelected = -2, lastElapsed = -1
  const lastCamera = new THREE.Vector3(), lastQuaternion = new THREE.Quaternion()
  const reset = (): void => {
    const distance = innerWidth < 600 ? Math.max(15, innerHeight / innerWidth * 11) : 14.5
    controls.target.set(0, 0, 0); camera.position.set(distance * .28, distance * .22, distance * .93); controls.update()
  }
  reset()
  const dispose = (): void => { if (disposed) return; disposed = true; controls.dispose(); resources.reverse().forEach(value => value.dispose()); scene.clear() }
  return {
    render(dt: number): void {
      if (disposed || document.hidden) return
      if (!paused) elapsed += dt
      clock.value = elapsed
      let resized = false
      if (width !== innerWidth || height !== innerHeight) {
        width = innerWidth; height = innerHeight; camera.aspect = width / height; camera.updateProjectionMatrix(); reset(); resized = true
        if (width > 820) camera.setViewOffset(width, height, width * .15, -height * .08, width, height)
        else camera.setViewOffset(width, height, 0, height * .12, width, height)
        composer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.5, Math.sqrt(2_200_000 / (width * height)))); composer.setSize(width, height)
      }
      controls.update(dt); frames++
      if (!resized && lastElapsed === elapsed && lastSelected === selected && lastTextures === texturesVersion
        && lastCamera.distanceToSquared(camera.position) < 1e-12 && lastQuaternion.angleTo(camera.quaternion) < 1e-7) return
      for (let i = 0; i < count; i++) {
        const fraction = ((i * .61803398875 + elapsed * .075) % 1), radius = .55 + fraction * 2.12
        const angle = ((i * 2.39996) % Math.PI) - Math.PI / 2
        positions[i * 3] = Math.cos(angle) * radius
        positions[i * 3 + 1] = Math.sin(angle) * radius
        positions[i * 3 + 2] = .018
      }
      tracerGeometry.getAttribute('position').needsUpdate = true
      tracers.visible = !paused && selected !== 0
      composer.render(dt)
      lastElapsed = elapsed; lastSelected = selected; lastTextures = texturesVersion
      lastCamera.copy(camera.position); lastQuaternion.copy(camera.quaternion)
    },
    select(index: number): void {
      selected = index
      layers.forEach((layer, i) => { layer.visible = index < 0 || i <= index })
    },
    setPaused(value: boolean): void { paused = value }, reset, dispose,
    orbit(horizontal: number, vertical: number): void {
      const offset = camera.position.clone().sub(controls.target), spherical = new THREE.Spherical().setFromVector3(offset)
      spherical.theta += horizontal; spherical.phi = THREE.MathUtils.clamp(spherical.phi + vertical, .1, Math.PI - .1)
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical)); controls.update()
    },
    state: () => ({ id, selected: selected < 0 ? 'all' : body.layers[selected].id, frames, paused }),
  }
}
