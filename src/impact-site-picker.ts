import * as THREE from 'three'
import { PHYSICAL_BODIES } from './body-physics'
import type { ImpactInput } from './impact-physics'
import { sampleWaterMask, siteAtNormal, type ImpactSurface } from './impact-site'

/** Tap a sphere without confusing an orbit drag or a pinch with a site selection. */
export function createImpactSitePicker(interaction: HTMLElement, camera: THREE.Camera, center: THREE.Vector3, radius: number, {
  enabled, onPick, onMask,
}: { enabled(): boolean; onPick(latitude: number, longitude: number): void; onMask(): void }) {
  const events = new AbortController(), signal = events.signal
  const ray = new THREE.Raycaster(), sphere = new THREE.Sphere(center, radius), point = new THREE.Vector3()
  const pointers = new Map<number, { x: number; y: number; cancelled: boolean }>()
  let mask: ImageData | null = null, image: HTMLImageElement | null = null, requested = false
  interaction.addEventListener('pointerdown', event => {
    if (!enabled() || event.button !== 0) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, cancelled: pointers.size > 0 })
    if (pointers.size > 1) pointers.forEach(pointer => { pointer.cancelled = true })
  }, { signal })
  interaction.addEventListener('pointermove', event => {
    const pointer = pointers.get(event.pointerId)
    if (pointer && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 6) pointer.cancelled = true
  }, { signal })
  interaction.addEventListener('pointercancel', event => { pointers.delete(event.pointerId) }, { signal })
  interaction.addEventListener('pointerup', event => {
    const pointer = pointers.get(event.pointerId); pointers.delete(event.pointerId)
    if (!enabled() || !pointer || pointer.cancelled || pointers.size > 0) return
    const box = interaction.getBoundingClientRect()
    camera.updateMatrixWorld()
    ray.setFromCamera(new THREE.Vector2((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2), camera)
    if (!ray.ray.intersectSphere(sphere, point)) return
    const site = siteAtNormal(point.sub(center).normalize().toArray())
    onPick(site.latitudeDeg, site.longitudeDeg)
  }, { signal })
  const loadMask = (): void => {
    if (requested) return
    requested = true; image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context || !image) return
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      mask = context.getImageData(0, 0, canvas.width, canvas.height); onMask()
    }
    image.src = '/textures/earth_specular.webp'
  }
  return {
    surface(input: ImpactInput): ImpactSurface {
      if (PHYSICAL_BODIES[input.target].surface === 'fluid') return 'atmosphere'
      if (input.target === 'earth') {
        loadMask()
        if (mask && sampleWaterMask(mask, input.latitudeDeg, input.longitudeDeg)) return 'water'
      }
      return 'rock'
    },
    dispose(): void {
      events.abort(); pointers.clear(); mask = null
      if (image) { image.onload = null; image.removeAttribute('src'); image = null }
    },
  }
}
