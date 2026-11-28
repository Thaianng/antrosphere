// Writes a film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review sheets
// read the film's own times. Entry: voyagerN-shared/gen.mjs (imports the profile first). See README.md.
import fs from 'node:fs';
import {cursorEvents, DURATION, SCRIPT, SEQ} from './film.js';
import {DEPLOY, EVENTS, M_NOW, PM_H} from './mission.js';

const cruise0 = SCRIPT.find((e) => e.seq === 'cruise').t;
// film time at which the deploy clock passes hour h
const hToT = (h) => {
  let lo = 0;
  let hi = SEQ.deploy.dur;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ.deploy.m(mid) * 24 < h) lo = mid;
    else hi = mid;
  }
  return hi;
};
// film time at which the cruise clock passes day m
const tOfM = (m) => {
  let lo = 0;
  let hi = SEQ.cruise.dur;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ.cruise.m(mid) < m) lo = mid;
    else hi = mid;
  }
  return +(cruise0 + hi).toFixed(2);
};
const events = Object.fromEntries(EVENTS.filter((e) => e.key !== 'launch').map((e) => [e.key, tOfM(e.m)]));
events.now = tOfM(M_NOW - 0.5);
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events)))].sort((a, b) => a - b),
  clicks: [], // no pointer in the film, so no clicks
  sep: +hToT(DEPLOY[0][0]).toFixed(2),
  pm: [+hToT(PM_H.ign).toFixed(2), +hToT(PM_H.off).toFixed(2)],
  booms: DEPLOY.slice(1).map(([a]) => +hToT(a).toFixed(2)),
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
