// Writes the Freedom 7 film's timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {DURATION, SCRIPT, tauOf} from './film.js';
import {MARKS, P, stateAt} from './flight.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  ignite: at('fire', -3),
  lift: at('fire', 0.0001),
  arc: t0('arc'),
  maxq: at('arc', MARKS.maxq.t),
  cutoff: at('arc', P.cut),
  tower: at('arc', P.tTower + 0.05),
  sep: at('arc', P.tSep),
  turn: at('arc', P.tTurn),
  home: t0('home'),
  retro1: at('home', P.tRetro),
  retro2: at('home', P.tRetro + 5),
  retro3: at('home', P.tRetro + 10),
  retroEnd: at('home', P.tRetro + P.retroDur),
  pack: at('home', P.tPack),
  gmax: at('home', MARKS.gmax.t),
  drogue: at('home', stateAt(0).tDrogue),
  main: at('home', P.tMain),
  splash: at('home', P.tSplash),
  end: DURATION,
};
const parts = SCRIPT.filter((e) => e.part).map((e) => e.t);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].filter((x) => x < DURATION).sort((a, b) => a - b),
  clicks: [],
  parts,
  section: SCRIPT.filter((e) => e.display === 'section').map((e) => e.t),
  exploded: SCRIPT.filter((e) => e.display === 'exploded').map((e) => e.t),
  burn: [events.ignite, events.cutoff],
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
