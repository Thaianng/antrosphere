// Writes the Mariner 4 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {DEP, ENC, MCC, PICS, PLAY} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  depStart: t0('dep'),
  deploy: at('dep', DEP.deploy),
  sunLock: at('dep', DEP.sun),
  mccStart: t0('mcc'),
  ign: at('mcc', 0),
  cut: at('mcc', MCC.burn),
  studio: SCRIPT.find((e) => e.view === 'hero').t,
  section: SCRIPT.find((e) => e.display === 'section').t,
  encStart: t0('enc'),
  gate: at('enc', ENC.gate),
  pics: PICS.slice(0, 22).map((p) => at('enc', p)),
  ca: at('enc', 0),
  occIn: at('enc', ENC.occIn),
  occOut: at('enc', ENC.occOut),
  playStart: t0('play'),
  pic1: at('play', PLAY.first),
  pic1Done: at('play', PLAY.first + PLAY.data),
  pic11: at('play', PLAY.first + 10 * PLAY.per),
  pic11Done: at('play', PLAY.first + 10 * PLAY.per + PLAY.data),
  card: at('play', 221),
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events).filter((v) => typeof v === 'number')))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
