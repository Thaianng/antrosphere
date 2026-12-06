// Writes starship-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const inSeq = (seq, t) => {
  const k = SEQ[seq];
  return t >= k.from && t <= k.t(k.dur);
};
const tOf = (t) => {
  for (const seq of ['launch', 'catch', 'ship']) {
    if (!inSeq(seq, t)) continue;
    // the launch sequence holds at T−12 through the studio tour: count from the end of the hold
    if (seq === 'launch' && t <= -12) return null;
    return +(start(seq) + tauOf(seq, t)).toFixed(2);
  }
  return null;
};
const events = Object.fromEntries(Object.entries(EV).map(([k, t]) => [k, tOf(t)]).filter(([, v]) => v !== null));
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(['ign', 'liftoff', 'hot', 'bb', 'land', 'catch', 'flip', 'splash', 'boom'].map((k) => events[k]).filter((v) => v != null)))].sort((a, b) => a - b),
  clicks: SCRIPT.filter((e) => e.part).map((e) => e.t),
  burns: {
    ascent: [events.ign, events.meco],
    ship: [events.hot, start('catch')],
    bb: [events.bb, events.bbOff],
    land: [events.land, events.catch],
    flip: [events.flip, events.splash],
  },
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
