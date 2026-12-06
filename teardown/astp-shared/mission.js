// Apollo-Soyuz (July 1975): the mission's clocks and readouts. Every number: astp-shared/FACTS.md (timeline, gases,
// ground points) and scripts/crafts/ASTP-FACTS.md (hardware). Three sequences, each with its own clock:
//   dock      seconds from contact + capture, 17 Jul 1975 16:09:09 UTC [S MER]; the approach (≈0.25 m/s at contact
//             [S]) is a MODEL profile; the guide ring retraction ends at 16:11:51 after 35 s [S], the 8 hooks close in
//             8 s [S]; the attenuation's bounce is MODEL
//   transfer  steps of the first transfer, 0..6: the CM tunnel open (16:31 [S]), probe and drogue out, two men in the
//             DM, hatch 2 shut, N2 into the DM 255 -> 490 mm Hg [S], equalised with the Soyuz ≈510 [S], hatch 3 open
//             19:17:26 [S], the handshake over Metz [S]; the times between: not published (no clock shown for them)
//   eclipse   seconds from the first undocking, 19 Jul 12:03:20 [S MER]: the separation burns [S], ≈1 m/s, the
//             experiment's end at 220 m [S]; then the second docking, Soyuz active, 12:33:39 at ≈0.16 m/s [S]
export const RE = 6371e3;
export const ALT = 223e3; // 223.5 x 222.8 km [S MER]
export const INCL = 51.8;
export const PERIOD = 88.96 * 60; // [D]
const D2R = Math.PI / 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

const U = (mo, d, h, mi, s = 0) => Date.UTC(1975, mo - 1, d, h, mi, s) / 1000;
export const T_SOYUZ = U(7, 15, 12, 20, 0);
export const T_APOLLO = U(7, 15, 19, 50, 0);
export const T_CAPTURE = U(7, 17, 16, 9, 9);
export const T_HATCH1 = U(7, 17, 16, 31);
export const T_HATCH3 = U(7, 17, 19, 17, 26);
export const T_UNDOCK1 = U(7, 19, 12, 3, 20);
export const T_DOCK2 = U(7, 19, 12, 33, 39);
export const T_UNDOCK2 = U(7, 19, 15, 26, 12);

const pad = (n) => String(n).padStart(2, '0');
export const civil = (t, off = 0) => {
  const d = new Date((t + off * 3600) * 1000);
  return {date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/1975`, hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, hms: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`};
};
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  return `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

// ------------------------------------------------------------ the Sun: the subsolar point at a UTC time (NOAA's low-
// precision formulas, < 0.1 deg; ignores the 223 km parallax)
export function subsolar(t) {
  const jd = t / 86400 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * D2R;
  const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 0.0000004 * n) * D2R;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const gmst = ((280.46061837 + 360.98564736629 * n) % 360) * D2R;
  let lon = (ra - gmst) / D2R;
  lon = ((((lon + 180) % 360) + 360) % 360) - 180;
  return {lat: dec / D2R, lon};
}

// ------------------------------------------------------------ the ground track near each event (FACTS §9: a fitted
// circular orbit, ±1-2 deg [E]); from an anchor point, along the great circle at the track's heading
const gc = (lat, lon, h, km) => {
  const d = km / 6371;
  const a = lat * D2R;
  const b = lon * D2R;
  const hh = h * D2R;
  const la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(hh));
  const lo = b + Math.atan2(Math.sin(hh) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la));
  return {lat: la / D2R, lon: ((((lo / D2R + 180) % 360) + 360) % 360) - 180};
};
const bearing = (a, b) => {
  const [p1, l1, p2, l2] = [a[0] * D2R, a[1] * D2R, b[0] * D2R, b[1] * D2R];
  return Math.atan2(Math.sin(l2 - l1) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(l2 - l1)) / D2R;
};
const dist = (a, b) => {
  const [p1, l1, p2, l2] = [a[0] * D2R, a[1] * D2R, b[0] * D2R, b[1] * D2R];
  return 6371 * Math.acos(Math.sin(p1) * Math.sin(p2) + Math.cos(p1) * Math.cos(p2) * Math.cos(l2 - l1));
};
// ground speed from the two docking points (capture -> hard dock, 171 s) [D]; the same speed is used elsewhere
const CAP = [45.2, -9.8];
const HARD = [49.6, 4.3];
export const GROUND_KMS = dist(CAP, HARD) / 171;
const H_DOCK = bearing(CAP, HARD);
// [anchor time, lat, lon, heading deg]; headings for the 19 Jul points from the 51.8 deg track's shape [D/E]
const ANCHORS = {
  dock: [T_CAPTURE, ...CAP, H_DOCK],
  transfer: [T_HATCH3, 49.17, 5.79, 128], // southbound over Metz [S SP-4209 point; heading D]
  eclipse: [T_UNDOCK1, -49.8, -80, 48],
  redock: [T_DOCK2, 35, 14, 62],
};
/** the sub-satellite point and heading at a time, from the nearest anchor of a sequence */
export function groundAt(key, t) {
  const [t0, lat, lon, h] = ANCHORS[key];
  const p = gc(lat, lon, h, GROUND_KMS * (t - t0));
  return {...p, h};
}

// ------------------------------------------------------------ dock: the last 45 m (MODEL profile), then the APAS steps
export const APAS_STROKE = 0.3; // the guide ring's travel [M: not published, FACTS §3]
export const DOCK = {
  r0: 45, s0: 180, vC: 0.25, // closing at 0.25 m/s at contact [S]
  bounce: 4, // the attenuators take the impact: the ring pushed in, rebounds, damps (MODEL)
  retract0: 127, retract1: 162, // retraction 35 s, done 16:11:51 [S]
  hooks0: 163, hooks1: 171, // 8 s [S]
};
const kD = (DOCK.r0 - DOCK.vC * DOCK.s0) / (DOCK.s0 * DOCK.s0);
/** c: seconds from contact (negative before). range = the gap between the two APAS interface planes (m); guide =
 * the DM ring's extension 0..1 */
export function dockAt(c) {
  const s = Math.max(0, -c);
  let range;
  let guide = 1;
  let capture = 0;
  let hooks = 0;
  if (c < 0) range = APAS_STROKE + Math.min(DOCK.r0 * 1.5, DOCK.vC * s + kD * s * s);
  else {
    capture = smoother(c / 0.6);
    // the ring is pushed in by the craft's momentum and comes back, damped (MODEL)
    const push = 0.09 * Math.exp(-c / 1.6) * Math.sin(Math.min(Math.PI, c * 1.3)) + 0.03 * Math.exp(-c / 3) * (c > Math.PI / 1.3 ? -Math.sin((c - Math.PI / 1.3) * 1.6) : 0);
    const rk = smoother((c - DOCK.retract0) / (DOCK.retract1 - DOCK.retract0));
    range = (APAS_STROKE - push) * (1 - rk);
    guide = range / APAS_STROKE;
    hooks = smoother((c - DOCK.hooks0) / (DOCK.hooks1 - DOCK.hooks0));
  }
  const v = c < 0 ? DOCK.vC + 2 * kD * s : 0;
  const t = T_CAPTURE + c;
  const step = c < 0 ? 'approach' : c < 8 ? 'capture' : c < DOCK.retract0 ? 'wait' : c < DOCK.retract1 ? 'retract' : c < DOCK.hooks1 ? 'hooks' : 'hard';
  const phase = {
    approach: 'APOLLO TIẾN LẠI · VÒNG DẪN HƯỚNG CỦA DM ĐÃ ĐẨY RA',
    capture: 'CHẠM · 3 CHỐT BẮT GIỮ KHÓA LẠI · GIẢM CHẤN HẤP THỤ VA CHẠM',
    wait: 'GHÉP MỀM · CHỜ DAO ĐỘNG TẮT HẲN',
    retract: 'RÚT VÒNG DẪN HƯỚNG: KÉO HAI TÀU SÁT LẠI (35 S)',
    hooks: '8 MÓC KẾT CẤU ĐÓNG (8 S)',
    hard: 'GHÉP CỨNG · HAI TÀU THÀNH MỘT',
  }[step];
  return {s: c, t, range, guide, capture, hooks, v, step, date: civil(t).date, clock: civil(t).hms, phase, gnd: groundAt('dock', t)};
}

// ------------------------------------------------------------ transfer: the airlock, step by step
// pressures in mm Hg [S]: Apollo 258 (5 psi, pure O2); Soyuz lowered to ≈510 (10 psi, ≈33 % O2); the DM raised with
// N2 from 255 to 490, then equalised with the Soyuz at ≈510
export const P = {apollo: 258, soyuz: 510, dm0: 255, dmN2: 490, soyuzO2: 0.33};
export const TRANSFER_STEPS = [
  ['MỞ CỬA 1', 'ĐƯỜNG HẦM APOLLO · 16:31'],
  ['THÁO ĐẦU DÒ, PHỄU', 'MỞ LỐI ĐI Ø 0,8 M'],
  ['HAI NGƯỜI VÀO DM', 'ĐÓNG CỬA 2 SAU LƯNG'],
  ['BƠM NITƠ VÀO DM', '255 → 490 MM HG'],
  ['CÂN BẰNG VỚI SOYUZ', '≈510 MM HG · THỬ KÍN'],
  ['MỞ CỬA 4 RỒI CỬA 3', '19:17:26 UTC'],
];
/** s: 0 (all shut, the DM at Apollo's pressure) .. 6 (hatch 3 open, the handshake) */
export function transferAt(s) {
  const k = (a) => smoother((s - a) / 0.8);
  const hatch1 = k(0.2);
  const probeOut = k(1.1);
  const crew = k(2.0);
  const hatch2 = k(2.0) - k(2.6); // open while the two go in, shut behind them
  const n2 = k(3.0);
  const eq = k(4.0);
  const hatch3 = k(5.0);
  const dm = P.dm0 + (P.dmN2 - P.dm0) * n2 + (P.soyuz - P.dmN2) * eq;
  // the DM's O2 fraction: before the N2, ≈78 % [S MER: mixed with the launch gas]; after, the O2 held (≈200 mm Hg) in
  // the bigger total (D)
  const pO2 = 0.78 * P.dm0;
  const o2 = pO2 / dm;
  const i = clamp(Math.floor(s), 0, 5);
  const t = s < 5 ? null : T_HATCH3;
  return {
    s,
    step: i,
    hatch1,
    probeOut,
    crew,
    hatch2,
    hatch3: hatch3,
    hatch4: k(4.7),
    dm,
    o2,
    t: t ?? T_HATCH3,
    date: '17/07/1975',
    clock: s < 1 ? '16:31 UTC · MỞ CỬA 1' : s < 5 ? 'GIỜ CÁC BƯỚC GIỮA: KHÔNG CÔNG BỐ' : '19:17:26 UTC · TRÊN THÀNH PHỐ METZ, PHÁP',
    phase: s < 3 ? 'APOLLO THỞ OXY NGUYÊN CHẤT 5 PSI · SOYUZ ĐÃ HẠ XUỐNG ≈10 PSI' : s < 5 ? 'DM LÀ BUỒNG CHUYỂN ÁP: NÂNG ÁP BẰNG NITƠ' : 'CỬA MỞ · STAFFORD VÀ LEONOV BẮT TAY',
    gnd: groundAt('transfer', T_HATCH3),
  };
}

// ------------------------------------------------------------ eclipse: the first undocking and the artificial eclipse
// the moves [S MER 6.1.9]: coast 15 s, thrust 3 s, coast 12 s, thrust 4 s, coast 206 s at ≈1 m/s; the speeds before
// and between: springs ≈0.12 m/s and 0.45 m/s after the first thrust [E], so the range at 240 s is ≈217 m (end ≈220 m
// [S])
const SEG = [
  [0, 15, 0.12, 0.12],
  [15, 18, 0.12, 0.45],
  [18, 30, 0.45, 0.45],
  [30, 34, 0.45, 1.0],
  [34, 240, 1.0, 1.0],
];
const sepAt = (c) => {
  let d = 0;
  for (const [a, b, v0, v1] of SEG) {
    if (c <= a) break;
    const u = Math.min(c, b) - a;
    const acc = (v1 - v0) / (b - a);
    d += v0 * u + 0.5 * acc * u * u;
  }
  if (c > 240) d += 1.0 * (c - 240);
  return d;
};
export const ECL = {end: 240, dock2: T_DOCK2 - T_UNDOCK1, v2: 0.16, sunDeg: 0.53, smD: 3.9};
/** c: seconds from the first undocking (negative before); after the eclipse the clock jumps to the second docking */
export function eclipseAt(c) {
  const redock = c > ECL.end + 60;
  const t = T_UNDOCK1 + c;
  let range;
  let hooks = 1;
  let guideS = 0;
  let guide = 0;
  if (!redock) {
    range = c < 0 ? 0 : sepAt(c);
    hooks = c < -8 ? 1 : 1 - smoother((c + 8) / 8);
    guide = c < 0 ? 0 : 0;
  } else {
    const s = ECL.dock2 - c; // seconds to contact
    range = s > 0 ? APAS_STROKE + ECL.v2 * s : APAS_STROKE * (1 - smoother((-s - 5) / 30));
    guideS = s > 0 ? 1 : range / APAS_STROKE;
    hooks = smoother((-s - 36) / 8);
  }
  // the Apollo craft's angular size seen from the Soyuz window against the Sun's (0.53 deg)
  const sepM = Math.max(0.5, range);
  const smDeg = (ECL.smD / sepM) / D2R;
  const step = redock ? (ECL.dock2 - c > 0 ? 'back' : 'dock2') : c < 0 ? 'still' : c < 120 ? 'away' : c < ECL.end ? 'shadow' : 'done';
  const phase = {
    still: 'ĐỘNG CƠ APOLLO HƯỚNG VỀ MẶT TRỜI · MỞ 8 MÓC',
    away: 'APOLLO LÙI RA ≈1 M/S DỌC ĐƯỜNG NẮNG',
    shadow: 'BÓNG APOLLO PHỦ LÊN SOYUZ · CHỤP VẦNG SÁNG QUANH MẶT TRỜI',
    done: 'HẾT THÍ NGHIỆM Ở 220 M',
    back: 'APOLLO QUAY LẠI · LẦN NÀY SOYUZ CHỦ ĐỘNG',
    dock2: 'GHÉP LẦN HAI · VÒNG CỦA SOYUZ TỰ RÚT VÀO',
  }[step];
  return {
    s: c,
    t,
    range,
    sep: range,
    hooks,
    guide,
    guideS,
    smDeg,
    cover: smDeg / ECL.sunDeg,
    step,
    redock,
    date: civil(t).date,
    clock: civil(t).hms,
    phase,
    gnd: groundAt(redock ? 'redock' : 'eclipse', t),
    sunrise: !redock,
  };
}
export {vn};
