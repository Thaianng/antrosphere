// Mir (1986-2001): the clocks and readouts of the page. Every number: mir-shared/FACTS.md. No three.js in here.
// Four sequences, each with its own clock:
//   orbit   minutes from the moment the ground point crosses 16° N over Vietnam on an ascending pass (the 1998 station;
//           the pass and its date are an ILLUSTRATION [M]: the Sun from the solar ephemeris so day and night fall where
//           the geometry puts them)
//   build   the assembly, in decimal years from the Core's launch (19 Feb 1986) to Priroda's Lyappa swing (27 Apr 1996):
//           every module flies in to its port, the Lyappa arm swings it to a lateral port (FACTS §1)
//   tour    metres along the walk through the Core (node -> control post -> wardroom -> the hatch into Kvant-1)
//   crash   seconds from Progress M-34's impact on Spektr, 25 Jun 1997 ≈09:18 UTC (FACTS §5)
export const RE = 6371e3;
export const ALT = 390e3; // 1996-98 operating altitude ~350-400 km [E FACTS §4]; 390 km chosen [M]
export const INCL = 51.6; // [S]
const MU = 3.986004418e14;
export const PERIOD = (2 * Math.PI * Math.sqrt((RE + ALT) ** 3 / MU)) / 60; // min [D] ≈ 92.2
export const SPEED = Math.sqrt(MU / (RE + ALT)) / 1000; // km/s [D] ≈ 7.68
const D2R = Math.PI / 180;
const wrap = (l) => ((((l + 180) % 360) + 360) % 360) - 180;
export const RHO = Math.asin(RE / (RE + ALT));
export const HORIZON = Math.sqrt((RE + ALT) ** 2 - RE ** 2) / 1000;

const pad = (n) => String(n).padStart(2, '0');
// the illustrative pass: 20 Feb 1998, Mir's 12th year in orbit, 10:00 local mean time at 107° E = 02:52 UTC [M]
export const T_VN = Date.UTC(1998, 1, 20, 2, 52, 0) / 1000;
export const civil = (t, off = 0) => {
  const d = new Date((t + off * 3600) * 1000);
  return {date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`, hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, hms: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`};
};

// ------------------------------------------------------------ the Sun (low-precision ephemeris, ~0.01°)
export function subsolar(t) {
  const d = t / 86400 + 2440587.5 - 2451545.0;
  const L = ((280.46 + 0.9856474 * d) % 360) * D2R;
  const g = ((357.528 + 0.9856003 * d) % 360) * D2R;
  const lam = L + 1.915 * D2R * Math.sin(g) + 0.02 * D2R * Math.sin(2 * g);
  const eps = (23.439 - 4e-7 * d) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = ((280.46061837 + 360.98564736629 * d) % 360) * D2R;
  return {lat: dec / D2R, lon: wrap((ra - gmst) / D2R)};
}
const unitLL = (lat, lon) => [Math.cos(lat * D2R) * Math.cos(lon * D2R), Math.cos(lat * D2R) * Math.sin(lon * D2R), Math.sin(lat * D2R)];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function localAxes(lat, lon, h) {
  const a = lat * D2R;
  const b = lon * D2R;
  const Up = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
  const E = [-Math.sin(b), Math.cos(b), 0];
  const N = cross(Up, E);
  const F = N.map((n, i) => n * Math.cos(h * D2R) + E[i] * Math.sin(h * D2R));
  return {F, Up, Z: cross(F, Up)};
}

// ------------------------------------------------------------ the ground track (circular orbit, the Earth turning under it)
export const VN = {lat: 16.0, lon: 107.0};
const SID = 360 / 86164.0905;
const U_VN = Math.asin(Math.sin(VN.lat * D2R) / Math.sin(INCL * D2R));
const lonOf = (u) => Math.atan2(Math.cos(INCL * D2R) * Math.sin(u), Math.cos(u)) / D2R;
const NODE = VN.lon - lonOf(U_VN);
/** sub-point and heading at s seconds from the crossing (t0: the epoch of the crossing) */
export function trackAt(s) {
  const u = U_VN + (2 * Math.PI * s) / (PERIOD * 60);
  const lat = Math.asin(Math.sin(INCL * D2R) * Math.sin(u)) / D2R;
  const lon = wrap(NODE + lonOf(u) - SID * s);
  const u2 = u + (2 * Math.PI) / (PERIOD * 60);
  const la2 = Math.asin(Math.sin(INCL * D2R) * Math.sin(u2));
  const lo2 = (NODE + lonOf(u2) - SID * (s + 1)) * D2R;
  const a = lat * D2R;
  const dl = lo2 - lon * D2R;
  const h = Math.atan2(Math.sin(dl) * Math.cos(la2), Math.cos(a) * Math.sin(la2) - Math.sin(a) * Math.cos(la2) * Math.cos(dl)) / D2R;
  return {lat, lon, h};
}
/** the Sun in the orbit frame (x velocity, y zenith, z right) at s seconds from the crossing, epoch t0 */
export function sunAt(s, t0 = T_VN) {
  const p = trackAt(s);
  const ss = subsolar(t0 + s);
  const S = unitLL(ss.lat, ss.lon);
  const {F, Up, Z} = localAxes(p.lat, p.lon, p.h);
  return [dot(S, F), dot(S, Up), dot(S, Z)];
}
export const shadowAt = (s, t0 = T_VN) => -sunAt(s, t0)[1] > Math.cos(RHO);
export const EDGES = (() => {
  const out = {set: null, rise: null};
  let prev = shadowAt(-PERIOD * 30);
  for (let m = -PERIOD / 2; m <= PERIOD / 2 + 1e-6; m += 0.05) {
    const sh = shadowAt(m * 60);
    if (sh && !prev && out.set === null && m > 0) out.set = m;
    if (!sh && prev && out.rise === null && m < 0) out.rise = m;
    prev = sh;
  }
  return out;
})();
export const NIGHT_MIN = EDGES.set !== null && EDGES.rise !== null ? PERIOD - (EDGES.set - EDGES.rise) : 0;
export const BETA = Math.asin(sunAt(0)[2]) / D2R;
export const gcKm = (a, b) => (Math.acos(Math.min(1, Math.max(-1, dot(unitLL(a.lat, a.lon), unitLL(b.lat, b.lon))))) * RE) / 1000;
export const PLACES = {
  hs: {lat: 16.5, lon: 112.0},
  ts: {lat: 9.6, lon: 114.2},
  hn: {lat: 21.03, lon: 105.85},
  hcm: {lat: 10.78, lon: 106.7},
};

// ------------------------------------------------------------ orbit: minutes from the crossing
export function orbitAt(c) {
  const s = c * 60;
  const t = T_VN + s;
  const p = trackAt(s);
  const sun = sunAt(s);
  const night = shadowAt(s);
  let next;
  let to;
  if (night) {
    next = 'BÌNH MINH';
    to = EDGES.rise + (c > 0 ? PERIOD : 0) - c;
  } else {
    next = 'HOÀNG HÔN';
    to = EDGES.set + (c > EDGES.set ? PERIOD : 0) - c;
  }
  const hn = civil(t, 7);
  const phase = night ? 'TRONG BÓNG TỐI TRÁI ĐẤT · TRẠM CHẠY BẰNG ẮC QUY' : Math.abs(c) < 4 ? 'ĐANG BAY QUA VIỆT NAM (MINH HỌA)' : 'BAN NGÀY · CÁNH PIN QUAY THEO MẶT TRỜI';
  return {s: c, t, p, sun, night, next, to, date: civil(t).date, clock: civil(t).hms, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, phase, dHS: gcKm(p, PLACES.hs)};
}

// ------------------------------------------------------------ the assembly (FACTS §1.1-1.3), decimal years
/** decimal year of a UTC date */
export const yearOf = (y, mo, d, h = 0, mi = 0) => {
  const t = Date.UTC(y, mo - 1, d, h, mi);
  const a = Date.UTC(y, 0, 1);
  const b = Date.UTC(y + 1, 0, 1);
  return y + (t - a) / (b - a);
};
const HOUR = 1 / (365.25 * 24);
const DAY = 24 * HOUR;
// an arrival: the module flies the last part of its approach over ~2 days of the clock (the film slows the clock there)
const arrive = (t, port) => ({kind: 'arrive', t0: t - 2 * DAY, t1: t, port});
// a Lyappa swing from the axial port to `to` over ~1 h (undock -> redock: 60-94 min [S FACTS §2])
const swing = (t, to, dur = 1) => ({kind: 'swing', t0: t, t1: t + dur * HOUR, to});
const unswing = (t, from, dur = 1.5) => ({kind: 'unswing', t0: t, t1: t + dur * HOUR, from});
const dock = (t, port) => ({kind: 'dock', t0: t, t1: t, port});
/** module -> {home: its port in the 1998 build, steps: in time order} */
export const PORTS = {
  'Kvant-1': {home: 'aft', steps: [arrive(yearOf(1987, 4, 9, 0, 35), 'aft')]},
  'Kvant-2': {home: '+Y', steps: [arrive(yearOf(1989, 12, 6, 12, 21), 'ax'), swing(yearOf(1989, 12, 8, 7, 19), '+Y'), dock(yearOf(1989, 12, 8, 8, 19), '+Y')]},
  Kristall: {
    home: '-Z',
    steps: [
      arrive(yearOf(1990, 6, 10, 10, 47), 'ax'),
      swing(yearOf(1990, 6, 11, 8, 0), '-Y'), // time not found [E FACTS §1.1]
      dock(yearOf(1990, 6, 11, 9, 30), '-Y'),
      unswing(yearOf(1995, 5, 26, 23, 7), '-Y'),
      dock(yearOf(1995, 5, 27, 0, 36), 'ax'),
      swing(yearOf(1995, 5, 30, 8, 0), '-Z'), // 30 May, third attempt [S MMC]; hour [E]
      dock(yearOf(1995, 5, 30, 9, 30), '-Z'),
      unswing(yearOf(1995, 6, 10, 8, 0), '-Z'),
      dock(yearOf(1995, 6, 10, 9, 30), 'ax'),
      swing(yearOf(1995, 7, 17, 2, 51), '-Z', 1.5),
      dock(yearOf(1995, 7, 17, 4, 20), '-Z'),
    ],
  },
  Spektr: {home: '-Y', steps: [arrive(yearOf(1995, 6, 1, 0, 56), 'ax'), swing(yearOf(1995, 6, 2, 19, 53), '-Y'), dock(yearOf(1995, 6, 2, 21, 0), '-Y')]},
  Priroda: {home: '+Z', steps: [arrive(yearOf(1996, 4, 26, 12, 42), 'ax'), swing(yearOf(1996, 4, 27, 8, 32), '+Z', 1.57), dock(yearOf(1996, 4, 27, 10, 6), '+Z')]},
};
export const YEAR0 = yearOf(1986, 2, 19, 21, 28);
export const YEAR_END = yearOf(1996, 4, 27, 12, 0);
// hardware fitted later (name pattern, from year[, until]) [S FACTS / MIR-FACTS]
export const LATER = [
  [/^Core dorsal|array_Core dorsal/, yearOf(1987, 6, 16)],
  [/Kvant-1 array support/, yearOf(1991, 1, 7)],
  [/^Strela crane 1/, yearOf(1991, 1, 7)],
  [/^pivot_Sofora|^Sofora base/, yearOf(1991, 7, 26)],
  [/^VDU/, yearOf(1992, 9, 15)],
  [/^Rapana|^pivot_Rapana/, yearOf(1993, 9, 16)],
  [/Kvant-1 Russian array|Kvant-1 ex-Kristall array/, yearOf(1995, 5, 17)],
  [/^pivot_sep_Docking_Module/, yearOf(1995, 11, 15, 6, 27)],
  [/^Strela crane 2/, yearOf(1996, 3, 15)],
  [/Kvant-1 MCSA/, yearOf(1996, 5, 25)],
  [/^pivot_Travers|^Travers hinge/, yearOf(1996, 6, 13)],
];
// what happens in the assembly, for the console: [year, title, detail, modules, mass t, volume m³]
export const BUILD_EVENTS = [
  [YEAR0, 'PHÓNG KHỐI LÕI', 'TÊN LỬA PROTON · BAIKONUR · 19/2/1986', 1, 20.4, 90],
  [yearOf(1987, 4, 9, 0, 35), 'KVANT-1 GHÉP ĐUÔI', 'TRƯỢT QUA LẦN ĐẦU CÁCH 10 M · KẸT TÚI RÁC Ở CỬA', 2, 31.5, 130],
  [yearOf(1989, 12, 6, 12, 21), 'KVANT-2 ĐẾN', 'GHÉP CỬA TRƯỚC, RỒI CÁNH TAY LYAPPA XOAY SANG +Y', 3, 51, 191],
  [yearOf(1990, 6, 10, 10, 47), 'KRISTALL ĐẾN', 'LÒ NUNG VẬT LIỆU · XOAY SANG −Y NGÀY 11/6', 4, 71, 252],
  [yearOf(1995, 5, 26, 23, 7), 'KRISTALL DỜI CHỖ', 'NHƯỜNG CỬA CHO SPEKTR · 4 LẦN DỜI TRONG NĂM 1995', 4, 71, 252],
  [yearOf(1995, 6, 1, 0, 56), 'SPEKTR ĐẾN', '4 CÁNH PIN · ĐỒ THÍ NGHIỆM CỦA MỸ · XOAY SANG −Y', 5, 90.6, 314],
  [yearOf(1995, 6, 10), 'KRISTALL RA CỬA TRƯỚC', 'ĐÓN TÀU CON THOI ATLANTIS 29/6/1995', 5, 90.6, 314],
  [yearOf(1995, 7, 17, 2, 51), 'KRISTALL XUỐNG −Z', 'CÁNH TAY LYAPPA XOAY LẦN THỨ 5', 5, 90.6, 314],
  [yearOf(1995, 11, 15, 6, 27), 'MÔ-ĐUN GHÉP NỐI', 'TÀU CON THOI STS-74 MANG LÊN, GẮN VÀO KRISTALL', 6, 94.7, 320],
  [yearOf(1996, 4, 26, 12, 42), 'PRIRODA ĐẾN', 'MÔ-ĐUN CUỐI: QUAN SÁT TRÁI ĐẤT · XOAY SANG +Z', 7, 114.4, 386],
];
export function buildAt(y) {
  let e = BUILD_EVENTS[0];
  for (const x of BUILD_EVENTS) if (y >= x[0] - 3 * DAY) e = x;
  const yr = Math.floor(y);
  const t = Date.UTC(yr, 0, 1) + (y - yr) * (Date.UTC(yr + 1, 0, 1) - Date.UTC(yr, 0, 1));
  const d = new Date(t);
  const date = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  return {s: y, year: y, date, title: e[1], detail: e[2], mods: e[3], mass: e[4], vol: e[5], phase: `${e[1]} · ${e[2]}`, days: (y - YEAR0) * 365.25};
}

// ------------------------------------------------------------ the Core walk: metres along it (stations from craft.js)
export const ZONES = [
  {k: 'node', name: 'NÚT GHÉP', sub: 'QUẢ CẦU 5 CỬA · 4 CỬA SỔ', d: 2.2, col: 'XANH LÁ'},
  {k: 'post', name: 'KHU ĐIỀU KHIỂN', sub: 'BÀN "PLUTON", TRẠM LÁI TORU', d: 2.9, col: 'SÀN XANH ĐẬM, TƯỜNG XANH NHẠT'},
  {k: 'wardroom', name: 'KHU SINH HOẠT', sub: 'BÀN ĂN, 2 CABIN, MÁY TẬP', d: 4.15, col: 'SÀN NÂU, TƯỜNG VÀNG'},
  {k: 'aft', name: 'ĐƯỜNG HẦM SAU', sub: 'SANG KVANT-1', d: 2.0, col: ''},
];
export const CORE = {L: 13.13, d: 4.15, kg: 20400, vol: 90, free: 76, windows: 14};
export const P_MMHG = 750; // normal cabin pressure ~750 mm Hg [S FACTS §5]

// ------------------------------------------------------------ the collision: seconds from impact (FACTS §5)
export const T_CRASH = Date.UTC(1997, 5, 25, 9, 18, 0) / 1000; // ≈09:18 UTC [S NASA], ±5 min
// station pressure (mm Hg): 750 -> bottomed 675 when the hatch was closed (09:38) -> 692 [S]; the curve between is a
// smooth MODEL through those points. Spektr: 480 at 09:28 [S], then on down (MODEL)
const lerp = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
export const pStation = (s) => (s <= 0 ? 750 : s <= 1200 ? 750 - 75 * (1 - Math.exp(-s / 520)) / (1 - Math.exp(-1200 / 520)) : lerp(675, 692, (s - 1200) / 1800));
export const pSpektr = (s) => (s <= 0 ? 750 : s <= 600 ? 750 - 270 * (1 - Math.exp(-s / 380)) / (1 - Math.exp(-600 / 380)) : Math.max(0, 480 * Math.exp(-(s - 600) / 900)));
export function crashAt(c) {
  const t = T_CRASH + c;
  const hn = civil(t, 7);
  let phase;
  if (c < -40) phase = 'PROGRESS M-34 LAO VỀ TRẠM · LÁI TAY BẰNG TORU, TẮT RADAR KURS';
  else if (c < 0) phase = 'PHANH QUÁ MUỘN · TÀU 7 TẤN TRƯỢT QUA CỬA GHÉP';
  else if (c < 60) phase = 'VA VÀO CÁNH PIN SPEKTR, BẺ TẤM TẢN NHIỆT, THỦNG VỎ';
  else if (c < 1200) phase = 'KHÔNG KHÍ XÌ RA · CẮT DÂY CÁP ĐỂ ĐÓNG CỬA SPEKTR';
  else phase = 'CỬA SPEKTR ĐÃ ĐÓNG (09:38) · MẤT MỘT NỬA ĐIỆN';
  return {s: c, t, p: pStation(c), pS: pSpektr(c), phase, date: '25/06/1997', clock: civil(t).hms, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, closed: c >= 1200, spin: c > 0 && c < 1200 ? 1 : c >= 1200 ? 1 : 0, power: c > 0 ? 50 : 100};
}
/** Progress M-34's path in the page frame (x velocity, y zenith, z right), seconds from impact -> [x, y, z] [M]:
 *  from above and behind toward Kvant-1's aft port, braked too late, slid forward past the station's −Y side and hit the
 *  upward (+Z) array of Spektr, then the radiator and the hull near its base, and drifted off */
export const CRASH_PATH = [
  [-95, [-70, 60, -12]],
  [-60, [-40, 34, -10]],
  [-30, [-14, 21, -9]],
  [-10, [4, 14, -8.3]],
  [0, [10.8, 9.3, -8.0]],
  [2.5, [11.5, 3.3, -8.4]],
  [6, [13.5, 3.7, -11.5]],
  [40, [22, 9, -22]],
  [120, [40, 18, -48]],
];
