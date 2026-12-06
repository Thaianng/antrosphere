// Writes falconheavy-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const at = (seq, t) => {
  const k = SEQ[seq];
  if (t < k.t(k.lo) - 1e-6 || t > k.t(k.dur) + 1e-6) return null;
  return +(start(seq) + tauOf(seq, t)).toFixed(2);
};
const L = (t) => at('launch', t);
const R = (t) => at('return', t);
const C = (t) => at('core', t);
const events = {
  teRetract: L(EV.teRetract),
  ignSide: L(EV.ignSide),
  ignCore: L(EV.ignCore),
  liftoff: L(EV.liftoff),
  sideSep: L(EV.sideSep),
  sideBB: L(EV.sideBB),
  bbCut: 35.4, // the cut to the core separation: the boostback goes on off screen
  meco: L(EV.meco),
  coreSep: L(EV.coreSep),
  s2ign: L(EV.s2ign),
  fairing: L(EV.fairing),
  sideEntry: R(EV.sideEntry),
  sideEntryCut: start('return') + 4.0, // the cut away before the 18 s burn ends
  sideLight: R(EV.sideLight),
  sideTouch: R(EV.sideTouch),
  coreEntry: C(EV.coreEntry),
  coreEntryCut: start('core') + 3.4,
  coreLight: C(EV.coreLight),
  coreImpact: C(EV.coreImpact),
  starman: start('roadster'),
  hero: SCRIPT.filter((e) => e.seq === 'return').pop().t,
};
for (const [k, v] of Object.entries(events)) if (v == null) throw new Error('event outside the film: ' + k);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(['ignSide', 'liftoff', 'sideSep', 'coreSep', 'fairing', 'sideLight', 'sideTouch', 'coreLight', 'coreImpact'].map((k) => events[k])))].sort((a, b) => a - b),
  clicks: SCRIPT.filter((e) => e.part).map((e) => e.t),
  burns: {
    ascent: [events.ignSide, events.sideSep - 0.6],
    boostback: [events.sideBB, events.bbCut],
    s2: [events.s2ign, events.fairing + 2.5],
    sideEntry: [events.sideEntry, events.sideEntryCut],
    sideLand: [events.sideLight, events.sideTouch],
    coreEntry: [events.coreEntry, events.coreEntryCut],
    coreLand: [events.coreLight, events.coreImpact],
  },
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
