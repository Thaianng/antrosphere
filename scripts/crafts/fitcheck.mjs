// Fit check for a craft builder: finds parts that float (touch nothing) or stand off from what they sit on.
//   node scripts/crafts/fitcheck.mjs <builder.mjs> <exportName> [tol_m=0.012] [spacing_m=0.01]
// Every mesh's surface is sampled every `spacing` metres (world space); a part whose nearest sample on any other part
// is farther than tol is reported with that gap and the neighbour. Parts in one rigid group still count as separate
// parts, so a bolt that floats a centimetre off its plate shows up. Runs without a DOM (finish() and canvas textures
// skip). Limits: a part buried inside another (no surfaces within tol) reads as "not touching" — check those by eye.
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
// surface samples per part
const A = new T.Vector3(), B = new T.Vector3(), Cc = new T.Vector3(), P = new T.Vector3();
const samples = parts.map((o) => {
  const g = o.geometry;
  // big parts (a rocket stage) sample coarser: at most ~1/400 of their size between samples, never finer than sp
  const size = new T.Box3().setFromObject(o).getSize(new T.Vector3()).length();
  const spo = Math.max(sp, size / 400);
  const pos = g.attributes.position;
  const idx = g.index;
  const n = idx ? idx.count / 3 : pos.count / 3;
  const pts = [];
  for (let t = 0; t < n; t++) {
    const ia = idx ? idx.getX(3 * t) : 3 * t, ib = idx ? idx.getX(3 * t + 1) : 3 * t + 1, ic = idx ? idx.getX(3 * t + 2) : 3 * t + 2;
    A.fromBufferAttribute(pos, ia).applyMatrix4(o.matrixWorld);
    B.fromBufferAttribute(pos, ib).applyMatrix4(o.matrixWorld);
    Cc.fromBufferAttribute(pos, ic).applyMatrix4(o.matrixWorld);
    const L = Math.max(A.distanceTo(B), B.distanceTo(Cc), Cc.distanceTo(A));
    const k = Math.min(400, Math.max(1, Math.ceil(L / spo)));
    for (let i = 0; i <= k; i++)
      for (let j = 0; j <= k - i; j++) {
        const u = i / k, v = j / k;
        P.copy(A).multiplyScalar(1 - u - v).addScaledVector(B, u).addScaledVector(Cc, v);
        pts.push(P.x, P.y, P.z);
      }
  }
  return pts;
});
// a hash grid of every sample, tagged with its part
const cell = Math.max(tol, sp) * 1.01;
const grid = new Map();
const key = (x, y, z) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
samples.forEach((pts, pi) => {
  for (let i = 0; i < pts.length; i += 3) {
    const k = key(pts[i], pts[i + 1], pts[i + 2]);
    let c = grid.get(k);
    if (!c) grid.set(k, (c = []));
    c.push(pi, i);
  }
});
const touches = (pi) => {
  const pts = samples[pi];
  for (let i = 0; i < pts.length; i += 3) {
    const x = pts[i], y = pts[i + 1], z = pts[i + 2];
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (let c = -1; c <= 1; c++) {
          const list = grid.get(`${cx + a},${cy + b},${cz + c}`);
          if (!list) continue;
          for (let q = 0; q < list.length; q += 2) {
            if (list[q] === pi) continue;
            const o = samples[list[q]], j = list[q + 1];
            if ((o[j] - x) ** 2 + (o[j + 1] - y) ** 2 + (o[j + 2] - z) ** 2 <= tol * tol) return true;
          }
        }
  }
  return false;
};
// for the ones that do not touch: the nearest other part (coarse: every 7th sample)
const nearest = (pi) => {
  let best = Infinity, who = -1;
  const pts = samples[pi];
  const si = 3 * Math.max(1, Math.floor(pts.length / 3 / 600));
  for (let qi = 0; qi < samples.length; qi++) {
    if (qi === pi) continue;
    const o = samples[qi];
    const sj = 3 * Math.max(1, Math.floor(o.length / 3 / 600));
    for (let i = 0; i < pts.length; i += si)
      for (let j = 0; j < o.length; j += sj) {
        const d = (o[j] - pts[i]) ** 2 + (o[j + 1] - pts[i + 1]) ** 2 + (o[j + 2] - pts[i + 2]) ** 2;
        if (d < best) { best = d; who = qi; }
      }
  }
  return [Math.sqrt(best), who];
};
const bad = [];
parts.forEach((o, pi) => {
  if (touches(pi)) return;
  const [d, w] = nearest(pi);
  const c = new T.Box3().setFromObject(o).getCenter(new T.Vector3());
  bad.push({name: o.name || '(unnamed)', d, near: w >= 0 ? parts[w].name : '-', at: c});
});
console.log(`${parts.length} parts, ${samples.reduce((a, s) => a + s.length / 3, 0)} samples, ${bad.length} not touching (tol ${tol * 100} cm)`);
const seen = new Map();
for (const b of bad) {
  const k = `${b.name} — ≈${(b.d * 100).toFixed(1)} cm from ${b.near}`;
  if (!seen.has(k)) seen.set(k, {n: 0, at: b.at});
  seen.get(k).n++;
}
for (const [k, v] of seen) console.log(`  ${v.n > 1 ? v.n + ' × ' : ''}${k}  @ (${v.at.x.toFixed(2)}, ${v.at.y.toFixed(2)}, ${v.at.z.toFixed(2)})`);
