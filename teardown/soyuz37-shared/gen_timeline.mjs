// Writes the Soyuz 37 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {EXPS, HOME} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  dockStart: t0('dock'),
  close: SCRIPT.find((e) => e.view === 'dockClose').t,
  contact: at('dock', 0),
  latched: at('dock', 20),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  section: SCRIPT.find((e) => e.part === 'sa').t,
  stayStart: t0('stay'),
  hatch: at('stay', EXPS[0].d0),
  globe: SCRIPT.find((e) => e.view === 'globe').t,
  kristall: SCRIPT.find((e) => e.view === 'stayKristall').t,
  homeStart: t0('home'),
  undock: at('home', 0),
  burn: at('home', HOME.burn),
  burnEnd: at('home', HOME.burn + HOME.burnLen),
  sep: at('home', HOME.sep),
  entry: at('home', HOME.entry),
  landed: at('home', HOME.dur),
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
