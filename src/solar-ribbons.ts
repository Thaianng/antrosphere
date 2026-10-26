import * as THREE from 'three'
import { solarLoopPoint, solarRibbonWidth, type SolarLoop } from './solar-detail.ts'

/** Crossed, tapered sheets sample a soft plasma volume; their edges are faded in the fragment shader. */
export function solarRibbonGeometry(loop: SolarLoop, segments: number, sheets: number): THREE.BufferGeometry {
  const positions: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = []
  const centre = new THREE.Vector3(), before = new THREE.Vector3(), after = new THREE.Vector3(), along = new THREE.Vector3()
  const radial = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), axis = new THREE.Vector3(), normal = new THREE.Vector3()
  const fallback = new THREE.Vector3().fromArray(loop.centre).cross(new THREE.Vector3().fromArray(loop.tangent)).normalize()
  for (let sheet = 0; sheet < sheets; sheet++) {
    const theta = sheet * Math.PI / sheets + loop.phase, base = positions.length / 3
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      centre.fromArray(solarLoopPoint(loop, t)); before.fromArray(solarLoopPoint(loop, Math.max(0, t - .001))); after.fromArray(solarLoopPoint(loop, Math.min(1, t + .001)))
      along.subVectors(after, before).normalize(); radial.copy(centre).normalize(); side.crossVectors(along, radial)
      if (side.lengthSq() < 1e-10) side.copy(fallback)
      side.normalize(); up.crossVectors(side, along).normalize()
      axis.copy(side).multiplyScalar(Math.cos(theta)).addScaledVector(up, Math.sin(theta))
      normal.crossVectors(along, axis).normalize()
      const width = solarRibbonWidth(loop, t)
      for (const sign of [-1, 1]) {
        positions.push(centre.x + axis.x * width * sign, centre.y + axis.y * width * sign, centre.z + axis.z * width * sign)
        normals.push(normal.x, normal.y, normal.z); uv.push(t, (sign + 1) / 2)
      }
      if (i < segments) { const v = base + i * 2; indices.push(v, v + 2, v + 1, v + 1, v + 2, v + 3) }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return geometry
}
