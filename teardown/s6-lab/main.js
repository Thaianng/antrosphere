// Lab: the Salyut 6 builder on a turntable (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildSalyut6} from '../../scripts/crafts/salyut6.mjs';

runSim({duration: 12, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe3e6');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#9aa2a8', 1.3));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
  sun.position.set(30, 40, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const A = buildSalyut6(); A.setWings(20);

  scene.add(A.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2); A.setBst(k === 2 ? 1 : 0);
      const views = [[0, 7, 0, 0.7, 30, 15], [0, 7, 0, 2.4, 30, 30], [0, 4.5, -1, 3.14, 10, -40], [0, 0.5, 0, 3.6, 9, -20], [0, 12.5, 0, 0.6, 7, 15], [0, 7, 0, 4.6, 34, 70]];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
