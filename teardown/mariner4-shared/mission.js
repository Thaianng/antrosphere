// Mariner 4, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
// dep(s): 28 Nov 1964, s from spacecraft separation 15:07:09 UTC [NSSDC]. Injection 15:04:27.7 UTC at 197.2 km,
//   11.448 km/s over 26.25 S 68.82 E [TR881]: the escape hyperbola (e = 1.160 [D]) from that perigee gives the distance
//   to Earth. Panels deployed and the scan platform unlatched 15:15:00; the Sun acquired ≈15:31 [NSSDC]. How long the
//   panels took to swing out: MODEL (springs + a damper; 8 s here).
// mcc(s): 5 Dec 1964, s from the motor's ignition: the turns (−39.16° pitch, +156.06° roll [TR881]) before it at a MODEL
//   rate (0.18°/s), the burn 20.06 s for 16.70 m/s [TR881] (50 lbf on 260.7 kg: 0.85 m/s², 17.0 m/s in 20 s [D] ✓);
//   2,022,400 km from Earth [TR881].
// enc(s): 15 Jul 1965, s from closest approach 01:00:57 UTC [NSSDC], 13,201 km from Mars' centre [TR881]. The flyby
//   hyperbola's v∞ = 4.33 km/s is fitted (MODEL) to the narrow-angle Mars gate seeing Mars 43.5 min before closest
//   approach at ≈18,000 km [TR881] (5.0 km/s at closest approach [D]; the sources conflict on the speed, none is shown).
//   Pictures 00:18:36 -> 00:43:48 UTC, one frame per 48 s, 2 of every 3 recorded: 21 + a fragment [NSSDC, TR813].
//   Behind Mars 02:19:11 -> 03:13:04 (spacecraft time); on Earth, 12 min later: 02:31:11 -> 03:25:08 [KLIORE].
// play(h): hours from playback start ≈11:43 UTC 15 Jul [NSSDC]: picture 1's first lines ≈13:00 [EP39]; 240,000 bits a
//   picture at 8⅓ bit/s = 8.0 h [D] + ≈2 h of engineering data between pictures [EP39] -> one picture per ≈10.3 h,
//   21 by ≈24 Jul [D] ✓ (the first full playback ended ≈24 Jul [NSSDC]); the second ended 3 Aug.
export const RM = 3389.5e3;
export const RE = 6371e3;
export const MU_M = 4.282837e13;
export const MU_E = 3.986004e14;
const D2R = Math.PI / 180;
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
export const dateOf = (ms) => {
  const d = new Date(ms);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};
export const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

/** a hyperbola from periapsis: r(t) and true anomaly at t seconds after periapsis */
export function hyper(rp, vinf, mu, t) {
  const a = -mu / (vinf * vinf);
  const e = 1 - rp / a;
  const n = Math.sqrt(mu / -(a * a * a));
  const M = n * t;
  let F = Math.asinh(M / e);
  for (let i = 0; i < 40; i++) F -= (e * Math.sinh(F) - F - M) / (e * Math.cosh(F) - 1);
  const nu = 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(F / 2));
  const r = a * (1 - e * Math.cosh(F));
  const v = Math.sqrt(mu * (2 / r - 1 / a));
  return {r, nu, v, e, a};
}

// ------------------------------------------------------------ dep: the escape hyperbola from Earth
export const DEP = {sep: 15 * 3600 + 7 * 60 + 9, inj: 15 * 3600 + 4 * 60 + 27.7, rp: RE + 197.2e3, vp: 11448, deploy: 471, deployLen: 8, sun: 1431, sunrise: 605};
// sunrise: the craft leaves Earth's shadow ≈605 s after separation (15:17 UTC) [D: geom.js, the hyperbola with the MODEL
// heading; the Sun's edge clears the limb]; the injection was over the night side (local ≈19:40 at 68.8 E)
DEP.vinf = Math.sqrt(DEP.vp * DEP.vp - (2 * MU_E) / DEP.rp);
export function depAt(s) {
  const t = s + (DEP.sep - DEP.inj);
  const H = hyper(DEP.rp, DEP.vinf, MU_E, t);
  const k = clamp((s - DEP.deploy) / DEP.deployLen, 0, 1);
  const panels = k * k * (3 - 2 * k);
  let phase;
  if (s < DEP.deploy) phase = 'VỪA TÁCH KHỎI TẦNG AGENA · TÀU CÒN TRONG BÓNG ĐÊM CỦA TRÁI ĐẤT';
  else if (s < DEP.deploy + DEP.deployLen + 4) phase = '15:15 UTC · CHỐT NỔ BẬT, LÒ XO XOÈ BỐN TẤM PIN VÀ BỐN CÁNH BUỒM';
  else if (s < DEP.sunrise) phase = 'VẪN TRONG BÓNG TRÁI ĐẤT · PIN CHƯA CÓ NẮNG';
  else if (s < DEP.sun) phase = '≈15:17 UTC · MẶT TRỜI LÓ QUA MÉP TRÁI ĐẤT · TÀU XOAY TÌM MẶT TRỜI';
  else phase = '≈15:31 UTC · ĐÃ KHOÁ MẶT TRỜI · BẮT ĐẦU 228 NGÀY BAY';
  return {s, date: '28/11/1964', clock: hms(DEP.sep, s), r: H.r, alt: H.r - RE, v: H.v, nu: H.nu, panels, vanes: panels, sunLock: s >= DEP.sun, lit: s >= DEP.sunrise, phase};
}

// ------------------------------------------------------------ mcc: the one midcourse burn
export const MCC = {pitch: -39.16, roll: 156.06, rate: 0.18, burn: 20.06, dv: 16.7, m: 260.7, F: 222.4};
MCC.tPitch = Math.abs(MCC.pitch) / MCC.rate;
MCC.tRoll = Math.abs(MCC.roll) / MCC.rate;
MCC.t0 = -(MCC.tPitch + MCC.tRoll + 30); // turns start (MODEL: 30 s settle before ignition)
export function mccAt(s) {
  const u = s - MCC.t0;
  const pitch = clamp(u / MCC.tPitch, 0, 1) * MCC.pitch;
  const roll = clamp((u - MCC.tPitch) / MCC.tRoll, 0, 1) * MCC.roll;
  const tb = clamp(s, 0, MCC.burn);
  const dv = (MCC.dv * tb) / MCC.burn;
  const burning = s >= 0 && s < MCC.burn;
  let phase;
  if (u < MCC.tPitch) phase = '5/12/1964 · XOAY CHÚC ' + vn(Math.abs(MCC.pitch), 2) + '° ĐỂ NHẮM ĐỘNG CƠ';
  else if (s < -30) phase = 'XOAY LĂN ' + vn(MCC.roll, 2) + '°';
  else if (s < 0) phase = 'CHỜ ĐỐT';
  else if (burning) phase = 'ĐỘNG CƠ HYDRAZINE 222 N ĐỐT 20,06 GIÂY';
  else phase = 'TĂNG 16,70 M/S · ĐIỂM ĐẾN DỜI TỪ 253.800 KM XUỐNG ~10.000 KM';
  return {s, date: '05/12/1964', pitch, roll, dv, burning, flame: burning ? 1 : 0, phase, dist: 2.0224e9};
}

// ------------------------------------------------------------ enc: the Mars flyby
export const ENC = {
  ca: 3600 + 57, // 01:00:57 UTC
  rp: 13201e3,
  vinf: 4330,
  gate: -2610,
  rec0: -2541, // 00:18:36
  rec1: -2541 + 1512, // 00:43:48
  frame: 48,
  occIn: 4694, // 02:19:11
  occOut: 7927, // 03:13:04
  light: 720,
};
/** the recorded pictures: frame k every 48 s from rec0, 2 of 3 recorded (k % 3 != 2), 21 whole + a fragment */
export const PICS = (() => {
  const out = [];
  for (let k = 0; out.length < 22; k++) if (k % 3 !== 2) out.push(ENC.rec0 + k * ENC.frame);
  return out;
})();
// the pictures' footprints (FACTS 2a): from 40 N 170 E to 35 S 200 E, then to the terminator at 50 S 255 E [NSSDC];
// interpolated along those two legs (MODEL) for the 22 frames
const TRACK = [[40, 170], [-35, 200], [-50, 255]];
export const picLL = (i) => {
  const u = i / 21;
  const k = u < 0.75 ? u / 0.75 : (u - 0.75) / 0.25;
  const [a, b] = u < 0.75 ? [TRACK[0], TRACK[1]] : [TRACK[1], TRACK[2]];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
export function encAt(s) {
  const H = hyper(ENC.rp, ENC.vinf, MU_M, s);
  const recording = s >= ENC.rec0 && s < ENC.rec1;
  let pics = 0;
  for (const p of PICS) if (s >= p) pics++;
  pics = Math.min(22, pics);
  const lastPic = PICS[Math.max(0, pics - 1)];
  const shutter = recording && s - lastPic < 0.4 ? 1 : 0;
  const hidden = s >= ENC.occIn && s < ENC.occOut;
  const earthLost = s >= ENC.occIn + ENC.light && s < ENC.occOut + ENC.light;
  let phase;
  if (s < ENC.gate) phase = '15/7/1965 · SAU 228 NGÀY, SAO HỎA LỚN DẦN';
  else if (s < ENC.rec0) phase = 'CẢM BIẾN THẤY SAO HỎA · BÀN QUÉT XOAY CAMERA VỀ PHÍA HÀNH TINH';
  else if (recording) phase = `ĐANG CHỤP ẢNH ${Math.min(pics, 21)} / 21 · MỖI 48 GIÂY MỘT KHUNG, GHI VÀO BĂNG TỪ`;
  else if (s < -60) phase = 'BĂNG ĐẦY · 21 ẢNH VÀ MỘT PHẦN ẢNH THỨ 22';
  else if (s < 600) phase = '01:00:57 UTC · GẦN NHẤT: CÁCH BỀ MẶT ≈9.800 KM';
  else if (s < ENC.occIn) phase = 'TÀU SẮP KHUẤT SAU SAO HỎA';
  else if (hidden) phase = 'SÓNG RADIO LƯỚT QUA KHÍ QUYỂN RỒI BỊ CHE · ĐO ĐƯỢC ÁP SUẤT 4–7 MILIBAR';
  else phase = '03:13 UTC · LÓ RA SAU 53 PHÚT 53 GIÂY';
  return {s, date: '15/07/1965', clock: hms(ENC.ca, s), r: H.r, alt: H.r - RM, v: H.v, nu: H.nu, recording, pics, shutter, hidden, earthLost, phase};
}

// ------------------------------------------------------------ play: the pictures come home
export const PLAY = {start: 11 * 3600 + 43 * 60, first: 1.28, per: 8 + 1 / 3 + 2, data: 8 + 1 / 3, bits: 240000, rate: 8 + 1 / 3};
const PLAY0 = Date.UTC(1965, 6, 15, 11, 43);
/** which picture is arriving at hour h, and how many of its 200 lines are in */
export function playAt(h) {
  const u = h - PLAY.first;
  const n = u < 0 ? 0 : Math.floor(u / PLAY.per) + 1;
  const into = u < 0 ? 0 : u - (n - 1) * PLAY.per;
  const lines = u < 0 ? 0 : Math.min(200, Math.floor((into / PLAY.data) * 200));
  const done = n > 21;
  const pic = Math.min(21, n);
  const d = new Date(PLAY0 + h * 3600e3);
  let phase;
  if (u < 0) phase = '11:43 UTC · BẮT ĐẦU PHÁT LẠI BĂNG · 8⅓ BIT MỖI GIÂY';
  else if (n === 1) phase = 'ẢNH SỐ 1 VỀ TỪNG DÒNG · CÁC KỸ SƯ KHÔNG CHỜ NỔI, TÔ MÀU TAY TỪNG CON SỐ';
  else if (!done) phase = `ẢNH SỐ ${pic} · KHOẢNG 8 GIỜ CHO MỘT BỨC ẢNH`;
  else phase = 'HƠN 70 HỐ VA CHẠM · KHÔNG KÊNH ĐÀO · KHÍ QUYỂN CHƯA TỚI 1 % CỦA TRÁI ĐẤT';
  return {s: h, h, date: dateOf(d.getTime()), clock: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, pic, lines: done ? 200 : lines, into, done, bits: done ? 21 * PLAY.bits : Math.max(0, (n - 1) * PLAY.bits + lines * 1200), phase};
}
export const NAME = 'Mariner 4';
