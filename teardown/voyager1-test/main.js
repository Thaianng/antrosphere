// Geometry check: the deployed craft from eight angles (t = 0..7), section at t 8, explode at t 9, launch pose at t 10.
import "../voyager1-shared/profile.js";
import {runSim} from 'teardown-kit/runtime.js';
import {createVoyagerStage} from '../voyager-shared/stage.js';
const D2R = Math.PI / 180;
runSim({duration: 12, fps: 30, hud: {enabled: false}, director: {enabled: false}, theme: 'light'}, async ({canvas}) => {
  const st = createVoyagerStage({canvas});
  st.resize(1600, 900, 1);
  const full = {module: 1, rtg: 1, sci: 1, mag: 1, whip: 1, scan: 1};
  return {
    render(t) {
      const i = Math.floor(t);
      const views = [[30, 18, 9], [120, 15, 9], [210, 15, 9], [300, 20, 9], [20, 10, 26], [90, 0, 24], [0, 80, 20], [40, -30, 10]];
      let cam = {tx: -0.6, ty: 0.4, tz: 0};
      let s = {deploy: full, scan: [120, 30], section: 0, explode: 0, wave: 0};
      if (i < 8) { const [az, el, d] = views[i]; Object.assign(cam, {az: az * D2R, el: el * D2R, d}); if (d > 20) Object.assign(cam, {tx: -3, ty: 1.5}); }
      else if (i === 8) { Object.assign(cam, {tx: -1.5, ty: 0.2, az: 15 * D2R, el: 18 * D2R, d: 8}); s.section = 1; }
      else if (i === 9) { Object.assign(cam, {az: 35 * D2R, el: 20 * D2R, d: 12}); s.explode = 1; s.wave = 1; s.waveT = 0.6; }
      else { Object.assign(cam, {tx: 0, ty: -1, az: 40 * D2R, el: 12 * D2R, d: 9}); s.deploy = {module: 0, rtg: 0, sci: 0, mag: 0, whip: 0, scan: 0}; s.burn = 1; }
      st.frame(s, {...cam, sx: 0, sy: 0});
      return {};
    },
  };
});
