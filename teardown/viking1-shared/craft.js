// Viking 1 for the teardown: the lander (scripts/crafts/viking-lander.mjs) inside the capsule (aeroshell + base cover from
// scripts/crafts/viking-orbiter.mjs's buildVikingCapsule, split in two), the disk-gap-band chute on its 48 lines, and what
// the page moves: the entry glow on the aeroshell, the chute's inflation, the aeroshell falling away, the legs, the chute
// and base cover pulling away, the 3 x 18 plumes, the dust at touchdown, the section and the ghosting.
// Frames: the lander's own (origin on the ground under the body, +y up); the capsule's (apex +y). In flight the lander
// rides upside down in the capsule (its feet toward the aeroshell) at LANDER_IN.
import * as THREE from 'three';
import {buildVikingLander, VK} from '../../scripts/crafts/viking-lander.mjs';
import {buildVikingCapsule, VO} from '../../scripts/crafts/viking-orbiter.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
export const SECTION_N = new V3(0, 0, -1);
export const PART_GROUP = {legs: ['legs'], power: ['power'], comms: ['comms'], cameras: ['cameras'], sampler: ['sampler'], descent: ['descent'], science: ['science', 'core'], capsule: ['shell', 'cover']};
const CLIP = /blanket|deck plate|bottom plate|wind cover|camera housing|dome top/i;
// the lander in the capsule frame: rotated 180 deg about x, its body bottom ~0.30 m inside the aeroshell's rim plane
export const LANDER_IN = {y: VO.cap.ring + 0.52};
// the chute [S BLDT Table 1]: D0 16.15 m; disk 11.73 m (vent 1.13 m), gap 0.67 m, band 1.95 m; 48 lines 27.4 m; riser
// to a swivel 2.3 m above the vehicle; the canopy hangs 29.8 m behind it
export const CH = {disk: 11.73 / 2, vent: 1.13 / 2, gap: 0.67, band: 1.95, lines: 27.4, riser: 2.3, behind: 29.8, n: 48};

function glowMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float r = length(vP.xz) / 1.77; float core = 1.0 - smoothstep(0.0, 1.05, r);
        float rim = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 2.0);
        float fl = 0.9 + 0.1 * sin(uT * 31.0 + r * 9.0);
        float a = uK * (0.55 * core + 0.6 * rim) * fl;
        vec3 c = mix(vec3(1.0, 0.42, 0.16), vec3(1.0, 0.86, 0.66), core);
        gl_FragColor = vec4(c * a * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}
function wakeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float side = pow(abs(dot(vN, vV)), 1.2);
        float a = uK * side * pow(y, 2.2) * 0.22 * (0.85 + 0.15 * sin(uT * 23.0 + y * 14.0 + vUv.x * 40.0));
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.28) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function plumeMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(abs(dot(vN, vV)), 1.6);
        float a = uK * core * pow(y, 1.6) * 0.07 * (0.9 + 0.1 * sin(uT * 60.0 + y * 25.0));
        vec3 c = mix(vec3(0.6, 0.72, 1.0), vec3(1.0, 0.96, 0.9), core);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** the disk-gap-band canopy (apex +y, skirt at y = 0) with its 48 lines to the swivel at -lines, and the riser */
function buildChute() {
  const g = new THREE.Group();
  g.name = 'Disk-gap-band parachute';
  const cloth = new THREE.MeshStandardMaterial({name: 'Parachute canopy (Dacron)', color: 0xf4f1ea, roughness: 0.85, side: THREE.DoubleSide});
  const band = new THREE.MeshStandardMaterial({name: 'Parachute band (orange)', color: 0xe0622a, roughness: 0.85, side: THREE.DoubleSide});
  const line = new THREE.MeshStandardMaterial({name: 'Suspension lines (Dacron)', color: 0xe8e4da, roughness: 0.9});
  // the disk as a shallow dome (inflated: 11.6 m across overall [S]); gores show as 48 ribs
  const dome = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const r = CH.vent + (CH.disk - CH.vent) * u;
    dome.push(new THREE.Vector2(r * 0.92, CH.gap + CH.band + 2.6 * Math.cos((u * Math.PI) / 2)));
  }
  const disk = new THREE.Mesh(new THREE.LatheGeometry(dome, CH.n), cloth);
  disk.name = 'Parachute disk';
  g.add(disk);
  const bandG = new THREE.Mesh(new THREE.CylinderGeometry(CH.disk * 0.9, CH.disk * 0.82, CH.band, CH.n, 1, true), band);
  bandG.position.y = CH.band / 2;
  bandG.name = 'Parachute band';
  g.add(bandG);
  // the lines: from the band's skirt to the swivel
  const skirtR = CH.disk * 0.82;
  const pos = [];
  for (let i = 0; i < CH.n; i++) {
    const a = (i / CH.n) * Math.PI * 2;
    pos.push(Math.cos(a) * skirtR, 0, Math.sin(a) * skirtR, 0, -CH.lines * 0.95, 0);
    pos.push(Math.cos(a) * CH.disk * 0.92, CH.gap + CH.band + 0.2, Math.sin(a) * CH.disk * 0.92, Math.cos(a) * skirtR, 0, Math.sin(a) * skirtR);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: 0xd9d4c8, transparent: true, opacity: 0.75}));
  lines.name = 'Suspension lines';
  g.add(lines);
  const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, CH.riser, 6), line);
  riser.position.y = -CH.lines * 0.95 - CH.riser / 2;
  riser.name = 'Riser and swivel';
  g.add(riser);
  return {g, disk, band: bandG, lines, mats: [cloth, band]};
}

export function buildCraft() {
  const root = new THREE.Group();
  // the lander
  const B = buildVikingLander({legs: 1, hga: 1, meteo: 1});
  const landerHolder = new THREE.Group();
  landerHolder.add(B.root);
  root.add(landerHolder);
  // the capsule, split: aeroshell / base cover (+ mortar)
  const C = buildVikingCapsule({});
  const shell = new THREE.Group();
  shell.name = 'shell';
  const cover = new THREE.Group();
  cover.name = 'cover';
  for (const o of [...C.root.children]) (/aeroshell/i.test(o.name) ? shell : cover).add(o);
  const capsule = new THREE.Group();
  capsule.add(shell, cover);
  root.add(capsule);
  // glow + wake on the aeroshell (in the capsule frame the apex is +y)
  const gm = glowMat();
  const prof = [];
  {
    const c = VO.cap;
    const th = c.half * D2R;
    const R = c.D / 2;
    const rT = c.Rn * Math.cos(th);
    const capD = c.Rn * (1 - Math.sin(th));
    const coneH = (R - rT) * Math.tan(Math.PI / 2 - th);
    const yApex = c.ring + capD + coneH;
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * (Math.PI / 2 - th);
      prof.push(new THREE.Vector2(c.Rn * Math.sin(t) * 1.04, yApex - c.Rn * (1 - Math.cos(t)) + 0.06));
    }
    prof.push(new THREE.Vector2(R * 1.05, c.ring + 0.02));
  }
  const glow = new THREE.Mesh(new THREE.LatheGeometry(prof, 64), gm);
  glow.userData.noAO = true;
  glow.frustumCulled = false;
  shell.add(glow);
  const wm = wakeMat();
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 0.4, 9, 48, 8, true), wm);
  wake.position.y = VO.cap.ring - 4.5;
  wake.userData.noAO = true;
  wake.frustumCulled = false;
  capsule.add(wake);
  // the chute, its lines' swivel tied to the mortar point on the base cover's top
  const chute = buildChute();
  const chuteHolder = new THREE.Group();
  chuteHolder.add(chute.g);
  root.add(chuteHolder);
  // plumes on the 3 engines (down along the lander's -y)
  const pm = plumeMat();
  const plumes = [];
  for (const e of B.engines) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.02, 1.2, 24, 4, true), pm);
    p.position.y = -0.6;
    p.userData.noAO = true;
    p.frustumCulled = false;
    e.exit.add(p);
    plumes.push(p);
  }
  // ghost materials per group, for the parts tour
  const groups = {...B.groups, shell, cover};
  const section = new THREE.Plane(SECTION_N.clone(), 0);
  const mats = {};
  for (const [k, g] of Object.entries(groups)) {
    const cache = new Map();
    mats[k] = [];
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const cut = CLIP.test(o.name) || CLIP.test(o.material.name);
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
      o.castShadow = true;
      o.receiveShadow = true;
    });
  }
  chute.g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  const anchors = {...B.anchors};
  const mk = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
  };
  mk('shell', shell, 1.2, VO.cap.ring + 0.3, 0);
  mk('cover', cover, 0.9, VO.cap.ring - 0.7, 0);
  mk('chute', chute.g, 0, CH.gap + CH.band + 2.2, 0);
  const _q = new THREE.Quaternion();
  const _v = new V3();
  /**
   * st: {mode: 'cruise' | 'free' (lander alone), capQ (capsule attitude), landerIn (0/1: lander rides in the capsule),
   *      shellAway (m the aeroshell has fallen away along the capsule's +y), coverAway (m the base cover + chute pulled
   *      back), chute 0..1 (inflation), chuteDir (world, canopy direction from the swivel), legs, hga, meteo, boom
   *      {ext, az, el, scoop}, cam [az1, az2], heat 0..1, flame 0..1, clock, section, focus, focusK, landerQ}
   */
  const update = (st) => {
    const T = st.clock ?? 0;
    B.setLegs(st.legs ?? 1);
    B.setHga(st.hgaK ?? 1, st.hgaAz ?? 30, st.hgaEl ?? 35);
    B.setMeteo(st.meteo ?? 1);
    const bm = st.boom ?? {};
    B.setBoom(bm.ext ?? 0.1, bm.az ?? 0, bm.el ?? 0, bm.scoop ?? 0);
    B.setCam(0, st.cam?.[0] ?? 0);
    B.setCam(1, st.cam?.[1] ?? 0);
    const capOn = st.capsule !== false;
    capsule.visible = capOn;
    capsule.quaternion.copy(st.capQ ?? _q.identity());
    capsule.position.copy(st.capPos ?? _v.set(0, 0, 0));
    shell.visible = capOn && (st.shellAway ?? 0) < 400;
    shell.position.set(0, 0, 0);
    shell.rotation.set(0, 0, 0);
    if (st.shellAway > 0) {
      shell.position.y = st.shellAway; // away from the lander: ahead, along the velocity (the apex leads)
      shell.rotation.x = Math.min(1.2, st.shellAway * 0.004);
    }
    cover.position.set(0, -(st.coverAway ?? 0), 0);
    cover.visible = capOn && (st.coverAway ?? 0) < 600;
    // the lander: in the capsule (upside down) or free (its own attitude)
    if (st.landerIn) {
      _q.setFromAxisAngle(new V3(1, 0, 0), Math.PI);
      landerHolder.quaternion.copy(capsule.quaternion).multiply(_q);
      landerHolder.position.set(0, LANDER_IN.y, 0).applyQuaternion(capsule.quaternion).add(capsule.position);
    } else {
      landerHolder.quaternion.copy(st.landerQ ?? _q.identity());
      landerHolder.position.copy(st.landerPos ?? _v.set(0, 0, 0));
    }
    landerHolder.visible = st.lander !== false;
    // the chute: the swivel at the mortar point (base cover top), the canopy downwind along chuteDir
    const ck = st.chute ?? 0;
    chuteHolder.visible = ck > 0.001 && capOn && (st.coverAway ?? 0) < 600;
    if (chuteHolder.visible) {
      cover.updateMatrixWorld(true);
      const swivel = new V3(0, C.dims.yTop - 0.2, 0);
      cover.localToWorld(swivel);
      root.worldToLocal(swivel);
      const dir = (st.chuteDir ?? new V3(0, 1, 0)).clone().normalize();
      chuteHolder.position.copy(swivel).addScaledVector(dir, CH.riser + CH.lines * 0.95 * Math.max(0.15, ck));
      chuteHolder.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir);
      const s = 0.12 + 0.88 * ck;
      chute.g.scale.set(s, Math.max(0.3, ck), s);
      chute.lines.material.opacity = 0.75 * Math.min(1, ck * 2);
    }
    // plumes and glow
    pm.uniforms.uK.value = st.flame ?? 0;
    pm.uniforms.uT.value = T;
    for (const p of plumes) {
      p.visible = (st.flame ?? 0) > 0.001;
      p.scale.set(1, 0.6 + 0.8 * (st.flame ?? 0), 1);
    }
    gm.uniforms.uK.value = st.heat ?? 0;
    gm.uniforms.uT.value = T;
    glow.visible = (st.heat ?? 0) > 0.002;
    wm.uniforms.uK.value = st.heat ?? 0;
    wm.uniforms.uT.value = T;
    wake.visible = glow.visible;
    // section and ghosting
    const sec = (st.section ?? 0) > 0.001;
    section.constant = sec ? 0.02 + (1 - st.section) * 2.5 : 0;
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = sec && m.userData.cut ? [section] : null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
  };
  return {root, B, C, anchors, section, update, mats, landerHolder, capsule, shell, cover, chute, chuteHolder, plumes};
}
export {VK, D2R};
