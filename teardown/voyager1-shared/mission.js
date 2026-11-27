// Voyager 1 as a function of one number: m, days since launch (5 Sep 1977 12:56 UTC). Everything the page shows
// reads from here: where the craft is (JPL Horizons track, traj.json), how far from the Sun and from Earth, how long
// its signal takes, how much power the RTGs still give, how strong the signal is when it reaches a 70 m DSN dish, which
// instruments are still on, how far the booms are out in the first hours, where the scan platform looks.
// No three.js here. Numbers and their sources: FACTS.md beside this file.
import TRAJ from './traj.json';

export const LAUNCH = Date.UTC(1977, 8, 5, 12, 56, 0);
export const DAY = 86400000;
export const AU_KM = 149597870.7;
export const LIGHT_DAY_AU = (86400 * 299792.458) / AU_KM; // 173.14 AU
export const mOf = (iso) => (Date.parse(iso) - LAUNCH) / DAY;
export const M_END = mOf('2032-01-01T00:00:00Z');
export const M_NOW = mOf('2026-11-27T12:00:00Z');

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
export const EVENTS = [
  {m: 0, key: 'launch', name: 'PHÓNG', long: 'Phóng từ Mũi Canaveral, Titan IIIE', date: '05/09/1977'},
  {m: mOf('1979-03-05T12:05:00Z'), key: 'jupiter', name: 'SAO MỘC', long: 'Bay sát Sao Mộc, cách tâm 348.890 km', date: '05/03/1979'},
  {m: mOf('1980-11-12T23:46:00Z'), key: 'saturn', name: 'SAO THỔ', long: 'Qua Sao Thổ (cách tâm 184.300 km) và Titan, ngoặt khỏi mặt phẳng hành tinh', date: '12/11/1980'},
  {m: mOf('1990-02-14T04:48:00Z'), key: 'pbd', name: 'CHẤM XANH MỜ', long: 'Ảnh Trái Đất từ 40 AU, rồi tắt máy ảnh', date: '14/02/1990'},
  {m: mOf('2004-12-16T00:00:00Z'), key: 'shock', name: 'SỐC KẾT THÚC', long: 'Gió Mặt Trời chậm hẳn lại', date: '16/12/2004'},
  {m: mOf('2012-08-25T00:00:00Z'), key: 'helio', name: 'LIÊN SAO', long: 'Vượt vỏ nhật quyển, vào không gian liên sao', date: '25/08/2012'},
  {m: 0, key: 'lightday', name: '1 NGÀY ÁNH SÁNG', long: 'Tín hiệu đi mất trọn 24 giờ', date: ''},
];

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
{
  let lo = mOf('2025-06-01T00:00:00Z');
  let hi = mOf('2027-12-01T00:00:00Z');
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (earthDist(mid) < LIGHT_DAY_AU) lo = mid;
    else hi = mid;
  }
  const ev = EVENTS.find((e) => e.key === 'lightday');
  ev.m = lo;
  const d = new Date(LAUNCH + lo * DAY);
  ev.date = `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`;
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
const RATES = [
  [0, 7200],
  [mOf('1978-09-01T00:00:00Z'), 44800],
  [mOf('1979-01-01T00:00:00Z'), 115200],
  [mOf('1979-04-15T00:00:00Z'), 44800],
  [mOf('1980-08-01T00:00:00Z'), 44800],
  [mOf('1981-01-01T00:00:00Z'), 7200],
  [mOf('1990-03-01T00:00:00Z'), 1400],
  [mOf('2001-01-01T00:00:00Z'), 160],
];
export const rateBps = (m) => RATES.filter(([a]) => a <= m).pop()[1];

// ------------------------------------------------------------ the instruments, on and off by date
export const INSTR = [
  {k: 'ISS', name: 'MÁY ẢNH', off: mOf('1990-02-14T06:00:00Z')},
  {k: 'IRIS', name: 'HỒNG NGOẠI', off: mOf('1998-06-03T00:00:00Z')},
  {k: 'PPS', name: 'QUANG KẾ', off: mOf('1980-01-29T00:00:00Z')},
  {k: 'UVS', name: 'TỬ NGOẠI', off: mOf('2016-04-19T00:00:00Z')},
  {k: 'PLS', name: 'PLASMA', off: mOf('2007-02-01T00:00:00Z')},
  {k: 'CRS', name: 'TIA VŨ TRỤ', off: mOf('2025-02-25T00:00:00Z')},
  {k: 'LECP', name: 'HẠT NĂNG LƯỢNG THẤP', off: mOf('2026-04-17T00:00:00Z')},
  {k: 'MAG', name: 'TỪ KẾ', off: Infinity},
  {k: 'PWS', name: 'SÓNG PLASMA', off: Infinity},
  {k: 'PRA', name: 'VÔ TUYẾN HÀNH TINH', off: mOf('2008-01-15T00:00:00Z')},
];
export const instrOn = (m) => INSTR.filter((i) => m < i.off).length;

// ------------------------------------------------------------ the first hours: booms out (0..1 each), by hours after launch
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ssh = (a, b, h) => smoother((h - a) / (b - a));
export const DEPLOY = [
  // [hours from, hours to, what]
  [0.95, 1.05, 'module', 'TÁCH TẦNG ĐẨY RẮN'],
  [1.4, 1.7, 'rtg', 'CẦN RTG MỞ RA'],
  [1.9, 2.2, 'sci', 'CẦN KHOA HỌC MỞ RA'],
  [2.6, 4.2, 'mag', 'CẦN TỪ KẾ DUỖI 13 M'],
  [4.6, 5.0, 'whip', 'HAI ĂNG-TEN ROI 10 M BUNG RA'],
  [5.3, 5.6, 'scan', 'MỞ KHOÁ BỆ QUÉT'],
];
export const DEPLOY_END = 6;
export function deployAt(m) {
  const h = m * 24;
  const out = {};
  for (const [a, b, k] of DEPLOY) out[k] = ssh(a, b, h);
  return out;
}
export const deployPhase = (m) => {
  const h = m * 24;
  const cur = DEPLOY.filter(([a]) => a <= h).pop();
  if (!cur) return 'TẦNG ĐẨY ĐANG ĐỐT';
  return h <= cur[1] + 0.2 ? cur[3] : h > DEPLOY_END - 0.2 ? 'SẴN SÀNG HÀNH TRÌNH' : cur[3];
};

// ------------------------------------------------------------ where the scan platform looks: [azimuth, elevation] degrees
const PARK = [180, -20];
const AIM = [
  {m: EVENTS[1].m, w: 40, az: 120, el: 30},
  {m: EVENTS[2].m, w: 30, az: 60, el: -10},
  {m: EVENTS[3].m, w: 3, az: 200, el: 55},
];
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
  const after = {
    launch: 'TRÊN ĐƯỜNG TỚI SAO MỘC',
    jupiter: 'TRÊN ĐƯỜNG TỚI SAO THỔ',
    saturn: 'RỜI MẶT PHẲNG HÀNH TINH',
    pbd: 'BAY RA RÌA NHẬT QUYỂN',
    shock: 'TRONG VÙNG GIÓ MẶT TRỜI CHẬM',
    helio: 'TRONG KHÔNG GIAN LIÊN SAO',
    lightday: 'XA HƠN 1 NGÀY ÁNH SÁNG',
  };
  return near ? e.long.toUpperCase() : after[e.key];
};

// ------------------------------------------------------------ the whole state for one m
export function stateAt(m) {
  const t = LAUNCH + m * DAY;
  const d = new Date(t);
  const rs = sunDist(m);
  const re = earthDist(m);
  return {
    m,
    date: `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}`,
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
