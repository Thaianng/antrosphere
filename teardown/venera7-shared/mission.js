// Venera 7, everything as a function of one clock (sources: FACTS.md in this folder). s = seconds from touchdown
// (05:34:10 UT, 15 Dec 1970 [SID]; 08:34:10 Moscow [LAV-7]).
//
// The atmosphere: VIRA (Seiff et al. 1985) 0-70 km; above 70 km an exponential with a 5.2 km scale height (MODEL).
// Entry: the 500 kg capsule [LAV-7] (Ø 1.0 m, Cd 1.0, MODEL) at 135 km and 11.5 km/s [SID]; the flight-path angle is not
//   published: it is FITTED so the peak load is the published 350 g [LAV-7, SID] [D]. Integrated (RK2-like Euler, 0.02 s).
//   The chute comes out when the speed falls to 200 m/s [SID]; the height that gives (~60 km) is checked against the
//   published 55-60 km [LAV-7, SID].
// The chute phases (2.8 m² reefed cone [LAV-7]), v = sqrt(2 m g / (rho CdA)) with CdA FITTED per phase [D]:
//   reefed until the air reaches 200 °C (the cord's melting point [ML]); open: 14 m/s just before the jump [LAV-7]; the
//   jump at 19 min [ML] (fault: "dù hỏng", no cause picked) to 26 m/s [LAV-7], the torn chute losing drag until it
//   collapses 3 min before the ground (MODEL; "a few minutes" [ML]); the bare capsule 16.5 m/s at impact (16-17 [LAV-7,
//   ML, SID]); the reefed drag area so the fall takes 35 min [D: 04:59:10 -> 05:34:10 SID]. See the fit below for the one
//   published number this cannot keep. The ground: mean radius (MODEL; the site's height is not published).
// Surface: the faint signal at ~3 % [ML] (1/30 [LAV-7]) for 22 min 58 s [SID]; one second back at full strength right
//   after the impact [ML] (the bounce); then tipped (~50 deg, an inference [ML]: MODEL pose).
export const RV = 6051.8e3;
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

// ------------------------------------------------------------ entry
export const DESC = {utc: 5 * 3600 + 34 * 60 + 10, h0: 135e3, v0: 11500, m: 500, A: Math.PI * 0.5 ** 2, Cd: 1.0, vChute: 200, gPeak: 350, chuteDur: 35 * 60, reefT: 473.15, tearAt: 19 * 60, collapseBefore: 180, vOpen: 14, vTorn: 26, vImpact: 16.5};
const runEntry = (gamDeg, keep) => {
  const out = [];
  const GM = 3.24859e14;
  let r = RV + DESC.h0;
  let vr = DESC.v0 * Math.sin((gamDeg * Math.PI) / 180);
  let vt = DESC.v0 * Math.cos((gamDeg * Math.PI) / 180);
  let t = 0;
  let peak = 0;
  let tPeak = 0;
  const dt = 0.02;
  for (let i = 0; i < 40000; i++) {
    const v = Math.hypot(vr, vt);
    const h = r - RV;
    const rho = rhoAt(h);
    const D = (0.5 * rho * v * v * DESC.Cd * DESC.A) / DESC.m;
    const g = D / 9.80665;
    if (g > peak) {
      peak = g;
      tPeak = t;
    }
    if (keep && i % 5 === 0) out.push([t, h, v, g, Math.atan2(vr, vt), rho * v * v * v]);
    if (v <= DESC.vChute) {
      out.push([t, h, v, g, Math.atan2(vr, vt), rho * v * v * v]);
      return {out, peak, tPeak, t, h, v, gam: Math.atan2(vr, vt)};
    }
    const ar = -GM / (r * r) + (vt * vt) / r - (D * vr) / v;
    const at = (-vr * vt) / r - (D * vt) / v;
    vr += ar * dt;
    vt += at * dt;
    r += vr * dt;
    t += dt;
  }
  return {out, peak, tPeak, t, h: r - RV, v: Math.hypot(vr, vt), gam: Math.atan2(vr, vt)};
};
// fit the angle to the 350 g peak (steeper = harder)
let lo = -10;
let hi = -89;
for (let i = 0; i < 40; i++) {
  const mid = (lo + hi) / 2;
  if (runEntry(mid, false).peak < DESC.gPeak) lo = mid;
  else hi = mid;
}
export const GAMMA = (lo + hi) / 2;
const ENTRY = runEntry(GAMMA, true);
{
  const qMax = Math.max(...ENTRY.out.map((r) => r[5]));
  for (const r of ENTRY.out) r[5] /= qMax;
}
export const ENTRY_PEAK = ENTRY.peak;
export const ENTRY_DUR = ENTRY.t; // s from 135 km to 200 m/s
export const CHUTE_H = ENTRY.h;

// ------------------------------------------------------------ the chute phases
const vTerm = (h, cda) => Math.sqrt((2 * DESC.m * G0) / (rhoAt(h) * cda));
const cdaFor = (h, v) => (2 * DESC.m * G0) / (rhoAt(h) * v * v);
// the height where VIRA reaches 473 K (200 °C: the reefing cord melts [ML])
const hReef = (() => {
  let a = 0;
  let b = 70e3;
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2;
    if (tempAt(m) > DESC.reefT) a = m;
    else b = m;
  }
  return (a + b) / 2;
})();
// the whole fall from the chute with a drag area per phase; the torn chute's area shrinks linearly to the bare
// capsule's at the collapse ("the rate keeps increasing for minutes" [ML]); returns the table and the checks
const simulate = (cR, cO, cT, cB, tCol) => {
  const out = [];
  let h = CHUTE_H;
  let t = 0;
  let v = DESC.vChute;
  let tReef = null;
  let hTear = null;
  while (h > 0) {
    if (tReef === null && tempAt(h) >= DESC.reefT) tReef = t;
    let c;
    if (tReef === null) c = cR;
    else if (t < DESC.tearAt) c = cO;
    else if (t < tCol) c = cT + ((cB - cT) * (t - DESC.tearAt)) / Math.max(1, tCol - DESC.tearAt);
    else c = cB;
    if (t < DESC.tearAt) hTear = h;
    const vt = vTerm(h, c);
    // after the opening shock the speed is terminal within a few seconds (MODEL: 4 s time constant)
    v += (vt - v) * (0.5 / 4);
    out.push([t, h, v]);
    h -= v * 0.5;
    t += 0.5;
  }
  out.push([t, 0, v]);
  return {out, dur: t, tReef: tReef ?? t, hTear};
};
// the fit [D]: (1) the bare capsule hits at 16.5 m/s; (2) the torn chute gives 26 m/s right after the jump and the open
// one 14 m/s right before it, at the height reached at 19 min; (3) the collapse 3 min before the ground ("a few
// minutes" [ML], MODEL 180 s); (4) the reefed drag area so the whole fall takes 35 min. The cord's melt then falls
// where VIRA reaches 200 °C: ≈6 min after the chute, not the 13 min [ML] reads from the Doppler [!] (the published
// times, speeds and VIRA for a 500 kg capsule do not all fit together; the times and speeds are kept).
const CDA_BARE = cdaFor(0, DESC.vImpact);
const FITTED = (() => {
  let a = 0.2;
  let b = 10;
  let best = null;
  for (let i = 0; i < 40; i++) {
    const cR = Math.sqrt(a * b);
    let cO = 2;
    let cT = 0.7;
    let tCol = 1900;
    let r;
    for (let k = 0; k < 12; k++) {
      r = simulate(cR, cO, cT, CDA_BARE, tCol);
      cO = cdaFor(r.hTear, DESC.vOpen);
      cT = cdaFor(r.hTear, DESC.vTorn);
      tCol = r.dur - DESC.collapseBefore;
    }
    best = {r, cR, cO, cT, tCol};
    if (r.dur > DESC.chuteDur) b = cR;
    else a = cR;
  }
  return best;
})();
const DESC_TAB = {out: FITTED.r.out, dur: FITTED.r.dur, tCol: FITTED.tCol, tReef: FITTED.r.tReef};
export const DESC_DUR = DESC_TAB.dur;
export const V_IMPACT = DESC_TAB.out[DESC_TAB.out.length - 1][2];
export const FIT = {gamma: GAMMA, peak: ENTRY_PEAK, chuteH: CHUTE_H, hReef, hTear: FITTED.r.hTear, tReef: DESC_TAB.tReef, cdaReef: FITTED.cR, cdaOpen: FITTED.cO, cdaTorn: FITTED.cT, cdaBare: CDA_BARE, tCol: DESC_TAB.tCol, vImpact: V_IMPACT, dur: DESC_TAB.dur, entryDur: ENTRY_DUR};

// timeline in s from touchdown
export const EV = {
  entry: -DESC_TAB.dur - ENTRY_DUR,
  chute: -DESC_TAB.dur,
  reef: -DESC_TAB.dur + DESC_TAB.tReef,
  tear: -DESC_TAB.dur + DESC.tearAt,
  collapse: -DESC_TAB.dur + DESC_TAB.tCol,
  touch: 0,
  peak: -DESC_TAB.dur - ENTRY_DUR + ENTRY.tPeak,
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

// ------------------------------------------------------------ surface
export const SURF = {signal: 22 * 60 + 58, level: 0.03, spike: 1.0, bounce: 1.2, tip: 50, tC: 475, dT: 20, atm: 90, dP: 15};
/** the received signal strength, 0..1 of the descent level (descent and surface) */
export const signalAt = (s) => {
  if (s < 0) return 1;
  if (s < 0.25) return SURF.level;
  if (s < 0.25 + SURF.spike) return 1; // back for about a second [ML]
  if (s < SURF.signal) return SURF.level;
  return 0;
};

export function stateAt(s) {
  let h;
  let v;
  let g = 0;
  let gam = -Math.PI / 2;
  let q = 0;
  let stage;
  if (s < EV.entry) {
    h = DESC.h0;
    v = DESC.v0;
    gam = (GAMMA * Math.PI) / 180;
    stage = 'approach';
  } else if (s < EV.chute) {
    const row = lookT(ENTRY.out, s - EV.entry);
    [, h, v, g, gam, q] = row;
    stage = 'entry';
  } else if (s < 0) {
    const row = lookT(DESC_TAB.out, s - EV.chute);
    [, h, v] = row;
    stage = s < EV.reef ? 'reefed' : s < EV.tear ? 'open' : s < EV.collapse ? 'torn' : 'bare';
  } else {
    h = 0;
    v = 0;
    stage = 'down';
  }
  // the air: above the chute it is what the capsule flies through; only temperature was received [LAV-7]
  const tK = tempAt(h);
  const reef = s < EV.reef ? 0 : smooth((s - EV.reef) / 6);
  const tear = s < EV.tear ? 0 : smooth((s - EV.tear) / 4);
  const col = s < EV.collapse ? 0 : smooth((s - EV.collapse) / 8);
  const chuteK = s < EV.chute ? 0 : s >= 0 ? 0 : smooth((s - EV.chute) / 1.6);
  const tip = s < SURF.bounce ? 0 : smooth((s - SURF.bounce) / 1.4) * SURF.tip;
  const bounce = s >= 0 && s < SURF.bounce ? 0.25 * Math.sin((s / SURF.bounce) * Math.PI) : 0;
  let phase;
  if (s < EV.entry) phase = '15/12/1970 · SAU 120 NGÀY BAY · TÀU LAO TỚI MẶT ĐÊM SAO KIM';
  else if (s < EV.peak - 3) phase = 'Ở 135 KM: KHOANG ĐỔ BỘ TÁCH RA · TÀU MẸ SẼ CHÁY RỤI TRONG KHÍ QUYỂN';
  else if (s < EV.chute) phase = 'LỚP KHÍ TRƯỚC MẶT NÓNG RỰC · LỰC HÃM TỚI 350 G';
  else if (s < EV.chute + 40) phase = 'CÒN 200 M/S: BẬT NẮP, DÙ 2,8 M² RA · BỊ BUỘC TÚM ĐỂ RƠI NHANH';
  else if (s < EV.reef) phase = 'DÙ TÚM HÌNH CHIẾC CỐC · RƠI NHANH XUYÊN TẦNG MÂY';
  else if (s < EV.reef + 60) phase = 'KHÔNG KHÍ TỚI 200 °C: DÂY BUỘC CHẢY · DÙ BUNG HẾT CỠ';
  else if (s < EV.tear) phase = 'DÙ MỞ · RƠI CHẬM 14 M/S';
  else if (s < EV.collapse) phase = 'PHÚT 19: DÙ HỎNG · TỐC ĐỘ NHẢY TỪ 14 LÊN 26 M/S';
  else if (s < 0) phase = 'DÙ XẸP HẲN · KHOANG RƠI GẦN NHƯ TỰ DO';
  else if (s < 4) phase = '05:34 UTC · VA XUỐNG ĐẤT Ở ~16,5 M/S · NẢY LÊN RỒI NẰM NGHIÊNG';
  else if (s < SURF.signal) phase = 'TÍN HIỆU CÒN 3 % · ĂNG-TEN KHÔNG CÒN HƯỚNG VỀ TRÁI ĐẤT';
  else phase = '23 PHÚT SAU · TÍN HIỆU TẮT HẲN';
  return {s, date: '15/12/1970', clock: hms(DESC.utc, s), h, v, g, gam, q, stage, tC: tK - 273.15, bar: presAt(h), chuteK, reef, tear, col, tip, bounce, signal: signalAt(s), phase};
}

export const NAME = 'Venera 7';
