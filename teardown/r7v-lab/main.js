// Lab: R-7, Vostok-K, Vostok, V-2 and Sputnik builders as exported (default materials, frost on) in studio light (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildR7} from '../../scripts/crafts/r7.mjs';
import {buildVostokK} from '../../scripts/crafts/vostok-k.mjs';
import {buildVostok} from '../../scripts/crafts/vostok.mjs';
import {buildV2} from '../../scripts/crafts/v2.mjs';
import {buildSputnik} from '../../scripts/crafts/sputnik.mjs';

const VIEWS = [
  [0, 14, 0, 0.8, 46, 5],
  [2.6, 2.2, 0.8, 1.2, 6, 5],
  [1.0, 18, 1.0, 0.78, 6, 0],
  [1.05, 13.8, 1.05, 0.78, 3, 0],
  [0, 27.6, 0, 0.5, 6, 10],
  [20, 19, 0, 0.8, 52, 5],
  [20, 31, 0, 0.6, 9, 5],
  [55, 3.2, 0, 0.4, 5.5, 15],
  [55.5, 0.8, 0.5, 0.78, 2.0, 5],
  [40, 7, 0, 0.6, 18, 5],
  [41.2, 1.5, 0, 0.2, 3.5, 5],
  [40, 6, 0.83, 0.1, 2.5, 3],
  [62, 0, 0, 0.5, 3, 15],
];
runSim({duration: VIEWS.length * 2, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9aa3aa');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#8a8f94', 1.1));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.8);
  sun.position.set(40, 50, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const place = (o, x) => { o.position.x = x; scene.add(o); };
  place(buildR7().root, 0);
  place(buildVostokK().root, 20);
  place(buildV2().root, 40);
  place(buildVostok().root, 55);
  place(buildSputnik().root, 62);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const [tx, ty, tz, az, d, el] = VIEWS[Math.min(VIEWS.length - 1, Math.floor(t / 2))];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
