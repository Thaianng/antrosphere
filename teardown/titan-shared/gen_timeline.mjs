// Writes titan-film/timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets read
// the film's own times. Entry: titan-shared/gen.mjs (imports the Voyager 2 profile first). See README.md.
import fs from 'node:fs';
import {cursorEvents, DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {EV} from './flight.js';
import {DEPLOY} from '../voyager-shared/mission.js';

const start = (seq) => SCRIPT.find((e) => e.seq === seq).t;
const tOf = (t) => {
  const seq = t < SEQ.escape.from ? 'ascent' : 'escape';
  return +(start(seq) + tauOf(seq, t)).toFixed(2);
};
const events = Object.fromEntries(Object.entries(EV).map(([k, t]) => [k, tOf(t)]));
// the solid motors light when the ascent clock leaves zero
events.ignition = tOf(0.3);
// each boom's motion in film seconds (the module drop is already pmSep)
const booms = DEPLOY.slice(1).map(([a, b]) => [tOf(a * 3600), tOf(b * 3600)]);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat([events.ignition, events.srmSep, events.s1Sep, events.cssSep, events.tcSep, events.mes1, events.meco1, events.mes2, events.scSep, events.pmIgn, events.pmSep]))].sort((a, b) => a - b),
  clicks: cursorEvents().map((e) => +e.t.toFixed(2)),
  burns: {
    srm: [events.ignition, events.srmSep],
    s1: [events.s1Ign, events.s1Off],
    s2: [events.s2Ign, events.s2Off],
    cen1: [events.mes1, events.meco1],
    cen2: [events.mes2, events.meco2],
    pm: [events.pmIgn, events.pmOff],
  },
  booms,
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
