// Cassini-Huygens for the teardown: the orbiter is Antrosphere's model (scripts/crafts/cassini.mjs, the same code that
// exports public/models/cassini-orbiter.glb), the probe Antrosphere's Huygens (scripts/crafts/titan-probe.mjs). Added
// here, for what the page has to move: the articulated engine cover (closed in cruise, folded back for a burn), the
// propellant inside the two tanks (levels from mission.js, settled aft by the thrust), the 18 GPHS modules inside each
// RTG, Huygens' back cover, the pilot chute and the entry glow; ME-A's plume. Frame (model): metres, +y toward the HGA,
// +z the remote sensing pallet, -x the MAG boom, -z Huygens. Mission frame X->+z, Y->-x, Z->-y (FACTS.md 0).
// update(s) poses everything from the sequence state plus the display state (section, explode, isolate).
import * as THREE from 'three';
import {craft} from '../../scripts/spacecraft-parts.mjs';
import {buildCassiniOrbiter} from '../../scripts/crafts/cassini.mjs';
import {buildHuygensDescent, buildHuygensHeatshield, buildHuygensMainChute, huygensParachute} from '../../scripts/crafts/titan-probe.mjs';
import {finish} from '../../scripts/crafts/finish.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const std = (color, roughness, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});

// Huygens on its support: probe +y (back cover) toward the orbiter (+z model), front shield facing out (-z)
export const PROBE_AT = new V3(0.2, -0.85, -1.91);
export const ENGINE_A = new V3(-0.39, -3.4, 0); // ME-A nozzle exit (prime; it made every burn)
const HINGE = {y: -2.66, R: 0.9, W: 0.78}; // engine cover: hinge line along x under the crossbeam

export function buildCraft() {
  const root = new THREE.Group();
  const parts = {};
  const anchors = {};
  const group = (k) => {
    const g = new THREE.Group();
    g.name = k;
    root.add(g);
    parts[k] = g;
    return g;
  };
  for (const k of ['hga', 'bus', 'eng', 'rtg', 'sci', 'mag', 'probe']) group(k);
  const anchor = (k, parent, x, y, z) => {
    const o = new THREE.Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    anchors[k] = o;
    return o;
  };

  // ============================================================ the orbiter (Antrosphere)
  const ca = buildCassiniOrbiter(craft('cassini-orbiter'));
  ca.root.updateMatrixWorld(true);
  const main = ca.root.getObjectByName('Cassini_main_assembly');
  const route = (name) => {
    if (/HGA|LGA1/.test(name)) return 'hga';
    if (/RTG/.test(name)) return 'rtg';
    if (/engine|RCS/.test(name)) return 'eng';
    if (/remote_sensing|fields_and_particles|CDA|MIMI|INMS/.test(name)) return 'sci';
    if (/MAG|RPWS/.test(name)) return 'mag';
    return 'bus';
  };
  for (const o of [...main.children, ...ca.root.children.filter((c) => c !== main)]) parts[route(o.name)].attach(o);
  const retracted = parts.eng.getObjectByName('Cassini_engine_cover_retracted');
  retracted.visible = false; // replaced by the articulated cover below
  const tanks = {
    nto: parts.bus.getObjectByName('Cassini internal NTO oxidizer tank'),
    mmh: parts.bus.getObjectByName('Cassini internal MMH fuel tank'),
  };

  // ------------------------------------------------------------ section: one plane, the near half (+z, +x side) cut away
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const clipMats = new Set();
  const cutGroups = ['bus', 'rtg'];

  // ------------------------------------------------------------ the propellant: a capsule inside each tank, clipped at its level
  const M = {
    nto: std('#c9682e', 0.25, 0.0, {side: THREE.DoubleSide, emissive: new THREE.Color('#5a1d06'), emissiveIntensity: 0.4}), // N2O4: red-brown
    mmh: std('#d9dcc4', 0.2, 0.0, {side: THREE.DoubleSide, transparent: true, opacity: 0.92}), // MMH: clear, pale
    gphs: std('#40403f', 0.55, 0.3),
    pu: std('#ff7a2a', 0.5, 0.0, {emissive: new THREE.Color('#ff5a12'), emissiveIntensity: 0.9}),
    cover: std('#1d1e21', 0.72, 0.15, {side: THREE.DoubleSide}),
    coverGold: std('#c4912f', 0.5, 0.6, {side: THREE.DoubleSide, envMapIntensity: 0.6}),
    rib: std('#9da3a9', 0.45, 0.75),
    gold: std('#c7a24e', 0.46, 0.75, {envMapIntensity: 0.6}),
    goldBack: std('#b88a2e', 0.5, 0.7, {side: THREE.DoubleSide, envMapIntensity: 0.55}),
    sheath: glowMat('#fff2d6', '#ff5a12', -1.05, 0.3, 1.0),
    wake: glowMat('#ffd2a0', '#ff6a1a', 0.5, 12, 0.0),
    lamp: new THREE.MeshBasicMaterial({color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false, toneMapped: false}),
  };
  const levelPlanes = {};
  for (const [k, t] of Object.entries(tanks)) {
    const liq = new THREE.Mesh(new THREE.CapsuleGeometry(0.585, 0.44, 12, 32), M[k]);
    liq.position.copy(t.position);
    liq.name = `propellant ${k}`;
    parts.bus.add(liq);
    levelPlanes[k] = new THREE.Plane(new V3(0, -1, 0), 0);
    tanks[k].userData.liquid = liq;
    // the tank shell is solid in cruise; in section it is cut with the rest and the liquid shows
  }

  // ------------------------------------------------------------ GPHS stacks inside the RTGs: 18 modules, 5.3 cm each
  const gphsList = [];
  for (let i = 1; i <= 3; i++) {
    const rtg = parts.rtg.getObjectByName(`Cassini_RTG_${i}`);
    for (let j = 0; j < 18; j++) {
      const y = (j - 8.5) * 0.0531;
      const blk = new THREE.Mesh(new THREE.BoxGeometry(0.093, 0.05, 0.097), M.gphs);
      blk.position.set(0, y, 0);
      rtg.add(blk);
      const pel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.064), M.pu);
      pel.position.set(0, y, 0);
      rtg.add(pel);
      gphsList.push(blk, pel);
    }
  }

  // ------------------------------------------------------------ the engine cover: seven bows on a hinge line, fabric between
  const cover = new THREE.Group();
  cover.position.set(0, HINGE.y, 0);
  parts.eng.add(cover);
  const NB = 7;
  const PATH = []; // the U of one bow in (x, r): legs at x = +-W up to R, rounded corners, the span along x
  {
    const {W, R} = HINGE;
    const c = 0.16;
    const legs = 6;
    for (let i = 0; i <= legs; i++) PATH.push([-W, (i / legs) * (R - c)]);
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      PATH.push([-W + c - c * Math.cos(a), R - c + c * Math.sin(a)]);
    }
    for (let i = 1; i <= 10; i++) PATH.push([-W + c + ((2 * (W - c)) * i) / 10, R]);
    for (let i = 1; i <= 6; i++) {
      const a = (i / 6) * (Math.PI / 2);
      PATH.push([W - c + c * Math.sin(a), R - c + c * Math.cos(a)]);
    }
    for (let i = 1; i <= legs; i++) PATH.push([W, R - c - (i / legs) * (R - c)]);
  }
  const bows = [];
  for (let k = 0; k < NB; k++) {
    const pts = PATH.map(([x, r]) => new V3(x, -r, 0));
    const b = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.012, 6, false), M.rib);
    b.castShadow = true;
    cover.add(b);
    bows.push(b);
  }
  // the hinge bearings at both ends
  for (const x of [-HINGE.W, HINGE.W]) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 16), M.rib);
    h.rotation.z = Math.PI / 2;
    h.position.x = x;
    cover.add(h);
  }
  const fabGeo = new THREE.BufferGeometry();
  const NP = PATH.length;
  fabGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NB * NP * 3), 3));
  {
    const idx = [];
    for (let k = 0; k < NB - 1; k++)
      for (let i = 0; i < NP - 1; i++) {
        const a = k * NP + i;
        idx.push(a, a + 1, a + NP, a + 1, a + NP + 1, a + NP);
      }
    fabGeo.setIndex(idx);
  }
  const fabric = new THREE.Mesh(fabGeo, M.cover);
  fabric.castShadow = true;
  fabric.receiveShadow = true;
  fabric.frustumCulled = false;
  cover.add(fabric);
  const bowAngles = (open) => {
    // closed: fanned from -90 deg (toward -z) through straight down to +90; open: all folded at -96 deg
    const out = [];
    for (let k = 0; k < NB; k++) {
      const shut = -90 + (180 * k) / (NB - 1);
      const fold = -96 + k * 1.6;
      out.push((shut + (fold - shut) * open) * D2R);
    }
    return out;
  };
  const poseCover = (open) => {
    const ang = bowAngles(open);
    const p = fabGeo.attributes.position;
    for (let k = 0; k < NB; k++) {
      bows[k].rotation.x = ang[k];
      const c = Math.cos(ang[k]);
      const s = Math.sin(ang[k]);
      for (let i = 0; i < NP; i++) {
        const [x, r] = PATH[i];
        // bow at angle a: its radial direction is (0, -cos a, -sin a) (rotation about x of (0,-1,0))
        p.setXYZ(k * NP + i, x, -r * c, -r * s);
      }
    }
    p.needsUpdate = true;
    fabGeo.computeVertexNormals();
    fabGeo.computeBoundingSphere();
  };
  poseCover(0);

  // ------------------------------------------------------------ ME-A's plume: NTO/MMH in vacuum, a faint wide glow
  const burnPlume = plume({r0: 0.235, r1: 2.4, len: 7, core: '#ffe9d6', mid: '#ff9f86', edge: '#b48cff', diam: 0, dense: 0.32, sheath: 0.08, flow: 26, seed: 3, hot: 1.7, warm: 0.8, flat: 0.9, coreW: 1.1});
  burnPlume.position.copy(ENGINE_A);
  parts.eng.add(burnPlume);
  const throatGlow = new THREE.PointLight('#ffb48a', 0, 4, 2);
  throatGlow.position.copy(ENGINE_A).add(new V3(0, -0.3, 0));
  parts.eng.add(throatGlow);

  // ============================================================ Huygens (Antrosphere) + back cover, pilot chute, glow
  const huy = parts.probe;
  const probe = new THREE.Group(); // probe frame: +y back cover, front shield at -y, origin the descent-module centre
  huy.add(probe);
  const spin = new THREE.Group(); // the descent module spins on its vanes
  probe.add(spin);
  const dm = buildHuygensDescent(craft('huygens-descent')).root;
  const stab = dm.getObjectByName('Huygens stabiliser parachute - hide for main-chute variant');
  spin.add(dm);
  const chutes = new THREE.Group(); // swivel-decoupled: the chutes do not spin with the module
  probe.add(chutes);
  chutes.attach(stab);
  const mainC = buildHuygensMainChute(craft('huygens-main-chute')).root;
  chutes.add(mainC);
  const shield = buildHuygensHeatshield(craft('huygens-heatshield')).root;
  probe.add(shield);
  // the back cover: a stiffened aluminium cone from the shield's rim over the top platform, blanketed gold in cruise
  const backCover = new THREE.Group();
  probe.add(backCover);
  {
    const prof = [[1.33, 0.02], [1.3, 0.07], [0.82, 0.42], [0.6, 0.56], [0.52, 0.6], [0.001, 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
    const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), M.goldBack);
    shell.castShadow = true;
    shell.receiveShadow = true;
    backCover.add(shell);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.02, 8, 96).rotateX(Math.PI / 2), M.rib);
    rim.position.y = 0.04;
    backCover.add(rim);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lo = new V3(Math.cos(a) * 1.305, 0.07, Math.sin(a) * 1.305);
      const hi = new V3(Math.cos(a) * 0.615, 0.555, Math.sin(a) * 0.615);
      const seam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, lo.distanceTo(hi), 5), M.rib);
      seam.position.copy(lo).add(hi).multiplyScalar(0.5);
      seam.quaternion.setFromUnitVectors(new V3(0, 1, 0), hi.clone().sub(lo).normalize());
      backCover.add(seam);
    }
    // the pilot-chute mortar on top
    const mortar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 24), M.rib);
    mortar.position.set(0.3, 0.6, 0);
    mortar.rotation.z = -0.5;
    backCover.add(mortar);
  }
  const pilot = new THREE.Group();
  pilot.position.set(0, 0.62, 0);
  backCover.add(pilot);
  {
    const c = craft('pilot');
    huygensParachute(c, 2.59, 7.0, 'Huygens 2.59 m pilot parachute');
    pilot.add(c.root);
  }
  // entry: a glowing shock layer ahead of the shield and a dim wake behind
  const sheath = new THREE.Mesh(new THREE.LatheGeometry([[0.001, -1.05], [0.6, -0.98], [1.2, -0.72], [1.62, -0.32], [1.8, 0.05], [1.78, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 64), M.sheath);
  sheath.renderOrder = 6;
  sheath.userData.noAO = true;
  probe.add(sheath);
  // the wake: a widening glow column trailing behind (+y), apex at the back cover
  const wake = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 0.75, 12, 48, 8, true).translate(0, 6.5, 0), M.wake);
  wake.renderOrder = 6;
  wake.userData.noAO = true;
  probe.add(wake);
  // DISR's surface lamp (on at 700 m)
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), M.lamp);
  lamp.position.set(0.14, -0.27, 0.55);
  spin.add(lamp);
  const lampLight = new THREE.SpotLight('#fff3d8', 0, 12, 0.5, 0.6, 1.5);
  lampLight.position.copy(lamp.position);
  lampLight.target.position.set(0.14, -4, 0.9);
  spin.add(lampLight, lampLight.target);

  // probe on the orbiter in cruise
  const PROBE_Q = new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), Math.PI / 2);

  // ------------------------------------------------------------ shadows, then per-part materials (for the ghosting)
  root.traverse((o) => {
    if (o.isMesh && !o.userData.noAO && o.material !== M.sheath && o.material !== M.wake && o.material !== M.lamp && !o.material.isShaderMaterial) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  const SKIP = new Set([M.sheath, M.wake, M.lamp]);
  for (const [k, g] of Object.entries(parts)) {
    const map = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial || SKIP.has(o.material)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const own = mats.map((m) => {
        if (!map.has(m)) {
          const c = m.clone();
          c.userData.base = {opacity: m.opacity, transparent: m.transparent};
          map.set(m, c);
        }
        return map.get(m);
      });
      o.material = Array.isArray(o.material) ? own : own[0];
    });
    g.userData.mats = [...map.values()];
    if (cutGroups.includes(k)) for (const m of map.values()) clipMats.add(m);
  }
  // the liquids: their own clones carry the level plane as well as the section
  for (const [k, t] of Object.entries(tanks)) t.userData.liquid.userData.k = k;
  const liqMat = (k) => tanks[k].userData.liquid.material;
  // the retained probe adapter and the shield's own materials glow on entry
  const shieldMats = new Set();
  shield.traverse((o) => o.isMesh && shieldMats.add(o.material));
  const backMats = new Set();
  backCover.traverse((o) => o.isMesh && backMats.add(o.material));
  const fadeMats = new Map(); // released hardware fades out on its own
  for (const [name, obj] of [['shield', shield], ['back', backCover], ['main', mainC]]) {
    const set = new Set();
    obj.traverse((o) => {
      if (!o.isMesh) return;
      const c = o.material.clone();
      c.userData.base = {opacity: c.opacity, transparent: c.transparent};
      o.material = c;
      set.add(c);
    });
    fadeMats.set(name, [...set]);
  }
  for (const m of fadeMats.get('shield')) m.emissive = new THREE.Color('#ff6a1a');

  // ------------------------------------------------------------ labels
  anchor('hga', parts.hga, 1.35, 3.05, 1.2);
  anchor('feed', parts.hga, 0, 3.25, 0);
  anchor('bus', parts.bus, 0.75, 2.25, 0.78);
  anchor('tank', parts.bus, 0.35, 0.95, 0.4);
  anchor('tank2', parts.bus, 0.35, -1.0, 0.4);
  anchor('eng', parts.eng, -0.39, -3.2, 0.2);
  anchor('cover', parts.eng, 0.4, -3.35, 0.4);
  anchor('rcs', parts.eng, 0.79, -2.28, 0.79);
  anchor('rtg', parts.rtg, -1.65, -1.95, 0.05);
  anchor('rsp', parts.sci, 0, 0.75, 1.5);
  anchor('cda', parts.sci, 1.5, 0.2, 0.15);
  anchor('fpp', parts.sci, -1.3, 0.05, -0.15);
  anchor('mag', parts.mag, -6.8, 2.25, 0);
  anchor('magTip', parts.mag, -12.3, 2.25, 0);
  anchor('rpws', parts.mag, -1.6, 0.9, -3.2);
  anchor('huy', probe, 1.0, -0.2, 0);
  anchor('shieldA', shield, 0.9, -0.2, 0);
  anchor('dmA', spin, 0.62, 0.0, 0);
  anchor('mainA', mainC, 3.4, 23.0, 0);
  anchor('stabA', stab, 1.3, 10.5, 0);
  anchor('pilotA', pilot, 1.1, 6.5, 0);

  const EXPLODE = {hga: new V3(0, 2.4, 0), bus: new V3(0, 0, 0), eng: new V3(0, -1.9, 0), rtg: new V3(0, -1.0, 0), sci: new V3(0, 0, 1.4), mag: new V3(-1.2, 0, 0), probe: new V3(0, 0, -2.2)};
  const RTG_OUT = [1, 2, 3].map((i) => {
    const r = parts.rtg.getObjectByName(`Cassini_RTG_${i}`);
    return {o: r, base: r.position.clone(), dir: new V3(r.position.x, 0, r.position.z).normalize()};
  });

  // ------------------------------------------------------------ pose
  /**
   * s: {mode: 'orbiter' | 'titan', cover (0 closed..1 open), burn (0..1), clock (s, flicker), fillNTO, fillMMH,
   *     accel (thrust on: the liquid sits aft), probe: {attached, sepS, backCover, pilot, main, mainGone, shield, stab,
   *     heat, landed, lamp, spinA}, section, explode, focus, focusK}
   */
  const tmpQ = new THREE.Quaternion();
  function update(s) {
    const titan = s.mode === 'titan';
    for (const k of ['hga', 'bus', 'eng', 'rtg', 'sci', 'mag']) parts[k].visible = !titan && !(s.hideOrbiter ?? false);
    // ---------------- the orbiter
    poseCover(s.cover ?? 0);
    burnPlume.userData.set(s.burn ?? 0, 1, s.clock ?? 0);
    throatGlow.intensity = 6 * (s.burn ?? 0);
    // propellant: the level plane sits at the fill height, measured up from the tank's aft end (thrust pushes it aft;
    // in free fall the vane devices hold it at the outlet too, so aft is the honest picture either way)
    for (const k of ['nto', 'mmh']) {
      const t = tanks[k];
      const fill = k === 'nto' ? s.fillNTO ?? 0.6 : s.fillMMH ?? 0.6;
      // a capsule's volume fraction below height y is not linear in y; solve on a small table
      const y = capsuleLevel(fill, 0.585, 0.44);
      levelPlanes[k].constant = t.position.y + y;
    }
    // ---------------- explode and section
    const ex = s.explode ?? 0;
    for (const [k, g] of Object.entries(parts)) g.position.copy(EXPLODE[k]).multiplyScalar(ex);
    for (const r of RTG_OUT) r.o.position.copy(r.base).addScaledVector(r.dir, 0.8 * ex);
    const sec = s.section ?? 0;
    section.constant = sec > 0.001 ? 2.2 - sec * 2.2 : 1e6;
    for (const m of clipMats) m.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const k of ['nto', 'mmh']) {
      const m = liqMat(k);
      m.clippingPlanes = sec > 0.001 ? [section, levelPlanes[k]] : [levelPlanes[k]];
      tanks[k].userData.liquid.visible = sec > 0.001;
    }
    M.pu.emissiveIntensity = 0.6 + 0.4 * sec;
    // ---------------- Huygens
    const p = s.probe ?? {attached: 1};
    huy.visible = !(s.hideProbe ?? false);
    if (titan) {
      probe.position.set(0, 0, 0);
      probe.quaternion.identity();
      huy.position.set(0, 0, 0);
    } else {
      // on the support, or drifting off along -z at 0.33 m/s with its spin
      const d = Math.max(0, p.sepS ?? -1) * 0.33;
      probe.position.copy(PROBE_AT).add(new V3(0, 0, -d));
      probe.quaternion.copy(PROBE_Q);
    }
    spin.rotation.y = p.spinA ?? 0;
    // back cover: pulled off by the pilot chute, up and away; the pilot chute inflates above it, then the main pulls out
    const bc = p.backCover ?? 0;
    backCover.visible = bc < 0.999;
    backCover.position.set(0.3 * bc * bc, 26 * bc * bc, 0);
    backCover.rotation.set(0.0, 0, -0.6 * bc);
    for (const m of fadeMats.get('back')) setFade(m, 1 - smoothK(bc, 0.5, 1));
    const pk = p.pilot ?? 0;
    pilot.visible = pk > 0.01;
    pilot.scale.set(Math.max(0.05, pk), 0.35 + 0.65 * pk, Math.max(0.05, pk));
    // main chute: inflates over ~2.5 s; released at the swap, it rises away (the probe falls out from under it)
    const mk = p.main ?? 0;
    const mg = p.mainGone ?? 0;
    mainC.visible = mk > 0.01 || (mg > 0 && mg < 0.999);
    const mInfl = mg > 0 ? 1 : mk;
    mainC.scale.set(Math.max(0.04, mInfl), 0.3 + 0.7 * mInfl, Math.max(0.04, mInfl));
    mainC.position.set(0, 30 * mg * mg, 0);
    for (const m of fadeMats.get('main')) setFade(m, 1 - smoothK(mg, 0.4, 1));
    // stabiliser
    const sk = p.stab ?? 0;
    stab.visible = sk > 0.01;
    stab.scale.set(Math.max(0.04, sk), 0.3 + 0.7 * sk, Math.max(0.04, sk));
    // after touchdown the stabiliser, no longer loaded, sags and lies down beside the probe
    const lk = smoothK(p.landS ?? -1, 0, 25);
    // (rotated 90 deg about z, local x is world up: squashing x lays the canopy flat on the ground)
    stab.rotation.set(0, 0, (Math.PI / 2) * lk);
    stab.position.set(0, -0.36 * lk, 0);
    if (lk > 0) stab.scale.set(1 - 0.93 * lk, 1 - 0.5 * lk, 1 + 0.1 * lk);
    // the front shield: released at t0+32 s, it falls away faster than the probe under its chute, tumbling
    const sh = p.shield ?? 0;
    shield.visible = sh < 0.999;
    shield.position.set(0.4 * sh, -60 * sh * sh, 0);
    shield.rotation.set(0.9 * sh, 0, 0.5 * sh);
    for (const m of fadeMats.get('shield')) {
      setFade(m, 1 - smoothK(sh, 0.5, 1));
      m.emissiveIntensity = 1.8 * Math.sqrt(p.heat ?? 0);
    }
    // entry glow
    const ht = p.heat ?? 0;
    sheath.visible = ht > 0.01;
    M.sheath.uniforms.uK.value = Math.sqrt(ht);
    M.sheath.uniforms.uT.value = s.clock ?? 0;
    sheath.scale.set(1 + 0.05 * Math.sin((s.clock ?? 0) * 31), 1, 1 + 0.05 * Math.sin((s.clock ?? 0) * 27));
    wake.visible = ht > 0.01;
    M.wake.uniforms.uK.value = 0.55 * Math.sqrt(ht);
    M.wake.uniforms.uT.value = s.clock ?? 0;
    // the lamp
    M.lamp.opacity = p.lamp ?? 0;
    lampLight.intensity = 30 * (p.lamp ?? 0);
    // ---------------- isolate: everything but the focused subsystem fades to a ghost
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(parts)) {
      const ghost = s.focus && s.focus !== k ? fk : 0;
      for (const m of g.userData.mats) {
        const b = m.userData.base;
        if (ghost > 0.001) {
          m.transparent = true;
          m.opacity = b.opacity * (1 - 0.88 * ghost);
          m.depthWrite = ghost < 0.5;
        } else {
          m.transparent = b.transparent;
          m.opacity = b.opacity;
          m.depthWrite = true;
        }
      }
    }
    void tmpQ;
  }
  const smoothK = (x, a, b) => {
    const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  const setFade = (m, o) => {
    const b = m.userData.base;
    m.transparent = o < 0.999 || b.transparent;
    m.opacity = b.opacity * o;
    m.depthWrite = o > 0.5;
  };

  finish(root);
  return {root, parts, anchors, update, section, probe, spin, shield, chutes, materials: M, EXPLODE, gphsList};
}

/** additive glow: hot colour at y0 fading to the edge colour at y1, brightest at grazing angles (a shell of light),
 * flickering; uK is the strength. front 1: the face toward -y glows too (the shock layer ahead of the shield) */
function glowMat(hot, edge, y0, y1, front) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}, uHot: {value: new THREE.Color(hot)}, uEdge: {value: new THREE.Color(edge)}},
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vY; varying float vA;
      void main(){ vY = position.y; vA = atan(position.z, position.x); vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uK; uniform float uT; uniform vec3 uHot; uniform vec3 uEdge; varying vec3 vN; varying vec3 vV; varying float vY; varying float vA;
      void main(){ float nv = abs(dot(normalize(vN), normalize(vV)));
        float f = clamp((vY - (${y0.toFixed(3)})) / (${(y1 - y0).toFixed(3)}), 0.0, 1.0);
        float rim = pow(1.0 - nv, 1.6);
        float body = ${front.toFixed(2)} * (1.0 - f) * 0.55 + rim;
        float fl = 0.82 + 0.18 * sin(vA * 9.0 + uT * 23.0 + vY * 4.0) * sin(vA * 5.0 - uT * 17.0);
        float a = uK * body * fl * (1.0 - f) * (1.0 - f * 0.4);
        vec3 c = mix(uHot * 2.2, uEdge * 1.2, f);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    toneMapped: false,
  });
}

/** height above the aft end (centre-relative y) of a capsule (radius r, straight length l, axis y) holding fraction f */
const LEVEL_CACHE = new Map();
function capsuleLevel(f, r, l) {
  const key = `${r},${l}`;
  if (!LEVEL_CACHE.has(key)) {
    const n = 400;
    const h = 2 * r + l;
    const tab = [];
    let acc = 0;
    const area = (y) => {
      // cross-section area at height y from the bottom
      let rr;
      if (y < r) rr = Math.sqrt(Math.max(0, r * r - (r - y) ** 2));
      else if (y > r + l) rr = Math.sqrt(Math.max(0, r * r - (y - r - l) ** 2));
      else rr = r;
      return Math.PI * rr * rr;
    };
    for (let i = 0; i <= n; i++) {
      const y = (i / n) * h;
      if (i) acc += area(y - h / (2 * n)) * (h / n);
      tab.push([y, acc]);
    }
    for (const t of tab) t[1] /= acc;
    LEVEL_CACHE.set(key, {tab, h});
  }
  const {tab, h} = LEVEL_CACHE.get(key);
  let i = 0;
  while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
  const [y0, f0] = tab[i];
  const [y1, f1] = tab[i + 1];
  const y = y0 + ((y1 - y0) * (f - f0)) / Math.max(1e-9, f1 - f0);
  return y - h / 2;
}
