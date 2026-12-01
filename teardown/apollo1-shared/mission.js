// Apollo 1, 27 January 1967, as clocks (FACTS section 4). Every sequence counts seconds from the first call of fire,
// 23:31:04.7 GMT (18:31:04.7 in Florida).
//  pad:    the plugs-out test, counting held at T-10 min from 23:20 GMT; the crew in the cabin since 18:00 GMT, the cabin
//          at 16.7 psia of pure oxygen [S].
//  fire:   the voltage transient at -9.9 s; the call at 0; the first cabin pressure rise at +3.7 s; past the transducer's
//          range (17 psia) at +11.3 s; the rupture at +14.7 s at 29 psia (possibly up to 37.7) [S]; all data lost at
//          +17.7 s; back to ambient by ~+20 s [S]. Between those published points the curve is a MODEL (an exponential
//          through them, then a fall to ambient).
//  rescue: the three hatches open about 5 min 27 s after the call [S]; the order (BPC, outer, inner) is sourced, the
//          moment each came off is a MODEL.
//  after:  the Block II unified hatch opens outward in 7 s [S].
// The fire's spread (where the flames are when) follows the Board's stages [S], drawn as a schematic, not a simulation.
export const D2R = Math.PI / 180;
export const CALL = 23 * 3600 + 31 * 60 + 4.7; // GMT seconds of day
export const EV = {transient: -9.9, start: -4, rise: 3.7, leave: 7.3, range: 11.3, rupture: 14.7, lost: 17.7, ambient: 20.3, open: 327, stage3: 20};
export const P = {cabin: 16.7, outside: 14.7, range: 17.0, burst: 29, burstMax: 37.7, design: 14.7 + 13};
export const PSI_KPA = 6.895;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const pad2 = (n) => String(n).padStart(2, '0');
/** GMT seconds of day -> hh:mm:ss.s */
export const hms = (t, dec = 0) => {
  const x = ((t % 86400) + 86400) % 86400;
  const h = Math.floor(x / 3600);
  const m = Math.floor((x % 3600) / 60);
  const s = x % 60;
  return `${pad2(h)}:${pad2(m)}:${dec ? s.toFixed(dec).padStart(3 + dec, '0') : pad2(Math.floor(s))}`;
};
export const mmss = (s) => {
  const a = Math.abs(s);
  return `${Math.floor(a / 60)}:${pad2(Math.floor(a % 60))}`;
};

// the exponential through (rise, 16.7) .. (range, 17.0) .. (rupture, 29): p = 16.7 + A (e^(k (s - rise)) - 1)
const fitK = (() => {
  const d1 = EV.range - EV.rise;
  const d2 = EV.rupture - EV.rise;
  const want = (P.burst - P.cabin) / (P.range - P.cabin);
  let lo = 0.01;
  let hi = 3;
  for (let i = 0; i < 60; i++) {
    const k = (lo + hi) / 2;
    const r = (Math.exp(k * d2) - 1) / (Math.exp(k * d1) - 1);
    if (r < want) lo = k;
    else hi = k;
  }
  return (lo + hi) / 2;
})();
const fitA = (P.range - P.cabin) / (Math.exp(fitK * (EV.range - EV.rise)) - 1);
/** cabin pressure, psia, s from the call */
export function pressureAt(s) {
  if (s < EV.rise) return P.cabin;
  if (s < EV.rupture) return P.cabin + fitA * (Math.exp(fitK * (s - EV.rise)) - 1);
  // the rupture vents the cabin: back to ambient in ~5 s
  const u = clamp((s - EV.rupture) / (EV.ambient - EV.rupture), 0, 1);
  return P.outside + (P.burst - P.outside) * (1 - u) ** 2;
}
export const DATA = [[EV.rise, P.cabin], [EV.range, P.range], [EV.rupture, P.burst], [EV.ambient, P.outside]];

/** the fire's extent, 0..1 per stage, for the schematic */
export function fireAt(s) {
  const k0 = smooth((s - EV.start) / 6) * 0.25; // small, at the origin
  const k1 = smooth((s - EV.leave) / 4); // out of its first confines, along the left wall and the ceiling
  const k2 = smooth((s - EV.rupture) / 1.2) * (1 - smooth((s - EV.stage3) / 3)); // the rupture's rush: left to right
  const sweep = smooth((s - EV.rupture) / 5);
  const smoke = smooth((s - EV.rupture) / 6);
  const k3 = s > EV.stage3 ? 1 - smooth((s - EV.stage3) / 20) * 0.7 : 0; // starved, soot; the ECU fire lingers
  return {k0, k1, k2, k3, sweep, smoke};
}

/** the pad: GMT seconds of day (the hold from 23:20) */
export function padAt(c) {
  const s = c - CALL;
  const inCabin = c - 18 * 3600;
  let phase;
  if (s < -600) phase = 'THỬ NGHIỆM “RÚT PHÍCH”: TÀU CHẠY BẰNG ĐIỆN RIÊNG NHƯ LÚC PHÓNG · TÊN LỬA KHÔNG CÓ NHIÊN LIỆU';
  else if (s < -60) phase = 'ĐẾM NGƯỢC DỪNG Ở T−10 PHÚT VÌ LỖI LIÊN LẠC';
  else phase = 'BA PHI HÀNH GIA ĐÃ NẰM TRONG KHOANG HƠN 5 GIỜ, CỬA ĐÃ ĐÓNG KÍN';
  return {s, c, date: '27/01/1967', clock: hms(c), est: hms(c - 5 * 3600), p: P.cabin, o2: 100, inCabin, phase};
}

/** the fire, s from the call */
export function fireSeq(s) {
  const p = pressureAt(s);
  let phase;
  if (s < EV.transient) phase = 'KHOANG LÁI: 100 % OXY Ở 1,15 BAR · CẢ ĐỘI ĐANG CHỜ ĐẾM NGƯỢC';
  else if (s < 0) phase = 'ĐIỆN ÁP CHẬP CHỜN TRÊN THANH CÁI AC 2 · NGHI LÀ TIA LỬA ĐIỆN DƯỚI SÀN, BÊN TRÁI';
  else if (s < EV.leave) phase = 'TỪ KHOANG LÁI: “CHÁY!” · LỬA NHỎ GẦN SÀN, CẠNH BỘ ĐIỀU HOÀ ECU';
  else if (s < EV.rupture) phase = 'LỬA LAN DỌC VÁCH TRÁI, LÊN TRẦN, THEO LƯỚI NYLON VÀ VELCRO · ÁP SUẤT VỌT LÊN';
  else if (s < EV.stage3) phase = 'VỎ ÁP SUẤT BỊ XÉ TOẠC · KHÍ PHỤT RA KÉO LỬA QUÉT TỪ TRÁI SANG PHẢI';
  else phase = 'HẾT OXY, KHÓI DÀY VÀ KHÍ CO · MẤT MỌI TÍN HIỆU TỪ GIÂY 17,7';
  return {s, c: CALL + s, date: '27/01/1967', clock: hms(CALL + s, 1), est: hms(CALL + s - 5 * 3600, 1), p, dp: p - P.outside, fire: fireAt(s), phase};
}

/** the rescue, s from the call: the order is sourced, the moments are a MODEL except the last [S] */
export const LAYERS = [
  {k: 'bpc', name: 'CỬA TẤM CHE BPC', at: 150, note: 'BIẾN DẠNG, PHẢI CẠY'},
  {k: 'outer', name: 'CỬA NGOÀI (CHỊU NHIỆT)', at: 250, note: 'NHẤC RA DỄ'},
  {k: 'inner', name: 'CỬA TRONG (CHỊU ÁP)', at: EV.open, note: 'ĐẨY KHỎI CHỐT, RƠI VÀO TRONG'},
];
export function rescueAt(s) {
  const k = Object.fromEntries(LAYERS.map((L) => [L.k, smooth((s - (L.at - 20)) / 20)]));
  const n = LAYERS.filter((L) => s >= L.at).length;
  let phase;
  if (s < 90) phase = 'ĐỘI TRÊN GIÀN LAO VÀO PHÒNG TRẮNG · KHÓI ĐẶC, MẶT NẠ KHÔNG ĐỦ';
  else if (n < 3) phase = 'THÁO TỪNG LỚP CỬA BẰNG MỘT CHIẾC DỤNG CỤ · NÓNG VÀ KHÓI, GẦN NHƯ KHÔNG THẤY GÌ';
  else phase = 'CẢ BA LỚP CỬA ĐÃ MỞ · 5 PHÚT 27 GIÂY SAU TIẾNG GỌI ĐẦU TIÊN';
  return {s, c: CALL + s, date: '27/01/1967', clock: hms(CALL + s), est: hms(CALL + s - 5 * 3600), k, n, phase};
}

/** the unified hatch (Block II), s from the pull of the handle */
export function afterAt(s) {
  const open = smooth(s / 7);
  let phase;
  if (s < 0) phase = 'SAU VỤ CHÁY: CỬA MỘT MẢNH, MỞ RA NGOÀI, CÓ XI-LANH KHÍ ĐẨY';
  else if (s < 7) phase = 'KÉO CẦN TỪ BÊN TRONG: CỬA BẬT RA NGOÀI';
  else phase = 'MỞ HẾT TRONG 7 GIÂY · TRÊN BỆ PHÓNG, KHOANG DÙNG 60 % OXY, 40 % NITƠ';
  return {s, date: '11/10/1968', clock: '', open, phase};
}
