// Writes the Mars 3 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {EV, SURF, T} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  sep: at('arrive', T.sep),
  motor: at('arrive', T.motor),
  motorEnd: at('arrive', T.motorEnd),
  turn: at('arrive', T.turn),
  spin: at('arrive', T.spin),
  frame: at('arrive', T.frame),
  entryStart: t0('entry'),
  entry: at('entry', T.entry),
  peak: at('entry', EV.peak),
  chuteStart: t0('chute'),
  pilot: at('chute', EV.pilot),
  cut: at('chute', EV.cut),
  mainOut: at('chute', EV.mainOut),
  disreef: at('chute', EV.disreef),
  cone: at('chute', EV.cone),
  landStart: t0('land'),
  motor2: at('land', EV.motor),
  release: at('land', EV.release),
  td: at('land', EV.td),
  surfStart: t0('surf'),
  cover: at('surf', SURF.cover),
  petals: at('surf', SURF.petals0),
  sig0: at('surf', SURF.sig0),
  vid0: at('surf', SURF.vid0),
  vid1: at('surf', SURF.vid1),
  sig1: at('surf', SURF.sig1),
  studio: t0('tour'),
  card: DURATION - 4.6,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(events));
