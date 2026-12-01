// Soyuz 37, the film. A pure function of t:
//  1. The night of 24 July 1980: Soyuz 37 closes on Salyut 6's aft port with its floodlight on, the Earth's night side
//     below; contact at 20:02 UTC.
//  2. The parts, in the studio: the orbital module and its probe, the descent module (cut open: the two seats), the
//     service module with no solar arrays, Salyut 6 (cut open: Kristall, the control post), the BST-1M cover, the arrays.
//  3. The week aboard: the complex over the day side, then the globe for Biosfera-V (Vietnam from orbit, with the
//     Hoàng Sa and Trường Sa archipelagos labelled), then Kristall and the Hạ Long crystals.
//  4. 31 July: Soyuz 36 leaves the forward port with Gorbatko and Phạm Tuân, burns, splits into its three modules; the
//     landing card.
import * as THREE from 'three';
import {runSim} from 'teardown-kit/runtime.js';
import {createConsole, DISPLAY, PARTS} from './console.js';
import {installFonts} from '../voyager-shared/fonts.js';
import {dockAt, EXPS, HOME, homeAt, STAY, stayAt, U_VN} from './mission.js';
import {bodyAt, createStage, GLOBE_LABELS} from './stage.js';
import {S6, SZ} from './craft.js';
import DAY_4K from './earth-day-4k.js';

export const SCRIPT = [
  {t: 0, seq: 'dock', view: 'dockIn'},
  {t: 0.4, display: 'labels'},
  {t: 5.2, view: 'dockClose'},
  {t: 11.0, view: 'hero'},
  {t: 13.0, part: 'bo'},
  {t: 15.8, part: 'sa'},
  {t: 18.6, part: 'pao'},
  {t: 21.4, part: 'ro'},
  {t: 24.2, part: 'bst'},
  {t: 27.0, part: 'wings'},
  {t: 29.8, part: 'wings'},
  {t: 30.4, seq: 'stay', view: 'stayOrbit'},
  {t: 36.0, view: 'globe'},
  {t: 36.0, display: 'earth'},
  {t: 47.0, view: 'stayKristall'},
  {t: 47.0, display: 'earth'},
  {t: 52.0, seq: 'home', view: 'homeAway'},
  {t: 58.0, view: 'homeSep'},
];
export const DURATION = 72;
export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Soyuz-37', subtitle: ''}, director: {enabled: false}, watermark: ''};
// the captions (FACTS §7), film seconds
export const CAPTIONS = [
  [0.8, 5.0, 'Đêm 24/7/1980: Soyuz-37 chở Phạm Tuân và Viktor Gorbatko tiến lại gần trạm Salyut-6, đèn pha bật từ cách 2 km.'],
  [5.6, 10.6, 'Sau hơn một ngày đuổi theo, tàu ghép nối vào cửa sau trạm Salyut-6, trong đêm.'],
  [11.3, 15.4, 'Phạm Tuân, 33 tuổi: người Việt Nam và người châu Á đầu tiên bay vào vũ trụ.'],
  [18.9, 21.2, 'Soyuz 7K-T không có tấm pin mặt trời: chỉ có ắc quy, đủ bay tự lực khoảng 2 ngày.'],
  [21.7, 24.0, 'Trạm Salyut-6: dài 14,4 m, nặng gần 20 tấn, sải cánh pin 17 m.'],
  [30.8, 35.6, 'Thí nghiệm Azola: bèo hoa dâu Việt Nam lớn lên trong không trọng lực.'],
  [36.6, 46.4, 'Biosfera-V: chụp ảnh Việt Nam từ quỹ đạo để lập bản đồ.'],
  [47.4, 51.6, 'Thí nghiệm Hạ Long: nuôi tinh thể bán dẫn trong lò Kristall.'],
  [52.4, 57.6, 'Họ về Trái Đất bằng Soyuz-36, để lại tàu mới cho tổ bay thường trực.'],
];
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
// mission clock against seconds into the sequence (dock: seconds from contact; stay: days from the docking; home:
// seconds from the undocking)
const KF = {
  dock: [[0, -900], [5.2, -40], [8.2, 0], [11.0, 40]],
  stay: [[0, -0.02], [1.2, EXPS[0].d0 + 0.02], [5.6, 1.2], [16.6, 4.5], [21.6, STAY.days]],
  home: [[0, -60], [1.2, 0], [5.5, 600], [6.0, HOME.burn], [7.6, HOME.burn + HOME.burnLen], [8.2, HOME.sep - 10], [10.4, HOME.sep + 150], [11.6, HOME.entry], [14.2, HOME.dur], [20, HOME.dur + 120]],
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
export const missionAt = (seq, c) => (seq === 'dock' ? dockAt(c) : seq === 'stay' ? stayAt(c) : homeAt(c));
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
export const captionAt = (t) => {
  const c = CAPTIONS.find(([a, b]) => t >= a - 0.3 && t <= b + 0.3);
  if (!c) return {text: '', o: 0};
  return {text: c[2], o: Math.min(ss(c[0] - 0.3, c[0] + 0.2, t), 1 - ss(c[1] - 0.2, c[1] + 0.3, t))};
};

// ------------------------------------------------------------ positions along the complex (page x, metres)
// the station spans x = -7.2 .. 7.2; Soyuz 37's local y maps to page x = -7.2 - 6.98 + y - range; Soyuz 36's local y
// maps to x = 7.2 + 6.98 - y + away
const MID = S6.L / 2;
const X37 = (y, range = 0) => -MID - SZ.collar.y1 + y - range;
const X36 = (y, away = 0) => MID + SZ.collar.y1 - y + away;

// ------------------------------------------------------------ views (craft frame metres; globe in 1,000 km)
export const SPACE_VIEWS = new Set(['dockIn', 'dockClose', 'stayOrbit', 'globe', 'stayKristall', 'homeAway', 'homeSep']);
export const GLOBE_VIEWS = new Set(['globe']);
export const VIEW_FN = {
  dockIn: (u) => ({tx: -30, ty: 0, tz: 0, az: 84 - 0.4 * u, el: 9, d: 62 - 0.6 * u, sx: 0, sy: -14}),
  dockClose: (u) => ({tx: X37(5.4), ty: 0, tz: 0, az: 34 + 1.4 * u, el: 10, d: 19 - 0.25 * u, sx: 0, sy: -14}),
  stayOrbit: (u) => ({tx: 0, ty: 0, tz: 0, az: 215 + 1.6 * u, el: 18, d: 50 - 0.5 * u, sx: 0, sy: -18}),
  globe: (u) => ({tx: 0, ty: 0.1, tz: 0, az: 1 + 0.2 * u, el: 0, d: 12.4 - 0.1 * u, sx: 20, sy: -10, fov: 30}),
  stayKristall: (u) => ({tx: -3.2, ty: 0.2, tz: 0, az: 18 + 1.2 * u, el: 12, d: 19 - 0.2 * u, sx: 0, sy: -14}),
  homeAway: (u, m) => {
    const a = m?.sepD ?? 0;
    return {tx: X36(3.7, a) * 0.6, ty: 0, tz: 0, az: 30 + 1.2 * u, el: 14, d: 34 + a * 0.9, sx: 0, sy: -14};
  },
  homeSep: (u, m) => ({tx: X36(3.7, m?.sepD ?? 0), ty: 0, tz: 0, az: 22 + 2.2 * u, el: 12, d: 20 + 0.6 * u, sx: 0, sy: -14}),
  // studio
  hero: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 32 + 1.6 * u, el: 16, d: 48, sx: 0, sy: -24}),
  wide: (u) => ({tx: 0, ty: 0.5, tz: 0, az: 140 + 1.6 * u, el: 24, d: 54, sx: 0, sy: -24}),
  top: (u) => ({tx: 0, ty: 0, tz: 0, az: 20 + 2 * u, el: 58, d: 46, sx: 0, sy: -24}),
  under: (u) => ({tx: 0, ty: 0, tz: 0, az: 200 + 2 * u, el: -26, d: 42, sx: 0, sy: -24}),
  bo: (u) => ({tx: X37(5.6), ty: 0.3, tz: 0, az: -42 + 2 * u, el: 14, d: 17, sx: 0, sy: -24}),
  sa: (u) => ({tx: X37(3.4), ty: 0.2, tz: 0, az: 14 + 1.6 * u, el: 10, d: 14, sx: 0, sy: -24}),
  pao: (u) => ({tx: X37(1.2), ty: 0, tz: 0, az: -68 + 2 * u, el: 12, d: 16, sx: 0, sy: -24}),
  ro: (u) => ({tx: 0, ty: 0, tz: 0, az: 12 + 1.4 * u, el: 14, d: 34, sx: 0, sy: -24}),
  bst: (u) => ({tx: -MID + S6.bst.y, ty: -1.6, tz: 0, az: 36 + 2 * u, el: -34, d: 19, sx: 0, sy: -24}),
  wings: (u) => ({tx: -MID + S6.wing.y, ty: 1.5, tz: 0, az: 38 + 2 * u, el: 28, d: 40, sx: 0, sy: -24}),
};
const VIEWS = [];
{
  let f = null;
  for (const e of SCRIPT) {
    if (e.view) VIEWS.push([e.t, e.view]);
    if (e.part) {
      f = f === e.part ? null : e.part;
      VIEWS.push([e.t, f || 'hero']);
    }
  }
}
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
const NO_MOVE = new Set(['globe', 'homeSep']);
export const camAt = (t, orbit = 0, m = null) => {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const name = VIEWS[i][1];
  const cur = VIEW_FN[name](t - VIEWS[i][0], m);
  let o = cur;
  const prev = i > 0 ? VIEWS[i - 1][1] : null;
  const same = prev && SPACE_VIEWS.has(name) === SPACE_VIEWS.has(prev) && seqOfView(VIEWS[i][0]) === seqOfView(VIEWS[i - 1][0]) && !NO_MOVE.has(name) && !NO_MOVE.has(prev);
  if (same) {
    const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.6, t);
    if (k < 1) o = camBlend(VIEW_FN[prev](t - VIEWS[i - 1][0], m), cur, k);
  }
  if (orbit > 0) o = {...o, az: o.az + 12 * Math.max(0, t - lastFlip('orbit', t)) * orbit};
  return o;
};
export const viewAt = (t) => VIEWS.filter(([a]) => a <= t).pop();

// ------------------------------------------------------------ labels
const LBL = [
  {a: 'lamp', part: 'bo', name: 'ĐÈN PHA', sub: 'BẬT TỪ CÁCH TRẠM 2 KM', views: ['dockIn', 'dockClose']},
  {a: 'probe', part: 'bo', name: 'ĐẦU DÒ GHÉP NỐI', sub: 'CẮM VÀO PHỄU, KÉO SÁT, KHOÁ MÓC', views: ['dockClose']},
  {a: 'aftPort', part: 'ro', name: 'CỬA GHÉP SAU', sub: 'CỬA MỚI CÓ TỪ SALYUT-6', views: ['dockClose']},
  {a: 'igla', part: 'bo', name: 'ĂNG-TEN IGLA', sub: 'TỰ ĐỘNG DẪN TÀU TỪ 25 KM'},
  {a: 'bo', part: 'bo', name: 'KHOANG Ở (BO)', sub: '2,26 M · CHỞ PHẦN LỚN HÀNG'},
  {a: 'sa', part: 'sa', name: 'KHOANG HẠ CÁNH (SA)', sub: 'HAI GHẾ: GORBATKO, PHẠM TUÂN'},
  {a: 'vzor', part: 'sa', name: 'KÍNH VZOR', sub: 'ĐỊNH HƯỚNG, KÍNH TIỀM VỌNG'},
  {a: 'chute', part: 'sa', name: 'HỘP DÙ', sub: 'DÙ CHÍNH VÀ DÙ DỰ PHÒNG'},
  {a: 'pao', part: 'pao', name: 'KHOANG MÁY (PAO)', sub: 'KHÔNG TẤM PIN: CHỈ CÓ ẮC QUY'},
  {a: 'ktdu', part: 'pao', name: 'ĐỘNG CƠ KTDU-35', sub: 'MÁY CHÍNH + MÁY DỰ PHÒNG'},
  {a: 'radiator', part: 'pao', name: 'TẤM TẢN NHIỆT', sub: 'GÂN LÀ ỐNG DẪN CHẤT LÀM MÁT'},
  {a: 'kristall', part: 'ro', name: 'LÒ KRISTALL', sub: 'THÍ NGHIỆM HẠ LONG 1–5', views: ['stayKristall']},
  {a: 'post', part: 'ro', name: 'BÀN ĐIỀU KHIỂN CHÍNH', sub: 'Ở ĐẦU TRƯỚC KHOANG LÀM VIỆC', views: ['stayKristall']},
  {a: 'fwdPort', part: 'ro', name: 'CỬA GHÉP TRƯỚC', sub: 'SOYUZ-36 GHÉP Ở ĐÂY'},
  {a: 'odu', part: 'ro', name: 'ĐỘNG CƠ CỦA TRẠM', sub: '2 MÁY · NHIÊN LIỆU TIẾP TỪ PROGRESS'},
  {a: 'bst', part: 'bst', name: 'NẮP KÍNH BST-1M', sub: 'GƯƠNG 1,5 M · MỞ RA PHÍA BỤNG'},
  {a: 'wingTop', part: 'wings', name: 'CÁNH PIN TRÊN NÓC', sub: 'KHÔNG CÓ CÁNH DƯỚI BỤNG'},
  {a: 'wingSide', part: 'wings', name: 'HAI CÁNH HAI BÊN', sub: 'SẢI 17 M · TỰ QUAY THEO MẶT TRỜI'},
  {a: 'sa', name: 'SOYUZ-37 · CỬA SAU', sub: 'TÀU MỚI, ĐỂ LẠI CHO TỔ THƯỜNG TRỰC', views: ['stayOrbit']},
  {a: 's36', name: 'SOYUZ-36 · CỬA TRƯỚC', sub: 'CHUYẾN VỀ CỦA PHẠM TUÂN', views: ['stayOrbit', 'homeAway']},
  {a: 's36', name: 'KHOANG HẠ CÁNH', sub: 'CHỈ KHOANG NÀY VỀ TỚI MẶT ĐẤT', views: ['homeSep'], after: 'sep'},
];
const wp = new V3();
export function makeLabels(st) {
  return (o, focus, view, s) => {
    if (o < 0.02) return [];
    if (GLOBE_VIEWS.has(view)) {
      const pts = GLOBE_LABELS.map((l) => ({l, at: st.projectLL(l.lat, l.lon, 1.004)})).filter((x) => x.at);
      const out = [];
      const stack = (col, side) => {
        let y = 150;
        for (const c of col.sort((a, b) => a.at[1] - b.at[1])) {
          y = Math.max(y, Math.min(700, c.at[1] - 12));
          const x = side > 0 ? Math.max(c.at[0] + 70, 900) : Math.min(c.at[0] - 70 - 230, 560);
          out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w: 230, o});
          y += 40;
        }
      };
      stack(pts.filter((x) => x.l.side > 0), 1);
      stack(pts.filter((x) => x.l.side < 0), -1);
      return out;
    }
    const m = s?.mission ?? {};
    const pts = LBL.filter((l) => (focus ? l.part === focus : (l.views ?? []).includes(view)))
      .filter((l) => !l.after || (m.s ?? 0) >= HOME.sep)
      .map((l) => {
        st.craft.anchors[l.a].getWorldPosition(wp);
        return {l, at: st.project(wp.x, wp.y, wp.z)};
      })
      .filter((x) => x.at && x.at[0] > 330 && x.at[0] < 1290 && x.at[1] > 120 && x.at[1] < 740);
    const Lc = pts.filter((x) => x.at[0] < 800).sort((a, b) => a.at[1] - b.at[1]);
    const Rc = pts.filter((x) => x.at[0] >= 800).sort((a, b) => a.at[1] - b.at[1]);
    const out = [];
    const stack = (col, x, w) => {
      let y = 160;
      for (const c of col) {
        y = Math.max(y, Math.min(680, c.at[1] - 12));
        out.push({name: c.l.name, sub: c.l.sub, at: c.at, label: [x, y], w, o});
        y += 38;
      }
    };
    stack(Lc, 336, 250);
    stack(Rc, 1040, 250);
    return out;
  };
}

// ------------------------------------------------------------ the Earth below (MODEL ground points, FACTS §6)
// the complex's ground point per sequence, moving along its heading at the real ground speed (~7.4 km/s at 350 km),
// and the Sun: night for the docking, day for the week and the return
const GROUND = {
  dock: {lat: 44, lon: 36, h: 58, sun: new V3(0.25, -0.93, 0.27).normalize(), night: true},
  stay: {lat: 26, lon: 54, h: 50, sun: new V3(0.38, 0.74, 0.55).normalize(), night: false},
  home: {lat: 40, lon: 24, h: 52, sun: new V3(0.45, 0.62, 0.64).normalize(), night: false},
};
const gc = (lat, lon, h, km) => {
  const d = km / 6371;
  const a = lat * D2R;
  const b = lon * D2R;
  const hh = h * D2R;
  const la = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(hh));
  const lo = b + Math.atan2(Math.sin(hh) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(la));
  return [la / D2R, lo / D2R];
};
export const GLOBE_SUN = new V3(0.42, 0.3, 0.86).normalize();
/** geometry for a frame: the Sun, the Earth's orientation, night or day; since = seconds into the shot */
export function missionGeom(seq, x, view, since = 0) {
  const G = GROUND[seq];
  const [lat, lon] = gc(G.lat, G.lon, G.h, 7.4 * since);
  return {x, sun: G.sun, worldToBody: bodyAt(lat, lon, G.h), night: G.night};
}

// ------------------------------------------------------------ the craft's state
const WINGS = 28; // MODEL: the arrays' angle to the Sun is not published
/** g: geometry; d: display {T, section, earth, focus, focusK}; view; since (seconds into the shot) */
export function craftState(seq, g, d, view, since = 0) {
  const space = SPACE_VIEWS.has(view);
  const x = g.x;
  const st = {section: d.section, focus: space ? null : d.focus, focusK: d.focusK, spaceK: space ? 1 : 0, geom: g, range: 0, probe: 0.5, lamp: 0, wings: WINGS, bst: 0, away36: 0, sep36: 0, only36: false};
  if (space) {
    st.fillK = 0.4;
    if (seq === 'dock') {
      st.range = x.r;
      st.probe = x.s < 0 ? 1 : 1 - 0.5 * x.latch;
      st.lamp = 1;
      st.nightFill = view === 'dockClose' ? 0.4 : 0.3;
      st.bloomK = 0.4;
      st.glowK = view === 'dockIn' ? 1.0 : 0.35;
      st.glowScale = view === 'dockIn' ? 1 + x.r / 14 : 1;
    } else if (seq === 'stay') {
      if (view === 'stayKristall') st.section = Math.max(st.section ?? 0, smoother((since - 0.3) / 0.9));
      if (GLOBE_VIEWS.has(view)) st.globe = {u: U_VN - 0.16 + 0.3 * Math.min(1, since / 11), sun: GLOBE_SUN};
    } else {
      st.away36 = x.s > 0 ? x.sepD : 0;
      st.sep36 = smoother((x.s - HOME.sep) / 120);
      st.only36 = view === 'homeSep';
      st.probe = 0.5;
    }
  } else {
    if (d.focus === 'wings') st.wings = WINGS + 70 * smoother((since - 0.4) / 2.0) * d.focusK;
    if (d.focus === 'bst') st.bst = smoother((since - 0.5) / 1.2) * d.focusK;
    if (d.focus === 'bo') st.probe = 0.5 + 0.5 * smoother((since - 0.5) / 0.8) * d.focusK;
    if (d.focus === 'bo' || d.focus === 'sa' || d.focus === 'pao') st.explode37 = 0.0;
    if (d.focus === 'sa' || d.focus === 'ro') st.section = Math.max(st.section ?? 0, smoother((since - 0.2) / 0.8) * d.focusK);
  }
  st.shadowExt = space || ['hero', 'wide', 'top', 'under', 'ro', 'wings'].includes(view) ? 20 : 8;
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
      callouts: labels(s.labels, s.focus, s.view, s),
      cursor: s.cursor,
      dark: SPACE_VIEWS.has(s.view),
      fade: s.fade ?? 0,
      caption: s.caption,
    });
  };
}

/** the camera for a frame: {az, el} in radians */
export const resolveCam = (cam) => ({...cam, az: cam.az * D2R, el: cam.el * D2R});

const NO_CURSOR = {x: -99, y: -99, press: false, ring: 0, ringX: 0, ringY: 0};
/** after the capsule reaches the air: the picture fades to black under the landing card */
export const fadeAt = (seq, x) => (seq === 'home' ? Math.min(0.94, Math.max(0, (x.s - HOME.entry) / (HOME.dur - HOME.entry)) * 1.2) : 0);
export function makeFilm() {
  return async ({canvas, capture}) => {
    await installFonts();
    const st = createStage({canvas, dayUrl: DAY_4K});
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
        const x = missionAt(seq, c);
        const [vt0, view] = viewAt(t);
        const since = t - vt0;
        const g = missionGeom(seq, x, view, since);
        const disp = displayAt(t);
        const [focus, fAt] = focusAt(t);
        const [pf] = focusAt(fAt - 0.001);
        const fk = focus ? ss(fAt, fAt + 0.7, t) : 1 - ss(fAt, fAt + 0.7, t);
        const cam = resolveCam(camAt(t, disp.orbit, x));
        st.frame(craftState(seq, g, {T: t, section: easedDisplay('section', t, 0.9), focus: focus || pf, focusK: fk}, view, t - Math.max(vt0, fAt)), cam);
        const lab = easedDisplay('labels', t, 0.5) * ss(vt0 + 1.1, vt0 + 1.7, t);
        frame({mission: x, seq, focus, view, display: disp, labels: lab, cursor: NO_CURSOR, fade: fadeAt(seq, x), caption: captionAt(t)});
        return {};
      },
    };
  };
}

export const run = () => runSim(DEFAULTS, makeFilm());
export {PARTS};
