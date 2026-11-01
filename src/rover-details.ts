import * as THREE from 'three'

/** SHERLOC calibration target on Perseverance's front (rover right side), rebuilt from NASA/JPL PIA26520 (on Mars) and
 * PIA24033 (sample key). Top row: five round reference samples (incl. the Martian meteorite SaU 008 and a maze target).
 * Bottom row, left to right facing the target: polycarbonate helmet visor (engraved "221BBAKER"), Vectran, Ortho-Fabric,
 * Teflon, coated Teflon — the first spacesuit materials sent to Mars. Each swatch is 20 mm across (NASA/JPL).
 * The NASA model carries the target as a low-resolution textured plate; it is hidden and replaced here. */
export const SHERLOC_SAMPLES = ['polycarbonate', 'vectran', 'ortho-fabric', 'teflon', 'coated-teflon'] as const
export type SherlocTarget = {
  readonly group: THREE.Group
  /** Rover-local centre of a bottom-row spacesuit sample (index into SHERLOC_SAMPLES) or top-row sample (5–9). */
  slot(i: number): THREE.Vector3
  /** Rover-local outward normal of the target face. */
  readonly normal: THREE.Vector3
  /** Sample size in rover units (20 mm). */
  readonly size: number
}

const canvas = (size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true): THREE.Texture | null => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
}
const rand = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
/** Over-under weave as a bump map; threads per tile set the fabric's coarseness. */
const weave = (threads: number) => canvas(256, (g, s) => {
  const p = s / threads, r = rand(threads + 7)
  g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < threads; i++) for (let j = 0; j < threads; j++) {
    const over = (i + j) % 2 === 0, v = 150 + 60 * r()
    const grad = over ? g.createLinearGradient(i * p, 0, i * p + p, 0) : g.createLinearGradient(0, j * p, 0, j * p + p)
    grad.addColorStop(0, `rgb(${v * .68},${v * .68},${v * .68})`); grad.addColorStop(.5, `rgb(${v},${v},${v})`); grad.addColorStop(1, `rgb(${v * .68},${v * .68},${v * .68})`)
    g.fillStyle = grad; g.fillRect(i * p + .5, j * p + .5, p - 1, p - 1)
  }
}, false)
const speckle = () => canvas(256, (g, s) => {
  const r = rand(3); g.fillStyle = '#4d4b47'; g.fillRect(0, 0, s, s)
  for (let i = 0; i < 2600; i++) { const v = r() < .5 ? 30 + 40 * r() : 120 + 90 * r(); g.fillStyle = `rgb(${v},${v * .97},${v * .92})`; const w = 1 + 7 * r() ** 3; g.fillRect(r() * s, r() * s, w, w * (.6 + r())) }
})
/** Recursive-backtracker maze: the engraved resolution target. */
const maze = () => canvas(512, (g, s) => {
  const n = 24, c = s / n, r = rand(11), seen = new Set<number>(), stack = [0]
  g.fillStyle = '#9aa0a8'; g.fillRect(0, 0, s, s); g.strokeStyle = '#15171c'; g.lineWidth = c * .32; g.lineCap = 'square'
  const walls = new Set<string>()
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { walls.add(`h${i},${j}`); walls.add(`v${i},${j}`) }
  seen.add(0)
  while (stack.length) {
    const k = stack[stack.length - 1], x = k % n, y = Math.floor(k / n)
    const next = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).map(([dx, dy]) => [x + dx, y + dy, dx, dy] as const).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a))
    if (!next.length) { stack.pop(); continue }
    const [a, b, dx, dy] = next[Math.floor(r() * next.length)]
    walls.delete(dx ? `v${Math.max(x, a)},${y}` : `h${x},${Math.max(y, b)}`); seen.add(b * n + a); stack.push(b * n + a)
  }
  g.beginPath()
  for (const w of walls) { const [i, j] = w.slice(1).split(',').map(Number); if (w[0] === 'v') { g.moveTo(i * c, j * c); g.lineTo(i * c, j * c + c) } else { g.moveTo(i * c, j * c); g.lineTo(i * c + c, j * c) } }
  g.stroke()
})
const engraved = () => canvas(512, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); grad.addColorStop(0, '#3c3d40'); grad.addColorStop(1, '#232427')
  g.fillStyle = grad; g.fillRect(0, 0, s, s); g.strokeStyle = 'rgba(160,165,175,.35)'; g.lineWidth = 3
  for (const k of [.3, .38]) { g.beginPath(); g.arc(s / 2, s / 2, s * k, 0, Math.PI * 2); g.stroke() }
  g.fillStyle = 'rgba(175,180,190,.55)'; g.font = `600 ${s * .105}px "IBM Plex Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('221BBAKER', s / 2, s / 2)
})

export function addSherlocTarget(rover: THREE.Object3D): SherlocTarget | null {
  const old = rover.getObjectByName('calibration_target') // a mesh, or a group of primitives
  if (!old || rover.userData.sherloc) return (rover.userData.sherloc as SherlocTarget | undefined) ?? null
  // Measure the original plate in the rover's own frame (front is +z, right is -x, up is +y).
  rover.updateMatrixWorld(true)
  const fromWorld = new THREE.Matrix4().copy(rover.matrixWorld).invert(), box = new THREE.Box3(), v = new THREE.Vector3()
  old.traverse(o => {
    const mesh = o as THREE.Mesh; if (!mesh.isMesh) return
    const m = fromWorld.clone().multiply(mesh.matrixWorld), p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m))
  })
  if (box.isEmpty()) return null
  const centre = box.getCenter(new THREE.Vector3()), width = box.max.x - box.min.x, u = width / 0.152 // rover units per metre
  old.visible = false

  const pitch = 0.0295, half = 0.0098, depth = 0.004
  const at = (i: number) => new THREE.Vector2((i % 5 - 2) * pitch, i < 5 ? -0.0145 : 0.0145) // bottom row 0–4, top row 5–9
  const round = (i: number) => i >= 5 || i === 0
  // Face plate with ten pockets; the outline includes the peaked top bracket of the flight part.
  const outline = new THREE.Shape(), W = 0.076, H = 0.031
  outline.moveTo(-W, -H); outline.lineTo(W, -H); outline.lineTo(W, H); outline.lineTo(0.05, H); outline.lineTo(0.012, H + 0.014); outline.lineTo(-0.012, H + 0.014); outline.lineTo(-0.05, H); outline.lineTo(-W, H); outline.closePath()
  for (let i = 0; i < 10; i++) {
    const c = at(i), hole = new THREE.Path()
    if (round(i)) hole.absarc(c.x, c.y, half, 0, Math.PI * 2, true)
    else { const r = 0.0015, h = half - r; hole.moveTo(c.x - half, c.y - h); hole.lineTo(c.x - half, c.y + h); hole.quadraticCurveTo(c.x - half, c.y + half, c.x - h, c.y + half); hole.lineTo(c.x + h, c.y + half); hole.quadraticCurveTo(c.x + half, c.y + half, c.x + half, c.y + h); hole.lineTo(c.x + half, c.y - h); hole.quadraticCurveTo(c.x + half, c.y - half, c.x + h, c.y - half); hole.lineTo(c.x - h, c.y - half); hole.quadraticCurveTo(c.x - half, c.y - half, c.x - half, c.y - h) }
    outline.holes.push(hole)
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0xa8a294, metalness: 0.75, roughness: 0.42 })
  const face = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 40 }), metal)
  const back = new THREE.Mesh(new THREE.BoxGeometry(W * 2, H * 2, 0.006), metal); back.position.z = -0.003
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.003, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x77736b, metalness: 0.9, roughness: 0.35 }))
  bolt.position.set(0, H + 0.006, depth + 0.0012)
  const group = new THREE.Group(); group.name = 'sherloc_calibration_target'; group.add(face, back, bolt)
  for (const x of [-0.009, 0.009]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.001, 12).rotateX(Math.PI / 2), bolt.material); pin.position.set(x, H + 0.0035, depth + 0.0008); group.add(pin) }

  // Samples sit 1.2 mm below the face.
  const fabric = (color: number, threads: number, repeat: number, roughness = 0.9) => {
    const bump = weave(threads); if (bump) { bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(repeat, repeat) }
    // The weave also shades the colour (thread gaps darker), so it reads at macro distance.
    return new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1.35), map: bump, roughness, metalness: 0, bumpMap: bump, bumpScale: 4 })
  }
  const samples: THREE.Material[] = [
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: engraved(), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05 }), // polycarbonate visor
    fabric(0xc9ab72, 20, 2), fabric(0xe9e4da, 12, 2, 0.95), fabric(0xe6e3dc, 22, 3), fabric(0xeeeae2, 30, 3, 0.7), // Vectran, Ortho-Fabric, Teflon, coated Teflon
    new THREE.MeshStandardMaterial({ color: 0x55534f, roughness: 0.25, metalness: 0.2 }), new THREE.MeshStandardMaterial({ color: 0xdedbd3, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ map: speckle(), color: 0xffffff, roughness: 0.85 }), new THREE.MeshStandardMaterial({ map: maze(), color: 0xffffff, roughness: 0.5, metalness: 0.3 }),
    new THREE.MeshStandardMaterial({ color: 0x8c877e, roughness: 0.3, metalness: 0.85 }),
  ]
  for (let i = 0; i < 10; i++) {
    const c = at(i), g = round(i) ? new THREE.CircleGeometry(half, 48) : new THREE.PlaneGeometry(half * 2, half * 2)
    const m = new THREE.Mesh(g, samples[i]); m.position.set(c.x, c.y, depth - 0.0012); m.name = i < 5 ? SHERLOC_SAMPLES[i] : `reference_${i - 4}`; group.add(m)
  }
  group.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = o.receiveShadow = true } })
  group.scale.setScalar(u); group.position.set(centre.x, centre.y, box.max.z + 0.001 * u)
  // Facing the target, its left is the rover's right (-x): mirror nothing, just turn to face +z (front) — already does.
  rover.add(group)
  const normal = new THREE.Vector3(0, 0, 1)
  const target: SherlocTarget = {
    group, normal, size: 0.02 * u,
    slot: i => { const c = at(i); return new THREE.Vector3(c.x, c.y, depth - 0.0012).multiplyScalar(u).add(group.position) },
  }
  rover.userData.sherloc = target
  return target
}
