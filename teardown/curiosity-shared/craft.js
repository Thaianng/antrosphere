// Curiosity / MSL for the teardown (scripts/crafts/curiosity.mjs, FACTS.md here): one instance of the builder, moved part
// by part. The builder's frame (y = 0 at the heat-shield nose, +y toward the cruise stage; the rover's +z forward) is
// kept; craft.update places it:
//  - 'stack': the whole stack (arrival, the parts tour); the cruise stage drifts off along +y; the 2 cruise balance
//    masses fly off sideways; the tour pulls the shells, the descent stage and the rover apart;
//  - 'vehicle': entry to the rover's release, the vehicle's middle (builder y = OY) at the world origin: the heat glow,
//    the 6 entry balance masses one by one, the mortar cover off and the disk-gap-band chute (21.5 m nominal [S], drawn
//    ~16 m open [S]; colours orange/white [S], gore layout MODEL), the heat shield dropping, the back shell (with the
//    chute) rising away from the powered descent stage and the 300 m divert [S]; the 8 engines' plumes (MINH HỌA:
//    hydrazine exhaust is nearly invisible);
//  - 'crane': the sky crane, the world origin on the ground under the rover: the descent stage at its height, the rover
//    on 3 bridles (7.5 m [S]) unfolding its wheels, the touchdown, the cut, the 45° flyaway [S] and the arc to the
//    impact (MODEL arc);
//  - 'surf': the rover alone on the ground (its ground point at the origin, +z forward = south): mast, HGA, arm, drill.
import * as THREE from 'three';
import {buildCuriosity, MSL, BS_TOP, hsY, ARM_STOW} from '../../scripts/crafts/curiosity.mjs';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);
/** the section keeps the rover's left half (x ≥ 0): the camera looks from its right (−x) */
export const SECTION_N = new V3(1, 0, 0);
export const PART_GROUP = {cruise: ['cruise'], aeroshell: ['backshell', 'heatshield'], descent: ['ds'], rover: ['rover'], arm: ['rover'], mast: ['rover']};
const CUT = /^Back shell \(|^Back shell inner|^Heat shield TPS|^Heat shield structure|Warm electronics box|WEB side panel|Rover deck \(/i;
/** the vehicle's middle in the builder's frame (the pivot of the entry attitude) */
export const OY = 1.5;

function plumeMat(c0 = [1.0, 0.78, 0.55]) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.4);
        float a = uK * core * pow(clamp(y, 0.0, 1.0), 1.8) * 0.42 * (0.86 + 0.14 * sin(uT * 70.0 + y * 25.0));
        vec3 c = mix(vec3(${c0.join(',')}), vec3(1.0, 0.97, 0.92), core);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function glowMat(R) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}, uWind: {value: new THREE.Vector2(0, 1)}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; uniform vec2 uWind; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float r = length(vP.xz) / ${R.toFixed(3)}; float core = 1.0 - smoothstep(0.0, 1.05, r);
        // the windward side (16° angle of attack) runs hotter
        float side = 0.75 + 0.35 * clamp(dot(normalize(vP.xz + 1e-4), uWind) * r, -1.0, 1.0);
        float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.0);
        float a = uK * (0.55 * core + 0.6 * rim) * side * (0.9 + 0.1 * sin(uT * 31.0 + r * 9.0));
        vec3 c = mix(vec3(1.0, 0.38, 0.2), vec3(1.0, 0.82, 0.7), core);
        gl_FragColor = vec4(c * a * 1.5, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}

/** the disk-gap-band chute: crown up (+y), the band's skirt at y = 0, the lines to the confluence at −L (MODEL shape,
 *  ~16 m across open [S], 80 lines [S]) */
export const CHUTE = {Rd: 8.0, crown: 3.0, gap: 0.95, band: 2.6, L: 36, riser: 13, n: 80};
function buildChute() {
  const C = CHUTE;
  const g = new THREE.Group();
  g.name = 'Parachute (disk-gap-band, 21.5 m)';
  const n = C.n;
  const cloth = new THREE.MeshStandardMaterial({name: 'Chute cloth (nylon, orange and white)', color: 0xffffff, vertexColors: true, roughness: 0.8, side: THREE.DoubleSide});
  const gores = (geo, disk) => {
    const p = geo.attributes.position;
    const col = [];
    const cw = new THREE.Color('#f6f3ec');
    const cw2 = new THREE.Color('#e9e4da');
    const co = new THREE.Color('#e5612a');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = Math.floor(((a / (Math.PI * 2)) * n + n) % n);
      const r = Math.hypot(p.getX(i), p.getZ(i)) / C.Rd;
      // the disk: orange and white gores in blocks; the band: white with orange gores (MODEL layout)
      const orange = disk ? (k % 10 < 5) !== r < 0.45 : k % 10 === 0 || k % 10 === 5;
      const c = orange ? co : k % 2 ? cw : cw2;
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  };
  const yb = C.band + C.gap;
  const prof = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18;
    prof.push(new THREE.Vector2(0.5 + (C.Rd - 0.5) * Math.sin((u * Math.PI) / 2), yb + C.crown * Math.cos((u * Math.PI) / 2)));
  }
  const disk = new THREE.Mesh(gores(new THREE.LatheGeometry(prof, n * 2), true), cloth);
  disk.castShadow = true;
  g.add(disk);
  const band = new THREE.Mesh(gores(new THREE.CylinderGeometry(C.Rd * 0.97, C.Rd * 0.93, C.band, n * 2, 1, true).translate(0, C.band / 2, 0), false), cloth);
  band.castShadow = true;
  g.add(band);
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pos.push(c * C.Rd * 0.97, C.band, s * C.Rd * 0.97, c * C.Rd, yb, s * C.Rd);
    pos.push(c * C.Rd * 0.93, 0, s * C.Rd * 0.93, 0, -C.L, 0);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xe9e4d8, transparent: true, opacity: 0.8}));
  g.add(lines);
  return {g, disk, band, lines, cloth};
}
/** a straight cord between two points, as a thin cylinder */
function cord(r, color, name) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({name, color, roughness: 0.7}));
  m.name = name;
  m.castShadow = true;
  const set = (a, b) => {
    const d = b.clone().sub(a);
    const L = d.length();
    m.visible = L > 0.01;
    m.position.copy(a);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.scale.set(1, Math.max(0.001, L), 1);
  };
  return {m, set};
}

function ghostable(groups) {
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  const owners = Object.values(groups);
  for (const [k, g] of Object.entries(groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      for (let q = o.parent; q && q !== g; q = q.parent) if (owners.includes(q)) return;
      const cut = CUT.test(o.name) || !!o.userData.cutaway;
      const key = o.material.uuid + (cut ? 'c' : '');
      if (!cache.has(key)) {
        const m = o.material.clone();
        m.userData = {cut, op: m.opacity, tr: m.transparent, inner: !!o.userData.cutaway};
        cache.set(key, m);
        mats[k].push(m);
      }
      o.material = cache.get(key);
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }
  return {section, mats};
}
const applyGhost = (G, st) => {
  const sec = (st.section ?? 0) > 0.001;
  G.section.constant = sec ? 0.01 + (1 - st.section) * 2.6 : 0;
  const fg = st.focus ? PART_GROUP[st.focus] : null;
  const fk = st.focusK ?? 0;
  for (const [k, list] of Object.entries(G.mats)) {
    const ghost = fg && !fg.includes(k) ? fk * (st.ghostMul ?? 1) : 0;
    for (const m of list) {
      // the cutaway boxes inside the rover (SAM, CheMin, ...) are not clipped: the section shows them whole
      m.clippingPlanes = sec && m.userData.cut && !m.userData.inner ? [G.section] : null;
      m.transparent = m.userData.tr || ghost > 0.01;
      m.opacity = m.userData.op * (1 - 0.9 * ghost);
      m.depthWrite = ghost < 0.5;
    }
  }
};

export function buildCraft() {
  const root = new THREE.Group();
  const P = buildCuriosity();
  const body = P.root;
  root.add(body);
  const G = P.groups;
  const rov = G.rover;
  const ROV_Y = rov.position.y;
  // the mortar cover: pushed off with the chute
  let cover = null;
  body.traverse((o) => {
    if (o.isMesh && /^Mortar cover/.test(o.name)) cover = o;
  });
  const coverY = cover?.position.y ?? 0;
  // the balance masses' rest places
  const cbms = P.bs.cbms.map(({m, d}) => ({m, d, p0: m.position.clone()}));
  const ebms = P.bs.ebms.map(({m, d}) => ({m, d, p0: m.position.clone()}));

  // the heat glow on the shield's front, and the plasma's light
  const R = MSL.hs.R;
  const gm = glowMat(R);
  {
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const r = (R * 1.02 * i) / 20;
      pts.push(new THREE.Vector2(r, hsY(Math.min(r, R)) - 0.04));
    }
    const glow = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), gm);
    glow.userData.noAO = true;
    glow.frustumCulled = false;
    G.heatshield.add(glow);
    gm.glow = glow;
  }
  const plasma = new THREE.PointLight('#ff9a52', 0, 40, 1.6);
  plasma.position.set(0, -2.6, 0);
  G.heatshield.add(plasma);
  // the 8 engines' plumes (MINH HỌA)
  const mlePlume = plumeMat();
  const plumes = (P.pivots.mle ?? []).map(({p, dir}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.9, 5.5, 20, 4, true).translate(0, -2.75, 0), mlePlume);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize());
    m.userData.noAO = true;
    m.frustumCulled = false;
    G.ds.add(m);
    return m;
  });
  const mleLight = new THREE.PointLight('#ffc890', 0, 40, 1.6);
  mleLight.position.set(0, -1.0, 0);
  G.ds.add(mleLight);
  // the chute and its riser to the mortar
  const chute = buildChute();
  const chuteH = new THREE.Group();
  chuteH.add(chute.g);
  root.add(chuteH);
  const riser = cord(0.03, 0xe6e0d2, 'Chute riser (triple bridle)');
  root.add(riser.m);
  // the bridles (3, nylon, 7.5 m [S]) and the umbilical (MODEL slack)
  const bridles = [0, 1, 2].map(() => cord(0.009, 0xe8e2d0, 'Bridle (nylon, 7.5 m)'));
  const umb = cord(0.007, 0x2a2a2c, 'Umbilical (data, power)');
  for (const b of [...bridles, umb]) root.add(b.m);

  const GG = ghostable({cruise: G.cruise, backshell: G.backshell, heatshield: G.heatshield, ds: G.ds, rover: rov});

  const anchors = {...P.anchors};
  const mk = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  mk('chute', chute.g, CHUTE.Rd * 0.72, CHUTE.band + CHUTE.gap + CHUTE.crown * 0.62, 0);
  const bridleMid = new THREE.Object3D();
  root.add(bridleMid);
  anchors.bridle = bridleMid;
  mk('cover', G.backshell, 0.5, BS_TOP + 0.04, 0);

  const _q = new THREE.Quaternion();
  const _q2 = new THREE.Quaternion();
  const _v = new V3();
  const _w = new V3();
  const bodyToWorld = (x, y, z, out = new V3()) => out.set(x, y, z).applyMatrix4(body.matrixWorld);
  /** place a direct child of the body at a world position and attitude */
  const placeWorld = (obj, pos, q) => {
    _q.copy(body.quaternion).invert();
    obj.position.copy(pos).sub(body.position).applyQuaternion(_q);
    obj.quaternion.copy(_q).multiply(q ?? _q2.identity());
  };
  const resetParts = () => {
    G.heatshield.position.set(0, 0, 0);
    G.heatshield.rotation.set(0, 0, 0);
    G.backshell.position.set(0, 0, 0);
    G.backshell.quaternion.identity();
    G.cruise.position.set(0, 0, 0);
    G.ds.position.set(0, MSL.dsY, 0);
    G.ds.quaternion.identity();
    rov.position.set(0, ROV_Y, 0);
    rov.quaternion.identity();
    for (const c of cbms) {
      c.m.position.copy(c.p0);
      c.m.visible = true;
    }
    for (const c of ebms) {
      c.m.position.copy(c.p0);
      c.m.visible = true;
    }
    if (cover) {
      cover.position.y = coverY;
      cover.visible = true;
    }
  };
  /** the rover's own poses: {mobility, mast, pan, tilt, hga, hgaAz, hgaEl, arm (angles), drillExt, drillSpin, spin} */
  const poseRover = (r = {}) => {
    P.setMobility(r.mobility ?? 0);
    P.setMast(r.mast ?? 0, r.pan ?? 0, r.tilt ?? 0);
    P.setHGA(r.hga ?? 0, r.hgaAz ?? 0.6, r.hgaEl ?? -0.9);
    P.setArm(r.arm ?? ARM_STOW);
    // the bit sits 4.5 cm back behind the contact feet until it drills (builder: tip 4 cm past the feet at ext 0)
    P.setDrill((r.drillExt ?? 0) - 0.045, r.drillSpin ?? 0);
    P.wheelSpin(r.spin ?? 0);
  };
  const hideAll = () => {
    chuteH.visible = false;
    riser.m.visible = false;
    for (const b of [...bridles, umb]) b.m.visible = false;
    for (const p of plumes) p.visible = false;
    mleLight.intensity = 0;
    gm.glow.visible = false;
    plasma.intensity = 0;
  };
  const setPlumes = (k, Tm) => {
    mlePlume.uniforms.uK.value = k;
    mlePlume.uniforms.uT.value = Tm;
    for (const p of plumes) p.visible = k > 0.002 && G.ds.visible;
    mleLight.intensity = G.ds.visible ? 120 * k : 0;
  };

  /**
   * st.mode 'stack': {q, csAway (m), spin (rad), cbmT (s since the CBMs went, or −1), pivotY, tour {explode, shellOff,
   *   dsOff, rover pose...}}
   * st.mode 'vehicle': {q (attitude, +y = back), heat 0..1, wind (vec2, the windward side in the shield's frame),
   *   ebmT (s since SUFR, −1), coverT (s since the mortar, −1), chute {k, dir}, hsDrop (m), shell {up, side (world vec)}
   *   (after the back shell lets go), mle 0..1}
   * st.mode 'crane': {hDS (m: the descent stage's lower deck), hr (m: the rover's wheels), bridle (m), mobility,
   *   fly {x, y, pitch} (after the cut), flyDir (world unit), cut (bool), crashed, mle}
   * st.mode 'surf': {rover pose}
   */
  const update = (st) => {
    const Tm = st.clock ?? 0;
    const mode = st.mode;
    hideAll();
    resetParts();
    G.cruise.visible = mode === 'stack' && (st.csAway ?? 0) < 400;
    G.backshell.visible = mode === 'stack' || (mode === 'vehicle' && (st.shell?.up ?? 0) < 1600);
    G.heatshield.visible = mode === 'stack' || (mode === 'vehicle' && (st.hsDrop ?? 0) < 2500);
    G.ds.visible = mode !== 'surf';
    rov.visible = true;
    if (mode === 'stack') {
      const tour = st.tour ?? {};
      const ex = st.explode ?? 0;
      const so = tour.shellOff ?? 0;
      const sk = so * so;
      const dk = (tour.dsOff ?? 0) ** 2;
      G.cruise.position.y = (st.csAway ?? 0) + 1.8 * ex + sk * 12;
      G.backshell.position.y = 1.0 * ex + sk * 10;
      G.heatshield.position.y = -1.0 * ex - sk * 10;
      G.cruise.visible = G.cruise.visible && so < 0.98;
      G.backshell.visible = so < 0.98;
      G.heatshield.visible = so < 0.98;
      G.ds.position.y = MSL.dsY + dk * 8;
      G.ds.visible = (tour.dsOff ?? 0) < 0.98;
      if ((st.cbmT ?? -1) >= 0) {
        const t = st.cbmT;
        for (const c of cbms) {
          // pushed off sideways at ~1 m/s (MODEL)
          c.m.position.copy(c.p0).addScaledVector(c.d, 0.25 + 1.1 * t);
          c.m.visible = t < 120;
        }
      }
      poseRover(tour);
      rov.position.y = ROV_Y;
      body.quaternion.copy(st.q ?? _q.identity());
      if (st.spin) body.quaternion.multiply(_q.setFromAxisAngle(UP, st.spin));
      const cy = st.pivotY ?? OY;
      body.position.copy(_v.set(0, -cy, 0).applyQuaternion(body.quaternion));
      body.updateMatrixWorld(true);
      applyGhost(GG, st);
      return;
    }
    if (mode === 'vehicle') {
      for (const c of cbms) c.m.visible = false;
      poseRover({});
      body.quaternion.copy(st.q ?? _q.identity());
      body.position.copy(_v.set(0, -OY, 0).applyQuaternion(body.quaternion));
      body.updateMatrixWorld(true);
      // the entry balance masses, one every 2 s from SUFR (MODEL spacing), out at ~3 m/s and falling ahead
      const et = st.ebmT ?? -1;
      ebms.forEach((c, k) => {
        const t = et - k * 2.0;
        if (et < 0 || t < 0) return;
        c.m.position.copy(c.p0).addScaledVector(c.d, 3 * t).add(_w.set(0, -0.5 * 4 * t * t, 0));
        c.m.visible = t < 6;
      });
      const hd = st.hsDrop ?? 0;
      if (hd > 0) {
        G.heatshield.position.y = -hd;
        G.heatshield.rotation.set(Math.min(2.2, hd * 0.01), 0, Math.min(1.2, hd * 0.006));
      }
      // the mortar cover pops off
      if (cover && (st.coverT ?? -1) >= 0) {
        cover.position.y = coverY + 25 * st.coverT;
        cover.visible = st.coverT < 0.8;
      }
      // the back shell (and the chute) after the separation: away in the world (up, sideways)
      if (st.shell) {
        _w.set(0, st.shell.up, 0).add(st.shell.side ?? _v.set(0, 0, 0));
        G.backshell.position.copy(_w.applyQuaternion(_q.copy(body.quaternion).invert()));
        G.heatshield.visible = false;
        body.updateMatrixWorld(true);
      }
      // heat
      const hk = st.heat ?? 0;
      gm.uniforms.uK.value = hk;
      gm.uniforms.uT.value = Tm;
      if (st.wind) gm.uniforms.uWind.value.copy(st.wind);
      gm.glow.visible = hk > 0.002 && G.heatshield.visible;
      plasma.intensity = 90 * hk;
      setPlumes(st.mle ?? 0, Tm);
      // the chute from the mortar's mouth
      const ck = st.chute?.k ?? 0;
      if (ck > 0.001 && G.backshell.visible) {
        const top = new V3(0, BS_TOP + 0.05, 0).applyMatrix4(G.backshell.matrixWorld);
        const dir = (st.chute.dir ?? UP).clone().normalize();
        chuteH.visible = true;
        const C = CHUTE;
        const len = C.riser + C.L * Math.max(0.15, ck);
        const conf = top.clone().addScaledVector(dir, C.riser * Math.max(0.3, ck));
        chuteH.position.copy(top).addScaledVector(dir, len);
        chuteH.quaternion.setFromUnitVectors(UP, dir);
        const sx = 0.06 + 0.94 * ck ** 1.4;
        chute.g.scale.set(sx, Math.max(0.2, ck), sx);
        chute.lines.material.opacity = 0.8 * Math.min(1, ck * 2);
        riser.set(top, conf);
        root.worldToLocal(chuteH.position);
      }
      applyGhost(GG, st);
      return;
    }
    if (mode === 'crane') {
      G.backshell.visible = false;
      G.heatshield.visible = false;
      G.cruise.visible = false;
      for (const c of cbms) c.m.visible = false;
      // the descent stage's deck: over the origin until the cut, then the flyaway
      const f = st.fly;
      const dir = st.flyDir ?? new V3(0, 0, -1);
      const deck = f ? dir.clone().multiplyScalar(f.x).setY(f.y) : new V3(0, st.hDS, 0);
      const q = new THREE.Quaternion();
      if (f && f.pitch) q.setFromAxisAngle(new V3().crossVectors(UP, dir).normalize(), (f.pitch * Math.PI) / 180);
      body.quaternion.copy(q);
      body.position.copy(deck).sub(_v.set(0, MSL.dsY, 0).applyQuaternion(q));
      G.ds.visible = !st.crashed;
      poseRover({mobility: st.mobility ?? 0});
      // the rover: level, its wheels at hr over the ground point
      placeWorld(rov, _w.set(0, st.hr ?? 0, 0));
      body.updateMatrixWorld(true);
      setPlumes(st.mle ?? 0, Tm);
      if (!st.cut && (st.bridle ?? 0) > 0.02) {
        const bud = anchors.bud.getWorldPosition(new V3());
        const mid = new V3();
        MSL.bud.attach.forEach(([x, z], i) => {
          const p = new V3(x, MSL.rv.deck + 0.02, z).applyMatrix4(rov.matrixWorld);
          bridles[i].set(bud, p);
          mid.add(p);
        });
        mid.multiplyScalar(1 / 3);
        // the umbilical: a slack line to the deck's rear (MODEL: a small sag drawn straight)
        umb.set(bud.clone().add(_w.set(0.06, 0, 0)), new V3(0.25, MSL.rv.deck + 0.03, -0.3).applyMatrix4(rov.matrixWorld));
        bridleMid.position.copy(bud).lerp(mid, 0.55);
        root.worldToLocal(bridleMid.position);
      }
      applyGhost(GG, st);
      return;
    }
    // surf: the rover alone, its ground point at the origin
    G.backshell.visible = false;
    G.heatshield.visible = false;
    G.cruise.visible = false;
    G.ds.visible = false;
    body.quaternion.identity();
    body.position.set(0, 0, 0);
    poseRover(st.rover ?? {mobility: 1, mast: 1, hga: 1});
    rov.position.set(0, 0, 0);
    body.updateMatrixWorld(true);
    applyGhost(GG, st);
  };
  void bodyToWorld;
  return {root, P, anchors, update, chute, ROV_Y};
}
export {MSL};
