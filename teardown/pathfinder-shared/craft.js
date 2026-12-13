// Mars Pathfinder for the teardown (scripts/crafts/pathfinder.mjs, FACTS.md here): one instance of the builder, moved
// part by part. The frame of the builder (y = 0 at the heat-shield nose, +y toward the cruise stage) is kept; craft.update
// places it so the point `st.originAt` sits at the world origin:
//  - 'stack': the whole stack (arrival, the parts tour); the cruise stage drifts off along +y after separation;
//  - 'vehicle': the entry vehicle, then the chute out of the canister (disk-gap-band, 12.5 m [S]), the heat shield
//    dropping away, the lander sliding 20 m down its Kevlar bridle [S], the 24 airbag lobes, the 3 RAD motors' plumes
//    (MINH HỌA), the cut, the free fall; the world origin is the bagged lander's centre;
//  - 'ball': the bagged lander alone bouncing and rolling (its centre at the origin);
//  - 'surf': the lander on the ground (ground at y = 0 under its centre): bags retract, petals open, IMP, HGA, ASI/MET
//    mast, ramps, Sojourner stands up and drives down the rear ramp.
// The chute's shape and colour are MODEL (DGB proportions from Viking-heritage practice, colours not found [E]).
import * as THREE from 'three';
import {buildPathfinder, hsY, PF} from '../../scripts/crafts/pathfinder.mjs';

const V3 = THREE.Vector3;
const UP = new V3(0, 1, 0);
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {cruise: ['cruise'], aeroshell: ['backshell', 'heatshield'], bags: ['lander'], lander: ['lander'], imp: ['lander'], rover: ['rover']};
const CUT = /backshell \(|heat shield \(|canister|ISA electronics|airbag lobe/i;
/** the bagged lander's centre in the lander's own frame (above its base bottom) */
export const BALL_C = 0.29;
/** the bag cluster's lowest point under that centre (base face: off 0.62 + lobe radius 0.7 + base) */
export const BALL_LOW = 0.62 + 0.7 + BALL_C;
/** the base petal's bottom over the ground for the bags' state k (1 full .. 0 retracted) */
export const baseLift = (k) => PF.lift + (BALL_LOW - BALL_C - PF.lift) * k;

function plumeMat(c0 = [1.0, 0.72, 0.42]) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.4);
        float a = uK * core * pow(clamp(y, 0.0, 1.0), 1.6) * 0.6 * (0.86 + 0.14 * sin(uT * 70.0 + y * 25.0));
        vec3 c = mix(vec3(${c0.join(',')}), vec3(1.0, 0.97, 0.9), core);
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
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float r = length(vP.xz) / ${R.toFixed(3)}; float core = 1.0 - smoothstep(0.0, 1.05, r);
        float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.0);
        float a = uK * (0.55 * core + 0.6 * rim) * (0.9 + 0.1 * sin(uT * 31.0 + r * 9.0));
        vec3 c = mix(vec3(1.0, 0.42, 0.16), vec3(1.0, 0.86, 0.66), core);
        gl_FragColor = vec4(c * a * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}

/** the disk-gap-band chute: crown up (+y), the band's skirt at y = 0, lines to the confluence at -L (MODEL shape) */
export const CHUTE = {D0: 12.5, Rd: 4.1, crown: 1.7, gap: 0.55, band: 1.15, L: 16.5, riser: 5.0};
function buildChute() {
  const C = CHUTE;
  const g = new THREE.Group();
  g.name = 'Parachute (disk-gap-band, Ø 12.5 m)';
  const n = 32;
  const cloth = new THREE.MeshStandardMaterial({name: 'Chute cloth (Dacron/nylon)', color: 0xffffff, vertexColors: true, roughness: 0.82, side: THREE.DoubleSide});
  const gores = (geo, accent) => {
    const p = geo.attributes.position;
    const col = [];
    const ca = new THREE.Color('#f6f4ee');
    const cb = new THREE.Color('#e7e3da');
    const co = new THREE.Color('#e2662e');
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const k = Math.floor(((a / (Math.PI * 2)) * n + n) % n);
      const c = accent && k % 8 === 0 ? co : k % 2 ? ca : cb;
      col.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  };
  // the disk: a shallow dome, with a vent at the crown
  const yb = C.band + C.gap;
  const prof = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    prof.push(new THREE.Vector2(0.35 + (C.Rd - 0.35) * Math.sin((u * Math.PI) / 2), yb + C.crown * Math.cos((u * Math.PI) / 2)));
  }
  const disk = new THREE.Mesh(gores(new THREE.LatheGeometry(prof, n * 3), true), cloth);
  disk.castShadow = true;
  g.add(disk);
  // the band: a slightly narrower cylinder below the gap
  const band = new THREE.Mesh(gores(new THREE.CylinderGeometry(C.Rd * 0.97, C.Rd * 0.94, C.band, n * 3, 1, true).translate(0, C.band / 2, 0), true), cloth);
  band.castShadow = true;
  g.add(band);
  // the radials across the gap (tapes) and the suspension lines to the confluence
  const pos = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pos.push(c * C.Rd * 0.97, C.band, s * C.Rd * 0.97, c * C.Rd, yb, s * C.Rd);
    pos.push(c * C.Rd * 0.94, 0, s * C.Rd * 0.94, 0, -C.L, 0);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xe9e4d8, transparent: true, opacity: 0.85}));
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
        m.userData = {cut, op: m.opacity, tr: m.transparent};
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
      m.clippingPlanes = sec && m.userData.cut ? [G.section] : null;
      m.transparent = m.userData.tr || ghost > 0.01;
      m.opacity = m.userData.op * (1 - 0.9 * ghost);
      m.depthWrite = ghost < 0.5;
    }
  }
};

export function buildCraft() {
  const root = new THREE.Group();
  const P = buildPathfinder();
  const body = P.root;
  root.add(body);
  const G = P.groups;
  const lan = G.lander;
  const LAN_Y = lan.position.y;
  // Sojourner faces the rear ramp (−x on petal 0) and drives off it: a wrapper carries it along the deck and the ramp
  const rov = P.pivots.rover;
  const petal0 = P.pivots.petals[0];
  const drv = new THREE.Group();
  drv.name = 'Rover drive path';
  petal0.add(drv);
  drv.position.copy(rov.position);
  drv.add(rov);
  rov.position.set(0, 0, 0);
  rov.rotation.y = Math.PI;
  const RAMP_X = PF.ramp.x;
  const RAMP_L = PF.ramp.L;
  const ANG = PF.ramp.ang;
  /** the rover's place along its path (m): x on petal 0 (its frame), height, pitch */
  const roverPose = (s) => {
    const L0 = RAMP_X;
    const wb = 0.25; // half wheelbase: the pitch blends over it
    let x;
    let y;
    if (s <= L0) {
      x = -s;
      y = 0;
    } else if (s <= L0 + RAMP_L) {
      x = -L0 - (s - L0) * Math.cos(ANG);
      y = -(s - L0) * Math.sin(ANG);
    } else {
      x = -L0 - RAMP_L * Math.cos(ANG) - (s - L0 - RAMP_L);
      y = -RAMP_L * Math.sin(ANG);
    }
    const k1 = Math.min(1, Math.max(0, (s - L0 + wb) / (2 * wb)));
    const k2 = Math.min(1, Math.max(0, (s - L0 - RAMP_L + wb) / (2 * wb)));
    const sm = (u) => u * u * (3 - 2 * u);
    const pitch = ANG * (sm(k1) - sm(k2));
    // lift the body a little on the knees so the wheels sit on both slopes across a kink (MODEL)
    const knee = 0.02 * (Math.sin(Math.PI * k1) + Math.sin(Math.PI * k2));
    return {x, y: y + knee + 0.004, pitch};
  };
  const wheelSpin = (s) => {
    for (const w of P.wheels ?? []) w.rotation.z = s / PF.rv.wheelR;
  };

  // the heat glow on the shield's front, and the plasma's light
  const gm = glowMat(PF.hs.R);
  {
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const r = (PF.hs.R * 1.02 * i) / 16;
      pts.push(new THREE.Vector2(r, hsY(Math.min(r, PF.hs.R)) - 0.035));
    }
    const glow = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), gm);
    glow.userData.noAO = true;
    glow.frustumCulled = false;
    G.heatshield.add(glow);
    gm.glow = glow;
  }
  const plasma = new THREE.PointLight('#ff9a52', 0, 30, 1.6);
  plasma.position.set(0, -1.6, 0);
  G.heatshield.add(plasma);
  // RAD plumes from the three nozzles (MINH HỌA: length and colour)
  const radPlume = plumeMat();
  const plumes = (PF.rad.nozzles ?? []).map(({p, dir}) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 1.0, 6.0, 20, 4, true).translate(0, -3.0, 0), radPlume);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(new V3(0, -1, 0), dir.clone().normalize());
    m.userData.noAO = true;
    m.frustumCulled = false;
    G.backshell.add(m);
    return m;
  });
  const radLight = new THREE.PointLight('#ffb070', 0, 60, 1.4);
  radLight.position.set(0, 0.2, 0);
  G.backshell.add(radLight);
  // the chute, its riser to the canister, the bridle to the lander's apex
  const chute = buildChute();
  const chuteH = new THREE.Group();
  chuteH.add(chute.g);
  root.add(chuteH);
  const riser = cord(0.02, 0xe6e0d2, 'Chute riser');
  const bridle = cord(0.012, 0xd8b23a, 'Bridle (Kevlar, 20 m)');
  root.add(riser.m, bridle.m);

  const GG = ghostable({cruise: G.cruise, backshell: G.backshell, heatshield: G.heatshield, lander: lan, rover: G.rover});
  // the chute's own mats follow the aeroshell's ghosting in the tour (not used there): leave them

  const anchors = {...P.anchors};
  const mk = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  mk('chute', chute.g, CHUTE.Rd * 0.7, CHUTE.band + CHUTE.gap + CHUTE.crown * 0.7, 0);
  mk('ball', lan, 1.2, BALL_C + 0.9, 0.6);
  mk('cells', G.cruise, 0.95, PF.cs.y1 + 0.01, 0.2);
  mk('apex', lan, 0, PF.ld.H + 0.04, 0);
  mk('ramp', petal0, -RAMP_X - 0.35, -0.12, PF.rv.u);

  const _q = new THREE.Quaternion();
  const _v = new V3();
  const _w = new V3();
  /** world position of a point given in the body (builder) frame */
  const bodyToWorld = (x, y, z, out = new V3()) => out.set(x, y, z).applyMatrix4(body.matrixWorld);
  /**
   * st.mode 'stack': {q (stack attitude), csAway (m the cruise stage has drifted along +y), spin (rad), explode 0..1,
   *   tour {bags, petals, imp, hga, asi, ramps, stand, apxs, shellOff}}
   * st.mode 'vehicle': {q (attitude, +y = back), heat 0..1, chute {k 0..1, dir (world unit, from the canister to the
   *   canopy)}, hsDrop (m), bridle (m paid out), bags {k, mode}, rad 0..1, away (m the backshell has flown off after the
   *   cut, along its axis), awaySide (world vec, m)}
   * st.mode 'ball': {rollQ (world), bags 1}
   * st.mode 'surf': {bags (1 .. 0 retracted), petals, imp, impYaw, hga, asi, ramps, stand, roverS (m), apxs}
   */
  const update = (st) => {
    const Tm = st.clock ?? 0;
    const mode = st.mode;
    const stack = mode === 'stack';
    G.cruise.visible = stack && (st.csAway ?? 0) < 400;
    G.backshell.visible = stack || (mode === 'vehicle' && (st.away ?? 0) < 1500);
    G.heatshield.visible = stack || (mode === 'vehicle' && (st.hsDrop ?? 0) < 2500);
    chuteH.visible = false;
    riser.m.visible = false;
    bridle.m.visible = false;
    for (const p of plumes) p.visible = false;
    radLight.intensity = 0;
    gm.glow.visible = false;
    plasma.intensity = 0;
    // lander-internal poses
    const tour = st.tour ?? {};
    const sf = mode === 'surf' ? st : stack ? tour : {};
    P.setPetals(sf.petals ?? 0);
    P.setIMP(sf.imp ?? 0, sf.impYaw ?? 0.6);
    P.setHGA(sf.hga ?? 0);
    P.setASI(sf.asi ?? 0);
    P.setRamps(sf.ramps ?? 0);
    P.setRoverStand(sf.stand ?? 0);
    P.setAPXS(sf.apxs ?? 0);
    {
      const rp = roverPose(sf.roverS ?? 0);
      drv.position.set(rp.x, rp.y, PF.rv.u);
      drv.rotation.set(0, 0, rp.pitch);
      wheelSpin(sf.roverS ?? 0);
    }
    G.heatshield.position.set(0, 0, 0);
    G.heatshield.rotation.set(0, 0, 0);
    G.backshell.position.set(0, 0, 0);
    G.cruise.position.set(0, 0, 0);
    G.cruise.rotation.set(0, 0, 0);
    lan.position.set(0, LAN_Y, 0);
    let ballY = LAN_Y + BALL_C; // the bagged lander's centre, body frame
    if (stack) {
      const ex = st.explode ?? 0;
      const so = tour.shellOff ?? 0;
      const sk = so * so;
      G.cruise.position.y = (st.csAway ?? 0) + 1.4 * ex + sk * 9;
      G.backshell.position.y = 0.75 * ex + sk * 7;
      G.heatshield.position.y = -0.7 * ex - sk * 7;
      G.cruise.visible = G.cruise.visible && so < 0.98;
      G.backshell.visible = so < 0.98;
      G.heatshield.visible = so < 0.98;
      if ((tour.bags ?? 0) > 0.06) P.setBags(tour.bags, 'inflate');
      else if ((sf.petals ?? 0) > 0.01 || (tour.bags ?? 0) > 0) P.setBags(0, 'retract');
      else P.setBags(0, 'pack');
      // pivot about the stack's middle (or the lander's when the shell is off)
      body.quaternion.copy(st.q ?? _q.identity());
      if (st.spin) body.quaternion.multiply(_q.setFromAxisAngle(UP, st.spin));
      const cy = st.pivotY ?? 0.75;
      body.position.copy(_v.set(0, -cy, 0).applyQuaternion(body.quaternion));
      body.updateMatrixWorld(true);
      applyGhost(GG, st);
      return;
    }
    if (mode === 'vehicle') {
      // heat shield away, lander down the bridle, backshell away after the cut
      const hd = st.hsDrop ?? 0;
      if (hd > 0) {
        G.heatshield.position.y = -hd;
        G.heatshield.rotation.set(Math.min(2.2, hd * 0.012), 0, Math.min(1.4, hd * 0.007));
      }
      const br = st.bridle ?? 0;
      const aw = st.away ?? 0;
      lan.position.y = LAN_Y - br - aw;
      ballY = lan.position.y + BALL_C;
      const b = st.bags ?? {k: 0, mode: 'pack'};
      P.setBags(b.k, b.mode);
      body.quaternion.copy(st.q ?? _q.identity());
      body.position.copy(_v.set(0, -ballY, 0).applyQuaternion(body.quaternion));
      if (st.awaySide) body.position.add(st.awaySide);
      // the lander keeps to the origin even when the shell is pushed sideways
      body.updateMatrixWorld(true);
      if (st.awaySide) {
        lan.position.add(_w.copy(st.awaySide).negate().applyQuaternion(_q.copy(body.quaternion).invert()));
        body.updateMatrixWorld(true);
      }
      // heat
      const hk = st.heat ?? 0;
      gm.uniforms.uK.value = hk;
      gm.uniforms.uT.value = Tm;
      gm.glow.visible = hk > 0.002 && G.heatshield.visible;
      plasma.intensity = 60 * hk;
      // RAD
      const rk = st.rad ?? 0;
      radPlume.uniforms.uK.value = rk;
      radPlume.uniforms.uT.value = Tm;
      for (const p of plumes) p.visible = rk > 0.002;
      radLight.intensity = 400 * rk;
      // the chute from the canister's top
      const ck = st.chute?.k ?? 0;
      const top = bodyToWorld(0, PF.can.y1, 0);
      if (ck > 0.001 && G.backshell.visible) {
        const dir = (st.chute.dir ?? UP).clone().normalize();
        chuteH.visible = true;
        const C = CHUTE;
        const len = C.riser + C.L * Math.max(0.15, ck);
        const conf = top.clone().addScaledVector(dir, C.riser * Math.max(0.3, ck));
        chuteH.position.copy(top).addScaledVector(dir, len);
        chuteH.quaternion.setFromUnitVectors(UP, dir);
        const sx = 0.06 + 0.94 * ck ** 1.4;
        chute.g.scale.set(sx, Math.max(0.2, ck), sx);
        chute.lines.material.opacity = 0.85 * Math.min(1, ck * 2);
        riser.set(top, conf);
        root.worldToLocal(chuteH.position);
      }
      // the bridle, from the backshell's inner top to the lander's apex fitting (till the cut)
      if (br > 0.02 && aw <= 0) {
        const a = bodyToWorld(0, PF.bs.top - 0.1, 0);
        const z = _w.set(0, PF.ld.H + 0.03, 0).applyMatrix4(lan.matrixWorld).clone();
        bridle.set(a, z);
      }
      applyGhost(GG, st);
      return;
    }
    // ball / surf: the lander alone
    G.cruise.visible = false;
    const bk = mode === 'ball' ? 1 : st.bags ?? 0;
    P.setBags(bk, mode === 'ball' ? 'inflate' : 'retract');
    if (mode === 'ball') {
      body.quaternion.copy(st.rollQ ?? _q.identity());
      body.position.copy(_v.set(0, -ballY, 0).applyQuaternion(body.quaternion));
    } else {
      body.quaternion.identity();
      body.position.set(0, baseLift(bk) - LAN_Y, 0);
    }
    body.updateMatrixWorld(true);
    applyGhost(GG, st);
  };
  return {root, P, anchors, update, chute, LAN_Y};
}
export {PF};
