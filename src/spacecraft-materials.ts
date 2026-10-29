import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const environments = new WeakMap<THREE.WebGLRenderer, THREE.Texture>()
/** One shared reflection map per renderer, generated only when a spacecraft is opened. */
export function spacecraftEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  let texture = environments.get(renderer)
  if (!texture) {
    const source = new RoomEnvironment(), pmrem = new THREE.PMREMGenerator(renderer)
    texture = pmrem.fromScene(source, .04).texture
    source.dispose(); pmrem.dispose(); environments.set(renderer, texture)
  }
  return texture
}

/** Authored foil, solar cells and instrument maps remain intact, including material arrays. */
export function prepareSpacecraft(root: THREE.Object3D): { triangles: number } {
  let triangles = 0
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      if (material.name === 'ISSSolarPanels') material.color.setRGB(.3, .19, .09)
    }
  })
  return { triangles }
}
