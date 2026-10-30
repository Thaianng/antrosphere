import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { prepareSpacecraft, spacecraftEnvironment } from './spacecraft-materials'
import { MISSION_DESTINATIONS, type SpacecraftMission } from './spacecraft-missions'

function disposeObject(root: THREE.Object3D): void {
  const resources = new Set<{ dispose(): void }>()
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
    resources.add(object.geometry)
    if (object instanceof THREE.SkinnedMesh) resources.add(object.skeleton)
    const materials = Array.isArray(object.material) ? [...object.material] : [object.material]
    if (object instanceof THREE.Mesh) {
      if (object.customDepthMaterial) materials.push(object.customDepthMaterial)
      if (object.customDistanceMaterial) materials.push(object.customDistanceMaterial)
    }
    for (const material of materials) {
      resources.add(material)
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) resources.add(value)
    }
  })
  resources.forEach(value => value.dispose()); root.removeFromParent()
}

/** Wire antennas tens of metres long shrink the hardware to a speck. Frame the bulky triangles instead; null when wires do not dominate. */
function wireFreeFrame(root: THREE.Object3D): { box: THREE.Box3; points: Float32Array } | null {
  root.updateMatrixWorld(true)
  const full = new THREE.Box3(), box = new THREE.Box3(), kept: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3()
  const triangles = (visit: (area: number, longest: number) => void): void => root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    const position = object.geometry.attributes.position, index = object.geometry.index
    const count = index ? index.count : position.count
    for (let i = 0; i + 2 < count; i += 3) {
      a.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(object.matrixWorld)
      b.fromBufferAttribute(position, index ? index.getX(i + 1) : i + 1).applyMatrix4(object.matrixWorld)
      c.fromBufferAttribute(position, index ? index.getX(i + 2) : i + 2).applyMatrix4(object.matrixWorld)
      visit(ab.subVectors(b, a).cross(ac.subVectors(c, a)).length() / 2, Math.max(a.distanceToSquared(b), b.distanceToSquared(c), c.distanceToSquared(a)))
    }
  })
  let total = 0
  triangles(area => { total += area; full.expandByPoint(a).expandByPoint(b).expandByPoint(c) })
  // Wires are slender strips (a 1:50 strip has area / longest² of .01) or chains of tiny beads.
  triangles((area, longest) => {
    if (area < longest * .01 || area < total * 3e-4) return
    box.expandByPoint(a).expandByPoint(b).expandByPoint(c); kept.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  })
  const extent = (v: THREE.Box3) => Math.max(...v.getSize(new THREE.Vector3()).toArray())
  return box.isEmpty() || extent(full) < extent(box) * 4 ? null : { box, points: new Float32Array(kept) }
}

/** The existing renderer is borrowed only while the modal is open. No second WebGL context. */
export function createSpacecraftScene(renderer: THREE.WebGLRenderer, interaction: HTMLElement, onStatus: (status: 'loading' | 'ready' | 'error') => void, loadSpacecraft: (url: string) => Promise<THREE.Group>) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .05, 200)
  scene.environment = spacecraftEnvironment(renderer); scene.environmentIntensity = .48
  const previousShadows = { enabled: renderer.shadowMap.enabled, type: renderer.shadowMap.type }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const controls = new OrbitControls(camera, interaction)
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 1.8; controls.maxDistance = 120; controls.rotateSpeed = .5
  scene.add(new THREE.HemisphereLight(0xc9ddf1, 0x29241d, .22))
  const key = new THREE.DirectionalLight(0xffedd1, 2.8); key.position.set(-5, 7, 6); key.castShadow = true; scene.add(key)
  key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = .008; key.shadow.bias = -.00003; key.shadow.radius = 2
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 35 })
  key.shadow.camera.updateProjectionMatrix(); key.shadow.autoUpdate = false; key.shadow.needsUpdate = true
  const rim = new THREE.DirectionalLight(0xa4c6ef, .75); rim.position.set(5, 3, -6); scene.add(rim)
  const points = new Float32Array(480 * 3)
  for (let i = 0; i < points.length; i++) points[i] = Math.sin(i * 127.1 + 3.2) * 78
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3)), new THREE.PointsMaterial({ color: 0xb5c7d8, size: .055, transparent: true, opacity: .65 }))
  scene.add(stars)
  let version = 0
  const planet = new THREE.Mesh(new THREE.SphereGeometry(5.5, 64, 48), new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 1 }))
  planet.position.set(-4, -8, -14); planet.visible = false; scene.add(planet)
  const ground = new THREE.Group()
  ground.add(new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, .04, 80), new THREE.MeshStandardMaterial({ color: 0x101a25, metalness: .3, roughness: .7 })))
  for (const radius of [3.7, 4.45]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, .008, 5, 96), new THREE.MeshBasicMaterial({ color: 0x477c95, transparent: true, opacity: .45 }))
    ring.rotation.x = Math.PI / 2; ring.position.y = .025; ground.add(ring)
  }
  ground.visible = false; scene.add(ground)
  ground.traverse(object => { if (object instanceof THREE.Mesh) object.receiveShadow = true })
  let setting: 'ground' | 'space' = 'space'
  let backdrop = '', backdropGeneration = 0
  const setBackdrop = (id: string): void => {
    if (backdrop === id) return
    backdrop = id; const request = ++backdropGeneration
    planet.material.map?.dispose(); planet.material.map = null; planet.material.emissiveMap = null; planet.visible = false
    const destination = MISSION_DESTINATIONS.find(d => d.id === id)
    if (!destination?.backdrop) return
    const map = new THREE.TextureLoader().load('textures/' + destination.backdrop, () => {
      if (disposed || request !== backdropGeneration) { map.dispose(); return }
      map.colorSpace = THREE.SRGBColorSpace; planet.material.map = map
      planet.material.emissive.setHex(id === 'sun' ? 0xffe5c4 : 0x000000)
      planet.material.emissiveMap = id === 'sun' ? map : null; planet.material.emissiveIntensity = .65
      planet.material.needsUpdate = true; planet.visible = true; version++
    }, undefined, () => { map.dispose() })
  }
  // MSAA target: the composer's default one has no antialiasing
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }))
  composer.addPass(new RenderPass(scene, camera)); const output = new OutputPass(); composer.addPass(output)
  let framePoints: Float32Array | null = null
  let model: THREE.Group | null = null, disposed = false, generation = 0, loaded = false, ready = false, id = '', triangles = 0
  let glass: THREE.MeshPhysicalMaterial[] = []
  const transmissionTargets = new Set<THREE.RenderTarget>()
  let width = 0, height = 0, lastVersion = -1
  const lastCamera = new THREE.Vector3(), lastRotation = new THREE.Quaternion()
  const reset = (): void => {
    // Fit real vertices: a box around long antennas includes large empty corners.
    const nav = document.getElementById('mission-nav')!.getBoundingClientRect()
    const report = document.querySelector('.mission-report')!.getBoundingClientRect()
    const footer = document.querySelector('.mission-footer')!.getBoundingClientRect()
    const wide = innerWidth > 820 || innerHeight < 500 && innerWidth >= 600
    const left = 22, right = wide ? report.left - 24 : innerWidth - 22
    const top = nav.bottom + 12, bottom = wide ? footer.top - 16 : report.top - 12
    const availableW = Math.max(100, right - left), availableH = Math.max(100, bottom - top)
    camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (left + right) / 2, innerHeight / 2 - (top + bottom) / 2, innerWidth, innerHeight)
    controls.target.set(0, 0, 0); camera.position.set(.46, .28, .84).normalize(); camera.lookAt(0, 0, 0)
    let distance = 13
    if (model) {
      const inverse = camera.quaternion.clone().invert(), point = new THREE.Vector3()
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      distance = 0
      const margin = framePoints && !ground.visible ? 1.2 : 1.06
      const fit = (): void => { distance = Math.max(distance, point.z + Math.max(Math.abs(point.x) * innerHeight / (tangent * availableW), Math.abs(point.y) * innerHeight / (tangent * availableH)) * margin) }
      if (framePoints && !ground.visible) {
        model.updateMatrixWorld(true)
        const offset = model.children[0].position
        for (let i = 0; i < framePoints.length; i += 3) { point.fromArray(framePoints, i).add(offset).applyMatrix4(model.matrixWorld).applyQuaternion(inverse); fit() }
      } else for (const exhibit of ground.visible ? [model, ground] : [model]) {
        exhibit.updateMatrixWorld(true)
        exhibit.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return
          const positions = object.geometry.attributes.position
          for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld).applyQuaternion(inverse); fit()
          }
        })
      }
    }
    camera.position.multiplyScalar(distance); controls.update(); version++
  }
  const select = (mission: SpacecraftMission, destination: string): void => {
    setting = mission.setting ?? 'space'; ground.visible = false
    setBackdrop(setting === 'ground' ? 'ground' : destination)
    const request = ++generation; id = mission.id; loaded = false; ready = false; triangles = 0
    glass = []
    if (model) { disposeObject(model); model = null }
    onStatus('loading'); version++
    void loadSpacecraft(mission.model).then(root => {
      if (disposed || request !== generation) { disposeObject(root); return }
      if (mission.rotation) root.rotation.set(...mission.rotation)
      const frame = mission.setting === 'ground' ? null : wireFreeFrame(root); framePoints = frame?.points ?? null
      const box = frame?.box ?? new THREE.Box3().setFromObject(root), extent = box.getSize(new THREE.Vector3())
      root.position.sub(box.getCenter(new THREE.Vector3()))
      model = new THREE.Group(); model.add(root); model.scale.setScalar(6.2 / Math.max(extent.x, extent.y, extent.z))
      triangles = prepareSpacecraft(root, mission.id, mission.setting !== 'ground').triangles
      root.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        object.castShadow = !materials.some(material => material.transparent); object.receiveShadow = true
        // Keep depth uniforms local: the renderer's shared depth material can
        // otherwise upload a previous model's disposed colour map again.
        object.customDepthMaterial ??= new THREE.MeshDepthMaterial()
        for (const material of materials) if (material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0) glass.push(material)
      })
      scene.add(model)
      if (setting === 'ground') {
        ground.position.y = new THREE.Box3().setFromObject(model).min.y - .05
        let radius = 0
        const point = new THREE.Vector3()
        model.traverse(object => {
          if (!(object instanceof THREE.Mesh)) return
          const positions = object.geometry.attributes.position
          for (let i = 0; i < positions.count; i++) {
            point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld)
            radius = Math.max(radius, Math.hypot(point.x, point.z))
          }
        })
        ground.scale.setScalar(radius * 1.05 / 4.6); ground.visible = true
      }
      key.shadow.needsUpdate = true; loaded = true; reset()
    }).catch(() => { if (!disposed && request === generation) { onStatus('error'); version++ } })
  }
  return {
    select, reset,
    orbit(horizontal: number, vertical: number): void {
      const position = new THREE.Spherical().setFromVector3(camera.position)
      position.theta += horizontal; position.phi = THREE.MathUtils.clamp(position.phi + vertical, .1, Math.PI - .1)
      camera.position.setFromSpherical(position); controls.update(); version++
    },
    render(dt: number): void {
      if (disposed || document.hidden) return
      if (width !== innerWidth || height !== innerHeight) {
        width = innerWidth; height = innerHeight; camera.aspect = width / height; camera.updateProjectionMatrix()
        composer.setPixelRatio(renderer.getPixelRatio()) // full display resolution: it only redraws when the view changes
        composer.setSize(width, height); reset()
      }
      controls.update(dt)
      if (lastVersion === version && lastCamera.distanceToSquared(camera.position) < 1e-12 && lastRotation.angleTo(camera.quaternion) < 1e-7) return
      composer.render(dt)
      // Three's glass pass owns an additional target per scene/camera. Capture it
      // after the first glass draw so this short-lived inspection scene can free it.
      if (transmissionTargets.size === 0) for (const material of glass) {
        const properties = renderer.properties.get(material) as { uniforms?: { transmissionSamplerMap?: THREE.IUniform<THREE.Texture> } }
        const map = properties.uniforms?.transmissionSamplerMap?.value
        if (map?.renderTarget) transmissionTargets.add(map.renderTarget)
      }
      if (loaded && !ready) { ready = true; onStatus('ready') }
      lastVersion = version; lastCamera.copy(camera.position); lastRotation.copy(camera.quaternion)
    },
    state: () => ({ id, ready, triangles, setting }),
    dispose(): void {
      if (disposed) return
      disposed = true; generation++; backdropGeneration++; controls.dispose()
      if (model) disposeObject(model)
      transmissionTargets.forEach(target => target.dispose())
      key.shadow.dispose(); renderer.shadowMap.enabled = previousShadows.enabled; renderer.shadowMap.type = previousShadows.type
      disposeObject(stars); disposeObject(planet); disposeObject(ground); composer.dispose(); output.dispose(); scene.clear()
    },
  }
}
