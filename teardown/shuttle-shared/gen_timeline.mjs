// Writes shuttle-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, seqOfT, tauOf} from './film.js';
import {EV} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const tOf = (t) => {
  const seq = seqOfT(t);
  return +(start(seq) + tauOf(seq, t)).toFixed(2);
};
const inFilm = (t) => {
  const seq = seqOfT(t);
  return t >= SEQ[seq].t(0) && t <= SEQ[seq].t(SEQ[seq].dur);
};
const events = Object.fromEntries(Object.entries(EV).filter(([, t]) => t > -9 && inFilm(t)).map(([k, t]) => [k, tOf(t)]));
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(['ssme', 'liftoff', 'srbSep', 'meco', 'etSep', 'dock', 'deorbit', 'td', 'chute'].map((k) => events[k]).filter((x) => x !== undefined)))].sort((a, b) => a - b),
  clicks: [],
  burns: {ssme: [events.ssme, events.meco], srb: [events.srb, events.srbSep], oms: [events.deorbit, tOf(EV.deorbit + 150)]},
  seqs: Object.fromEntries(Object.keys(SEQ).map((k) => [k, [start(k), start(k) + SEQ[k].dur]])),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
