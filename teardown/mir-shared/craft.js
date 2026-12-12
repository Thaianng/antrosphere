// Mir for the teardown: scripts/crafts/mir.mjs (fitcheck 0) in its 1998 configuration, plus the Core's interior
// (scripts/crafts/mir-interior.mjs). Page frame = the orbit frame of the ISS page: +x velocity, +y zenith, +z the
// orbit's right. Mir flies with its long axis along the velocity (model +y -> +x, the node forward) and Kristall + the
// Docking Module toward the Earth (model -z -> -y): the shuttle-docking attitude [S MMC] [M for the other years].
//
// What the page moves:
//  - the assembly (setYear): every module's separation pivot is put where it sat on that date (mission.js PORTS), flown
//    in along the port's axis before its docking, and swung by its Lyappa arm from the axial port to a lateral one
//    (a 90° turn about the node's centre: the only centre that maps the axial port face onto a lateral one [D]);
//    hardware fitted later (Sofora, VDU, Rapana, cranes, Kvant-1's arrays, the dorsal array, Travers, the DM) is hidden
//    before its date; Soyuz / Progress are hidden in the assembly (the visiting ships changed ports too often to show);
//  - the arrays (sunward about their own axes), the Spektr collision (Progress M-34 on its path, mission.js CRASH);
//  - the Core's hull (hidden from inside), the interior (drawn when looked at), the section, the ghosting of parts.
import * as THREE from 'three';
import {buildMir, MIR} from '../../scripts/crafts/mir.mjs';
import {buildMirInterior} from '../../scripts/crafts/mir-interior.mjs';
import {PORTS, LATER, YEAR_END, CRASH_PATH} from './mission.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
// model frame -> page frame: model x (Mir +Y) -> page +z, model y (Mir -X, forward) -> page +x, model z (Mir +Z) -> +y
export const MODEL_TO_PAGE = new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0));
export const NODE = new V3(0, MIR.core.nodeC, 0); // model frame
export const PART_GROUP = {
  core: ['core'],
  kvant1: ['Kvant-1'],
  kvant2: ['Kvant-2'],
  kristall: ['Kristall'],
  spektr: ['Spektr'],
  priroda: ['Priroda'],
  visitors: ['Soyuz TM', 'Progress M'],
};
export const SECTION_Y = 0.15; // page z of the section plane: just above the Core's axis (the ceiling is page +z)

const portDir = {ax: [0, 1, 0], aft: [0, -1, 0], '+Y': [1, 0, 0], '-Y': [-1, 0, 0], '+Z': [0, 0, 1], '-Z': [0, 0, -1]};
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

export function buildCraft() {
  const mir = buildMir({year: 1998, soyuz: true, progress: true});
  for (const w of mir.wings) w.userData.rest = w.quaternion.clone();
  const holder = new THREE.Group();
  holder.name = 'Mir (page frame)';
  holder.quaternion.setFromRotationMatrix(MODEL_TO_PAGE);
  holder.add(mir.root);
  const root = new THREE.Group();
  root.add(holder);
  // the Core interior: floor on Mir's −Y side, ceiling +Y (model +x) [E FACTS §3.2]
  const IN = buildMirInterior({
    up: new V3(1, 0, 0),
    portNames: {'+x': 'CỬA SANG KVANT-2', '-x': 'CỬA SANG SPEKTR', '+z': 'CỬA SANG PRIRODA', '-z': 'CỬA SANG KRISTALL'},
  });
  IN.group.userData.interior = true;
  mir.root.add(IN.group);
  // the Core's own meshes are its hull (the interior sits inside it)
  const hulls = mir.groups.core.children.filter((o) => o !== IN.group);
  // groups by part key
  const mods = mir.groups.modules;
  const groups = {core: mir.groups.core, ...mods};
  // separation pivots and their 1998 transforms
  const piv = {};
  for (const [name, g] of Object.entries(mods)) {
    const p = g.parent;
    piv[name] = {p, pos0: p.position.clone(), q0: p.quaternion.clone()};
  }
  // hardware fitted later: [name test, from year]
  const later = [];
  mir.root.traverse((o) => {
    for (const [re, y, until] of LATER) if (re.test(o.name) && !later.some((l) => isAncestor(l.o, o))) later.push({o, y, until: until ?? 9999});
  });
  // materials per part (clones: ghosting one part leaves the others alone); the section cuts all of them
  const section = new THREE.Plane(new V3(0, 0, -1), 1e4); // keeps z <= constant: cuts the ceiling side away
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) {
      if (p === IN.group) return 'core';
      for (const [k, names] of Object.entries(PART_GROUP)) for (const n of names) if (groups[n] === p) return k;
    }
    return 'core';
  };
  const cache = new Map();
  mir.root.traverse((o) => {
    if (!o.isMesh || o.material.isShaderMaterial) return;
    const k = keyOf(o);
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const out = list.map((m0) => {
      const key = `${k}|${m0.uuid}`;
      if (!cache.has(key)) {
        const m = m0.clone();
        m.userData = {op: m.opacity, tr: m.transparent, dw: m.depthWrite};
        cache.set(key, m);
        (mats[k] ??= []).push(m);
      }
      return cache.get(key);
    });
    o.material = Array.isArray(o.material) ? out : out[0];
    o.castShadow = true;
    o.receiveShadow = true;
  });
  IN.group.traverse((o) => o.isMesh && (o.castShadow = false));

  // anchors (page frame positions computed on demand: modules move in the assembly)
  const anchorObj = {};
  for (const a of IN.anchors) {
    const o = new THREE.Object3D();
    o.position.copy(a.pos);
    mir.root.add(o);
    anchorObj[`in:${a.key}`] = o;
  }
  const inside = IN.anchors.map((a) => ({key: `in:${a.key}`, name: a.name, kind: a.kind}));
  // module anchors: the centre of each module's box, parented to the module (so a label rides along in the assembly)
  mir.root.updateMatrixWorld(true);
  const KEY = {'Kvant-1': 'kvant1', 'Kvant-2': 'kvant2', Kristall: 'kristall', Spektr: 'spektr', Priroda: 'priroda', 'Soyuz TM': 'soyuz', 'Progress M': 'progress'};
  for (const [name, g] of Object.entries({core: mir.groups.core, ...mods})) {
    const box = new THREE.Box3();
    g.traverse((o) => {
      if (o.isMesh && !isAncestor(IN.group, o) && o !== IN.group) box.expandByObject(o);
    });
    // the modules' boxes include their arrays: use the hull's middle along the module's axis instead
    const c = box.getCenter(new V3());
    const o = new THREE.Object3D();
    o.position.copy(g.worldToLocal(c.clone()));
    if (name !== 'core') {
      o.position.x = 0;
      o.position.z = 0;
      o.position.y = Math.max(2, Math.min(o.position.y, 8));
    } else o.position.set(0, 6.5, 0);
    g.add(o);
    anchorObj[KEY[name] ?? name] = o;
  }
  // a few named points on the outside (model frame)
  const at = (k, parent, pos) => {
    const o = new THREE.Object3D();
    o.position.set(...pos);
    parent.add(o);
    anchorObj[k] = o;
  };
  at('node', mir.groups.core, [0, MIR.core.nodeC, 0]);
  mir.root.traverse((o) => {
    if (/^pivot_Sofora/.test(o.name)) anchorObj.sofora = o;
    if (/^pivot_sep_Docking_Module/.test(o.name)) anchorObj.dm = o;
    if (/^pivot_Travers/.test(o.name)) anchorObj.travers = o;
    if (/damage/i.test(o.name) && !anchorObj.damage) anchorObj.damage = o;
  });
  const toPage = (p) => p.clone().applyMatrix4(MODEL_TO_PAGE);
  const walk = new THREE.CatmullRomCurve3(IN.path.map((p) => toPage(new V3(...p))).reverse(), false, 'centripetal', 0.5); // aft -> node
  const WALK_LEN = walk.getLength();

  // ---------------------------------------------------------------- the assembly
  const qTurn = (from, to) => new THREE.Quaternion().setFromUnitVectors(new V3(...portDir[from]), new V3(...portDir[to]));
  /** the pivot's transform at port `port`, derived from its 1998 one (port1998) by a turn about the node's centre */
  const atPort = (P, port1998, port, extra = 0) => {
    const q = qTurn(port1998, port);
    const pos = P.pos0.clone().sub(NODE).applyQuaternion(q).add(NODE);
    const rot = q.clone().multiply(P.q0);
    if (extra) pos.addScaledVector(new V3(...portDir[port]), extra);
    return {pos, rot};
  };
  /** in the Lyappa swing from the axial port to `to` (k 0..1): back off 0.6 m, turn 90° about the node, dock */
  const swing = (P, port1998, to, k) => {
    const back = 0.6 * Math.sin(Math.PI * Math.min(1, k * 1.0));
    const a = ease(k);
    const full = qTurn('ax', to);
    const q = new THREE.Quaternion().slerp(full, a); // from identity (axial) toward the lateral port
    const ax = atPort(P, port1998, 'ax');
    const pos = ax.pos.clone().addScaledVector(new V3(0, 1, 0), back).sub(NODE).applyQuaternion(q).add(NODE);
    return {pos, rot: q.clone().multiply(ax.rot)};
  };
  let lastYear = null;
  /** y: decimal year (or null: the 1998 station as built); visitors: show Soyuz / Progress */
  const setYear = (y, visitors = true) => {
    if (y === lastYear) return;
    lastYear = y;
    const yy = y ?? YEAR_END;
    for (const [name, P] of Object.entries(piv)) {
      const plan = PORTS[name];
      if (!plan) {
        P.p.visible = y === null ? true : visitors;
        continue;
      }
      if (y === null) {
        P.p.visible = true;
        P.p.position.copy(P.pos0);
        P.p.quaternion.copy(P.q0);
        continue;
      }
      // plan: [{t0, t1, kind: 'arrive'|'swing'|'move'|'dock', port, from, to}] in time order; port1998 = plan.home
      const ev = plan.steps;
      let st = null;
      if (yy < ev[0].t0) {
        P.p.visible = false;
        continue;
      }
      P.p.visible = true;
      for (const e of ev) {
        if (yy < e.t0) break;
        st = e;
      }
      const k = st.t1 > st.t0 ? Math.min(1, (yy - st.t0) / (st.t1 - st.t0)) : 1;
      let T;
      if (st.kind === 'arrive') T = atPort(P, plan.home, st.port, 30 * (1 - ease(k)) ** 2);
      else if (st.kind === 'swing') T = swing(P, plan.home, st.to, k);
      else if (st.kind === 'unswing') {
        // lateral -> axial: the swing run backwards
        T = swing(P, plan.home, st.from, 1 - k);
      } else T = atPort(P, plan.home, st.port);
      P.p.position.copy(T.pos);
      P.p.quaternion.copy(T.rot);
    }
    for (const l of later) l.o.visible = y === null || (yy >= l.y && yy < l.until);
  };

  // the collision: Progress M-34's pivot along CRASH_PATH (page frame), Spektr's +Z array straight until the impact
  const dmg = anchorObj.damage;
  const dmgRest = dmg ? {x: dmg.rotation.x, z: dmg.rotation.z} : null;
  const setDamage = (k) => {
    if (!dmg) return;
    dmg.rotation.x = dmgRest.x * k;
    dmg.rotation.z = dmgRest.z * k;
  };
  const PAGE_TO_MODEL = new THREE.Matrix4().copy(MODEL_TO_PAGE).invert();
  const pathAt = (c) => {
    const P = CRASH_PATH;
    if (c <= P[0][0]) return new V3(...P[0][1]);
    for (let i = 0; i < P.length - 1; i++) {
      const [a, pa] = P[i];
      const [b, pb] = P[i + 1];
      if (c <= b) {
        // Catmull-Rom through the neighbours (uniform in the segment's parameter)
        const p0 = new V3(...(P[i - 1] ?? P[i])[1]);
        const p3 = new V3(...(P[i + 2] ?? P[i + 1])[1]);
        const u = (c - a) / (b - a);
        const A = new V3(...pa);
        const B = new V3(...pb);
        const u2 = u * u;
        const u3 = u2 * u;
        return new V3()
          .addScaledVector(p0, -0.5 * u3 + u2 - 0.5 * u)
          .addScaledVector(A, 1.5 * u3 - 2.5 * u2 + 1)
          .addScaledVector(B, -1.5 * u3 + 2 * u2 + 0.5 * u)
          .addScaledVector(p3, 0.5 * u3 - 0.5 * u2);
      }
    }
    return new V3(...P[P.length - 1][1]);
  };
  const prog = piv['Progress M'];
  const setCrash = (c) => {
    if (c === null || c === undefined || !prog) {
      if (prog) {
        prog.p.position.copy(prog.pos0);
        prog.p.quaternion.copy(prog.q0);
      }
      return;
    }
    const p = pathAt(c).applyMatrix4(PAGE_TO_MODEL);
    prog.p.position.copy(p);
    // nose-first toward the aft port's direction, pitched down along the path; a slow tumble after the hit [M]
    const q = prog.q0.clone();
    if (c > 0) q.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0.3, 0.2, 1).normalize(), Math.min(c, 120) * 0.9 * D2R));
    prog.p.quaternion.copy(q);
    prog.p.visible = true;
  };

  let lastSun = null;
  /**
   * st: {year (decimal | null), visitors, sun: [x,y,z] page frame | null, inside, section 0..1, interior, focus, focusK}
   */
  const update = (st) => {
    lastYear = st.crash !== null && st.crash !== undefined ? undefined : lastYear;
    setYear(st.year ?? null, st.visitors ?? true);
    setCrash(st.crash);
    const yy = st.year ?? null;
    setDamage(st.crash !== null && st.crash !== undefined ? Math.min(1, Math.max(0, st.crash / 1.5)) : yy !== null && yy < 1997.48 ? 0 : 1);
    // arrays: each wing turns about its own axis toward the Sun (studio: a fixed 20°)
    const sKey = st.sun ? st.sun.map((v) => v.toFixed(3)).join() : 'studio';
    if (sKey !== lastSun) {
      lastSun = sKey;
      root.updateMatrixWorld(true);
      aimArrays(mir, holder, st.sun ? new V3(...st.sun) : null);
    }
    const inside = !!st.inside;
    for (const h of hulls) h.visible = !inside;
    const sec = (st.section ?? 0) > 0.001;
    IN.group.visible = inside || sec || !!st.interior;
    section.constant = sec ? SECTION_Y + (1 - st.section) * 30 : 1e4;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && st.focus !== k ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.9 * ghost);
        m.depthWrite = ghost < 0.5 && m.userData.dw !== false;
      }
    }
  };
  const anchorPos = (key) => {
    const o = anchorObj[key];
    return o ? o.getWorldPosition(new V3()) : null;
  };
  const modulePos = (name, out = new V3()) => {
    const g = groups[name];
    if (!g) return out.set(0, 0, 0);
    return new THREE.Box3().setFromObject(g).getCenter(out);
  };
  return {root, holder, mir, groups, pathAt, anchors: anchorObj, anchorObj, anchorPos, inside, section, update, mats, walk, WALK_LEN, modulePos, setYear, piv, IN};
}

function isAncestor(a, o) {
  for (let p = o.parent; p; p = p.parent) if (p === a) return true;
  return false;
}
/** turn every wing about its own long axis so its cells face the Sun as well as that axis allows */
function aimArrays(mir, holder, sunPage) {
  for (const w of mir.wings) {
    const rest = w.userData.rest;
    let ang = 20 * D2R; // studio pose
    if (sunPage) {
      // the Sun in the wing's rest frame (its parent's world frame times the rest rotation); cells face local +z
      const m = new THREE.Matrix4().copy(w.parent.matrixWorld).multiply(new THREE.Matrix4().makeRotationFromQuaternion(rest));
      const s = sunPage.clone().transformDirection(new THREE.Matrix4().copy(m).invert());
      ang = Math.atan2(s.x, s.z);
    }
    w.quaternion.copy(rest).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), ang));
  }
  void holder;
}
