// Writes the Solar Orbiter film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';

const DAY = 86400;
const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  periStart: t0('peri'),
  peri: at('peri', 0),
  side: SCRIPT.find((e) => e.view === 'periSide').t,
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  exploded: SCRIPT.find((e) => e.display === 'exploded').t,
  thermal: SCRIPT.find((e) => e.display === 'thermal').t,
  metisStart: t0('metis'),
  fail: at('metis', 0),
  stuck: at('metis', 9 * DAY),
  reopen: at('metis', 88 * DAY),
  venusStart: t0('venus'),
  ca: at('venus', 0),
  polesStart: t0('poles'),
  v4: at('poles', 1835),
  v5: at('poles', 2509),
  v7: at('poles', 3408),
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
