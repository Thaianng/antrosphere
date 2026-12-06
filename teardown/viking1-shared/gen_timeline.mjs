// Writes the Viking 1 Lander film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {EV, PIC1, METEO, TD_IDLE} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  entryStart: t0('entry'),
  peak: at('entry', EV.peak),
  chuteStart: t0('chute'),
  mortar: at('chute', EV.mortar),
  shell: at('chute', EV.shell),
  legs: at('chute', EV.legs),
  landStart: t0('land'),
  ign: at('land', EV.ign),
  release: at('land', EV.release),
  high: at('land', EV.ign + TD_IDLE),
  cv: at('land', EV.cv),
  td: at('land', EV.td),
  surfStart: t0('surf'),
  pic1: at('surf', PIC1.start),
  pic1Done: at('surf', PIC1.start + PIC1.dur - 0.5),
  meteo: at('surf', METEO.start),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  card: DURATION - 4.6,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events).filter((v) => typeof v === 'number')))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
