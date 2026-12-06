// Writes falcon9-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV} from './flight.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const inSeq = (seq, t) => {
  const k = SEQ[seq];
  return t >= k.t(k.lo) && t <= k.t(k.dur);
};
const tOf = (t) => {
  for (const seq of ['launch', 'descent']) {
    if (!inSeq(seq, t)) continue;
    return +(start(seq) + tauOf(seq, t)).toFixed(2);
  }
  return null;
};
const events = Object.fromEntries(Object.entries(EV).map(([k, t]) => [k, tOf(t)]).filter(([, v]) => v !== null));
// the strongback shot plays T−4:36 → T−4:08 between 18.61 and 21.4 s of the film
events.teRetract = +(18.61 + ((EV.teRetract - (EV.teRetract - 6)) / 28) * 2.79).toFixed(2);
// the Octagrabber drives out 3.6 s into the deck sequence and clamps at 7.2 s; the parafoil vignette
events.ogOut = +(start('deck') + 3.6).toFixed(2);
events.ogClamp = +(start('deck') + 7.2).toFixed(2);
events.foil = start('fairing');
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(['ign', 'liftoff', 'meco', 'sep', 's2ign', 'fairing', 'entry', 'land', 'legs', 'touch', 'ogClamp'].map((k) => events[k]).filter((v) => v != null)))].sort((a, b) => a - b),
  clicks: SCRIPT.filter((e) => e.part).map((e) => e.t),
  burns: {
    ascent: [events.ign, events.meco],
    entry: [events.entry, events.entryOff],
    land: [events.land, events.touch],
  },
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
