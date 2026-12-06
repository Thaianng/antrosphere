// Writes the Voskhod 2 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {T, TRIPS} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  deploy: t0('deploy'),
  inflate0: at('deploy', T.inflate0),
  inflate1: at('deploy', T.inflate1),
  evaStart: t0('eva'),
  innerShut: at('eva', T.innerShut),
  dep1: at('eva', T.dep1),
  hatchOpen: at('eva', T.hatchOpen),
  out: at('eva', T.out),
  trips: TRIPS.map(([a, b]) => [at('eva', a), at('eva', b)]),
  bleed0: at('eva', T.bleed0),
  back: at('eva', T.back),
  backStart: t0('back'),
  hatchShut: at('back', T.hatchShut),
  rep0: at('back', T.rep0),
  jettStart: t0('jett'),
  jett: at('jett', T.jett),
  homeStart: t0('home'),
  retro: at('home', T.retro),
  retroEnd: at('home', T.retro + T.retroDur),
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
