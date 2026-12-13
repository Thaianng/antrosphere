// Writes the Chandrayaan-3 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {PD, T, ROLL_DUR, RAMP_DUR, HOP} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  sepStart: t0('sep'),
  sep: at('sep', T.sep),
  desc: t0('desc'),
  pdi: at('desc', T.pdi),
  brakeEnd: at('desc', T.pdi + PD.brakeEnd),
  twoOff: at('desc', T.pdi + PD.twoOff),
  hover: at('desc', T.pdi + PD.hover150),
  td: at('desc', T.td),
  rampStart: t0('ramp'),
  rampOpen: at('ramp', T.ramp),
  rampDown: at('ramp', T.ramp + RAMP_DUR),
  roll: at('ramp', T.roll),
  rollEnd: at('ramp', T.roll + ROLL_DUR),
  chaste: at('ramp', T.chaste),
  probe0: at('ramp', T.chaste + 900),
  probe1: at('ramp', T.chaste + 4500),
  ilsa: at('ramp', T.ilsa),
  rambha: at('ramp', T.rambha),
  driveStart: t0('drive'),
  crater: at('drive', T.crater),
  libs: at('drive', T.libs),
  hopStart: t0('hop'),
  hop: at('hop', T.hop),
  hopLand: at('hop', T.hop + HOP.dur),
  sleep: at('hop', T.sleep),
  sunset: at('hop', T.sunset),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
};
const flat = Object.values(events).flat(2);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(flat))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
