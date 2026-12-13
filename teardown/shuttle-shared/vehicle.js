// The STS-71 vehicles for the teardown page: the stack from scripts/crafts/shuttle-stack.mjs (orbiter Atlantis from
// shuttle.mjs, the lightweight ET, two RSRMs), Mir as it was on 29 Jun 1995 (mir.mjs, Kristall on the axial port) and
// what only the page needs: per-part materials (ghosting, the section), the ET's two liquids draining under their level
// planes, the SRB grain burning outward from its bore, a ray-marched plume per SSME and per SRB, the 16 booster
// separation motors, the poses (SRBs and ET leaving, the R-bar approach and the docking, the entry attitude with its
// plasma, the landing gear and the drag chute).
//
// Frames. Ascent: the stack frame (shuttle-stack.mjs): y up from the SRB nozzle exits, orbiter on +z. From ET separation
// on, the vehicle root turns so the orbiter flies level: nose (stack +y) -> world +x, bay (stack +z) -> world +y,
// stack +x -> world +z. Mir sits above the bay with Kristall's APAS facing down (the R-bar approach, FACTS §4).
import * as THREE from 'three';
import {buildStack, ET, SRB, STACK} from '../../scripts/crafts/shuttle-stack.mjs';
import {buildMir} from '../../scripts/crafts/mir.mjs';
import {plume} from '../titan-shared/exhaust.js';
import {EV, LEVEL_T} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const PARTS_OF = {orbiter: 'orbiter', et: 'et', srbL: 'srb', srbR: 'srb', mir: 'mir'};
/** stack frame -> level flight frame */
/** the orbiter's middle in the stack frame (model z −17.5 m from the nose): the level-flight frame's origin */
export const ORB_MID = new V3(0, STACK.orbNoseY - 17.5, STACK.orbZ);
export const Q_LEVEL = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(1, 0, 0), new V3(0, 1, 0)));

// ---- plasma: a shell that hugs the orbiter's hull, pushed out and lit on the windward side (belly, nose cap, wing
// leading edges), plus a wake streaming back along the flight path [M] look. Orbiter model frame: +z the nose, +y the
// bay; at 40° angle of attack the air comes from (0, −sin 40°, cos 40°).
const FLOW = new V3(0, -Math.sin(40 * D2R), Math.cos(40 * D2R));
const SHELL_VERT = `uniform vec3 uFlow; uniform float uK; varying float vW; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){
    float w = clamp(dot(normal, uFlow), 0.0, 1.0);
    vW = w;
    vec3 p = position + normal * (0.12 + 0.9 * w * w * uK);
    vP = p;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const SHELL_FRAG = `uniform vec3 uHot; uniform vec3 uCool; uniform float uK; uniform float uT; varying float vW; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
  void main(){
    float face = clamp(abs(dot(vN, vV)), 0.0, 1.0);
    float rim = pow(1.0 - face, 2.0);
    float flick = 0.8 + 0.2 * n(vec2(vP.x * 1.3, vP.z * 0.7 - uT * 30.0));
    float w = pow(vW, 1.3);
    vec3 col = mix(uCool, uHot, smoothstep(0.55, 0.95, vW));
    float a = clamp(uK * w * (0.28 + 1.1 * rim) * flick, 0.0, 0.9);
    gl_FragColor = vec4(col * a, a);
  }`;
const WAKE_FRAG = `uniform vec3 uCool; uniform float uK; uniform float uT; varying vec2 vUv;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
  void main(){
    float along = vUv.y;               // 0 at the vehicle, 1 at the far end
    float across = abs(vUv.x - 0.5) * 2.0;
    float edge = 1.0 - smoothstep(0.35, 1.0, across);
    float fade = pow(1.0 - along, 1.8);
    float streak = 0.6 + 0.4 * n(vec2(vUv.x * 14.0, along * 6.0 - uT * 40.0));
    float a = clamp(uK * 0.55 * edge * fade * streak, 0.0, 0.8);
    gl_FragColor = vec4(uCool * a, a);
  }`;
const WAKE_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function buildVehicle() {
  const st = buildStack();
  const {root, groups: G0, shuttle} = st;
  const G = {orbiter: G0.orbiter, et: G0.et, srbL: G0.srbL, srbR: G0.srbR};
  const anchors = {...st.anchors};
  const orbAnchor = (k, z, y, x = 0) => {
    // orbiter model coords (z from the nose, +y the bay, +x port)
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    shuttle.root.add(o);
    anchors['orb:' + k] = o;
  };
  orbAnchor('cockpit', -4.6, 2.3, 0.8);
  orbAnchor('ssme', -35.6, 0.6, 1.1);
  orbAnchor('oms', -32.0, 1.6, 2.2);
  orbAnchor('wing', -24, -1.3, 8.0);
  orbAnchor('tail', -31, 8.0, 0);
  orbAnchor('bay', -15, 2.7, 0);
  orbAnchor('belly', -14, -2.9, 2.0);
  orbAnchor('ods', -9.6, 2.6, 0);
  orbAnchor('spacelab', -17.5, 2.3, 1.2);
  orbAnchor('nose', -0.6, -0.4, 0);

  // ---- Mir, 29 Jun 1995: Kristall on the axial port, Spektr on its way? (arrived 1 Jun: on −Y) [S]
  const mir = buildMir({year: 1995.49, soyuz: true, progress: false});
  const mirG = new THREE.Group();
  mirG.name = 'Mir (29 Jun 1995)';
  mirG.add(mir.root);
  G.mir = mirG; // added to the scene by the stage (world frame), not to the vehicle root
  // the Kristall axial APAS in Mir's frame: face position and axis (+y local)
  let kris = null;
  mir.root.updateMatrixWorld(true);
  mir.root.traverse((o) => {
    if (!kris && /Kristall APAS-89 \(axial\)/.test(o.name)) kris = o;
  });
  const krisM = new THREE.Matrix4().copy(mir.root.matrixWorld).invert().multiply(kris.matrixWorld);
  const krisP = new V3().setFromMatrixPosition(krisM);
  const krisA = new V3(0, 1, 0).transformDirection(krisM);
  // Mir's attitude: the APAS axis points down (−y), Mir rolled so its arrays face the camera side [M]
  mir.root.quaternion.setFromUnitVectors(krisA, new V3(0, -1, 0));
  mir.root.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), 35 * D2R));
  mir.root.position.copy(krisP).applyQuaternion(mir.root.quaternion).negate(); // APAS face at the group origin
  anchors['mir:core'] = new THREE.Object3D();
  anchors['mir:kristall'] = new THREE.Object3D();
  {
    // labels: the Core and Kristall, located from the model's own groups (centre of their boxes)
    const box = new THREE.Box3();
    const find = (re) => {
      let g = null;
      mir.root.traverse((o) => {
        if (!g && re.test(o.name)) g = o;
      });
      return g;
    };
    for (const [k, re] of [['core', /^Core module/], ['kristall', /^Kristall/]]) {
      const g = find(re);
      if (!g) continue;
      mirG.updateMatrixWorld(true);
      box.setFromObject(g);
      const c = box.getCenter(new V3());
      anchors['mir:' + k].position.copy(mirG.worldToLocal(c));
      mirG.add(anchors['mir:' + k]);
    }
  }

  // ---- section: the −z half of the ET and the SRBs (the orbiter side stays whole)
  const section = new THREE.Plane(new V3(0, 0, 1), 1e6);
  // ---- liquids in the ET: LOX on top, LH2 below (lathed inside the walls), each under its level plane
  const liquids = [];
  {
    const R = ET.R - 0.06;
    const lh2 = [[0.001, 0.08]];
    for (let i = 1; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      lh2.push([R * Math.sin(a), 0.08 + (ET.aftDome - 0.1) * (1 - Math.cos(a))]);
    }
    lh2.push([R, ET.lh2[1] - 2.0]);
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      lh2.push([R * Math.cos(a) + 0.001, ET.lh2[1] - 2.0 + 1.9 * Math.sin(a)]);
    }
    const lox = [[0.001, ET.lox[0] - 1.6]];
    for (let i = 1; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      lox.push([R * Math.sin(a), ET.lox[0] - 1.6 + 1.6 * (1 - Math.cos(a))]);
    }
    const y0 = ET.lox[1] - ET.ogive;
    lox.push([R, y0]);
    for (let i = 1; i <= 16; i++) {
      const u = i / 16;
      lox.push([0.5 + (R - 0.5) * Math.sqrt(1 - u * u) ** 1.12, y0 + u * (ET.ogive - 0.3)]);
    }
    lox.push([0.001, ET.lox[1] - 0.3]);
    for (const [key, prof, col, op] of [['lh2', lh2, '#cfe4f6', 0.55], ['lox', lox, '#7fb4e6', 0.8]]) {
      const mat = new THREE.MeshStandardMaterial({color: col, roughness: 0.15, metalness: 0, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false});
      const m = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), mat);
      m.name = key === 'lox' ? 'Liquid oxygen' : 'Liquid hydrogen';
      m.visible = false;
      G.et.add(m);
      const ys = prof.map((p) => p[1]);
      const plane = new THREE.Plane(new V3(0, -1, 0), 0);
      liquids.push({key, m, mat, plane, y0: Math.min(...ys), y1: Math.max(...ys), prof});
    }
  }
  // the SRB grain: a thick tube from the aft closure to the forward closure, its bore widening as it burns [S PBAN]
  const grains = [];
  for (const g of [G.srbL, G.srbR]) {
    const mat = new THREE.MeshStandardMaterial({color: '#8b7d6b', roughness: 0.85, metalness: 0, side: THREE.DoubleSide});
    const geo = new THREE.CylinderGeometry(1, 1, SRB.caseTop - SRB.skirtTop - 0.4, 64, 1, true).translate(0, (SRB.caseTop + SRB.skirtTop) / 2, 0);
    const outer = new THREE.Mesh(geo, mat);
    outer.scale.set(SRB.R - 0.08, 1, SRB.R - 0.08);
    const inner = new THREE.Mesh(geo, mat);
    for (const m of [outer, inner]) {
      m.visible = false;
      g.add(m);
    }
    grains.push({outer, inner, mat, g});
  }

  // ---- per-part materials: one clone per part (ghosting, the section)
  const clipMats = [];
  for (const [k, g] of Object.entries(G)) {
    const set = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const own = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        if (liquids.some((l) => l.mat === m)) return m;
        if (!set.has(m)) {
          const c = m.clone();
          c.userData.base = {opacity: m.opacity, transparent: m.transparent};
          set.set(m, c);
        }
        return set.get(m);
      });
      o.material = Array.isArray(o.material) ? own : own[0];
    });
    g.userData.mats = [...new Set(set.values())];
    if (k !== 'orbiter' && k !== 'mir') clipMats.push(...g.userData.mats);
  }

  // ---- exhaust
  const ssmeFlames = [];
  shuttle.root.traverse((o) => {
    if (/^SSME \d$/.test(o.name)) {
      // hydrogen + oxygen at sea level: a near-clear core with bright Mach diamonds, a pale violet-white body
      const p = plume({r0: 1.1, r1: 3.0, len: 26, core: '#ffffff', mid: '#eef2ff', edge: '#a9bbff', diam: 0.9, dense: 0.38, sheath: 0.15, flow: 70, seed: 3 + ssmeFlames.length, hot: 2.4, warm: 1.0, flat: 0.75, coreW: 0.7});
      p.position.y = 4.24;
      p.rotation.x = Math.PI;
      o.add(p);
      ssmeFlames.push(p);
    }
  });
  // the RSRM: aluminised PBAN, a blinding white-gold core in a thick orange sheath
  const srbFlames = [G.srbL, G.srbR].map((g, i) => {
    const p = plume({r0: 1.85, r1: 7.0, len: 90, core: '#fffbe8', mid: '#ffd27a', edge: '#ff8a2c', diam: 0.15, dense: 3.0, sheath: 1.0, flow: 110, seed: 20 + i, hot: 3.4, warm: 1.45, flat: 0.45, coreW: 1.3});
    p.position.y = 0.02;
    g.add(p);
    return p;
  });
  // the 16 booster separation motors: 4 on each frustum, 4 on each aft skirt, firing away from the ET
  const bsm = [];
  for (const [s, g] of [[-1, G.srbL], [1, G.srbR]]) {
    for (const [y, len] of [[SRB.frustum[0] + 1.4, 7], [SRB.skirtTop - 1.2, 7]]) {
      for (let k = 0; k < 4; k++) {
        const a = (-30 + k * 20 + (s > 0 ? 0 : 180)) * D2R;
        const dir = new V3(Math.cos(a) * 0.8, y > 20 ? 0.35 : -0.35, Math.sin(a) * 0.8).normalize();
        const p = plume({r0: 0.16, r1: 1.2, len, core: '#fff7e6', mid: '#ffd27a', edge: '#ff9a48', diam: 0.2, dense: 2.4, sheath: 0.8, flow: 60, seed: 40 + bsm.length, hot: 3.2, warm: 1.4, flat: 0.8});
        p.position.set(Math.cos(a) * (SRB.R + 0.35), y, Math.sin(a) * (SRB.R + 0.35));
        p.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir);
        g.add(p);
        bsm.push(p);
      }
    }
  }
  // the OMS engines (deorbit): two small plumes from the pods, pale in vacuum
  const omsFlames = [1, -1].map((s, i) => {
    const p = plume({r0: 0.6, r1: 2.6, len: 10, core: '#fff4e6', mid: '#ffcfa0', edge: '#e89a6a', diam: 0.2, dense: 0.4, sheath: 0.2, flow: 30, seed: 60 + i});
    // stack-frame model coords: the OMS nozzles at Xo ≈ 1518, Y ±88, Z ≈ 492 [E]
    p.position.set(s * 2.24, (492 - 400) * 0.0254, (238 - 1518) * 0.0254 - 0.8);
    p.rotation.x = -Math.PI / 2; // exhaust aft (−z model)
    shuttle.root.add(p);
    return p;
  });
  const flames = [...ssmeFlames, ...srbFlames, ...bsm, ...omsFlames];

  // ---- plasma, landing gear, drag chute (orbiter model frame)
  const plasma = new THREE.Group();
  {
    // the orbiter's hull merged into one position+normal geometry in its model frame
    shuttle.root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(shuttle.root.matrixWorld).invert();
    const pos = [];
    const nor = [];
    const m = new THREE.Matrix4();
    const nm = new THREE.Matrix3();
    const pv = new V3();
    const nv = new V3();
    shuttle.root.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry?.attributes?.normal) return;
      if (!(o.material?.isMeshStandardMaterial || o.material?.isMeshPhysicalMaterial)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      m.multiplyMatrices(inv, o.matrixWorld);
      nm.getNormalMatrix(m);
      const P = g.attributes.position;
      const N = g.attributes.normal;
      for (let i = 0; i < P.count; i++) {
        pv.fromBufferAttribute(P, i).applyMatrix4(m);
        nv.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
        pos.push(pv.x, pv.y, pv.z);
        nor.push(nv.x, nv.y, nv.z);
      }
    });
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hull.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const shell = new THREE.Mesh(
      hull,
      new THREE.ShaderMaterial({vertexShader: SHELL_VERT, fragmentShader: SHELL_FRAG, uniforms: {uFlow: {value: FLOW}, uHot: {value: new THREE.Color('#ffe6d2')}, uCool: {value: new THREE.Color('#ff4f6e')}, uK: {value: 0}, uT: {value: 0}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, toneMapped: false}),
    );
    shell.renderOrder = 7;
    // the wake: two crossed ribbons, 24 m wide at the vehicle, trailing 70 m back along the flight path
    const wakeMat = new THREE.ShaderMaterial({vertexShader: WAKE_VERT, fragmentShader: WAKE_FRAG, uniforms: {uCool: {value: new THREE.Color('#ff5a78')}, uK: {value: 0}, uT: {value: 0}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false});
    const wake = new THREE.Group();
    for (const r of [0, Math.PI / 2]) {
      const q = new THREE.PlaneGeometry(1, 1).translate(0, -0.5, 0); // uv.y 1 at the top: flip so 0 is at the vehicle
      const uv = q.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      const pl = new THREE.Mesh(q, wakeMat);
      pl.scale.set(r ? 14 : 26, 70, 1);
      pl.rotation.y = r;
      pl.renderOrder = 6;
      wake.add(pl);
    }
    // the ribbons' −y runs back along the flight path: −FLOW, starting under the belly
    wake.quaternion.setFromUnitVectors(new V3(0, -1, 0), FLOW.clone().negate());
    wake.position.set(0, -2.5, -15);
    plasma.add(shell, wake);
    plasma.userData.mats = [shell.material, wakeMat];
  }
  plasma.userData.noAO = true;
  plasma.traverse((o) => (o.userData.noAO = true));
  plasma.visible = false;
  shuttle.root.add(plasma);
  const gearMat = new THREE.MeshStandardMaterial({color: '#cfd2d4', roughness: 0.45, metalness: 0.7});
  const tyreMat = new THREE.MeshStandardMaterial({color: '#1d1e20', roughness: 0.85});
  const gear = [];
  // main gear at Xo ≈ 1040, Y ±108 in; nose gear at Xo ≈ 383 [S]; belly at the strut ≈ Zo 285 [E]
  for (const [xo, yo, n] of [[1040, 108, 2], [1040, -108, 2], [383, 0, 2]]) {
    const g = new THREE.Group();
    g.position.set(yo * 0.0254, (285 - 400) * 0.0254, (238 - xo) * 0.0254);
    const L = xo < 500 ? 1.5 : 1.9;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, L, 12).translate(0, -L / 2, 0), gearMat);
    g.add(strut);
    for (let k = 0; k < n; k++) {
      const r = xo < 500 ? 0.4 : 0.56;
      const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.38, 24).rotateZ(Math.PI / 2), tyreMat);
      w.position.set((k - 0.5) * 0.48, -L, 0);
      g.add(w);
    }
    g.userData.L = L;
    g.visible = false;
    shuttle.root.add(g);
    gear.push(g);
  }
  // the drag chute: 12 m canopy on a riser from the base of the tail [S 40 ft]
  const chute = new THREE.Group();
  {
    const cm = new THREE.MeshStandardMaterial({color: '#f3efe6', roughness: 0.8, side: THREE.DoubleSide});
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(6, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(-Math.PI / 2), cm);
    canopy.position.z = -26;
    const stripe = new THREE.Mesh(new THREE.SphereGeometry(6.02, 40, 2, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.05).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: '#c9452c', roughness: 0.8, side: THREE.DoubleSide}));
    stripe.position.z = -26;
    const lines = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const p = new V3(Math.cos(a) * 5.0, Math.sin(a) * 5.0, -22.5);
      lines.push(new V3(0, 0, -6), p);
    }
    const ln = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(lines), new THREE.LineBasicMaterial({color: '#bfb8a8'}));
    const riser = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -6)]), new THREE.LineBasicMaterial({color: '#bfb8a8'}));
    chute.add(canopy, stripe, ln, riser);
    chute.position.set(0, (550 - 400) * 0.0254, (238 - 1540) * 0.0254); // the chute compartment at the tail's base [E]
    chute.visible = false;
    shuttle.root.add(chute);
  }

  const EXPLODE = {orbiter: [0, 0, 7], et: [0, 0, 0], srbL: [-7, 0, 0], srbR: [7, 0, 0]};
  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  const home = {orbiter: G.orbiter.position.clone(), et: G.et.position.clone(), srbL: G.srbL.position.clone(), srbR: G.srbR.position.clone()};
  const odsFace = new V3();

  /**
   * s: flight state (flight.js stateAt) plus the display: section, explode, focus, focusK, clock, attitude {pitch, bank}
   */
  function update(s) {
    const ex = s.explode ?? 0;
    const sec = s.section ?? 0;
    const sk = s.sepK;
    const clock = s.clock ?? s.t;
    const level = s.t >= LEVEL_T;
    // --- the root: the stack upright on the way up, then level flight (nose +x, bay up), pitched and banked on the way home
    if (!level) {
      root.quaternion.identity();
      root.position.set(0, 0, 0);
    } else {
      // pitch about the orbiter's middle (world z), bank about its long axis; the middle sits at the world origin
      const qa = new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), (s.pitch ?? 0) * D2R);
      const qb = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), (s.bank ?? 0) * D2R);
      root.quaternion.copy(qa).multiply(qb).multiply(Q_LEVEL);
      root.position.copy(ORB_MID).applyQuaternion(root.quaternion).negate();
    }
    // --- the boosters leave: 16 motors push them out, they fall back and tumble; then the ET drops away below
    for (const [k, sgn] of [['srbL', -1], ['srbR', 1]]) {
      const tau = sk.srb * 30;
      const g = G[k];
      g.position.copy(home[k]).add(new V3(sgn * (EXPLODE[k][0] * ex + 1.6 * tau + 0.06 * tau * tau), -(0.5 * 2.2 * tau * tau), 0));
      g.rotation.z = -sgn * 0.004 * tau * tau;
      g.visible = sk.srb < 0.999;
    }
    {
      const tau = sk.et * 60;
      // the orbiter's −Z RCS translation: +0.3 m/s away from the ET, which then drifts and tumbles [S 4 ft/s, E]
      G.et.position.copy(home.et).add(new V3(0, -0.05 * tau, -(0.6 * tau + 0.004 * tau * tau)));
      G.et.rotation.x = -0.0016 * tau * tau;
      G.et.visible = sk.et < 0.999;
    }
    G.orbiter.position.copy(home.orbiter).add(new V3(...EXPLODE.orbiter).multiplyScalar(ex));
    // --- Mir above the bay: Kristall's APAS straight over the ODS's, at the range (level frame)
    G.mir.visible = level && s.range < 3000 && s.phase === 'orbit';
    if (G.mir.visible) {
      root.updateMatrixWorld(true);
      shuttle.anchors.apas_face.getWorldPosition(odsFace);
      G.mir.position.copy(odsFace).add(new V3(0, s.range, 0));
    }
    // --- liquids draining: LOX ~ 6:1 by mass with the LH2, both empty at MECO [D]; the level plane in world space
    for (const l of liquids) {
      const f = s.left.et;
      const y = l.y0 + (l.y1 - l.y0) * f;
      l.m.visible = sec > 0.01 && f > 0.002 && G.et.visible;
      l.m.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.m.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.m.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
      l.mat.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
    }
    // --- the grain: bore radius from the propellant left (a hollow cylinder of equal volume) [M]
    {
      const R = SRB.R - 0.08;
      const r0 = 0.55;
      const f = s.left.srb;
      const rb = Math.sqrt(R * R - f * (R * R - r0 * r0));
      for (const gr of grains) {
        gr.outer.visible = sec > 0.01 && f > 0.002;
        gr.inner.visible = gr.outer.visible;
        gr.inner.scale.set(rb, 1, rb);
        gr.mat.clippingPlanes = [section];
      }
    }
    // --- flames
    const b = s.burn;
    const widen = 1 + 1.2 * (1 - Math.exp(-Math.max(0, s.h - 3000) / 20000));
    ssmeFlames.forEach((p, i) => p.userData.set(b.ssme[i] ?? 0, Math.min(2.4, widen), clock));
    srbFlames.forEach((p) => p.userData.set(b.srb, widen * 0.9, clock));
    bsm.forEach((p) => p.userData.set(s.solid.bsmFwd, 1.2, clock));
    omsFlames.forEach((p) => p.userData.set(b.oms, 1.4, clock));
    for (const p of flames) p.children[0].material.clipping = false;
    // --- section: the −z half cut away (the ET and the boosters)
    section.constant = sec > 0.001 ? 60 - sec * 60 : 1e6;
    for (const m of clipMats) m.clippingPlanes = sec > 0.001 ? [section] : [];
    // --- plasma, gear, chute
    plasma.visible = (s.plasma ?? 0) > 0.003;
    for (const pm of plasma.userData.mats) {
      pm.uniforms.uK.value = s.plasma ?? 0;
      pm.uniforms.uT.value = clock;
    }
    for (const g of gear) {
      g.visible = (s.gear ?? 0) > 0.001;
      g.scale.y = 0.25 + 0.75 * smooth(s.gear ?? 0);
    }
    chute.visible = (s.chute ?? 0) > 0.001;
    chute.scale.setScalar(0.2 + 0.8 * smooth(s.chute ?? 0));
    // --- isolate: everything but the focused part fades to a ghost
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(G)) {
      const own = PARTS_OF[k];
      const ghost = s.focus && s.focus !== own && !(s.focus === 'ssme' && k === 'orbiter') && !(s.focus === 'ods' && k === 'orbiter') ? fk : 0;
      for (const m of g.userData.mats) {
        const bse = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = bse.opacity * (1 - 0.9 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = bse.transparent;
          m.opacity = bse.opacity;
          m.depthWrite = !bse.transparent;
        }
      }
    }
  }

  return {root, parts: G, anchors, update, section, shuttle, mir, stack: st, EXPLODE, STACK, gear, chute};
}
