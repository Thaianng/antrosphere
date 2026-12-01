// Lab: the Starlink builder (v1.5 and V2 Mini), deployed, stowed, mid-deploy and stacked (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildStarlink} from '../../scripts/crafts/starlink.mjs';

const VIEWS = [
  // [label, version, array k, tilt, target xyz, az, dist, elev]
  ['v1.5 deployed', 'v1.5', 1, 0, [0, 0, 3.6], 0.9, 15, 32],
  ['v1.5 from below', 'v1.5', 1, 0, [0, 0, 1.2], 2.3, 9, -38],
  ['v1.5 bus end', 'v1.5', 1, 0, [-1.2, 0.1, 0.3], -1.0, 3.4, 18],
  ['v1.5 stowed', 'v1.5', 0, 0, [0, 0.1, 0], 0.7, 5.2, 30],
  ['v1.5 deploying', 'v1.5', 0.55, 0, [0, 0.4, 1.4], 1.1, 8, 24],
  ['v1.5 tilted array', 'v1.5', 1, 75, [0, 0, 3.8], 2.6, 14, 18],
  ['V2 Mini deployed', 'v2mini', 1, 0, [0, 0, 0], 0.8, 34, 30],
  ['V2 Mini from below', 'v2mini', 1, 0, [0, 0, 0], 2.4, 9, -35],
  ['V2 Mini stowed', 'v2mini', 0, 0, [0, 0.1, 0], 0.7, 7.5, 30],
  ['V2 Mini deploying', 'v2mini', 0.6, 0, [0, 0.4, 0], 0.5, 16, 26],
  ['stacks', 'stack', 0, 0, [0, 0.6, 0], 0.7, 9, 18],
];

runSim({duration: VIEWS.length * 2, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c9ced3');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#7d858c', 1.1));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.8);
  sun.position.set(30, 40, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#aeb6be');
  const hemi = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.MeshBasicMaterial({color: '#e8eef4', side: THREE.BackSide}));
  hemi.geometry.translate(0, 30, 0); env.add(hemi);
  scene.environment = pm.fromScene(env).texture;
  const A = buildStarlink({version: 'v1.5'});
  const B = buildStarlink({version: 'v2mini'});
  scene.add(A.root, B.root);
  // stacks: 2 columns x 4 of v1.5 stowed, and 3 V2 Mini stowed beside them
  const stack = new THREE.Group(); scene.add(stack);
  const pitchA = 0.30, pitchB = 0.44;
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const o = buildStarlink({version: 'v1.5', array: 0}); o.root.position.set(0, k * pitchA, s * 0.72); stack.add(o.root);
  }
  for (let k = 0; k < 3; k++) { const o = buildStarlink({version: 'v2mini', array: 0}); o.root.position.set(0, k * pitchB + 0.16, -4.2); stack.add(o.root); }
  stack.position.x = 0;
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t / 2));
      const [, ver, ak, tilt, [tx, ty, tz], az, d, el] = VIEWS[k];
      A.root.visible = ver === 'v1.5'; B.root.visible = ver === 'v2mini'; stack.visible = ver === 'stack';
      const S = ver === 'v2mini' ? B : A;
      S.setArray(ak); S.setTilt(tilt);
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
