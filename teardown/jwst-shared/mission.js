// JWST's numbers for the page, one source for the 3D, the panels and the score (FACTS.md; [S] sourced, [D] derived,
// [E] estimate, MODEL = a modelling choice). Three clocks, one per sequence:
//  deploy: days since launch (25/12/2021 12:20 UTC [S]); every joint's motion from the deployment log (dates [S] from
//          Parrish & Starr 2022, times of day MODEL unless given); the distance and speed from JPL Horizons [S].
//  shield: a step through the five layers, 0 (sunlight arriving) .. 6 (past layer 5): the hot side ≈85 °C and the cold
//          side ≈-233 °C [S]; the three layers between: MODEL.
//  align:  the mirror's commissioning, 0 (18 separate star images, Feb 2022) .. 4 (aligned, spring 2022) - stage
//          names [S], dates [E].
import {TRAJ} from './traj.js';

export const D2R = Math.PI / 180;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smoother = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * u * (u * (u * 6 - 15) + 10);
};
export const pad = (n) => String(Math.floor(n)).padStart(2, '0');
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

// ------------------------------------------------------------ deploy
export const LAUNCH = Date.UTC(2021, 11, 25, 12, 20);
// [key, day start, day end, the phase line]: day 0 = launch. Dates [S] (Parrish & Starr), hours MODEL except: the
// separation (L + 27.187 min [S]), the array (~30 min after launch [S]), MCC-1a (26/12 00:50, 64 min [S]), the last
// layer tensioned (4/1 ≈16:59 UTC [E]), the last wing latched (8/1 ≈18:17 UTC [E]), MCC-2 (24/1 ≈19:00, 297 s [S]).
export const EVENTS = [
  ['sep', 0.01888, 0.0192, 'TÁCH KHỎI TÊN LỬA ARIANE 5'],
  ['array', 0.0205, 0.0295, 'MỞ PIN MẶT TRỜI'],
  ['mcc1', 0.5208, 0.5653, 'ĐỐT ĐỘNG CƠ 64 PHÚT · THÊM 20 M/S'],
  ['hga', 1.72, 1.79, 'MỞ ĂNG-TEN HGA'],
  ['palletF', 2.86, 3.0, 'HẠ BỆ TRƯỚC CỦA TẤM CHẮN'],
  ['palletA', 3.12, 3.26, 'HẠ BỆ SAU'],
  ['dta', 4.04, 4.24, 'DỰNG THÁP: ĐẨY KÍNH LÊN KHỎI THÂN TÀU'],
  ['flap', 4.98, 5.03, 'MỞ CÁNH CÂN BẰNG ÁP SUẤT ÁNH SÁNG'],
  ['cover', 5.22, 5.27, 'CUỘN BẠT CHE CÁC TẤM CHẮN'],
  ['boomS', 6.18, 6.44, 'DUỖI CẦN GIỮA THỨ NHẤT'],
  ['boomP', 7.12, 7.38, 'DUỖI CẦN GIỮA THỨ HAI'],
  ['t1', 8.92, 9.02, 'KÉO CĂNG LỚP 1'],
  ['t2', 9.1, 9.2, 'KÉO CĂNG LỚP 2'],
  ['t3', 9.28, 9.38, 'KÉO CĂNG LỚP 3'],
  ['t4', 10.0, 10.08, 'KÉO CĂNG LỚP 4'],
  ['t5', 10.12, 10.194, 'KÉO CĂNG LỚP 5 · TẤM CHẮN XONG'],
  ['smss', 10.96, 11.06, 'GẬP RA GƯƠNG PHỤ'],
  ['wingS', 12.92, 13.02, 'MỞ CÁNH GƯƠNG THỨ NHẤT'],
  ['wingP', 14.15, 14.248, 'CÁNH GƯƠNG CUỐI KHÓA VÀO VỊ TRÍ'],
  ['mcc2', 30.2747, 30.2781, 'ĐỐT ĐỘNG CƠ 297 GIÂY · VÀO QUỸ ĐẠO QUANH L2'],
];
export const EV = Object.fromEntries(EVENTS.map(([k, a, b, s]) => [k, {a, b, s}]));
export const DEPLOY_END = 30.6;
const kOf = (k, day) => smoother((day - EV[k].a) / (EV[k].b - EV[k].a));

/** the distance from the Earth's centre (km) and the speed (km/s) at a day [S Horizons; before its first row: linear
 * from the surface at launch, MODEL] */
export function trajAt(day) {
  const {t0, step, km, v} = TRAJ;
  if (day <= t0) {
    const f = clamp(day / t0, 0, 1);
    return {km: 6371 + (km[0] * 1000 - 6371) * f, v: v[0]};
  }
  const x = (day - t0) / step;
  const i = Math.min(km.length - 2, Math.floor(x));
  const u = clamp(x - i, 0, 1);
  return {km: (km[i] + (km[i + 1] - km[i]) * u) * 1000, v: v[i] + (v[i + 1] - v[i]) * u};
}
/** the Earth seen from Webb at a day: the point under Webb, the subsolar point, the Sun-Earth-Webb angle [D] */
export function geoAt(day) {
  const {t0, step, lat, lon, th, slat, slon} = TRAJ;
  const x = clamp((day - t0) / step, 0, lat.length - 1.001);
  const i = Math.floor(x);
  const u = x - i;
  const lerp = (a) => a[i] + (a[i + 1] - a[i]) * u;
  const lerpLon = (a) => {
    let d = a[i + 1] - a[i];
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    return a[i] + d * u;
  };
  return {lat: lerp(lat), lon: lerpLon(lon), th: lerp(th), slat: lerp(slat), slon: lerpLon(slon)};
}
export const MOON_KM = 384400;
export const L2_KM = 1.5e6;

export function dateOf(day) {
  const d = new Date(LAUNCH + day * 864e5);
  return {date: `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`, clock: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`};
}

export function deployAt(day) {
  const st = {
    array: kOf('array', day),
    hga: kOf('hga', day),
    palletF: kOf('palletF', day),
    palletA: kOf('palletA', day),
    dta: kOf('dta', day),
    flap: kOf('flap', day),
    cover: kOf('cover', day),
    boomS: kOf('boomS', day),
    boomP: kOf('boomP', day),
    tension: ['t1', 't2', 't3', 't4', 't5'].map((k) => kOf(k, day)),
    smss: kOf('smss', day),
    wingS: kOf('wingS', day),
    wingP: kOf('wingP', day),
  };
  const done = EVENTS.filter(([, a]) => day >= a);
  const last = done[done.length - 1];
  const next = EVENTS.find(([, a]) => day < a);
  const tr = trajAt(day);
  const {date, clock} = dateOf(day);
  const burning = (day >= EV.mcc1.a && day < EV.mcc1.b) || (day >= EV.mcc2.a && day < EV.mcc2.b);
  const steps = EVENTS.filter(([k]) => !['sep', 'mcc1', 'mcc2'].includes(k));
  const nDone = steps.filter(([, , b]) => day >= b).length;
  return {
    s: day,
    day,
    date,
    clock: `${clock} · NGÀY ${vn(Math.max(0, day), 1)}`,
    km: tr.km,
    v: tr.v,
    state: st,
    burning,
    stepsDone: nDone,
    steps: steps.length,
    last: last ? last[0] : null,
    next: next ? next[0] : null,
    // the last event's line while it runs and a little after; between events, the cruise and what comes next
    phase: day < EV.sep.a ? 'TRÊN TÊN LỬA, GẤP GỌN TRONG CHÓP MŨI 5 M' : day > EV.wingP.b + 0.05 && day < EV.mcc2.a ? 'MỞ XONG · ĐANG BAY VỀ ĐIỂM L2' : day > last[2] + 0.3 && next ? `ĐANG BAY · SẮP TỚI: ${next[3]}` : last[3],
  };
}

// ------------------------------------------------------------ the sunshield's temperatures
// layer 1 (Sun side) ≈85 °C and layer 5 ≈-233 °C [S NASA's headline pair]; the three between: MODEL (a smooth fall)
export const LAYER_C = [85, 15, -55, -135, -233];
export const LAYER_SRC = ['S', 'M', 'M', 'M', 'S'];
export function shieldAt(s) {
  const lay = clamp(s - 1, 0, 5); // how far the reading has climbed
  const i = Math.min(4, Math.floor(lay));
  const reached = s < 1 ? -1 : i;
  const t = reached < 0 ? null : LAYER_C[reached];
  return {
    s,
    lay,
    layer: reached,
    tC: t,
    date: reached < 0 ? 'ÁNH NẮNG' : `LỚP ${reached + 1}`,
    clock: reached < 0 ? '≈1,36 kW TRÊN MỖI M² Ở KHOẢNG CÁCH TRÁI ĐẤT' : `${vn(t)} °C${LAYER_SRC[reached] === 'M' ? ' · MÔ HÌNH' : ''}`,
    phase: s < 1 ? 'NẮNG CHIẾU VÀO MẶT DƯỚI, LỚP 1 PHỦ SILIC PHA TẠP' : s < 5.2 ? 'MỖI LỚP HẮT NHIỆT RA HAI BÊN QUA KHE GIỮA CÁC LỚP' : 'PHÍA TRÊN LẠNH TỚI −233 °C: GƯƠNG VÀ THIẾT BỊ Ở DƯỚI 50 K',
  };
}

// ------------------------------------------------------------ the mirror's alignment
// 0 the first light: 18 images of one star scattered (Feb 2022 [E]); 1 identified and stacked; 2 coarse phasing;
// 3 fine phasing (Mar 2022 [E]); 4 aligned across all instruments (late Apr 2022 [E])
export const ALIGN = [
  ['THÁNG 2/2022', 'ÁNH SAO ĐẦU TIÊN: 18 MẢNH CHO 18 ẢNH RỜI RẠC'],
  ['THÁNG 2/2022', 'XOAY TỪNG MẢNH, CHỒNG 18 ẢNH LÊN MỘT CHỖ'],
  ['THÁNG 3/2022', 'CHỈNH ĐỘ CAO TỪNG MẢNH: PHA THÔ'],
  ['THÁNG 3/2022', 'PHA TINH: 18 MẢNH THÀNH MỘT GƯƠNG'],
  ['THÁNG 4/2022', 'CĂN CHỈNH XONG CHO MỌI THIẾT BỊ'],
];
export function alignAt(s) {
  const i = clamp(Math.floor(s), 0, 4);
  return {
    s,
    stage: s,
    tiltK: 1 - smoother(s - 0.25),
    stackK: smoother((s - 0.3) / 1.0),
    phaseK: smoother((s - 1.8) / 1.6),
    date: ALIGN[i][0],
    clock: `BƯỚC ${i + 1} / 5`,
    phase: ALIGN[i][1],
  };
}
