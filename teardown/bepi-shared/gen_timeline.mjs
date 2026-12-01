// Writes the BepiColombo film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {MOI} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  flyStart: t0('flyby'),
  ca: at('flyby', 0),
  cruise: t0('cruise'),
  ionOff: at('cruise', 0),
  studio: SCRIPT.find((e) => e.part).t,
  sepStart: t0('sep'),
  sep: at('sep', 0),
  moiStart: t0('moi'),
  ignite: at('moi', 0),
  cutoff: at('moi', MOI.cut),
  mioStart: t0('mio'),
  mio: at('mio', 0),
  orbits: SCRIPT.find((e) => e.view === 'orbits').t,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  burn: [events.ignite, events.cutoff],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
