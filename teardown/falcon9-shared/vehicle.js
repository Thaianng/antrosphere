// The Falcon 9 for the page: the builder (scripts/crafts/falcon9.mjs) plus what only the page needs: a plume per
// Merlin (kerosene: a yellow-white core, an orange, sooty sheath), the MVac's long pale plume, the bells' glow, LOX
// and RP-1 that drain with the flight model, frost on the LOX tank before liftoff, the entry-burn heating on the base,
// one material set per part (the isolate fades the rest to a ghost), the section through the axis (the +z half away),
// the crush cores lit when the section is on. update(s) poses it.
import * as THREE from 'three';
import {buildFalcon9, F} from '../../scripts/crafts/falcon9.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
export {F};
export const VEH_PARTS = ['stage', 'engines', 'fins', 'legs', 'upper'];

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
function frostMap() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 1024);
  let s = 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 700; i++) {
    const x = rnd() * 256;
    const y = rnd() * 1024;
    const r = 4 + rnd() * 24;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${0.2 + 0.4 * rnd()})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(255,255,255,${0.1 + 0.25 * rnd()})`;
    g.fillRect(rnd() * 256, rnd() * 1024, 1 + rnd() * 2, 30 + rnd() * 160);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildVehicle() {
  const v = buildFalcon9();
  const {b, u, fair, mats: M} = v;
  const P = F.s1;
  const r = F.r;
  // ---- parts, each with its own materials for the ghosting
  const PART_OBJS = {
    stage: [b.shell],
    engines: b.engines,
    fins: [...b.fins.map((f) => f.parent)],
    legs: b.legs.map((l) => l.piv),
    upper: [u.g],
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
  // the pods and the base items not in a part list keep the shared materials: put them under 'stage' too
  // ---- liquids: RP-1 below, LOX above, levels from the flight model
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const liquids = [];
  const addLiquid = (mat, lo, y0, y1, hi, key) => {
    const m = mat.clone();
    const plane = new THREE.Plane(new V3(0, -1, 0), 0);
    const mesh = new THREE.Mesh(liquidGeo(r - 0.04, lo, y0, y1, hi), m);
    mesh.castShadow = false;
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r - 0.04, 48).rotateX(-Math.PI / 2), m);
    b.shell.add(mesh, cap);
    liquids.push({mesh, cap, m, plane, key, base: m.opacity, lo: Math.min(lo, y0), hi: Math.max(hi, y1), y0, y1});
  };
  addLiquid(M.rp1, P.rp.aft + 0.05, P.rp.rim0, P.rp.rim1 + 0.8, P.common - 0.65, 'rp1');
  addLiquid(M.lox, P.common - 0.55, P.rp.rim1 + 0.85, P.lox.rim1, P.lox.fwd - 0.05, 'lox');
  // ---- frost on the LOX tank (subcooled to 66.5 K [S]) until a while after liftoff
  const fm = frostMap();
  const frostMat = new THREE.MeshStandardMaterial({color: '#f4f7fa', roughness: 0.9, metalness: 0, transparent: true, alphaMap: fm, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  if (fm) fm.repeat.set(3, 3);
  const frost = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.012, r + 0.012, P.lox.rim1 - P.rp.rim1 - 1.4, 64, 1, true).translate(0, (P.lox.rim1 + P.rp.rim1 + 1.4) / 2, 0), frostMat);
  frost.castShadow = false;
  b.shell.add(frost);
  clipMats.push(frostMat);
  // ---- plumes: kerosene at sea level, the MVac's
  const SLP = {r0: 0.36, r1: 0.95, len: 13, core: '#fff3d6', mid: '#ffb24a', edge: '#ff6a1f', diam: 0.32, dense: 1.6, sheath: 0.75, flow: 60, hot: 3.2, warm: 1.4, flat: 0.55, coreW: 1.0};
  const pl = b.engines.map((e, i) => {
    const p = plume({...SLP, seed: i});
    p.position.copy(e.position);
    b.g.add(p);
    return p;
  });
  const mvacPl = plume({r0: 1.3, r1: 4.2, len: 26, core: '#fff1e0', mid: '#ffc78f', edge: '#9f8cff', diam: 0.18, dense: 0.5, sheath: 0.2, flow: 55, seed: 40});
  mvacPl.position.copy(u.mvac.position);
  u.g.add(mvacPl);
  // ---- entry heating: the plume and the shock wrapped round the base in the entry burn, a glow on the Octaweb
  const heat = glow(new THREE.CylinderGeometry(r * 1.35, r * 0.95, 9, 48, 1, true).translate(0, 3.5, 0), '#ff8a3c', 1.2, -1, 8);
  b.g.add(heat);
  const glowMats = clipMats.filter((m) => m.userData.glow);
  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  /** st: {lit[9], mvac, left, frost, legs, fins, fairing, finTwist, heat, widen, clock, section, focus, focusK} */
  function update(st) {
    const clock = st.clock ?? 0;
    const lit = st.lit ?? [];
    b.engines.forEach((e, i) => pl[i].userData.set(lit[i] ?? 0, st.widen ?? 1, clock));
    mvacPl.userData.set(st.mvac ?? 0, st.widenS ?? 2.4, clock);
    for (const mt of glowMats) mt.emissiveIntensity = 0.7 * Math.max(...lit, 0);
    heat.material.uniforms.uK.value = st.heat ?? 0;
    heat.visible = (st.heat ?? 0) > 0.01;
    v.setLegs(st.legs ?? 0);
    v.setFins(st.fins ?? 0);
    v.setFairing(Math.min(1, (st.fairing ?? 0) / 6));
    fair.g.visible = (st.fairing ?? 0) < 9 && (st.upperVis ?? true);
    b.fins.forEach((f, i) => (f.rotation.x = (st.finTwist ?? 0) * (i % 2 ? -1 : 1)));
    // frost
    frostMat.opacity = st.frost ?? 0;
    frost.visible = (st.frost ?? 0) > 0.01;
    // liquids
    v.root.updateMatrixWorld(true);
    for (const l of liquids) {
      const f = Math.min(1, Math.max(0, st.left ?? 1));
      // a fill fraction → a level, linear over the tank (MODEL: domes not volume-weighted); with what is left after
      // MECO (~4 %) the last litres sit in the bottom dome
      const y = l.lo + (l.hi - l.lo) * f;
      l.mesh.visible = f > 0.004;
      l.cap.visible = l.mesh.visible && y > l.y0 && y < l.y1;
      l.cap.position.y = y - 0.01;
      l.mesh.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.mesh.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.mesh.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
    }
    // section: world plane z = 0, the +z half away
    const sec = st.section ?? 0;
    section.constant = sec > 0.001 ? 6 - sec * 6 : 1e6;
    for (const mt of clipMats) mt.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const l of liquids) l.m.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
    for (const lg of b.legs) lg.leg.userData.crush.visible = sec > 0.3;
    // isolate
    const fk = st.focusK ?? 0;
    for (const [k, mats] of Object.entries(partMats)) {
      const ghost = st.focus && VEH_PARTS.includes(st.focus) && st.focus !== k ? fk : 0;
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
      const ghost = st.focus && VEH_PARTS.includes(st.focus) && st.focus !== 'stage' ? fk : 0;
      l.m.opacity = l.base * (1 - 0.92 * ghost);
      l.m.depthWrite = false;
    }
  }
  return {root: v.root, s1: v.s1, s2: v.s2, fairing: v.fairing, fair, b, u, anchors: v.anchors, update, section, liquids, partMats, F};
}
