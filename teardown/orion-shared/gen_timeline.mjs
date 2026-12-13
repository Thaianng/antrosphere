// Writes the Orion film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {T} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  launch: t0('launch'),
  saj: at('launch', T.saj),
  las: at('launch', T.las),
  meco: at('launch', T.meco),
  coreSep: at('launch', T.coreSep),
  tliStart: t0('tli'),
  wings: at('tli', T.wings),
  tli: at('tli', T.tli),
  tliEnd: at('tli', T.tli + T.tliDur),
  oSep: at('tli', T.oSep),
  moonStart: t0('moon'),
  opf: at('moon', T.opf),
  opfEnd: at('moon', T.opf + T.opfDur),
  ca: at('moon', T.ca),
  maxd: at('moon', T.maxd),
  homeStart: t0('home'),
  sep: at('home', T.sep),
  ei: at('home', T.ei),
  peak1: at('home', T.ei + 105),
  apex: at('home', T.ei + 400),
  peak2: at('home', T.ei + 715),
  fbc: at('home', T.fbc),
  drogue: at('home', T.drogue),
  main: at('home', T.main),
  splash: at('home', T.splash),
  bags: at('home', T.splash + 60),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
};
const flat = Object.values(events).flat(2);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(flat))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
