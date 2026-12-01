// Writes the Magellan film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {END, VOI} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  voiStart: t0('voi'),
  los: at('voi', VOI.los),
  ign: at('voi', 0),
  cut: at('voi', 84),
  aos: at('voi', VOI.aos),
  burn: SCRIPT.find((e) => e.view === 'voiBurn').t,
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  srm: SCRIPT.find((e) => e.part === 'srm').t,
  section: SCRIPT.find((e) => e.display === 'section').t,
  mapStart: t0('map'),
  globe: SCRIPT.find((e) => e.view === 'globe').t,
  c1: at('map', 243),
  c2: at('map', 486),
  c3: at('map', 729),
  aeroStart: t0('aero'),
  aeroIn: at('aero', 0),
  aeroEnd: at('aero', 70),
  endStart: t0('end'),
  dive: at('end', 0),
  lastSignal: at('end', END.los / 3600),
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
