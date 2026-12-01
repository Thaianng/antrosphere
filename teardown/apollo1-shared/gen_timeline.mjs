// Writes the Apollo 1 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, MEMO, SCRIPT, tauOf} from './film.js';
import {EV, LAYERS} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  pad: t0('pad'),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  fireStart: t0('fire'),
  transient: at('fire', EV.transient),
  call: at('fire', 0),
  leave: at('fire', EV.leave),
  rupture: at('fire', EV.rupture),
  lost: at('fire', EV.lost),
  rescue: t0('rescue'),
  layers: LAYERS.map((L) => at('rescue', L.at)),
  after: t0('after'),
  pull: at('after', 0),
  open: at('after', 7),
  memo: MEMO,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
