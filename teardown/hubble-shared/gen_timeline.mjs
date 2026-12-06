// Writes the Hubble film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {FLAW, LIGHT, SLEW} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  orbitStart: t0('orbit'),
  aft: SCRIPT.find((e) => e.view === 'orbitAft').t,
  lightStart: t0('light'),
  aperture: at('light', 0),
  primary: at('light', LIGHT.t1),
  secondary: at('light', LIGHT.t2),
  focus: at('light', LIGHT.t3),
  flawStart: t0('flaw'),
  first: at('flaw', FLAW.first),
  fix: at('flaw', FLAW.sm1),
  sunStart: t0('sun'),
  door35: at('sun', SLEW.t35),
  shut: at('sun', SLEW.tShut),
  stop: at('sun', SLEW.dur - 1),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
