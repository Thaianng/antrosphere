// Lab: the Solar Orbiter builder on a turntable (not shipped); the film's t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildSolo} from '../../scripts/crafts/solar-orbiter.mjs';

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
  sun.position.set(30, 40, 60);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#cfd6dc');
  scene.environment = pm.fromScene(env).texture;
  const A = buildSolo();
  A.setWings(20);
  A.setDoors({metis: 12, phi1: 90, eui2: 90});
  const B = buildSolo();
  B.root.position.x = 40;
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  const clip2 = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 40);
  B.root.traverse((o) => { if (o.material && !o.material.isShaderMaterial) { o.material = o.material.clone(); o.material.clippingPlanes = [clip2]; } });
  void clip;
  const C = buildSolo();
  C.root.position.set(-40, 0, 0);
  C.setShieldApart(1);
  C.setBoom(0.0);
  C.setRpw(0.0);
  scene.add(A.root, B.root, C.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.floor(t / 2);
      const views = [
        [0, 0, 0, 0.7, 30, 18], [0, 0, 1.2, 0.6, 9, 14], [0, 0, 2.5, 0.15, 5, 8], [0, -1, 0.5, 3.6, 9, -20],
        [40, 0, 1.2, 1.3, 7, 30], [-40, 0, 2, 0.9, 10, 15], [-40, 0, 0, 2.6, 10, 15], [0, 0, 0, 2.4, 22, 30],
      ];
      const [tx, ty, tz, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.01745) * Math.sin(az), ty + d * Math.sin(el * 0.01745), tz + d * Math.cos(el * 0.01745) * Math.cos(az));
      cam.lookAt(tx, ty, tz);
      r.render(scene, cam);
      return {};
    },
  };
});
