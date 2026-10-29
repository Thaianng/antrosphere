import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createSpacecraftSurfaceDetail } from './spacecraft-surfaces.ts'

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

/** Keep authored PBR maps; restore reflective materials on legacy colour-only exports. */
export function prepareSpacecraft(root: THREE.Object3D, id = '', surfaceDetail = true): { triangles: number } {
  let triangles = 0
  const detail = surfaceDetail ? createSpacecraftSurfaceDetail() : null
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      // Lower cell/backing contrast on the dense, colour-only legacy Roman array.
      // Its tiny geometric cells otherwise shimmer violet at inspection distances.
      if (id === 'roman' && /^GPMcore-SolarFaces\d+$/.test(material.name) && !material.map) {
        material.color.setRGB(.012, .025, .075); material.metalness = .2; material.roughness = .65
        continue
      }
      if (material.name === 'ISSSolarPanels') material.color.setRGB(.3, .19, .09)
      const lunarMetal = id === 'apollo-lm' && /^blinn(1|3|4|9)SG\./.test(material.name)
      if (!material.map && material.metalness === 0 && (lunarMetal || /gold|bronze|silver|alumin|foil/i.test(material.name))) {
        material.metalness = .78; material.roughness = .42
      } else if (!material.map && material.metalness === 0 && /solar.*face|photovoltaic/i.test(material.name)) {
        material.metalness = .3; material.roughness = .3
      }
      if (object.geometry.attributes.uv) detail?.(material, lunarMetal)
    }
  })
  return { triangles }
}
