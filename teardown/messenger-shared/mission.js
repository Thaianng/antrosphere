// MESSENGER, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
//
// moiAt(s): Mercury Orbit Insertion, seconds from ignition of the LVA (≈00:45:15 UTC, 18 March 2011; the press kit's
//   times may be Earth-received, so the console says ≈). The LEROS-1b gives 709 N falling to 683.5 N (measured), Isp
//   317 s. The burn length is "14 to 15 minutes": 870 s here. The mass at ignition is not published: 805 kg is the value
//   at which this thrust over 870 s gives the flown 861.7 m/s (a MODEL; it burns 195 kg, ~32 % of the launch load
//   against the published "about 31 %"). The orbit after the burn is the measured one: 206.77 km periapsis, 12.071 h.
//   The flight is integrated once at load in the orbit plane, BACKWARD from that orbit with the thrust against the
//   velocity, so the approach (altitude, speed) is a model built from the result; the burn is centred on periapsis.
//   Tank levels: after MOI ~13 % of the fuel and ~3 % of the oxidizer remained [MCA]; the burn takes O/F 0.85.
// endAt(s): seconds from impact, 19:26:01 UTC on 30 April 2015 (PIA19497). The last arc is a Kepler orbit whose speed
//   at the impact radius (2,438.79 km from the centre) is the published 3.912 km/s, with its periapsis 6 km under that
//   radius (the approach angle is not published: the console shows no angle). A MODEL.
export const D2R = Math.PI / 180;
export const GM = 22032e9; // m3/s2
export const RM = 2439.7e3; // m

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const pad = (n) => String(n).padStart(2, '0');

// ------------------------------------------------------------ MOI
export const MOI = {
  burn: 870,
  F0: 709,
  F1: 683.5,
  isp: 317,
  g0: 9.80665,
  m0: 805, // MODEL (see above)
  dvFlown: 861.714,
  rp: RM + 206.77e3,
  T: 12.071 * 3600,
  ofr: 0.85, // LEROS-1b mixture ratio (oxidizer / fuel) [E: catalogue]
  // tank state after the burn [MCA]: 13 % of the fuel load (2 x 178 kg), 3 % of the oxidizer (231.6 kg)
  fuelLoad: 356,
  oxLoad: 231.6,
  fuelEnd: 0.13 * 356,
  oxEnd: 0.03 * 231.6,
  rhoF: 1004,
  rhoO: 1443,
  tankL: 210, // litres per main tank (0.210 m3)
  t0: 0, // ignition
  pre: -1500, // the approach shown from here (s)
  post: 1800,
};
MOI.a = Math.cbrt((GM * MOI.T * MOI.T) / (4 * Math.PI * Math.PI));
MOI.ra = 2 * MOI.a - MOI.rp;
const thrustAt = (s) => (s < 0 || s > MOI.burn ? 0 : MOI.F0 + ((MOI.F1 - MOI.F0) * s) / MOI.burn);
const mdotAt = (s) => thrustAt(s) / (MOI.isp * MOI.g0);
// mass used by s (thrust falls linearly, so the integral is closed-form)
const usedAt = (s) => {
  const t = clamp(s, 0, MOI.burn);
  return (MOI.F0 * t + ((MOI.F1 - MOI.F0) * t * t) / (2 * MOI.burn)) / (MOI.isp * MOI.g0);
};
MOI.used = usedAt(MOI.burn);
// propellant at ignition from the end state and the burn's O/F
MOI.oxStart = MOI.oxEnd + (MOI.used * MOI.ofr) / (1 + MOI.ofr);
MOI.fuelStart = MOI.fuelEnd + MOI.used / (1 + MOI.ofr);

// the trajectory table, integrated backward from the burn's end on the measured orbit
const TAB = (() => {
  const a = MOI.a;
  const e = 1 - MOI.rp / a;
  const p = a * (1 - e * e);
  const stateOn = (nu) => {
    const r = p / (1 + e * Math.cos(nu));
    const vr = Math.sqrt(GM / p) * e * Math.sin(nu);
    const vt = Math.sqrt(GM / p) * (1 + e * Math.cos(nu));
    // position at angle nu from periapsis (periapsis along +x), velocity in the plane
    const c = Math.cos(nu);
    const s = Math.sin(nu);
    return [r * c, r * s, vr * c - vt * s, vr * s + vt * c];
  };
  const run = (nuEnd, record) => {
    let [x, y, vx, vy] = stateOn(nuEnd);
    const dt = -0.5;
    let t = MOI.burn;
    const rows = [];
    let minR = 1e12;
    let tMin = 0;
    const step = (thrustOn) => {
      // RK2 (midpoint), thrust opposite the velocity
      const acc = (px, py, qx, qy, tt) => {
        const r3 = Math.pow(px * px + py * py, 1.5);
        let ax = (-GM * px) / r3;
        let ay = (-GM * py) / r3;
        if (thrustOn) {
          const v = Math.hypot(qx, qy);
          const f = thrustAt(tt) / (MOI.m0 - usedAt(tt));
          ax -= (f * qx) / v;
          ay -= (f * qy) / v;
        }
        return [ax, ay];
      };
      const [a1x, a1y] = acc(x, y, vx, vy, t);
      const mx = x + vx * dt * 0.5;
      const my = y + vy * dt * 0.5;
      const mvx = vx + a1x * dt * 0.5;
      const mvy = vy + a1y * dt * 0.5;
      const [a2x, a2y] = acc(mx, my, mvx, mvy, t + dt * 0.5);
      x += mvx * dt;
      y += mvy * dt;
      vx += a2x * dt;
      vy += a2y * dt;
      t += dt;
    };
    while (t > MOI.pre) {
      const on = t > 0 && t <= MOI.burn;
      if (record && Math.abs(t - Math.round(t)) < 1e-6) rows.push([t, x, y, vx, vy]);
      step(on);
      const r = Math.hypot(x, y);
      if (on && r < minR) {
        minR = r;
        tMin = t;
      }
    }
    return {rows, tMin};
  };
  // centre the burn on periapsis: find nuEnd where the closest point falls at mid-burn
  let lo = 0.0;
  let hi = 1.4;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const {tMin} = run(mid, false);
    // a larger nuEnd ends the burn further past periapsis, so the closest point comes earlier in the burn
    if (tMin > MOI.burn / 2) lo = mid;
    else hi = mid;
  }
  const back = run((lo + hi) / 2, true).rows.reverse();
  // forward after the burn: on the conic (analytic, by Kepler's equation)
  const n = Math.sqrt(GM / (a * a * a));
  const nuEnd = (lo + hi) / 2;
  const E0 = 2 * Math.atan(Math.sqrt((1 - e) / (1 + e)) * Math.tan(nuEnd / 2));
  const M0 = E0 - e * Math.sin(E0);
  for (let t = MOI.burn + 1; t <= MOI.post; t++) {
    const Mt = M0 + n * (t - MOI.burn);
    let E = Mt;
    for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - Mt) / (1 - e * Math.cos(E));
    const nu = 2 * Math.atan(Math.sqrt((1 + e) / (1 - e)) * Math.tan(E / 2));
    const [x, y, vx, vy] = stateOn(nu);
    back.push([t, x, y, vx, vy]);
  }
  return back;
})();
export const MOI_TAB = TAB;
const lookTab = (tab, s) => {
  const t0 = tab[0][0];
  const i = clamp(Math.floor(s - t0), 0, tab.length - 2);
  const a = tab[i];
  const b = tab[i + 1];
  const f = clamp(s - a[0], 0, 1);
  return a.map((v, k) => v + (b[k] - v) * f);
};

const hmsUTC = (base, s) => {
  const x = ((Math.floor(base + s) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
const IGN_UTC = 45 * 60 + 15;
const IMPACT_UTC = 19 * 3600 + 26 * 60 + 1;

export function moiAt(s) {
  const [, x, y, vx, vy] = lookTab(TAB, s);
  const r = Math.hypot(x, y);
  const v = Math.hypot(vx, vy);
  const burning = s >= 0 && s < MOI.burn;
  const used = usedAt(s);
  const m = MOI.m0 - used;
  const dv = MOI.isp * MOI.g0 * Math.log(MOI.m0 / m);
  const ox = MOI.oxStart - (used * MOI.ofr) / (1 + MOI.ofr);
  const fuel = MOI.fuelStart - used / (1 + MOI.ofr);
  // specific energy: captured once it goes negative
  const eps = (v * v) / 2 - GM / r;
  const k = burning ? smooth(s / 1.5) * (1 - smooth((s - MOI.burn + 1.5) / 1.5)) : 0;
  let phase;
  if (s < -600) phase = 'TIẾN TỚI SAO THỦY · TẤM CHẮN HƯỚNG VỀ MẶT TRỜI';
  else if (s < -120) phase = 'QUAY VỀ TƯ THẾ ĐỐT · ĐẦU ĐỘNG CƠ HƯỚNG THEO CHIỀU BAY';
  else if (s < 0) phase = 'ĐỐT LẮNG NHIÊN LIỆU BẰNG 4 ĐẦU PHUN 22 N';
  else if (eps > 0) phase = 'ĐỘNG CƠ CHÍNH LEROS-1B ĐANG HÃM · TÀU CHƯA BỊ BẮT GIỮ';
  else if (s < MOI.burn) phase = 'ĐÃ BỊ SAO THỦY BẮT GIỮ · VẪN ĐANG HÃM';
  else phase = 'TẮT MÁY: VÀO QUỸ ĐẠO 207 × 15.200 KM, 12 GIỜ';
  return {
    s,
    date: '18/03/2011',
    clock: hmsUTC(IGN_UTC, s),
    burning,
    k,
    settle: s >= -60 && s < 0 ? 1 : 0, // the settling burn on the C thrusters before the LVA lights
    x,
    y,
    vx,
    vy,
    r,
    h: r - RM,
    v,
    eps,
    captured: eps < 0,
    thrust: thrustAt(s),
    mdot: mdotAt(s),
    used,
    m,
    dv,
    ox,
    fuel,
    fillOx: ox / MOI.rhoO / (MOI.tankL / 1000),
    fillFuel: fuel / 2 / MOI.rhoF / (MOI.tankL / 1000),
    burnS: clamp(s, 0, MOI.burn),
    accel: burning ? thrustAt(s) / m : 0,
    phase,
  };
}

// ------------------------------------------------------------ the end: the last arc to the surface
export const END = {
  rImpact: 2438.79e3,
  vImpact: 3912,
  dPeri: 6e3, // periapsis this far under the impact radius [MODEL]
  lat: 54.4398,
  lon: 210.1205,
  crater: 16,
  slope: 8.5,
  mass: 512, // [E]
  pre: -900,
  post: 60,
};
{
  // a from the vis-viva at the impact radius
  const r = END.rImpact;
  END.a = 1 / (2 / r - (END.vImpact * END.vImpact) / GM);
  END.rp = r - END.dPeri;
  END.e = 1 - END.rp / END.a;
  END.p = END.a * (1 - END.e * END.e);
  // true anomaly at impact (before periapsis: inbound, negative)
  END.nuI = -Math.acos(clamp((END.p / r - 1) / END.e, -1, 1));
  END.gamma = Math.atan2(END.e * Math.sin(END.nuI), 1 + END.e * Math.cos(END.nuI)); // flight-path angle (rad, negative)
  const ecc = (nu) => 2 * Math.atan(Math.sqrt((1 - END.e) / (1 + END.e)) * Math.tan(nu / 2));
  END.n = Math.sqrt(GM / END.a ** 3);
  const EI = ecc(END.nuI);
  END.MI = EI - END.e * Math.sin(EI);
  END.T = (2 * Math.PI) / END.n;
}
export function endAt(s) {
  const sc = Math.min(s, 0);
  const Mt = END.MI + END.n * sc;
  let E = Mt;
  for (let k = 0; k < 10; k++) E -= (E - END.e * Math.sin(E) - Mt) / (1 - END.e * Math.cos(E));
  const nu = 2 * Math.atan(Math.sqrt((1 + END.e) / (1 - END.e)) * Math.tan(E / 2));
  const r = END.p / (1 + END.e * Math.cos(nu));
  const v = Math.sqrt(GM * (2 / r - 1 / END.a));
  // ground angle travelled to the impact point (rad); along-track distance on the surface
  const ang = END.nuI - nu; // > 0 before impact
  const hitS = s >= 0;
  let phase;
  if (s < -600) phase = 'VÒNG CUỐI · HẾT CẢ HELI ĐỂ NÂNG QUỸ ĐẠO';
  else if (s < -120) phase = 'LỰC HÚT MẶT TRỜI KÉO ĐIỂM GẦN NHẤT XUỐNG DƯỚI MẶT ĐẤT';
  else if (s < -15) phase = 'BAY NGANG GỜ ĐÁ PHÍA BẮC BỒN SHAKESPEARE';
  else if (s < 0) phase = 'KHUẤT SAU SAO THỦY, KHÔNG AI TRÊN TRÁI ĐẤT NHÌN THẤY';
  else phase = 'VA CHẠM 3,91 KM/S · HỐ ~16 M';
  return {
    s,
    date: '30/04/2015',
    clock: hmsUTC(IMPACT_UTC, s),
    r,
    h: hitS ? 0 : r - END.rImpact, // above the impact site's radius
    v: hitS ? 0 : v,
    ang: hitS ? 0 : ang,
    dist: hitS ? 0 : ang * END.rImpact,
    hit: hitS,
    hitS: s,
    phase,
  };
}

export const MILESTONES = [
  ['03/08/2004', 'PHÓNG · DELTA II'],
  ['02/08/2005', 'TRÁI ĐẤT'],
  ['24/10/2006', 'KIM TINH 1'],
  ['05/06/2007', 'KIM TINH 2'],
  ['14/01/2008', 'THỦY TINH 1'],
  ['06/10/2008', 'THỦY TINH 2'],
  ['29/09/2009', 'THỦY TINH 3'],
  ['18/03/2011', 'VÀO QUỸ ĐẠO'],
  ['30/04/2015', 'VA CHẠM'],
];
export const NAME = 'MESSENGER';
