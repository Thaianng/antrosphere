// Writes the Cassini film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, tauOf} from './film.js';
import {HUY, SOI} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  ring: at('soi', SOI.ring),
  coverOpen: at('soi', SOI.coverOpen[0]),
  ignite: at('soi', SOI.burn0),
  capture: at('soi', SOI.capture),
  cutoff: at('soi', SOI.burn1),
  coverClose: at('soi', SOI.coverClose[0]),
  release: at('huy', HUY.sep),
  cut: at('huy', -330),
  entryPeak: at('huy', -150),
  pilot: at('huy', 0),
  main: at('huy', HUY.main),
  shield: at('huy', HUY.shield),
  swap: at('huy', HUY.swap),
  lamp: at('huy', 8745),
  land: at('huy', HUY.land),
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  burn: [events.ignite, events.cutoff],
  entry: [at('huy', -300), events.pilot],
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
