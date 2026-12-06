// Writes the JWST film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {EV} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  deployStart: t0('deploy'),
  fold: SCRIPT.find((e) => e.view === 'stowFront').t,
  array: at('deploy', EV.array.a),
  hga: at('deploy', EV.hga.a),
  palletF: at('deploy', EV.palletF.a),
  palletA: at('deploy', EV.palletA.a),
  dta: at('deploy', EV.dta.a),
  flap: at('deploy', EV.flap.a),
  boomS: at('deploy', EV.boomS.a),
  boomP: at('deploy', EV.boomP.a),
  t1: at('deploy', EV.t1.a),
  t2: at('deploy', EV.t2.a),
  t3: at('deploy', EV.t3.a),
  t4: at('deploy', EV.t4.a),
  t5: at('deploy', EV.t5.a),
  smss: at('deploy', EV.smss.a),
  wingS: at('deploy', EV.wingS.a),
  wingP: at('deploy', EV.wingP.a),
  latched: at('deploy', EV.wingP.b),
  l2: at('deploy', EV.mcc2.a),
  shieldStart: t0('shield'),
  layer1: at('shield', 1),
  layer2: at('shield', 2),
  layer3: at('shield', 3),
  layer4: at('shield', 4),
  layer5: at('shield', 5),
  alignStart: t0('align'),
  stacked: at('align', 1.3),
  phased: at('align', 3.4),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
