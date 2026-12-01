// Solar Orbiter, everything as a function of one clock per sequence (sources: FACTS.md in this folder; orbits from
// JPL Horizons, ESA's trajectory for -144, read 01/12/2026).
//
// periAt(s): the 7 February 2027 perihelion (PLANNED), the first at 0.28 AU; s in seconds from perihelion.
//   A Kepler orbit with Horizons' osculating elements of 15 Jan 2027: a = 0.5520 AU, e = 0.4912 (q = 0.2808 AU,
//   P = 149.8 d), perihelion JD 2461443.4096 TDB (07/02/2027 ~21:49 UTC). Flux = 1,361 W/m2 / r^2. The shield front
//   temperature scales as r^-1/2 from 500 C at 0.28 AU (MODEL: a black plate in radiative balance), the array tilt
//   keeps the cells' flux near the 0.5 AU level (MODEL: no as-flown schedule is published).
// metisAt(s): 2026, s in seconds from 27 Feb 2026 00:00 UTC. The Metis door: closed, failed to open on 27 Feb, stuck at
//   ~12 deg on 8 Mar, reopened on 26 May at 0.90 AU [METIS]. The door's full travel is not published: drawn to 90 deg
//   (MODEL). Distance from the Sun: a Horizons table at 2-day steps from 22 Feb 2026.
// venusAt(s): the fifth Venus flyby, 24 Dec 2026 (PLANNED), s from closest approach 22:58:58 UTC. A two-body
//   hyperbola through Horizons' closest approach: r_p = 6,996.9 km (945 km up), v_inf = 18.46 km/s [D: Horizons vectors
//   at 23:20 UTC]. Inclination to the solar equator 17 -> 24 deg [ESA-PF].
// polesAt(s): the mission's tilt, s in days from launch (10 Feb 2020). Inclination steps at each Venus flyby
//   (FACTS 6a/6b): <= 8 deg until 18 Feb 2025, 17 deg, 24 deg from 24 Dec 2026, 33 deg from 10 Jun 2029.
export const D2R = Math.PI / 180;
export const AU = 149597870.7e3; // m
export const GMS = 1.32712440018e20; // m3/s2
export const GMV = 3.24859e14; // m3/s2 (Venus)
export const RV = 6051.8e3; // m
export const RSUN = 695700e3; // m
export const S0 = 1361; // W/m2 at 1 AU

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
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
// a calendar date from a JS epoch (ms) in UTC: dd/mm/yyyy
export const dmy = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

/** Kepler: true anomaly and radius at time s from perihelion */
export function kepler(a, e, s, GM = GMS) {
  const n = Math.sqrt(GM / (a * a * a));
  const Mn = n * s;
  let E = Mn;
  for (let i = 0; i < 30; i++) E -= (E - e * Math.sin(E) - Mn) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const v = Math.sqrt(GM * (2 / r - 1 / a));
  return {nu, r, v, E};
}

// ------------------------------------------------------------ perihelion, 7 Feb 2027 (planned)
export const PERI = {a: 0.552 * AU, e: 0.4912, q: 0.2808, P: 149.8, utc: 21 * 3600 + 49 * 60, ms: Date.UTC(2027, 1, 7, 21, 49), shieldT: 500, area: 6.29, pre: -20 * 86400, post: 20 * 86400};
export function periAt(s) {
  const k = kepler(PERI.a, PERI.e, s);
  const rau = k.r / AU;
  const flux = S0 / (rau * rau);
  const ang = 2 * Math.asin(RSUN / k.r) / D2R; // the Sun's angular diameter, deg
  const tK = (PERI.shieldT + 273.15) * Math.sqrt(PERI.q / rau);
  // array tilt (MODEL): cos(tilt) = flux at 0.5 AU / flux now, capped at the face-on angle
  const tilt = Math.acos(clamp((rau / 0.5) ** 2, 0, 1)) / D2R;
  const days = s / 86400;
  let phase;
  if (days < -6) phase = 'LAO VỀ PHÍA MẶT TRỜI · MỖI NGÀY NẮNG MẠNH THÊM';
  else if (days < -0.5) phase = 'CÁNH PIN NGHIÊNG DẦN VỀ GẦN NHƯ NẰM NGANG VỚI TIA NẮNG';
  else if (days < 0.5) phase = 'ĐIỂM GẦN NHẤT: 0,28 AU, 42 TRIỆU KM · GẦN HƠN SAO THỦY';
  else phase = 'RỜI XA · TẤM KHIÊN NGUỘI DẦN';
  return {s, date: dmy(PERI.ms + s * 1000), clock: hms(PERI.utc, s), days, r: k.r, rau, v: k.v, nu: k.nu, flux, xEarth: flux / S0, ang, tC: tK - 273.15, power: flux * PERI.area, tilt, phase, planned: true};
}

// ------------------------------------------------------------ the Metis door, 2026
const MT_R = [0.3612, 0.339, 0.32, 0.3054, 0.2965, 0.2943, 0.2989, 0.3098, 0.3261, 0.3464, 0.3694, 0.3942, 0.42, 0.4462, 0.4723, 0.4981, 0.5234, 0.5481, 0.572, 0.5951, 0.6173, 0.6387, 0.6591, 0.6787, 0.6974, 0.7152, 0.7321, 0.7482, 0.7634, 0.7777, 0.7912, 0.8039, 0.8157, 0.8268, 0.837, 0.8464, 0.8551, 0.863, 0.8701, 0.8764, 0.882, 0.8868, 0.8908, 0.8942, 0.8967, 0.8986, 0.8996, 0.9, 0.8996, 0.8984, 0.8965, 0.8939, 0.8905, 0.8864, 0.8815, 0.8759, 0.8695, 0.8623, 0.8544, 0.8457, 0.8361, 0.8258, 0.8147, 0.8028, 0.7901, 0.7765, 0.7621]; // [HZ] from 22 Feb 2026, 2 d steps
export const METIS = {ms: Date.UTC(2026, 1, 27), stuck: 9, reopen: 88, science: 122, angle: 12, open: 90, pre: -5 * 86400, post: 125 * 86400};
export function metisAt(s) {
  const days = s / 86400;
  const i = (days + 5) / 2;
  const j = clamp(Math.floor(i), 0, MT_R.length - 2);
  const f = clamp(i - j, 0, 1);
  const rau = MT_R[j] + (MT_R[j + 1] - MT_R[j]) * f;
  // the door: closed; tries to open on day 0 and fails; on day 9 (8 Mar) moves ~12 deg and sticks; day 88 (26 May) opens
  let door = 0;
  let state = 'ĐÓNG';
  if (days >= 0 && days < 0.2) {
    door = 3 * Math.sin((days / 0.2) * Math.PI);
    state = 'LỆNH MỞ · KHÔNG MỞ ĐƯỢC';
  } else if (days >= METIS.stuck && days < METIS.reopen) {
    door = METIS.angle * smooth((days - METIS.stuck) / 0.3);
    state = 'KẸT Ở ~12°';
  } else if (days >= METIS.reopen) {
    door = METIS.angle + (METIS.open - METIS.angle) * smooth((days - METIS.reopen) / 0.6);
    state = days < METIS.science ? 'ĐÃ MỞ · KIỂM TRA LẠI' : 'ĐÃ MỞ · METIS LÀM VIỆC LẠI';
  } else if (days >= 0.2) state = 'ĐÓNG · KHÔNG CHỊU MỞ';
  let phase;
  if (days < 0) phase = 'THÁNG 2/2026 · TÀU LAO VỀ ĐIỂM GẦN MẶT TRỜI NHẤT';
  else if (days < METIS.stuck) phase = '27/2: CỬA CHE KÍNH METIS KHÔNG CHỊU MỞ';
  else if (days < 40) phase = '8/3: CỬA NHÍCH ~12° RỒI KẸT · VẪN CHE KÍN Ô KÍNH';
  else if (days < METIS.reopen) phase = 'CHỜ TÀU RA XA MẶT TRỜI, NGUỘI ĐI · TÍN HIỆU ĐI MẤT ~15 PHÚT';
  else if (days < METIS.science) phase = '26/5, CÁCH MẶT TRỜI 0,90 AU: CỬA MỞ RA · ĐỔI LUẬT ĐỂ KHÔNG BAO GIỜ ĐÓNG LẠI';
  else phase = '29/6: METIS CHỤP VÀNH NHẬT HOA TRỞ LẠI';
  return {s, date: dmy(METIS.ms + s * 1000), clock: '', days, rau, door, state, phase, flux: S0 / (rau * rau)};
}

// ------------------------------------------------------------ Venus flyby 5, 24 Dec 2026 (planned)
export const VENUS = {rp: 6996.9e3, vinf: 18460, utc: 22 * 3600 + 58 * 60 + 58, ms: Date.UTC(2026, 11, 24, 22, 58, 58), pre: -3600, post: 3600, incl: [17, 24]};
VENUS.vp = Math.sqrt(VENUS.vinf ** 2 + (2 * GMV) / VENUS.rp);
VENUS.e = 1 + (VENUS.rp * VENUS.vinf ** 2) / GMV;
VENUS.a = -GMV / VENUS.vinf ** 2; // negative
/** hyperbolic Kepler: position in the orbit plane (x toward periapsis) at s from periapsis */
export function venusAt(s) {
  const {e} = VENUS;
  const a = -VENUS.a;
  const n = Math.sqrt(GMV / (a * a * a));
  const Mh = n * s;
  let H = Math.asinh(Mh / e);
  for (let i = 0; i < 40; i++) H -= (e * Math.sinh(H) - H - Mh) / (e * Math.cosh(H) - 1);
  const r = a * (e * Math.cosh(H) - 1);
  const x = a * (e - Math.cosh(H));
  const y = a * Math.sqrt(e * e - 1) * Math.sinh(H);
  const v = Math.sqrt(GMV * (2 / r + 1 / a));
  const vx = (-Math.sqrt(GMV * a) * Math.sinh(H)) / r;
  const vy = (Math.sqrt(GMV * a * (e * e - 1)) * Math.cosh(H)) / r;
  const k = smooth((s + 600) / 1200);
  const incl = VENUS.incl[0] + (VENUS.incl[1] - VENUS.incl[0]) * k;
  let phase;
  if (s < -1200) phase = 'KẾ HOẠCH · ĐÊM GIÁNG SINH 24/12/2026 · LAO VỀ SAO KIM';
  else if (s < -120) phase = 'LỰC HẤP DẪN SAO KIM BẺ CONG ĐƯỜNG BAY';
  else if (s < 120) phase = 'GẦN NHẤT: ~945 KM TRÊN NÓC MÂY · 20,8 KM/S';
  else phase = 'QUỸ ĐẠO NGHIÊNG LÊN 24° SO VỚI XÍCH ĐẠO MẶT TRỜI';
  return {s, date: dmy(VENUS.ms + s * 1000), clock: hms(VENUS.utc, s), x, y, vx, vy, r, h: r - RV, v, incl, phase, planned: true};
}

// ------------------------------------------------------------ the climb to the poles (inclination by year)
export const LAUNCH_MS = Date.UTC(2020, 1, 10, 4, 3);
const DAY = (y, m, d) => (Date.UTC(y, m - 1, d) - LAUNCH_MS) / 86400000;
export const GAMS = [
  // [day from launch, name, inclination after (deg) or null (the flyby lowered the perihelion), tag]
  [DAY(2020, 12, 27), 'SAO KIM 1', null, ''],
  [DAY(2021, 8, 9), 'SAO KIM 2', null, ''],
  [DAY(2021, 11, 27), 'TRÁI ĐẤT', null, ''],
  [DAY(2022, 9, 4), 'SAO KIM 3', null, ''],
  [DAY(2025, 2, 18), 'SAO KIM 4', 17, ''],
  [DAY(2026, 12, 24), 'SAO KIM 5', 24, 'KẾ HOẠCH'],
  [DAY(2029, 6, 10), 'SAO KIM 7', 33, 'KẾ HOẠCH'],
];
export const INCL0 = 7.7; // before Feb 2025 [ESA-V4]
// the max heliographic latitude reached each year [HZ, FACTS 6b]
export const LAT_BY_YEAR = [[2020, 8], [2021, 8], [2022, 8], [2023, 8], [2024, 8], [2025, 16.84], [2026, 16.85], [2027, 23.5], [2028, 29.6], [2029, 33.0]];
export const POLES = {pre: 0, post: DAY(2030, 1, 1)};
export function polesAt(s) {
  // s here is days from launch; the inclination eases across each flyby over ~20 days
  let incl = INCL0;
  let last = null;
  for (const [d, name, i] of GAMS) {
    if (s >= d) last = name;
    if (i !== null) incl += (i - incl) * smooth((s - d) / 20);
  }
  const ms = LAUNCH_MS + s * 86400000;
  const year = new Date(ms).getUTCFullYear();
  const lat = LAT_BY_YEAR.find(([y]) => y === year)?.[1] ?? 33;
  let phase;
  if (s < DAY(2022, 9, 4)) phase = 'NHỮNG NĂM ĐẦU: BAY GẦN MẶT PHẲNG XÍCH ĐẠO MẶT TRỜI';
  else if (s < DAY(2025, 2, 18)) phase = 'SAO KIM ĐẨY QUỸ ĐẠO NGHIÊNG LÊN TỪNG CHÚT';
  else if (s < DAY(2026, 12, 24)) phase = '3/2025: LẦN ĐẦU LOÀI NGƯỜI NHÌN THẤY CỰC MẶT TRỜI';
  else if (s < DAY(2029, 6, 10)) phase = 'ĐÊM GIÁNG SINH 2026: NGHIÊNG LÊN 24° (KẾ HOẠCH)';
  else phase = '2029: NGHIÊNG 33° · NHÌN RÕ HAI CỰC (KẾ HOẠCH)';
  return {s, date: dmy(ms), clock: '', days: s, year, incl, lat, last, phase, planned: s > DAY(2026, 12, 1)};
}

export const NAME = 'Solar Orbiter';
