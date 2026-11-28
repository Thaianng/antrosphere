// Writes the V-2 film's timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {MARKS, P, T_CUT, T_IMPACT, T_LIFT} from './flight.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  igniter: at('fire', P.tPre),
  main: at('fire', P.tMain),
  lift: at('fire', T_LIFT),
  sonic: at('fire', MARKS.sonic.t),
  cutoff: at('fire', T_CUT),
  arc: t0('arc'),
  apogee: at('arc', MARKS.apogee.t),
  reentry: at('arc', 300),
  end: at('arc', T_IMPACT - 0.9),
};
const parts = SCRIPT.filter((e) => e.part).map((e) => e.t);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts,
  section: SCRIPT.filter((e) => e.display === 'section').map((e) => e.t),
  exploded: SCRIPT.filter((e) => e.display === 'exploded').map((e) => e.t),
  burn: [events.main, events.cutoff],
  pre: [events.igniter, events.main],
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
