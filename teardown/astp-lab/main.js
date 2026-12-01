// Lab: the ASTP builders as exported: Soyuz 7K-TM (arrays, APAS-75 Soviet unit), the Docking Module (APAS-75 US unit,
// drogue, gas tanks), the two docked, and Phạm Tuân's Sokol suit in its Kazbek couch, in a low sun against black like
// the AST-16 photos (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildSoyuz7KTM} from '../../scripts/crafts/soyuz7ktm.mjs';
import {buildAstpDM, buildAstpStack} from '../../scripts/crafts/astp-dm.mjs';
import {buildSokolSeated} from '../../scripts/crafts/sokol.mjs';

// [label, scene, local target, az (deg, 0 = from world +z), dist, elev (deg)]
// soyuz/dm/stack frames: +y along the axis (laid along world +x), +z up; sokol: couch frame, head up, chest to the camera
const VIEWS = [
  ['Soyuz 7K-TM, side (AST-16 look)', 'soyuz', [0, 3.6, 0], 25, 15, 18],
  ['Soyuz from the docking end', 'soyuz', [0, 5.5, 0], 88, 14, 6],
  ['APAS-75 Soyuz unit (ball-screw)', 'soyuz', [0, 7.15, 0], 60, 3.0, 25],
  ['solar wing, cells', 'soyuz', [-2.6, 0.7, 0], -20, 3.2, 35],
  ['arrays half stowed', 'fold', [0, 1.2, 0], 30, 9, 30],
  ['Docking Module, side', 'dm', [0, 1.6, 0], 20, 7, 15],
  ['DM APAS extended (US, hydraulic)', 'dmx', [0, 2.9, 0], 70, 3.2, 25],
  ['DM bare tanks (NASM backup look)', 'dmbare', [0, 1.7, 0], -25, 4.5, -20],
  ['DM Apollo end: drogue and latch ring', 'dm', [0, 0.2, 0], -100, 2.6, 20],
  ['docked: Soyuz 19 + DM', 'stack', [0, 8.0, 0], 30, 16, 15],
  ['docked: the APAS interface', 'stack', [0, 7.18, 0], 15, 3.2, 20],
  ['Sokol, Kazbek couch', 'sokol', [0, 0.3, 0.1], 30, 2.4, 15],
  ['Sokol close: visor, valve, connectors', 'sokol', [-0.03, 0.35, 0.35], 25, 1.1, 10],
  ['Sokol visor up, flag', 'sokolup', [-0.15, 0.35, 0.4], -40, 1.2, 10],
  ['Sokol in the Soyuz 37 SA section', 'insa', [0, 2.9, 0], 0, 5.5, 10],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.localClippingEnabled = true;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#9fb6d6', '#28313c', 0.5));
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#8fb0d8', side: THREE.BackSide})));
  env.add(new THREE.Mesh(new THREE.SphereGeometry(49, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.2), new THREE.MeshBasicMaterial({color: '#dfe6ee', side: THREE.BackSide})));
  scene.environment = pm.fromScene(env).texture;

  // craft: +y along world +x, +z up (x toward the camera side); figure: z up, y toward +z
  const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  const seat = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  const holder = (o, m = lay) => {
    const h = new THREE.Group();
    h.quaternion.setFromRotationMatrix(m);
    h.add(o); scene.add(h); h.updateMatrixWorld(true); return h;
  };
  const soyuz = buildSoyuz7KTM();
  const fold = buildSoyuz7KTM({arrays: 0.45});
  const dm = buildAstpDM();
  const dmx = buildAstpDM({apasExtend: 1});
  const dmbare = buildAstpDM({tankCovers: false});
  const stack = buildAstpStack();
  const sokol = buildSokolSeated();
  const sokolup = buildSokolSeated({visor: 1});
  // the SA section: a 7K-TM cut open with a Sokol figure in the right couch
  const insa = buildSoyuz7KTM({crew: false});
  {
    const s2 = buildSokolSeated({couch: true});
    s2.root.position.set(0.36, 2.62, -0.1); s2.root.rotation.x = -0.25;
    insa.groups.inside.add(s2.root);
    // cut the ship (not the figure) along a plane through the axis: keep the far half (world z < 0.06; local x < 0.06)
    const own = new Set(); s2.root.traverse((o) => { if (o.isMesh) own.add(o.material); });
    const cut = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0.06)];
    insa.root.traverse((o) => { if (o.isMesh && !own.has(o.material)) o.material.clippingPlanes = cut; });
  }
  const H = {
    soyuz: holder(soyuz.root), fold: holder(fold.root), dm: holder(dm.root), dmx: holder(dmx.root), dmbare: holder(dmbare.root),
    stack: holder(stack.root), sokol: holder(sokol.root, seat), sokolup: holder(sokolup.root, seat), insa: holder(insa.root),
  };
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el] = VIEWS[k];
      for (const [n, h] of Object.entries(H)) h.visible = n === which;
      const tw = new THREE.Vector3(...tl).applyMatrix4(H[which].matrixWorld);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.9) * 30, 22, Math.cos(a + 0.9) * 30));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
