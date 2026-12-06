// Viking 1 Lander, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// edl(s): seconds from separation S (08:32:16 UTC 20 Jul 1976 [D from CR]; touchdown S + 12,050 = 11:53:06 UTC [S]).
//   The hypersonic path is integrated at load: a point mass on a round Mars (R 3,389.8 km, g 3.72 [S NIER76]) with drag
//   and lift (L/D 0.18 [S TP1793]), density log-linear through the reconstructed ED08 table and the 2.7 km descent value
//   [S], from 243.8 km, 4.61 km/s, -16.99 deg [S CR]. One ballistic coefficient (54 kg/m², MODEL, fitted) carries it to
//   5.87 km at 226 m/s and -51 deg vs the mortar's 5.87 km / 233 m/s / -53.4 deg [S CR], and puts 44.1 km at 4.36 km/s
//   176 s after the interface vs ED08's 4.30 km/s at GCSC 11,687.5 [S]. Pinned to the mortar at S + 11,942 [S] the
//   interface falls at S + ≈11,519 (11:44:55 UTC [D]) and 44.1 km at S + ≈11,695 [D] - ED08's clock to 8 s. [!] CR's
//   table puts the 243.8 km "entry" at S + 10,973; no path from 243.8 km at -17 deg takes 714 s to reach 44 km, so that
//   entry time is not used (on screen the entry shows no clock time).
//   Then the chute: disk-gap-band D0 16.15 m, Cd 0.67 [S BLDT, CR], 980.8 kg until the aeroshell goes 7 s after the mortar
//   [S], then the lander 679.5 kg [S] + base cover and chute (60 kg, MODEL); the riser holds the capsule along the
//   airflow. Terminal descent from S + 12,004 at 1.459 km, 53 m/s [S]: the chute and base cover go 2 s later [S], idle
//   thrust (3 x 276 N [S]) while the lander tips into a gravity turn, then a constant-deceleration law (MODEL, the real
//   guidance was a velocity-altitude contour) to 2.5 m/s at 19 m [S], constant velocity to the ground at S + 12,050 [S].
// surf(s): seconds after touchdown: picture 1 starts at 25 s [S], camera 2, 60 deg of azimuth ending at footpad 3 [S];
//   ≈288 s long [D: 1,500 columns x 512 pixels x 6 bits at the 16 kbit/s relay rate, MODEL column count]; the meteorology
//   boom up by 7 min [S], picture 2 (300 deg survey) at 6 min 8 s [S].
export const RM = 3389.8e3; // the radius at touchdown [S NIER76]
export const GM = 4.282837e13;
export const G0 = 3.7189; // [S NIER76]
const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const pad = (n) => String(n).padStart(2, '0');
export const hms = (base, s) => {
  const x = ((Math.floor(base + s) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  const h = Math.floor(a / 3600);
  return h ? `${h}:${pad(Math.floor((a % 3600) / 60))}:${pad(a % 60)}` : `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
export const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

export const S0 = 8 * 3600 + 32 * 60 + 16; // separation, UTC seconds of 20 Jul 1976 [D]
export const EV = {mortar: 11942, shell: 11949, legs: 11956, ign: 12004, release: 12006, cv: 0, td: 12050};
export const SITE = {lat: 22.46, lonE: 360 - 48.01, leg1Az: 321.6, tilt: 3.0}; // [S CR]
// the Sun at touchdown: Ls ≈ 97 (MODEL from the date), declination 25.0 deg [D: asin(sin 25.19 · sin 97)]; local lander
// time 16:13 [S] -> hour angle 63.3 deg -> the subsolar point 25.0 N, 312.0 - 63.3 = 248.7 E [D]; at the site the Sun
// stands 32.5 deg up at azimuth 286 [D]
export const SUN_SUB = {lat: 25.0, lonE: 248.7};

// ------------------------------------------------------------ the Mars air (density only; ED08 table + NIER76)
const AH = [0, 2.7e3, 28.5e3, 30.3e3, 32.2e3, 34.7e3, 38.9e3, 44.1e3];
const AR = [0.0166, 0.0136, 1.24e-3, 9.94e-4, 8.0e-4, 6.1e-4, 4.18e-4, 2.15e-4].map(Math.log);
export function rho(h) {
  if (h >= AH[AH.length - 1]) return Math.exp(AR[AR.length - 1] - (h - AH[AH.length - 1]) / 8500);
  if (h <= 0) return Math.exp(AR[0]);
  let i = 0;
  while (h > AH[i + 1]) i++;
  return Math.exp(AR[i] + ((AR[i + 1] - AR[i]) * (h - AH[i])) / (AH[i + 1] - AH[i]));
}
/** speed of sound in Mars air (CO2, gamma 1.29, R 191.8): T from 241 K at the ground [S] with 3.7 K/km [S] to ~150 K */
export const sound = (h) => Math.sqrt(1.29 * 191.8 * Math.max(140, 241 - 3.7e-3 * h));

// ------------------------------------------------------------ the EDL, integrated once
export const ENTRY = {h: 243.8e3, v: 4610, gamma: -16.99, beta: 54, LD: 0.18, m: 980.8};
export const CHUTE = {CdS: 0.67 * 205.0, mBefore: 980.8, mAfter: 679.5 + 60};
export const TD = {thrMax: 3 * 2667, thrIdle: 3 * 276, m0: 679.5, mdot: 68.9 / 46, hCV: 19, vCV: 2.5};
const DT = 0.05;
function integrate() {
  const rows = []; // [t (s from interface), h, v, gamma (rad), x downrange (m), accel (m/s², drag+lift magnitude), phase]
  let r = RM + ENTRY.h;
  let v = ENTRY.v;
  let g = ENTRY.gamma * D2R;
  let x = 0;
  let t = 0;
  // 1. hypersonic -> mortar at 5.87 km
  while (r - RM > 5870) {
    const h = r - RM;
    const D = (0.5 * rho(h) * v * v) / ENTRY.beta;
    const gr = GM / (r * r);
    rows.push([t, h, v, g, x, D * Math.hypot(1, ENTRY.LD), 0]);
    const dv = -D - gr * Math.sin(g);
    const dg = (ENTRY.LD * D) / v - (gr / v - v / r) * Math.cos(g);
    x += ((v * Math.cos(g) * RM) / r) * DT;
    r += v * Math.sin(g) * DT;
    v += dv * DT;
    g += dg * DT;
    t += DT;
  }
  const tMortar = t;
  // 2. the chute (inflation < 2 s [S]: area ramps in over 1.5 s, MODEL), aeroshell off 7 s later
  const capCdA = ENTRY.m / ENTRY.beta;
  let s = 0;
  while (s < EV.ign - EV.mortar) {
    const h = r - RM;
    const m = s < EV.shell - EV.mortar ? CHUTE.mBefore : CHUTE.mAfter;
    const infl = clamp(s / 1.5, 0, 1);
    const CdA = CHUTE.CdS * infl * infl + (s < EV.shell - EV.mortar ? capCdA : 1.2);
    const D = (0.5 * rho(h) * v * v * CdA) / m;
    const gr = GM / (r * r);
    rows.push([t, h, v, g, x, D, 1]);
    const dv = -D - gr * Math.sin(g);
    const dg = -(gr / v - v / r) * Math.cos(g);
    x += v * Math.cos(g) * DT;
    r += v * Math.sin(g) * DT;
    v += dv * DT;
    g += dg * DT;
    t += DT;
    s += DT;
  }
  return {rows, tMortar, hIgn: r - RM, vIgn: v, gIgn: g, xIgn: x, tIgn: t};
}
const RUN = integrate();
// 3. terminal descent: find the idle time that lands at S + 12,050 [S]
function descend(tIdle, store) {
  let h = RUN.hIgn;
  let vx = RUN.vIgn * Math.cos(RUN.gIgn);
  let vy = RUN.vIgn * Math.sin(RUN.gIgn);
  let m = TD.m0;
  let x = RUN.xIgn;
  let s = 0;
  let cv = -1;
  while (h > 0 && s < 200) {
    const v = Math.hypot(vx, vy);
    let F;
    let phase = 2;
    if (s < tIdle) F = TD.thrIdle;
    else if (h > TD.hCV) {
      // constant deceleration along the velocity to reach vCV at hCV (gravity turn: thrust against the velocity)
      const sinG = -vy / Math.max(v, 1e-3);
      const dist = (h - TD.hCV) / Math.max(sinG, 0.2);
      const a = (v * v - TD.vCV * TD.vCV) / (2 * Math.max(dist, 1));
      F = clamp(m * (a + G0 * sinG), TD.thrIdle, TD.thrMax);
      phase = 3;
    } else {
      if (cv < 0) cv = s;
      F = m * G0; // hold the speed
      vx *= 0.9;
      vy = -TD.vCV;
      phase = 4;
    }
    if (store) store.push([RUN.tIgn + s, h, v, Math.atan2(vy, vx), x, F / m, phase, F / TD.thrMax]);
    const ax = (-F / m) * (vx / Math.max(v, 1e-3));
    const ay = (-F / m) * (vy / Math.max(v, 1e-3)) - G0;
    if (phase !== 4) {
      vx += ax * DT;
      vy += ay * DT;
    }
    x += vx * DT;
    h += vy * DT;
    m -= ((TD.mdot * F) / (TD.thrMax * 0.5)) * DT * 0.5;
    s += DT;
  }
  return {s, cv, m};
}
let lo = 0;
let hi = 40;
for (let i = 0; i < 40; i++) {
  const mid = (lo + hi) / 2;
  if (descend(mid).s < EV.td - EV.ign) hi = mid; // idling longer reaches the ground sooner
  else lo = mid;
}
export const TD_IDLE = (lo + hi) / 2;
{
  const st = [];
  const r = descend(TD_IDLE, st);
  for (const row of st) RUN.rows.push(row);
  EV.cv = EV.ign + r.cv;
  TD.mLand = r.m;
}
// the clock: S = mortar time - integrated time-to-mortar
export const T_ENTRY = EV.mortar - RUN.tMortar; // S + ≈11,519
EV.entry = T_ENTRY;
const ROWS = RUN.rows;
const N = ROWS.length;
let peak = 0;
for (let i = 1; i < N; i++) if (ROWS[i][6] === 0 && ROWS[i][5] > ROWS[peak][5]) peak = i;
EV.peak = T_ENTRY + ROWS[peak][0];
export const PEAK_G = ROWS[peak][5] / 9.80665;
export const X_LAND = ROWS[N - 1][4];
const findH = (hh) => {
  for (let i = 0; i < N; i++) if (ROWS[i][1] <= hh) return T_ENTRY + ROWS[i][0];
  return EV.td;
};
EV.h44 = findH(44.1e3);
EV.h28 = findH(28.5e3);

/** everything at S + s */
export function edlAt(s) {
  const tt = s - T_ENTRY;
  let row;
  if (tt <= 0) {
    // before the interface: coasting in on the conic (straight-line extrapolation is enough for the shots)
    const r0 = ROWS[0];
    row = [tt, r0[1] - r0[2] * Math.sin(r0[3]) * -tt * -1, r0[2], r0[3], r0[4] + r0[2] * Math.cos(r0[3]) * tt, 0, -1];
    row[1] = r0[1] + r0[2] * Math.sin(r0[3]) * tt;
  } else {
    const i = clamp(Math.floor(tt / DT), 0, N - 2);
    const f = clamp((tt - ROWS[i][0]) / DT, 0, 1);
    row = ROWS[i].map((a, k) => (k === 6 ? a : a + (ROWS[i + 1][k] - a) * f));
    if (s >= EV.td) row = [...ROWS[N - 1]];
  }
  const [, h, v, gamma, x, acc, phase] = row;
  const ground = s >= EV.td;
  const hh = ground ? 0 : Math.max(0, h);
  const mortar = s >= EV.mortar;
  const out = {
    s,
    utc: S0 + s,
    h: hh,
    v: ground ? 0 : v,
    gamma,
    x,
    toGo: X_LAND - x,
    accG: ground ? 0 : acc / 9.80665,
    mach: (ground ? 0 : v) / sound(hh),
    heat: s > T_ENTRY && !mortar ? Math.pow(rho(hh), 0.5) * Math.pow(v / 1000, 3.04) : 0, // stagnation heating ∝ √ρ v³ (Sutton-Graves shape)
    chute: mortar && s < EV.release + 1 ? clamp((s - EV.mortar) / 1.6, 0, 1) : 0,
    chuteAway: Math.max(0, s - EV.release),
    shellAway: Math.max(0, s - EV.shell),
    legs: clamp((s - EV.legs) / 1.2, 0, 1),
    engines: s >= EV.ign && s < EV.td ? (s < EV.ign + TD_IDLE ? TD.thrIdle / TD.thrMax : row[7] ?? 0.5) : 0,
    phase: ground ? 'td' : s < T_ENTRY ? 'coast' : !mortar ? 'entry' : s < EV.shell ? 'chute' : s < EV.ign ? 'chute2' : s < EV.release ? 'ign' : s < EV.cv ? 'descent' : 'cv',
    ground,
  };
  return out;
}
// the heating's peak, for the gauge's scale
export const HEAT_MAX = (() => {
  let m = 0;
  for (let s = T_ENTRY; s < EV.mortar; s += 1) m = Math.max(m, edlAt(s).heat);
  return m;
})();

// ------------------------------------------------------------ surf: after touchdown
export const PIC1 = {start: 25, dur: 288, az0: -60, az1: 0, el0: -40, el1: -60};
export const PIC2 = {start: 368};
export const METEO = {start: 300, dur: 6}; // up "by 7 min" [S]; the moment MODEL
export function surfAt(s) {
  return {
    s,
    utc: S0 + EV.td + s,
    pic1: clamp((s - PIC1.start) / PIC1.dur, 0, 1),
    pic1On: s >= PIC1.start && s < PIC1.start + PIC1.dur,
    meteo: clamp((s - METEO.start) / METEO.dur, 0, 1),
    hga: clamp((s - 120) / 20, 0, 1), // the HGA's pyro deploy after landing [S], moment MODEL
    dust: Math.max(0, 1 - s / 25),
  };
}
