// Writes the Venera 13 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {EV, SEP, SURF} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const view = (v) => SCRIPT.find((e) => e.view === v).t;
const events = {
  sepStart: t0('sep'),
  burnView: view('sepBurn'),
  burn: at('sep', SEP.burn0),
  burnEnd: at('sep', SEP.burn0 + SEP.burn),
  entryStart: t0('entry'),
  qmax: at('entry', EV.entry + 16),
  chute: at('entry', EV.chute),
  split: at('entry', EV.split),
  lower: at('entry', EV.lower),
  studio: view('hero'),
  fallStart: t0('fall'),
  low: view('fallLow'),
  touch: at('fall', 0),
  surfStart: t0('surface'),
  caps: at('surface', SURF.caps),
  drill0: at('surface', SURF.drill0),
  drill1: at('surface', SURF.drill0 + SURF.drill),
  cam0: at('surface', SURF.cam0),
  camView: view('surfCam'),
  sweepEnd: at('surface', SURF.cam0 + 820),
  wide: view('surfWide'),
  design: at('surface', SURF.design),
  end: at('surface', SURF.end),
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
