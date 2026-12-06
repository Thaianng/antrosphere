// Mars 3, 2 December 1971, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// The clock is UTC seconds of 2 Dec 1971 (the NSSDC chain [S]: separation 09:14, entry 13:47:00, touchdown 13:50:35,
// transmission 13:52:05; whether these are Mars-event or Earth-received times no source says [!]).
//  arrive(c): the descent vehicle (SA) leaves the orbiter at 09:14 [S]; the solid transfer motor fires 900 s later for
//    +120 m/s [S] (burn length MODEL 10 s); 150 s after the burn it turns cone-first [S] and spins up on two rim motors
//    [S]; the joint frame goes (moment MODEL). The distance to Mars is a radial hyperbola pinned to the entry speed
//    (5.8 km/s at the interface, v∞ derived) and the entry time: MODEL (the real path was not radial).
//  edl(c): from the interface (MODEL 110 km) at 5.8 km/s [S], 9 deg down (MODEL; "less than 10 deg" [S]), pinned to the
//    touchdown 13:50:35 [S]. A point mass on a round Mars,
//    the air one exponential (MODEL: 0.012 kg/m³ at the ground, 11.1 km scale height [FACTS §2]), the 3.2 m 120 deg cone
//    with Cd 1.5 (MODEL) and the 1,000 kg descent vehicle [S Perminov]. The design sequence [S Perminov]: despin when the
//    load reaches 2 g; the pilot chute (13 m²) under Mach 3.5; 2.1 s later the torus is cut and the main chute (140 m²)
//    comes out reefed (fully out 10 s after the pilot chute); disreefed at Mach 1; the cone off 1.5 s later; the
//    soft-landing motor at 30 m (16-30 m [S]) with a side rocket pulling the chute away; the station let go at 6.5 m/s
//    [S]. Reefing ratio, masses after the cone, the motor's deceleration: MODEL.
//  surf(s): seconds after touchdown [S Perminov / GK24]: 15 s the bag, 17 s the cover cut and thrown off, then the 4
//    petals right the sphere and the antennas spring up; ~1.5 min to deploy; 90 s transmission to the orbiter: ≈20 s of a
//    noise-like signal, then 77-78 lines of picture at 4 lines/s (≈19.5 s), then a near-zero signal, then nothing (the
//    whole recording ≥62 s [S GK24]).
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

// ------------------------------------------------------------ the clock [S NSSDC chain]
export const T = {
  sep: 9 * 3600 + 14 * 60, // 09:14 [S]
  entry: 13 * 3600 + 47 * 60, // 13:47:00 [S NSSDC]; replaced below by the integrated one (≈13:43, cf. ru.wikipedia 13:44 [S])
  td: 13 * 3600 + 50 * 60 + 35, // 13:50:35 [S]
};
T.motor = T.sep + 900; // [S]
T.motorEnd = T.motor + 10; // MODEL
T.turn = T.motorEnd + 150; // [S]
T.turnEnd = T.turn + 40; // MODEL
T.spin = T.turnEnd + 10; // MODEL
T.frame = T.sep + 20 * 60; // MODEL (FACTS: ~S + 20 min)
T.tx = T.td + 90; // 13:52:05 [S]
export const SITE = {lat: -45, lonE: 202}; // [S] Ptolemaeus
// the Sun at touchdown [S HZ]: 37.6 deg up at azimuth 278; subsolar latitude -21.0 deg, hour angle 57 deg [D] -> the
// subsolar point 21.0 S, 202 - 57 = 145 E
export const SUN_SUB = {lat: -21.0, lonE: 145};
export const EARTH_SKY = {el: 8.5, az: 242}; // [S HZ]

// ------------------------------------------------------------ the approach (MODEL radial hyperbola)
export const ENTRY = {h: 110e3, v: 5800, m: 1000, Cd: 1.5, A: Math.PI * 1.6 * 1.6};
const R_E = RM + ENTRY.h;
export const VINF = Math.sqrt(ENTRY.v * ENTRY.v - (2 * GM) / R_E);
const vOfR = (r) => Math.sqrt(VINF * VINF + (2 * GM) / r);
// time to fall from r to R_E, tabulated by r (log steps), integrated with the trapezoid rule
const APP = (() => {
  const rows = [[R_E, 0]];
  let r = R_E;
  let t = 0;
  while (t < 6 * 3600) {
    const r2 = r * 1.002;
    t += ((r2 - r) * (1 / vOfR(r) + 1 / vOfR(r2))) / 2;
    r = r2;
    rows.push([r, t]);
  }
  return rows;
})();
/** distance from Mars's centre (m) at clock c before entry */
export function rAt(c) {
  const tt = T.entry - c;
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

// ------------------------------------------------------------ the air (MODEL) and the chutes
export const AIR = {rho0: 0.012, H: 11100};
export const rho = (h) => AIR.rho0 * Math.exp(-Math.max(0, h) / AIR.H);
/** speed of sound: CO2, T from 230 K at the ground to 160 K at 40 km (MODEL for the warm dusty air) */
export const sound = (h) => Math.sqrt(1.29 * 191.8 * Math.max(160, 230 - 1.75e-3 * h));
export const CHUTE = {pilot: 0.6 * 13, main: 0.55 * 140, reef: 0.12, mAfter: 560, decel: 110, hMotor: 30, vRelease: 6.5}; // CdS m²; reef, masses, decel MODEL
const DT = 0.05;
export function integrate(gammaDeg, keep) {
  const rows = []; // [t, h, v, gamma, x, acc, phaseIdx]
  const ev = {};
  let r = R_E;
  let v = ENTRY.v;
  let g = -gammaDeg * D2R;
  let x = 0;
  let t = 0;
  let m = ENTRY.m;
  let accPrev = 0;
  let phase = 0;
  const CdA0 = ENTRY.Cd * ENTRY.A;
  while (t < 2000) {
    const h = r - RM;
    if (h <= 0) break;
    // events
    if (ev.despin === undefined && accPrev >= 2 * 9.80665) ev.despin = t;
    if (ev.pilot === undefined && ev.despin !== undefined && v < 3.5 * sound(h)) ev.pilot = t;
    if (ev.pilot !== undefined && ev.cut === undefined && t >= ev.pilot + 2.1) ev.cut = t;
    if (ev.pilot !== undefined && ev.mainOut === undefined && t >= ev.pilot + 10) ev.mainOut = t;
    if (ev.mainOut !== undefined && ev.disreef === undefined && v < sound(h)) ev.disreef = t;
    if (ev.disreef !== undefined && ev.cone === undefined && t >= ev.disreef + 1.5) ev.cone = t;
    if (ev.cone !== undefined && ev.motor === undefined && h <= CHUTE.hMotor) ev.motor = t;
    // drag area, mass, thrust
    let CdA = CdA0;
    if (ev.pilot !== undefined) CdA += CHUTE.pilot * clamp((t - ev.pilot) / 0.8, 0, 1);
    if (ev.cut !== undefined) {
      const reef = ev.disreef === undefined ? CHUTE.reef : CHUTE.reef + (1 - CHUTE.reef) * clamp((t - ev.disreef) / 1.5, 0, 1);
      CdA += CHUTE.main * reef * clamp((t - ev.cut) / Math.max(0.1, ev.pilot + 10 - ev.cut), 0, 1);
    }
    if (ev.cone !== undefined) {
      m = CHUTE.mAfter;
      CdA -= CdA0 * 0.85; // the station + parachute module alone: small (MODEL)
    }
    let thrust = 0;
    if (ev.motor !== undefined && ev.release === undefined) {
      thrust = CHUTE.decel;
      CdA = 0.6; // the chute pulled aside by its rocket
      if (v <= CHUTE.vRelease) ev.release = t;
    }
    if (ev.release !== undefined) {
      thrust = 0;
      CdA = 0.6;
    }
    const D = (0.5 * rho(h) * v * v * CdA) / m;
    const gr = GM / (r * r);
    phase = ev.release !== undefined ? 6 : ev.motor !== undefined ? 5 : ev.cone !== undefined ? 4 : ev.disreef !== undefined ? 3 : ev.cut !== undefined ? 2 : ev.pilot !== undefined ? 1 : 0;
    if (keep) rows.push([t, h, v, g, x, D + thrust, phase]);
    accPrev = D;
    const dv = -D - thrust - gr * Math.sin(g);
    const dg = v > 2 ? -(gr / v - v / r) * Math.cos(g) : 0;
    x += ((v * Math.cos(g) * RM) / r) * DT;
    r += v * Math.sin(g) * DT;
    v = Math.max(0.5, v + dv * DT);
    g += dg * DT;
    if (ev.motor !== undefined) g = -Math.PI / 2; // straight down at the end
    t += DT;
  }
  ev.td = t;
  return {rows, ev, vTd: v};
}
// the entry angle: "less than 10 deg" [S] -> 9 deg (MODEL); the air at the ground 0.012 kg/m³ (MODEL). [!] From 110 km at
// 9 deg no blunt 1,000 kg cone reaches the ground in NSSDC's "a little over 3 minutes": the path takes ≈7 min. The
// touchdown 13:50:35 [S] is kept and the interface time follows from the path (≈13:43, near ru.wikipedia's 13:44 [S]).
export const GAMMA = 9;
AIR.rho0 = 0.012;
const RUN = integrate(GAMMA, true);
T.entry = T.td - RUN.ev.td;
export const H_SEP = rAt(T.sep) - RM;
const ROWS = RUN.rows;
const N = ROWS.length;
export const V_TD = RUN.vTd;
/** events as clock times */
export const EV = Object.fromEntries(Object.entries(RUN.ev).map(([k, v]) => [k, T.entry + v]));
EV.entry = T.entry;
{
  let p = 0;
  for (let i = 1; i < N; i++) if (ROWS[i][6] === 0 && ROWS[i][5] > ROWS[p][5]) p = i;
  EV.peak = T.entry + ROWS[p][0];
}
export const PEAK_G = (() => {
  let m = 0;
  for (const r of ROWS) if (r[6] === 0) m = Math.max(m, r[5]);
  return m / 9.80665;
})();
export const X_LAND = ROWS[N - 1][4];
const rowAt = (c) => {
  const tt = c - T.entry;
  const i = clamp(Math.floor(tt / DT), 0, N - 2);
  const f = clamp((tt - ROWS[i][0]) / DT, 0, 1);
  return ROWS[i].map((a, k) => (k === 6 ? a : a + (ROWS[i + 1][k] - a) * f));
};
export const findH = (hh) => {
  for (let i = 0; i < N; i++) if (ROWS[i][1] <= hh) return T.entry + ROWS[i][0];
  return T.td;
};
const PH = ['entry', 'pilot', 'main', 'full', 'chute', 'motor', 'free'];

/** everything at clock c (before entry: the approach; after touchdown: on the ground) */
export function edlAt(c) {
  const ground = c >= EV.td;
  let h;
  let v;
  let gamma;
  let x;
  let acc = 0;
  let phase;
  if (c < T.entry) {
    const r = rAt(c);
    h = r - RM;
    v = vOfR(r);
    gamma = -GAMMA * D2R;
    x = 0;
    phase = 'coast';
  } else if (ground) {
    const r = ROWS[N - 1];
    [h, v, gamma, x] = [0, 0, r[3], r[4]];
    phase = 'td';
  } else {
    const r = rowAt(c);
    [, h, v, gamma, x, acc] = r;
    phase = PH[r[6]];
  }
  const after = (k) => (EV[k] !== undefined && c >= EV[k] ? c - EV[k] : -1);
  return {
    c,
    h: Math.max(0, h),
    v,
    gamma,
    x,
    toGo: X_LAND - x,
    accG: acc / 9.80665,
    mach: v / sound(Math.max(0, h)),
    heat: c > T.entry && c < (EV.pilot ?? 1e9) ? Math.sqrt(rho(h)) * Math.pow(v / 1000, 3.04) : 0,
    pilot: after('pilot'),
    cut: after('cut'),
    disreef: after('disreef'),
    cone: after('cone'),
    motor: after('motor'),
    release: after('release'),
    phase,
    ground,
  };
}
export const HEAT_MAX = (() => {
  let m = 0;
  for (let c = T.entry; c < EV.pilot; c += 0.5) m = Math.max(m, edlAt(c).heat);
  return m;
})();
/** the arrival: the vehicle's state at clock c between separation and entry */
export function arriveAt(c) {
  return {
    c,
    h: rAt(c) - RM,
    v: vOfR(rAt(c)),
    sepK: clamp((c - T.sep) / 4, 0, 1),
    sepDist: c > T.sep ? 0.4 * (c - T.sep) + (c > T.motor ? 0.5 * 12 * Math.min(c - T.motor, 10) ** 2 + 120 * Math.max(0, c - T.motorEnd) : 0) : 0, // m from the orbiter (0.4 m/s spring: MODEL)
    burn: c >= T.motor && c < T.motorEnd ? 1 : 0,
    turn: clamp((c - T.turn) / (T.turnEnd - T.turn), 0, 1),
    spin: c > T.spin ? Math.min(1, (c - T.spin) / 3) : 0,
    spinAngle: c > T.spin ? 0.5 * Math.PI * 2 * (c - T.spin) : 0, // 0.5 rev/s (MODEL)
    frameAway: c > T.frame ? c - T.frame : -1,
    phase: c < T.sep ? 'stack' : c < T.motor ? 'sep' : c < T.motorEnd ? 'burn' : c < T.turn ? 'drift' : c < T.spin ? 'turn' : c < T.frame ? 'spin' : 'coast',
  };
}

// ------------------------------------------------------------ on the ground [S Perminov, GK24]
export const SURF = {bag: 15, cover: 17, petals0: 18, petals1: 40, ant1: 44, mast: 60, sig0: 90, vid0: 110, vid1: 129.5, sig1: 152, lines: 78};
export function surfAt(s) {
  return {
    s,
    c: T.td + s,
    bag: clamp((s - SURF.bag) / 1.5, 0, 1),
    cover: s >= SURF.cover ? s - SURF.cover : -1,
    petals: clamp((s - SURF.petals0) / (SURF.petals1 - SURF.petals0), 0, 1),
    ant: clamp((s - SURF.petals1 + 6) / (SURF.ant1 - SURF.petals1 + 6), 0, 1),
    mast: clamp((s - SURF.mast) / 2, 0, 1),
    sig: s >= SURF.sig0 && s < SURF.sig1 ? (s < SURF.vid0 ? 'noise' : s < SURF.vid1 ? 'video' : 'low') : s >= SURF.sig1 ? 'dead' : 'none',
    lines: clamp((s - SURF.vid0) * 4, 0, SURF.lines),
    dust: s < 25 ? 1 : 0,
  };
}
