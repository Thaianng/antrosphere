// Writes the Mars Pathfinder film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {BOUNCE_LIST, E, EI, SURF} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const bStart = t0('bounce');
const bEnd = t0('surf');
const events = {
  csSep: at('arrive', E.csSep),
  entryStart: t0('entry'),
  entry: at('entry', EI),
  peak: at('entry', E.peak),
  chuteStart: t0('chute'),
  mortar: at('chute', E.mortar),
  chute: at('chute', E.chute),
  hs: at('chute', E.hs),
  lander: at('chute', E.lander),
  landStart: t0('land'),
  bags: at('land', E.bags),
  rad: at('land', E.rad),
  cut: at('land', E.cut),
  impact: at('land', E.impact),
  bounceStart: bStart,
  surfStart: t0('surf'),
  retract: at('surf', SURF.retract0 + 300),
  petals0: at('surf', SURF.petals0),
  petals1: at('surf', SURF.petals1),
  sunrise: at('surf', SURF.sunrise),
  imp: at('surf', SURF.imp0),
  roverStart: t0('rover'),
  ramp: at('rover', SURF.ramp0),
  stand: at('rover', SURF.stand0),
  rover0: at('rover', SURF.rover0),
  drive1: at('rover', SURF.drive1),
  apxs: at('rover', SURF.apxs0),
  studio: t0('tour'),
  card: DURATION - 4.6,
};
// every bounce contact that lands inside the bounce sequence's screen time
const hits = BOUNCE_LIST.map(([c, , vz]) => [at('bounce', c), vz]).filter(([t]) => t >= bStart && t < bEnd - 0.2);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  hits: hits.map(([t, v]) => [t, +v.toFixed(2)]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(events), JSON.stringify(tl.hits));
