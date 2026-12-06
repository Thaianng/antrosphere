// Hubble's numbers for the page, one source for the 3D, the panels and the score (FACTS.md; [S] sourced, [D] derived,
// MODEL = a modelling choice). Four clocks, one per sequence:
//  orbit: seconds along a pass (TLE 30 Nov 2026: 467 x 470 km, 93.97 min, i 28.475 deg [S/D]); the ground point over
//         the open Pacific is an illustration (MODEL).
//  light: nanoseconds since a wavefront crossed the aperture plane: 10.1 m down to the primary, 4.85 m up to the
//         secondary, 6.4 m back through the hole to the f/24 focus, ≈71 ns [D].
//  flaw:  the year, 1990.3 .. 1994.2: the primary's edge ~2 µm too flat [S] until COSTAR + WFPC2 (Dec 1993) [S].
//  sun:   seconds into a slew (MODEL profile, top rate 0.1 deg/s = 90 deg in 15 min [S]) that brings the Sun inside
//         35 deg of the line of sight: the aperture door shuts like an eyelid (closes within 60 s, shut before 20 deg
//         [S]). A simulated case, said on screen: Hubble is never commanded toward the Sun.
import {HST} from '../../scripts/crafts/hubble.mjs';

export const RE = 6371e3;
export const ORB = {hp: 467e3, ha: 470e3, T: 93.97 * 60, inc: 28.475, v: 7630, perDay: 15.32, a: 6846.6e3};
ORB.h = (ORB.hp + ORB.ha) / 2;
export const D2R = Math.PI / 180;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const pad = (n) => String(Math.floor(n)).padStart(2, '0');
export const hms = (s) => {
  const t = ((s % 86400) + 86400) % 86400;
  return `${pad(t / 3600)}:${pad((t % 3600) / 60)}:${pad(t % 60)}`;
};
export const mmss = (s) => `${pad(Math.max(0, s) / 60)}:${pad(Math.max(0, s) % 60)}`;

// ------------------------------------------------------------ orbit
// the pass starts at the TLE epoch's minute (11:54 UTC, 30 Nov 2026 [S]); the ground point: MODEL (open Pacific)
const T0 = 11 * 3600 + 54 * 60;
export const PASS = {lat: 4, lon: -165, head: 63, dur: 900};
export function orbitAt(s) {
  const gs = ORB.v * RE / (RE + ORB.h); // ground speed [D]
  const km = (gs * s) / 1000;
  return {
    s,
    date: '30/11/2026',
    clock: hms(T0 + s),
    alt: ORB.h,
    v: ORB.v,
    ground: gs,
    km,
    orbitFrac: s / ORB.T,
    phase: 'BAY QUANH TRÁI ĐẤT Ở 470 KM · MỖI VÒNG 94 PHÚT',
  };
}

// ------------------------------------------------------------ light
// a ray at radius r (builder frame: +y = V1; the ray in the plane x = 0, at z = +-r) - from above the aperture plane to
// the primary, toward the primary focus (R/2), caught by the secondary, back down to the focus. flawK (0..1) moves the
// edge rays' focus (the drawing is exaggerated: MODEL)
const PM = HST.pm;
const sag = (r) => (r * r) / (2 * PM.Rc);
const F1 = PM.Rc / 2; // 5.52 m [D]
export const FOCUS = HST.focus;
export function rayPath(r, flawK = 0, top = HST.ls.y1 + 0.6) {
  const P = [0, sag(r), r];
  // toward F1, to the secondary's plane
  const ys = HST.sm.y + 0.004;
  const k = (ys - P[1]) / (F1 - P[1]);
  const S = [0, ys, r * (1 - k)];
  // the focus: perfect at FOCUS; with the flaw the edge rays (beyond 60 % of the radius) cross lower (PHÓNG ĐẠI)
  const e = Math.max(0, (Math.abs(r) - 0.55) / (PM.D / 2 - 0.55));
  const fy = FOCUS - 0.9 * flawK * e * e;
  const F = [0, fy, 0];
  // past the focus, on the same line
  const d = [F[0] - S[0], F[1] - S[1], F[2] - S[2]];
  const L = Math.hypot(...d);
  const E = [F[0] + (d[0] / L) * 0.55, F[1] + (d[1] / L) * 0.55, F[2] + (d[2] / L) * 0.55];
  return [[0, top, r], P, S, F, E];
}
const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const C = 0.299792458; // m per ns
const REF = rayPath(0.9, 0, HST.ls.y1);
export const LIGHT = {
  down: len(REF[0], REF[1]) / C,
  up: len(REF[1], REF[2]) / C,
  back: len(REF[2], REF[3]) / C,
};
LIGHT.t1 = LIGHT.down;
LIGHT.t2 = LIGHT.down + LIGHT.up;
LIGHT.t3 = LIGHT.t2 + LIGHT.back; // ≈71 ns [D]
LIGHT.path = LIGHT.t3 * C;
export function lightAt(ns) {
  const leg = ns < LIGHT.t1 ? 0 : ns < LIGHT.t2 ? 1 : ns < LIGHT.t3 ? 2 : 3;
  const metres = clamp(ns, 0, LIGHT.t3) * C;
  return {
    s: ns,
    ns,
    leg,
    metres,
    date: 'f/24',
    clock: `${ns.toFixed(1).replace('.', ',')} NANO GIÂY`,
    phase: ['ÁNH SÁNG LỌT QUA CỬA, ĐI XUỐNG GƯƠNG CHÍNH 2,4 M', 'GƯƠNG CHÍNH HẮT LÊN GƯƠNG PHỤ 0,3 M', 'GƯƠNG PHỤ HẮT NGƯỢC XUỐNG, QUA LỖ GIỮA GƯƠNG CHÍNH', 'HỘI TỤ SAU GƯƠNG CHÍNH 1,5 M · VÀO CÁC THIẾT BỊ'][leg],
  };
}

// ------------------------------------------------------------ the flaw
export const FLAW = {launch: 1990.31, first: 1990.45, sm1: 1993.93, end: 1994.2};
const MONTHS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
export function flawAt(year) {
  const k = 1 - clamp((year - FLAW.sm1) / 0.04, 0, 1);
  const m = Math.min(11, Math.floor((year % 1) * 12));
  return {
    s: year,
    year,
    flawK: k,
    date: `${MONTHS[m]}/${Math.floor(year)}`,
    clock: year < FLAW.first ? 'TRƯỚC ẢNH ĐẦU TIÊN' : year < FLAW.sm1 ? 'ẢNH NHÒE · 3 NĂM CHỜ SỬA' : 'SAU LẦN SỬA THỨ NHẤT (STS-61)',
    // the encircled-energy radius for 70 % of the light (arcsec) [S ALLEN: 0.7" flawed, 0.1" spec]
    ee70: 0.1 + 0.6 * k,
    phase: year < FLAW.sm1 ? 'MÉP GƯƠNG PHẲNG HƠN ~2 µM: TIA Ở MÉP HỘI TỤ SAI CHỖ' : 'COSTAR VÀ WFPC2 BÙ ĐÚNG LỖI ẤY: ẢNH NÉT',
  };
}

// ------------------------------------------------------------ the Sun and the door (MODEL slew; door law [S])
export const SLEW = {from: 80, to: 25, acc: 0.0006, vmax: 0.1, doorOpen: 90, doorRate: 105 / 45, start: 35, shut: 20};
{
  const tr = SLEW.vmax / SLEW.acc; // 166.7 s
  const dr = 0.5 * SLEW.acc * tr * tr; // 8.33 deg
  const dist = SLEW.from - SLEW.to;
  SLEW.tr = tr;
  SLEW.dr = dr;
  SLEW.tc = (dist - 2 * dr) / SLEW.vmax;
  SLEW.dur = 2 * tr + SLEW.tc;
}
/** degrees turned and rate (deg/s) at s */
export function slewTurn(s) {
  const {tr, dr, tc, acc, vmax, dur} = SLEW;
  const t = clamp(s, 0, dur);
  if (t < tr) return [0.5 * acc * t * t, acc * t];
  if (t < tr + tc) return [dr + vmax * (t - tr), vmax];
  const u = t - tr - tc;
  return [dr + vmax * tc + vmax * u - 0.5 * acc * u * u, vmax - acc * u];
}
const tAtAngle = (deg) => {
  let lo = 0;
  let hi = SLEW.dur;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (SLEW.from - slewTurn(m)[0] > deg) lo = m;
    else hi = m;
  }
  return hi;
};
SLEW.t35 = tAtAngle(SLEW.start);
SLEW.tShut = SLEW.t35 + SLEW.doorOpen / SLEW.doorRate;
SLEW.angShut = SLEW.from - slewTurn(SLEW.tShut)[0]; // ≈31 deg: shut well before 20 [D]
export function sunAt(s) {
  const [turned, rate] = slewTurn(s);
  const ang = SLEW.from - turned;
  const door = s < SLEW.t35 ? SLEW.doorOpen : Math.max(0, SLEW.doorOpen - SLEW.doorRate * (s - SLEW.t35));
  return {
    s,
    ang,
    rate,
    turned,
    door,
    // the wheels' share of their speed (MODEL shape: momentum follows the body rate)
    wheel: rate / SLEW.vmax,
    date: 'MÔ PHỎNG',
    clock: `${mmss(s)} TỪ LÚC BẮT ĐẦU XOAY`,
    phase: ang > SLEW.start ? 'XOAY BẰNG 4 BÁNH ĐÀ · NHANH NHẤT 90° TRONG 15 PHÚT' : door > 0 ? 'MẶT TRỜI VÀO TRONG 35°: CỬA TỰ ĐÓNG' : 'CỬA ĐÃ ĐÓNG KÍN · GƯƠNG AN TOÀN',
  };
}
export {clamp};
