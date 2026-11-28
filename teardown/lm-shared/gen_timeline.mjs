// Writes the LM film's timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {ALARMS, ASC, CALLS, P} from './flight.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  pdi: at('land', 0.001),
  ftp: at('land', P.tStart),
  yaw: at('land', P.yaw0),
  alarms: ALARMS.map((a) => at('land', a.t)).filter((x, i, a) => i === 0 || x - a[i - 1] > 0.6),
  highgate: at('land', P.tHG),
  p66: at('land', P.tLG),
  sixty: at('land', CALLS.sixty),
  dust: at('land', 732),
  contact: at('land', P.tContact),
  stop: at('land', P.tStop),
  landed: at('land', P.tStop + 2.0),
  surf: t0('surf'),
  lift: t0('lift'),
  ignite: at('lift', 0.001),
  pitch: at('lift', P.tVert),
  cutoff: at('lift', ASC.tCut),
  end: DURATION,
};
const parts = SCRIPT.filter((e) => e.part).map((e) => e.t);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events).flat()))].filter((x) => x < DURATION).sort((a, b) => a - b),
  clicks: [],
  parts,
  section: SCRIPT.filter((e) => e.display === 'section').map((e) => e.t),
  exploded: SCRIPT.filter((e) => e.display === 'exploded').map((e) => e.t),
  dps: [events.pdi, events.stop],
  aps: [events.ignite, events.cutoff],
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
