// Writes the Mir film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf, ZONE_AT} from './film.js';
import {PORTS, yearOf} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const vt = (v) => SCRIPT.find((e) => e.view === v).t;
// every docking (a module's arrival) and every Lyappa swing, in film seconds
const docks = [];
const swings = [];
for (const [m, plan] of Object.entries(PORTS))
  for (const e of plan.steps) {
    if (e.kind === 'arrive') docks.push({m, t: at('build', e.t1)});
    if (e.kind === 'swing' || e.kind === 'unswing') swings.push({m, t: at('build', e.t0), end: at('build', e.t1)});
  }
docks.sort((a, b) => a.t - b.t);
swings.sort((a, b) => a.t - b.t);
const events = {
  orbitStart: t0('orbit'),
  side: vt('orbitSide'),
  buildStart: t0('build'),
  dockingModule: at('build', yearOf(1995, 11, 15, 6, 27)),
  plan: vt('plan'),
  sectionOn: SCRIPT.filter((e) => e.display === 'section')[0].t,
  sectionOff: SCRIPT.filter((e) => e.display === 'section')[1].t,
  walk: vt('walk'),
  wardroom: at('tour', ZONE_AT.wardroom),
  post: at('tour', ZONE_AT.post),
  node: at('tour', ZONE_AT.node),
  crashStart: t0('crash'),
  close: vt('crashClose'),
  impact: at('crash', 0),
  scrape: at('crash', 2.5),
  after: vt('crashAfter'),
  hatch: at('crash', 1200),
  ext: vt('ext'),
  card: 82.4,
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t).concat(Object.values(events), docks.map((d) => d.t), swings.map((s) => s.t)))].sort((a, b) => a - b),
  clicks: [],
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  captions: CAPTIONS.map((c) => c[0]),
  docks,
  swings,
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify(tl));
