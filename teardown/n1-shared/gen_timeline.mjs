// Writes the N1 film's timeline.json (path in argv[2]) from film.js and flight.js, so the score and the review sheets
// read the film's own times: the roar level (engines lit, quieter with height, silent in the studio) sampled at 20 Hz,
// a click for every engine KORD or a failure shuts, the bursts, the escape tower, the cuts between flights.
import fs from 'node:fs';
import {DURATION, SCRIPT, SEQ, seqAt} from './film.js';
import {stateAt, T_BOOM, T_SAS} from './flight.js';

const FLS = ['7L', '3L', '5L', '6L'];
const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
/** film time at which flight clock c is first shown in seq k (null if never) */
const at = (k, c) => {
  const S = SEQ[k];
  for (let tau = 0; tau <= S.dur; tau += 0.002) if (S.t(tau) >= c) return +(t0(k) + tau).toFixed(3);
  return null;
};
const level = [];
const clicks = [];
let prev = null;
for (let i = 0; i <= DURATION * 20; i++) {
  const t = i / 20;
  const {seq, tau} = seqAt(t);
  if (!FLS.includes(seq)) {
    level.push(0);
    prev = null;
    continue;
  }
  const x = stateAt(SEQ[seq].fl, SEQ[seq].t(tau));
  const burn = x.engines.reduce((a, e) => a + e.k, 0) / 30;
  const far = 1 - 0.6 * Math.min(1, Math.max(0, x.h / 8000));
  level.push(+(burn * far).toFixed(3));
  prev = null;
}
// KORD/failure clicks: scan each flight's shown clock finely
for (const k of FLS) {
  const S = SEQ[k];
  let last = null;
  for (let tau = 0; tau <= S.dur; tau += 0.005) {
    const x = stateAt(S.fl, S.t(tau));
    const s = x.engines.map((e) => e.s !== 'ok');
    if (last && x.t > -0.5) for (let n = 0; n < 30; n++) if (s[n] && !last[n]) clicks.push([+(t0(k) + tau).toFixed(3), x.engines[n].s]);
    last = s;
  }
}
const events = {};
for (const k of FLS) {
  events[`${k}start`] = t0(k);
  events[`${k}end`] = +(t0(k) + SEQ[k].dur).toFixed(3);
  events[`${k}lift`] = at(k, 0);
  events[`${k}ign`] = at(k, -3);
  if (T_BOOM[k] !== null) events[`${k}boom`] = at(k, T_BOOM[k]);
  if (T_SAS[k] !== null) events[`${k}sas`] = at(k, T_SAS[k]);
}
events['7Lpump4'] = at('7L', 106.93);
events['7Linner'] = at('7L', 94.5);
events['3LallOff'] = at('3L', 68.7);
events.lk = t0('lk');
events.studio = SCRIPT.find((e) => e.part).t;
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t))].sort((a, b) => a - b),
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  clicks,
  level,
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify({...tl, level: `${level.length} samples`}));
