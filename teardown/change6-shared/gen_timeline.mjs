// Writes the Chang'e 6 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {CHUTE, DESC, T} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const SC = (T.scoop1 - T.scoop0) / 8;
const events = {
  desc: t0('desc'),
  pdi: at('desc', T.pdi),
  pitch: at('desc', T.pdi + DESC.P.brake),
  hover: at('desc', T.pdi + DESC.P.hover0),
  cut: at('desc', T.pdi + DESC.P.cut),
  td: at('desc', T.td),
  workStart: t0('work'),
  drill0: at('work', T.drill0),
  drill1: at('work', T.drill1),
  scoops: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => at('work', T.scoop0 + (i + 0.38) * SC)),
  pours: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => at('work', T.scoop0 + (i + 0.85) * SC)),
  seal: at('work', T.seal),
  jinchan: at('work', T.jinchan),
  flag: at('work', T.flag),
  liftStart: t0('lift'),
  lift: at('lift', T.lift),
  dockStart: t0('dock'),
  dock: at('dock', T.dock),
  clawsShut: at('dock', T.dock + T.claws),
  strokes: [0, 1, 2, 3].map((k) => at('dock', T.moved - 360 + k * 90 + 1)),
  drop: at('dock', T.drop),
  homeStart: t0('home'),
  sep: at('home', T.sep),
  entry: at('home', T.entry),
  apex: at('home', T.entry + 400),
  entry2: at('home', T.entry + 700),
  drogue: at('home', CHUTE.drogue),
  main: at('home', CHUTE.main),
  land: at('home', T.land),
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
