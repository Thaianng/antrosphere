// BepiColombo, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
//
// flybyAt(s): the 6th and last Mercury flyby, seconds from closest approach (8 Jan 2025, 05:59 UTC, 295 km [WIKI]).
//   A two-body hyperbola: periherm 2,734.7 km from the centre, v_inf 1.86 km/s [D: from the SPICE-derived states in
//   data/probes/bepicolombo.json, 4.42 km/s at 2,743 km]. The plane and periherm position (night side, 70 deg N, out
//   over the pole into daylight) are an ILLUSTRATION. Engines off.
// cruiseAt(s): 15 June 2026, the last ion-engine arc [ESA-SEP3]: two T6 at ~125 mN each, then off (hour not published).
// sepAt(s): 3 Sep 2026, MTM separation, seconds from ~12:00 UTC [ESA-SIG]. The separation speed is not published: the
//   MTM drifts back at 0.10 m/s and tumbles slowly (a MODEL), dead (no computer, no antenna) [ESA-ARR].
// moiAt(s): 21 Nov 2026, the capture burn, seconds from ignition at 18:24 UTC at 635 km [ESA-MOI]. Before: the weak
//   capture orbit of the SPICE plan (a = 89,576 km on 20 Nov [D: data/probes]). The MPO's 4 axial thrusters: 79.7 N
//   is the thrust at which the planned 37 min burn ends in the planned 58 h orbit (MODEL); the burn stopped early
//   (software fault, safe mode) at ~77 % of the planned dv [ESA-MOI]: here at 1,616 s, which leaves the reported 75 h
//   orbit. Mass 2,215 kg at ignition [E: FACTS 8], Isp 300 s [E]. Periherm at the burn start (MODEL).
// mioAt(s): 9 Dec 2026 (PLANNED), seconds from the release. In Mio's orbit (590 x 11,640 km, polar) near apoherm; a
//   spiral spring pushes Mio out spinning [ISAS-26]; 0.08 m/s and the spin build-up are a MODEL.
export const D2R = Math.PI / 180;
export const GM = 22032e9; // m3/s2 [MFS]
export const RM = 2439.7e3; // m

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const pad = (n) => String(n).padStart(2, '0');
const hms = (base, s) => {
  const x = ((Math.floor(base + s) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
const mmss = (s) => {
  const a = Math.abs(Math.round(s));
  const h = Math.floor(a / 3600);
  return h ? `${h}:${pad(Math.floor((a % 3600) / 60))}:${pad(a % 60)}` : `${Math.floor(a / 60)}:${pad(a % 60)}`;
};
export {mmss};

/** a 2-D table [s, x, y, vx, vy, m] at 1 s, integrated (RK4) from s=0 in both directions; F(s) thrust against v */
function table(x0, y0, vx0, vy0, m0, s0, s1, F = () => 0, isp = 300, dt = 1) {
  const acc = (x, y, vx, vy, m, s) => {
    const r = Math.hypot(x, y);
    const v = Math.hypot(vx, vy);
    const a = -GM / (r * r * r);
    const f = F(s) / m;
    return [a * x - (f * vx) / v, a * y - (f * vy) / v];
  };
  const run = (h, n) => {
    const out = [];
    let [x, y, vx, vy, m, s] = [x0, y0, vx0, vy0, m0, 0];
    for (let i = 0; i <= n; i++) {
      out.push([s, x, y, vx, vy, m]);
      const k1 = acc(x, y, vx, vy, m, s);
      const k2 = acc(x + (vx * h) / 2, y + (vy * h) / 2, vx + (k1[0] * h) / 2, vy + (k1[1] * h) / 2, m, s + h / 2);
      const k3 = acc(x + ((vx + (k1[0] * h) / 2) * h) / 2, y + ((vy + (k1[1] * h) / 2) * h) / 2, vx + (k2[0] * h) / 2, vy + (k2[1] * h) / 2, m, s + h / 2);
      const k4 = acc(x + (vx + (k2[0] * h) / 2) * h, y + (vy + (k2[1] * h) / 2) * h, vx + k3[0] * h, vy + k3[1] * h, m, s + h);
      x += (h / 6) * (vx + 2 * (vx + (k1[0] * h) / 2) + 2 * (vx + (k2[0] * h) / 2) + (vx + k3[0] * h));
      y += (h / 6) * (vy + 2 * (vy + (k1[1] * h) / 2) + 2 * (vy + (k2[1] * h) / 2) + (vy + k3[1] * h));
      vx += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      vy += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      m -= (Math.abs(F(s)) / (isp * 9.80665)) * Math.abs(h);
      s += h;
    }
    return out;
  };
  const back = s0 < 0 ? run(-dt, Math.round(-s0 / dt)).reverse() : [];
  const fwd = run(dt, Math.round(s1 / dt));
  return [...back.slice(0, -1), ...fwd];
}
const look = (tab, s) => {
  const t0 = tab[0][0];
  const dt = tab[1][0] - t0;
  const i = clamp(Math.floor((s - t0) / dt), 0, tab.length - 2);
  const a = tab[i];
  const b = tab[i + 1];
  const f = clamp((s - a[0]) / dt, 0, 1);
  return a.map((v, k) => v + (b[k] - v) * f);
};

// ------------------------------------------------------------ flyby 6
export const FLYBY = {rp: RM + 295e3, vinf: 1863, ca: 5 * 3600 + 59 * 60, pre: -2400, post: 1800};
FLYBY.vp = Math.sqrt(FLYBY.vinf ** 2 + (2 * GM) / FLYBY.rp);
const FB_TAB = table(FLYBY.rp, 0, 0, FLYBY.vp, 4000, FLYBY.pre, FLYBY.post, () => 0, 300, 2);
export function flybyAt(s) {
  const [, x, y, vx, vy] = look(FB_TAB, s);
  const r = Math.hypot(x, y);
  const v = Math.hypot(vx, vy);
  let phase;
  if (s < -900) phase = 'LẦN BAY QUA SAO THỦY THỨ 6, CŨNG LÀ LẦN CUỐI · TIẾN VÀO TỪ PHÍA ĐÊM';
  else if (s < -60) phase = 'BAY VÀO VÙNG TỐI CỦA SAO THỦY · TÀU TỰ LÁI, MẤT LIÊN LẠC';
  else if (s < 120) phase = 'GẦN NHẤT: CÁCH MẶT ĐẤT 295 KM';
  else if (s < 600) phase = 'VƯỢT QUA CỰC BẮC, RA VÙNG CÓ NẮNG · 3 CAMERA M-CAM CHỤP ẢNH';
  else phase = 'LỰC HẤP DẪN SAO THỦY HÃM TÀU LẠI · SẴN SÀNG CHO NĂM 2026';
  return {s, date: '08/01/2025', clock: hms(FLYBY.ca, s), x, y, vx, vy, r, h: r - RM, v, phase};
}

// ------------------------------------------------------------ the last ion arc
export const CRUISE = {F: 0.125, n: 2, m: 3600, off: 5.0, pre: -30, post: 20};
export function cruiseAt(s) {
  // the film shows a few seconds around the switch-off; k per engine (two lit, 1 and 3)
  const k = s < 0 ? 1 : Math.max(0, 1 - s / 1.2);
  return {
    s,
    date: '15/06/2026',
    clock: '',
    k,
    thrust: CRUISE.F * CRUISE.n * k,
    acc: (CRUISE.F * CRUISE.n * k) / CRUISE.m,
    phase: s < 0 ? 'HAI ĐỘNG CƠ ION T6 ĐANG ĐẨY · MỖI CÁI ~125 mN, BẰNG SỨC NẶNG BA ĐỒNG XU' : 'ĐỘNG CƠ ION TẮT LẦN CUỐI · SAU GẦN 8 NĂM BAY',
  };
}

// ------------------------------------------------------------ MTM separation
export const SEP = {utc: 12 * 3600, v: 0.1, spin: 0.25, pre: -60, post: 3600};
export function sepAt(s) {
  const d = s < 0 ? 0 : SEP.v * s;
  let phase;
  if (s < 0) phase = '3/9/2026 · MTM CHỤP NHỮNG ẢNH CUỐI · CHUẨN BỊ TÁCH';
  else if (s < 120) phase = 'MTM TÁCH RA · TỪ NAY BEPI DÙNG ĐỘNG CƠ HOÁ HỌC CỦA MPO';
  else phase = 'MTM KHÔNG CÒN MÁY TÍNH, KHÔNG ĂNG-TEN · TRÔI LẠI QUANH MẶT TRỜI';
  return {s, date: '03/09/2026', clock: hms(SEP.utc, s), d, tumble: s < 0 ? 0 : (SEP.spin * s * D2R) % (2 * Math.PI), phase};
}

// ------------------------------------------------------------ the capture burn
export const MOI = {
  utc: 18 * 3600 + 24 * 60,
  F: 79.7, // MODEL (see above)
  plan: 37 * 60,
  cut: 1616, // MODEL: where the 75 h orbit is reached
  m0: 2215,
  isp: 300,
  rp: RM + 635e3,
  aPre: 89576e3,
  pre: -1800,
  post: 2400,
  Tplan: 58,
  Tgot: 75,
};
MOI.vp = Math.sqrt(GM * (2 / MOI.rp - 1 / MOI.aPre));
const thrustAt = (s) => (s >= 0 && s < MOI.cut ? MOI.F : 0);
const MOI_TAB = table(MOI.rp, 0, 0, MOI.vp, MOI.m0, MOI.pre, MOI.post, thrustAt, MOI.isp, 1);
export {MOI_TAB};
const v0 = MOI.vp;
export function moiAt(s) {
  const [, x, y, vx, vy, m] = look(MOI_TAB, s);
  const r = Math.hypot(x, y);
  const v = Math.hypot(vx, vy);
  const eps = (v * v) / 2 - GM / r;
  const a = -GM / (2 * eps);
  const T = (2 * Math.PI * Math.sqrt(a ** 3 / GM)) / 3600;
  const burning = s >= 0 && s < MOI.cut;
  const dv = MOI.isp * 9.80665 * Math.log(MOI.m0 / m);
  const k = burning ? smooth(s / 6) * (1 - smooth((s - MOI.cut + 3) / 3)) : 0;
  let phase;
  if (s < -600) phase = 'SAO THỦY ĐÃ “BẮT NHẸ” TÀU TỪ TRƯỚC, KHÔNG CẦN HÃM MẠNH · QUỸ ĐẠO CÒN RẤT RỘNG';
  else if (s < 0) phase = 'QUAY ĐUÔI MPO VỀ PHÍA TRƯỚC · 4 ĐỘNG CƠ 22 N HƯỚNG THEO CHIỀU BAY';
  else if (burning) phase = 'ĐỐT HÃM Ở ĐỘ CAO 635 KM · KẾ HOẠCH 37 PHÚT';
  else if (s < MOI.cut + 600) phase = 'LỖI PHẦN MỀM: MÁY TẮT SỚM, TÀU VÀO CHẾ ĐỘ AN TOÀN · ĐẠT ~77 % ΔV';
  else phase = 'QUỸ ĐẠO 75 GIỜ THAY VÌ 58 GIỜ · ESA: KHÔNG CẦN ĐỐT BÙ';
  return {
    s,
    date: '21/11/2026',
    clock: hms(MOI.utc, s),
    x,
    y,
    vx,
    vy,
    r,
    h: r - RM,
    v,
    m,
    dv: Math.max(0, dv),
    eps,
    T,
    burning,
    k,
    thrust: thrustAt(s),
    burnS: clamp(s, 0, MOI.cut),
    phase,
    v0,
  };
}

// ------------------------------------------------------------ Mio leaves (planned)
export const MIO = {rp: RM + 590e3, ra: RM + 11640e3, v: 0.08, spin0: 3, spin1: 15, pre: -20, post: 600};
MIO.a = (MIO.rp + MIO.ra) / 2;
MIO.T = (2 * Math.PI * Math.sqrt(MIO.a ** 3 / GM)) / 3600;
export const MPO_FINAL = {rp: RM + 480e3, ra: RM + 1500e3};
MPO_FINAL.a = (MPO_FINAL.rp + MPO_FINAL.ra) / 2;
MPO_FINAL.T = (2 * Math.PI * Math.sqrt(MPO_FINAL.a ** 3 / GM)) / 3600;
export function mioAt(s) {
  const d = s < 0 ? 0 : MIO.v * s;
  // spin: the spring gives some, Mio spins itself up to 15 rpm (MODEL: 3 -> 15 rpm over the first minutes)
  const rpm = s < 0 ? 0 : MIO.spin0 + (MIO.spin1 - MIO.spin0) * smooth(s / 300);
  // spin angle = integral of rpm (closed form for the smoothstep ramp would be long: a fine sum is cheap enough)
  let ang = 0;
  if (s > 0) {
    const n = 60;
    const h = s / n;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * h;
      ang += (MIO.spin0 + (MIO.spin1 - MIO.spin0) * smooth(u / 300)) * h;
    }
    ang *= (2 * Math.PI) / 60;
  }
  let phase;
  if (s < 0) phase = 'KẾ HOẠCH 9/12/2026 · CẮT DÂY GIỮ CUỐI CÙNG GIỮA MPO VÀ MIO';
  else if (s < 120) phase = 'LÒ XO XOẮN ĐẨY MIO RA, VỪA ĐẨY VỪA QUAY';
  else phase = 'MIO TỰ QUAY LÊN 15 VÒNG/PHÚT · RỒI BUNG 4 DÂY 15 M VÀ 2 CẦN 5 M';
  return {s, date: '09/12/2026', clock: 'KẾ HOẠCH', d, rpm, ang, phase, planned: true};
}

export const NAME = 'BepiColombo';
