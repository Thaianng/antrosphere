// Soyuz 37 (Phạm Tuân, July 1980): the mission's clocks and readouts. Every number: soyuz37-shared/FACTS.md.
// Three sequences, each with its own clock:
//   dock  seconds from contact at Salyut 6's aft port, 24 Jul 1980 20:02 UTC [S KS, SF37]; the approach from 300 m
//         (where Igla's automatic phase ends, 200-300 m [S MHH]) is a MODEL profile, closing at 0.25 m/s at contact
//   stay  days from the docking; the week aboard (hatch 23:15 UTC, Azola from 25 Jul, the seat liners into Soyuz 36 on
//         26 Jul, the programme to 30 Jul) [S KS]
//   home  seconds from Soyuz 36's undocking at the forward port, 31 Jul 11:55 UTC, to the landing at 15:15:03 UTC
//         180 km SE of Dzhezkazgan [S SF37, KS]; the steps between (retro-burn, separation, chutes) are the generic
//         Soyuz sequence (FACTS §3, modern analogue) and are labelled as such
export const RE = 6371e3;
export const ALT = 350e3; // ≈350 km, 51.6 deg, ~91 min (FACTS §3: 336 x 351 [OF] vs 345 x 358 [RU37])
export const INCL = 51.6;
export const PERIOD = 91.38 * 60; // [S RU37]
const D2R = Math.PI / 180;

// UTC epoch seconds for the clocks (Date.UTC, no time zones in the arithmetic)
const U = (mo, d, h, mi, s = 0) => Date.UTC(1980, mo - 1, d, h, mi, s) / 1000;
export const T_LAUNCH = U(7, 23, 18, 33, 3);
export const T_DOCK = U(7, 24, 20, 2);
export const T_HATCH = U(7, 24, 23, 15);
export const T_UNDOCK = U(7, 31, 11, 55);
export const T_LAND = U(7, 31, 15, 15, 3);
export const T_SWAP = U(8, 1, 16, 43);

const pad = (n) => String(n).padStart(2, '0');
/** 'dd/mm/1980' and 'hh:mm' in a time zone offset (hours) */
export const civil = (t, off = 0) => {
  const d = new Date((t + off * 3600) * 1000);
  return {date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/1980`, hm: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, hms: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`};
};
export const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  return `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
export const hhmm = (s) => {
  const a = Math.max(0, Math.round(s / 60));
  return `${Math.floor(a / 60)} giờ ${pad(a % 60)} phút`;
};

// ------------------------------------------------------------ dock: the last 300 m (MODEL profile)
export const DOCK = {r0: 300, s0: 900, vC: 0.25};
const kDock = (DOCK.r0 - DOCK.vC * DOCK.s0) / (DOCK.s0 * DOCK.s0);
/** c: seconds from contact (negative before) */
export function dockAt(c) {
  const s = Math.max(0, -c);
  const r = c >= 0 ? 0 : Math.min(DOCK.r0 * 1.6, DOCK.vC * s + kDock * s * s);
  const v = c >= 0 ? 0 : DOCK.vC + 2 * kDock * s;
  const t = T_DOCK + c;
  const msk = civil(t, 3);
  const hn = civil(t, 7);
  const latch = c >= 0 ? Math.min(1, c / 20) : 0;
  return {
    s: c,
    t,
    r,
    v,
    latch,
    lamp: 1,
    date: civil(t).date,
    clock: civil(t).hms,
    msk: msk.hm,
    hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`,
    phase: c < -120 ? 'TIẾP CẬN TỰ ĐỘNG (IGLA) · ĐÈN PHA ĐÃ BẬT TỪ 2 KM' : c < 0 ? 'TIẾP XÚC SẮP TỚI · ĐẦU DÒ VÀO PHỄU' : c < 20 ? 'ĐÃ TIẾP XÚC · KÉO CHẶT, KHOÁ MÓC' : 'ĐÃ GHÉP NỐI · CỬA SAU TRẠM SALYUT-6',
    since: (t - T_LAUNCH) / 3600,
  };
}

// ------------------------------------------------------------ stay: the week aboard
export const STAY = {days: (T_UNDOCK - T_DOCK) / 86400};
// the programme, as days from the docking (dates [S KS]; the bars' spans within a day are MODEL)
export const EXPS = [
  {k: 'hatch', d0: (T_HATCH - T_DOCK) / 86400, d1: (T_HATCH - T_DOCK) / 86400 + 0.05, name: 'MỞ CỬA', sub: 'PHẠM TUÂN VÀO TRẠM TRƯỚC'},
  {k: 'azola', d0: (U(7, 25, 6, 0) - T_DOCK) / 86400, d1: (U(7, 30, 18, 0) - T_DOCK) / 86400, name: 'AZOLA', sub: 'BÈO HOA DÂU'},
  {k: 'seats', d0: (U(7, 26, 6, 0) - T_DOCK) / 86400, d1: (U(7, 26, 18, 0) - T_DOCK) / 86400, name: 'ĐỔI TÀU', sub: 'LÓT GHẾ SANG SOYUZ-36'},
  {k: 'halong', d0: (U(7, 26, 12, 0) - T_DOCK) / 86400, d1: (U(7, 30, 12, 0) - T_DOCK) / 86400, name: 'HẠ LONG 1–5', sub: 'LÒ KRISTALL'},
  {k: 'bio', d0: (U(7, 26, 0, 0) - T_DOCK) / 86400, d1: (U(7, 30, 23, 0) - T_DOCK) / 86400, name: 'BIOSFERA-V', sub: 'CHỤP VIỆT NAM'},
  {k: 'med', d0: (U(7, 25, 12, 0) - T_DOCK) / 86400, d1: (U(7, 30, 12, 0) - T_DOCK) / 86400, name: 'Y SINH', sub: 'TUẦN HOÀN, HÔ HẤP'},
];
/** c: days from the docking */
export function stayAt(c) {
  const t = T_DOCK + c * 86400;
  const hn = civil(t, 7);
  const orbits = (t - T_LAUNCH) / PERIOD;
  const on = EXPS.filter((e) => c >= e.d0 && c <= e.d1).map((e) => e.k);
  const phase = c < EXPS[0].d0 ? 'GHÉP NỐI XONG · CÂN BẰNG ÁP SUẤT' : c < 1 ? 'BỐN NGƯỜI TRÊN TRẠM · AZOLA BẮT ĐẦU' : c < 2.2 ? 'CHUYỂN LÓT GHẾ SANG SOYUZ-36 · THÍ NGHIỆM' : 'CHƯƠNG TRÌNH 30 THÍ NGHIỆM';
  return {s: c, t, day: c, date: civil(t).date, clock: civil(t).hm, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, orbits, on, phase, since: (t - T_LAUNCH) / 3600};
}

// ------------------------------------------------------------ home: undocking -> landing (generic Soyuz steps)
export const HOME = {
  dur: T_LAND - T_UNDOCK,
  // seconds from the undocking (MODEL placement of the generic steps in the 3 h 20 min; the burn's 188 s [E SF37])
  burn: T_LAND - T_UNDOCK - 54 * 60,
  burnLen: 188,
  sep: T_LAND - T_UNDOCK - 30 * 60,
  entry: T_LAND - T_UNDOCK - 27 * 60,
  chute: T_LAND - T_UNDOCK - 15 * 60,
};
/** c: seconds from the undocking */
export function homeAt(c) {
  const t = T_UNDOCK + c;
  const hn = civil(t, 7);
  const H = HOME;
  const step = c < 0 ? 'still' : c < 600 ? 'away' : c < H.burn ? 'coast' : c < H.burn + H.burnLen ? 'burn' : c < H.sep ? 'fall' : c < H.entry ? 'sep' : c < H.chute ? 'entry' : c < H.dur ? 'chute' : 'landed';
  const sepD = c < 0 ? 0 : Math.min(400, 0.12 * c + 0.0004 * c * c); // MODEL: backing off the station
  const alt = c < H.burn ? ALT : c < H.entry ? ALT - (ALT - 140e3) * ((c - H.burn) / (H.entry - H.burn)) : c < H.chute ? 140e3 - 130e3 * ((c - H.entry) / (H.chute - H.entry)) : Math.max(0, 10e3 * (1 - (c - H.chute) / (H.dur - H.chute)));
  const phase = {
    still: 'SOYUZ-36 Ở CỬA TRƯỚC · GORBATKO VÀ PHẠM TUÂN TRONG KHOANG HẠ CÁNH',
    away: 'TÁCH KHỎI TRẠM · LÙI RA XA',
    coast: 'BAY TỰ DO · CHỜ ĐIỂM ĐỐT HÃM',
    burn: 'ĐỐT HÃM KTDU-35 (≈188 S)',
    fall: 'RỜI QUỸ ĐẠO',
    sep: 'TÁCH 3 KHOANG · CHỈ KHOANG HẠ CÁNH VỀ',
    entry: 'VÀO KHÍ QUYỂN · 3–4 G',
    chute: 'DÙ CHÍNH · ĐỘNG CƠ HÃM CÁCH ĐẤT ~1 M',
    landed: 'ĐÃ HẠ CÁNH · CÁCH DZHEZKAZGAN 180 KM ĐÔNG NAM',
  }[step];
  return {s: c, t, step, sepD, alt, date: civil(t).date, clock: civil(t).hms, hanoi: `${hn.hm} ${hn.date.slice(0, 5)}`, phase, since: (t - T_LAUNCH) / 3600, landed: c >= H.dur};
}

// ------------------------------------------------------------ the Earth below: where the station is (MODEL ground point)
// No pass time over Vietnam was computed [FACTS §6]: the globe view places the ground track over Vietnam as an
// illustration. The ascending node is chosen so the track crosses ~16 deg N 107 deg E.
export const VN = {lat: 16.0, lon: 107.0};
/** a ground-track point at argument of latitude u (rad) for node longitude L (deg): lat, lon in degrees */
export const track = (u, L) => {
  const i = INCL * D2R;
  const lat = Math.asin(Math.sin(i) * Math.sin(u));
  const lon = L * D2R + Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u));
  return {lat: lat / D2R, lon: ((((lon / D2R + 180) % 360) + 360) % 360) - 180};
};
// solve the node so the ascending pass crosses VN.lat at VN.lon
export const NODE = (() => {
  const i = INCL * D2R;
  const u = Math.asin(Math.sin(VN.lat * D2R) / Math.sin(i));
  return VN.lon - Math.atan2(Math.cos(i) * Math.sin(u), Math.cos(u)) / D2R;
})();
export const U_VN = Math.asin(Math.sin(VN.lat * D2R) / Math.sin(INCL * D2R));
