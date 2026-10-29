import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import type { MercuryMission } from './mercury-missions'

function disposeObject(root: THREE.Object3D): void {
  const resources = new Set<{ dispose(): void }>()
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Points)) return
    resources.add(object.geometry)
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      resources.add(material)
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) resources.add(value)
    }
  })
  resources.forEach(value => value.dispose()); root.removeFromParent()
}

/** The existing renderer is borrowed only while the modal is open. No second WebGL context. */
export function createMercuryMissionScene(renderer: THREE.WebGLRenderer, interaction: HTMLElement, onStatus: (status: 'loading' | 'ready' | 'error') => void) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .05, 200)
  const controls = new OrbitControls(camera, interaction)
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 1.8; controls.maxDistance = 42; controls.rotateSpeed = .5
  scene.add(new THREE.HemisphereLight(0xc9ddf1, 0x29241d, 1.15))
  const key = new THREE.DirectionalLight(0xffedd1, 3.4); key.position.set(-5, 6, 8); scene.add(key)
  const rim = new THREE.DirectionalLight(0xa4c6ef, 2.2); rim.position.set(5, 3, -6); scene.add(rim)
  const points = new Float32Array(480 * 3)
  for (let i = 0; i < points.length; i++) points[i] = Math.sin(i * 127.1 + 3.2) * 78
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(points, 3)), new THREE.PointsMaterial({ color: 0xb5c7d8, size: .055, transparent: true, opacity: .65 }))
  scene.add(stars)
  let version = 0
  const map = new THREE.TextureLoader().load('textures/2k_mercury.webp', () => version++)
  map.colorSpace = THREE.SRGBColorSpace
  const planet = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 48), new THREE.MeshStandardMaterial({ map, roughness: 1 }))
  planet.position.set(-3, -7.5, -10); scene.add(planet)
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera)); const output = new OutputPass(); composer.addPass(output)
  const draco = new DRACOLoader().setDecoderPath('draco/'), loader = new GLTFLoader().setDRACOLoader(draco)
  let model: THREE.Group | null = null, disposed = false, generation = 0, ready = false, id = '', triangles = 0
  let width = 0, height = 0, lastVersion = -1
  const lastCamera = new THREE.Vector3(), lastRotation = new THREE.Quaternion()
  const reset = (): void => {
    const d = Math.max(13, innerHeight / innerWidth * 10)
    controls.target.set(0, 0, 0); camera.position.set(d * .46, d * .28, d * .84); controls.update(); version++
  }
  const select = (mission: MercuryMission): void => {
    const request = ++generation; id = mission.id; ready = false; triangles = 0
    if (model) { disposeObject(model); model = null }
    onStatus('loading'); version++
    void loader.loadAsync(mission.model).then(({ scene: root }) => {
      if (disposed || request !== generation) { disposeObject(root); return }
      if (mission.id === 'bepicolombo') root.rotation.x = -Math.PI / 2
      const box = new THREE.Box3().setFromObject(root), extent = box.getSize(new THREE.Vector3())
      root.position.sub(box.getCenter(new THREE.Vector3()))
      model = new THREE.Group(); model.add(root); model.scale.setScalar(6.2 / Math.max(extent.x, extent.y, extent.z))
      root.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (material instanceof THREE.MeshStandardMaterial) { material.metalness = Math.min(material.metalness, .35); material.roughness = Math.max(material.roughness, .4) }
        }
      })
      scene.add(model); ready = true; onStatus('ready'); reset()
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
        camera.setViewOffset(width, height, width > 820 ? width * .16 : 0, width > 820 ? -height * .02 : height * .17, width, height)
        composer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.5, Math.sqrt(1_200_000 / (width * height))))
        composer.setSize(width, height); reset()
      }
      controls.update(dt)
      if (lastVersion === version && lastCamera.distanceToSquared(camera.position) < 1e-12 && lastRotation.angleTo(camera.quaternion) < 1e-7) return
      composer.render(dt); lastVersion = version; lastCamera.copy(camera.position); lastRotation.copy(camera.quaternion)
    },
    state: () => ({ id, ready, triangles }),
    dispose(): void {
      if (disposed) return
      disposed = true; generation++; controls.dispose(); draco.dispose()
      if (model) disposeObject(model)
      disposeObject(stars); disposeObject(planet); composer.dispose(); output.dispose(); scene.clear()
    },
  }
}
