// Friendship 7 on its Atlas, for the page: the Antrosphere builders (scripts/crafts/atlas-mercury.mjs + mercury.mjs) plus
// what only the page needs: per-part materials (ghosting), the section plane, the propellant levels, five flames (two
// boosters, the sustainer, two verniers), the booster section sliding off its tracks at staging, the escape motor's jets
// throwing the tower off, the posigrades, the Atlas falling back, the retros (kept on through the entry on MA-6), the pack
// breaking up in the plasma, the entry glow, the "fireflies" at sunrise, the drogue, the main, the landing bag.
// update(state) poses everything from the flight state; nothing keeps time of its own.
import * as THREE from 'three';
import {plume} from '../titan-shared/exhaust.js';
import {buildAtlasMercury, AT} from '../../scripts/crafts/atlas-mercury.mjs';
import {MC} from '../../scripts/crafts/mercury.mjs';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** the spacecraft's centre of mass in the rocket frame (for its turns) [E] */
export const CAP_CG = AT.sc + 1.05;
export const CAP_Y = AT.sc + 1.3;

export function buildRocket() {
  const B = buildAtlasMercury();
  const {root, mercury, capsule, levels, verniers, frost} = B;
  const G = {...B.groups, ...mercury.groups};
  const anchors = {...B.anchors, ...mercury.anchors};
  const craft = new THREE.Group();
  craft.name = 'Capsule pose';
  capsule.remove(mercury.root);
  craft.add(mercury.root);
  mercury.root.position.y = -(CAP_CG - AT.sc);
  craft.position.y = CAP_CG - AT.sc;
  capsule.add(craft);
  // the Atlas body (falls back at separation); the booster section rides inside it until staging
  const body = new THREE.Group();
  body.name = 'Atlas (falls back)';
  for (const k of ['booster', 'sustainer', 'tank', 'pods', 'adapter']) {
    root.remove(G[k]);
    body.add(G[k]);
  }
  root.add(body);

  // ------------------------------------------------------------ flames
  const big = (seed, r0, len, diam = 0.55) => plume({r0, r1: r0 * 3.2, len, core: '#fff4e2', mid: '#ffb663', edge: '#ff7428', diam, dense: 1.2, sheath: 0.7, flow: 34, seed, hot: 2.8, warm: 1.0, flat: 0.55, coreW: 0.85});
  const boostJets = [1, -1].map((sx, i) => {
    const p = big(3 + i, AT.boost.rExit * 0.92, 20);
    p.position.set(sx * AT.boost.x, 0, 0);
    G.booster.add(p);
    return p;
  });
  const susJet = big(5, AT.sus.rExit * 0.9, 18, 0.45);
  susJet.position.y = AT.sus.yExit;
  G.sustainer.add(susJet);
  const small = (seed, r0, len) => plume({r0, r1: r0 * 3, len, core: '#fff6e6', mid: '#ffc27a', edge: '#ff8a40', diam: 0.1, dense: 1.2, sheath: 0.4, flow: 20, seed, hot: 2.2, warm: 0.9, flat: 0.6, coreW: 0.8});
  const vernJets = verniers.map((v, i) => {
    const p = small(40 + i, 0.1, 2.6);
    p.position.y = -0.42;
    v.add(p);
    return p;
  });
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
  const flameLight = new THREE.PointLight('#ffb070', 0, 90, 2);
  flameLight.position.y = -3;
  root.add(flameLight);

  // ------------------------------------------------------------ entry glow + wake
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
  wake.rotation.z = Math.PI;
  wake.position.y = MC.yMax;
  mercury.root.add(wake);
  // the retropack's pieces streaming back past the window ("a real fireball outside") [S MA6R]
  const debrisMat = new THREE.MeshBasicMaterial({color: '#ffb46a', toneMapped: false});
  const debris = [];
  for (let k = 0; k < 9; k++) {
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.12 + 0.05 * (k % 3), 0.05, 0.09), debrisMat);
    d.userData = {a: k * 2.39, r: 0.5 + 0.12 * (k % 4), t0: 6 + k * 2.3, v: 3 + (k % 3)};
    d.visible = false;
    mercury.root.add(d);
    debris.push(d);
  }

  // ------------------------------------------------------------ the fireflies at sunrise [S]: luminous specks round the craft
  const ffN = 260;
  const ffPos = new Float32Array(ffN * 3);
  const ffSeed = [];
  let s0 = 5;
  const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < ffN; i++) ffSeed.push([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, 0.2 + rnd() * 0.6]);
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  const dot = (() => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const ffMat = new THREE.PointsMaterial({map: dot, color: '#e8ffc8', size: 0.1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false});
  const fireflies = new THREE.Points(ffGeo, ffMat);
  fireflies.frustumCulled = false;
  fireflies.userData.noAO = true;
  craft.add(fireflies);

  // ------------------------------------------------------------ parachutes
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
  const canHome = mercury.canister.position.clone();

  // ------------------------------------------------------------ per-part materials (ghosting), the section plane
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const sectionLocal = new THREE.Plane(new V3(0, 0, -1), 0);
  const groupKeys = ['booster', 'sustainer', 'tank', 'pods', 'adapter', 'tower', 'retro', 'shield', 'cone', 'cyl', 'canister', 'cabin'];
  const allMats = new Set();
  const levelMeshes = new Map([[levels.lox.mesh, levels.lox], [levels.rp1.mesh, levels.rp1]]);
  const levelMats = [];
  for (const k of groupKeys) {
    const map = new Map();
    G[k].traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || o.material === cloth || o === frost || debris.includes(o)) return;
      const m = o.material;
      if (!map.has(m)) {
        const c = m.clone();
        if (c.side !== THREE.BackSide) c.side = THREE.DoubleSide;
        c.userData.base = {opacity: m.opacity, transparent: m.transparent};
        map.set(m, c);
        if (levelMeshes.has(o)) {
          c.userData.level = levelMeshes.get(o);
          c.userData.levelWorld = new THREE.Plane();
          levelMats.push(c);
        }
      }
      o.material = map.get(m);
      o.castShadow = true;
      o.receiveShadow = true;
    });
    G[k].userData.mats = [...map.values()];
    for (const m of map.values()) allMats.add(m);
  }
  const nozzleMats = [...allMats].filter((m) => m.name === 'Nozzle (inside)');
  for (const m of nozzleMats) m.emissive = new THREE.Color('#ff8a3a');
  const capMats = ['tower', 'retro', 'shield', 'cone', 'cyl', 'canister', 'cabin'].flatMap((k) => G[k].userData.mats);
  const retroMats = G.retro.userData.mats;
  for (const m of retroMats) if (m.emissive) m.userData.emi0 = m.emissive.clone();

  const wv = new V3();
  const mat4 = new THREE.Matrix4();
  const tmpN = new THREE.Matrix3();
  const bodyM = new THREE.Matrix4();
  const tmpN2 = new THREE.Matrix3();
  function update(s) {
    const f = s.flight;
    const clock = s.clock ?? 0;
    const h = f.h ?? 0;
    const ex = s.explode ?? 0;
    const flying = f.sepT > 0;
    // ---------------- flames
    const widen = 1 + 2.4 * THREE.MathUtils.smoothstep(h, 6000, 60000);
    const thin = 1 - 0.4 * THREE.MathUtils.smoothstep(h, 20000, 60000);
    boostJets.forEach((p, i) => {
      p.userData.set(f.kBoost * thin, widen, clock + i * 0.4);
      p.scale.y *= 1 + 0.8 * THREE.MathUtils.smoothstep(h, 6000, 50000);
    });
    susJet.userData.set(f.kSus * thin, widen * (f.stageT > 0 ? 1.3 : 1), clock + 0.2);
    susJet.scale.y *= 1 + 0.8 * THREE.MathUtils.smoothstep(h, 6000, 50000);
    vernJets.forEach((p, i) => p.userData.set(f.kSus * 0.9, 1 + 0.6 * THREE.MathUtils.smoothstep(h, 6000, 60000), clock + i));
    for (const m of nozzleMats) m.emissiveIntensity = 1.2 * Math.max(f.kBoost, f.kSus);
    flameLight.intensity = 5000 * Math.max(f.kBoost, f.kSus) * (1 - THREE.MathUtils.smoothstep(h, 200, 2000));
    // the light stays in the scene at intensity 0: toggling its visibility changes the light count and recompiles every material (1-4 s freeze)
    // verniers trim (small swings) while they burn
    verniers.forEach((v, i) => (v.rotation.x = f.kSus > 0.1 && f.t > 0 ? 4 * D2R * Math.sin(clock * 0.8 + i * 2) : 0));
    // ---------------- levels, frost (flakes off in the first ~40 s of the climb)
    levels.lox.set(f.fillLox);
    levels.rp1.set(f.fillRp1);
    frost.visible = f.t < 45 && ex < 0.5 && (s.section ?? 0) < 0.5;
    frost.material.opacity = 1 - smooth(f.t / 40);
    // ---------------- staging: the booster section slides aft off its tracks, then tumbles away (rel. accel ~1.4 g)
    const st = Math.max(0, f.stageT);
    G.booster.position.y = -(st > 0 ? 0.5 * 13.7 * st * st + 0.3 * st : 0) - ex * 3.2;
    G.booster.rotation.z = st > 0 ? 0.012 * st * st * st : 0;
    G.booster.visible = !(f.stageT > 9);
    // ---------------- the tower
    const tt = f.tower;
    const tk = tt > 0 ? 1 : 0;
    escJets.forEach((p, i) => p.userData.set(tt > 0 && tt < 1.0 ? 1 - smooth((tt - 0.8) / 0.2) : 0, 1.0, clock + i * 0.3));
    const ty = tt > 0 ? (tt < 1 ? 160 * tt * tt : 160 + 320 * (tt - 1) - 4.9 * (tt - 1) ** 2) : 0;
    mercury.tower.position.set(tk * 0.6 * tt, ty + ex * 2.2, 0);
    mercury.tower.rotation.z = tk * 0.05 * tt;
    mercury.tower.visible = !(tt > 4);
    // ---------------- separation: the Atlas drops back (posigrades, ~4.6 m/s [S 15 ft/s]) and tumbles slowly
    const ts = Math.max(0, f.sepT);
    body.position.y = -(ts > 0 ? 4.6 * ts : 0);
    body.rotation.z = 0.003 * ts * ts;
    body.visible = f.sepT < 30;
    posiJets.forEach((p, i) => p.userData.set(f.sepT > 0 && f.sepT < 1 ? 1 : 0, 1, clock + i));
    craft.rotation.z = flying ? (f.att - f.theta) * D2R : 0;
    // exploded view
    G.adapter.position.y = ex * 1.0;
    G.tank.position.y = ex * 0.5;
    G.pods.position.y = ex * 0.5;
    G.pods.position.x = 0;
    G.sustainer.position.y = -ex * 1.4;
    capsule.position.y = AT.sc + ex * 3.0;
    mercury.retro.position.y = -ex * 0.9;
    mercury.groups.cyl.position.y = ex * 0.5;
    mercury.canister.position.y = canHome.y + ex * 1.0;
    // ---------------- retros (motor k at retroT 5k for 10 s); the pack stays on and breaks up early in the entry
    retroJets.forEach((p, k) => {
      const u = f.retroT - 5 * k;
      p.userData.set(u > 0 && u < 10 ? 1 : 0, 1.0, clock + k * 0.7);
    });
    const bt = f.burnT;
    const burnK = bt > 0 ? smooth(bt / 10) : 0;
    for (const m of retroMats) if (m.emissive) {
      m.emissive.set('#ff7a30');
      m.emissiveIntensity = 1.4 * burnK * (1 - smooth((bt - 30) / 10));
    }
    mercury.retro.visible = !(bt > 42) && !(f.drogueT > 0);
    mercury.retro.scale.setScalar(bt > 30 ? 1 - 0.6 * smooth((bt - 30) / 12) : 1);
    debris.forEach((d) => {
      const u = bt - d.userData.t0;
      d.visible = u > 0 && u < 3 && f.drogueT < 0;
      if (d.visible) {
        const a = d.userData.a;
        d.position.set(d.userData.r * Math.cos(a) * (1 + 0.6 * u), MC.yMax - 0.2 + d.userData.v * u * u * 2, d.userData.r * Math.sin(a) * (1 + 0.6 * u));
        d.rotation.set(u * 5, u * 3, a);
      }
    });
    // ---------------- entry glow
    const eg = f.retroT > 30 && f.drogueT < 0 ? smooth((90000 - h) / 25000) * (1 - smooth((26000 - h) / 9000)) : 0;
    glow.visible = eg > 0.01;
    glowMat.uniforms.uK.value = eg * 1.3;
    wake.userData.set(eg * 0.7, 1, clock);
    // ---------------- fireflies: in orbit, just after each sunrise (sun elevation -2 .. +12 deg at the capsule) [S]
    const ffK = f.sepT > 60 && f.retroT < 0 && f.sunRising ? smooth((f.sunEl + 2) / 3) * (1 - smooth((f.sunEl - 8) / 6)) : 0;
    fireflies.visible = ffK > 0.01;
    ffMat.opacity = ffK;
    if (fireflies.visible) {
      for (let i = 0; i < ffN; i++) {
        const [a, b, c, sp] = ffSeed[i];
        const k = (clock * 0.05 * sp + (a + 1)) % 1;
        // drifting slowly past the window, the way Glenn saw them [S]: a cloud a few metres round the capsule
        ffPos[i * 3] = a * 3.2 + 0.4 * Math.sin(clock * 0.3 + i);
        ffPos[i * 3 + 1] = 1.0 + b * 2.5 - 5 * k;
        ffPos[i * 3 + 2] = c * 3.2;
      }
      ffGeo.attributes.position.needsUpdate = true;
    }
    // ---------------- chutes; the canister goes with the main; the landing bag
    const dt = f.drogueT;
    const mt = f.mainT;
    drogue.visible = dt > 0 && mt < 0.5;
    drogue.scale.setScalar(0.1 + 0.9 * smooth(dt / 0.8));
    main.visible = mt > 0;
    if (main.visible) {
      const reef = mt < 4 ? 0.35 : 0.35 + 0.65 * smooth((mt - 4) / 2);
      main.scale.set(reef, Math.min(1, 0.2 + mt / 1.5), reef);
      const sp = f.splashT > 0 ? smooth(f.splashT / 3.5) : 0;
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
    // the liquid surfaces: level planes in the tank's frame -> world
    bodyM.copy(G.tank.matrixWorld);
    tmpN2.getNormalMatrix(bodyM);
    for (const m of levelMats) {
      const L = m.userData.level;
      m.userData.levelWorld.copy(L.plane).applyMatrix4(bodyM, tmpN2);
      m.clippingPlanes = cut ? [section, m.userData.levelWorld] : [m.userData.levelWorld];
    }
    // ---------------- isolate
    const fk = s.focusK ?? 0;
    const near = {tower: ['tower'], capsule: ['cone', 'cyl', 'canister', 'cabin', 'shield'], retro: ['retro', 'shield'], tank: ['tank'], booster: ['booster'], sustainer: ['sustainer'], pad: []};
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
  const capAt = () => {
    craft.updateMatrixWorld(true);
    mercury.root.localToWorld(wv.set(0, 1.3, 0));
    return root.worldToLocal(wv.clone());
  };
  return {root, groups: G, anchors, update, section, levels, mercury, craft, body, capAt, flames: {boostJets, susJet}};
}

function ringsailMap() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  // gores alternating orange and white [?]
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
