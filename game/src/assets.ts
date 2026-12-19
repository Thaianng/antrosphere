// Loaded models (built by game/tools/assets/*.py): engines and fins, the launch site, plants. Shared by every rocket, so they are never disposed.
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import type { FuelId } from './data.ts'

export interface Part { geo: T.BufferGeometry; mat: T.MeshStandardMaterial }
export const kit: Record<string, Part[]> = {}, veg: Record<string, Part[]> = {}, site: Record<string, T.Object3D> = {}
const parts = (o: T.Object3D) => { const p: Part[] = []; o.updateMatrixWorld(true); o.traverse(m => { const k = m as T.Mesh; if (k.isMesh) p.push({ geo: k.geometry.clone().applyMatrix4(k.matrixWorld), mat: k.material as T.MeshStandardMaterial }) }); return p }
export async function loadAssets(base: string, step: () => void) {
  const d = new DRACOLoader().setDecoderPath(base + 'draco/'), g = new GLTFLoader().setDRACOLoader(d), get = async (n: string) => { const r = await g.loadAsync(`${base}models/${n}.glb`); step(); return r.scene }
  const [a, b, c] = await Promise.all([get('kit'), get('veg'), get('site')])
  for (const o of a.children) kit[o.name] = parts(o)
  kit.eng_a7 = kit.eng_a7.filter(p => !/tank|line/i.test(p.mat.name))   // the peroxide bottle and long feed line would poke through a slim rocket
  for (const o of b.children) veg[o.name] = parts(o)
  for (const o of [...c.children]) site[o.name] = o
  for (const ps of Object.values(kit)) for (const { mat } of ps) { mat.side = T.DoubleSide; for (const t of [mat.map, mat.normalMap, mat.roughnessMap]) if (t) t.anisotropy = 8 }
  // leaves: crisp cut-outs, a little light through them
  for (const ps of Object.values(veg)) for (const { mat } of ps) { mat.envMapIntensity = 0.8; mat.metalness = 0; if (mat.transparent || mat.alphaTest > 0) { mat.transparent = false; mat.alphaTest = 0.42; mat.side = T.DoubleSide; mat.roughness = 0.75; mat.emissive = new T.Color(0.16, 0.2, 0.06); mat.emissiveMap = mat.map } }
  d.dispose()
}

// Real engine for each fuel (first stage, upper stage); exit radius 1, height h, part that glows
export const ENGINE: Record<FuelId, [string, string]> = { bp: ['srb', 'srb'], eth: ['eng_a7', 'eng_agena'], ker: ['eng_nk33', 'eng_mvac'], hyd: ['eng_ssme', 'eng_j2'] }
const HOT = /nozzle|bell|niobium|chamber/i
/** Solid motors have no engine block, only an ablative nozzle: turned here. */
function srb(): Part[] {
  const v = (a: number[][]) => a.map(([x, y]) => new T.Vector2(x, y)), out = new T.LatheGeometry(v([[1, 0], [1.03, 0.02], [1.02, 0.1], [0.93, 0.42], [0.8, 0.85], [0.66, 1.25], [0.52, 1.6], [0.56, 1.72], [0.78, 1.8], [0.82, 1.98], [0.74, 2.2]]), 56), inn = new T.LatheGeometry(v([[0.99, 0], [0.88, 0.42], [0.72, 0.9], [0.52, 1.4], [0.38, 1.7], [0.42, 1.95], [0.7, 2.2]]), 56), band: T.BufferGeometry[] = []
  for (const [r, y] of [[0.99, 0.22], [0.86, 0.7]]) band.push(new T.TorusGeometry(r, 0.022, 8, 56).rotateX(Math.PI / 2).translate(0, y, 0))
  const m = (c: number, r: number, me: number, n: string) => { const k = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: me, side: T.DoubleSide }); k.name = n; return k }
  return [{ geo: out, mat: m(0x55504a, 0.75, 0.1, 'nozzle outside') }, { geo: inn, mat: m(0x1b1a19, 0.9, 0, 'nozzle inside') }, ...band.map(geo => ({ geo, mat: m(0xb9b2a4, 0.4, 0.8, 'ring') }))]
}
/** The part of a geometry below height y: what a heat shield or tank would hide is not drawn (and cannot poke through a slim hull). */
function below(g: T.BufferGeometry, y: number) { const p = g.attributes.position, ix = g.index!, out: number[] = [], k = g.clone(); for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (Math.min(p.getY(a), p.getY(b), p.getY(c)) < y) out.push(a, b, c) } k.setIndex(out); return k }
/** One engine as a group; nozzle materials that can glow are added to glow. With cut, only what lies below that height; those geometries are handed to own. */
export function engineModel(fuel: FuelId, upper: boolean, glow: T.MeshStandardMaterial[], cut = Infinity, own: (g: T.BufferGeometry) => void = () => {}) {
  const id = ENGINE[fuel][upper ? 1 : 0]; kit.srb ??= srb(); const g = new T.Group(), ps = kit[id] ?? kit.srb; let h = 0
  for (const p of ps) { let mat = p.mat; if (HOT.test(mat.name)) { mat = mat.clone(); mat.emissive = new T.Color(1, 0.28, 0.06).multiplyScalar(/inside/i.test(mat.name) ? 1 : /niobium|extension/i.test(mat.name) ? 0.5 : 0); mat.emissiveIntensity = 0; glow.push(mat) } let geo = p.geo; if (cut < 1e3 && geo.index) { geo = below(geo, cut); own(geo); if (!geo.index!.count) continue } const k = new T.Mesh(geo, mat); k.castShadow = k.receiveShadow = true; g.add(k); p.geo.computeBoundingBox(); h = Math.max(h, p.geo.boundingBox!.max.y) }
  return { g, h }
}
