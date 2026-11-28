// Writes the R-7 film's timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {MARKS, P, T_CUT, T_PS, T_SEP} from './flight.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  command: at('fire', P.tCmd),
  pre: at('fire', P.tPre),
  inter: at('fire', P.tInter),
  lift: at('fire', 0.0001),
  supports: at('fire', 1.0),
  mainstage: at('fire', P.tMain),
  arc: t0('arc'),
  maxq: at('arc', MARKS.maxq.t),
  sep: at('arc', T_SEP),
  cutoff: at('arc', T_CUT),
  release: at('arc', T_PS),
  end: DURATION,
};
const parts = SCRIPT.filter((e) => e.part).map((e) => e.t);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].filter((x) => x < DURATION).sort((a, b) => a - b),
  clicks: [],
  parts,
  section: SCRIPT.filter((e) => e.display === 'section').map((e) => e.t),
  exploded: SCRIPT.filter((e) => e.display === 'exploded').map((e) => e.t),
  burn: [events.inter, events.cutoff],
  pre: [events.pre, events.inter],
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
