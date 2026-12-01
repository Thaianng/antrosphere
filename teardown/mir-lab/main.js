// Lab: the Mir builder (scripts/crafts/mir.mjs) as exported, 1998 (STS-89/91) and June 1995 (STS-71), in a low sun
// against black, the station's long axis horizontal and Kristall/DM pointing down at the camera of an approaching
// orbiter (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildMir} from '../../scripts/crafts/mir.mjs';

// [label, scene, local target (Mir frame: +y forward along the axis, -z Kristall), az (deg), dist, elev (deg), fov]
const VIEWS = [
  ['1998 whole, STS-91 fly-around', 'y98', [0, 6, 0], 35, 78, 22, 30],
  ['1998 from below (orbiter approach, R-bar)', 'y98', [0, 8, -6], 15, 70, -62, 30],
  ['1998 from ahead, Soyuz TM', 'y98', [0, 10, 0], 80, 60, 10, 30],
  ['node and the five ports', 'y98', [0, 11.7, 0], 50, 13, 28, 30],
  ['Kvant-1, Sofora and VDU', 'y98', [5, -2, 0], -60, 26, 18, 30],
  ['Kvant-1 MCSA root (cells face the Core)', 'y98', [0, -2.9, 4.5], 70, 8, 15, 30],
  ['Core array cells', 'y98', [0, 7.6, 6], 10, 4.5, 6, 30],
  ['Kristall and the Docking Module', 'y98', [0, 11.7, -14], 40, 15, -25, 30],
  ['DM APAS-89 (orbiter side)', 'y98', [0, 11.7, -18.1], 30, 4.5, -40, 30],
  ['Spektr, the 1997 damaged array', 'y98', [-7.5, 11.7, 8], 160, 16, 25, 30],
  ['1995 whole, STS-71 (Kristall forward)', 'y95', [0, 9, 0], 30, 80, 18, 30],
  ['1995 Kristall APAS (Atlantis docked here)', 'y95', [0, 25.0, 0], 70, 6, 15, 30],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#05070a');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 3000);
  scene.add(new THREE.HemisphereLight('#9fb6d6', '#28313c', 0.5));
  const sun = new THREE.DirectionalLight('#fff6ea', 3.2);
  scene.add(sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#0a0c10');
  env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), new THREE.MeshBasicMaterial({color: '#8fb0d8', side: THREE.BackSide})));
  env.add(new THREE.Mesh(new THREE.SphereGeometry(49, 32, 16, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.2), new THREE.MeshBasicMaterial({color: '#dfe6ee', side: THREE.BackSide})));
  scene.environment = pm.fromScene(env).texture;
  scene.environmentIntensity = 1.0;
  // Mir +y (forward) along world +x, Mir +z (Priroda) up, so Kristall (-z) hangs down; Mir +x (Kvant-2) toward world +z
  const holder = (o) => {
    const h = new THREE.Group();
    h.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    h.add(o); scene.add(h); h.updateMatrixWorld(true); return h;
  };
  const y98 = buildMir();
  y98.setArrays(20);
  const y95 = buildMir({year: 1995.45});
  y95.setArrays(-15);
  const H = {y98: holder(y98.root), y95: holder(y95.root)};
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el, fov] = VIEWS[k];
      for (const [n, h] of Object.entries(H)) h.visible = n === which;
      const tw = new THREE.Vector3(...tl).applyMatrix4(H[which].matrixWorld);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.fov = fov; cam.updateProjectionMatrix();
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.lookAt(tw);
      sun.position.copy(tw).add(new THREE.Vector3(Math.sin(a + 0.9) * 60, 40, Math.cos(a + 0.9) * 60));
      sun.target.position.copy(tw);
      r.render(scene, cam);
      return {};
    },
  };
});
