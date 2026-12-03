// Fit check for a craft builder: finds parts that float (touch nothing) or stand off from what they sit on.
//   node scripts/crafts/fitcheck.mjs <builder.mjs> <exportName> [tol_m=0.012] [spacing_m=0.01]
// Every mesh's surface is sampled (about every `spacing` metres, at most ~60k points a part); each sample is measured
// against the real triangles of every other part near it (a coarse grid of triangles, exact point-triangle distance), so
// a big shell counts as touching wherever its surface is, however coarse its samples. Contact is symmetric: when a small
// part touches a shell, the shell touches it too. A part with no other part within tol is reported with its nearest
// neighbour and the gap. Parts in one rigid group still count as separate parts, so a bolt that floats a centimetre off
// its plate shows up. Runs without a DOM (finish() and canvas textures skip). Limits: a part buried wholly inside
// another (no surfaces within tol) reads as "not touching" — check those by eye.
// Report-only: a part meant to stand free (a plume, a beam, a label anchor) can be listed in SKIP below.
import * as T from 'three';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const [file, name, tolArg, spArg] = process.argv.slice(2);
const tol = Number(tolArg ?? 0.012);
const sp = Number(spArg ?? 0.01);
const SKIP = /plume|flame|glow/i;
const mod = await import(pathToFileURL(path.resolve(file)).href);
const out = mod[name]();
const root = out.root ?? out;
root.updateMatrixWorld(true);

const parts = [];
root.traverse((o) => {
  if (!o.isMesh || SKIP.test(o.name)) return;
  for (let p = o; p; p = p.parent) if (!p.visible) return;
  if (o.material?.isShaderMaterial || o.material?.transparent && o.material.opacity < 0.2) return;
  parts.push(o);
});

// world-space triangles per part: Float64Array of 9 per triangle
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), P = new T.Vector3();
const tris = parts.map((o) => {
  const g = o.geometry, pos = g.attributes.position, idx = g.index;
  const n = idx ? idx.count / 3 : pos.count / 3;
  const t = new Float64Array(n * 9);
  for (let i = 0; i < n; i++) {
    const v = [idx ? idx.getX(3 * i) : 3 * i, idx ? idx.getX(3 * i + 1) : 3 * i + 1, idx ? idx.getX(3 * i + 2) : 3 * i + 2];
    v.forEach((vi, k) => { P.fromBufferAttribute(pos, vi).applyMatrix4(o.matrixWorld); t[9 * i + 3 * k] = P.x; t[9 * i + 3 * k + 1] = P.y; t[9 * i + 3 * k + 2] = P.z })
  }
  return t;
});

// a coarse grid of triangles (each triangle in every cell its bounds overlap, grown by tol)
const cell = Number(process.env.FIT_CELL ?? 0.25); // big scenes (a launch site): FIT_CELL=2
const grid = new Map();
const ck = (x, y, z) => `${x},${y},${z}`;
tris.forEach((t, pi) => {
  for (let i = 0; i < t.length; i += 9) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let k = 0; k < 3; k++) for (let a = 0; a < 3; a++) { const v = t[i + 3 * k + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v }
    const c0 = lo.map((v) => Math.floor((v - tol) / cell)), c1 = hi.map((v) => Math.floor((v + tol) / cell));
    for (let x = c0[0]; x <= c1[0]; x++) for (let y = c0[1]; y <= c1[1]; y++) for (let z = c0[2]; z <= c1[2]; z++) {
      const key = ck(x, y, z);
      let l = grid.get(key);
      if (!l) grid.set(key, (l = []));
      l.push(pi, i);
    }
  }
});

const tri = new T.Triangle(), Q = new T.Vector3();
const distTo = (t, i, p) => {
  tri.a.set(t[i], t[i + 1], t[i + 2]); tri.b.set(t[i + 3], t[i + 4], t[i + 5]); tri.c.set(t[i + 6], t[i + 7], t[i + 8]);
  tri.closestPointToPoint(p, Q);
  return Q.distanceTo(p);
};

// surface samples of one part (barycentric grid per triangle), at most ~60k
function samplesOf(pi) {
  const t = tris[pi];
  let area = 0;
  for (let i = 0; i < t.length; i += 9) {
    A.set(t[i], t[i + 1], t[i + 2]); B.set(t[i + 3], t[i + 4], t[i + 5]); C.set(t[i + 6], t[i + 7], t[i + 8]);
    area += B.clone().sub(A).cross(C.clone().sub(A)).length() / 2;
  }
  const spo = Math.max(sp, Math.sqrt(area / 60000));
  const pts = [];
  for (let i = 0; i < t.length; i += 9) {
    A.set(t[i], t[i + 1], t[i + 2]); B.set(t[i + 3], t[i + 4], t[i + 5]); C.set(t[i + 6], t[i + 7], t[i + 8]);
    const L = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A));
    const k = Math.min(200, Math.max(1, Math.ceil(L / spo)));
    for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) {
      const u = a / k, v = b / k;
      pts.push(A.x * (1 - u - v) + B.x * u + C.x * v, A.y * (1 - u - v) + B.y * u + C.y * v, A.z * (1 - u - v) + B.z * u + C.z * v);
    }
  }
  return pts;
}

// which parts each part touches (symmetric)
const touch = parts.map(() => new Set());
const near = parts.map(() => ({d: Infinity, who: -1}));
parts.forEach((o, pi) => {
  const pts = samplesOf(pi);
  for (let s = 0; s < pts.length; s += 3) {
    P.set(pts[s], pts[s + 1], pts[s + 2]);
    const l = grid.get(ck(Math.floor(P.x / cell), Math.floor(P.y / cell), Math.floor(P.z / cell)));
    if (!l) continue;
    for (let q = 0; q < l.length; q += 2) {
      const qi = l[q];
      if (qi === pi || touch[pi].has(qi)) continue;
      const d = distTo(tris[qi], l[q + 1], P);
      if (d <= tol) { touch[pi].add(qi); touch[qi].add(pi) }
      else if (d < near[pi].d) near[pi] = {d, who: qi};
    }
  }
});

const bad = [];
parts.forEach((o, pi) => {
  if (touch[pi].size) return;
  const c = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
  const {d, who} = near[pi];
  bad.push({name: o.name || '(unnamed)', d, near: who >= 0 ? parts[who].name : '- (nothing within 25 cm)', at: c});
});
console.log(`${parts.length} parts, ${bad.length} not touching (tol ${tol * 100} cm)`);
const seen = new Map();
for (const b of bad) {
  const k = `${b.name} — ${isFinite(b.d) ? '≈' + (b.d * 100).toFixed(1) + ' cm' : '>25 cm'} from ${b.near}`;
  if (!seen.has(k)) seen.set(k, {n: 0, at: b.at});
  seen.get(k).n++;
}
for (const [k, v] of seen) console.log(`  ${v.n > 1 ? v.n + ' × ' : ''}${k}  @ (${v.at.x.toFixed(2)}, ${v.at.y.toFixed(2)}, ${v.at.z.toFixed(2)})`);
