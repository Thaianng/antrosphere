// A Voyager as a function of one number: m, days since launch. Everything the page shows
// reads from here: where the craft is (JPL Horizons track, traj.json), how far from the Sun and from Earth, how long
// its signal takes, how much power the RTGs still give, how strong the signal is when it reaches a 70 m DSN dish, which
// instruments are still on, how far the booms are out in the first hours, where the scan platform looks.
// No three.js here. The mission (launch, track, milestones, rates, instruments) comes from the profile an entry point
// imports first (voyager1-shared/profile.js or voyager2-shared/profile.js); the hardware below is the same for both.
export const P = globalThis.VOYAGER;
if (!P) throw new Error('import a Voyager profile (voyagerN-shared/profile.js) before mission.js');
const TRAJ = P.traj;

export const LAUNCH = Date.parse(P.launch);
export const DAY = 86400000;
export const AU_KM = 149597870.7;
export const LIGHT_DAY_AU = (86400 * 299792.458) / AU_KM; // 173.14 AU
export const mOf = (iso) => (Date.parse(iso) - LAUNCH) / DAY;
export const M_END = mOf(P.end);
export const M_NOW = mOf(P.now);
const fmtDate = (m) => {
  const d = new Date(LAUNCH + m * DAY);
  return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
};
export const LAUNCH_DATE = fmtDate(0);

// ------------------------------------------------------------ the craft (metres, kg, W)
export const V = {
  hgaD: 3.66, // high-gain antenna
  busFlat: 1.78, // ten-sided bus, across flats
  busH: 0.47,
  tankD: 0.71, // hydrazine tank
  magBoom: 13, // Astromast, fibreglass
  sciBoom: 2.5, // ~, NSSDCA
  rtgBoom: 2.0, // not published; from drawings
  whip: 10, // PRA / PWS antennas, two
  rtgD: 0.29, // MHW-RTG body inside the fins
  rtgL: 0.508,
  rtgFin: 0.406, // across the fins (NSSDCA)
  spheres: 24, // Pu-238 oxide spheres per RTG
  record: 0.305, // golden record (12 in)
  mass: 815, // with hydrazine, after the solid motor left
  dry: 721.9,
  hydrazine: 100, // ~
  thrusters: 16,
  p0: 470, // W(e) at launch, three RTGs
  pT: 18, // W, X-band TWTA high power (DESCANSO)
  fX: 8.415e9,
  dsn: 70,
};

// ------------------------------------------------------------ milestones (m in days), the console's ticks
export const EVENTS = P.events.map((e) => ({...e, m: e.at ? mOf(e.at) : 0, date: e.at ? fmtDate(mOf(e.at)) : ''}));
export const ev = (k) => EVENTS.find((e) => e.key === k);

// ------------------------------------------------------------ where: the Horizons track, Earth from a short series
const T0 = (TRAJ.t0 - LAUNCH) / DAY;
const STEP = TRAJ.step / DAY;
const N = TRAJ.xyz.length / 3;
export function craftAU(m, out = [0, 0, 0]) {
  // the first point is a day after launch; before it, slide in from Earth
  const u = Math.max(0, Math.min(N - 1.0001, (m - T0) / STEP));
  const i = Math.floor(u);
  const k = u - i;
  for (let c = 0; c < 3; c++) out[c] = TRAJ.xyz[i * 3 + c] * (1 - k) + TRAJ.xyz[(i + 1) * 3 + c] * k;
  if (m < T0) {
    const e = earthAU(m);
    const w = Math.max(0, m / T0);
    for (let c = 0; c < 3; c++) out[c] = e[c] + (out[c] - e[c]) * w;
  }
  return out;
}
/** Earth, heliocentric ecliptic (AU), from the Sun's apparent longitude (Astronomical Almanac low-precision series). */
export function earthAU(m) {
  const d = (LAUNCH + m * DAY) / DAY + 2440587.5 - 2451545.0;
  const g = ((357.529 + 0.98560028 * d) * Math.PI) / 180;
  const q = 280.459 + 0.98564736 * d;
  const L = ((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI) / 180;
  const R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
  return [-R * Math.cos(L), -R * Math.sin(L), 0];
}
const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const sunDist = (m) => len(craftAU(m));
export const earthDist = (m) => {
  const c = craftAU(m);
  const e = earthAU(m);
  return Math.hypot(c[0] - e[0], c[1] - e[1], c[2] - e[2]);
};
/** speed relative to the Sun, km/s, from the track */
export const speed = (m) => {
  const h = 5;
  const a = craftAU(Math.max(T0, m - h));
  const b = craftAU(Math.max(T0, m - h) + 2 * h);
  return (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * AU_KM) / (2 * h * 86400);
};
// the day the Earth distance first reaches one light-day
if (P.lightdaySearch) {
  // Earth's yearly swing moves the distance faster than the craft does, so step a day at a time to the first crossing
  let lo = mOf(P.lightdaySearch[0]);
  const top = mOf(P.lightdaySearch[1]);
  while (lo < top && earthDist(lo + 1) < LIGHT_DAY_AU) lo += 1;
  let hi = lo + 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (earthDist(mid) < LIGHT_DAY_AU) lo = mid;
    else hi = mid;
  }
  const e = ev('lightday');
  e.m = lo;
  e.date = fmtDate(lo);
}

// ------------------------------------------------------------ power: Pu-238 decay times thermocouple ageing
const PU_HALF = 87.7; // years
const AGE = 0.00836; // per year: fitted to ~225 W in 2023, ~3.7 W lost per year (FACTS.md)
export const powerW = (m) => {
  const y = Math.max(0, m) / 365.25;
  return V.p0 * Math.pow(0.5, y / PU_HALF) * Math.exp(-AGE * y);
};
/** heat out of the plutonium alone, W(th): 3 x 2400 W at launch */
export const heatW = (m) => 7200 * Math.pow(0.5, Math.max(0, m) / 365.25 / PU_HALF);

// ------------------------------------------------------------ the radio link
const C = 299792458;
const lambda = C / V.fX;
const dishGain = (D, eff) => eff * Math.pow((Math.PI * D) / lambda, 2);
export const GAIN_TX_DBI = 10 * Math.log10(dishGain(V.hgaD, 0.55));
export const GAIN_RX_DBI = 10 * Math.log10(dishGain(V.dsn, 0.6));
/** received power at one 70 m dish, watts */
export const rxW = (m) => {
  const d = Math.max(0.01, earthDist(m)) * AU_KM * 1000;
  return V.pT * dishGain(V.hgaD, 0.55) * dishGain(V.dsn, 0.6) * Math.pow(lambda / (4 * Math.PI * d), 2);
};
/** downlink rate the mission used, bits/s */
const RATES = P.rates.map(([at, r]) => [Math.max(0, mOf(at)), r]);
const OUT = (P.outages || []).map(([a, b]) => [mOf(a), mOf(b)]);
/** true while the dish is off Earth and the DSN hears nothing (Voyager 2, July–August 2023) */
export const silentAt = (m) => OUT.some(([a, b]) => m >= a && m < b);
export const rateBps = (m) => (silentAt(m) ? 0 : RATES.filter(([a]) => a <= m).pop()[1]);

// ------------------------------------------------------------ the instruments, on and off by date
export const INSTR = P.instr.map((i) => ({...i, off: i.off ? mOf(i.off) : Infinity}));
export const instrOn = (m) => INSTR.filter((i) => m < i.off).length;

// ------------------------------------------------------------ the first hours: booms out (0..1 each), by hours after launch
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ssh = (a, b, h) => smoother((h - a) / (b - a));
// the launch's own marks, hours: off the Centaur, the propulsion module's burn, the module dropped (profile pm)
export const PM_H = Object.fromEntries(Object.entries(P.pm).map(([k, s]) => [k, s / 3600]));
export const DEPLOY = [
  // [hours from, hours to, what]; the module from the flight's marks, the booms after it in an illustrative order
  [PM_H.sep, PM_H.sep + 0.06, 'module', 'BỎ MÔ-ĐUN ĐẨY'],
  [1.4, 1.7, 'rtg', 'CẦN RTG MỞ RA'],
  [1.9, 2.2, 'sci', 'CẦN KHOA HỌC MỞ RA'],
  [2.6, 4.2, 'mag', 'CẦN TỪ KẾ DUỖI 13 M'],
  [4.6, 5.0, 'whip', 'HAI ĂNG-TEN ROI 10 M BUNG RA'],
  [5.3, 5.6, 'scan', 'MỞ KHOÁ BỆ QUÉT'],
];
export const DEPLOY_END = 6;
/** the propulsion module's solid motor, 0..1 */
export const pmBurnAt = (m) => {
  const s = m * 86400;
  return s < P.pm.ign || s >= P.pm.off ? 0 : Math.min(1, (s - P.pm.ign) / 0.5, (P.pm.off - s) / 0.6);
};
export function deployAt(m) {
  const h = m * 24;
  const out = {};
  for (const [a, b, k] of DEPLOY) out[k] = ssh(a, b, h);
  return out;
}
export const deployPhase = (m) => {
  const h = m * 24;
  if (h < PM_H.sc) return 'TRONG CHỤP MŨI · TÊN LỬA TITAN-CENTAUR ĐANG ĐẨY';
  if (h < PM_H.ign) return 'RỜI CENTAUR';
  if (h < PM_H.off) return 'MÔ-ĐUN ĐẨY ĐANG ĐỐT · +1,9 KM/S';
  if (h < PM_H.sep) return 'BAY TRÔI · CHỜ BỎ MÔ-ĐUN ĐẨY';
  const cur = DEPLOY.filter(([a]) => a <= h).pop();
  return h <= cur[1] + 0.2 ? cur[3] : h > DEPLOY_END - 0.2 ? 'SẴN SÀNG HÀNH TRÌNH' : cur[3];
};

// ------------------------------------------------------------ where the scan platform looks: [azimuth, elevation] degrees
const PARK = [180, -20];
const AIM = P.aim.map((a) => ({...a, m: ev(a.key).m}));
export function scanAt(m) {
  let az = PARK[0];
  let el = PARK[1];
  for (const a of AIM) {
    const k = smoother((a.w - Math.abs(m - a.m)) / (a.w * 0.5));
    az += (a.az - az) * k;
    el += (a.el - el) * k;
  }
  return [az, el];
}

// ------------------------------------------------------------ the phase line
export const phaseAt = (m) => {
  if (m < 0.25) return deployPhase(m);
  if (m < 1) return deployPhase(m);
  const e = EVENTS.filter((x) => x.m <= m + (x.key === 'launch' ? 0 : 20)).sort((a, b) => a.m - b.m).pop();
  const near = Math.abs(m - e.m) < 25;
  return near ? e.long.toUpperCase() : P.after[e.key];
};

// ------------------------------------------------------------ the whole state for one m
export function stateAt(m) {
  const t = LAUNCH + m * DAY;
  const rs = sunDist(m);
  const re = earthDist(m);
  return {
    m,
    date: fmtDate(m),
    hours: m * 24,
    year: 1970 + t / (365.25 * DAY),
    rs,
    re,
    km: re * AU_KM,
    lightH: (re * AU_KM) / 299792.458 / 3600,
    v: m < 1 ? 0 : speed(m),
    power: powerW(m),
    heat: heatW(m),
    rx: rxW(m),
    rate: rateBps(m),
    on: instrOn(m),
    deploy: deployAt(m),
    scan: scanAt(m),
    phase: phaseAt(m),
    pos: craftAU(m),
    earth: earthAU(m),
  };
}

// ------------------------------------------------------------ the timeline's scale: log-like, so the planets and the last 30 years all get room
const K = 30;
export const uOfM = (m) => Math.log1p(Math.max(0, m) / K) / Math.log1p(M_END / K);
export const mOfU = (u) => K * Math.expm1(Math.min(1, Math.max(0, u)) * Math.log1p(M_END / K));
