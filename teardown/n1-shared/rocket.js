// The N1-L3 for the page: Antrosphere's builder (scripts/crafts/n1.mjs) plus what only the page needs: per-part materials
// (ghosting, the section), the six spheres' liquid levels, a short ray-marched flame per NK-15 (so a dead engine reads as
// a dark hole in the ring) and one merged column under them, the B and V engines, the chambers' glow, the tail fire (3L),
// the burst of No. 4 (7L), the top tearing off (6L), the escape tower pulling the LOK away, the LK's legs (studio only).
// update(s) poses everything from the flight state and the display state; nothing keeps time of its own.
import * as THREE from 'three';
import {buildN1, engPos, MAT, N1} from '../../scripts/crafts/n1.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
/** the parts the console isolates, and the groups each one keeps solid */
export const PART_GROUPS = {
  blockA: ['blockA', 'latticeAB'],
  engines: ['blockA'],
  blockB: ['blockB', 'latticeBV'],
  blockV: ['blockV'],
  l3: ['blokG', 'blokD', 'adapter', 'lok', 'fairing'],
  lk: ['lk'],
};
/** level(f) -> y for a lathed volume (bottom apex to top apex) */
function levelOf(profile) {
  const ys = profile.map((p) => p[1]);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const rAt = (y) => {
    let r = 0;
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, ya] = profile[i];
      const [rb, yb] = profile[i + 1];
      if ((y >= ya && y <= yb) || (y <= ya && y >= yb)) r = Math.max(r, ra + ((rb - ra) * (y - ya)) / (yb - ya || 1));
    }
    return r;
  };
  const n = 300;
  const tab = [[y0, 0]];
  let acc = 0;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * (i - 0.5)) / n;
    const r = rAt(y);
    acc += Math.PI * r * r;
    tab.push([y0 + ((y1 - y0) * i) / n, acc]);
  }
  for (const t of tab) t[1] /= acc;
  return {
    rAt,
    level(f) {
      if (f <= 0.0005) return y0 - 0.05;
      if (f >= 0.9995) return y1 + 0.05;
      let i = 0;
      while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
      const [ya, fa] = tab[i];
      const [yb, fb] = tab[i + 1];
      return ya + ((yb - ya) * (f - fa)) / Math.max(1e-9, fb - fa);
    },
  };
}

export function buildRocket() {
  const M = MAT();
  M.white.envMapIntensity = 0.55;
  const n1 = buildN1({mat: M});
  const {root, groups: G, engines, tanks, anchors} = n1;

  // ---- materials: one clone per group (ghosting, the section); the liquids keep theirs (their level planes)
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const liquids = [];
  for (const [key, m] of Object.entries(tanks)) {
    const mat = m.material.clone();
    mat.userData.base = {opacity: mat.opacity, transparent: mat.transparent};
    m.material = mat;
    const lv = levelOf(m.userData.profile);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), mat);
    cap.castShadow = false;
    m.parent.add(cap);
    cap.position.copy(m.position);
    // the cut face: a cut sphere shows its hollow back and reads as a whole ball, so the section gets a flat face of
    // liquid on the cut plane (the tank's profile mirrored), clipped only by the level
    const prof = m.userData.profile;
    const sh = new THREE.Shape();
    prof.forEach(([r, y], i) => (i ? sh.lineTo(r, y) : sh.moveTo(r, y)));
    for (let i = prof.length - 1; i >= 0; i--) sh.lineTo(-prof[i][0], prof[i][1]);
    const faceMat = mat.clone();
    faceMat.side = THREE.DoubleSide;
    faceMat.transparent = false;
    faceMat.opacity = 1;
    faceMat.userData.base = {opacity: 1, transparent: false};
    const face = new THREE.Mesh(new THREE.ShapeGeometry(sh, 4), faceMat);
    face.position.copy(m.position);
    face.position.z += 0.01;
    face.castShadow = false;
    m.parent.add(face);
    liquids.push({key, m, cap, lv, plane: new THREE.Plane(new V3(0, -1, 0), 0), mat, face, faceMat});
  }
  const liqMats = new Set(liquids.map((l) => l.mat));
  const clipMats = [];
  const glowMats = [];
  for (const [k, g] of Object.entries(G)) {
    const set = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || liqMats.has(o.material)) return;
      const m = o.material;
      if (!set.has(m)) {
        const c = m.clone();
        c.side = c.side === THREE.BackSide ? THREE.BackSide : THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        c.userData.src = m; // the livery changes the source's colour; the clone follows each frame
        set.set(m, c);
      }
      o.material = set.get(m);
    });
    g.userData.mats = [...set.values()];
    for (const m of g.userData.mats) clipMats.push(m);
  }
  // every engine has its own inner material (its glow follows its own state)
  const engInner = (e) => e.userData.inner.material;
  for (const list of [engines.A, engines.B, engines.V]) for (const e of list) glowMats.push(engInner(e));

  // ---- exhaust. NK-15 (kerosene, oxidiser-rich preburner): a bright gold core, an orange sheath; 30 short flames at
  // the exits, one merged column below them (the plumes run together within a few metres [S SID: the base flow])
  const engFlame = (seed) => plume({r0: 0.7, r1: 1.7, len: 11, core: '#fff3d6', mid: '#ffbe58', edge: '#ee6a22', diam: 0.35, dense: 2.2, sheath: 0.9, flow: 60, seed, hot: 3.0, warm: 1.3, flat: 0.55, coreW: 1.1});
  const aFlames = engines.A.map((e, i) => {
    const p = engFlame(3 + i);
    p.position.set(e.position.x, 0.04, e.position.z);
    G.blockA.add(p);
    return p;
  });
  const column = plume({r0: 7.6, r1: 13, len: 120, core: '#fff1d0', mid: '#ffb24a', edge: '#e05a1c', diam: 0.1, dense: 0.5, sheath: 1.0, flow: 90, seed: 61, hot: 2.6, warm: 1.3, flat: 0.5, coreW: 0.9});
  column.position.y = -6;
  G.blockA.add(column);
  const bFlames = engines.B.map((e, i) => {
    const p = plume({r0: 0.92, r1: 2.6, len: 18, core: '#fff3d6', mid: '#ffc46a', edge: '#ee7a30', diam: 0.4, dense: 1.0, sheath: 0.5, flow: 50, seed: 40 + i, hot: 2.6, warm: 1.1});
    p.position.set(e.position.x, e.position.y, e.position.z);
    G.blockB.add(p);
    return p;
  });
  // the tail fire (3L from T+54.5): flames licking out of the aft bay round the skirt
  const tailFire = [0, 1, 2, 3, 4, 5].map((k) => {
    const p = plume({r0: 1.2, r1: 3.2, len: 14, core: '#fff0c8', mid: '#ff9c3a', edge: '#d24a14', diam: 0, dense: 1.4, sheath: 1.0, flow: 30, seed: 80 + k, hot: 2.2, warm: 1.2, flat: 0.45, coreW: 0.7});
    const a = (k / 6) * Math.PI * 2 + 0.3;
    p.position.set(Math.cos(a) * 6.8, 3.5, Math.sin(a) * 6.8);
    p.rotation.z = Math.cos(a) * 0.5;
    p.rotation.x = -Math.sin(a) * 0.5;
    G.blockA.add(p);
    return p;
  });
  // No. 4's burst (7L): a short white jet sideways out of the skirt
  const burst = plume({r0: 0.6, r1: 4.5, len: 16, core: '#ffffff', mid: '#ffd28a', edge: '#ff7a2a', diam: 0, dense: 3, sheath: 1, flow: 80, seed: 99, hot: 3.4, warm: 1.4, flat: 0.6, coreW: 1.2});
  {
    const [x, z] = engPos(4);
    burst.position.set(x * 1.05, 1.6, z * 1.05);
    burst.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(x, -0.4, z).normalize());
    G.blockA.add(burst);
  }
  // the escape tower's motors (pulling up and away)
  const sasF = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const p = plume({r0: 0.12, r1: 1.4, len: 9, core: '#fff7e6', mid: '#ffd27a', edge: '#ff9a48', diam: 0.2, dense: 2.2, sheath: 0.8, flow: 60, seed: 70 + k, hot: 3.2, warm: 1.4, flat: 0.8});
    p.position.set(Math.cos(a) * 0.62, 95.4, Math.sin(a) * 0.62);
    p.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(Math.cos(a) * 0.5, -0.86, Math.sin(a) * 0.5).normalize());
    G.fairing.add(p);
    return p;
  });
  const flames = [...aFlames, column, ...bFlames, ...tailFire, burst, ...sasF];
  for (const p of flames) p.children[0].material.clipping = false;

  // explode: the stack pulls apart upward
  const EXPLODE = {blockA: 0, latticeAB: 0, blockB: 9, latticeBV: 9, blockV: 17, blokG: 25, blokD: 31, adapter: 37, lk: 37, lok: 45, fairing: 56};
  const lkRoot = G.lk.userData.lk;

  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  /** s: flight state (flight.js stateAt) + display: section, explode, focus, focusK, clock, widen, legs, livery */
  function update(s) {
    const ex = s.explode ?? 0;
    const sec = s.section ?? 0;
    const clock = s.clock ?? s.t;
    const widen = s.widen ?? 1;
    n1.setLivery(s.fl);
    for (const m of clipMats) if (m.userData.src && m.color) m.color.copy(m.userData.src.color);
    n1.setLegs(s.legs ?? 0);
    // ---- poses
    for (const [k, g] of Object.entries(G)) g.position.set(0, (EXPLODE[k] ?? 0) * ex, 0), g.rotation.set(0, 0, 0);
    // 6L: Block V + L3 tear off at the B/V lattice (T+48) and fall away tumbling
    const top = ['latticeBV', 'blockV', 'blokG', 'blokD', 'adapter', 'lk', 'lok', 'fairing'];
    if (s.broken > 0) {
      const b = s.broken;
      for (const k of top) {
        G[k].position.x += 1.5 * b * b;
        G[k].position.y += -4.0 * b * b;
        G[k].rotation.z += 0.08 * b * b;
      }
    }
    // the escape tower: the fairing head with the LOK (the descent module rides inside) at ~10 g for 3 s, then coasts
    if (s.sas > 0) {
      const u = s.sas;
      const y = u < 3 ? 0.5 * 95 * u * u : 0.5 * 95 * 9 + 285 * (u - 3) - 4.9 * (u - 3) ** 2;
      for (const k of ['lok', 'fairing']) {
        G[k].position.y += y;
        G[k].position.x += 1.2 * u * u;
        G[k].rotation.z += -0.03 * u * u;
      }
    }
    // 7L: the tail bursts; Block A is gone into the fireball, the rest tumbles above it
    const boomK = s.fl === '7L' && s.sinceBoom > 0 ? s.sinceBoom : 0;
    G.blockA.visible = !(boomK > 0.45);
    G.latticeAB.visible = G.blockA.visible;
    if (boomK > 0) {
      for (const k of ['blockB', 'latticeBV', 'blockV', 'blokG', 'blokD', 'adapter', 'lk', 'lok', 'fairing']) {
        G[k].rotation.z += -0.02 * boomK * boomK;
        G[k].position.y += 6 * boomK;
      }
    }
    // 5L: after the fall the rocket is the fireball
    root.visible = !(s.fl === '5L' && s.sinceBoom > 0.35);
    // ---- liquids: Block A drains with the propellant burnt; B and V full
    const used = Math.max(0, 2.75e6 - s.m) / 1.75e6;
    const fill = {aLox: 1 - used, aKer: 1 - used};
    for (const l of liquids) {
      const f = clamp01(fill[l.key] ?? (s.fills?.[l.key] ?? 0.97));
      const y = l.lv.level(f);
      l.m.visible = f > 0.001;
      l.cap.visible = l.m.visible && f < 0.999;
      const rr = l.lv.rAt(y - 0.002);
      l.cap.scale.set(Math.max(0.001, rr), 1, Math.max(0.001, rr));
      l.cap.position.set(l.m.position.x, y - 0.004, l.m.position.z);
      l.m.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.m.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.m.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
    }
    // ---- flames
    const E = s.engines;
    const flick = (i) => 1 + 0.05 * Math.sin(clock * 31 + i * 1.7);
    let sum = 0;
    aFlames.forEach((p, i) => {
      const k = E[i].k * (E[i].s === 'ok' || E[i].k > 0 ? 1 : 0);
      sum += k;
      p.userData.set(k * flick(i), widen * 0.9, clock + i * 0.13);
      engInner(engines.A[i]).emissiveIntensity = 1.3 * k;
    });
    const ka = sum / 30;
    column.userData.set(ka * (s.lifted ? 1 : smooth((s.t + 2) / 2)), widen, clock);
    column.scale.y *= 0.4 + 0.6 * clamp01(ka * 1.4);
    for (const p of bFlames) p.userData.set(0, 1, clock);
    for (const e of [...engines.B, ...engines.V]) engInner(e).emissiveIntensity = 0;
    const tf = s.tailFire ?? 0;
    tailFire.forEach((p, i) => p.userData.set(tf * (0.7 + 0.3 * Math.sin(clock * 5 + i)), 1, clock + i));
    const bk = s.fl === '7L' && s.t > 106.93 ? 1 - smooth((s.t - 107.15) / 0.25) : 0;
    burst.userData.set(bk, 1, clock);
    sasF.forEach((p, i) => p.userData.set(s.sas > 0 && s.sas < 3.2 ? 1 : 0, 1.2, clock + i));
    // ---- section: the +z half cut away (the cut faces the cameras at az ~0)
    section.constant = sec > 0.001 ? 120 - sec * 120 : 1e6;
    for (const m of clipMats) m.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const l of liquids) {
      l.mat.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
      l.faceMat.clippingPlanes = [l.plane];
      l.face.visible = sec > 0.97 && l.m.visible;
    }
    // ---- isolate: everything but the focused part fades to a ghost
    const fk = s.focusK ?? 0;
    const keep = s.focus ? PART_GROUPS[s.focus] ?? [] : null;
    for (const [k, g] of Object.entries(G)) {
      const ghost = keep && !keep.includes(k) ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.92 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
      g.traverse((o) => {
        if (o.isMesh && !o.material.isShaderMaterial) o.castShadow = !(ghost > 0.5);
      });
    }
    for (const l of liquids) {
      const k = Object.entries(G).find(([, g]) => g === l.m.parent || g === l.m.parent?.parent)?.[0];
      const ghost = keep && k && !keep.includes(k) ? fk : 0;
      l.mat.opacity = l.mat.userData.base.opacity * (1 - 0.92 * ghost);
      l.faceMat.transparent = ghost > 0.001;
      l.faceMat.opacity = 1 - 0.92 * ghost;
      l.faceMat.depthWrite = ghost < 0.5;
    }
  }
  return {root, groups: G, anchors, update, section, engines, flames, n1, EXPLODE, lkRoot, N1};
}
