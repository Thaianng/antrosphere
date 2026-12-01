// Lab: the Voskhod 2 builder (Volga airlock) stowed -> deploying -> inflated -> jettisoned, plus close-ups (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildVoskhod2} from '../../scripts/crafts/voskhod2.mjs';

// [label, airlock f, jettison m, outer hatch 0..1, transfer hatch 0..1, target xyz, az (rad), dist, elev (deg), hide regex]
const C = [0, 3.25, 0];
const AX = [Math.sin(62 * Math.PI / 180), Math.cos(62 * Math.PI / 180), 0];
const on = (h) => [C[0] + AX[0] * h, C[1] + AX[1] * h, C[2] + AX[2] * h];
const VIEWS = [
  ['stowed (launch)', 0, 0, 0, 0, [0.4, 3.0, 0], 0.9, 11, 14],
  ['stowed fold close-up', 0, 0, 0, 0, on(1.5), 0.55, 2.6, 10],
  ['deploying 25%', 0.25, 0, 0, 0, [0.9, 3.3, 0], 0.9, 11, 14],
  ['deploying 55%', 0.55, 0, 0, 0, [1.1, 3.5, 0], 0.9, 11, 14],
  ['inflated (orbit)', 1, 0, 0, 0, [1.2, 3.5, 0], 0.9, 12, 14],
  ['inflated, from the other side', 1, 0, 0, 0, [1.2, 3.5, 0], -0.7, 12, 24],
  ['fabric and booms close-up', 1, 0, 0, 0, on(2.3), 1.05, 1.5, 5],
  ['upper ring, outer hatch, handrail, S-97', 1, 0, 0.8, 0, on(3.6), 0.5, 2.6, 52],
  ['into the airlock (cover hidden)', 1, 0, 1, 1, on(2.2), 1.3, 3.2, 30, /^Volga (outer cover|restraint band)/],
  ['backup retro-rocket', 1, 0, 0, 0, [0, 4.75, 0.3], -1.6, 2.2, 20],
  ['cabin cutaway', 1, 0, 0, 1, [0, 3.0, 0], -1.0, 3.8, 35, /^(SA outer skin|Heat shield|Pressure hull|Cabin lining)/],
  ['jettison 0.6 m', 1, 0.6, 0, 0, [1.4, 3.6, 0], 0.9, 12, 14],
  ['jettison 4 m', 1, 4, 0, 0, [2.5, 4.2, 0], 0.9, 18, 14],
  ['after jettison: flange and transfer hatch', 1, 30, 0, 0, on(1.05), 1.45, 2.3, 34],
];
runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9aa3aa');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#8a8f94', 1.1));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.8);
  sun.position.set(30, 40, 50);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const v = buildVoskhod2();
  scene.add(v.root);
  const all = [];
  v.root.traverse((o) => { if (o.isMesh) all.push(o); });
  let last = -1;
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const i = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, f, d, ho, ht, [tx, ty, tz], az, dist, el, hide] = VIEWS[i];
      if (i !== last) {
        last = i;
        v.setAirlock(f); v.setJettison(d); v.setOuterHatch(ho); v.setTransferHatch(ht);
        for (const m of all) m.visible = !(hide && hide.test(m.name));
      }
      cam.position.set(tx + dist * Math.cos(el * 0.01745) * Math.sin(az), ty + dist * Math.sin(el * 0.01745), tz + dist * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
