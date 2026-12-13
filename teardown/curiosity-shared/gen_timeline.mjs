// Writes the Curiosity film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {CRASH, DRILL, E, EI, LASER} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  csSep: at('arrive', E.csSep),
  cbm: at('arrive', E.cbm),
  entryStart: t0('entry'),
  entry: at('entry', EI),
  peak: at('entry', E.peak),
  bank1: at('entry', E.bank[1]),
  bank2: at('entry', E.bank[2]),
  sufr: at('entry', E.sufr),
  chuteStart: t0('chute'),
  mortar: at('chute', E.mortar),
  chute: at('chute', E.chute),
  hs: at('chute', E.hs),
  powerStart: t0('power'),
  bss: at('power', E.bss),
  light: at('power', E.light),
  craneStart: t0('crane'),
  rsep: at('crane', E.rsep),
  bridle: at('crane', E.bridle),
  td: at('crane', E.td),
  cut: at('crane', E.cut),
  pitch: at('crane', E.pitch),
  burnEnd: at('crane', E.burnEnd),
  crash: at('crane', CRASH.t),
  drillStart: t0('drill'),
  drill0: at('drill', DRILL.drill0),
  drill1: at('drill', DRILL.drill1),
  laserStart: t0('laser'),
  shots0: at('laser', LASER.shots0),
  shots1: at('laser', LASER.shots1),
  studio: t0('tour'),
  card: DURATION - 4.6,
};
// the 6 entry balance masses (2 s apart) and the 30 laser shots, at their screen times
const ebms = [0, 1, 2, 3, 4, 5].map((k) => at('entry', E.sufr + 2 * k));
const shots = Array.from({length: LASER.n}, (_, k) => at('laser', LASER.shots0 + (k * (LASER.shots1 - LASER.shots0)) / LASER.n));
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part).map((e) => e.t),
  ebms,
  shots,
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(events));
