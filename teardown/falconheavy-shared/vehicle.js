// The Falcon Heavy for the page: the builder (scripts/crafts/falcon-heavy.mjs) split into three bodies the stage moves
// on their own (the centre core with stage 2 and the Roadster, and the two side boosters), plus what only the page needs:
// a kerosene plume per Merlin (27) and the MVac's, LOX and RP-1 in the centre core that drain with the model, frost
// before liftoff, the entry-burn glow, one material set per part (the isolate fades the rest to a ghost) and the
// section through the axis (the +z half away; the +z side booster hides while the section is on).
import * as THREE from 'three';
import {buildFalconHeavy, FH} from '../../scripts/crafts/falcon-heavy.mjs';
import {F} from '../../scripts/crafts/falcon9.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
export {F, FH};
export const VEH_PARTS = ['centre', 'sides', 'struts', 'engines', 'legs', 'roadster'];

function liquidGeo(r, lo, y0, y1, hi) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r * Math.sin(a), y0 + (lo - y0) * Math.cos(a)));
  }
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r * Math.cos(a), y1 + (hi - y1) * Math.sin(a)));
  }
  return new THREE.LatheGeometry(pts, 48);
}
const GLOW_VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const GLOW_FRAG = `uniform vec3 uCol; uniform float uK; uniform float uPow; uniform float uY0; uniform float uY1; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){ float f = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), uPow); float h = clamp((vP.y - uY0) / max(1e-3, uY1 - uY0), 0.0, 1.0);
    float a = clamp(uK * (0.3 + 0.7 * f) * (1.0 - h), 0.0, 1.0); gl_FragColor = vec4(uCol * a, a); }`;
function glow(geo, col, pow = 1.5, y0 = -1e3, y1 = 1e3) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: {uCol: {value: new THREE.Color(col)}, uK: {value: 0}, uPow: {value: pow}, uY0: {value: y0}, uY1: {value: y1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false}));
  m.userData.noAO = true;
  m.castShadow = false;
  m.renderOrder = 6;
  return m;
}

export function buildVehicle() {
  const fh = buildFalconHeavy();
  const C = fh.centre;
  const S = fh.sides;
  const r = F.r;
  const P = F.s1;
  // the side boosters become their own roots (the stage moves them); their offset/yaw on the stack is kept here
  const sideRoots = S.map((v, i) => {
    const g = new THREE.Group();
    g.name = v.root.name;
    v.root.removeFromParent();
    v.root.position.set(0, 0, 0);
    g.add(v.root);
    g.userData.z = (i ? 1 : -1) * FH.spacing;
    return g;
  });
  const centreRoot = fh.root; // the centre core, the struts, stage 2, the fairing, the Roadster
  // ---- parts with their own materials (for the ghosting)
  const sideBlocks = S.map((v) => v.root.children.filter((c) => c.isMesh));
  const PART_OBJS = {
    centre: [C.b.shell],
    sides: S.map((v) => v.b.shell),
    struts: [fh.struts, ...sideBlocks.flat()],
    engines: [...C.b.engines, ...S.flatMap((v) => v.b.engines)],
    legs: [...C.b.legs, ...S.flatMap((v) => v.b.legs)].map((l) => l.piv),
    fins: [...C.b.fins, ...S.flatMap((v) => v.b.fins)].map((f) => f.parent),
    roadster: [C.u.g],
  };
  const clipMats = [];
  const partMats = {};
  for (const [k, objs] of Object.entries(PART_OBJS)) {
    const own = new Map();
    for (const o of objs)
      o.traverse((m) => {
        if (!m.isMesh || m.material.isShaderMaterial) return;
        const mt = m.material;
        if (!own.has(mt)) {
          const c = mt.clone();
          c.userData = {...mt.userData, base: {opacity: mt.opacity, transparent: mt.transparent}};
          own.set(mt, c);
        }
        m.material = own.get(mt);
      });
    partMats[k] = [...own.values()];
    clipMats.push(...partMats[k]);
  }
  // ---- liquids in the centre core
  const M = fh.mats;
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const liquids = [];
  const addLiquid = (mat, lo, y0, y1, hi) => {
    const m = mat.clone();
    const plane = new THREE.Plane(new V3(0, -1, 0), 0);
    const mesh = new THREE.Mesh(liquidGeo(r - 0.04, lo, y0, y1, hi), m);
    mesh.castShadow = false;
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r - 0.04, 48).rotateX(-Math.PI / 2), m);
    C.b.shell.add(mesh, cap);
    liquids.push({mesh, cap, m, plane, base: m.opacity, lo: Math.min(lo, y0), hi: Math.max(hi, y1), y0, y1});
  };
  addLiquid(M.rp1, P.rp.aft + 0.05, P.rp.rim0, P.rp.rim1 + 0.8, P.common - 0.65);
  addLiquid(M.lox, P.common - 0.55, P.rp.rim1 + 0.85, P.lox.rim1, P.lox.fwd - 0.05);
  // ---- plumes
  const SLP = {r0: 0.36, r1: 0.95, len: 13, core: '#fff3d6', mid: '#ffb24a', edge: '#ff6a1f', diam: 0.32, dense: 1.6, sheath: 0.75, flow: 60, hot: 3.2, warm: 1.4, flat: 0.55, coreW: 1.0};
  const plumesOf = (b, seed) =>
    b.engines.map((e, i) => {
      const p = plume({...SLP, seed: seed + i});
      p.position.copy(e.position);
      b.g.add(p);
      return p;
    });
  const cPl = plumesOf(C.b, 0);
  const sPl = S.map((v, k) => plumesOf(v.b, 10 + 10 * k));
  const mvacPl = plume({r0: 1.3, r1: 4.2, len: 26, core: '#fff1e0', mid: '#ffc78f', edge: '#9f8cff', diam: 0.18, dense: 0.5, sheath: 0.2, flow: 55, seed: 40});
  mvacPl.position.copy(C.u.mvac.position);
  C.u.g.add(mvacPl);
  const heatOf = (b) => {
    const h = glow(new THREE.CylinderGeometry(r * 1.35, r * 0.95, 9, 48, 1, true).translate(0, 3.5, 0), '#ff8a3c', 1.2, -1, 8);
    b.g.add(h);
    return h;
  };
  const cHeat = heatOf(C.b);
  const sHeat = S.map((v) => heatOf(v.b));
  const glowMats = clipMats.filter((m) => m.userData.glow);
  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  const setCore = (v, pl, heat, s, clock) => {
    const lit = s.lit ?? [];
    v.b.engines.forEach((e, i) => pl[i].userData.set(lit[i] ?? 0, s.widen ?? 1, clock));
    heat.material.uniforms.uK.value = s.heat ?? 0;
    heat.visible = (s.heat ?? 0) > 0.01;
    v.setLegs(s.legs ?? 0);
    v.setFins(s.fins ?? 0);
  };
  /**
   * st: {centre: {lit, left, legs, fins, heat, widen}, sides: [same ×2], mvac, widenS, fairing, pushers, frost, clock,
   *      section, focus, focusK, upperVis}
   */
  function update(st) {
    const clock = st.clock ?? 0;
    setCore(C, cPl, cHeat, st.centre ?? {}, clock);
    S.forEach((v, i) => setCore(v, sPl[i], sHeat[i], st.sides?.[i] ?? {}, clock));
    mvacPl.userData.set(st.mvac ?? 0, st.widenS ?? 2.4, clock);
    const anyLit = Math.max(0, ...(st.centre?.lit ?? []), ...(st.sides?.[0]?.lit ?? []));
    for (const mt of glowMats) mt.emissiveIntensity = 0.7 * anyLit;
    C.setFairing(Math.min(1, (st.fairing ?? 0) / 6));
    C.fair.g.visible = (st.fairing ?? 0) < 9 && (st.upperVis ?? true);
    fh.setPushers(st.pushers ?? 0);
    // liquids
    centreRoot.updateMatrixWorld(true);
    for (const l of liquids) {
      const f = Math.min(1, Math.max(0, st.centre?.left ?? 1));
      const y = l.lo + (l.hi - l.lo) * f;
      l.mesh.visible = f > 0.004;
      l.cap.visible = l.mesh.visible && y > l.y0 && y < l.y1;
      l.cap.position.y = y - 0.01;
      l.mesh.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.mesh.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.mesh.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
    }
    // the section: world plane z = c (the stage puts it through the centre core's axis)
    const sec = st.section ?? 0;
    section.constant = sec > 0.001 ? (st.sectionZ ?? 0) + 6 - sec * 6 : 1e6;
    for (const mt of clipMats) mt.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const l of liquids) l.m.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
    // isolate
    const fk = st.focusK ?? 0;
    for (const [k, mats] of Object.entries(partMats)) {
      const ghost = st.focus && VEH_PARTS.includes(st.focus) && st.focus !== k && !(st.focus === 'legs' && k === 'fins') ? fk : 0;
      for (const mt of mats) {
        const base = mt.userData.base;
        if (ghost > 0.001) {
          mt.transparent = true;
          mt.opacity = base.opacity * (1 - 0.88 * ghost);
          mt.depthWrite = ghost < 0.5;
        } else {
          mt.transparent = base.transparent;
          mt.opacity = base.opacity;
          mt.depthWrite = !base.transparent;
        }
      }
    }
    for (const l of liquids) {
      const ghost = st.focus && VEH_PARTS.includes(st.focus) && st.focus !== 'centre' ? fk : 0;
      l.m.opacity = l.base * (1 - 0.92 * ghost);
      l.m.depthWrite = false;
    }
  }
  // anchors: the builder's (centre core frame) plus each side booster's own
  const anchors = {...fh.anchors};
  const at = (name, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[name] = o;
  };
  at('sideNose', sideRoots[1], 0, P.H + 2.6, F.r * 0.8);
  at('sideFinA', sideRoots[1], F.r + 1.2, P.H - 1.0, 0.6);
  at('sideLegA', sideRoots[1], F.r + 4.2, 0.6, 0.8);
  at('sideBase', sideRoots[0], 0, 0.6, -F.r);
  at('carNose', C.u.g, 1.6, 12.6, 0.6);
  return {root: centreRoot, sides: sideRoots, s2: C.s2, fair: C.fair, centre: C, sideV: S, roadster: fh.roadster, anchors, update, section, liquids, partMats, F, FH};
}
