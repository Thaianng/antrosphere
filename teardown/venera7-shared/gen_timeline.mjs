// Writes the Venera 7 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SHADOW_H, tauOf} from './film.js';
import {DESC, EV, GAMMA, SURF} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const view = (v) => SCRIPT.find((e) => e.view === v).t;
// the moment the stack passes into Venus's shadow (straight path at the fitted angle)
const sShadow = EV.entry - (SHADOW_H - DESC.h0) / (DESC.v0 * Math.sin((-GAMMA * Math.PI) / 180));
const events = {
  arriveStart: t0('arrive'),
  shadow: at('arrive', sShadow),
  sep: at('arrive', EV.entry - 2),
  entryStart: t0('entry'),
  peak: at('entry', EV.peak),
  busView: view('entryBus'),
  chuteStart: t0('chute'),
  chute: at('chute', EV.chute),
  reef: at('chute', EV.reef),
  tear: at('chute', EV.tear),
  collapse: at('chute', EV.collapse),
  low: view('fallLow'),
  touch: at('chute', 0),
  surfStart: t0('surface'),
  spike: +(t0('surface') + tauOf('surface', 0.25)).toFixed(2),
  signalEnd: at('surface', SURF.signal),
  studio: view('hero'),
  card: SCRIPT[SCRIPT.length - 1].t,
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
