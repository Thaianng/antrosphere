// Lab: the Mercury-Atlas on a turntable, for checking the builder (not shipped). t picks the view.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildAtlasMercury, AT} from '../../scripts/crafts/atlas-mercury.mjs';
import {buildMercuryRedstone} from '../../scripts/crafts/mercury-redstone.mjs';

runSim({duration: 12, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.NeutralToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.localClippingEnabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9db7d2');
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 400);
  scene.add(new THREE.HemisphereLight('#cfe0f0', '#6a5c44', 1.2));
  const sun = new THREE.DirectionalLight('#fff3e2', 3);
  sun.position.set(5, 8, 6);
  scene.add(sun);
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 16, 8), new THREE.MeshBasicMaterial({color: '#8fb0d6', side: THREE.BackSide})));
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#6a6250'}));
  gnd.position.y = -2;
  env.add(gnd);
  scene.environment = pm.fromScene(env).texture;
  const A = buildAtlasMercury();
  scene.add(A.root);
  const B = buildAtlasMercury();
  B.root.position.x = 9;
  B.booster.position.y = -3;
  B.frost.visible = false;
  scene.add(B.root);
  const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  B.root.traverse((o) => { if (o.material && !o.material.clippingPlanes) { o.material = o.material.clone(); o.material.clippingPlanes = [clip]; } });
  B.levels.lox.set(0.6);
  B.levels.rp1.set(0.8);
  const RS = buildMercuryRedstone();
  RS.root.position.x = -7;
  scene.add(RS.root);
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(5, Math.floor(t / 2));
      const views = [[0, 15, 0.5, 80, 6], [9, 15, 0.15, 75, 6], [9, 2.4, 0.3, 14, -6], [0, 2.5, 1.2, 16, -12], [0, 19, 0.6, 18, 8], [9, 9, 0.2, 22, 4]];
      const [tx, ty, az, d, el] = views[k];
      cam.position.set(tx + d * Math.cos(el * 0.0174) * Math.sin(az), ty + d * Math.sin(el * 0.0174), d * Math.cos(el * 0.0174) * Math.cos(az));
      cam.lookAt(tx, ty, 0);
      r.render(scene, cam);
      return {};
    },
  };
});
