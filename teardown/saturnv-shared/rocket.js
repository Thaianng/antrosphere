// The Saturn V for the teardown page: Antrosphere's builder (scripts/crafts/saturn-v.mjs, the LM from apollo-lm.mjs)
// plus what only the page needs: tube-wall normal maps on the bells, the paint (flag, UNITED STATES), per-part materials
// (ghosting, the section), six liquid levels clipped by a plane each, the frost on the S-IC LOX tank, a ray-marched
// plume per engine and per solid motor, the chambers' glow; and the poses: the stages and the interstage ring falling
// back, the tower leaving with the cover, the SLA panels opening, the CSM backing out, turning round, docking with
// Eagle and pulling it out. update(s) poses everything from the flight state and the display state.
import * as THREE from 'three';
import {buildSaturnV, MAT, SV} from '../../scripts/crafts/saturn-v.mjs';
import {plume} from '../titan-shared/exhaust.js';
import {EV} from './flight.js';

const V3 = THREE.Vector3;
const D2R = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const OWNER = {ring: 'sii', sla: 'sivb'}; // groups that ghost with another part's button

/** level(f) -> y: the height that leaves fraction f of a lathed volume below it */
function levelOf(profile) {
  const ys = profile.map((p) => p[1]);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  // the radius of the solid at y: the widest crossing of the (closed) profile
  const rAt = (y) => {
    let r = 0;
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, ya] = profile[i];
      const [rb, yb] = profile[i + 1];
      if ((y >= ya && y <= yb) || (y <= ya && y >= yb)) r = Math.max(r, ra + ((rb - ra) * (y - ya)) / (yb - ya || 1));
    }
    return r;
  };
  // a volume between an upper and a lower surface (the LH2 tanks sit on a dome): r_out² - r_in² per slice
  const rIn = (y) => {
    let r = Infinity;
    let hit = 0;
    for (let i = 0; i < profile.length - 1; i++) {
      const [ra, ya] = profile[i];
      const [rb, yb] = profile[i + 1];
      if ((y >= ya && y <= yb) || (y <= ya && y >= yb)) {
        hit++;
        r = Math.min(r, ra + ((rb - ra) * (y - ya)) / (yb - ya || 1));
      }
    }
    return hit > 1 ? r : 0;
  };
  const n = 400;
  const tab = [[y0, 0]];
  let acc = 0;
  for (let i = 1; i <= n; i++) {
    const y = y0 + ((y1 - y0) * (i - 0.5)) / n;
    const ro = rAt(y);
    const ri = rIn(y);
    acc += Math.PI * (ro * ro - (ri < ro - 1e-3 ? ri * ri : 0)) * ((y1 - y0) / n);
    tab.push([y0 + ((y1 - y0) * i) / n, acc]);
  }
  for (const t of tab) t[1] /= acc;
  const level = (f) => {
    if (f <= 0.0005) return y0 - 0.05;
    let i = 0;
    while (i < tab.length - 2 && tab[i + 1][1] < f) i++;
    const [ya, fa] = tab[i];
    const [yb, fb] = tab[i + 1];
    return ya + ((yb - ya) * (f - fa)) / Math.max(1e-9, fb - fa);
  };
  return {level, rAt};
}

// ------------------------------------------------------------ canvas helpers (the page only)
const TUBES = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 4;
  const g = c.getContext('2d');
  for (let x = 0; x < 32; x++) {
    const nx = ((x + 0.5) / 32) * 2 - 1;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    g.fillStyle = `rgb(${Math.round((nx * 0.5 + 0.5) * 255)},128,${Math.round((nz * 0.5 + 0.5) * 255)})`;
    g.fillRect(x, 0, 1, 4);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
})();
const tubeMap = (n) => {
  const t = TUBES.clone();
  t.repeat.set(n, 1);
  t.needsUpdate = true;
  return t;
};
/** a canvas decal on a band of a cylinder (radius r, y0..y1, azimuth a0..a1 measured as CylinderGeometry does: from +z toward +x) */
function decal(r, y0, y1, a0, a1, draw, px = 512) {
  const h = y1 - y0;
  const w = r * (a1 - a0);
  const c = document.createElement('canvas');
  c.width = px;
  c.height = Math.max(8, Math.round((px * h) / w));
  draw(c.getContext('2d'), c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.6, map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48, 1, true, a0, a1 - a0), mat);
  m.position.y = (y0 + y1) / 2;
  return m;
}

// ------------------------------------------------------------ the paint, AS-506 (positions: PAD-FACTS.md §paint)
export const PAINT = {
  // US flags on the fin lines NE and SE (both seen from the east), z 24–26; red UNITED STATES down the S-II on the
  // east side (position I, +z), z 46–57 [PAD-FACTS §7]
  flags: {y: [23.9, 26.3], az: [45, 135]},
  letters: {y: [46.2, 57.4]},
};

export function buildRocket() {
  const M = MAT();
  M.f1.normalMap = tubeMap(178);
  M.f1.normalScale = new THREE.Vector2(0.5, 0.5);
  M.j2.normalMap = tubeMap(180);
  M.j2.normalScale = new THREE.Vector2(0.5, 0.5);
  M.f1.envMapIntensity = 0.6;
  M.j2.envMapIntensity = 0.6;
  M.white.envMapIntensity = 0.55;
  const sv = buildSaturnV({mat: M});
  const {root, groups: G, engines, tanks, solids, panels} = sv;
  const anchors = {...sv.anchors};
  for (const [k, o] of Object.entries(sv.lm.anchors)) anchors['lm_' + k] = o;

  // ---- paint: the flags, UNITED STATES (CylinderGeometry theta = 90° minus our azimuth)
  {
    const {flags, letters} = PAINT;
    const r = SV.r + 0.006;
    const fw = 1.8 / SV.r; // a 3.6 m flag, 2.4 m tall
    for (const az of flags.az) {
      const th = (90 - az) * D2R;
      G.sic.add(
        decal(r, flags.y[0], flags.y[1], th - fw, th + fw, (c, w, h) => {
          for (let i = 0; i < 13; i++) {
            c.fillStyle = i % 2 ? '#f4f2ee' : '#b4252d';
            c.fillRect(0, (i * h) / 13, w, h / 13 + 1);
          }
          c.fillStyle = '#26356e';
          c.fillRect(0, 0, w * 0.4, (h * 7) / 13);
          c.fillStyle = '#f4f2ee';
          for (let i = 0; i < 9; i++) for (let j = 0; j < (i % 2 ? 5 : 6); j++) c.fillRect(w * (0.025 + j * 0.066 + (i % 2) * 0.033), h * (0.03 + i * 0.058), w * 0.016, w * 0.016);
        }, 512),
      );
    }
    const lw = 0.55 / SV.r;
    G.sii.add(
      decal(r, letters.y[0], letters.y[1], -lw, lw, (c, w, h) => {
        c.fillStyle = '#b4252d';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const txt = 'UNITED STATES';
        const step = h / txt.length;
        c.font = `700 ${Math.min(step * 0.86, w * 0.95)}px Inter, Arial, sans-serif`;
        [...txt].forEach((ch, i) => c.fillText(ch, w / 2, step * (i + 0.5)));
      }, 256),
    );
  }

  // ---- materials: one clone per part (ghosting, the section); each liquid gets its own (its level plane)
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const clipMats = [];
  const liquids = [];
  for (const [key, m] of Object.entries(tanks)) {
    const mat = m.material.clone();
    mat.userData.base = {opacity: mat.opacity, transparent: mat.transparent};
    m.material = mat;
    const lv = levelOf(m.userData.profile);
    const plane = new THREE.Plane(new V3(0, -1, 0), 0);
    // the free surface: a disc at the level, sized to the tank there
    const cap = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), mat);
    cap.castShadow = false;
    m.parent.add(cap);
    liquids.push({key, m, cap, lv, plane, mat});
  }
  const partOf = new Map();
  for (const [k, g] of Object.entries(G)) {
    const set = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.material.isShaderMaterial) return;
      const own = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        if (liquids.some((l) => l.mat === m)) {
          set.set(m, m);
          return m;
        }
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
    for (const m of g.userData.mats) {
      clipMats.push(m);
      partOf.set(m, k);
    }
  }
  const frostMats = [];
  G.sic.traverse((o) => {
    if (o.userData.frost) frostMats.push(o.material);
  });

  // ---- exhaust
  // F-1: RP-1 burns fuel-rich: a white-gold core, a thick orange sheath with dark turbulence; the five merge
  const f1Flames = engines.f1.map((e, i) => {
    const p = plume({r0: 1.72, r1: 5.4, len: 62, core: '#fff3d6', mid: '#ffb84c', edge: '#e8621c', diam: 0.18, dense: 2.4, sheath: 1.0, flow: 85, seed: 2 + i, hot: 3.0, warm: 1.35, flat: 0.5, coreW: 1.2});
    p.position.set(e.position.x, 0.02, e.position.z);
    G.sic.add(p);
    return p;
  });
  // J-2: hydrogen in near vacuum, a faint blue-violet bloom with soft diamonds
  const j2Flame = (e, g, seed) => {
    const p = plume({r0: 0.98, r1: 4.2, len: 16, core: '#eef2ff', mid: '#b4c2ff', edge: '#7a88e8', diam: 0.25, dense: 0.5, sheath: 0.2, flow: 40, seed});
    p.position.set(e.position.x, e.position.y - SV.j2.len, e.position.z);
    g.add(p);
    return p;
  };
  const j2Flames = engines.j2.map((e, i) => j2Flame(e, G.sii, 10 + i));
  const s4Flame = j2Flame(engines.j24, G.sivb, 17);
  // solid motors: small, bright, aluminised
  const solidFlame = (o, g, dir, top, len, seed) => {
    const p = plume({r0: 0.14, r1: 1.4, len, core: '#fff7e6', mid: '#ffd27a', edge: '#ff9a48', diam: 0.2, dense: 2.2, sheath: 0.8, flow: 60, seed, hot: 3.2, warm: 1.4, flat: 0.8});
    const at = new V3(...top);
    p.position.copy(at);
    p.quaternion.setFromUnitVectors(new V3(0, -1, 0), new V3(...dir).normalize());
    g.add(p);
    return p;
  };
  const sicRetroF = solids.sicRetro.map((o, i) => solidFlame(o, G.sic, o.userData.dir, [o.position.x, 11.95, o.position.z], 9, 30 + i));
  const siiUllF = solids.siiUllage.map((u, i) => {
    const d = u.userData.dir;
    return solidFlame(u, G.ring, d, [u.position.x + d[0] * 0.3, u.position.y - 0.28, u.position.z + d[2] * 0.3], 10, 40 + i);
  });
  const siiRetroF = solids.siiRetro.map((o, i) => solidFlame(o, G.sii, o.userData.dir, o.userData.top, 8, 50 + i));
  const s4UllF = solids.sivbUllage.map((u, i) => solidFlame(u, G.sivb, [0, -1, 0], [u.position.x, u.position.y - 0.18, u.position.z], 4, 60 + i));
  const lesF = [0, 120, 240].map((az, i) => {
    const d = [Math.cos(az * D2R) * Math.sin(30 * D2R), -Math.cos(30 * D2R), Math.sin(az * D2R) * Math.sin(30 * D2R)];
    return solidFlame(null, G.les, d, [Math.cos(az * D2R) * 0.38, SV.les.motor[1] - 0.1, Math.sin(az * D2R) * 0.38], 6, 70 + i);
  });
  // the LES's own motor never fired on Apollo 11: no flame for it
  const flames = [...f1Flames, ...j2Flames, s4Flame, ...sicRetroF, ...siiUllF, ...siiRetroF, ...s4UllF, ...lesF];

  // explode directions (metres at explode = 1): the stack pulls apart upward from the S-IC
  const EXPLODE = {sic: 0, ring: 5, sii: 11, sivb: 19, sla: 27, lm: 27, csm: 36, les: 44};

  // ---- pose
  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  const CSM = {pivot: 97.0, tip: SV.cm.apex + 0.73, dock: SV.lmBase + 6.22 + 0.05, out: 30};
  /** the CSM's pose after separation: [dy translation, flip angle] (FACTS §2c: drift ≈30 m, pitch 180°, close in, dock) */
  const csmPose = (ts) => {
    const out = CSM.out * smooth(ts / 95);
    const phi = Math.PI * smooth((ts - 95) / 115);
    const dockDy = CSM.dock - (2 * CSM.pivot - CSM.tip);
    // closing from 30 m: quick at first, 3 cm/s at contact
    const k = clamp01((ts - 215) / (EV.dock - EV.csmSep - 215));
    const close = 1 - (1 - k) ** 2.2;
    return [out + (dockDy - out) * close, phi];
  };
  /**
   * s: flight state (flight.js stateAt) plus the display: section, explode, focus, focusK, widen, clock
   */
  function update(s) {
    const ex = s.explode ?? 0;
    const sec = s.section ?? 0;
    const sk = s.sepK;
    const clock = s.clock ?? s.t;
    const widen = s.widen ?? 1;
    // --- stages leaving (rocket frame: the stack that still flies stays put, what is dropped falls back)
    const fall = (k, dur, a, v0 = 0) => {
      const tau = k * dur;
      return -(0.5 * a * tau * tau + v0 * tau);
    };
    G.sic.position.set(0, EXPLODE.sic * ex + fall(sk.sic, 14, 9, 2), 0);
    G.sic.rotation.z = 0.03 * sk.sic * 14 * 0.1;
    G.sic.visible = sk.sic < 0.999;
    // the ring rides with the S-IC, then with the S-II, until it is dropped 30.5 s after staging
    G.ring.position.set(0, EXPLODE.ring * ex + fall(sk.ring, 10, 8.4), 0);
    G.ring.rotation.z = 0.05 * sk.ring;
    G.ring.visible = sk.ring < 0.999;
    G.sii.position.set(0, EXPLODE.sii * ex + fall(sk.sii, 14, 7), 0);
    G.sii.visible = sk.sii < 0.999;
    G.sivb.position.set(0, EXPLODE.sivb * ex, 0);
    G.sla.position.set(0, EXPLODE.sla * ex, 0);
    G.lm.position.set(0, EXPLODE.lm * ex, 0);
    // the tower: its jettison motor pulls it up and off to one side, the cover with it
    {
      const tau = sk.les * 8;
      G.les.position.set(1.6 * tau * tau * 0.1, EXPLODE.les * ex + 0.5 * 32 * tau * tau, 0);
      G.les.rotation.z = -0.12 * tau;
      G.les.visible = sk.les < 0.999;
    }
    // the S-IVB ullage cases fall away at T+561 s
    solids.sivbUllage.forEach((u, i) => {
      const tau = sk.ull * 8;
      const side = i ? -1 : 1;
      u.userData.home ??= u.position.clone();
      u.position.copy(u.userData.home).add(new V3(0, -0.5 * 6.6 * tau * tau, side * 1.6 * tau));
      u.rotation.x = side * 0.6 * tau;
      u.visible = sk.ull < 0.999;
    });
    // --- SLA panels, CSM, LM (the TLI coast)
    const ts = s.sinceSep;
    panels.forEach((h) => {
      const az = h.userData.az * D2R;
      const ax = new V3(Math.sin(az), 0, -Math.cos(az)); // tangent: the top tips outward
      // 37°/s to 45°, released there, the springs push them off tumbling
      const open = Math.min(45, 37 * ts) + Math.max(0, ts - 45 / 37) * 9;
      h.quaternion.setFromAxisAngle(ax, -open * D2R);
      h.userData.home ??= h.position.clone();
      const free = Math.max(0, ts - 45 / 37);
      h.position.copy(h.userData.home).add(new V3(Math.cos(az) * 0.7 * free, 0.25 * free, Math.sin(az) * 0.7 * free));
      h.visible = ts < 160;
    });
    G.sla.visible = true;
    {
      const [dy, phi] = csmPose(ts);
      const te = s.sinceExt;
      const up = 0.21 * te * 1.8; // the film shows the push-off a little faster than 0.21 m/s
      G.csm.position.set(CSM.pivot * Math.sin(phi), EXPLODE.csm * ex + CSM.pivot - CSM.pivot * Math.cos(phi) + dy + up, 0);
      G.csm.rotation.z = phi;
      G.lm.position.y = EXPLODE.lm * ex + up;
    }
    // --- liquids: draining, the level plane carried to world space
    for (const l of liquids) {
      const f = l.key === 'rp1' || l.key === 'sicLox' ? s.left.sic : l.key.startsWith('sii') ? s.left.sii : s.left.sivb;
      const y = l.lv.level(f);
      l.m.visible = f > 0.0008;
      l.cap.visible = l.m.visible;
      const rr = l.lv.rAt(y - 0.002);
      l.cap.scale.set(Math.max(0.001, rr), 1, Math.max(0.001, rr));
      l.cap.position.y = y - 0.004;
      l.m.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.m.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.m.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
    }
    // --- flames and the chambers' glow
    const b = s.burn;
    f1Flames.forEach((p, i) => p.userData.set(i === 0 ? b.f1c : i % 2 ? b.f1a : b.f1b, widen, clock));
    j2Flames.forEach((p, i) => p.userData.set(i === 0 ? b.j2c : b.j2o, Math.min(2.2, 0.85 + widen * 0.5), clock));
    s4Flame.userData.set(b.s4, 1.6, clock);
    const so = s.solid;
    sicRetroF.forEach((p) => p.userData.set(so.sicRetro, 1.3, clock));
    siiUllF.forEach((p) => p.userData.set(so.siiUllage, 1.3, clock));
    siiRetroF.forEach((p) => p.userData.set(so.siiRetro, 1.3, clock));
    s4UllF.forEach((p) => p.userData.set(so.sivbUllage, 1.0, clock));
    lesF.forEach((p) => p.userData.set(so.lesMotor, 1.2, clock));
    const f1 = (b.f1c + 2 * b.f1a + 2 * b.f1b) / 5;
    for (const m of clipMats) if (m.userData.glow) m.emissiveIntensity = (m.userData.glow === 'f1' ? 0.5 * f1 : m.userData.glow === 'j2' ? 0.3 * b.j2o : 0.3 * b.s4);
    // --- section: the +z half cut away
    section.constant = sec > 0.001 ? 60 - sec * 60 : 1e6;
    for (const m of clipMats) m.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const l of liquids) l.mat.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
    for (const p of flames) {
      const mat = p.children[0].material;
      mat.clipping = false;
    }
    // --- isolate: everything but the focused part fades to a ghost
    const fk = s.focusK ?? 0;
    for (const [k, g] of Object.entries(G)) {
      const own = OWNER[k] ?? k;
      const ghost = s.focus && s.focus !== own ? fk : 0;
      for (const m of g.userData.mats) {
        const bse = m.userData.base;
        if (frostMats.includes(m)) {
          m.transparent = true;
          m.opacity = (s.frost ?? 0) * (1 - 0.9 * ghost);
          m.depthWrite = false;
          continue;
        }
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
      g.traverse((o) => {
        if (o.isMesh) o.castShadow = !(s.focus && s.focus !== own && fk > 0.5);
      });
    }
  }

  return {root, parts: G, anchors, update, section, materials: M, engines, EXPLODE, sv};
}
