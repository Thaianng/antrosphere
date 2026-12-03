// Lab: Site 110 (scripts/crafts/site110.mjs) in its three states with the N1 on the table, at night under the
// floodlights, and the Kuznetsov engine store (scripts/crafts/engine-warehouse.mjs) — stills for review, not shipped.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {buildSite110} from '../../scripts/crafts/site110.mjs';
import {buildEngineWarehouse} from '../../scripts/crafts/engine-warehouse.mjs';
import {buildN1} from '../../scripts/crafts/n1.mjs';

// [label, scene, target, az (deg, 0 = from +z, 90 = from +x), dist, elev (deg), light, fov]
const VIEWS = [
  ['Pad 110P, launch config, the N1 on the table', 'pad', [0, 50, 0], 40, 330, 8, 'day', 30],
  ['Pad from the steppe, tower turned away', 'pad', [0, 60, 0], 200, 700, 4, 'day', 30],
  ['Pad from above: pit, three channels, rails', 'pad', [0, 0, 0], 20, 420, 62, 'day', 30],
  ['The table: ring, footholds, the N1 base', 'pad', [0, 3.5, 0], 50, 40, 6, 'day', 35],
  ['Into the pit, under the table', 'pad', [10, -6, 0], 300, 40, 30, 'day', 40],
  ['Service config: platforms at the rocket', 'svc', [10, 60, 0], 210, 260, 6, 'day', 30],
  ['Service platforms, close', 'svc', [12, 30, 0], 160, 70, 10, 'day', 35],
  ['Night launch config, floodlights', 'night', [0, 50, 0], 40, 360, 6, 'night', 30],
  ['Wrecked 110P (after 5L), wide', 'wreck', [0, 30, 0], 40, 500, 12, 'day', 30],
  ['Wrecked: table, gratings gone, soot', 'wreck', [0, 0, 0], 70, 80, 30, 'day', 35],
  ['Wrecked: the fallen mast and the tower off its rail', 'wreck', [70, 20, 60], 330, 330, 14, 'day', 30],
  ['Twin pad 110L at 500 m', 'pad', [-445, 60, -229], 30, 380, 6, 'day', 30],
  ['Engine store, along the aisle (lamps lit)', 'wh', [-9, 1.6, -14], 180, 22, 4, 'hall', 45],
  ['Engine store, wide from the gate end', 'wh', [-2, 2, 0], 200, 36, 8, 'hall', 55],
  ['Engine store, row end and plate', 'wh', [-13.3, 0.6, -38.9], 195, 2.6, 8, 'hall', 40],
  ['Engine store from the crane, high', 'wh', [-9, 0, -14], 200, 22, 30, 'hall', 55],
];

runSim({duration: VIEWS.length, fps: 30, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const r = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 20000);
  const hemi = new THREE.HemisphereLight('#cfd8e2', '#6b604c', 0.8);
  const sun = new THREE.DirectionalLight('#fff1dc', 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.05;
  scene.add(hemi, sun, sun.target);
  const pm = new THREE.PMREMGenerator(r);
  const sky = new THREE.Scene();
  sky.background = new THREE.Color('#b9c6d2');
  scene.environment = pm.fromScene(sky).texture;
  const fog = new THREE.Fog('#c9d0d4', 1500, 9000);

  const H = {};
  const holder = (o) => { const h = new THREE.Group(); h.add(o); scene.add(h); return h; };
  const pad = buildSite110({state: 'launch'});
  const svc = buildSite110({state: 'service', twin: false});
  const night = buildSite110({state: 'launch', night: true, lights: true});
  const wreck = buildSite110({state: 'wrecked'});
  H.pad = holder(pad.root); H.svc = holder(svc.root); H.night = holder(night.root); H.wreck = holder(wreck.root);
  const wh = buildEngineWarehouse({lights: true});
  H.wh = holder(wh.root);
  const n1 = buildN1();
  n1.setLivery?.('5L');
  const n1Holders = {pad, svc, night};
  return {
    resize() { r.setSize(1600, 900, false); },
    render(t) {
      r.setSize(1600, 900, false);
      const k = Math.min(VIEWS.length - 1, Math.floor(t));
      const [, which, tl, az, d, el, light, fov] = VIEWS[k];
      for (const [n, h] of Object.entries(H)) h.visible = n === which;
      if (n1Holders[which]) n1Holders[which].anchors.vehicle.add(n1.root);
      const tw = new THREE.Vector3(...tl);
      const a = az * Math.PI / 180, e = el * Math.PI / 180;
      cam.fov = fov;
      cam.position.set(tw.x + d * Math.cos(e) * Math.sin(a), tw.y + d * Math.sin(e), tw.z + d * Math.cos(e) * Math.cos(a));
      cam.near = which === 'wh' ? 0.05 : 1.0; cam.updateProjectionMatrix();
      cam.lookAt(tw);
      if (light === 'day') {
        scene.background = new THREE.Color('#c9d0d4'); scene.fog = fog;
        hemi.intensity = 0.9; hemi.color.set('#cfd8e2'); hemi.groundColor.set('#6b604c');
        sun.intensity = 3.2; sun.visible = true; sun.color.set('#fff1dc');
        sun.position.copy(tw).add(new THREE.Vector3(260, 300, 160)); sun.target.position.copy(tw);
        const ext = Math.min(600, d * 0.9 + 40);
        Object.assign(sun.shadow.camera, {left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 2000});
        sun.shadow.camera.updateProjectionMatrix();
        r.toneMappingExposure = 1.0; scene.environmentIntensity = 1;
      } else if (light === 'night') {
        scene.background = new THREE.Color('#0a0e16'); scene.fog = new THREE.Fog('#0a0e16', 800, 6000);
        hemi.intensity = 0.12; hemi.color.set('#3a4a66'); hemi.groundColor.set('#0b0b0c');
        sun.visible = false; r.toneMappingExposure = 1.0; scene.environmentIntensity = 0.05;
      } else {
        scene.background = new THREE.Color('#050506'); scene.fog = new THREE.Fog('#050506', 30, 110);
        hemi.intensity = 0.12; hemi.color.set('#4a5a78'); hemi.groundColor.set('#0c0b0a');
        sun.visible = true; sun.intensity = 0.35; sun.color.set('#8ea4c8'); sun.position.set(30, 60, -20); sun.target.position.set(0, 0, 0); Object.assign(sun.shadow.camera, {left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 200}); sun.shadow.camera.updateProjectionMatrix(); r.toneMappingExposure = 1.3; scene.environmentIntensity = 0.04;
      }
      r.render(scene, cam);
      return {};
    },
  };
});
