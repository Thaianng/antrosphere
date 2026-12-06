// The Starship stack for the page: the builder (scripts/crafts/starship.mjs) plus what only the page needs: a plume per
// Raptor (33 + 6), the bells' glow, LOX and CH4 that drain with the flight model, frost on the tanks before liftoff,
// the flash out of the hot-staging ring's vents, the ship's plasma sheath and wake, one material set per part (the
// isolate fades the rest to a ghost), the section through the axis (the +z half cut away). update(s) poses it.
import * as THREE from 'three';
import {buildStarship, S} from '../../scripts/crafts/starship.mjs';
import {plume} from '../titan-shared/exhaust.js';

const V3 = THREE.Vector3;
export {S};

/** a closed lathe for a liquid: between a lower dome (apex lo, rim y0) and an upper boundary (rim y1, apex hi) */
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
  return new THREE.LatheGeometry(pts, 64);
}

// additive glow shells (ring vents, plasma): a fresnel-ish falloff, colour × k
const GLOW_VERT = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const GLOW_FRAG = `uniform vec3 uCol; uniform float uK; uniform float uPow; uniform float uY0; uniform float uY1; uniform float uBlob; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){ float f0 = clamp(1.0 - abs(dot(vN, vV)), 0.0, 1.0); float f = mix(pow(f0, uPow), pow(1.0 - f0, uPow), uBlob); float h = clamp((vP.y - uY0) / max(1e-3, uY1 - uY0), 0.0, 1.0);
    float a = clamp(uK * (0.25 + 0.75 * f) * (1.0 - h * h), 0.0, 1.0); gl_FragColor = vec4(uCol * a, a); }`;
function glow(geo, col, pow = 1.5, y0 = -1e3, y1 = 1e3, blob = 0) {
  const m = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      vertexShader: GLOW_VERT,
      fragmentShader: GLOW_FRAG,
      uniforms: {uCol: {value: new THREE.Color(col)}, uK: {value: 0}, uPow: {value: pow}, uY0: {value: y0}, uY1: {value: y1}, uBlob: {value: blob}},
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      toneMapped: false,
    }),
  );
  m.userData.noAO = true;
  m.castShadow = false;
  m.renderOrder = 6;
  return m;
}
function frostMap() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, 512, 1024);
  let s = 11;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 512;
    const y = rnd() * 1024;
    const r = 6 + rnd() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(255,255,255,${0.2 + 0.4 * rnd()})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // vertical melt streaks
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(255,255,255,${0.1 + 0.2 * rnd()})`;
    g.fillRect(rnd() * 512, rnd() * 1024, 1 + rnd() * 3, 40 + rnd() * 200);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildVehicle() {
  const v = buildStarship();
  const {b, s, mats: M} = v;
  // ---- parts (each gets its own materials for the ghosting)
  const G = {
    booster: new THREE.Group(), // the booster's shell and ring (the group holds references; the meshes stay put)
    engines: null,
    fins: null,
    ship: null,
  };
  const PART_OBJS = {
    booster: [b.shell, b.hsr],
    engines: b.engines,
    fins: [...b.fins.map((f) => f.parent), ...b.pins],
    ship: [s.g],
  };
  const clipMats = [];
  const partMats = {};
  for (const [k, objs] of Object.entries(PART_OBJS)) {
    const own = new Map();
    for (const o of objs)
      o.traverse((m) => {
        if (!m.isMesh || m.material.isShaderMaterial) return;
        const list = Array.isArray(m.material) ? m.material : [m.material];
        const out = list.map((mt) => {
          if (!own.has(mt)) {
            const c = mt.clone();
            c.userData = {...mt.userData, base: {opacity: mt.opacity, transparent: mt.transparent}};
            own.set(mt, c);
          }
          return own.get(mt);
        });
        m.material = Array.isArray(m.material) ? out : out[0];
      });
    partMats[k] = [...own.values()];
    clipMats.push(...partMats[k]);
  }
  void G;
  // ---- liquids (booster LOX, CH4; ship LOX, CH4): each a closed lathe clipped at its level by its own plane
  const section = new THREE.Plane(new V3(0, 0, -1), 1e6);
  const liquids = [];
  const addLiquid = (parent, mat, r, lo, y0, y1, hi, key, part) => {
    const m = mat.clone();
    const plane = new THREE.Plane(new V3(0, -1, 0), 0);
    const mesh = new THREE.Mesh(liquidGeo(r, lo, y0, y1, hi), m);
    mesh.castShadow = false;
    const cap = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), m);
    parent.add(mesh, cap);
    liquids.push({mesh, cap, m, plane, key, part, base: m.opacity, lo: Math.min(lo, y0), hi: Math.max(hi, y1), r, y0, y1});
  };
  const B = S.b;
  const Sh = S.s;
  addLiquid(b.shell, M.lox, S.r - 0.05, B.lox.aft + 0.05, B.lox.rim0, B.lox.rim1, B.lox.common - 0.05, 'bLox', 'booster');
  addLiquid(b.shell, M.ch4, S.r - 0.05, B.lox.common + 0.05, B.lox.rim1, B.ch4.rim1, B.ch4.fwd - 0.05, 'bCh4', 'booster');
  addLiquid(s.shell, M.lox, S.r - 0.05, Sh.lox.aft + 0.05, Sh.lox.rim0, Sh.lox.rim1, Sh.lox.common - 0.05, 'sLox', 'ship');
  addLiquid(s.shell, M.ch4, S.r - 0.05, Sh.lox.common + 0.05, Sh.lox.rim1, Sh.ch4.rim1, Sh.ch4.fwd - 0.05, 'sCh4', 'ship');
  // ---- frost: a white veil over the tank barrels while they are full of subcooled propellant
  const fm = frostMap();
  const frostMat = new THREE.MeshStandardMaterial({color: '#f4f7fa', roughness: 0.9, metalness: 0, transparent: true, alphaMap: fm, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2});
  if (fm) fm.repeat.set(6, 4);
  const frost = [];
  for (const [parent, y0, y1] of [[b.shell, B.lox.rim0 + 0.5, B.ch4.rim1 - 0.8], [s.shell, Sh.lox.rim0 + 0.3, Sh.ch4.rim1 - 0.4]]) {
    const f = new THREE.Mesh(new THREE.CylinderGeometry(S.r + 0.03, S.r + 0.03, y1 - y0, 96, 1, true).translate(0, (y0 + y1) / 2, 0), frostMat);
    f.castShadow = false;
    parent.add(f);
    frost.push(f);
  }
  clipMats.push(frostMat);
  // ---- plumes: methalox at sea level (a bright core, shock diamonds, a pink-orange sheath), the RVac fainter
  const SLP = {r0: 0.6, r1: 1.7, len: 22, core: '#fff6ea', mid: '#ffb17a', edge: '#ff6d3f', diam: 0.34, dense: 1.35, sheath: 0.55, flow: 70, hot: 3.0, warm: 1.25, flat: 0.6, coreW: 1.0};
  const bPl = b.engines.map((e, i) => {
    const p = plume({...SLP, seed: i});
    p.position.copy(e.position);
    b.g.add(p);
    return p;
  });
  const sPl = s.engines.map((e, i) => {
    const vac = e.userData.vac;
    const p = plume(vac ? {r0: 1.1, r1: 3.4, len: 30, core: '#fff2e6', mid: '#ffb894', edge: '#c486ff', diam: 0.2, dense: 0.55, sheath: 0.25, flow: 60, seed: 50 + i} : {...SLP, seed: 50 + i});
    p.position.copy(e.position);
    s.g.add(p);
    return p;
  });
  // ---- the flash out of the ring's vents at hot staging, and the plume washing the dome shield
  const vent = glow(new THREE.CylinderGeometry(S.r + 3.5, S.r + 0.2, 1.6, 64, 1, true).translate(0, (B.hsr[0] + B.hsr[1]) / 2, 0), '#ffa45a', 0.8);
  b.hsr.add(vent);
  const ventCore = glow(new THREE.CylinderGeometry(S.r + 0.25, S.r + 0.25, 1.4, 64, 1, true).translate(0, (B.hsr[0] + B.hsr[1]) / 2, 0), '#ffe2b8', 0.4);
  b.hsr.add(ventCore);
  // ---- the ship's plasma sheath (in front of the belly, +z) and its wake
  const plasma = new THREE.Group();
  {
    // a sheath hugging the windward half (+z) of the hull, a soft bow glow in front of it, a wake behind (−z)
    const shell = glow(new THREE.CylinderGeometry(S.r * 1.08, S.r * 1.08, Sh.H * 0.9, 64, 1, true, -1.75, 3.5).translate(0, Sh.H * 0.47, 0), '#ff6fb0', 1.4);
    const core = glow(new THREE.SphereGeometry(1, 40, 20).scale(S.r * 1.5, Sh.H * 0.56, S.r * 0.9).translate(0, Sh.H * 0.47, S.r + 2.2), '#ffc2df', 1.6, -1e3, 1e3, 1);
    const wake = glow(new THREE.CylinderGeometry(S.r * 1.25, S.r * 2.2, 60, 40, 1, true).rotateX(-Math.PI / 2).translate(0, Sh.H * 0.45, -32), '#b45cff', 2.0, -1e3, 1e3, 1);
    const pl = new THREE.PointLight('#ff8ac8', 0, 0, 2);
    pl.position.set(0, Sh.H * 0.45, S.r + 9);
    plasma.add(pl);
    plasma.userData.light = pl;
    plasma.add(shell, core, wake);
    Object.assign(plasma.userData, {shell, core, wake});
    s.g.add(plasma);
  }
  // ---- bell glow
  const glowMats = clipMats.filter((m) => m.userData.glow);

  const wv = new V3();
  const wn = new V3();
  const nm = new THREE.Matrix3();
  /**
   * s: {b:{rings, left}, s:{rings, left}, frost, hsrOff, finTwist, flap, plasma, vent, clock, section, focus, focusK,
   *     widenB, widenS}
   */
  function update(st) {
    const clock = st.clock ?? 0;
    // plumes
    const [c, m, o] = st.b.rings;
    b.engines.forEach((e, i) => {
      const ring = e.userData.ring;
      const k = ring === 0 ? c : ring === 1 ? m : o;
      bPl[i].userData.set(k * (st.bPlume ?? 1), st.widenB ?? 1, clock);
    });
    const [sl, vac] = st.s.rings;
    s.engines.forEach((e, i) => sPl[i].userData.set((e.userData.vac ? vac : sl) * (st.sPlume ?? 1), st.widenS ?? 1, clock));
    const bBurn = (3 * c + 10 * m + 20 * o) / 33;
    for (const mt of glowMats) mt.emissiveIntensity = 0.6 * (partMats.ship.includes(mt) ? Math.max(sl, vac) : Math.max(c, m));
    // the vents
    vent.material.uniforms.uK.value = st.vent ?? 0;
    ventCore.material.uniforms.uK.value = Math.min(1, (st.vent ?? 0) * 1.4);
    // grid fins twist (steering), flaps
    b.fins.forEach((f, i) => (f.rotation.x = (st.finTwist ?? 0) * (i % 2 ? -1 : 1)));
    s.flaps?.forEach?.((h) => void h);
    const flapA = st.flap ?? 0;
    // ship flaps: hinge along the body (rotate about y local of each flap's hinge, i.e. fold toward the leeward side)
    v.s.flaps.forEach((h) => (h.rotation.y = h.userData.side * flapA * (h.userData.nose ? 1 : 0.8)));
    // plasma
    const pk = st.plasma ?? 0;
    plasma.visible = pk > 0.005;
    plasma.userData.shell.material.uniforms.uK.value = pk * 0.55;
    plasma.userData.core.material.uniforms.uK.value = pk * 0.7;
    plasma.userData.wake.material.uniforms.uK.value = pk * 0.18;
    plasma.userData.light.intensity = 9000 * pk;
    // frost
    frostMat.opacity = st.frost ?? 0;
    frost.forEach((f) => (f.visible = (st.frost ?? 0) > 0.01));
    // liquids: level planes in world space
    v.root.updateMatrixWorld(true);
    for (const l of liquids) {
      const f = l.part === 'booster' ? st.b.left : st.s.left;
      // fill fraction → height, linear over the tank's span (a model: the domes are not volume-weighted)
      const y = l.lo + (l.hi - l.lo) * Math.min(1, Math.max(0, f));
      l.mesh.visible = f > 0.01;
      l.cap.visible = l.mesh.visible && y > l.y0 && y < l.y1;
      l.cap.position.y = y - 0.01;
      l.mesh.updateWorldMatrix(true, false);
      wv.set(0, y, 0).applyMatrix4(l.mesh.matrixWorld);
      wn.set(0, -1, 0).applyMatrix3(nm.getNormalMatrix(l.mesh.matrixWorld)).normalize();
      l.plane.setFromNormalAndCoplanarPoint(wn, wv);
    }
    // section: world plane z = 0, the +z half away (the vehicles fly in the x-y plane)
    const sec = st.section ?? 0;
    section.constant = sec > 0.001 ? 40 - sec * 40 : 1e6;
    for (const mt of clipMats) mt.clippingPlanes = sec > 0.001 ? [section] : [];
    for (const l of liquids) l.m.clippingPlanes = sec > 0.001 ? [section, l.plane] : [l.plane];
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
      const ghost = st.focus && VEH_PARTS.includes(st.focus) && st.focus !== (l.part === 'booster' ? 'booster' : 'ship') ? fk : 0;
      l.m.opacity = l.base * (1 - 0.92 * ghost);
      l.m.depthWrite = false;
    }
    void bBurn;
  }
  return {root: v.root, booster: v.booster, ship: v.ship, hsr: v.hsr, b, s, anchors: v.anchors, update, section, liquids, partMats};
}
export const VEH_PARTS = ['booster', 'engines', 'fins', 'ship'];
