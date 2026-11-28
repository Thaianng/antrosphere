// Lab, not shipped: fixed shots of the exhaust and the pad for tuning. t picks the shot (one per second).
import '../voyager2-shared/profile.js';
import {runSim} from 'teardown-kit/runtime.js';
import {rocketState} from '../titan-shared/film.js';
import {H0, PAD_LIFT, stateAt} from '../titan-shared/flight.js';
import {createTitanStage} from '../titan-shared/stage.js';

const D2R = Math.PI / 180;
// [flight t, cam]
const SHOTS = [
  [20, {tx: 0, ty: -12, tz: 0, az: 30, el: 4, d: 70, roll: 90}], // SRMs full plume, side
  [20, {tx: 3.25, ty: -1, tz: 0, az: 40, el: -8, d: 14, roll: 0}], // SRM nozzle close
  [150, {tx: 0, ty: -8, tz: 0, az: 30, el: 4, d: 38, roll: 90}], // LR87 plume
  [150, {tx: 0.6, ty: 1.2, tz: 0, az: 35, el: -12, d: 6, roll: 0}], // LR87 nozzle close
  [400, {tx: 0, ty: 16, tz: 0, az: 30, el: 4, d: 30, roll: 90}], // LR91
  [500, {tx: 0, ty: 28, tz: 0, az: 30, el: -10, d: 18, roll: 60}], // RL10
  [0.0, 'pad', [-110, 4, 160], 24], // pad, T-0: camera on the ground, looking at a height on the vehicle axis (pad frame)
  [4.0, 'pad', [-110, 4, 160], 30], // liftoff
  [9.0, 'pad', [-150, 6, 240], 40], // the cloud
  [20.0, 'pad', [-250, 8, 380], 120], // the cloud and the trail
];
runSim({duration: SHOTS.length, fps: 1, hud: {enabled: false}, director: {enabled: false}}, async ({canvas}) => {
  const st = createTitanStage({canvas});
  st.resize(1600, 900, 1);
  return {
    resize() {},
    render(t) {
      const sh = SHOTS[Math.min(SHOTS.length - 1, Math.floor(t))];
      const x = stateAt(sh[0]);
      let cam = sh[1];
      if (cam === 'pad') {
        // pad frame -> rocket frame: y_rocket = y_pad + PAD_LIFT - h
        const off = PAD_LIFT - (x.h - H0);
        const [px, py, pz] = sh[2];
        const T = [0, sh[3] + off, 0];
        const dx = px - T[0], dy = py + off - T[1], dz = pz - T[2];
        const d = Math.hypot(dx, dy, dz);
        cam = {tx: 0, ty: T[1], tz: 0, az: Math.atan2(dx, dz) / D2R, el: Math.asin(dy / d) / D2R, d, roll: 0};
      }
      st.frame(rocketState(x, {clock: t * 3, section: 0, explode: 0, focus: null, focusK: 0}), {...cam, sx: 0, sy: 0, az: cam.az * D2R, el: cam.el * D2R, roll: cam.roll * D2R});
      return {};
    },
  };
});
