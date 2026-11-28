// Writes saturnv-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const tOf = (t) => {
  const seq = t < SEQ.tli.from ? 'ascent' : 'tli';
  return +(start(seq) + tauOf(seq, t)).toFixed(2);
};
const events = Object.fromEntries(Object.entries(EV).filter(([, t]) => t > -9).map(([k, t]) => [k, tOf(t)]));
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat([events.ign5, events.liftoff, events.sicSep, events.ring, events.les, events.siiSep, events.sivbIgn, events.tli, events.csmSep, events.dock, events.lmExt]))].sort((a, b) => a - b),
  clicks: [],
  burns: {
    f1: [events.ign5, events.oeco],
    j2: [events.siiIgn, events.siiOff],
    s4a: [events.sivbIgn, events.sivbOff],
    s4b: [events.tli, events.tliOff],
  },
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
