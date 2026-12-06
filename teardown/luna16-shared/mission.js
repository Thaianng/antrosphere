// Luna 16, the numbers (luna16-shared/FACTS.md). Clock: seconds after launch, 12/09/1970 13:25:52 UT.
//  - the descent, 20/09: the braking burn from 13.28 km at 05:12 UT [S] for ~270 s [S] down to 2.45 km [S]; 43 s of free
//    fall [E] to 600 m (≈78 m/s [D]); the throttled main engine to 20 m [S]; the verniers to 2 m [S]; a free drop to
//    touchdown at ≈3.5 m/s [D], 05:17:36 (published "05:18"). Kinematics: the horizontal 1,695 m/s [D] killed at a
//    constant rate (MODEL), the altitude a smooth curve between the sourced points (MODEL), the attitude from the
//    acceleration needed (thrust along a - g) [D from the MODEL kinematics];
//  - the site at night: the Sun 22.5 deg below the western horizon, the Earth 40.8 deg up in the WSW, 28 % lit [D: JPL
//    Horizons], so the ground is lit only by earthshine and the drill lamps;
//  - the drill: 06:03 UT [S], 7 min [S], 35 cm [S]; the swing out, the withdrawal, the transfer to the capsule and the
//    hatch closing (times unknown: MODEL);
//  - the ascent, 21/09 07:43:21 UT [S]: one burn of ~53 s [S] straight up to 2.708 km/s [S]; the thrust curve MODEL
//    (constant thrust on a falling mass, scaled to the sourced cut-off speed);
//  - the return, 24/09: the capsule off at 01:50 UT [S], the entry at 05:10 UT, 10.95 km/s [S]; a ballistic entry
//    integrated at load (sphere, 35 kg, Ø 0.50 m [S]; angle MODEL), the drogue at 14.5 km and the main at 11 km [S], the
//    main chute's sink rate fitted so it lands at 05:26 UT [S]; landing ≈47.27 N 68.46 E [D: 80 km SE of Dzhezkazgan].
const D2R = Math.PI / 180;
export const RM = 1737400;
export const RE = 6378137;
const GM_M = 4902.8e9;
const GL = GM_M / (RM * RM); // 1.624 m/s^2
export const T0 = Date.UTC(1970, 8, 12, 13, 25, 52) / 1000;
const at = (d, h, m, s) => Date.UTC(1970, 8, d, h, m, s) / 1000 - T0;
const BRAKE = 270;
const FALL = 43;
// the final braking: 600 m at 77.7 m/s down to 20 m at 2.25 m/s [D]
const V600 = 8 + GL * FALL;
const V20 = 2.25;
const A_FIN = (V600 * V600 - V20 * V20) / (2 * 580);
const T_FIN = (V600 - V20) / A_FIN;
const T_VERN = 18 / 2.4;
const V_TD = Math.sqrt(2.4 * 2.4 + 2 * GL * 2);
const T_DROP = (V_TD - 2.4) / GL;
export const T = {
  brake: at(20, 5, 12, 0), // [S] (minute)
  cut1: 0,
  relight: 0,
  mainOff: 0,
  vernOff: 0,
  td: 0,
  lamps: at(20, 5, 58, 0), // MODEL: the lamps for the drill area [S existence]
  swing0: at(20, 6, 0, 0), // MODEL
  drill0: at(20, 6, 3, 0), // [S]
  drill1: at(20, 6, 10, 0), // + 7 min [S]
  pull1: at(20, 6, 11, 0), // MODEL: the string out of the ground
  back0: at(20, 6, 12, 0), // MODEL: the boom swings up and over
  back1: at(20, 6, 15, 0),
  insert1: at(20, 6, 16, 30), // MODEL: the string in the capsule's container
  shut: at(20, 6, 18, 30), // MODEL: the container sealed, the hatch shut
  lift: at(21, 7, 43, 21), // [S]
  burn: 53, // s [S]
  capSep: at(24, 1, 50, 0), // [S]
  entry: at(24, 5, 10, 0), // [S] 120 km interface (MODEL height)
  land: at(24, 5, 26, 0), // [S]
};
T.cut1 = T.brake + BRAKE;
T.relight = T.cut1 + FALL;
T.mainOff = T.relight + T_FIN;
T.vernOff = T.mainOff + T_VERN;
T.td = T.vernOff + T_DROP;
export const SITE = {lat: -0.5137, lon: 56.3638};
export const LAND = {lat: 47.27, lon: 68.46};
export const V_CUT = 2708;
export const V_ENTRY = 10950;
export const ENTRY_H = 120e3;
export const DRILL = {depth: 0.35, mm: 350};
export const HEADING = 161; // the track over the site (deg from north): MODEL (the 71 deg orbit, descending)

// ------------------------------------------------------------ directions in the site frame (x west, y up, z north)
export const dirAzEl = (A, e, out = [0, 0, 0]) => {
  out[0] = -Math.sin(A * D2R) * Math.cos(e * D2R);
  out[1] = Math.sin(e * D2R);
  out[2] = Math.cos(A * D2R) * Math.cos(e * D2R);
  return out;
};
// JPL Horizons [D] at touchdown and at lift-off
const SKY0 = {t: at(20, 5, 18, 0), sun: [269.0, -22.5], earth: [261.4, 40.8]};
const SKY1 = {t: at(21, 7, 43, 0), sun: [269.0, -35.9], earth: [261.7, 40.9]};
export function skyAt(t) {
  const k = (t - SKY0.t) / (SKY1.t - SKY0.t);
  const L = (a, b) => a + (b - a) * k;
  return {sun: dirAzEl(SKY0.sun[0], L(SKY0.sun[1], SKY1.sun[1])), earth: dirAzEl(L(SKY0.earth[0], SKY1.earth[0]), L(SKY0.earth[1], SKY1.earth[1])), earthR: Math.asin(RE / L(379.7e6, 386.5e6))};
}

// ------------------------------------------------------------ the Sun and the Moon from the Earth (Almanac low precision)
const jd = (t) => (T0 + t) / 86400 + 2440587.5;
const eqOf = (lam, bet, eps) => [Math.cos(bet) * Math.cos(lam), Math.cos(eps) * Math.cos(bet) * Math.sin(lam) - Math.sin(eps) * Math.sin(bet), Math.sin(eps) * Math.cos(bet) * Math.sin(lam) + Math.cos(eps) * Math.sin(bet)];
export function sunEci(t) {
  const d = jd(t) - 2451545.0;
  const L = ((280.46 + 0.9856474 * d) % 360) * D2R;
  const g = ((357.528 + 0.9856003 * d) % 360) * D2R;
  const lam = L + 1.915 * D2R * Math.sin(g) + 0.02 * D2R * Math.sin(2 * g);
  return eqOf(lam, 0, (23.439 - 4e-7 * d) * D2R);
}
export function moonEci(t) {
  const d = jd(t) - 2451545.0;
  const Tc = d / 36525;
  const s = (a, b) => Math.sin((a + b * Tc) * D2R);
  const lam = (218.32 + 481267.881 * Tc + 6.29 * s(135.0, 477198.87) - 1.27 * s(259.3, -413335.36) + 0.66 * s(235.7, 890534.22) + 0.21 * s(269.9, 954397.74) - 0.19 * s(357.5, 35999.05) - 0.11 * s(186.5, 966404.03)) * D2R;
  const bet = (5.13 * s(93.3, 483202.02) + 0.28 * s(228.2, 960400.89) - 0.28 * s(318.3, 6003.15) - 0.17 * s(217.6, -407332.21)) * D2R;
  return eqOf(lam, bet, (23.439 - 4e-7 * d) * D2R);
}
export const gmst = (t) => (((280.46061837 + 360.98564736629 * (jd(t) - 2451545.0)) % 360) + 360) % 360;
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
export function subsolar(t) {
  const s = sunEci(t);
  return {lat: Math.asin(s[2]) / D2R, lon: wrap(Math.atan2(s[1], s[0]) / D2R - gmst(t))};
}
// the site frame -> the Earth's body frame (x to 0 lon, z north) at t: TRIAD on the Earth and Sun directions, which
// are known in both frames (site: Horizons; inertial: the Almanac), then the Earth's turn (GMST). For the disc's map.
const v3 = {
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]);
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
};
const triad = (a, b) => {
  const t1 = v3.norm(a);
  const t2 = v3.norm(v3.cross(a, b));
  return [t1, t2, v3.cross(t1, t2)];
};
/** row-major 3x3: body = M * site */
export function earthBodyFromSite(t) {
  const sky = skyAt(t);
  const m = moonEci(t);
  const Ei = [-m[0], -m[1], -m[2]];
  const Si = sunEci(t);
  const [a1, a2, a3] = triad(sky.earth, sky.sun);
  const [b1, b2, b3] = triad(Ei, Si);
  // R (eci <- site) = B * A^T
  const R = [0, 1, 2].map((i) => [0, 1, 2].map((j) => b1[i] * a1[j] + b2[i] * a2[j] + b3[i] * a3[j]));
  const g = gmst(t) * D2R;
  const c = Math.cos(g);
  const s = Math.sin(g);
  const J = [0, 1, 2];
  return [...J.map((j) => c * R[0][j] + s * R[1][j]), ...J.map((j) => -s * R[0][j] + c * R[1][j]), ...J.map((j) => R[2][j])];
}
/** the angle Earth-Moon-Sun from the Almanac (deg): a check on the Horizons pair (63.3 deg at touchdown) */
export const checkAngle = (t) => Math.acos(v3.dot(v3.norm(moonEci(t).map((x) => -x)), sunEci(t))) / D2R;

// ------------------------------------------------------------ the descent (seconds from the start of the braking burn)
const H0 = 13280;
const H1 = 2450;
const VH0 = 1695;
const DEC = VH0 / BRAKE;
export const RANGE = (VH0 * BRAKE) / 2; // 228.8 km from burn start to the site [D]
const herm = (s) => {
  const h = H0 * (1 - 3 * s * s + 2 * s * s * s) + H1 * (3 * s * s - 2 * s * s * s) + -8 * BRAKE * (s * s * s - s * s);
  const dh = (H0 * (-6 * s + 6 * s * s) + H1 * (6 * s - 6 * s * s) + -8 * BRAKE * (3 * s * s - 2 * s)) / BRAKE;
  const ddh = (H0 * (-6 + 12 * s) + H1 * (6 - 12 * s) + -8 * BRAKE * (6 * s - 2)) / (BRAKE * BRAKE);
  return [h, dh, ddh];
};
/** {h, vv (up +), vh, x (m still to go), engine: 'main'|'vern'|'off', thrustAcc, pitch (rad from vertical, + = top back)} */
export function descentAt(t) {
  const tau = t - T.brake;
  if (tau < 0) return {h: H0 + 0, vv: 0, vh: VH0, x: RANGE + VH0 * -tau, engine: 'off', acc: 0, pitch: Math.PI / 2 * 0.94, phase: 0};
  if (tau < BRAKE) {
    const s = tau / BRAKE;
    const [h, vv, ah] = herm(s);
    const vh = VH0 - DEC * tau;
    const gEff = GL - (vh * vh) / (RM + h);
    const up = ah + gEff;
    return {h, vv, vh, x: RANGE - (VH0 * tau - (DEC * tau * tau) / 2), engine: 'main', acc: Math.hypot(DEC, up), pitch: Math.atan2(DEC, up), phase: 1};
  }
  const p0 = Math.atan2(DEC, herm(1)[2] + GL);
  if (tau < BRAKE + FALL) {
    const u = tau - BRAKE;
    const h = H1 - 8 * u - (GL * u * u) / 2;
    // the turn to vertical for the restart (MODEL: over the first 20 s)
    const k = Math.min(1, u / 20);
    return {h, vv: -8 - GL * u, vh: 0, x: 0, engine: 'off', acc: 0, pitch: p0 * (1 - k * k * (3 - 2 * k)), phase: 2};
  }
  const u2 = tau - BRAKE - FALL;
  if (u2 < T_FIN) {
    const v = V600 - A_FIN * u2;
    return {h: 600 - (V600 * u2 - (A_FIN * u2 * u2) / 2), vv: -v, vh: 0, x: 0, engine: 'main', acc: A_FIN + GL, pitch: 0, phase: 3};
  }
  const u3 = u2 - T_FIN;
  if (u3 < T_VERN) {
    const v = V20 + (2.4 - V20) * (u3 / T_VERN);
    return {h: Math.max(2, 20 - (V20 * u3 + ((2.4 - V20) * u3 * u3) / (2 * T_VERN))), vv: -v, vh: 0, x: 0, engine: 'vern', acc: GL, pitch: 0, phase: 4};
  }
  const u4 = u3 - T_VERN;
  if (u4 < T_DROP) return {h: Math.max(0, 2 - 2.4 * u4 - (GL * u4 * u4) / 2), vv: -(2.4 + GL * u4), vh: 0, x: 0, engine: 'off', acc: 0, pitch: 0, phase: 5};
  return {h: 0, vv: 0, vh: 0, x: 0, engine: 'off', acc: 0, pitch: 0, phase: 6};
}

// ------------------------------------------------------------ the ascent (straight up; tabulated at load)
const ASC = (() => {
  const k = (1 - 0.43) / T.burn; // the mass falling to 43 % (MODEL)
  const run = (A) => {
    let v = 0;
    let r = RM + 2.2;
    const tab = [];
    const dt = 0.05;
    for (let t = 0; t <= 400; t += dt) {
      tab.push([t, r - RM, v]);
      const a = (t < T.burn ? A / (1 - k * t) : 0) - GM_M / (r * r);
      v += a * dt;
      r += v * dt;
    }
    return tab;
  };
  let lo = 5;
  let hi = 60;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    const tab = run(m);
    if (tab[Math.round(T.burn / 0.05)][2] < V_CUT) lo = m;
    else hi = m;
  }
  return {A: lo, tab: run(lo)};
})();
/** {h (m), v (m/s), burning, acc (m/s^2)} u seconds after lift-off */
export function ascentAt(u) {
  if (u <= 0) return {h: 0, v: 0, burning: false, acc: 0};
  const i = Math.min(ASC.tab.length - 2, Math.floor(u / 0.05));
  const f = u / 0.05 - i;
  const [, h0, v0] = ASC.tab[i];
  const [, h1, v1] = ASC.tab[i + 1];
  const burning = u < T.burn;
  return {h: h0 + (h1 - h0) * f, v: v0 + (v1 - v0) * f, burning, acc: burning ? ASC.A / (1 - ((1 - 0.43) / T.burn) * u) : 0};
}

// ------------------------------------------------------------ the return: entry and chutes (integrated at load)
const ENT = (() => {
  const m = 35;
  const Ar = Math.PI * 0.25 * 0.25;
  const rho = (h) => 1.225 * Math.exp(-h / 7200);
  const g0 = 9.80665;
  const gam0 = -62 * D2R; // MODEL: a steep ballistic entry
  let v = V_ENTRY;
  let gam = gam0;
  let h = ENTRY_H;
  let x = 0;
  const tab = [];
  const dt = 0.01;
  let t = 0;
  let stage = 0; // 0 bare, 1 drogue, 2 main
  let tDrogue = 0;
  let tMain = 0;
  let gMax = 0;
  for (; h > 11000 && t < 2000; t += dt) {
    if (stage === 0 && h < 14500) {
      stage = 1;
      tDrogue = t;
    }
    const CdA = stage === 0 ? (v > 600 ? 0.92 : 0.6) * Ar : 1.5 * 0.75;
    const D = (0.5 * rho(h) * v * v * CdA) / m;
    gMax = Math.max(gMax, D / g0);
    const r = RE + h;
    const gg = 3.986e14 / (r * r);
    const dv = -D - gg * Math.sin(gam);
    const dgam = (-gg * Math.cos(gam)) / v + (v * Math.cos(gam)) / r;
    if (Math.round(t / dt) % 10 === 0) tab.push([t, h, v, D / g0, x]);
    v += dv * dt;
    gam += dgam * dt;
    h += v * Math.sin(gam) * dt;
    x += v * Math.cos(gam) * dt;
  }
  tMain = t;
  // under the main canopy: sink rate ∝ 1/sqrt(rho), fitted to land at 05:26 UT [S]
  const left = T.land - T.entry - tMain;
  const timeFor = (vs) => {
    let hh = 11000;
    let tt = 0;
    while (hh > 0) {
      hh -= vs * Math.sqrt(1.225 / rho(hh)) * 0.5;
      tt += 0.5;
    }
    return tt;
  };
  let lo = 2;
  let hi = 40;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (timeFor(mid) > left) lo = mid;
    else hi = mid;
  }
  const vs = lo;
  let hh = 11000;
  let tt = tMain;
  while (hh > 0) {
    const vv = vs * Math.sqrt(1.225 / rho(hh));
    tab.push([tt, hh, vv, 1, x]);
    hh -= vv * 2;
    tt += 2;
  }
  tab.push([T.land - T.entry, 0, 0, 1, x]);
  return {tab, tDrogue, tMain, gMax, vs};
})();
export const CHUTE = {drogue: T.entry + ENT.tDrogue, main: T.entry + ENT.tMain, sink: ENT.vs, gMax: ENT.gMax};
/** {h, v, g, x} u seconds after the entry interface */
export function entryAt(u) {
  const tab = ENT.tab;
  if (u <= 0) return {h: ENTRY_H - V_ENTRY * Math.sin(62 * D2R) * u, v: V_ENTRY, g: 0, x: 0};
  let lo = 0;
  let hi = tab.length - 1;
  if (u >= tab[hi][0]) return {h: 0, v: 0, g: 1, x: tab[hi][4]};
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (tab[m][0] <= u) lo = m;
    else hi = m;
  }
  const f = (u - tab[lo][0]) / (tab[hi][0] - tab[lo][0]);
  const L = (j) => tab[lo][j] + (tab[hi][j] - tab[lo][j]) * f;
  return {h: L(1), v: L(2), g: L(3), x: L(4)};
}

// ------------------------------------------------------------ formatters
export const vn = (x, d = 0) => {
  const s = Math.abs(x).toFixed(d).split('.');
  s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (x < 0 ? '−' : '') + s.join(',');
};
const p2 = (n) => String(Math.floor(n)).padStart(2, '0');
export const hms = (t) => {
  const s = (((T0 + t) % 86400) + 86400) % 86400;
  return `${p2(s / 3600)}:${p2((s % 3600) / 60)}:${p2(s % 60)}`;
};
export const dmy = (t) => {
  const d = new Date((T0 + t) * 1000);
  return `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/1970`;
};
export const mmss = (s) => `${p2(Math.max(0, s) / 60)}:${p2(Math.max(0, s) % 60)}`;

// ------------------------------------------------------------ the state at a time
const sm = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
export function stateAt(t) {
  const x = {t, clock: hms(t), date: dmy(t)};
  x.desc = descentAt(t);
  x.landed = t >= T.td;
  // the drill: the boom out (swing 0 -> 1), the string down 0 -> 0.36 m (35 cm in the ground [S]), back, into the capsule
  x.swing = t < T.back0 ? sm(T.swing0, T.drill0 - 30, t) : 1 - sm(T.back0, T.back1, t);
  // depth of the crown under the ground (m): 0 -> 0.35 over the 7 min [S], then out (MODEL); feed: the string run down to
  // the ground before (0..1); insert: the string into the capsule's container (0..1)
  x.depth = t < T.drill1 ? DRILL.depth * Math.min(1, Math.max(0, (t - T.drill0) / (T.drill1 - T.drill0))) : DRILL.depth * (1 - sm(T.drill1, T.pull1, t));
  x.feed = t < T.back0 ? sm(T.drill0 - 40, T.drill0, t) * (1 - sm(T.pull1, T.back0, t)) : 0;
  x.insert = sm(T.back1, T.insert1, t) * (1 - sm(T.shut - 40, T.shut, t) * 0.25);
  x.hatch = sm(T.back0, T.back1 - 30, t) * (1 - sm(T.insert1 + 30, T.shut, t));
  x.cored = t < T.drill0 ? 0 : t < T.drill1 ? x.depth : DRILL.depth; // the core collected (m)
  x.coreIn = t >= T.insert1;
  x.lamps = t >= T.lamps && t < T.shut + 120 ? 1 : 0;
  x.drilling = t >= T.drill0 && t < T.drill1;
  // the ascent
  x.asc = ascentAt(t - T.lift);
  x.lifted = t >= T.lift;
  // the return
  x.ent = entryAt(t - T.entry);
  x.capFree = t >= T.capSep;
  x.drogue = t >= CHUTE.drogue && t < CHUTE.main + 4 ? Math.min(1, (t - CHUTE.drogue) / 2) : 0;
  x.main = t >= CHUTE.main ? Math.min(1, (t - CHUTE.main) / 5) : 0;
  return x;
}
