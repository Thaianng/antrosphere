// Lab: the Titan II GLV + Gemini builder on a turntable (not shipped); the film's t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildTitanGemini, buildGemini} from '../../scripts/crafts/titan-gemini.mjs';

runSim({duration: 16, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dfe3e6');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 2000);
  scene.add(new THREE.HemisphereLight('#f4f8ff', '#9aa2a8', 1.3));
  const sun = new THREE.DirectionalLight('#fff3e2', 2.6);
  sun.position.set(40, 80, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const A = buildTitanGemini();
  const B = buildTitanGemini();
  B.root.position.x = 8;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  B.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial) { o.material = o.material.clone(); o.material.clippingPlanes = [...(o.material.clippingPlanes ?? []), clip]; } });
  for (const k in B.levels) B.levels[k].set(1);
  const C = buildGemini({flight: '7'});
  C.root.position.set(-6, 26, 0);
  scene.add(A.root, B.root, C.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      // [tx, ty, tz, az(rad), d, el(deg)]
      const views = [
        [4, 16.4, 0, 0.5, 80, 4], [8, 16, 0, 0.1, 60, 3], [8, 24, 0, 0.15, 16, 4], [8, 7, 0, 0.2, 22, 6],
        [0, 1, 0, 0.6, 12, -40], [0, 30.5, 0, 0.2, 7, 10], [8, 30.4, 0, 0.1, 6, 6], [-6, 29, 0, 0.8, 8, 15],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
