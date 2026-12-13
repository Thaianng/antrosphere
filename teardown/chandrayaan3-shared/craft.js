// Chandrayaan-3 for the teardown (scripts/crafts/chandrayaan3.mjs, chandrayaan3-shared/FACTS.md): one builder instance
// posed per frame, plus what the builder does not carry:
//  - the plumes: Vikram's 4 x 800 N engines (2 shut down from 800 m [S]) and the PM's main engine; hypergolic exhaust in
//    vacuum is near invisible, the faint cones are MINH HỌA; a weak light under the engines;
//  - the dust sheet blown off the ground in the last ~30 m (MINH HỌA), the hazard camera's look at the 150 m hover
//    (MINH HỌA), the LIBS laser spark (MINH HỌA);
//  - Pragyan taken out of the bay onto the path (mission.pathAt), its wheels turning with the distance;
//  - the hop: the lander lifted and moved, the rover left where it parked;
//  - the poses by mode: 'stack' (PM + Vikram, the separation), 'landed', 'studio' (the three apart by `explode`).
import * as THREE from 'three';
import {buildChandrayaan3, CH3, STOW_Z} from '../../scripts/crafts/chandrayaan3.mjs';

const V3 = THREE.Vector3;
export const PART_GROUP = {
  lander: ['lander'],
  rover: ['rover'],
  pm: ['pm'],
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};

function plumeMat(warm = 1) {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float y = vUv.y; float core = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 1.6);
        float a = uK * core * pow(clamp(y, 0.0, 1.0), 2.4) * 0.5 * (0.9 + 0.1 * sin(uT * 60.0 + y * 20.0));
        vec3 c = mix(vec3(1.0, 0.62, 0.36) * ${warm.toFixed(2)}, vec3(0.9, 0.92, 1.0), core * y);
        gl_FragColor = vec4(c * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
// the dust sheet: a thin disc of streaks flying outward from under the engines (MINH HỌA)
function dustMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vP;
      float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){ float r = length(vP); float a = atan(vP.y, vP.x);
        float ray = h(floor(a * 40.0)); float flow = fract(r * 0.35 - uT * 1.6 + ray);
        float streak = smoothstep(0.0, 0.25, flow) * smoothstep(0.9, 0.3, flow) * (0.4 + 0.6 * ray);
        float fall = smoothstep(0.6, 2.0, r) * (1.0 - smoothstep(6.0, 16.0, r));
        float al = uK * streak * fall * 0.32;
        gl_FragColor = vec4(vec3(0.62, 0.58, 0.52) * al, al); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function fanMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}, uT: {value: 0}},
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uK; uniform float uT; varying vec2 vUv;
      void main(){ float sweep = fract(vUv.x * 1.0 - uT * 0.5); float line = smoothstep(0.03, 0.0, abs(sweep - 0.5));
        float a = uK * (0.06 + 0.5 * line) * (1.0 - vUv.y * 0.7);
        gl_FragColor = vec4(vec3(0.45, 1.0, 0.75) * a, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}
function sparkMat() {
  return new THREE.ShaderMaterial({
    uniforms: {uK: {value: 0}},
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `uniform float uK; varying vec3 vN; varying vec3 vV;
      void main(){ float c = pow(clamp(abs(dot(vN, vV)), 0.0, 1.0), 3.0); float a = uK * c;
        gl_FragColor = vec4(vec3(0.75, 0.85, 1.0) * a * 1.6, a); }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

// the studio's spread (m): the PM below, the rover out to the +x side
export const EXPLODE = {lander: [0, 0, 0], pm: [0, -1.9, 0], rover: [2.6, -0.97, 0.6]};

export function buildCraft() {
  const root = new THREE.Group();
  const v = buildChandrayaan3({state: 'stack'});
  root.add(v.root);
  const G = v.groups;
  // the rover rides in the craft root (not the lander) so it stays put when the lander hops
  v.root.add(G.rover);
  const roverHome = new V3(0, CH3.body.y0 + 0.02, STOW_Z);
  // ------------------------------------------------------------ plumes, lights, dust, scan fan, spark
  const mk = (r0, r1, L, parent, at, warm = 1) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, L, 24, 6, true), plumeMat(warm));
    m.position.copy(at).add(new V3(0, -L / 2, 0));
    m.userData.noAO = true;
    m.visible = false;
    m.renderOrder = 5;
    parent.add(m);
    return m;
  };
  const plumes = v.pivots.engines.map((g) => mk(CH3.engine.re * 0.95, 1.4, 6, g, new V3(0, CH3.engine.exit, 0)));
  const plPm = mk(0.14, 1.6, 6, G.pm, new V3(0, CH3.pm.top - CH3.pm.h - 0.42, 0));
  const light = new THREE.PointLight('#ffb27a', 0, 25, 1.6);
  light.position.set(0, 0.2, 0);
  G.lander.add(light);
  const dust = new THREE.Mesh(new THREE.RingGeometry(0.6, 16, 96, 1).rotateX(-Math.PI / 2), dustMat());
  dust.userData.noAO = true;
  dust.visible = false;
  dust.renderOrder = 6;
  root.add(dust);
  const fan = new THREE.Mesh(new THREE.ConeGeometry(55, 150, 48, 1, true).translate(0, -75, 0), fanMat());
  fan.position.set(CH3.body.w / 2 + 0.09, CH3.body.y0 + 0.08, 0.55);
  fan.userData.noAO = true;
  fan.visible = false;
  fan.renderOrder = 6;
  G.lander.add(fan);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 10), sparkMat());
  spark.userData.noAO = true;
  spark.visible = false;
  spark.renderOrder = 7;
  root.add(spark);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 1, 6), new THREE.MeshBasicMaterial({color: '#9fd0ff', transparent: true, opacity: 0.6, toneMapped: false}));
  beam.visible = false;
  beam.userData.noAO = true;
  root.add(beam);

  // ------------------------------------------------------------ materials per group (ghosting)
  const mats = {};
  const keyOf = (o) => {
    for (let p = o; p; p = p.parent) for (const [k, g] of Object.entries(G)) if (p === g) return k;
    return 'lander';
  };
  const cache = new Map();
  const skip = new Set([...plumes, plPm, dust, fan, spark, beam]);
  v.root.traverse((o) => {
    if (!o.isMesh || skip.has(o) || o.material.isShaderMaterial) return;
    const k = keyOf(o);
    const key = `${k}|${o.material.uuid}`;
    if (!cache.has(key)) {
      const m = o.material.clone();
      m.userData = {op: m.opacity, tr: m.transparent};
      cache.set(key, m);
      (mats[k] ??= []).push(m);
    }
    o.material = cache.get(key);
    o.castShadow = true;
    o.receiveShadow = true;
  });
  const anchors = {...v.anchors};
  const anchor = (k, parent, p) => {
    const o = new THREE.Object3D();
    o.position.copy(p);
    parent.add(o);
    anchors[k] = o;
  };
  anchor('fan', G.lander, new V3(14, -40, 6));
  anchor('dust', root, new V3(5, 0.3, 3));
  anchor('engines', G.lander, new V3(0, 0.62, 0.4));
  const tmp = new V3();
  const q = new THREE.Quaternion();
  const sec = new THREE.Plane(new V3(1, 0, 0), 0);

  /**
   * st: {mode, explode 0..1, sepDist (m, the PM backing off), ramp, roverS, rover {x, z, yaw, onRamp, inBay}, roverPanel,
   *      apxs, chaste, probe (m), ilsa, rambha, hopUp, hopX, engine {k 0..1, n engines}, pm 0..1, dust 0..1, fan,
   *      spark 0..1, clock, focus, focusK, damper (m)}
   */
  const update = (st) => {
    const mode = st.mode ?? 'studio';
    const ex = st.explode ?? 0;
    G.lander.position.set(0, 0, 0);
    G.pm.position.set(0, 0, 0);
    G.pm.visible = mode === 'stack' || mode === 'studio';
    if (mode === 'stack') G.pm.position.y = -(st.sepDist ?? 0);
    if (mode === 'studio') {
      G.pm.position.set(EXPLODE.pm[0] * ex, EXPLODE.pm[1] * ex, EXPLODE.pm[2] * ex);
    }
    // the hop moves the lander (craft −x, MODEL direction) and lifts it
    G.lander.position.x = -(st.hopX ?? 0);
    G.lander.position.y = st.hopUp ?? 0;
    v.setRamp(st.ramp ?? 0);
    v.setChaste(st.chaste ?? 0, st.probe ?? 0);
    v.setIlsa(st.ilsa ?? 0);
    v.setRambha(st.rambha ?? 0);
    v.setDampers(st.damper ?? 0);
    v.setRoverPanel(st.roverPanel ?? 0);
    v.setApxs(st.apxs ?? 0);
    // the rover: in the bay (riding with the lander), on the ramp, or on the ground along the path
    const r = st.rover;
    const R = G.rover;
    R.rotation.set(0, 0, 0);
    if (mode === 'studio') {
      R.position.copy(roverHome).add(new V3(EXPLODE.rover[0] * ex, EXPLODE.rover[1] * ex, EXPLODE.rover[2] * ex));
    } else if (!r || r.inBay) {
      R.position.copy(roverHome).add(G.lander.position);
      if (r) R.position.z = r.z;
    } else if (r.onRamp) {
      // along the ramp from its top hinge: down at RAMP_A, the rover pitched nose-down
      const s = Math.max(0, r.z - CH3.ramp.z) / Math.cos(v.RAMP_A);
      R.position.set(0, CH3.ramp.y + 0.012 - Math.sin(v.RAMP_A) * s, CH3.ramp.z + Math.cos(v.RAMP_A) * s);
      R.rotation.x = v.RAMP_A;
    } else {
      R.position.set(r.x, st.roverY ?? 0, r.z);
      R.rotation.set(st.roverPitch ?? 0, r.yaw, 0, 'YXZ');
    }
    // the wheels turn with the distance (r = 0.105 m)
    const ang = (st.roverS ?? 0) / CH3.rover.wheelR;
    for (const w of v.wheels) w.rotation.x = ang;
    // plumes: k (0..1) on the first n engines (the ±x pair stays on after 800 m [M which pair])
    const e = st.engine ?? {k: 0, n: 0};
    const order = [0, 1, 2, 3];
    plumes.forEach((p, i) => {
      const on = (e.k ?? 0) > 0.01 && order.indexOf(i) < (e.n ?? 4);
      p.visible = on;
      p.material.uniforms.uK.value = on ? e.k : 0;
      p.material.uniforms.uT.value = st.clock ?? 0;
    });
    plPm.visible = (st.pm ?? 0) > 0.01;
    plPm.material.uniforms.uK.value = st.pm ?? 0;
    light.intensity = 0.25 * (e.k ?? 0) * (e.n ?? 0) / 4;
    // the dust under the lander (follows its ground point)
    dust.visible = (st.dust ?? 0) > 0.01;
    dust.position.set(G.lander.position.x, 0.06, 0);
    dust.material.uniforms.uK.value = st.dust ?? 0;
    dust.material.uniforms.uT.value = st.clock ?? 0;
    fan.visible = (st.fan ?? 0) > 0.01;
    fan.material.uniforms.uK.value = st.fan ?? 0;
    fan.material.uniforms.uT.value = st.clock ?? 0;
    // the LIBS spark on the soil 20 cm in front of the rover (MINH HỌA), the beam from the window
    root.updateMatrixWorld(true);
    const sk = st.spark ?? 0;
    spark.visible = sk > 0.01;
    beam.visible = sk > 0.01;
    if (sk > 0.01) {
      anchors.libs.getWorldPosition(tmp);
      v.root.worldToLocal(tmp);
      const yaw = R.rotation.y;
      const tip = new V3(R.position.x + Math.sin(yaw) * 0.62, 0.01, R.position.z + Math.cos(yaw) * 0.62);
      spark.position.copy(tip);
      spark.scale.setScalar(0.6 + 1.4 * sk);
      spark.material.uniforms.uK.value = sk;
      const d = tip.clone().sub(tmp);
      beam.position.copy(tmp).addScaledVector(d, 0.5);
      beam.scale.set(1, d.length(), 1);
      beam.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    }
    // the ghosting
    const fg = st.focus ? PART_GROUP[st.focus] : null;
    const fk = st.focusK ?? 0;
    for (const [k, list] of Object.entries(mats)) {
      const ghost = fg && !fg.includes(k) ? fk : 0;
      for (const m of list) {
        m.clippingPlanes = null;
        m.transparent = m.userData.tr || ghost > 0.01;
        m.opacity = m.userData.op * (1 - 0.88 * ghost);
        m.depthWrite = ghost < 0.5;
      }
    }
    void q;
  };
  return {root, v, anchors, section: sec, update, mats, G, dirTip: new V3(0, -1, 0)};
}
export {CH3, smooth};
