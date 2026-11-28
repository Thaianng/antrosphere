// Cassini-Huygens, everything as a function of one clock per sequence (sources: FACTS.md in this folder).
//
// soiAt(min): Saturn Orbit Insertion, minutes of spacecraft time (SCET, UTC at Saturn) after 00:00 on 1 July 2004.
//   The main engine ME-A burns 445 N at Isp 308 s from 01:12 to 02:48 (96 min, delta-v 626 m/s). The mass at
//   ignition is not published: 4,535 kg is the value at which the rocket equation gives 626 m/s for 96 min (a MODEL,
//   it sits between the launch mass less the 1998 deep-space manoeuvre and the dry mass). Tank levels follow from it.
// huygensAt(s): seconds from t0, the pilot-chute mortar at 09:10:21 UTC on 14 January 2005 (Lebreton 2005, Table 1).
//   Separation 25 Dec 2004 02:00 UTC is s = -1,753,821. Entry and descent are integrated once at load through a
//   Titan atmosphere built hydrostatically from a HASI-shaped temperature profile (N2, 1,467 hPa and 93.7 K at the
//   surface). One ballistic coefficient (51 kg/m2) reproduces three published marks at once: 155 km and ~400 m/s at
//   t0 (268 s after the 1,270 km interface) and a 12.4 g peak near 235 km. Under the chutes, the main's drag area
//   (28 m2) and the stabiliser's (5.0 m2) are fitted to the landing at t0 + 2:27:50: impact at 4.75 m/s
//   (Lebreton: "slightly less than 5 m/s"), chute swap at 112 km (ESA: ~120 km). A MODEL; the console says so.
export const D2R = Math.PI / 180;

// ------------------------------------------------------------ Saturn Orbit Insertion
export const SOI = {
  burn0: 72, // 01:12 SCET
  burn1: 168, // 02:48
  thrust: 445,
  isp: 308,
  g0: 9.80665,
  m0: 4535, // MODEL (see above)
  dry: 2523, // incl. Huygens and instruments (Henry 2002)
  hydrazine: 110, // ESTIMATE at SOI (132 kg loaded)
  ofr: 1.65, // NTO/MMH mixture ratio, measured
  rhoNTO: 1440,
  rhoMMH: 875,
  tankV: 1.387, // m3 per tank
  // marks (SCET minutes after 00:00 1 Jul; 30 Jun 23:47 is -13)
  shield: -13, // HGA turned forward as a dust shield
  ring: 47, // ascending ring-plane crossing in the F-G gap
  turn: 57, // turn to burn attitude
  coverOpen: [60, 66], // ESTIMATE: the cover opens before ignition (no published time)
  capture: 150, // 02:30
  perikrone: 159, // 02:39, 19,980 km above the clouds
  coverClose: [176, 182], // ESTIMATE
  ring2: 274, // 04:34 descending crossing
};
SOI.mdot = SOI.thrust / (SOI.isp * SOI.g0);
SOI.ve = SOI.isp * SOI.g0;
const biprop0 = SOI.m0 - SOI.dry - SOI.hydrazine;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (min) => {
  const m = ((Math.floor(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

export function soiAt(min) {
  const tb = clamp((min - SOI.burn0) * 60, 0, (SOI.burn1 - SOI.burn0) * 60); // seconds burned
  const burning = min >= SOI.burn0 && min < SOI.burn1;
  const used = SOI.mdot * tb;
  const m = SOI.m0 - used;
  const dv = SOI.ve * Math.log(SOI.m0 / m);
  const bip = biprop0 - used;
  const nto = (bip * SOI.ofr) / (1 + SOI.ofr);
  const mmh = bip / (1 + SOI.ofr);
  // the cover: opens before the burn, closes after it (0 closed, 1 open)
  const cover = smooth((min - SOI.coverOpen[0]) / (SOI.coverOpen[1] - SOI.coverOpen[0])) * (1 - smooth((min - SOI.coverClose[0]) / (SOI.coverClose[1] - SOI.coverClose[0])));
  // ignition ramps in ~1 s and tails off (on the film's compressed clock it reads as a quick swell)
  const k = burning ? smooth((min - SOI.burn0) / 0.6) * (1 - smooth((min - SOI.burn1 + 0.6) / 0.6)) : 0;
  let phase;
  if (min < SOI.ring - 2) phase = 'ĂNG-TEN CHẢO QUAY RA TRƯỚC LÀM KHIÊN CHẮN BỤI';
  else if (min < SOI.ring + 3) phase = 'XUYÊN QUA MẶT PHẲNG VÀNH ĐAI, KHE GIỮA VÀNH F VÀ G';
  else if (min < SOI.burn0) phase = 'QUAY VỀ TƯ THẾ ĐỐT · MỞ NẮP CHE ĐỘNG CƠ';
  else if (min < SOI.capture) phase = 'ĐỘNG CƠ CHÍNH ME-A ĐANG HÃM';
  else if (min < SOI.perikrone) phase = 'ĐÃ BỊ SAO THỔ BẮT GIỮ · VẪN ĐANG ĐỐT';
  else if (min < SOI.burn1) phase = 'ĐIỂM GẦN NHẤT: CÁCH MÂY 19.980 KM';
  else phase = 'TẮT MÁY: TRÊN QUỸ ĐẠO SAO THỔ';
  return {
    min,
    clock: hhmm(min),
    date: min < 0 ? '30/06/2004' : '01/07/2004',
    burning,
    k,
    tb,
    burnMin: tb / 60,
    used,
    m,
    dv,
    nto,
    mmh,
    hyd: SOI.hydrazine,
    fillNTO: nto / SOI.rhoNTO / SOI.tankV,
    fillMMH: mmh / SOI.rhoMMH / SOI.tankV,
    accel: burning ? SOI.thrust / m : 0,
    cover,
    phase,
  };
}

// ------------------------------------------------------------ Titan's atmosphere
const RT = 2575e3; // m
const G0T = 1.352;
const RG = 296.8; // N2
const TPROF = [[0, 93.7], [44, 70.4], [60, 85], [80, 125], [150, 170], [250, 178], [400, 165], [600, 155], [1500, 150]];
const tempAt = (hk) => {
  let i = 0;
  while (i < TPROF.length - 2 && hk > TPROF[i + 1][0]) i++;
  const [a, ta] = TPROF[i];
  const [b, tb] = TPROF[i + 1];
  return ta + ((tb - ta) * (hk - a)) / (b - a);
};
export const gTitan = (h) => G0T * (RT / (RT + h)) ** 2;
const DH = 100;
const NH = 15000;
const LRHO = new Float64Array(NH + 1);
{
  let p = 146700;
  for (let i = 0; i <= NH; i++) {
    const h = i * DH;
    const T = tempAt(h / 1000);
    LRHO[i] = Math.log(p / (RG * T));
    p *= Math.exp((-gTitan(h) * DH) / (RG * T));
  }
}
export const rhoTitan = (h) => {
  const x = clamp(h / DH, 0, NH - 1e-6);
  const i = Math.floor(x);
  const f = x - i;
  return Math.exp(LRHO[i] * (1 - f) + LRHO[i + 1] * f);
};

// ------------------------------------------------------------ Huygens
export const HUY = {
  sep: -1753821, // 25 Dec 2004 02:00:00 UTC
  entry: -268, // 09:05:53, 1,270 km
  main: 2,
  shield: 32,
  swap: 900,
  land: 8870, // 11:38:11
  lose: 13203, // 12:50:24, Cassini below the horizon: 72 min of surface data
  sedV: 0.33, // m/s
  sedRpm: 7.5,
  beta: 51,
  cdaMain: 28,
  cdaStab: 4.98,
  hEntry: 1270e3,
  vEntry: 6000,
  gamma: -65.4,
};
// one table from the interface to the surface, 0.25 s apart: [s from t0, h m, v m/s, decel m/s2, heating 0..1]
const TAB = (() => {
  const out = [];
  let h = HUY.hEntry;
  let v = HUY.vEntry;
  let gam = HUY.gamma * D2R;
  let t = 0;
  const dt = 0.01;
  const ent = [];
  while (h > 155e3 && t < 2000) {
    const D = (rhoTitan(h) * v * v) / (2 * HUY.beta);
    const g = gTitan(h);
    v += (-D - g * Math.sin(gam)) * dt;
    gam += ((-g * Math.cos(gam)) / v + (v * Math.cos(gam)) / (RT + h)) * dt;
    h += v * Math.sin(gam) * dt;
    t += dt;
    if (ent.length === 0 || t - ent[ent.length - 1][0] >= 0.25) ent.push([t, h, v, D, rhoTitan(h) * v * v * v]);
  }
  // splice: the model reaches 155 km at t; the record says 268 s, so its clock is scaled to the record
  const k = -HUY.entry / t;
  for (const e of ent) out.push([HUY.entry + e[0] * k, e[1], e[2], e[3], e[4]]);
  let s = 0;
  const dts = 0.05;
  let next = 0.25;
  while (h > 0 && s < 20000) {
    let m;
    let cda;
    if (s < HUY.shield) {
      m = 306;
      cda = HUY.cdaMain + 0.9 * 5.7;
    } else if (s < HUY.swap) {
      m = 227;
      cda = HUY.cdaMain;
    } else {
      m = 219;
      cda = HUY.cdaStab;
    }
    const D = (rhoTitan(h) * v * v * cda) / (2 * m);
    v += (gTitan(h) - D) * dts;
    h = Math.max(0, h - v * dts);
    s += dts;
    if (s >= next) {
      out.push([s, h, v, D, 0]);
      next += s < 60 ? 0.25 : 2;
    }
  }
  const qmax = Math.max(...out.map((r) => r[4]));
  for (const r of out) r[4] /= qmax;
  return out;
})();
export const HUY_TAB = TAB;
export const HUY_LAND_MODEL = TAB[TAB.length - 1][0];
const look = (s) => {
  if (s <= TAB[0][0]) return TAB[0];
  if (s >= TAB[TAB.length - 1][0]) return [s, 0, 0, 0, 0];
  let lo = 0;
  let hi = TAB.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (TAB[mid][0] <= s) lo = mid;
    else hi = mid;
  }
  const a = TAB[lo];
  const b = TAB[hi];
  const f = (s - a[0]) / (b[0] - a[0]);
  return a.map((x, i) => x + (b[i] - x) * f);
};

const T0_UTC = 9 * 3600 + 10 * 60 + 21; // 09:10:21
const utc = (s) => {
  const x = (((T0_UTC + Math.floor(s)) % 86400) + 86400) % 86400;
  return `${pad(Math.floor(x / 3600))}:${pad(Math.floor((x % 3600) / 60))}:${pad(x % 60)}`;
};
const dateOf = (s) => {
  // days back from 14 Jan 2005
  const day = Math.floor((T0_UTC + s) / 86400);
  const d = new Date(Date.UTC(2005, 0, 14 + day));
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
};

export function huygensAt(s) {
  const landed = s >= HUY.land;
  // the model lands at HUY_LAND_MODEL (within a few s of the record); its clock is stretched onto the record
  const sm = s > 0 ? (s / HUY.land) * HUY_LAND_MODEL : s;
  const r = s < HUY.entry ? [s, HUY.hEntry, HUY.vEntry, 0, 0] : look(sm);
  const h = landed ? 0 : r[1];
  const v = landed ? 0 : r[2];
  let phase;
  if (s < HUY.sep + 120) phase = 'LÒ XO BẬT HUYGENS RA · 0,33 M/S · XOAY 7,5 VÒNG/PHÚT';
  else if (s < HUY.entry) phase = '20 NGÀY TRÔI TỰ DO, NGỦ TRÊN 3 ĐỒNG HỒ HẸN GIỜ';
  else if (s < -30) phase = 'LAO VÀO KHÍ QUYỂN TITAN · KHIÊN NHIỆT 2,7 M';
  else if (s < 0) phase = 'HÃM XUỐNG MACH 1,5';
  else if (s < HUY.main) phase = 'DÙ MỒI 2,59 M KÉO BẬT NẮP SAU';
  else if (s < HUY.shield) phase = 'DÙ CHÍNH 8,30 M';
  else if (s < HUY.shield + 60) phase = 'NHẢ KHIÊN NHIỆT · THIẾT BỊ BẮT ĐẦU ĐO';
  else if (s < HUY.swap) phase = 'RƠI DƯỚI DÙ CHÍNH';
  else if (s < HUY.swap + 60) phase = 'CẮT DÙ CHÍNH · DÙ ỔN ĐỊNH 3,03 M';
  else if (s < HUY.land - 140) phase = 'XUYÊN QUA LỚP SƯƠNG MÙ CAM';
  else if (s < HUY.land) phase = 'ĐÈN CHIẾU BẬT Ở 700 M';
  else if (s < HUY.lose) phase = 'CHẠM ĐẤT 4,7 M/S · TRUYỀN DỮ LIỆU TỪ MẶT ĐẤT';
  else phase = 'CASSINI KHUẤT CHÂN TRỜI · HẾT TRUYỀN';
  return {
    s,
    date: dateOf(s),
    clock: utc(s),
    h,
    v,
    decel: r[3],
    heat: s >= HUY.entry && s < 0 ? r[4] : 0,
    landed,
    toLand: HUY.land - s,
    phase,
    // hardware
    backCover: s < 0 ? 0 : Math.min(1, s / 6), // 0 on, 1 gone
    pilot: s < 0 ? 0 : s < HUY.main ? smooth(s / 1.2) : Math.max(0, 1 - (s - HUY.main) / 4),
    main: s < HUY.main ? 0 : s < HUY.swap ? smooth((s - HUY.main) / 2.5) : 0,
    mainGone: s >= HUY.swap ? Math.min(1, (s - HUY.swap) / 8) : 0,
    shield: s < HUY.shield ? 0 : Math.min(1, (s - HUY.shield) / 12), // 0 attached, 1 gone
    stab: s < HUY.swap ? 0 : smooth((s - HUY.swap) / 2.5),
    sepS: s - HUY.sep, // seconds since separation
  };
}

// ------------------------------------------------------------ the mission's milestones (for the console's card and the bottom timeline)
export const MILESTONES = [
  ['15/10/1997', 'PHÓNG · TITAN IVB/CENTAUR'],
  ['26/04/1998', 'SAO KIM 1'],
  ['24/06/1999', 'SAO KIM 2'],
  ['18/08/1999', 'TRÁI ĐẤT'],
  ['30/12/2000', 'SAO MỘC'],
  ['01/07/2004', 'VÀO QUỸ ĐẠO SAO THỔ'],
  ['14/01/2005', 'HUYGENS XUỐNG TITAN'],
  ['15/09/2017', 'LAO VÀO SAO THỔ'],
];
export const NAME = 'CASSINI–HUYGENS';
