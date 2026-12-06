// Writes the Viking 1 Orbiter film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the
// review sheets read the film's own times.
import fs from 'node:fs';
import {CHRYSE, DURATION, SCRIPT, tauOf} from './film.js';
import {ENTRY, T} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  moiStart: t0('moi'),
  moiIgn: at('moi', T.moiIgn),
  moiEnd: at('moi', T.moiEnd),
  orbitStart: t0('orbit'),
  mot1: at('orbit', T.mot1),
  mot1End: at('orbit', T.mot1End),
  chryseStart: t0('chryse'),
  frame0: at('chryse', CHRYSE.f0),
  frame1: at('chryse', CHRYSE.f0 + CHRYSE.frames * CHRYSE.cad),
  sepStart: t0('sep'),
  sep: at('sep', T.sep),
  relayStart: t0('relay'),
  entry: at('relay', ENTRY.c),
  td: at('relay', T.td),
  faceStart: t0('face'),
  face: at('face', T.face),
  phobosStart: t0('phobos'),
  phobos: at('phobos', 0),
  studio: t0('tour'),
  card: DURATION - 4.6,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(events));
