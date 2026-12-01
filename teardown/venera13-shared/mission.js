// Venera 13, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
//
// The atmosphere: VIRA (Seiff et al. 1985, mid-latitude) density, temperature and pressure, 0-70 km; above 70 km an
// exponential with a 5.2 km scale height (MODEL, for the entry only).
// sepAt(s): 27 Feb 1982, s from the separation of the descent vehicle (the hour is not published). It drifts off at
//   0.3 m/s (MODEL); the bus turns (MODEL) and burns 60.2 s for 224.35 m/s onto its flyby path [LAV-1314]: 9.86 kN
//   (the KTDU-425A low-thrust mode) and 3.62 kg/s (218 kg / 60.2 s) are consistent with that [D]. Burn start: MODEL.
// descentAt(s): 1 Mar 1982, s from touchdown (03:57:21 UT [SID]); entry 62 min before [LAV-1314].
//   Entry: 1,643.72 kg, the 2.4 m sphere (Cd 1.0), 11.2 km/s at 125 km, -18.5 deg (Venera 11/12 values, MODEL for
//   13), integrated (RK2, 0.05 s). The load falls to 2 g at 62.4 km after 38 s: the scheme's trigger for the chutes
//   (62-67 km [LAV-1112]) [D]. Hemispheres apart 12 s later, the lower one 4 s after that [LAV-1112 ranges].
//   Brake chute (24 m2) to 47 km [HABR]; then free fall on the 2.1 m drag plate: v = sqrt(2mg / (rho Cd A)),
//   760 kg, Cd 1.15 (MODEL, fitted: it gives both the ~52 min fall [LAV-1112 analogues] and 7.5 m/s at touchdown
//   [SID]); the ground at +1.9 km [LAV-1314]. The chute phase: 9 min (the scheme's 9-10 min [LAV-1112]); entry is then
//   ~62.7 min before touchdown ("62 min" [LAV-1314]). Only touchdown is a published Venera 13 time: the page shows the
//   rest as time to touchdown.
// surfaceAt(s): s from touchdown: the drill at 32 s for 2 min [LAV-1314, ML-13], the cameras from 4 min [LAV-1314],
//   one line every 0.82 s [ML-CAM], ~1,000 lines per 180 deg [D: Venera 11's 252 x 1000 in 14 min], the caps blown
//   (time not published: MODEL 20 s), the PrOP-V arm (MODEL 40 s); data for 127 min [SID], ended by command.
export const RV = 6051.8e3;
export const GMV = 3.24859e14;
export const G0 = 8.87;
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

// ------------------------------------------------------------ VIRA
const VH = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
const VRHO = [64.79, 48.92, 36.65, 27.02, 19.85, 14.35, 10.2, 7.13, 4.8, 3.03, 1.594, 0.7056, 0.2925, 0.1176, 0.03966];
const VT = [735.3, 696.8, 658.2, 620.8, 580.7, 539.2, 496.9, 455.5, 417.6, 379.7, 350.5, 302.3, 262.8, 243.2, 229.8];
const VP = [92.1, 66.65, 47.39, 33.04, 22.52, 14.93, 9.851, 6.023, 3.501, 1.979, 1.066, 0.5314, 0.2357, 0.09765, 0.0369];
const lerpTab = (tab, hk, log) => {
  if (hk <= 0) return tab[0];
  for (let i = 0; i < VH.length - 1; i++)
    if (hk <= VH[i + 1]) {
      const f = (hk - VH[i]) / (VH[i + 1] - VH[i]);
      return log ? Math.exp(Math.log(tab[i]) + (Math.log(tab[i + 1]) - Math.log(tab[i])) * f) : tab[i] + (tab[i + 1] - tab[i]) * f;
    }
  return null;
};
export const rhoAt = (h) => {
  const hk = h / 1000;
  if (hk > 70) return VRHO[14] * Math.exp(-(hk - 70) / 5.2);
  return lerpTab(VRHO, hk, true);
};
export const tempAt = (h) => (h / 1000 > 70 ? VT[14] : lerpTab(VT, h / 1000, false));
export const presAt = (h) => {
  const hk = h / 1000;
  if (hk > 70) return VP[14] * Math.exp(-(hk - 70) / 5.2);
  return lerpTab(VP, hk, true);
};

// ------------------------------------------------------------ separation from the bus (27 Feb 1982)
export const SEP = {v: 0.3, slew0: 60, slew1: 300, burn0: 360, burn: 60.2, F: 9860, mdot: 218 / 60.2, m0: 4397.85 - 1643.72 - 8.9, dv: 224.35, pre: -30, post: 900};
export function sepAt(s) {
  const d = s < 0 ? 0 : SEP.v * s;
  const slew = smooth((s - SEP.slew0) / (SEP.slew1 - SEP.slew0)) * 90;
  const tb = clamp(s - SEP.burn0, 0, SEP.burn);
  const m = SEP.m0 - SEP.mdot * tb;
  const dv = 277 * 9.80665 * Math.log(SEP.m0 / m); // Isp 277 s [D: from the published dv, time and mass]
  const burning = s >= SEP.burn0 && s < SEP.burn0 + SEP.burn;
  const k = burning ? smooth((s - SEP.burn0) / 1.5) * (1 - smooth((s - SEP.burn0 - SEP.burn + 1) / 1)) : 0;
  // the bus moves off sideways after its burn (in the film frame: the bus's distance from the sphere)
  const busD = tb > 0 ? 0.5 * dv * tb + dv * Math.max(0, s - SEP.burn0 - SEP.burn) : 0; // ≈ constant acceleration
  let phase;
  if (s < 0) phase = '27/2/1982 · HAI NGÀY TRƯỚC KHI TỚI SAO KIM · KHOANG ĐỔ BỘ ĐÃ LÀM LẠNH TỚI −12,3 °C';
  else if (s < SEP.slew0) phase = 'QUẢ CẦU 2,4 M TÁCH KHỎI TÀU MẸ';
  else if (s < SEP.burn0) phase = 'TÀU MẸ XOAY NGANG ĐỂ NÉ SAO KIM';
  else if (burning) phase = 'TÀU MẸ ĐỐT 60 GIÂY · BAY VÒNG QUA, CÁCH 36.000 KM';
  else phase = 'QUẢ CẦU LAO MỘT MÌNH VỀ SAO KIM · TÀU MẸ SẼ CHUYỂN TIẾP TÍN HIỆU';
  return {s, date: '27/02/1982', clock: '', d, slew, burning, k, dv: Math.max(0, dv), m, busD, phase};
}

// ------------------------------------------------------------ descent (1 March 1982)
export const DESC = {utc: 3 * 3600 + 57 * 60 + 21, chuteDur: 540, h0: 125e3, v0: 11200, gam: -18.5, mE: 1643.72, AE: Math.PI * 1.2 ** 2, CdE: 1.0, mL: 760, AL: Math.PI * 1.05 ** 2, CdL: 1.15, ground: 1.9e3, chuteH: 47e3, split: 12, lower: 4, chuteA: 24, chuteCd: 0.8};
// the entry, from s = entry until the 2 g trigger
const ENTRY = (() => {
  const out = [];
  let r = RV + DESC.h0;
  let vr = DESC.v0 * Math.sin((DESC.gam * Math.PI) / 180);
  let vt = DESC.v0 * Math.cos((DESC.gam * Math.PI) / 180);
  let x = 0;
  let t = 0;
  let peak = 0;
  const dt = 0.05;
  let trig = null;
  for (let i = 0; i < 4000; i++) {
    const v = Math.hypot(vr, vt);
    const h = r - RV;
    const D = (0.5 * rhoAt(h) * v * v * DESC.CdE * DESC.AE) / DESC.mE;
    const g = D / 9.80665;
    peak = Math.max(peak, g);
    const gam = Math.atan2(vr, vt);
    const q = rhoAt(h) * v * v * v;
    if (i % 4 === 0) out.push([t, h, v, g, x, gam, q]);
    if (peak > 10 && g < 2) {
      trig = {t, h, v, gam};
      out.push([t, h, v, g, x, gam, q]);
      break;
    }
    const ar = -GMV / (r * r) + (vt * vt) / r - (D * vr) / v;
    const at = (-vr * vt) / r - (D * vt) / v;
    vr += ar * dt;
    vt += at * dt;
    r += vr * dt;
    x += (vt * dt * RV) / r;
    t += dt;
  }
  const qMax = Math.max(...out.map((r) => r[6]));
  for (const r of out) r[6] /= qMax;
  return {out, trig, peak};
})();
export const ENTRY_PEAK = ENTRY.peak;
export const CHUTE_T = ENTRY.trig.t; // s after entry
export const CHUTE_H = ENTRY.trig.h;
// the free fall from 47 km on the plate, then fitted back from touchdown
const FALL = (() => {
  const out = [];
  let h = DESC.chuteH;
  let t = 0;
  while (h > DESC.ground) {
    const v = Math.sqrt((2 * DESC.mL * G0) / (rhoAt(h) * DESC.CdL * DESC.AL));
    out.push([t, h, v]);
    h -= v * 0.5;
    t += 0.5;
  }
  out.push([t, DESC.ground, Math.sqrt((2 * DESC.mL * G0) / (rhoAt(DESC.ground) * DESC.CdL * DESC.AL))]);
  return {out, dur: t};
})();
export const FALL_DUR = FALL.dur;
// timeline in s from touchdown
const REL = -FALL.dur;
export const EV = {
  entry: REL - DESC.chuteDur - CHUTE_T,
  chute: REL - DESC.chuteDur,
  split: REL - DESC.chuteDur + DESC.split,
  lower: REL - DESC.chuteDur + DESC.split + DESC.lower,
  release: REL,
  touch: 0,
};
const lookT = (tab, t) => {
  if (t <= tab[0][0]) return tab[0];
  for (let i = 0; i < tab.length - 1; i++)
    if (t <= tab[i + 1][0]) {
      const f = (t - tab[i][0]) / (tab[i + 1][0] - tab[i][0]);
      return tab[i].map((v, k) => v + (tab[i + 1][k] - v) * f);
    }
  return tab[tab.length - 1];
};
export function descentAt(s) {
  let h;
  let v;
  let g = 0;
  let gam = -Math.PI / 2;
  let q = 0;
  let stage;
  if (s < EV.chute) {
    const row = lookT(ENTRY.out, s - EV.entry);
    [, h, v, g, , gam, q] = row;
    stage = 'entry';
  } else if (s < EV.release) {
    // the chute phase: altitude falls from the trigger to 47 km; speed eases from the trigger speed to the chute's
    const u = (s - EV.chute) / (EV.release - EV.chute);
    const ease = 1 - Math.pow(1 - u, 1.25);
    h = CHUTE_H + (DESC.chuteH - CHUTE_H) * ease;
    const vChute = Math.sqrt((2 * DESC.mL * G0) / (rhoAt(h) * (DESC.CdL * DESC.AL + DESC.chuteCd * DESC.chuteA)));
    v = ENTRY.trig.v * Math.exp(-(s - EV.chute) / 6) + vChute;
    gam = ENTRY.trig.gam + (-Math.PI / 2 - ENTRY.trig.gam) * Math.min(1, (s - EV.chute) / 8);
    stage = 'chute';
  } else if (s < 0) {
    const row = lookT(FALL.out, s - EV.release);
    [, h, v] = row;
    stage = 'fall';
  } else {
    h = DESC.ground;
    v = 0;
    stage = 'down';
  }
  const tK = tempAt(h);
  let phase;
  if (s < EV.entry) phase = '1/3/1982 · QUẢ CẦU 2,4 M LAO TỚI SAO KIM VỚI 11,2 KM/S';
  else if (s < EV.chute) phase = 'XUYÊN KHÍ QUYỂN: LỚP KHÍ TRƯỚC MẶT NÓNG RỰC · HÃM TỚI ~140 G (MÔ HÌNH)';
  else if (s < EV.split) phase = 'Ở 62 KM: BUNG DÙ KÉO';
  else if (s < EV.lower + 6) phase = 'VỎ CẦU TÁCH ĐÔI · DÙ HÃM 24 M² BUNG · MÁY PHÁT BẬT';
  else if (s < EV.release) phase = 'TREO DÙ XUYÊN QUA TẦNG MÂY AXIT SUNFURIC';
  else if (s < EV.release + 240) phase = 'Ở 47 KM: CẮT DÙ · RƠI TỰ DO, CHỈ HÃM BẰNG ĐĨA 2,1 M';
  else if (s < -2400) phase = 'GẦN MỘT GIỜ RƠI TỰ DO XUYÊN LỚP KHÍ CO₂ NÓNG DẦN';
  else if (s < -60) phase = 'KHÔNG KHÍ ĐẶC DẦN · TÀU RƠI CHẬM DẦN';
  else if (s < 0) phase = 'SẮP CHẠM ĐẤT · 7,5 M/S';
  else phase = 'CHẠM ĐẤT 03:57:21 UTC · 7,5° NAM, 303° ĐÔNG';
  return {s, date: '01/03/1982', clock: hms(DESC.utc, s), h, alt: h - DESC.ground, v, g, gam, q, stage, tC: tK - 273.15, bar: presAt(h), phase};
}

// ------------------------------------------------------------ on the surface
export const SURF = {drill0: 32, drill: 120, caps: 20, arm: 40, cam0: 240, line: 0.82, lines180: 1000, end: 127 * 60, design: 32 * 60, tC: 462, atm: 88.7};
export function surfaceAt(s) {
  const drill = clamp((s - SURF.drill0) / SURF.drill, 0, 1);
  const caps = clamp((s - SURF.caps) / 1.2, 0, 1);
  const arm = smooth((s - SURF.arm) / 3);
  const lines = Math.max(0, (s - SURF.cam0) / SURF.line);
  const scan = (lines % SURF.lines180) / SURF.lines180; // 0..1 across one 180 deg sweep
  const sweeps = Math.floor(lines / SURF.lines180);
  let phase;
  if (s < 2) phase = 'CHẠM ĐẤT 7,5 M/S · NẢY MỘT LẦN RỒI NẰM YÊN';
  else if (s < SURF.drill0) phase = 'HAI NẮP ỐNG KÍNH BẬT RA · LẦN NÀY CẢ HAI ĐỀU BUNG';
  else if (s < SURF.drill0 + SURF.drill) phase = 'MŨI KHOAN KHOAN ĐÁ 2 PHÚT · HÚT MẪU QUA KHOANG KHÓA KHÍ';
  else if (s < SURF.cam0) phase = 'TIA X PHÂN TÍCH MẪU: ĐÁ BAZAN GIÀU KALI';
  else if (s < SURF.design) phase = 'HAI CAMERA QUÉT TỪNG DÒNG · NHỮNG ẢNH MÀU ĐẦU TIÊN TỪ SAO KIM';
  else if (s < SURF.end) phase = 'ĐÃ QUÁ 32 PHÚT THIẾT KẾ · VẪN GỬI DỮ LIỆU';
  else phase = '127 PHÚT · TRÁI ĐẤT RA LỆNH NGỪNG THU KHI TÀU MẸ BAY XA';
  return {s, date: '01/03/1982', clock: hms(DESC.utc, s), drill, caps, arm, lines, scan, sweeps, tC: SURF.tC, atm: SURF.atm, phase, alive: s < SURF.end};
}

export const NAME = 'Venera 13';
