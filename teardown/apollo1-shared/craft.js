// Apollo 1 for the teardown: Antrosphere's model (scripts/crafts/apollo1.mjs) plus what the page moves: the hatch
// layers, the unified hatch, the section (the shell, vessel and insulation cut on the camera's half; the cabin's
// contents stay), the exploded set, the ghosting, and the fire drawn as a SCHEMATIC (glowing points along the path the
// Board describes: a small fire low in the left forward bay; out along the left wall and the ceiling's nets; the
// rupture's rush sweeping left to right; then soot) with an orange light. The crew is never shown with the fire.
import * as THREE from 'three';
import {A1, buildApollo1, cmR} from '../../scripts/crafts/apollo1.mjs';

const V3 = THREE.Vector3;
export const SECTION_N = new V3(-Math.sin(0.6), 0, -Math.cos(0.6)); // keeps the far half (cameras near az 34 deg)
// which groups stay solid when a part is looked at
export const PART_SOLID = {shell: ['shell'], couch: ['cabin', 'crew'], mdc: ['cabin'], ecu: ['cabin'], hatch: ['hatch', 'shell'], sm: ['sm']};
export const INSIDE = new Set(['couch', 'mdc', 'ecu']);
const CLIP = /heat shield|Pressure vessel|Insulation|Forward compartment|Side window|Forward \(rendezvous\)|umbilical|Scimitar|Boost protective|BPC/;

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** the fire's points: position, stage (0 origin, 1 wall + ceiling, 2 sweep, 3 the ECU's lingering fire), key 0..1 */
function firePoints() {
  const rnd = seeded(204);
  const P = [];
  const O = new V3(...A1.origin);
  const push = (p, stage, key, size) => P.push({p, stage, key, size});
  const inside = (p) => {
    const r = cmR(p.y) - A1.cm.t - 0.08;
    const h = Math.hypot(p.x, p.z);
    if (h > r) p.multiply(new V3(r / h, 1, r / h));
    return p;
  };
  for (let i = 0; i < 40; i++) push(O.clone().add(new V3((rnd() - 0.5) * 0.3, rnd() * 0.25, (rnd() - 0.5) * 0.35)), 0, rnd(), 0.18 + rnd() * 0.12);
  // up the left wall toward the hatch end, then under the ceiling to the right
  const path = [O, new V3(-1.0, 0.9, -0.35), new V3(-0.95, 1.25, 0.0), new V3(-0.75, 1.6, 0.25), new V3(-0.4, 1.95, 0.0), new V3(0.05, 2.05, -0.1), new V3(0.45, 1.95, 0.05)];
  for (let i = 0; i < 260; i++) {
    const u = rnd();
    const f = u * (path.length - 1);
    const j = Math.min(path.length - 2, Math.floor(f));
    const p = path[j].clone().lerp(path[j + 1], f - j).add(new V3((rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.45));
    push(inside(p), 1, u, 0.2 + rnd() * 0.2);
  }
  // the rush: across the couches and the floor, left to right (key = x across)
  for (let i = 0; i < 320; i++) {
    const p = new V3(-1.1 + rnd() * 2.2, 0.55 + rnd() * 1.3, -0.8 + rnd() * 1.5);
    push(inside(p), 2, (p.x + 1.1) / 2.2, 0.22 + rnd() * 0.22);
  }
  for (let i = 0; i < 60; i++) push(O.clone().add(new V3((rnd() - 0.5) * 0.35, rnd() * 0.3, (rnd() - 0.5) * 0.4)), 3, rnd(), 0.2 + rnd() * 0.15);
  return P;
}

function makeFire() {
  const pts = firePoints();
  const geo = new THREE.BufferGeometry();
  const n = pts.length;
  const pos = new Float32Array(n * 3);
  const st = new Float32Array(n);
  const key = new Float32Array(n);
  const size = new Float32Array(n);
  const ph = new Float32Array(n);
  pts.forEach((q, i) => {
    pos.set([q.p.x, q.p.y, q.p.z], i * 3);
    st[i] = q.stage;
    key[i] = q.key;
    size[i] = q.size;
    ph[i] = (i * 0.618) % 1;
  });
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aStage', new THREE.BufferAttribute(st, 1));
  geo.setAttribute('aKey', new THREE.BufferAttribute(key, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const U = {uK: {value: new THREE.Vector4()}, uSweep: {value: 0}, uT: {value: 0}, uPx: {value: 900}};
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: /* glsl */ `attribute float aStage; attribute float aKey; attribute float aSize; attribute float aPh;
      uniform vec4 uK; uniform float uSweep; uniform float uT; uniform float uPx; varying float vA; varying float vH;
      void main(){
        float k = aStage < 0.5 ? uK.x : aStage < 1.5 ? uK.y * step(aKey, uK.y * 1.15) : aStage < 2.5 ? uK.z * step(aKey, uSweep) : uK.w;
        float fl = 0.65 + 0.35 * sin(uT * (9.0 + aPh * 7.0) + aPh * 40.0);
        vA = k * fl; vH = aPh;
        vec3 p = position + vec3(0.0, 0.05 * sin(uT * 3.0 + aPh * 20.0), 0.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPx / -mv.z * (0.7 + 0.3 * fl);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `varying float vA; varying float vH;
      void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0 || vA < 0.01) discard;
        float a = pow(1.0 - r, 2.0) * vA;
        vec3 c = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.85, 0.45), pow(1.0 - r, 3.0) * (0.6 + 0.4 * vH));
        gl_FragColor = vec4(c * a * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const fire = new THREE.Points(geo, mat);
  fire.frustumCulled = false;
  fire.renderOrder = 8;
  fire.userData.noAO = true;
  // soot: grey points filling the cabin after the rupture
  const rnd = seeded(1967);
  const sp = [];
  for (let i = 0; i < 380; i++) {
    const y = 0.5 + rnd() * 1.8;
    const r = (cmR(y) - 0.25) * Math.sqrt(rnd());
    const a = rnd() * Math.PI * 2;
    sp.push(Math.sin(a) * r, y, Math.cos(a) * r);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sp), 3));
  const SU = {uK: {value: 0}, uT: {value: 0}, uPx: {value: 900}};
  const smoke = new THREE.Points(
    sg,
    new THREE.ShaderMaterial({
      uniforms: SU,
      vertexShader: /* glsl */ `uniform float uK; uniform float uT; uniform float uPx; varying float vA;
        void main(){ float h = fract(position.x * 7.3 + position.z * 3.1); vA = uK * step(h, uK * 1.2);
          vec3 p = position + vec3(0.08 * sin(uT * 0.4 + h * 30.0), 0.05 * sin(uT * 0.3 + h * 11.0), 0.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (0.55 + h * 0.4) * uPx / -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: /* glsl */ `varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0 || vA < 0.01) discard;
          float a = (1.0 - r * r) * vA * 0.45; gl_FragColor = vec4(vec3(0.07, 0.065, 0.06), a); }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  smoke.frustumCulled = false;
  smoke.renderOrder = 9;
  smoke.userData.noAO = true;
  const light = new THREE.PointLight('#ff8a3a', 0, 6, 1.6);
  light.position.set(...A1.origin);
  return {fire, smoke, light, U, SU};
}

export function buildCraft() {
  const B = buildApollo1();
  const root = new THREE.Group();
  root.add(B.root);
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  for (const [k, g] of Object.entries(B.groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const cut = CLIP.test(o.name);
      const key = o.material.uuid + (cut ? 'c' : '');
      if (!cache.has(key)) {
        const m = o.material.clone();
        m.userData.cut = cut;
        m.userData.op = m.opacity;
        m.userData.tr = m.transparent;
        cache.set(key, m);
        mats[k].push(m);
      }
      o.material = cache.get(key);
    });
  }
  const F = makeFire();
  B.root.add(F.fire, F.smoke, F.light);
  const base = {sm: B.groups.sm.position.clone(), les: B.groups.les.position.clone()};

  /**
   * st: {stack, les, crew, section, explode, focus, focusK, hatch [inner, outer, bpc], unified, uniOpen,
   *      fire {k0, k1, k2, k3, sweep, smoke}, clock, px}
   */
  const update = (st) => {
    const ex = st.explode ?? 0;
    B.groups.sib.visible = !!st.stack;
    B.groups.les.visible = !!st.les;
    B.groups.crew.visible = st.crew !== false;
    for (const f of B.parts.figures) f.visible = st.crew !== false;
    B.groups.sm.position.set(0, base.sm.y - 3.2 * ex, 0);
    B.groups.les.position.set(0, base.les.y + 4 * ex, 0);
    const h = st.hatch ?? [0, 0, 0];
    B.setHatch(Math.max(h[0], 0), Math.max(h[1], ex * 0.7), Math.max(h[2], ex * 0.9));
    B.setUnified(!!st.unified, st.uniOpen ?? 0);
    B.parts.hatch.bpc.visible = !!(st.les || st.bpcHatch);
    // the fire
    const f = st.fire ?? {k0: 0, k1: 0, k2: 0, k3: 0, sweep: 0, smoke: 0};
    const clk = st.clock ?? 0;
    F.U.uK.value.set(f.k0, f.k1, f.k2, f.k3);
    F.U.uSweep.value = f.sweep;
    F.U.uT.value = clk;
    F.U.uPx.value = st.px ?? 900;
    F.SU.uK.value = f.smoke;
    F.SU.uT.value = clk;
    F.SU.uPx.value = st.px ?? 900;
    const glow = Math.max(f.k0 * 0.6, f.k1, f.k2 * 1.6, f.k3 * 0.4);
    F.light.intensity = 6 * glow;
    F.light.position.set(A1.origin[0] + (0.9 * f.k1 + 1.2 * f.sweep * f.k2) * 1.0, A1.origin[1] + 0.8 * f.k1, A1.origin[2] + 0.4 * f.k1);
    F.fire.visible = glow > 0.002;
    F.smoke.visible = f.smoke > 0.002;
    // section + ghosting
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.002 + (1 - st.section) * 6 : 0;
    const solid = st.focus ? PART_SOLID[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = solid && !solid.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, anchors: B.anchors, section, update, fire: F};
}
export {A1};
