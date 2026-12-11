// The ISS on 2 December 2025 (the first "full house": all 8 ports occupied): the clocks and readouts of the page. Every
// number: iss-shared/FACTS.md. No three.js in here.
// Three sequences, each with its own clock:
//   orbit   minutes from the moment the ground point crosses 16° N over Vietnam on an ascending pass: one orbit
//           (92.97 min [D]), the Sun from the solar ephemeris, so day and night fall where the geometry puts them
//   tour    metres along the walk through the pressurised modules (Zvezda's aft end -> Kibo), PATH.tour of the builder
//   cupola  seconds from the same crossing, seen from the Cupola
// The pass itself is an ILLUSTRATION: no real pass time over Vietnam on that date was computed (FACTS §7). The time of
// day (10:00 at 107° E) is a model choice, so the Sun and the ground below are consistent but not that day's real pass.
export const RE = 6371e3;
export const ALT = 420e3; // ≈420 km mean (419.74 km after the 19 Nov 2025 reboost) [S RG1119]
export const INCL = 51.6;
export const PERIOD = 92.97; // min [D]
export const SPEED = 7.66; // km/s [D]
export const GROUND_V = (SPEED * RE) / (RE + ALT); // km/s along the ground
const D2R = Math.PI / 180;
const wrap = (l) => ((((l + 180) % 360) + 360) % 360) - 180;
export const RHO = Math.asin(RE / (RE + ALT)); // the Earth's angular radius seen from the station
export const HORIZON = Math.sqrt((RE + ALT) ** 2 - RE ** 2) / 1000; // km to the horizon

// ------------------------------------------------------------ time
const pad = (n) => String(n).padStart(2, '0');
// the crossing over Vietnam: 10:00 local mean time at 107° E [M] = 02:52 UTC
export const T_VN = Date.UTC(2025, 11, 2, 2, 52, 0) / 1000;
export const civil = (t, off = 0) => {
  const d = new Date((t + off * 3600) * 1000);
  return {date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`, hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, hms: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`};
};
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  return `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
// continuous presence since Expedition 1 boarded, 2 Nov 2000 [S]
export const T_EXP1 = Date.UTC(2000, 10, 2, 9, 21) / 1000;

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
/** the local frame at (lat, lon), heading h (deg from north): F along, Up, Z right (Earth-fixed axes) */
export function localAxes(lat, lon, h) {
  const a = lat * D2R;
  const b = lon * D2R;
  const Up = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)];
  const E = [-Math.sin(b), Math.cos(b), 0];
  const N = cross(Up, E);
  const F = N.map((n, i) => n * Math.cos(h * D2R) + E[i] * Math.sin(h * D2R));
  return {F, Up, Z: cross(F, Up)};
}

// ------------------------------------------------------------ the ground track (circular orbit, Earth turning under it)
export const VN = {lat: 16.0, lon: 107.0};
const SID = 360 / 86164.0905; // deg/s
const U_VN = Math.asin(Math.sin(VN.lat * D2R) / Math.sin(INCL * D2R));
const lonOf = (u) => Math.atan2(Math.cos(INCL * D2R) * Math.sin(u), Math.cos(u)) / D2R;
const NODE = VN.lon - lonOf(U_VN);
/** sub-point and heading at s seconds from the crossing */
export function trackAt(s) {
  const u = U_VN + (2 * Math.PI * s) / (PERIOD * 60);
  const lat = Math.asin(Math.sin(INCL * D2R) * Math.sin(u)) / D2R;
  const lon = wrap(NODE + lonOf(u) - SID * s);
  // heading: from a point 1 s ahead
  const u2 = u + (2 * Math.PI) / (PERIOD * 60);
  const la2 = Math.asin(Math.sin(INCL * D2R) * Math.sin(u2));
  const lo2 = (NODE + lonOf(u2) - SID * (s + 1)) * D2R;
  const a = lat * D2R;
  const dl = lo2 - lon * D2R;
  const h = Math.atan2(Math.sin(dl) * Math.cos(la2), Math.cos(a) * Math.sin(la2) - Math.sin(a) * Math.cos(la2) * Math.cos(dl)) / D2R;
  return {lat, lon, h};
}
/** the Sun in the station's frame (x velocity, y zenith, z starboard) at s seconds from the crossing */
export function sunAt(s) {
  const p = trackAt(s);
  const ss = subsolar(T_VN + s);
  const S = unitLL(ss.lat, ss.lon);
  const {F, Up, Z} = localAxes(p.lat, p.lon, p.h);
  return [dot(S, F), dot(S, Up), dot(S, Z)];
}
/** in the Earth's shadow: the Sun within the Earth's disc as seen from the station */
export const shadowAt = (s) => -sunAt(s)[1] > Math.cos(RHO);
// sunset and sunrise of the orbit round the crossing (minutes), found once
export const EDGES = (() => {
  const out = {set: null, rise: null};
  let prev = shadowAt(-PERIOD * 30);
  for (let m = -PERIOD / 2; m <= PERIOD / 2 + 1e-6; m += 0.05) {
    const sh = shadowAt(m * 60);
    if (sh && !prev && out.set === null && m > 0) out.set = m;
    if (!sh && prev && out.rise === null && m < 0) out.rise = m;
    prev = sh;
  }
  // in this orbit the night straddles ±P/2: sunset after the crossing, sunrise before it (a lap earlier)
  return out;
})();
export const NIGHT_MIN = EDGES.set !== null && EDGES.rise !== null ? PERIOD - (EDGES.set - EDGES.rise) : 0;
/** the beta angle (deg): the Sun above the orbit plane */
export const BETA = (() => {
  // orbit normal in the local frame = x × y = -z ... the Sun's z-component is sin(beta) (sign: toward starboard)
  return Math.asin(sunAt(0)[2]) / D2R;
})();

// ------------------------------------------------------------ distances on the ground
export const gcKm = (a, b) => {
  const p = unitLL(a.lat, a.lon);
  const q = unitLL(b.lat, b.lon);
  return (Math.acos(Math.min(1, Math.max(-1, dot(p, q)))) * RE) / 1000;
};
export const PLACES = {
  hs: {lat: 16.5, lon: 112.0},
  ts: {lat: 9.6, lon: 114.2},
  hn: {lat: 21.03, lon: 105.85},
  hcm: {lat: 10.78, lon: 106.7},
};

// ------------------------------------------------------------ orbit: minutes from the crossing
export const PEAK_KW = 200; // ≈200 kW peak, 6 of 8 iROSAs fitted [E FACTS §2]
/** c: minutes from the crossing over Vietnam */
export function orbitAt(c) {
  const s = c * 60;
  const t = T_VN + s;
  const p = trackAt(s);
  const sun = sunAt(s);
  const night = shadowAt(s);
  // the arrays track the Sun about the truss (SARJ, about z): alpha points the blankets' normal at the Sun's x-y part
  const alpha = Math.atan2(sun[1], sun[0]) / D2R;
  const cosI = Math.hypot(sun[0], sun[1]); // the beta gimbals take out the rest
  const kw = night ? 0 : PEAK_KW * Math.min(1, cosI / Math.cos(Math.abs(BETA) * D2R));
  let next;
  let to;
  if (night) {
    const rise = EDGES.rise + (c > 0 ? PERIOD : 0);
    next = 'BÌNH MINH';
    to = rise - c;
  } else {
    const set = EDGES.set + (c > EDGES.set ? PERIOD : 0);
    next = 'HOÀNG HÔN';
    to = set - c;
  }
  const hn = civil(t, 7);
  const phase = night ? 'TRONG BÓNG TỐI TRÁI ĐẤT · TRẠM CHẠY BẰNG ẮC QUY' : Math.abs(c) < 4 ? 'ĐANG BAY QUA VIỆT NAM (MINH HỌA)' : 'BAN NGÀY · CÁNH PIN XOAY THEO MẶT TRỜI';
  return {s: c, t, p, sun, night, alpha, kw, next, to, date: civil(t).date, clock: civil(t).hms, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, phase};
}

// ------------------------------------------------------------ cupola: seconds from the crossing
export function cupolaAt(c) {
  const t = T_VN + c;
  const p = trackAt(c);
  const hn = civil(t, 7);
  const dHS = gcKm(p, PLACES.hs);
  const dTS = gcKm(p, PLACES.ts);
  const phase = c < -60 ? 'XUỐNG CUPOLA · NHÌN RA BẢY Ô CỬA' : c < 90 ? 'ĐANG BAY NGANG MIỀN TRUNG VIỆT NAM' : 'BAY RA VỊNH BẮC BỘ, LÊN TRUNG QUỐC';
  return {s: c, t, p, sun: sunAt(c), night: shadowAt(c), dHS, dTS, date: civil(t).date, clock: civil(t).hms, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, phase};
}

// ------------------------------------------------------------ tour: metres along the walk
// the modules along PATH.tour (stations in metres are filled in by craft.js from the builder's geometry)
export const MODS = [
  {k: 'zvezda', name: 'ZVEZDA', sub: 'MÔ-ĐUN DỊCH VỤ NGA · 12/7/2000', d: 4.15, L: 13.1, kg: 20295, has: 'BÀN ĂN, 2 CABIN NGỦ, NHÀ VỆ SINH'},
  {k: 'zarya', name: 'ZARYA', sub: 'MÔ-ĐUN ĐẦU TIÊN · 20/11/1998', d: 4.1, L: 12.99, kg: 20040, has: 'KHO HÀNG'},
  {k: 'unity', name: 'UNITY · NÚT 1', sub: 'MỸ · 4/12/1998', d: 4.57, L: 5.5, kg: 11895, has: 'BÀN ĂN CHUNG, 6 CỬA'},
  {k: 'destiny', name: 'DESTINY', sub: 'PHÒNG THÍ NGHIỆM MỸ · 7/2/2001', d: 4.3, L: 8.5, kg: 14515, has: '24 GIÁ THIẾT BỊ'},
  {k: 'harmony', name: 'HARMONY · NÚT 2', sub: 'NGÃ TƯ CỦA TRẠM · 23/10/2007', d: 4.48, L: 6.706, kg: 14787, has: '4 BUỒNG NGỦ'},
  {k: 'kibo', name: 'KIBO', sub: 'PHÒNG THÍ NGHIỆM NHẬT · 31/5/2008', d: 4.4, L: 11.2, kg: 15900, has: '23 GIÁ, KHOANG ĐIỀU ÁP'},
];
export const P_KPA = 101.3;
