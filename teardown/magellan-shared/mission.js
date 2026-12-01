// Magellan, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// voiAt(s): 10 Aug 1990, s from Star 48B ignition (≈16:44 UTC [D/E]: 3 min after LOS behind Venus at 16:41 UTC
//   [JPL-VOI]); burn 84 s [GUIDE]; 2,014 kg of propellant [GUIDE]; speed at periapsis 39,590 -> 30,054 km/h [JPL-VOI]
//   = 11.00 -> 8.35 km/s, Δv 2.65 km/s [D]. Exhaust speed fitted to that Δv: ve = 2,650 / ln(m0/m1) [D]; thrust
//   ve·ṁ ≈ 71 kN (the press kit's 67.8 kN average [PK]). The speed through the burn: MODEL (constant ṁ). AOS 17:06 UTC.
// orbitAt(day): the mapping orbit 297 x 8,463 km, 85.5°, periapsis 9.5-10° N, 3.263 h [SID, D]. Each orbit maps from
//   the north pole through periapsis to ~74° S [GUIDE]; Venus turns once under the orbit in 243 days [NSSDC-C].
//   Coverage: cycle 1 (15/9/1990-15/5/1991) 83.7 %, cycle 2 (to 14/1/1992) 96 % cumulative, cycle 3 (to 13/9/1992)
//   98 % [NSSDC-C]; the coverage between those dates grows linearly (MODEL).
// aeroAt(day): 25 May -> 3 Aug 1993, apoapsis 8,467 -> 541 km [GRIF], periapsis in the corridor ≈140 km [JPL-AB2];
//   the apoapsis against time: MODEL (a drag pass that takes a fixed fraction of the orbital energy each orbit),
//   endpoints sourced. Period from Kepler.
// endAt(h): hours from 11 Oct 1994 00:00 UTC: windmill (6-14 Sep 1994, shown first as day −35..−27); periapsis to
//   139.7 km on 11 Oct; arrays 126 °C; bus 24.7 V after five orbits, 20.4 V at the end; last signal 12 Oct 10:02 UTC
//   on orbit 15032 [JPL-END]. The voltage between those points: MODEL.
export const RV = 6051.8e3;
export const GMV = 3.24859e14;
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
export const periodOf = (qAlt, QAlt) => {
  const a = RV + (qAlt + QAlt) / 2;
  return 2 * Math.PI * Math.sqrt((a * a * a) / GMV);
};
const D0 = Date.UTC(1990, 8, 15); // 15 Sep 1990, mapping day 0
export const dateOf = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

// ------------------------------------------------------------ VOI
export const VOI = {ign: 16 * 3600 + 44 * 60, los: -180, aos: 22 * 60, burn: 84, prop: 2014, m0: 3450, v0: 11000, v1: 8348};
VOI.ve = (VOI.v0 - VOI.v1) / Math.log(VOI.m0 / (VOI.m0 - VOI.prop));
VOI.F = (VOI.ve * VOI.prop) / VOI.burn;
export function voiAt(s) {
  const tb = clamp(s, 0, VOI.burn);
  const m = VOI.m0 - (VOI.prop * tb) / VOI.burn;
  const dv = VOI.ve * Math.log(VOI.m0 / m);
  const burning = s >= 0 && s < VOI.burn;
  const hidden = s >= VOI.los && s < VOI.aos;
  let phase;
  if (s < VOI.los) phase = '10/8/1990 · MAGELLAN LAO TỚI SAO KIM, VƯỢT QUA CỰC BẮC';
  else if (s < 0) phase = 'KHUẤT SAU SAO KIM · TRÁI ĐẤT MẤT TÍN HIỆU';
  else if (burning) phase = 'ĐỘNG CƠ STAR 48B ĐỐT 84 GIÂY ĐỂ PHANH · KHÔNG AI NHÌN THẤY';
  else if (s < VOI.aos) phase = 'ĐÃ VÀO QUỸ ĐẠO · CHỜ LÓ RA SAU SAO KIM';
  else phase = '17:06 UTC: TÍN HIỆU TRỞ LẠI · MAGELLAN ĐÃ Ở QUỸ ĐẠO';
  return {s, date: '10/08/1990', clock: hms(VOI.ign, s), v: VOI.v0 - dv, dv, m, burning, hidden, k: burning ? 1 : 0, phase};
}

// ------------------------------------------------------------ mapping
export const MAP = {q: 297e3, Q: 8463e3, incl: 85.5, periLat: 10, P: periodOf(297e3, 8463e3), rot: 243, cycles: [[0, 0], [242, 83.7], [486, 96], [729, 98]], latTop: 90, latBot: -74};
export function orbitAt(day) {
  const P = MAP.P / 86400;
  const orbits = Math.max(0, day / P);
  // coverage: linear inside each cycle (MODEL), sourced at each cycle's end
  let cov = 0;
  const C = MAP.cycles;
  for (let i = 0; i < C.length - 1; i++)
    if (day <= C[i + 1][0]) {
      cov = C[i][1] + ((C[i + 1][1] - C[i][1]) * Math.max(0, day - C[i][0])) / (C[i + 1][0] - C[i][0]);
      break;
    } else cov = C[i + 1][1];
  const cycle = day < 243 ? 1 : day < 486 ? 2 : day < 729 ? 3 : 4;
  // the longitude under the orbit plane drifts 360° in 243 days
  const lonNow = ((day / MAP.rot) * 360) % 360;
  const ph = (orbits % 1) * Math.PI * 2; // mean anomaly
  const date = dateOf(D0 + day * 86400e3);
  let phase;
  if (cycle === 1) phase = 'CHU KỲ 1 · RADAR NHÌN SANG TRÁI · MỖI VÒNG MỘT DẢI RỘNG ~25 KM';
  else if (cycle === 2) phase = 'CHU KỲ 2 · TÀU QUAY NGƯỢC, NHÌN SANG PHẢI · LẤP CỰC NAM VÀ KHE HỞ';
  else if (cycle === 3) phase = 'CHU KỲ 3 · CHỤP LẠI Ở GÓC KHÁC ĐỂ CÓ ẢNH NỔI 3D';
  else phase = 'ĐÃ VẼ 98 % BỀ MẶT · CHUYỂN SANG ĐO TRỌNG LỰC';
  return {s: day, day, date, orbits, cov, cycle, lonNow, M: ph, P: MAP.P, phase, look: cycle === 2 ? 'right' : 'left'};
}
/** position on the mapping orbit for mean anomaly M (rad): {r, nu, alt} */
export function kepler(q, Q, M) {
  const a = RV + (q + Q) / 2;
  const e = (Q - q) / (2 * RV + q + Q);
  let E = M;
  for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  return {r, nu, alt: r - RV, a, e};
}

// ------------------------------------------------------------ aerobraking
export const AERO = {Q0: 8467e3, Q1: 541e3, q: 140e3, qEnd: 197e3, days: 70, start: Date.UTC(1993, 4, 25, 17, 30)};
export function aeroAt(day) {
  const u = clamp(day / AERO.days, 0, 1);
  // a drag pass removes a fixed fraction of the orbital energy (MODEL): 1/a grows linearly in orbits; approximated in days
  const a0 = RV + (AERO.q + AERO.Q0) / 2;
  const a1 = RV + (AERO.q + AERO.Q1) / 2;
  const inv = 1 / a0 + (1 / a1 - 1 / a0) * Math.pow(u, 1.35);
  const a = 1 / inv;
  const Q = 2 * (a - RV) - AERO.q;
  const q = day > AERO.days - 0.5 ? AERO.qEnd : AERO.q;
  const P = periodOf(q, Q);
  let phase;
  if (day < 0) phase = '25/5/1993 · HẠ ĐIỂM GẦN XUỐNG 140 KM, VÀO RÌA KHÍ QUYỂN';
  else if (day < AERO.days * 0.97) phase = 'MỖI VÒNG CỌ VÀO KHÍ QUYỂN · KHÍ CẢN HẠ THẤP ĐIỂM XA DẦN';
  else phase = '3/8/1993 · QUỸ ĐẠO GẦN TRÒN, 94 PHÚT MỘT VÒNG';
  return {s: day, day, date: dateOf(AERO.start + day * 86400e3), q, Q, P, phase};
}

// ------------------------------------------------------------ the end
export const END = {qWind: 172e3, Qwind: 390e3, qLast: 139.7e3, los: 34 * 3600 + 2 * 60, tPanel: 126, v5: 24.7, vEnd: 20.4};
export function endAt(h) {
  // h: hours from 11 Oct 1994 00:00 UTC; negative days = the windmill in September
  const wind = h < -24 * 20;
  const s = h * 3600;
  const volt = h < 0 ? 28 : h < 16 ? 28 - ((28 - END.v5) * h) / 16 : END.v5 - ((END.v5 - END.vEnd) * (h - 16)) / (END.los / 3600 - 16);
  let phase;
  let date;
  if (wind) {
    date = dateOf(Date.UTC(1994, 9, 11) + h * 3600e3);
    phase = '9/1994 · HAI CÁNH PIN XOAY NGƯỢC NHAU NHƯ CỐI XAY GIÓ ĐỂ ĐO LỰC CẢN';
  } else {
    date = h < 24 ? '11/10/1994' : '12/10/1994';
    if (h < 16) phase = 'HẠ ĐIỂM GẦN XUỐNG 139,7 KM · CÁNH PIN NÓNG TỚI 126 °C';
    else if (s < END.los) phase = 'ĐIỆN ÁP TỤT DẦN · TÀU CỐ GIỮ THĂNG BẰNG ĐẾN PHÚT CHÓT';
    else phase = '12/10/1994 10:02 UTC · TÍN HIỆU CUỐI CÙNG · VÒNG THỨ 15.032';
  }
  return {s: h, h, date, clock: wind ? '' : hms(0, s), wind, volt: Math.max(END.vEnd, volt), q: wind ? END.qWind : END.qLast, Q: wind ? END.Qwind : 390e3, lost: s >= END.los, phase};
}
export const NAME = 'Magellan';

// ------------------------------------------------------------ VOI conics (for the picture and the diagram)
// Before periapsis: the approach hyperbola through r_p = R + 297 km at 11.00 km/s [JPL-VOI] (e = 1.365 [D]); after it,
// the mapping ellipse 297 x 8,463 km [SID]. Periapsis at s = 42, the burn's middle: MODEL (the burn's timing against
// periapsis is not published). Speed through the burn is voiAt's; the shape of the path, two-body.
export const VOIC = (() => {
  const rp = RV + 297e3;
  const eh = (rp * 11000 * 11000) / GMV - 1;
  const ah = rp / (1 - eh); // < 0
  const ra = RV + 8463e3;
  const ee = (ra - rp) / (ra + rp);
  const ae = (ra + rp) / 2;
  return {rp, eh, ah, ee, ae, tp: 42, nh: Math.sqrt(GMV / (-ah) ** 3), ne: Math.sqrt(GMV / ae ** 3)};
})();
/** true anomaly and radius at s (seconds from ignition) */
export function voiConic(s) {
  const C = VOIC;
  const t = s - C.tp;
  if (t < 0) {
    const M = C.nh * t;
    let F = Math.asinh(M / C.eh);
    for (let i = 0; i < 30; i++) F -= (C.eh * Math.sinh(F) - F - M) / (C.eh * Math.cosh(F) - 1);
    const nu = 2 * Math.atan(Math.sqrt((C.eh + 1) / (C.eh - 1)) * Math.tanh(F / 2));
    const r = (C.rp * (1 + C.eh)) / (1 + C.eh * Math.cos(nu));
    return {nu, r, e: C.eh};
  }
  const M = C.ne * t;
  let E = M;
  for (let i = 0; i < 20; i++) E -= (E - C.ee * Math.sin(E) - M) / (1 - C.ee * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + C.ee) * Math.sin(E / 2), Math.sqrt(1 - C.ee) * Math.cos(E / 2));
  return {nu, r: C.ae * (1 - C.ee * Math.cos(E)), e: C.ee};
}
