// Writes the Gemini film's timeline.json (path in argv[2]) from film.js and flight.js, so the score reads the film's
// own times: the roar level of stage I and stage II (quieter with height) sampled at 20 Hz, the 12/12 ignition and
// the 1.2 s shutdown, lift-off, fire in the hole, SECO, the spacecraft off, and the rendezvous marks.
import fs from 'node:fs';
import {DURATION, missionAt, SCRIPT, SEQ, seqAt} from './film.js';
import {P, RDV} from './flight.js';

const t0 = (k) => SCRIPT.find((e) => e.seq === k).t;
/** film time at which clock c is first shown in seq k (null if never) */
const at = (k, c) => {
  const S = SEQ[k];
  for (let tau = 0; tau <= S.dur; tau += 0.002) if (S.t(tau) >= c) return +(t0(k) + tau).toFixed(3);
  return null;
};
const level = [];
const level2 = [];
for (let i = 0; i <= DURATION * 20; i++) {
  const t = i / 20;
  const {seq, tau} = seqAt(t);
  if (seq !== 'abort' && seq !== 'launch') {
    level.push(0);
    level2.push(0);
    continue;
  }
  const m = missionAt(seq === 'launch' ? 'climb' : seq, SEQ[seq].t(tau));
  const far = 1 - 0.75 * Math.min(1, Math.max(0, m.f.h / 20000));
  level.push(+(m.f.k1 * far).toFixed(3));
  level2.push(+((m.f.k2 ?? 0) * 0.35).toFixed(3));
}
const events = {
  studio: SCRIPT.find((e) => e.part).t,
  exploded: SCRIPT.find((e) => e.display === 'exploded').t,
  abort: t0('abort'),
  abortIgn: at('abort', 0),
  abortCut: at('abort', 1.2),
  launch: t0('launch'),
  ign: at('launch', -3),
  lift: at('launch', 0),
  fih: at('launch', P.beco - 0.6),
  staging: at('launch', P.beco),
  seco: at('launch', P.seco),
  sep: at('launch', P.tSep),
  rdv: t0('rdv'),
  sunrise: at('rdv', RDV.sunrise),
  brake: at('rdv', RDV.s0),
  stop: at('rdv', RDV.sStop),
  close: at('rdv', RDV.sClose),
};
const tl = {
  duration: DURATION,
  beats: [...new Set(SCRIPT.map((e) => e.t))].sort((a, b) => a - b),
  parts: SCRIPT.filter((e) => e.part || e.display).map((e) => e.t),
  cuts: SCRIPT.filter((e) => e.view).map((e) => e.t),
  level,
  level2,
  events,
};
fs.writeFileSync(process.argv[2], JSON.stringify(tl));
console.log(JSON.stringify({...tl, level: `${level.length} samples`, level2: '…'}));
