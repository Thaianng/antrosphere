// Writes the MESSENGER film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {MOI, moiAt} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
let cap = 0;
for (let s = 0; s < MOI.burn; s++)
  if (moiAt(s).captured) {
    cap = s;
    break;
  }
const events = {
  settle: at('moi', -60),
  ignite: at('moi', 0),
  capture: at('moi', cap),
  cutoff: at('moi', MOI.burn),
  studio: SCRIPT.find((e) => e.part).t,
  endStart: t0('end'),
  impact: at('end', 0),
  slow: at('end', -0.25),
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
