import * as THREE from 'three'
import type { ProjectileKind } from './impact-physics.ts'

/** Place this supporting vertex on the selected surface point, so the enlarged shape touches there. */
export function projectileContactVertex(geometry: THREE.BufferGeometry, normal: THREE.Vector3): THREE.Vector3 {
  const positions = geometry.getAttribute('position'), contact = new THREE.Vector3(), point = new THREE.Vector3()
  let minimum = Infinity
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i)
    const projection = point.dot(normal)
    if (projection < minimum) { minimum = projection; contact.copy(point) }
  }
  return contact
}

/** Recognizable procedural silhouettes, not spacecraft shape reconstructions. Unit equivalent volume. */
export function createProjectileGeometry(id: string, kind: ProjectileKind) {
  const source = new THREE.IcosahedronGeometry(1, 7), attribute = source.getAttribute('position')
  const top = id === 'bennu' || id === 'ryugu', bilobed = id === '67p' || id === 'itokawa' || id === 'apophis'
  let seed = 17
  for (const ch of id + kind) seed = (seed * 31 + ch.charCodeAt(0)) % 9973
  const phase = seed * .017
  const points: THREE.Vector3[] = []
  for (let i = 0; i < attribute.count; i++) {
    const p = new THREE.Vector3().fromBufferAttribute(attribute, i).normalize()
    const rough = 1 + .065 * Math.sin(p.x * 9 + phase) * Math.cos(p.z * 11 - phase) + .025 * Math.sin(p.y * 23 + p.x * 17)
    if (top) {
      const ridge = 1 + (id === 'ryugu' ? .36 : .23) * Math.pow(1 - Math.abs(p.y), 2)
      p.set(p.x * ridge, p.y * .88, p.z * ridge)
    } else if (id === 'halley') { p.x *= 1.65; p.y *= .88; p.z *= .88
    } else if (bilobed || kind === 'comet') {
      const x = p.x, neck = id === '67p' ? .43 : .64
      const bulge = neck + (1.25 - neck) * Math.min(1, Math.abs(x + .12) / .6) ** .75
      p.set(x * (id === '67p' ? 1.55 : 1.7), p.y * bulge * .85, p.z * bulge)
      p.y *= 1 - .18 * x; p.z *= 1 - .18 * x
      if (id === '67p') p.y += .3 * Math.max(0, x)
    } else { p.x *= 1.42; p.y *= .79; p.z *= 1.04 }
    points.push(p.multiplyScalar(rough))
  }
  // Integrate signed tetrahedra; subtract the volume centroid, then normalize actual mesh volume.
  let volume = 0
  const centroid = new THREE.Vector3(), cross = new THREE.Vector3()
  for (let i = 0; i < points.length; i += 3) {
    const [a, b, c] = points.slice(i, i + 3), v = a.dot(cross.crossVectors(b, c)) / 6
    volume += v; centroid.addScaledVector(a.clone().add(b).add(c), v / 4)
  }
  centroid.divideScalar(volume)
  const scale = Math.cbrt((4 * Math.PI / 3) / volume)
  points.forEach(p => p.sub(centroid).multiplyScalar(scale))
  // Bisect the solid into compact, closed pieces. This preserves the original surface at rest
  // and avoids both arbitrary replacement rocks and long triangular spikes during breakup.
  type Face = THREE.Vector3[]
  const partition = (faces: Face[], depth: number): Face[][] => {
    if (depth === 0) return [faces]
    const box = new THREE.Box3().setFromPoints(faces.flat()), size = box.getSize(new THREE.Vector3())
    const axis: 'x' | 'y' | 'z' = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z'
    const cut = (box.min[axis] + box.max[axis]) / 2, intersections: THREE.Vector3[] = []
    const half = (positive: boolean): Face[] => {
      const result: Face[] = []
      for (const face of faces) {
        const polygon: THREE.Vector3[] = []
        for (let i = 0; i < face.length; i++) {
          const a = face[i], b = face[(i + 1) % face.length], da = a[axis] - cut, db = b[axis] - cut
          if (positive ? da >= 0 : da <= 0) polygon.push(a)
          if (da * db < 0) {
            const p = a.clone().lerp(b, da / (da - db)); polygon.push(p)
            if (positive) intersections.push(p)
          }
        }
        for (let i = 1; i + 1 < polygon.length; i++) result.push([polygon[0], polygon[i], polygon[i + 1]])
      }
      return result
    }
    const positive = half(true), negative = half(false)
    if (!positive.length || !negative.length) return [faces]
    const unique = [...new Map(intersections.map(p => [p.toArray().map(v => v.toFixed(7)).join(','), p])).values()]
    const center = unique.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(unique.length)
    const normal = new THREE.Vector3(); normal[axis] = 1
    const u = new THREE.Vector3(axis === 'x' ? 0 : 1, axis === 'x' ? 1 : 0, 0), v = new THREE.Vector3().crossVectors(normal, u)
    unique.sort((a, b) => Math.atan2(a.clone().sub(center).dot(v), a.clone().sub(center).dot(u)) - Math.atan2(b.clone().sub(center).dot(v), b.clone().sub(center).dot(u)))
    for (let i = 0; i < unique.length; i++) {
      const a = unique[i], b = unique[(i + 1) % unique.length]
      negative.push([center, a, b]); positive.push([center, b, a])
    }
    return [...partition(positive, depth - 1), ...partition(negative, depth - 1)]
  }
  const faces: Face[] = []
  for (let i = 0; i < points.length; i += 3) faces.push(points.slice(i, i + 3))
  const pieces = partition(faces, 5)
  const vertices: number[] = [], centers: number[] = [], normals: number[] = [], uv: number[] = []
  for (const piece of pieces) {
    let pieceVolume = 0
    const center = new THREE.Vector3()
    for (const [a, b, c] of piece) {
      const v = a.dot(new THREE.Vector3().crossVectors(b, c)) / 6
      pieceVolume += v; center.addScaledVector(a.clone().add(b).add(c), v / 4)
    }
    center.divideScalar(pieceVolume)
    for (const face of piece) {
      const faceNormal = new THREE.Vector3().crossVectors(face[1].clone().sub(face[0]), face[2].clone().sub(face[0])).normalize()
      for (const p of face) {
        vertices.push(p.x, p.y, p.z); centers.push(center.x, center.y, center.z)
        normals.push(faceNormal.x, faceNormal.y, faceNormal.z)
        const n = p.clone().normalize()
        uv.push(.5 + Math.atan2(n.z, -n.x) / (2 * Math.PI), .5 + Math.asin(n.y) / Math.PI)
      }
    }
  }
  source.dispose()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('fragmentCenter', new THREE.Float32BufferAttribute(centers, 3))
  geometry.computeBoundingBox(); geometry.computeBoundingSphere()
  const size = geometry.boundingBox!.getSize(new THREE.Vector3())
  return { geometry, profile: top ? 'spinning-top' : bilobed ? 'bilobed' : id === 'halley' ? 'elongated' : 'irregular', fragments: pieces.length, volume: volume * scale ** 3, aspectRatio: Math.max(size.x, size.y, size.z) / Math.min(size.x, size.y, size.z), support: geometry.boundingSphere!.radius }
}
