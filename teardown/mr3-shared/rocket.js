// Freedom 7 on its Mercury-Redstone, for the page: the Antrosphere builders (scripts/crafts/mercury-redstone.mjs +
// mercury.mjs) plus what only the page needs: per-part materials (ghosting), the section plane, the propellant levels, the
// A-7's flame, the escape motor's three jets throwing the tower off at cutoff, the posigrades, the retros (three motors,
// 5 s apart), the retropack falling away, the entry glow, the drogue, the main canopy pulled out by the canister, the
// landing bag. update(state) poses everything from the flight state; nothing keeps time of its own.
import * as THREE from 'three';
import {plume} from '../titan-shared/exhaust.js';
import {buildMercuryRedstone, MR} from '../../scripts/crafts/mercury-redstone.mjs';
import {MC} from '../../scripts/crafts/mercury.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** the spacecraft's centre of mass in the rocket frame (for its turns) [E] */
export const CAP_CG = MR.sc + 1.05;
export const CAP_Y = MR.sc + 1.3; // a point to look at on the capsule

export function buildRocket() {
  const B = buildMercuryRedstone();
  const {root, mercury, capsule, levels, vanes, rudders} = B;
  const G = {...B.groups, ...Object.fromEntries(Object.entries(mercury.groups).map(([k, g]) => [k, g]))};
  const anchors = {...B.anchors, ...mercury.anchors};
  // the capsule turns about its CG: an inner group so the rocket frame stays the rocket's
  const craft = new THREE.Group();
  craft.name = 'Capsule pose';
  capsule.remove(mercury.root);
  craft.add(mercury.root);
  mercury.root.position.y = -(CAP_CG - MR.sc);
  craft.position.y = CAP_CG - MR.sc;
  capsule.add(craft);
  const booster = new THREE.Group();
  booster.name = 'Booster (falls back)';
  for (const k of ['tail', 'eng', 'tank', 'inst', 'adapter']) {
    root.remove(G[k]);
    booster.add(G[k]);
  }
  root.add(booster);

  // ------------------------------------------------------------ flames
  const a7 = plume({r0: 0.36, r1: 1.2, len: 16, core: '#fff4e2', mid: '#ffb663', edge: '#ff7428', diam: 0.65, dense: 1.3, sheath: 0.7, flow: 34, seed: 3, hot: 2.8, warm: 1.0, flat: 0.55, coreW: 0.9});
  a7.position.y = MR.yExit;
  G.eng.add(a7);
  const small = (seed, r0, len) => plume({r0, r1: r0 * 3, len, core: '#fff6e6', mid: '#ffc27a', edge: '#ff8a40', diam: 0.1, dense: 1.2, sheath: 0.4, flow: 20, seed, hot: 2.2, warm: 0.9, flat: 0.6, coreW: 0.8});
  // the escape motor: three canted jets at the base of its case
  const escJets = [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 6 + Math.PI / 3;
    const p = small(10 + k, 0.07, 4.5);
    p.position.set(0.07 * Math.cos(a), MC.yTruss - 0.18, 0.07 * Math.sin(a));
    p.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(-Math.cos(a) * Math.sin(19 * D2R), Math.cos(19 * D2R), -Math.sin(a) * Math.sin(19 * D2R)));
    mercury.tower.add(p);
    return p;
  });
  const retroJets = [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    const p = small(20 + k, 0.07, 3.0);
    p.position.set(0.2 * Math.cos(a), 0.0, 0.2 * Math.sin(a));
    mercury.retro.add(p);
    return p;
  });
  const posiJets = [0, 1, 2].map((k) => {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2 + Math.PI / 3;
    const p = small(30 + k, 0.035, 1.4);
    p.position.set(0.33 * Math.cos(a), 0.02, 0.33 * Math.sin(a));
    mercury.retro.add(p);
    return p;
  });
  const flameLight = new THREE.PointLight('#ffb070', 0, 60, 2);
  flameLight.position.y = -2;
  root.add(flameLight);

  // ------------------------------------------------------------ entry glow: a soft shell ahead of the heat shield + the wake
  const glowMat = new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}},
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vV; void main(){ float r = pow(clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0), 1.6); vec3 c = mix(vec3(1.0, 0.55, 0.25), vec3(1.0, 0.85, 0.6), r); gl_FragColor = vec4(c * uK * (0.35 + 0.9 * r), uK * (0.25 + 0.7 * r)); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 16, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), glowMat);
  glow.scale.set(1.15, 0.55, 1.15);
  glow.position.y = MC.yMax - 0.05;
  glow.userData.noAO = true;
  mercury.root.add(glow);
  const wake = plume({r0: 0.9, r1: 1.6, len: 14, core: '#ffd9b0', mid: '#ff9a5a', edge: '#ff5a2a', diam: 0.0, dense: 0.35, sheath: 0.3, flow: 60, seed: 7, hot: 1.4, warm: 0.7, flat: 0.7, coreW: 0.6});
  wake.rotation.z = Math.PI; // trailing toward +y (the small end), behind the blunt end
  wake.position.y = MC.yMax;
  mercury.root.add(wake);

  // ------------------------------------------------------------ parachutes (in the capsule frame; the capsule hangs under them)
  const cloth = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.85, side: THREE.DoubleSide, map: ringsailMap()});
  const lineMat = new THREE.LineBasicMaterial({color: 0x5a5650, transparent: true, opacity: 0.8});
  const canopy = (R, depth, lines, riser) => {
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      pts.push(new THREE.Vector2(R * Math.sin(u * Math.PI / 2) * (1 - 0.06 * u), depth * Math.cos(u * Math.PI / 2)));
    }
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), cloth);
    m.position.y = riser;
    g.add(m);
    const lp = [];
    for (let k = 0; k < lines; k++) {
      const a = (k / lines) * Math.PI * 2;
      lp.push(0, 0, 0, R * 0.94 * Math.cos(a), riser, R * 0.94 * Math.sin(a));
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    g.add(new THREE.LineSegments(lg, lineMat));
    g.userData.noAO = true;
    return g;
  };
  const drogue = canopy(0.92, 0.6, 12, 9.1);
  drogue.position.y = MC.yCan;
  const main = canopy(9.6, 4.6, 36, 21);
  main.position.y = MC.yCyl;
  mercury.root.add(drogue, main);
  drogue.visible = main.visible = false;
  // the canister pulled off by the main (falls away above)
  const canHome = mercury.canister.position.clone();

  // ------------------------------------------------------------ per-part materials (ghosting), the section plane
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const groupKeys = ['tail', 'eng', 'tank', 'inst', 'adapter', 'tower', 'retro', 'shield', 'cone', 'cyl', 'canister', 'cabin'];
  const allMats = new Set();
  for (const k of groupKeys) {
    const map = new Map();
    G[k].traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || o.material === cloth) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        map.set(m, c);
      }
      o.material = map.get(m);
      o.castShadow = true;
      o.receiveShadow = true;
    });
    G[k].userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  const nozzleMats = [...allMats].filter((m) => m.name === 'A-7 nozzle (inside)');
  for (const m of nozzleMats) m.emissive = new THREE.Color('#ff8a3a');
  const capMats = ['tower', 'retro', 'shield', 'cone', 'cyl', 'canister', 'cabin'].flatMap((k) => G[k].userData.mats);

  const wv = new V3();
  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    const ex = s.explode ?? 0;
    const flying = f.sepT > 0;
    // ---------------- the A-7 and the pad flame light
    const widen = 1 + 2.2 * THREE.MathUtils.smoothstep(h, 6000, 60000);
    a7.userData.set(f.kEng * (1 - 0.4 * THREE.MathUtils.smoothstep(h, 20000, 60000)), widen, clock);
    a7.scale.y *= 1 + 0.8 * THREE.MathUtils.smoothstep(h, 6000, 50000);
    for (const m of nozzleMats) m.emissiveIntensity = 1.2 * f.kEng;
    flameLight.intensity = 3000 * f.kEng * (1 - THREE.MathUtils.smoothstep(h, 200, 2000));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // vanes and rudders: small steering motions while the engine burns [E]
    const st = f.kEng > 0.1 && f.t > 0 ? 1 : 0;
    vanes.forEach((v, i) => (v.rotation.y = st * 6 * D2R * Math.sin(clock * 1.3 + i * 1.7)));
    rudders.forEach((r, i) => (r.rotation.y = st * 4 * D2R * Math.sin(clock * 0.9 + i * 2.1)));
    // ---------------- levels
    levels.lox.set(f.fillLox);
    levels.alc.set(f.fillAlc);
    // ---------------- the tower: escape motor fires at cutoff, the tower goes up and away
    const tt = f.tower;
    const tk = tt > 0 ? 1 : 0;
    escJets.forEach((p, i) => p.userData.set(tt > 0 && tt < 1.0 ? 1 - smooth((tt - 0.8) / 0.2) : 0, 1.0, clock + i * 0.3));
    const ty = tt > 0 ? (tt < 1 ? 160 * tt * tt : 160 + 320 * (tt - 1) - 4.9 * (tt - 1) ** 2) : 0;
    mercury.tower.position.set(tk * 0.6 * tt, ty + ex * 2.2, 0);
    mercury.tower.rotation.z = tk * 0.05 * tt;
    mercury.tower.visible = !(tt > 4);
    // ---------------- separation: the booster drops back (posigrades, ~4 m/s apart [D]) and turns away
    const ts = Math.max(0, f.sepT);
    booster.position.y = -(ts > 0 ? 4.2 * ts + 0.04 * ts * ts : 0) - ex * 0.0;
    booster.rotation.z = 0.004 * ts * ts;
    booster.visible = f.sepT < 25;
    posiJets.forEach((p, i) => p.userData.set(f.sepT > 0 && f.sepT < 1 ? 1 : 0, 1, clock + i));
    // the capsule's own attitude relative to the rocket axis
    const rel = flying ? (f.att - f.theta) * D2R : 0;
    craft.rotation.z = rel;
    // exploded view: the stack drawn apart along the axis
    G.adapter.position.y = ex * 0.6;
    G.inst.position.y = ex * 1.2;
    G.tank.position.y = ex * 0.6;
    capsule.position.y = MR.sc + ex * 2.4;
    mercury.retro.position.y = -ex * 0.9;
    mercury.groups.cyl.position.y = ex * 0.5;
    mercury.canister.position.y = canHome.y + ex * 1.0;
    // ---------------- retros (motor k fires at retroT 5k for 10 s), the pack falls away at tPack
    retroJets.forEach((p, k) => {
      const u = f.retroT - 5 * k;
      p.userData.set(u > 0 && u < 10 ? 1 : 0, 1.0, clock + k * 0.7);
    });
    const pk = Math.max(0, f.packT);
    mercury.retro.position.y += -(pk > 0 ? 0.8 * pk + 0.05 * pk * pk : 0);
    mercury.retro.rotation.x = 0.04 * pk * pk;
    mercury.retro.visible = !(f.packT > 12);
    // ---------------- entry glow (from ~80 km to ~20 km, strongest at the g peak)
    const eg = f.packT > 0 && f.drogueT < 0 ? smooth((85000 - h) / 25000) * (1 - smooth((26000 - h) / 9000)) : 0;
    glow.visible = eg > 0.01;
    glowMat.uniforms.uK.value = eg * 1.3;
    wake.userData.set(eg * 0.7, 1, clock);
    // ---------------- chutes; the canister goes with the main; the landing bag
    const dt = f.drogueT;
    const mt = f.mainT;
    drogue.visible = dt > 0 && mt < 0.5;
    drogue.scale.setScalar(0.1 + 0.9 * smooth(dt / 0.8));
    main.visible = mt > 0;
    if (main.visible) {
      const reef = mt < 4 ? 0.35 : 0.35 + 0.65 * smooth((mt - 4) / 2);
      main.scale.set(reef, Math.min(1, 0.2 + mt / 1.5), reef);
      // released at the splash [S]: the canopy spills its air and lies over on the water downwind
      const sp = f.splashT > 0 ? smooth(f.splashT / 3.5) : 0;
      // (the risers go slack: the whole canopy settles flat on the swell a few metres downwind)
      main.scale.y *= 1 - 0.96 * sp;
      main.scale.x *= 1 + 0.15 * sp;
      main.scale.z *= 1 + 0.15 * sp;
      main.position.set(14 * sp, MC.yCyl - 2.6 * sp, 0);
    }
    mercury.canister.visible = !(mt > 0.4);
    const bagK = smooth((mt - 6) / 4);
    mercury.bag.visible = bagK > 0.01;
    mercury.bag.scale.y = Math.max(0.01, bagK);
    mercury.shield.position.y = -1.2 * bagK;
    mercury.bag.position.y = MC.yMax * (1 - bagK);
    // ---------------- planes
    root.updateMatrixWorld(true);
    mat4.copy(root.matrixWorld);
    tmpN.getNormalMatrix(mat4);
    const sec = s.section ?? 0;
    sectionLocal.constant = sec > 0.001 ? 2.2 - sec * 2.2 : 1e6;
    section.copy(sectionLocal).applyMatrix4(mat4, tmpN);
    const cut = sec > 0.001;
    for (const m of allMats) m.clippingPlanes = cut ? [section] : null;
    if (flying && f.sepT > 12) for (const m of capMats) m.clippingPlanes = null;
    // ---------------- isolate: everything but the focused part fades
    const fk = s.focusK ?? 0;
    const near = {tower: ['tower'], capsule: ['cone', 'cyl', 'canister', 'cabin', 'shield'], retro: ['retro', 'shield'], inst: ['inst', 'adapter'], tank: ['tank'], eng: ['eng', 'tail'], pad: []};
    for (const k of groupKeys) {
      const keep = s.focus ? (near[s.focus] ?? groupKeys).includes(k) : true;
      const ghost = !keep ? fk : 0;
      for (const m of G[k].userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.9 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = !b.transparent;
        }
      }
    }
  }
  /** the capsule's look point in the rocket frame */
  const capAt = () => {
    craft.updateMatrixWorld(true);
    mercury.root.localToWorld(wv.set(0, 1.3, 0));
    return root.worldToLocal(wv.clone());
  };
  return {root, groups: G, anchors, update, section, levels, mercury, craft, booster, capAt, flames: {a7}};
}

function ringsailMap() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  // gores alternating orange and white (MR-3's main was orange/white [?])
  for (let i = 0; i < 24; i++) {
    g.fillStyle = i % 2 ? '#f2efe8' : '#e8732e';
    g.fillRect((i / 24) * 512, 0, 512 / 24, 256);
  }
  g.fillStyle = 'rgba(0,0,0,.18)';
  for (let j = 1; j < 8; j++) g.fillRect(0, (j / 8) * 256, 512, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
