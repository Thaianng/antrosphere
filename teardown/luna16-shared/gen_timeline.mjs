// Writes the Luna 16 film's timeline.json (path in argv[2]) from film.js and mission.js, so the score and the review
// sheets read the film's own times.
import fs from 'node:fs';
import {CAPTIONS, DURATION, SCRIPT, tauOf} from './film.js';
import {CHUTE, T} from './mission.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
const at = (k, c) => +(t0(k) + tauOf(k, c)).toFixed(2);
const events = {
  desc: t0('desc'),
  brake: at('desc', T.brake),
  cut1: at('desc', T.cut1),
  relight: at('desc', T.relight),
  mainOff: at('desc', T.mainOff),
  vernOff: at('desc', T.vernOff),
  td: at('desc', T.td),
  drillStart: t0('drill'),
  lamps: at('drill', T.lamps),
  swing0: at('drill', T.swing0),
  drill0: at('drill', T.drill0),
  drill1: at('drill', T.drill1),
  back0: at('drill', T.back0),
  insert1: at('drill', T.insert1),
  shut: at('drill', T.shut),
  liftStart: t0('lift'),
  lift: at('lift', T.lift),
  burnEnd: at('lift', T.lift + T.burn),
  homeStart: t0('home'),
  capSep: at('home', T.capSep),
  entry: at('home', T.entry),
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
