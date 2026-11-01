import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { createSpacecraftSurfaceDetail } from './spacecraft-surfaces.ts'
import { addSherlocTarget } from './rover-details.ts'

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

/** Legacy exports without UVs get box-projected ones, so surface maps can attach. Density follows the whole craft, not the part. */
function boxProjectUv(geometry: THREE.BufferGeometry, scale: number): void {
  const position = geometry.attributes.position, normal = geometry.attributes.normal
  if (!normal) return
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    const x = Math.abs(normal.getX(i)), y = Math.abs(normal.getY(i)), z = Math.abs(normal.getZ(i))
    const [u, v] = x >= y && x >= z ? [position.getZ(i), position.getY(i)] : y >= z ? [position.getX(i), position.getZ(i)] : [position.getX(i), position.getY(i)]
    uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
}
const isGoldColour = (color: THREE.Color): boolean => {
  const hsl = color.getHSL({ h: 0, s: 0, l: 0 })
  return hsl.h > .08 && hsl.h < .17 && hsl.s > .3 && hsl.l > .35 && hsl.l < .8
}

/** Keep authored PBR maps; restore reflective materials on legacy colour-only exports. */
export function prepareSpacecraft(root: THREE.Object3D, id = '', surfaceDetail = true): { triangles: number } {
  let triangles = 0
  const detail = surfaceDetail ? createSpacecraftSurfaceDetail() : null
  root.updateMatrixWorld(true)
  const extent = new THREE.Box3().setFromObject(root).getSize(new THREE.Vector3()), worldScale = new THREE.Vector3()
  // About ten crinkle tiles across the whole spacecraft.
  const uvPerUnit = 10 / Math.max(extent.x, extent.y, extent.z, 1e-6)
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    triangles += (object.geometry.index?.count ?? object.geometry.attributes.position.count) / 3
    // NASA's LM export carries scrambled normals on the faceted ascent stage: shading shatters into triangles
    if (id === 'apollo-lm' && !object.userData.creased) { object.geometry = toCreasedNormals(object.geometry, Math.PI / 6); object.userData.creased = true }
    if (detail && !object.geometry.attributes.uv) boxProjectUv(object.geometry, uvPerUnit * Math.max(...object.getWorldScale(worldScale).toArray()))
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue
      // Lower cell/backing contrast on the dense, colour-only legacy Roman array.
      // Its tiny geometric cells otherwise shimmer violet at inspection distances.
      if (id === 'roman' && /^GPMcore-SolarFaces\d+$/.test(material.name) && !material.map) {
        material.color.setRGB(.012, .025, .075); material.metalness = .2; material.roughness = .65
        continue
      }
      if (material.name === 'ISSSolarPanels') material.color.setRGB(.3, .19, .09)
      // NASA export colour slips: Galileo's black blankets came out violet, Dawn's GaAs arrays plain white
      if (id === 'galileo' && material.name === 'bus:black') material.color.setRGB(.025, .025, .03)
      if (id === 'dawn' && material.name === 'shiny_panel') { material.color.setRGB(.03, .055, .14); material.metalness = .55; material.roughness = .3 }
      const lunarMetal = id === 'apollo-lm' && /^blinn(1|3|4|9)SG\./.test(material.name)
      // Older NASA exports name panels by position (e.g. SOHO-Main-X-sides); their gold tint marks the insulation.
      const goldFoil = !material.map && material.metalness === 0 && isGoldColour(material.color)
      if (!material.map && material.metalness === 0 && (lunarMetal || goldFoil || /gold|bronze|silver|alumin|foil/i.test(material.name))) {
        material.metalness = .78; material.roughness = .42
      } else if (!material.map && material.metalness === 0 && /solar.*face|photovoltaic/i.test(material.name)) {
        material.metalness = .3; material.roughness = .3
      }
      if (object.geometry.attributes.uv) detail?.(material, lunarMetal || goldFoil)
    }
  })
  // Hardware the NASA mesh only carries as a flat texture, rebuilt from mission images.
  if (id === 'perseverance') addSherlocTarget(root)
  return { triangles }
}
