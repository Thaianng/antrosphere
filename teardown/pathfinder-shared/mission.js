// Mars Pathfinder, 4 July 1997, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// The clock is UTC seconds of 4 Jul 1997 at Mars (SCET; Earth heard everything 10 min 35 s later [S]).
//  arrive(c): the cruise stage leaves ~30 min before entry [S] at ~8,500 km [S]; the distance in between is a radial
//    hyperbola pinned to the entry speed (MODEL: the real path was not radial, so the on-screen 8,500 km is the sourced one).
//  edl(c): the flown NewSTEP reconstruction (FACTS §3.2) from the interface (16:51:50.5, 129 km areodetic, 7.48 km/s,
//    −13.65°) to mortar fire (EI+169.9 s, Mach 1.70); altitude above the site = areodetic + 4.35 km [D]. Under the chute
//    the speed decays to the flown ~63 m/s terminal (time constant fitted so the chute phase meets 98 m at RAD fire:
//    MODEL); the RAD burn takes 61 m/s to ~0 between 98 m and 21.5 m in 2.1 s (shape MODEL, ends [S]); then free fall
//    from 21.5 m (impact 12.6 m/s vertical, 14 m/s with drift [S/D]).
//  bounce(c): first rebound 15.7 m [S] → restitution 0.86, then 0.92 [D §3.3]; 15+ bounces, rolling to a stop ~2 min
//    after impact [S]; the horizontal speed and the distance (~0.5 km, "possibly ~1 km" [S]) MODEL.
//  surf(s): seconds after impact: bags deflate and retract, petals open (done 18:24 UTC, 87 min after landing [S]), the
//    Sun from the local true solar time (LTST 02:59 at landing [D]) at 19.13° N with declination +15.1° [D]; sunrise
//    05:39 LTST; sol 2 the rover stands up and drives down the rear ramp at 05:37–05:40 UTC 6 Jul [S]; sol 3 APXS on
//    Barnacle Bill [S].
export const RM = 3389.5e3;
export const GM = 4.2828e13;
export const G0 = 3.71;
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad = (n) => String(n).padStart(2, '0');
export const hms = (c) => {
  const x = ((Math.floor(c) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
export const hm = (c) => hms(c).slice(0, 5);
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  const h = Math.floor(a / 3600);
  return h ? `${h}:${pad(Math.floor((a % 3600) / 60))}:${pad(a % 60)}` : `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
export const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

// ------------------------------------------------------------ the clock [S NS]
export const EI = 16 * 3600 + 51 * 60 + 50.48;
export const E = {
  csSep: EI - 1800, // ~30 min before entry [S]
  peak: EI + 76.2,
  mortar: EI + 169.9,
  chute: EI + 171.2,
  hs: EI + 191.1,
  lander: EI + 210.0,
  radar: EI + 277,
  bags: EI + 293.4,
  rad: EI + 297.7,
  cut: EI + 299.8,
};
export const FALL = Math.sqrt((2 * 21.5) / G0); // 3.40 s
E.impact = E.cut + FALL;
E.rest = E.impact + 120; // rolled ~2 min [S]
export const BRIDLE = 20; // m [S]
export const SITE = {lat: 19.13, lonE: -33.22}; // [S]
export const HEAD_AZ = 253; // the entry azimuth, retrograde [S]
export const LAND_UTC = '16:56:55';

// ------------------------------------------------------------ approach (MODEL radial hyperbola)
export const ENTRY = {h: 129e3 + 4.35e3, v: 7479};
const R_E = RM + ENTRY.h;
export const VINF = Math.sqrt(7264 ** 2 - (2 * GM) / R_E);
const vOfR = (r) => Math.sqrt(VINF * VINF + (2 * GM) / r);
const APP = (() => {
  const rows = [[R_E, 0]];
  let r = R_E;
  let t = 0;
  while (t < 4000) {
    const r2 = r * 1.002;
    t += ((r2 - r) * (1 / vOfR(r) + 1 / vOfR(r2))) / 2;
    r = r2;
    rows.push([r, t]);
  }
  return rows;
})();
export function rAt(c) {
  const tt = EI - c;
  if (tt <= 0) return R_E;
  let lo = 0;
  let hi = APP.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (APP[m][1] < tt) lo = m;
    else hi = m;
  }
  const [r0, t0] = APP[lo];
  const [r1, t1] = APP[hi];
  return r0 + ((r1 - r0) * (tt - t0)) / (t1 - t0);
}
export function arriveAt(c) {
  const h = rAt(c) - RM;
  return {
    c,
    h,
    v: vOfR(rAt(c)),
    sep: c >= E.csSep ? c - E.csSep : -1,
    spin: ((c - E.csSep) * 2 * Math.PI * 2) / 60, // 2 rpm [S]
    phase: c < E.csSep ? 'cruise' : c < E.csSep + 30 ? 'sep' : 'coast',
  };
}

// ------------------------------------------------------------ entry: the flown table (FACTS §3.2) [S]
// [EI+ s, Mach, q Pa, v m/s, h areodetic km, γ deg]
const ENT = [
  [0, 0, 0, 7479, 129.0, -13.65],
  [30, 0, 60, 7440, 95.0, -12.4], // between EI and Mach 30: MODEL (exponential q, γ shallowing)
  [50, 0, 1200, 7100, 62.0, -10.2],
  [66.87, 30, 6984, 6347, 36.8, -7.98],
  [74.75, 25, 9496, 5291, 30.6, -7.55],
  [76.2, 23.8, 9608, 5066, 29.6, -7.5],
  [80.93, 20, 9156, 4347, 26.7, -7.38],
  [88.76, 15, 7625, 3283, 22.9, -7.36],
  [99.75, 10, 5048, 2194, 19.0, -7.81],
  [121.36, 5, 2112, 1116, 13.9, -10.37],
  [169.9, 1.7, 576, 374, 5.3, -26.5],
];
const lerpRow = (u) => {
  let i = 0;
  while (i < ENT.length - 2 && u > ENT[i + 1][0]) i++;
  const a = ENT[i];
  const b = ENT[i + 1];
  const f = clamp((u - a[0]) / (b[0] - a[0]), 0, 1);
  // altitude and speed: log-linear (smooth enough between the flown points)
  const L = (k) => (a[k] > 0 && b[k] > 0 ? Math.exp(Math.log(a[k]) + (Math.log(b[k]) - Math.log(a[k])) * f) : a[k] + (b[k] - a[k]) * f);
  return {v: L(3), hA: L(4) * 1000, q: a[2] + (b[2] - a[2]) * f, gamma: a[5] + (b[5] - a[5]) * f};
};
const SITE_DH = 4.35e3; // the site lies 4.35 km below the reference ellipsoid [D]
const CDA_M = (1.7 * 5.51) / 585.3; // CD·A/m of the entry vehicle [S/D]
// under the chute: v(t) = VT + (374 − VT)·exp(−(t − mortar)/TAU), h = 98 m at RAD fire
const VT = 63;
const H_M = ENT[ENT.length - 1][4] * 1000 + SITE_DH; // 9,650 m above the site at mortar fire
const TAU = (H_M - 98 - VT * (E.rad - E.mortar)) / (374 - VT); // ≈4.8 s
const vChute = (c) => VT + (374 - VT) * Math.exp(-(c - E.mortar) / TAU);
const hChute = (c) => 98 + VT * (E.rad - c) + (374 - VT) * TAU * (Math.exp(-(c - E.mortar) / TAU) - Math.exp(-(E.rad - E.mortar) / TAU));
// the RAD burn: v = 61·(1 − (τ/2.1)^p), p so the drop is 98 − 21.5 m
const RAD_T = E.cut - E.rad;
const RAD_P = (() => {
  const drop = 98 - 21.5;
  const k = drop / (61 * RAD_T); // = p/(p+1)
  return k / (1 - k);
})();
const vRad = (tau) => 61 * (1 - Math.pow(clamp(tau / RAD_T, 0, 1), RAD_P));
const hRad = (tau) => 98 - 61 * (tau - (RAD_T * Math.pow(clamp(tau / RAD_T, 0, 1), RAD_P + 1)) / (RAD_P + 1));
export const PEAK_G = (9608 * CDA_M) / 9.80665;
export const V_IMPACT = Math.hypot(G0 * FALL, 6);
export const HEAT_MAX = Math.sqrt(1e-4) * Math.pow(5.3, 3.04); // normaliser for the glow (MODEL)

/** the descending vehicle at clock c (EI ≤ c ≤ impact): h above the site (m), v (m/s), gamma (rad), accG */
export function edlAt(c) {
  const u = c - EI;
  const after = (t) => (c >= t ? c - t : -1);
  let h;
  let v;
  let gamma;
  let accG = 0;
  let mach;
  let q = 0;
  let phase;
  if (c < E.mortar) {
    const r = lerpRow(u);
    h = r.hA + SITE_DH;
    v = r.v;
    gamma = r.gamma * D2R;
    q = r.q;
    accG = (q * CDA_M) / 9.80665;
    mach = v / 225;
    phase = c < E.peak - 25 ? 'entry' : c < E.peak + 25 ? 'peak' : 'decel';
  } else if (c < E.rad) {
    h = hChute(c);
    v = vChute(c);
    gamma = -Math.PI / 2 + (Math.PI / 2 - 26.5 * D2R) * Math.exp(-(c - E.mortar) / 6);
    // snatch 6.5 g over ~1.25 s [S], then the deceleration of the decaying speed
    const snatch = c >= E.chute - 0.5 ? 6.5 * Math.exp(-(((c - E.chute) / 0.6) ** 2)) : 0;
    accG = Math.max(snatch, ((374 - VT) * Math.exp(-(c - E.mortar) / TAU)) / TAU / 9.80665 + 0.378);
    mach = v / 230;
    phase = c < E.hs ? 'chute' : c < E.lander ? 'shield' : c < E.bags ? 'bridle' : 'bags';
  } else if (c < E.cut) {
    const tau = c - E.rad;
    h = hRad(tau);
    v = vRad(tau);
    gamma = -Math.PI / 2;
    accG = (61 * RAD_P * Math.pow(clamp(tau / RAD_T, 1e-4, 1), RAD_P - 1)) / RAD_T / 9.80665 + 0.378;
    mach = v / 235;
    phase = 'rad';
  } else {
    const tau = Math.min(c, E.impact) - E.cut;
    h = Math.max(0, 21.5 - 0.5 * G0 * tau * tau);
    v = G0 * tau;
    gamma = -Math.PI / 2;
    accG = 0;
    mach = v / 240;
    phase = c < E.impact ? 'fall' : 'impact';
  }
  return {
    c,
    h,
    v,
    gamma,
    accG,
    mach,
    q,
    heat: c > EI && c < E.mortar ? Math.sqrt(Math.max(1e-12, 0.02 * Math.exp(-(h - SITE_DH) / 11100))) * Math.pow(v / 1000, 3.04) : 0,
    mortar: after(E.mortar),
    chute: after(E.chute),
    hs: after(E.hs),
    lander: after(E.lander),
    bags: after(E.bags),
    rad: after(E.rad),
    cut: after(E.cut),
    phase,
    toGo: E.impact - c,
  };
}
export const HEAT_PEAK = (() => {
  let m = 0;
  for (let c = EI; c < E.mortar; c += 0.5) m = Math.max(m, edlAt(c).heat);
  return m;
})();
/** the bridle paid out (m) after the lander's release [S 20 m]; pays out in ~3 s (MODEL) */
export const bridleAt = (c) => (c < E.lander ? 0 : BRIDLE * Math.min(1, ((c - E.lander) / 3) ** 0.7));

// ------------------------------------------------------------ the bounces (MODEL fitted to FACTS §3.3)
export const BALL_R = 2.3; // bagged lander, contact radius (MODEL)
const BOUNCE = (() => {
  const list = [];
  let t = E.impact;
  let vz = 11.0; // rebound after the first impact: 12.6 m/s × 0.86
  for (let n = 0; n < 16 && t < E.rest; n++) {
    const T = (2 * vz) / G0;
    list.push([t, T, vz]);
    t += T;
    vz *= 0.92;
  }
  return {list, end: t};
})();
export const BOUNCES = BOUNCE.list.length;
export const BOUNCE_LIST = BOUNCE.list;
export const BOUNCE_END = BOUNCE.end;
const VH0 = 7.5; // horizontal m/s after impact (MODEL), decaying
const VH_TAU = 60;
export const ROLL_DIST = VH0 * VH_TAU * (1 - Math.exp(-(E.rest - E.impact) / VH_TAU));
/** the ball after impact: height of its centre's lowest point above the ground (m), distance travelled (m), state */
export function bounceAt(c) {
  if (c < E.impact) return {y: edlAt(c).h, x: 0, vy: -edlAt(c).v, n: 0, rolling: false, rest: false};
  const tt = Math.min(c, E.rest) - E.impact;
  const x = VH0 * VH_TAU * (1 - Math.exp(-tt / VH_TAU));
  let y = 0;
  let vy = 0;
  let n = 0;
  for (const [t0, T, vz] of BOUNCE.list) {
    if (c >= t0 && c < t0 + T) {
      const s = c - t0;
      y = vz * s - 0.5 * G0 * s * s;
      vy = vz - G0 * s;
      break;
    }
    if (c >= t0 + T) n++;
  }
  return {y: Math.max(0, y), x, vy, n, rolling: c >= BOUNCE.end, rest: c >= E.rest, vh: VH0 * Math.exp(-tt / VH_TAU)};
}
export const FIRST_APEX = 11.0 ** 2 / (2 * G0); // 16.3 m

// ------------------------------------------------------------ on the ground: s = seconds after impact
const LAND_C = 16 * 3600 + 56 * 60 + 55; // official landing time [S]
export const SOL = 88775.244;
export const LTST0 = 2 + 59 / 60; // at landing [D]
export const DEC = 15.1; // solar declination [D]
export const SURF = {
  deflate0: 30, // bags vent (MODEL)
  deflate1: 600,
  retract0: 600,
  retract1: 4200, // retraction 0.5–1.5 h [S]
  petals0: 4380,
  petals1: 4380 + 757, // 113.6° at 9°/min = 12.6 min [D]
  open: 18 * 3600 + 24 * 60 - LAND_C, // 18:24 UTC [S]
  imp: 0, // IMP mast up: set below (MODEL: after sunrise)
};
SURF.sunrise = ((((5 + 39 / 60 - LTST0 + 24) % 24) * SOL) / 24); // ≈ 2.66 h·(SOL/24)
SURF.imp0 = SURF.sunrise + 1800;
SURF.imp1 = SURF.imp0 + 300;
// sol 2: rover stands up and drives off, 6 Jul 05:37–05:40 UTC [S]
SURF.rover0 = 86400 + 12 * 3600 + 40 * 60 + 5; // 05:37:00 6 Jul − 16:56:55 4 Jul
SURF.stand0 = SURF.rover0 - 2400; // stood up 18 → 30 cm before the drive (MODEL timing)
SURF.stand1 = SURF.stand0 + 600;
SURF.ramp0 = SURF.rover0 - 6000; // rear ramp unrolled earlier on sol 2 (MODEL)
SURF.ramp1 = SURF.ramp0 + 600;
SURF.drive1 = SURF.rover0 + 180; // off the ramp at 05:40 [S]
SURF.apxs0 = SURF.drive1 + 1800; // first APXS on the soil, sol 2 [S]
SURF.apxs1 = SURF.apxs0 + 120;
SURF.end = SURF.apxs1 + 600;
export const ltstAt = (s) => (((LTST0 + (s * 24) / SOL) % 24) + 24) % 24;
/** the Sun at the site: elevation and azimuth (deg from north) at s after landing */
export function sunAt(s) {
  const lt = ltstAt(s);
  const H = (lt - 12) * 15 * D2R;
  const la = SITE.lat * D2R;
  const de = DEC * D2R;
  const sinEl = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H);
  const el = Math.asin(clamp(sinEl, -1, 1));
  const az = Math.atan2(-Math.sin(H), Math.tan(de) * Math.cos(la) - Math.sin(la) * Math.cos(H));
  return {el: el / D2R, az: ((az / D2R) + 360) % 360, lt};
}
/** the rover along its path: metres from its stowed place along the petal (−x local), on the ramp, then the ground */
export const ROVER_PATH = {deck: 0.5 - 0.0, ramp: 0.25 / Math.sin(20 * D2R), ground: 0.6};
export function surfAt(s) {
  const k = (a, b) => clamp((s - a) / (b - a), 0, 1);
  const deflate = k(SURF.deflate0, SURF.deflate1);
  const retract = k(SURF.retract0, SURF.retract1);
  const sun = sunAt(s);
  const drive = k(SURF.rover0, SURF.drive1);
  const total = ROVER_PATH.deck + ROVER_PATH.ramp + ROVER_PATH.ground;
  return {
    s,
    c: LAND_C + s,
    bags: s < SURF.deflate0 ? 1 : 1 - 0.35 * deflate - 0.65 * retract, // 1 full → 0 retracted
    petals: k(SURF.petals0, SURF.petals1),
    imp: k(SURF.imp0, SURF.imp1),
    hga: k(SURF.imp0 + 400, SURF.imp1 + 400),
    asi: k(SURF.imp0 + 800, SURF.imp1 + 800),
    ramp: k(SURF.ramp0, SURF.ramp1),
    stand: k(SURF.stand0, SURF.stand1),
    roverS: drive * total, // m along the path
    apxs: k(SURF.apxs0, SURF.apxs1),
    sun,
    sol: 1 + Math.floor((LTST0 + (s * 24) / SOL) / 24),
    lt: sun.lt,
  };
}
