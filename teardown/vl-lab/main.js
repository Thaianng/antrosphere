// Lab: the Viking lander builder on a turntable (not shipped).
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildVikingLander} from '../../scripts/crafts/viking-lander.mjs';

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
  const A = buildVikingLander();
  A.setBoom(1.6, 15, -8, 0); A.setCam(0, 40); const B = buildVikingLander({legs: 0, hga: 0, meteo: 0}); B.root.position.x = 4; scene.add(B.root);
  scene.add(A.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [[0, 0.8, 0, 3.14, 7, 12], [0, 0.8, 0, 0.0, 7, 15], [0, 0.6, 0, 2.2, 7, 35], [0, 0.6, 0, 0.3, 5, 85], [0, 1.0, -0.6, 3.4, 3, 8], [4, 0.6, 0, 2.6, 7, 20]];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
