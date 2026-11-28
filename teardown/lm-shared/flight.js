// Apollo 11 LM-5 "Eagle": the descent to Tranquility Base and the ascent back to orbit, as a point mass over a round,
// airless Moon. One clock per sequence; everything the page shows reads from here.
//  land: c = seconds from PDI (GET 102:33:05.0). DPS at 13 % for 26 s, then P63 braking (E-guidance on the vertical
//        channel to the high gate, a velocity target on the horizontal, the throttle at FTP until the demand falls
//        under 57 %, then 10-60 %), P64 approach (E-guidance on both channels to the low gate), P66 (Armstrong's rate of
//        descent: a path through the altitude and rate calls of the transcript), contact light at 754.9 s, engine stop
//        at 756.4 s, the drop onto the pads. Yaw to windows-up 232-317 s; 13 deg left yaw in P66 (FACTS §5b, §5c).
//  surf: c = GET seconds on the surface (the LM still; the Sun climbs 0.51 deg per hour).
//  lift: c = seconds from APS ignition (GET 124:22:00.79): 10 s vertical, then E-guidance on the vertical channel to
//        18.3 km and +9.8 m/s at 434.88 s, the rest of the thrust horizontal; 88.9 x 17.4 km (FACTS §6).
// A MODEL (labelled MÔ HÌNH): the sourced inputs are the thrusts, Isp, masses, gate altitudes and rates and event
// times; the gate ranges and horizontal speeds are [E] fits. Integrated once at load; stateAt() interpolates.
export const G0 = 9.80665;
export const MU = 4.9048695e12; // Moon GM
export const RM = 1737.4e3;
const D2R = Math.PI / 180;

export const GET = {pdi: 102 * 3600 + 33 * 60 + 5.0, lift: 124 * 3600 + 22 * 60 + 0.79};
export const P = {
  Fmax: 46.7e3, // DPS rated 10,500 lbf [S NR-MP]; throttle % are of this
  Fftp: 43.9e3, // FTP on LM-5 [S SP-K3]
  thrMin: 0.1, thrMax: 0.6, thrRec: 0.57, thrStart: 0.13, tStart: 26,
  Isp: 311, // APS [S WP-LM]
  IspD: 296, // DPS, effective [D]: 311 s at FTP [S], lower when throttled; calibrated so the model lands at 7,327 kg [S]
  m0: 15150, // at PDI [D]: 15,279 at undocking less the DOI burn and RCS (calibrated to land at 7,327 kg)
  dpsLoad: 8248, // kg loaded [S MR §9.13]
  tHG: 538.0, hHG: 2173, vzHG: -38.1, vxHG: 150, // high gate [S time, h, rate] · [E] horizontal speed
  tLG: 683.0, hLG: 140, vzLG: -4.0, vxLG: 18, // P66 entry [S time] · [E] state
  dHGLG: 7500, // [E]
  rcsKg: 40, // RCS propellant burned in the descent [E]
  h0: 15000, // at PDI [E] (50,000 ft at 102:32:55 [S])
  tContact: 754.9, tStop: 756.4, vContact: -0.52, vLeft: 0.64, // [S MR §5.4]
  yaw0: 232, yaw1: 317, // windows-up yaw [S MR]
  heading: 13, // deg left of the track at touchdown [S ALSJ]
  sink: 0.07, // pads sank 6-9 cm [S]
  // ascent
  Fa: 15.57e3, ma0: 4888, apsLoad: 2376, tBurn: 434.88, apoIns: 88.9, tVert: 10, hIns: 18288, vzIns: 9.75,
};
export const ALARMS = [
  {t: 321, code: '1202'}, {t: 369, code: '1202'}, {t: 593, code: '1201'}, {t: 608, code: '1202'}, {t: 615, code: '1202'},
];
export const CALLS = {radar: 345, lowLevel: 685.4, sixty: 717, thirty: 746};

const gAt = (h) => MU / (RM + h) ** 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// the P66 path: (t, h, vz, vx) from the transcript's calls (ALSJ; FACTS §5b), x from the speeds, touchdown at x = 0
const P66 = [
  [705, 75, -2.5, 9],
  [723, 30.5, -1.07, 2.7], // "100 feet, 3½ down, 9 forward"
  [732, 12.2, -0.76, 1.5], // "40 feet, down 2½"
  [740, 6.1, -0.25, 1.2], // "20 feet, down a half"
  [P.tContact, 1.45, P.vContact, 0], // contact light: the probes touch
];
{
  let x = 0;
  P66[P66.length - 1].push(0);
  for (let i = P66.length - 2; i >= 0; i--) {
    x -= ((P66[i][3] + P66[i + 1][3]) / 2) * (P66[i + 1][0] - P66[i][0]);
    P66[i].push(x);
  }
  P.xLG = P66[0][4] - ((P.vxLG + P66[0][3]) / 2) * (P66[0][0] - P.tLG);
}
const hermite = (a, b, t) => {
  // a, b = [t, p, v]; returns [p, v, acc]
  const T = b[0] - a[0];
  const s = (t - a[0]) / T;
  const h00 = 2 * s ** 3 - 3 * s * s + 1, h10 = s ** 3 - 2 * s * s + s, h01 = -2 * s ** 3 + 3 * s * s, h11 = s ** 3 - s * s;
  const d00 = 6 * s * s - 6 * s, d10 = 3 * s * s - 4 * s + 1, d01 = -6 * s * s + 6 * s, d11 = 3 * s * s - 2 * s;
  const e00 = 12 * s - 6, e10 = 6 * s - 4, e01 = -12 * s + 6, e11 = 6 * s - 2;
  return [
    h00 * a[1] + h10 * T * a[2] + h01 * b[1] + h11 * T * b[2],
    (d00 * a[1] + d10 * T * a[2] + d01 * b[1] + d11 * T * b[2]) / T,
    (e00 * a[1] + e10 * T * a[2] + e01 * b[1] + e11 * T * b[2]) / (T * T),
  ];
};
/** E-guidance: the constant-jerk acceleration now that meets position rT and velocity vT in T seconds */
const eguide = (r, v, rT, vT, T) => (6 * (rT - r)) / (T * T) - (2 * (2 * v + vT)) / T;

const DT = 0.05;
export function simDescent() {
  const rows = []; // t, x, h, vx, vz, pitch, F, m, thr, lat, vlat
  let t = 0, x = 0, h = P.h0, vz = 0, m = P.m0;
  let vx = Math.sqrt(MU * (2 / (RM + P.h0) - 2 / (2 * RM + P.h0 + 111e3))); // perilune of the 111 x 15 km descent orbit
  let pitch = 90 * D2R, recovered = false, F = 0, recT = null;
  let p66 = null;
  let lat = 0, vlat = 0;
  const RATE = 5 * D2R;
  while (t <= P.tStop + 3) {
    const g = gAt(h);
    const ge = g - (vx * vx) / (RM + h);
    let ax, az, want;
    if (t < P.tStart) {
      F = P.thrStart * P.Fmax;
      want = Math.atan2(vx, -vz); // retrograde: the thrust against the velocity
    } else if (t < P.tLG) {
      let axc, azc;
      if (t < P.tHG) {
        const T = P.tHG - t;
        // the horizontal: a constant deceleration to the gate speed (more than FTP can give early on, so the throttle
        // sits at FTP and over-brakes until the demand falls under 57 %: the throttle recovery); the vertical: E-guidance
        axc = (P.vxHG - vx) / Math.max(4, T);
        azc = T > 12 ? eguide(h, vz, P.hHG, P.vzHG, T) : (P.vzHG - vz) / Math.max(2, T);
      } else {
        const T = P.tLG - t;
        if (!p66) p66 = {xHG: x, X0: x + P.dHGLG - P.xLG};
        const xT = p66.xHG + P.dHGLG;
        axc = T > 12 ? eguide(x, vx, xT, P.vxLG, T) : (P.vxLG - vx) / Math.max(2, T);
        azc = T > 12 ? eguide(h, vz, P.hLG, P.vzLG, T) : (P.vzLG - vz) / Math.max(2, T);
      }
      const ux = axc, uz = azc + ge;
      const Freq = m * Math.hypot(ux, uz);
      if (!recovered && t > P.tStart && Freq < P.thrRec * P.Fmax) {
        recovered = true;
        recT = t;
      }
      F = recovered ? clamp(Freq, P.thrMin * P.Fmax, P.thrMax * P.Fmax) : P.Fftp;
      want = Math.atan2(-ux, uz); // pitch from vertical toward -x
    } else if (t < P.tContact) {
      // P66: fly the path; thrust is what the path needs
      if (!p66.a) {
        p66.a = [t, x, vx, h, vz];
        p66.knots = [[t, h, vz, vx, x], ...P66.map((k) => [k[0], k[1], k[2], k[3], k[4] + p66.X0])];
      }
      let i = 0;
      while (i < p66.knots.length - 2 && t > p66.knots[i + 1][0]) i++;
      const A = p66.knots[i], B = p66.knots[i + 1];
      const [, , azp] = hermite([A[0], A[1], A[2]], [B[0], B[1], B[2]], t);
      const [, , axp] = hermite([A[0], A[4] ?? 0, A[3]], [B[0], B[4], B[3]], t);
      const ux = axp, uz = azp + ge;
      F = clamp(m * Math.hypot(ux, uz), P.thrMin * P.Fmax, P.thrMax * P.Fmax);
      want = Math.atan2(-ux, uz);
      // the drift to the left in the last 15 s [S: 0.64 m/s at contact]
      const k = clamp((t - 740) / (P.tContact - 740), 0, 1);
      vlat = P.vLeft * k * k * (3 - 2 * k);
    } else if (t < P.tStop) {
      F = m * gAt(h);
      want = 0;
      vz = P.vContact;
      vx = 0;
    } else {
      F = 0;
      want = pitch;
    }
    // attitude: rate-limited toward the command (the LM turns on its RCS)
    const d = want - pitch;
    pitch += clamp(d, -RATE * DT, RATE * DT);
    if (t >= P.tLG) pitch = want; // P66 flown by hand in small steps: the path already is smooth
    const a = F / m;
    ax = -a * Math.sin(pitch);
    az = a * Math.cos(pitch);
    if (t >= P.tLG && t < P.tContact) {
      // the path, exactly (the thrust above is its cost)
      let i = 0;
      while (i < p66.knots.length - 2 && t + DT > p66.knots[i + 1][0]) i++;
      const A = p66.knots[i], B = p66.knots[i + 1];
      const tn = Math.min(B[0], t + DT);
      const [hh, vzz] = hermite([A[0], A[1], A[2]], [B[0], B[1], B[2]], tn);
      const [xx, vxx] = hermite([A[0], A[4] ?? 0, A[3]], [B[0], B[4], B[3]], tn);
      rows.push([t, x, h, vx, vz, pitch, F, m, F / P.Fmax, lat, vlat]);
      m -= (F / (P.IspD * G0) + P.rcsKg / P.tContact) * DT;
      t += DT;
      h = hh; vz = vzz; x = xx; vx = vxx; lat -= vlat * DT;
      continue;
    }
    rows.push([t, x, h, vx, vz, pitch, F, m, F / P.Fmax, lat, vlat]);
    m -= (F / (P.IspD * G0) + (t < P.tContact ? P.rcsKg / P.tContact : 0)) * DT;
    if (t >= P.tContact && t < P.tStop) {
      h += vz * DT;
      lat -= vlat * DT;
    } else if (t >= P.tStop) {
      // free fall onto the pads, then rest (sunk 7 cm)
      if (h > -P.sink) {
        vz -= gAt(0) * DT;
        h = Math.max(-P.sink, h + vz * DT);
        lat -= vlat * DT * 0.5;
        if (h <= -P.sink) { vz = 0; vlat = 0; }
      }
    } else {
      vx += (ax - (vx * vz) / (RM + h)) * DT;
      vz += (az - ge) * DT;
      x += vx * DT * (RM / (RM + h));
      h += vz * DT;
    }
    t += DT;
  }
  // put touchdown at x = 0
  for (const r of rows) r[1] -= p66.X0;
  return {rows, recT, xPDI: rows[0][1]};
}

function simAscent() {
  const rows = []; // t, x, h, vx, vz, pitch, F, m
  let t = 0, x = 0, h = 0, vx = 0, vz = 0, m = P.ma0, pitch = 0, tCut = null;
  const mdot = P.Fa / (P.Isp * G0);
  const RATE = 10 * D2R;
  while (t <= P.tBurn + 12) {
    // the guidance cuts the engine when the orbit reaches the 88.9 km apolune [S]
    if (tCut === null && t > 300 && orbitOf(h, vx, vz).apo >= P.apoIns) tCut = t;
    const burning = tCut === null;
    const F = burning ? P.Fa : 0;
    const a = F / m;
    const g = gAt(h);
    const ge = g - (vx * vx) / (RM + h);
    let want = 0;
    if (burning && t >= P.tVert) {
      const T = Math.max(8, P.tBurn - t);
      const azc = eguide(h, vz, P.hIns, P.vzIns, T) + ge;
      const az = clamp(azc, -0.2 * a, 0.97 * a);
      want = Math.asin(az / a) ; // elevation of the thrust
      want = Math.PI / 2 - want; // pitch from vertical toward +x
    }
    const d = want - pitch;
    pitch += clamp(d, -RATE * DT, RATE * DT);
    rows.push([t, x, h, vx, vz, pitch, F, m]);
    const ax = a * Math.sin(pitch);
    const az = a * Math.cos(pitch);
    vx += (ax - (vx * vz) / (RM + h)) * DT;
    vz += (az - ge) * DT;
    x += vx * DT * (RM / (RM + h));
    h = Math.max(0, h + vz * DT);
    m -= burning ? mdot * DT : 0;
    t += DT;
  }
  return {rows, tCut};
}

export const DESC = simDescent();
export const ASC = simAscent();
export const T_LAND = P.tContact;
export const T_RECOVER = DESC.recT;

/** apolune and perilune altitudes (km) from a state over the round Moon */
export function orbitOf(h, vx, vz) {
  const r = RM + h;
  const v2 = vx * vx + vz * vz;
  const a = 1 / (2 / r - v2 / MU);
  const hh = r * vx;
  const e = Math.sqrt(Math.max(0, 1 - (hh * hh) / (MU * a)));
  return {apo: (a * (1 + e) - RM) / 1000, per: (a * (1 - e) - RM) / 1000};
}
export const INSERTION = (() => {
  const r = ASC.rows.find((q) => q[0] >= ASC.tCut);
  return {t: r[0], x: r[1], h: r[2], vx: r[3], vz: r[4], m: r[7], ...orbitOf(r[2], r[3], r[4])};
})();

const lerpRow = (rows, t) => {
  const i = clamp(Math.floor((t - rows[0][0]) / DT), 0, rows.length - 2);
  const a = rows[i], b = rows[i + 1];
  const k = clamp((t - a[0]) / DT, 0, 1);
  return a.map((v, j) => v + (b[j] - v) * k);
};
const smooth = (x) => {
  const u = clamp(x, 0, 1);
  return u * u * (3 - 2 * u);
};
/** the Sun's elevation over Tranquility Base at GET g (s) [S ALSJ-SE: 10.65 deg at touchdown, 21.65 at lift-off] */
export const sunEl = (g) => 10.65 + ((21.65 - 10.65) * (g - (GET.pdi + P.tContact))) / (GET.lift - (GET.pdi + P.tContact));
const mFinal = DESC.rows[DESC.rows.length - 1][7];
const LAT_LAND = DESC.rows[DESC.rows.length - 1][9];
export const M_LAND = mFinal;
// DPS propellant left: loaded, less the DOI burn (116 kg [D]) and what the model burned since PDI (the RCS share apart)
const dpsUsable = (m, t) => P.dpsLoad - 116 - (P.m0 - m - (P.rcsKg * Math.min(t, P.tContact)) / P.tContact);

export const SEQ_RANGE = {land: [0, P.tStop + 3], surf: [GET.pdi + P.tStop + 30, GET.lift - 60], lift: [-6, P.tBurn + 10]};

export function stateAt(seq, c) {
  const s = {seq, t: c, sep: false, landed: false, alarm: null, kDps: 0, kAps: 0, rcs: 0, yawAround: 0, heading: 0, lat: 0, dust: 0};
  if (seq === 'land') {
    const r = lerpRow(DESC.rows, clamp(c, 0, P.tStop + 3));
    [, s.x, s.h, s.vx, s.vz, s.pitch, s.thrust, s.m, s.throttle, s.lat, s.vlat] = r;
    s.get = GET.pdi + c;
    s.kDps = c < P.tStop ? clamp(s.throttle / 0.6, 0.25, 1) : 0;
    s.kDps *= smooth(c / 0.6);
    // windows down until the yaw (pi), up after it (0)
    s.yawAround = Math.PI * (1 - smooth((c - P.yaw0) / (P.yaw1 - P.yaw0)));
    s.heading = P.heading * D2R * smooth((c - 700) / 45);
    s.alarm = ALARMS.find((a) => c >= a.t && c < a.t + 14)?.code ?? null;
    s.landed = c >= P.tContact;
    s.contact = c >= P.tContact;
    s.dust = s.kDps > 0 ? clamp(1 - (s.h - 2) / 28, 0, 1) : 0;
    s.rcs = (c > P.yaw0 && c < P.yaw0 + 6) || (c > P.yaw1 - 5 && c < P.yaw1) || (c > P.tHG && c < P.tHG + 8) ? 1 : 0;
  } else if (seq === 'surf') {
    const r = DESC.rows[DESC.rows.length - 1];
    [, s.x, s.h, s.vx, s.vz, s.pitch, s.thrust, s.m, s.throttle, s.lat] = r;
    s.vx = s.vz = s.vlat = s.thrust = s.throttle = 0;
    s.get = c;
    s.heading = P.heading * D2R;
    s.landed = s.contact = true;
  } else {
    const tt = clamp(c, 0, P.tBurn + 10);
    const r = lerpRow(ASC.rows, tt);
    [, s.x, s.h, s.vx, s.vz, s.pitch, s.thrust, s.m] = r;
    s.h -= P.sink; // the descent stage it stands on sank 7 cm
    s.pitch = -s.pitch; // leaning forward (+x)
    s.throttle = s.thrust / P.Fa;
    if (c < 0) s.thrust = s.throttle = 0;
    s.get = GET.lift + c;
    s.kAps = c >= 0 && c < ASC.tCut ? smooth(c / 0.15) : 0;
    s.sep = c >= 0;
    s.landed = true;
    s.heading = P.heading * D2R * (1 - smooth((c - 12) / 10));
    s.rcs = (c > P.tVert && c < P.tVert + 5) || (c > 0 && c < 2) ? 1 : 0;
    s.lat = DESC.rows[DESC.rows.length - 1][9];
  }
  const g0 = gAt(0);
  s.sunEl = sunEl(s.get);
  s.latLand = LAT_LAND;
  if (seq !== 'lift') {
    // descent propellant left (kg), and seconds to depletion at the hover thrust
    s.dpsKg = Math.max(0, dpsUsable(s.m, c));
    s.dpsFill = clamp(s.dpsKg / P.dpsLoad, 0, 1);
    s.apsFill = 1;
    s.fuelS = s.dpsKg / ((s.m * g0) / (P.IspD * G0));
    s.mAsc = P.ma0;
  } else {
    s.dpsKg = Math.max(0, dpsUsable(M_LAND, P.tContact));
    s.dpsFill = clamp(s.dpsKg / P.dpsLoad, 0, 1);
    const used = P.ma0 - s.m;
    s.apsKg = Math.max(0, P.apsLoad - used);
    s.apsFill = clamp(s.apsKg / P.apsLoad, 0, 1);
    s.fuelS = s.apsKg / (P.Fa / (P.Isp * G0));
    s.orbit = c > 30 ? orbitOf(s.h, s.vx, s.vz) : null;
  }
  s.v = Math.hypot(s.vx, s.vz);
  s.acc = s.thrust / s.m / g0; // in lunar g
  return s;
}
