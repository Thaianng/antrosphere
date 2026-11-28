// V-2 (A-4) flight, one clock: X-time, seconds from liftoff (the battery drill counted to "X"). Everything the page
// shows reads from here. The engine: the igniter at X-8, the Vorstufe (propellants by gravity, ~10 % flow, ~3 t: a
// flame, no motion), the Hauptstufe as the turbopump comes up (thrust ~ flow: 257 kN at sea level, 300 kN in vacuum),
// the Vorendstufe (8 t through the 8-t valve for the last ~35 m/s) and Brennschluss at the commanded speed. The
// flight: a point mass on a round, non-rotating Earth, thrust along the body, the body on the pitch program (vertical
// 4 s, then a turn to its final angle by 54 s), drag from a Mach-dependent Cd on the 1.65 m body. Integrated once at
// load into a table; stateAt(t) interpolates it. The cutoff speed and the final angle are tuned to the 320 km shot
// (FACTS.md 4): the table is a MODEL (labelled MÔ HÌNH on screen), the inputs are the sourced numbers in P.
export const G0 = 9.80665;
const RE = 6371000;
const D2R = Math.PI / 180;

// ------------------------------------------------------------ sourced inputs (FACTS.md); [E] = estimate
export const P = {
  m0: 12800, // kg, fuelled operational round
  alc: 3710, // B-Stoff, 75 % ethanol / 25 % water, kg
  lox: 4900, // A-Stoff, kg
  tst: 175, // T-Stoff (80 % H2O2), kg
  zst: 13, // Z-Stoff (sodium permanganate solution), kg
  Fvac: 300000, // N, main stage in vacuum
  mdot: 130, // kg/s at full flow (LOX 72 + alcohol 58)
  Ae: Math.PI * 0.3675 ** 2, // nozzle exit area, m2 (0.735 m gas-side exit)
  mr: 72 / 58, // LOX / alcohol by mass (1.24)
  rpm: 3800, // turbopump at full speed
  area: Math.PI * 0.8255 ** 2, // reference area for drag
  preK: 0.1, // Vorstufe flow fraction (gravity feed): ~2.6 t
  endK: 0.3, // Vorendstufe flow fraction: 8 t
  endDv: 35, // m/s flown on the 8-t stage before Brennschluss
  // sequence (X-time, seconds)
  tIgn: -8, // the pyrotechnic igniter on its wooden stick
  tPre: -6, // Vorstufe valves open
  tMain: -1.3, // Hauptstufe: pump spool-up starts (the button is ~1.7 s earlier: H2O2 to the steam generator) [E]
  spool: 2.6, // seconds from the first pump pressure to full flow [E: "2-3 s"]
  vertical: 4.0, // seconds of vertical rise after liftoff
  turnEnd: 54.0, // seconds after liftoff the pitch program stops turning
  vCut: 1600, // m/s at Brennschluss
  pitchEnd: 40.5, // final angle above the horizon, degrees (tuned: 320 km; FACTS: 47-50 deg from vertical by 54 s)
  tailOff: 0.6, // seconds for the flame to die after the 8-t valve closes [E]
};
const smooth = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
/** flow fraction k (thrust ~ k), the pump speed 0..1, the Vorstufe flame 0..1, the flow kg/s at X-time t, for the
 *  Vorendstufe start tEnd and cutoff tCut */
export function engineAt(t, tEnd, tCut) {
  if (t < P.tPre) return {k: 0, pre: 0, pump: 0, mdot: 0};
  const pre = smooth((t - P.tPre) / 0.6);
  const pump = smooth((t - P.tMain) / P.spool);
  let k = Math.max(pre * P.preK, pump);
  let pk = pump;
  if (tEnd !== undefined && t > tEnd) k = Math.min(k, P.endK + (1 - P.endK) * (1 - smooth((t - tEnd) / 0.3)));
  if (tCut !== undefined && t > tCut) {
    k *= 1 - smooth((t - tCut) / P.tailOff);
    pk *= 1 - smooth((t - tCut) / 6);
  }
  return {k, pre: pre * (1 - pump), pump: pk, mdot: k * P.mdot};
}
// air: density and pressure (exponential fits to the US standard atmosphere, good to a few % below 90 km)
export function air(h) {
  const z = Math.max(0, h);
  const T = z < 11000 ? 288.15 - 0.0065 * z : z < 20000 ? 216.65 : z < 47000 ? 216.65 + 0.0012 * (z - 20000) : z < 51000 ? 270.65 : Math.max(186.9, 270.65 - 0.0028 * (z - 51000));
  const p = 101325 * Math.exp(-z / 7400) * (z < 11000 ? 1 : 1 + 0.06 * Math.min(1, (z - 11000) / 20000));
  const rho = p / (287.05 * T);
  return {p, rho, T, a: Math.sqrt(1.4 * 287.05 * T)};
}
// V-2 drag coefficient against Mach (wind-tunnel curve shape from Peenemünde: peak ~0.4 near Mach 1.2) [E]
export function cd(M) {
  if (M < 0.8) return 0.15;
  if (M < 1.2) return 0.15 + 0.25 * smooth((M - 0.8) / 0.4);
  if (M < 2) return 0.4 - 0.12 * smooth((M - 1.2) / 0.8);
  return Math.max(0.17, 0.28 - 0.025 * (M - 2));
}
const pitchCmd = (tl, pitchEnd) => {
  // flight angle above the horizon commanded by the program, tl = seconds after liftoff
  if (tl < P.vertical) return 90;
  const u = smooth((tl - P.vertical) / (P.turnEnd - P.vertical));
  return 90 - (90 - pitchEnd) * u;
};

/** integrate from X-time 0 to impact; vCut, pitchEnd override P for tuning */
export function simulate(vCut = P.vCut, pitchEnd = P.pitchEnd, DT = 0.02) {
  const T0 = P.tIgn - 1;
  let x = 0; // downrange along the surface, m
  let h = 0;
  let vx = 0; // in the local horizontal / vertical frame
  let vy = 0;
  let m = P.m0;
  let t = T0;
  let tLift = null;
  let tEnd;
  let tCut;
  let burnt = 0;
  let theta = 90; // body angle above the horizon
  const rows = [];
  const push = (e, q, mach, acc) => rows.push([t, x, h, vx, vy, m, theta, e.k, e.pump, e.pre, q, mach, acc, burnt]);
  for (let i = 0; i < 400000; i++) {
    const e = engineAt(t, tEnd, tCut);
    const a = air(h);
    const F = thrustOf(e.k, a.p);
    const v = Math.hypot(vx, vy);
    const mach = v / a.a;
    const D = 0.5 * a.rho * v * v * cd(mach) * P.area;
    const g = G0 * (RE / (RE + h)) ** 2;
    if (tLift === null && F > m * g) tLift = t;
    // body angle: on the program while powered and climbing; after cutoff the body weathervanes onto the velocity
    if (tLift !== null && (tCut === undefined || t < tCut + P.tailOff)) theta = pitchCmd(t - tLift, pitchEnd);
    else if (v > 5) theta = Math.atan2(vy, vx) / D2R;
    const ux = Math.cos(theta * D2R);
    const uy = Math.sin(theta * D2R);
    let ax = 0;
    let ay = 0;
    if (tLift !== null) {
      ax = (F * ux - (v > 0 ? (D * vx) / v : 0)) / m;
      ay = (F * uy - (v > 0 ? (D * vy) / v : 0)) / m - g + (vx * vx) / (RE + h);
      ax -= (vx * vy) / (RE + h);
    }
    const acc = Math.hypot(ax, ay + g);
    if (i % 5 === 0) push(e, 0.5 * a.rho * v * v, mach, acc);
    if (tEnd === undefined && tLift !== null && v >= vCut - P.endDv) tEnd = t;
    if (tCut === undefined && tEnd !== undefined && v >= vCut) tCut = t;
    vx += ax * DT;
    vy += ay * DT;
    x += vx * DT * (RE / (RE + h));
    h += vy * DT;
    m -= e.mdot * DT;
    burnt += e.mdot * DT;
    t += DT;
    if (tLift !== null && h < 0 && vy < 0) {
      h = 0;
      push(e, 0, 0, 0);
      break;
    }
    if (tLift === null && h < 0) {
      h = 0;
      vy = 0;
    }
  }
  return {rows, tLift, tEnd, tCut, impact: t, DT: DT * 5, T0};
}

const thrustOf = (k, p) => (k > 0 ? k * (P.Fvac - p * P.Ae) : 0);
export const SIM = simulate();
export const T_LIFT = SIM.tLift;
export const T_END = SIM.tEnd;
export const T_CUT = SIM.tCut;
export const T_IMPACT = SIM.impact;

/** apogee and the cutoff state, for labels and the diagram */
export const MARKS = (() => {
  let ap = SIM.rows[0];
  for (const r of SIM.rows) if (r[2] > ap[2]) ap = r;
  const at = (t) => SIM.rows[Math.min(SIM.rows.length - 1, Math.round((t - SIM.T0) / SIM.DT))];
  const cut = at(SIM.tCut);
  let maxq = SIM.rows[0];
  for (const r of SIM.rows) if (r[10] > maxq[10]) maxq = r;
  const sonic = SIM.rows.find((r) => r[11] >= 1);
  const last = SIM.rows[SIM.rows.length - 1];
  return {
    apogee: {t: ap[0], h: ap[2], x: ap[1]},
    cut: {t: cut[0], h: cut[2], x: cut[1], v: Math.hypot(cut[3], cut[4]), angle: Math.atan2(cut[4], cut[3]) / D2R},
    maxq: {t: maxq[0], h: maxq[2], q: maxq[10]},
    sonic: {t: sonic[0], h: sonic[2]},
    impact: {t: last[0], x: last[1], v: Math.hypot(SIM.rows[SIM.rows.length - 2][3], SIM.rows[SIM.rows.length - 2][4])},
  };
})();

/** the state at X-time t */
export function stateAt(t) {
  const R = SIM.rows;
  const u = Math.min(R.length - 1.0001, Math.max(0, (t - SIM.T0) / SIM.DT));
  const i = Math.floor(u);
  const f = u - i;
  const a = R[i];
  const b = R[i + 1];
  const L = (j) => a[j] + (b[j] - a[j]) * f;
  const e = engineAt(t, T_END, T_CUT);
  const vx = L(3);
  const vy = L(4);
  const used = L(13);
  // the two tanks drain in the mixture ratio; the steam plant uses ~1.4 % as much as the main flow [E]
  const mainUsed = used;
  const alcUsed = mainUsed / (1 + P.mr);
  const loxUsed = mainUsed - alcUsed;
  const steam = Math.min(1, Math.max(0, Math.min(t, T_CUT) - P.tMain) / (T_CUT - P.tMain));
  return {
    t,
    x: L(1),
    h: L(2),
    vx,
    vy,
    v: Math.hypot(vx, vy),
    m: L(5),
    theta: L(6), // body angle above the horizon, degrees
    k: e.k, // thrust 0..1 of the main stage
    pump: e.pump, // pump speed 0..1
    pre: e.pre, // preliminary-stage flame (0..1, only before the main stage)
    q: L(10),
    mach: L(11),
    acc: L(12),
    thrust: thrustOf(e.k, air(L(2)).p),
    fillAlc: Math.max(0, 1 - alcUsed / P.alc),
    fillLox: Math.max(0, 1 - loxUsed / P.lox),
    fillT: Math.max(0, 1 - steam),
    alcKg: Math.max(0, P.alc - alcUsed),
    loxKg: Math.max(0, P.lox - loxUsed),
    lifted: t >= T_LIFT,
    endStage: t >= T_END && t < T_CUT + P.tailOff,
    tl: t - T_LIFT, // seconds after liftoff
    cut: t >= T_CUT,
    landed: t >= T_IMPACT - 0.05,
  };
}
