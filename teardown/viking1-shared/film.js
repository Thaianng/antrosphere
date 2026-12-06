// Viking 1 Lander, the film. A pure function of t:
//  1. 20 July 1976, 243.8 km over Mars: the capsule meets the air at 4.6 km/s, heat shield first, trimmed 11 deg for lift;
//     the glow, the deceleration peak near 33 km.
//  2. Mach 1.1 at 5.9 km: the mortar fires the 16 m disk-gap-band chute; 7 s later the aeroshell drops away, the legs
//     spring out.
//  3. 1.5 km: the three 18-nozzle engines light, the chute and base cover are let go; the lander flies itself down, holds
//     2.5 m/s from 19 m and touches down in Chryse Planitia at 11:53:06 UTC.
//  4. 25 s later camera 2 scans the first picture from the surface of Mars, column by column, ending on its own footpad;
//     the meteorology mast and the dish come up.
//  5. The parts, on the ground: legs, engines, RTGs, antennas, cameras, the sampler, the inside (cut open).
//  6. The closing card: 6 years 4 months, lost in November 1982 to a command that overwrote the dish's pointing.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, EDL_SEQS, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {edlAt, EV, HEAT_MAX, surfAt, T_ENTRY} from './mission.js';
import {ARRIVE_AZ, createVKStage, dirAzEl, SITE_B, travel, YAW} from './stage.js';
import {LANDER_IN} from './craft.js';

export const SCRIPT = [
  {t: 0, seq: 'entry', view: 'entryHigh'},
  {t: 0.4, display: 'labels'},
  {t: 5.2, view: 'entryGlow'},
  {t: 9.4, view: 'entryLow'},
  {t: 12.5, seq: 'chute', view: 'chuteOpen'},
  {t: 15.4, view: 'chuteShell'},
  {t: 18.6, view: 'chuteLegs'},
  {t: 22.0, seq: 'land', view: 'landRelease'},
  {t: 25.6, view: 'landDescent'},
  {t: 30.0, view: 'landTouch'},
  {t: 34.0, seq: 'surf', view: 'surfPic'},
  {t: 42.4, view: 'surfWide'},
  {t: 46.0, view: 'hero'},
  {t: 47.6, part: 'legs'},
  {t: 50.2, part: 'descent'},
  {t: 52.8, part: 'power'},
  {t: 55.4, part: 'comms'},
  {t: 58.0, part: 'cameras'},
  {t: 60.6, part: 'sampler'},
  {t: 64.0, part: 'science'},
  {t: 67.0, part: 'science'},
];
export const DURATION = 72;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Viking 1', subtitle: ''}, director: {enabled: false}, watermark: ''};
const D2R = Math.PI / 180;
const V3 = THREE.Vector3;
const smoother = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * u * (u * (u * 6 - 15) + 10);
};
const ss = (a, b, t) => smoother((t - a) / (b - a));
const piece = (K) => (tau) => {
  const x = Math.min(K[K.length - 1][0], Math.max(0, tau));
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const [a0, c0] = K[i];
  const [a1, c1] = K[i + 1];
  return c0 + ((c1 - c0) * (x - a0)) / (a1 - a0);
};
// mission clock against seconds into the sequence (entry/chute/land: S + s; surf: s after touchdown)
const KF = {
  entry: [[0, T_ENTRY - 25], [2.4, T_ENTRY + 60], [5.2, EV.h44 - 8], [8.6, EV.h28 + 6], [11.0, 11870], [12.5, EV.mortar - 1]],
  chute: [[0, EV.mortar - 1.5], [1.8, EV.mortar + 1.8], [3.4, EV.shell - 0.5], [5.6, EV.shell + 5], [7.6, EV.legs + 3], [9.5, EV.ign - 2]],
  land: [[0, EV.ign - 1], [1.6, EV.ign + 2.4], [3.6, EV.ign + 10], [6.4, EV.cv - 12], [8.6, EV.td - 3], [9.6, EV.td + 0.5], [12, EV.td + 6]],
  surf: [[0, 6], [1.6, 25], [7.6, 25 + 288], [9.6, 320], [12, 420]],
};
export const SEQ = Object.fromEntries(Object.entries(KF).map(([k, K]) => [k, {dur: K[K.length - 1][0], m: piece(K)}]));
export const tauOf = (k, c) => {
  let lo = 0;
  let hi = SEQ[k].dur;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (SEQ[k].m(mid) < c) lo = mid;
    else hi = mid;
  }
  return hi;
};
export const seqAt = (t) => {
  const e = SCRIPT.filter((x) => x.seq && x.t <= t).pop();
  return {seq: e.seq, tau: Math.min(SEQ[e.seq].dur, t - e.t)};
};
export const displayAt = (t) => {
  const out = Object.fromEntries(DISPLAY.map((k) => [k, 0]));
  for (const e of SCRIPT) if (e.display && e.t <= t) out[e.display] = out[e.display] ? 0 : 1;
  return out;
};
const lastFlip = (key, t) => SCRIPT.filter((e) => e.display === key && e.t <= t).pop()?.t ?? -9;
export const easedDisplay = (key, t, dur = 0.7) => {
  const on = displayAt(t)[key];
  const k = ss(lastFlip(key, t), lastFlip(key, t) + dur, t);
  return on ? k : 1 - k;
};
export const focusAt = (t) => {
  let f = null;
  let at = -9;
  for (const e of SCRIPT) {
    if (!e.part || e.t > t) continue;
    f = f === e.part ? null : e.part;
    at = e.t;
  }
  return [f, at];
};

// ------------------------------------------------------------ geometry of a moment
// the world is the lander's frame (its Leg 1 on +z); the heading turned into it
const Ry = new THREE.Matrix4().makeRotationY(-YAW);
export const HEAD = dirAzEl(ARRIVE_AZ, 0).applyMatrix4(Ry).normalize();
const HEAD_AZ = Math.atan2(HEAD.x, HEAD.z) / D2R; // camera azimuth (from +z toward +x) of the flight direction
const UP = new V3(0, 1, 0);
/** everything the stage needs for clock c of sequence seq */
export function momentOf(seq, c) {
  if (seq === 'surf') {
    const x = surfAt(c);
    return {seq, x, h: 0, sub: SITE_B, siteOff: new V3(0, 0, 0)};
  }
  const x = edlAt(c);
  const vdir = HEAD.clone().multiplyScalar(Math.cos(x.gamma)).addScaledVector(UP, Math.sin(x.gamma)).normalize();
  return {seq, x, h: x.h, sub: travel(SITE_B, ARRIVE_AZ + 180, Math.max(0, x.toGo)), siteOff: HEAD.clone().multiplyScalar(Math.max(0, x.toGo)).add(new V3(0, -x.h, 0)), vdir};
}

// ------------------------------------------------------------ views
const behind = (daz, el, d, extra = {}) => ({tx: 0, ty: 0, tz: 0, az: HEAD_AZ + 180 + daz, el, d, sx: 0, sy: -10, ...extra});
export const SPACE_VIEWS = new Set(['entryHigh', 'entryGlow', 'entryLow', 'chuteOpen', 'chuteShell', 'chuteLegs', 'landRelease', 'landDescent', 'landTouch', 'surfPic', 'surfWide']);
export const VIEW_FN = {
  // the capsule from behind and above, Mars below and ahead
  entryHigh: (u) => behind(28 + 1.2 * u, 24, 16 - 0.4 * u, {ty: -0.6}),
  entryGlow: (u) => behind(78 + 1.5 * u, 22, 10.5, {ty: -0.6}),
  entryLow: (u) => behind(20 + 1.0 * u, 30, 13, {ty: -0.6}),
  // under the chute, looking up past the capsule
  chuteOpen: (u) => behind(60 + 1.2 * u, -18, 62, {ty: 10}),
  chuteShell: (u) => behind(110 + 1.5 * u, -38, 15, {ty: -1.2}),
  chuteLegs: (u) => behind(160 + 1.5 * u, 16, 10, {ty: 0.4}),
  landRelease: (u) => behind(40 + 1.5 * u, 10, 20, {ty: 2.2}),
  landDescent: (u) => behind(200 + 1.5 * u, 24, 13, {ty: 0.4}),
  landTouch: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 150 + 1.2 * u, el: 7, d: 10, sx: 0, sy: -10}),
  // camera 2 and footpad 3 (the lander's -x, -z side), from outside
  surfPic: (u) => ({tx: -0.9, ty: 0.6, tz: -0.6, az: 238 + 0.8 * u, el: 30, d: 6.2, sx: 0, sy: -130}),
  surfWide: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 200 + 1.6 * u, el: 12, d: 9.5, sx: 0, sy: -24}),
  // the parts, on the ground
  hero: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 215 + 2.0 * u, el: 16, d: 8.5, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.8, tz: 0, az: 160 + 1.6 * u, el: 20, d: 11, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 200 + 2 * u, el: 62, d: 9, sx: 0, sy: -24}),
  low: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 230 + 2 * u, el: 3, d: 7.5, sx: 0, sy: -24}),
  legs: (u) => ({tx: 0, ty: 0.7, tz: 0, az: 30 + 2 * u, el: 14, d: 7.4, sx: 0, sy: -24}),
  descent: (u) => ({tx: 0, ty: 0.6, tz: 0, az: 90 + 2 * u, el: -4, d: 6.2, sx: 0, sy: -24}),
  power: (u) => ({tx: 0, ty: 0.75, tz: 0.3, az: 20 + 2 * u, el: 30, d: 4.6, sx: 0, sy: -24}),
  comms: (u) => ({tx: 0.1, ty: 1.3, tz: 0.2, az: 60 + 2 * u, el: 18, d: 5.2, sx: 0, sy: -24}),
  cameras: (u) => ({tx: 0, ty: 1.15, tz: -0.6, az: 190 + 2 * u, el: 10, d: 3.6, sx: 0, sy: -24}),
  sampler: (u) => ({tx: 0.1, ty: 0.5, tz: -1.6, az: 245 + 1.5 * u, el: 22, d: 6.8, sx: 0, sy: -24}),
  science: (u) => ({tx: 0, ty: 0.45, tz: 0, az: 200 + 2 * u, el: 26, d: 4.2, sx: 0, sy: -24}),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'apart']);
    }
  }
}
VIEW_FN.apart = (u) => ({tx: 0, ty: 0.7, tz: 0, az: 200 + 2 * u, el: 16, d: 8, sx: 0, sy: -24});
VIEWS.sort((a, b) => a[0] - b[0]);

const blend = (a, b, k) => {
  const o = {};
  const def = (x, key) => x[key] ?? (key === 'fov' ? 30 : 0);
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) o[key] = key === 'az' ? a.az + (((b.az - a.az + 540) % 360) - 180) * k : def(a, key) + (def(b, key) - def(a, key)) * k;
  return o;
};
export const camBlend = (a, b, k) => {
  const o = blend(a, b, k);
  o.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k);
  return o;
};
const seqOfView = (t) => SCRIPT.filter((x) => x.seq && x.t <= t).pop()?.seq;
export const camAt = (t, orbit) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0]);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && name !== 'chuteLegs';
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0]), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'shell', part: 'capsule', name: 'LÁ CHẮN NHIỆT 3,5 M', sub: 'NÓN 140° · ĐI ĐẦU, NGHIÊNG 11°', views: ['entryGlow']},
  {a: 'chute', part: 'capsule', name: 'DÙ ĐĨA–KHE–DẢI 16 M', sub: '48 DÂY DÀI 27 M · BUNG Ở MACH 1,1', views: ['chuteOpen']},
  {a: 'pad1', part: 'legs', name: 'ĐẾ CHÂN', sub: 'TAM GIÁC ĐỀU CẠNH 2,21 M', views: ['chuteLegs']},
  {a: 'leg2', part: 'legs', name: 'ỐNG GIẢM CHẤN', sub: 'TỔ ONG NHÔM BÓP MÉO · LÚN ≈7,6 CM'},
  {a: 'eng1', part: 'descent', name: 'ĐỘNG CƠ 18 VÒI', sub: 'TỐI ĐA 2.667 N · XOÈ RỘNG ĐỂ GIỮ ĐẤT', views: ['landDescent']},
  {a: 'tankA', part: 'descent', name: 'BÌNH HYDRAZINE', sub: 'HAI BÌNH · 84 KG NHIÊN LIỆU'},
  {a: 'rtgA', part: 'power', name: 'PIN HẠT NHÂN SNAP-19', sub: 'PLUTONIUM-238 · 675 W NHIỆT'},
  {a: 'rtgB', part: 'power', name: 'NẮP CHẮN GIÓ', sub: 'CÓ VÂY TOẢ NHIỆT'},
  {a: 'hga', part: 'comms', name: 'CHẢO S-BAND', sub: 'QUAY THEO TRÁI ĐẤT · NÓI THẲNG VỀ NHÀ', views: ['surfWide']},
  {a: 'uhf', part: 'comms', name: 'ĂNG-TEN UHF', sub: 'LÊN TÀU QUỸ ĐẠO · 16 KBIT/S'},
  {a: 'cam2', part: 'cameras', name: 'MÁY ẢNH 2', sub: 'QUÉT TỪNG CỘT · 12 ĐIỐT QUANG', views: ['surfPic']},
  {a: 'cam1', part: 'cameras', name: 'MÁY ẢNH 1', sub: 'CÁCH 0,8 M · ẢNH NỔI'},
  {a: 'pad3', part: 'legs', name: 'CHÂN 3', sub: 'VẬT ĐẦU TIÊN ĐƯỢC CHỤP TRÊN SAO HỎA', views: ['surfPic']},
  {a: 'sampler', part: 'sampler', name: 'ĐẦU MÚC', sub: 'XẺNG · RĂNG CÀO · NAM CHÂM'},
  {a: 'samplerBase', part: 'sampler', name: 'ỐNG THÉP CUỘN', sub: 'DUỖI RA TỚI 3,05 M'},
  {a: 'meteo', part: 'comms', name: 'TRẠM THỜI TIẾT', sub: 'GIÓ, NHIỆT ĐỘ · CAO ≈1,6 M', views: ['surfWide']},
  {a: 'gcms', part: 'science', name: 'SẮC KÝ KHÍ – KHỐI PHỔ', sub: 'TÌM CHẤT HỮU CƠ'},
  {a: 'bio', part: 'science', name: 'THÍ NGHIỆM SINH HỌC', sub: 'BA PHÉP THỬ SỰ SỐNG'},
  {a: 'gcsc', part: 'science', name: 'HAI MÁY TÍNH', sub: '18.432 TỪ NHỚ MỖI MÁY'},
  {a: 'batt', part: 'science', name: 'PIN NICD', sub: '4 × 8 A·H'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view) => {
    if (o < 0.02) return [];
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .map((l) => {
        const a = st.craft.anchors[l.a];
        if (!a) return {l, at: null};
        a.getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 160;
      for (const c of col) {
        y = Math.max(y, Math.min(700, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 260);
    stack(Rc, 1030, 260);
    return out;
  };
}

// ------------------------------------------------------------ the craft's state
const qFromY = (v) => new THREE.Quaternion().setFromUnitVectors(UP, v.clone().normalize());
// the lander's 3 deg tilt toward azimuth 285.2 [S CR], in the lander's frame
const TILT_Q = (() => {
  const a = dirAzEl(285.2, 0).applyMatrix4(Ry);
  const axis = new V3().crossVectors(UP, a).normalize();
  return new THREE.Quaternion().setFromAxisAngle(axis, 3 * D2R);
})();
const H_DUST = 14; // the plume starts lifting dust below ~14 m (MODEL)
/** the moment m, display d {T, section, focus, focusK}, view, since (s into the shot) */
export function craftState(m, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = m.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, clock: d.T, h: m.h, sub: m.sub, siteOff: m.siteOff, capsule: true, landerIn: true, legs: 0, hgaK: 0, meteo: 0, boom: {ext: 0.1}, cam: [151.8, 120], heat: 0, flame: 0, chute: 0, shellAway: 0, coverAway: 0, shadowExt: 6, bloomK: 0.22, dustK: 0, dustT: 0};
  if (m.seq !== 'surf') {
    const v = m.vdir;
    const phase = x.phase;
    if (phase === 'entry' || phase === 'coast') {
      // apex leads, 11 deg below the velocity (the trim that gives lift up)
      const side = new V3().crossVectors(v, UP).normalize();
      const apex = v.clone().applyAxisAngle(side, -11.1 * D2R);
      st.capQ = qFromY(apex);
      st.heat = Math.min(1, x.heat / HEAT_MAX) ** 0.7;
      st.bloomK = 0.25 + 0.35 * st.heat;
    } else {
      st.capQ = qFromY(v);
      st.chute = x.chute;
      st.chuteDir = v.clone().negate();
      st.shellAway = x.shellAway > 0 ? 0.5 * 4.0 * x.shellAway * x.shellAway : 0;
      st.legs = x.legs;
      st.shadowExt = view === 'chuteOpen' || view === 'landRelease' ? 40 : 6;
    }
    // the lander's origin is the world's origin: the capsule sits around it
    st.capPos = new V3(0, -LANDER_IN.y, 0).applyQuaternion(st.capQ);
    if (x.s >= EV.release) {
      st.landerIn = false;
      st.landerQ = qFromY(v.clone().negate());
      if (x.ground) st.landerQ = TILT_Q.clone();
      st.chute = 1;
      // the chute and base cover fall behind: the lander drops away under idle thrust at ≈2.5 m/s² (MODEL)
      const tr = x.s - EV.release;
      st.coverAway = 0.5 * 2.5 * tr * tr + 6 * Math.max(0, tr - 8) ** 2;
      st.shellAway = 9999;
      st.flame = x.engines > 0 ? 0.35 + 0.65 * x.engines : 0;
      st.capPos.add(new V3(0, 0, 0));
    } else if (x.s >= EV.ign) {
      st.flame = 0.35 + 0.65 * x.engines;
    }
    if (x.s >= EV.legs) st.legs = x.legs;
    // dust under the plume near the ground, then settling
    const tD = x.s >= EV.td - H_DUST / 2.5 ? x.s - (EV.td - H_DUST / 2.5) : -1;
    if (tD > 0) {
      st.dustK = 1;
      st.dustT = tD;
    }
    st.bloomK = Math.max(st.bloomK, 0.22 + 0.15 * st.flame);
    // inside the closed capsule the lander is not seen (its stowed legs are a rough fit: MODEL)
    if (x.s < EV.shell) st.lander = false;
  } else {
    st.capsule = false;
    st.landerIn = false;
    st.landerQ = TILT_Q.clone();
    st.legs = 1;
    st.hgaK = x.hga;
    st.meteo = x.meteo;
    st.hgaAz = 30;
    st.hgaEl = 35 * x.hga;
    // camera 2 turns clockwise through 60 deg onto footpad 3 (its window at turret azimuth 91.8 deg there [D])
    st.cam = [151.8 - 60 * x.pic1, 120];
    const tD = x.s + H_DUST / 2.5;
    st.dustK = tD < 30 ? 1 : 0;
    st.dustT = tD;
    if (!space) {
      // the parts tour: things that move
      const k = (a, b) => smoother((since - a) / (b - a));
      const bump = (a, b, c, e) => k(a, b) - k(c, e);
      if (d.focus === 'legs') {
        const up = bump(0.2, 0.9, 1.7, 2.4);
        st.landerPos = new V3(0, 0.9 * up, 0);
        st.legs = 1 - up;
      } else if (d.focus === 'descent') {
        const up = bump(0.0, 0.6, 1.9, 2.5);
        st.landerPos = new V3(0, 1.1 * up, 0);
        st.flame = bump(0.4, 0.7, 1.6, 1.9);
      } else if (d.focus === 'power' || d.focus === 'science') {
        st.section = Math.max(st.section ?? 0, k(0.2, 1.0) * d.focusK);
      } else if (d.focus === 'comms') {
        st.hgaAz = 30 + 120 * Math.sin(since * 0.9);
        st.hgaEl = 35 + 25 * Math.sin(since * 1.3);
      } else if (d.focus === 'cameras') {
        st.cam = [91.8 + 50 * Math.sin(since * 1.1), 120 - 50 * Math.sin(since * 1.1)];
      } else if (d.focus === 'sampler') {
        const out = k(0.2, 1.4) - k(2.4, 3.2);
        st.boom = {ext: 0.1 + 2.1 * out, az: 12 * out, el: -20 * k(1.2, 1.6) * (1 - k(2.1, 2.4)), scoop: bump(1.5, 1.8, 2.0, 2.2)};
      }
    }
    st.shadowExt = view === 'surfPic' || view === 'cameras' ? 3 : 5;
  }
  if (st.landerQ && st.landerPos === undefined) st.landerPos = new V3(0, 0, 0);
  return st;
}

export function makeConsoleFrame(ui, st) {
  const labels = makeLabels(st);
  return (s) => {
    ui.update({
      mission: s.mission,
      seq: s.seq,
      focus: s.focus,
      view: s.view,
      display: s.display,
      paused: s.paused ?? false,
      speed: s.speed ?? 1,
      speedK: s.speedK ?? 0.3,
      callouts: labels(s.labels, s.focus, s.view),
      cursor: s.cursor,
      dark: true,
      fade: s.fade ?? 0,
      heatMax: HEAT_MAX,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** the closing card over the film's last seconds */
export const fadeAt = (t) => Math.min(0.92, Math.max(0, (t - (DURATION - 4.6)) / 1.6));
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createVKStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'), {film: true});
    const frame = makeConsoleFrame(ui, st);
    window.CS = st;
    return {
      resize,
      render(t) {
        const {seq, tau} = seqAt(t);
        const c = SEQ[seq].m(tau);
        const [vt0, view] = viewAt(t);
        const m = momentOf(seq, c);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit));
        st.frame(craftState(m, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: m.x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
