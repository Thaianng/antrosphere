// Writes dragon-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV, EVR} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const at = (seq, t) => {
  const k = SEQ[seq];
  if (t < k.t(k.lo) - 1e-6 || t > k.t(k.dur) + 1e-6) return null;
  return +(start(seq) + tauOf(seq, t)).toFixed(2);
};
const view = (v) => SCRIPT.find((e) => e.view === v).t;
const L = (t) => at('launch', t);
const K = (t) => at('dock', t);
const R = (t) => at('return', t);
const S = (t) => at('splash', t);
const events = {
  arm: view('arm'),
  ign: L(EV.ign),
  liftoff: L(EV.liftoff),
  climbEnd: view('staging'),
  meco: L(EV.meco),
  sep: L(EV.sep),
  s2ign: L(EV.s2ign),
  dragonSep: L(EV.dragonSep),
  noseOpen: L(EV.noseOpen),
  dock: start('dock'),
  contact: K(EV.contact),
  hard: K(EV.hard),
  docked: view('docked'),
  ret: start('return'),
  trunk: R(EV.trunk),
  deorbit: R(EV.deorbit),
  deorbitCut: view('noseClose'),
  noseClose: R(EV.noseClose),
  plasma: view('plasma'),
  plasmaEnd: view('drogues'),
  drogue: R(EVR.drogue),
  main: R(EVR.main),
  splash: S(EV.splash),
  lift: view('lift'),
  nest: view('nest'),
};
for (const [k, v] of Object.entries(events)) if (v == null) throw new Error('event outside the film: ' + k);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(['liftoff', 'sep', 'dragonSep', 'contact', 'hard', 'deorbit', 'drogue', 'main', 'splash'].map((k) => events[k])))].sort((a, b) => a - b),
  clicks: SCRIPT.filter((e) => e.part).map((e) => e.t),
  burns: {ascent: [events.ign, events.climbEnd], s2: [events.s2ign, events.dragonSep - 0.01], deorbit: [events.deorbit, events.deorbitCut]},
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
