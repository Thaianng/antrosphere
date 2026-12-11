// Writes the ISS film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, MOD_AT, SCRIPT, tauOf} from './film.js';
import {EDGES} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  orbitStart: t0('orbit'),
  side: SCRIPT.find((e) => e.view === 'orbitSide').t,
  nightView: SCRIPT.find((e) => e.view === 'orbitNight').t,
  sunset: at('orbit', EDGES.set),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  section: SCRIPT.find((e) => e.display === 'section').t,
  tourStart: t0('tour'),
  zarya: at('tour', MOD_AT.zarya),
  unity: at('tour', MOD_AT.unity),
  destiny: at('tour', MOD_AT.destiny),
  harmony: at('tour', MOD_AT.harmony),
  kibo: at('tour', MOD_AT.kibo),
  cupolaStart: t0('cupola'),
  cupolaOut: SCRIPT.find((e) => e.view === 'cupolaOut').t,
  vn: at('cupola', 0),
  ext: SCRIPT.find((e) => e.view === 'cupolaExt').t,
  card: 82.4,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
