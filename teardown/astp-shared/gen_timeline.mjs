// Writes the Apollo-Soyuz film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {DOCK, ECL} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  dockStart: t0('dock'),
  close: SCRIPT.find((e) => e.view === 'dockClose').t,
  contact: at('dock', 0),
  retract: at('dock', DOCK.retract0),
  retracted: at('dock', DOCK.retract1),
  hooks: at('dock', DOCK.hooks0),
  hard: at('dock', DOCK.hooks1),
  transferStart: t0('transfer'),
  hatch1: at('transfer', 0.2),
  probe: at('transfer', 1.1),
  hatch2: at('transfer', 2.6),
  n2: at('transfer', 3.0),
  equal: at('transfer', 4.0),
  hatch3: at('transfer', 5.0),
  eclipseStart: t0('eclipse'),
  undock: at('eclipse', 0),
  burn1: at('eclipse', 15),
  burn2: at('eclipse', 30),
  window: SCRIPT.find((e) => e.view === 'window').t,
  ecEnd: at('eclipse', ECL.end),
  redock: SCRIPT.find((e) => e.view === 'redock').t,
  dock2: at('eclipse', ECL.dock2),
  hooks2: at('eclipse', ECL.dock2 + 36),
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
