// The Mir console at 1600 x 900, in Vietnamese (the ISS page's layout): header; 01 the clock, the phase and a diagram per
// sequence (orbit: the orbit plane with the Earth's shadow; build: the node's six ports and who sits on each, by date;
// tour: the Core's floor plan with the walker; crash: Progress M-34's path past Spektr, from above); 02 the readouts and
// a chart (build: the station's mass by year; tour: the diameter along the walk; crash: the cabin pressure); 03 the part
// card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels with leaders; the end card.
import {BETA, BUILD_EVENTS, CORE, CRASH_PATH, EDGES, NIGHT_MIN, orbitAt, P_MMHG, PERIOD, PORTS, pSpektr, pStation, SPEED, ALT, YEAR0, YEAR_END, ZONES} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['core', 'kvant1', 'kvant2', 'kristall', 'spektr', 'priroda', 'visitors'];
export const PART_LABEL = {core: 'KHỐI LÕI', kvant1: 'KVANT-1', kvant2: 'KVANT-2', kristall: 'KRISTALL', spektr: 'SPEKTR', priroda: 'PRIRODA', visitors: 'SOYUZ, PROGRESS'};
export const VIEWS = ['hero', 'front', 'top', 'under'];
export const VIEW_LABEL = {hero: 'TOÀN TRẠM', front: 'PHÍA TRƯỚC', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'vn', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', vn: 'VIỆT NAM', orbit: 'XOAY'};
export const SEQS = ['orbit', 'build', 'tour', 'crash'];
export const SEQ_LABEL = {orbit: 'QUỸ ĐẠO', build: 'LẮP GHÉP', tour: 'BÊN TRONG', crash: 'VA CHẠM 1997'};
export const RANGES = {orbit: [-PERIOD / 2, PERIOD / 2], build: [YEAR0, YEAR_END], tour: [0, 1], crash: [-95, 3000]};
export const setTourLen = (len) => (RANGES.tour = [0, len]);
const vnN = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});

export const CARD = {
  all: {t: 'Trạm vũ trụ Mir', d: 'Trạm đầu tiên được ghép từng mô-đun trên quỹ đạo: khối lõi phóng năm 1986, mô-đun thứ bảy năm 1996. 130 tấn, có người ở liên tục gần 10 năm, đón 104 người từ 12 nước, rồi được đẩy rơi xuống Nam Thái Bình Dương ngày 23/3/2001.', s: [['130 tấn', 'KHỐI LƯỢNG'], ['15 năm', 'TRÊN QUỸ ĐẠO'], ['104', 'NGƯỜI ĐẾN']]},
  core: {t: 'Khối lõi', d: 'Phóng ngày 19/2/1986: phần nhỏ phía trước để điều khiển (bàn "Pluton", trạm lái tay TORU), phần lớn phía sau để sống: bàn ăn, hai cabin ngủ, nhà vệ sinh, máy chạy bộ, xe đạp tập. Phía trước là quả cầu 5 cửa ghép.', s: [['13,13 m', 'DÀI'], ['90 m³', 'KÍN KHÍ'], ['14', 'CỬA SỔ']]},
  kvant1: {t: 'Kvant-1', d: 'Mô-đun thiên văn tia X, ghép vào đuôi khối lõi tháng 4/1987 sau một lần trượt qua cách 10 m và một túi rác kẹt ở cửa. Có 6 con quay giữ hướng trạm; tàu Soyuz và Progress ghép vào đuôi của nó. Giàn Sofora 14,5 m được lắp ngoài trời năm 1991.', s: [['5,8 m', 'DÀI'], ['11 tấn', 'KHỐI LƯỢNG'], ['6', 'CON QUAY']]},
  kvant2: {t: 'Kvant-2', d: 'Đến tháng 12/1989: có cửa ra ngoài không gian rộng 1 m, buồng tắm, máy lọc nước tiểu thành nước, và chiếc "ghế bay" Ikar mà Serebrov lái ra xa 33 m năm 1990.', s: [['13,7 m', 'DÀI'], ['19,6 tấn', 'KHỐI LƯỢNG'], ['1 m', 'CỬA RA NGOÀI']]},
  kristall: {t: 'Kristall', d: 'Đến tháng 6/1990 với các lò nung vật liệu và hai cửa ghép APAS. Cánh tay Lyappa của nó xoay 5 lần, 4 lần trong năm 1995; tàu con thoi Atlantis ghép vào đây ngày 29/6/1995. Từ 11/1995 mang thêm mô-đun ghép nối cho tàu con thoi.', s: [['11,9 m', 'DÀI'], ['5', 'LẦN DỜI CHỖ'], ['29/6/1995', 'ATLANTIS GHÉP']]},
  spektr: {t: 'Spektr', d: 'Đến tháng 6/1995 với 4 cánh pin (khoảng một nửa điện của trạm) và hơn 750 kg thiết bị y sinh của Mỹ. Ngày 25/6/1997 tàu Progress M-34 đâm vào cánh pin, tấm tản nhiệt và vỏ; mô-đun bị đóng kín từ đó.', s: [['14,4 m', 'DÀI'], ['4', 'CÁNH PIN'], ['25/6/1997', 'BỊ ĐÂM']]},
  priroda: {t: 'Priroda', d: 'Mô-đun cuối cùng, tháng 4/1996: thiết bị quan sát Trái Đất của 12 nước, radar Travers, máy đo ozone. Không có cánh pin: bay tới trạm bằng 168 bình ắc quy.', s: [['12 m', 'DÀI'], ['19,7 tấn', 'KHỐI LƯỢNG'], ['12', 'NƯỚC GÓP MÁY']]},
  visitors: {t: 'Soyuz và Progress', d: 'Tàu Soyuz chở 3 người và là "xuồng cứu sinh" luôn đậu sẵn; tàu hàng Progress mang thức ăn, nước, nhiên liệu và đẩy trạm lên cao. 64 chiếc Progress và 30 chuyến Soyuz có người đã ghé Mir.', s: [['64', 'PROGRESS'], ['30', 'SOYUZ CÓ NGƯỜI'], ['9', 'TÀU CON THOI']]},
};

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;inset:0;pointer-events:none}
.mo{font-family:'JetBrains Mono',ui-monospace,monospace}
.cp{position:absolute;background:${C.panel};border:1px solid ${C.line};border-radius:6px;box-shadow:0 2px 10px rgba(40,60,80,.07)}
.ph{position:absolute;display:flex;align-items:center;gap:9px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1.6px}
.ph i{display:block;width:3px;height:13px;background:${C.or}}
.pn{position:absolute;font:500 9.5px 'JetBrains Mono',monospace;color:${C.mute};letter-spacing:1px}
.sm{font:600 9px 'JetBrains Mono',monospace;letter-spacing:1.3px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.bt{position:absolute;height:21px;padding:0 6px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fff;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink}}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};margin-top:2px}
.dark .call b{color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.dark .call span{color:#c9d0d6;text-shadow:0 1px 3px rgba(0,0,0,.85)}
.call.bg{background:rgba(250,251,252,.9);padding:3px 7px 4px;border-radius:3px}
.call.isl b{color:#fff}
.call.isl b i{background:#fff}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}
.hdr{position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(180deg,rgba(231,234,236,.97) 0,rgba(231,234,236,.9) 62%,rgba(231,234,236,0) 100%)}
.film .ctl{display:none!important}
.cap{position:absolute;left:330px;width:940px;top:712px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
const T8 = (x, y, s, fill = C.mute, size = 6.8, anchor = 'start') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono" text-anchor="${anchor}">${s}</text>`;
const mmss = (min) => {
  const a = Math.max(0, Math.round(min * 60));
  return `${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
};

const hms = (s) => {
  const a = Math.abs(Math.round(s));
  return `${s < 0 ? '−' : '+'}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`;
};
// which module sits on which port at year y (PORTS steps: arrive / swing / unswing / dock)
const PORT_OF = {'Kvant-1': 'KVANT-1', 'Kvant-2': 'KVANT-2', Kristall: 'KRISTALL', Spektr: 'SPEKTR', Priroda: 'PRIRODA'};
export function portsAt(y) {
  const out = {};
  for (const [m, plan] of Object.entries(PORTS)) {
    let st = null;
    for (const e of plan.steps) if (y >= e.t0) st = e;
    if (!st) continue;
    const moving = st.t1 > st.t0 && y < st.t1;
    let port;
    let to;
    if (st.kind === 'swing') {
      port = moving ? 'ax' : st.to;
      to = st.to;
    } else if (st.kind === 'unswing') {
      port = moving ? st.from : 'ax';
      to = 'ax';
    } else {
      port = st.port;
      to = st.port;
    }
    out[port] = {name: PORT_OF[m], moving, kind: st.kind, to};
  }
  return out;
}
// Lyappa swings done by year y (8 in all [FACTS §2])
function lyappaCount(y) {
  let n = 0;
  for (const plan of Object.values(PORTS)) for (const e of plan.steps) if ((e.kind === 'swing' || e.kind === 'unswing') && y >= e.t1) n++;
  return n;
}

export function createConsole(app, opts = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  if (opts.film) ui.classList.add('film');
  let CTL = false;
  const add = (h) => {
    const n = el(h);
    if (CTL) n.classList.add('ctl');
    ui.appendChild(n);
    return n;
  };
  const panel = (x, y, w, h, title, n) => {
    add(`<div class="cp" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="ph" style="left:${x + 14}px;top:${y + 13}px"><i></i>${title}</div>`);
    add(`<div class="pn" style="right:${1600 - x - w + 14}px;top:${y + 15}px">${n}</div>`);
  };

  // ------------------------------------------------------------ header
  const hdr = add(`<div class="hdr"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:12px;top:18px" width="64" height="54" viewBox="0 0 64 54"><rect x="4" y="24" width="34" height="7" rx="2" fill="#fff"/><circle cx="41" cy="27.5" r="5" fill="#fff"/><rect x="38" y="3" width="7" height="19" rx="2" fill="#fff"/><rect x="38" y="33" width="7" height="19" rx="2" fill="#fff"/><rect x="46" y="24" width="16" height="7" rx="2" fill="#fff"/><rect x="14" y="8" width="3" height="16" fill="#fff"/><rect x="14" y="31" width="3" height="16" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">MIR</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Trạm vũ trụ Mir <span style="color:${C.or};font-weight:400">/</span> МИР</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · NGA · 1986–2001 · 7 MÔ-ĐUN GHÉP TRÊN QUỸ ĐẠO · 104 NGƯỜI TỪ 12 NƯỚC</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1392px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">15</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">NĂM TRÊN<br>QUỸ ĐẠO<br>1986–2001</div>`);

  // ------------------------------------------------------------ 01
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px" width="254" height="190"></svg>`);

  // ------------------------------------------------------------ 02
  panel(28, 444, 282, 296, 'SỐ ĐO', '02');
  const tag02 = add(`<div class="sm" style="position:absolute;left:104px;top:458px"></div>`);
  const bars = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 482 + i * 25;
    const n = add(`<div class="sm" style="position:absolute;left:42px;top:${y}px"></div>`);
    add(`<div style="position:absolute;left:146px;top:${y + 4}px;width:66px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:146px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700;white-space:nowrap"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px;font-size:7.8px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.2px;line-height:1.46;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:14px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:8px;letter-spacing:.8px"></div>`);
    return {v, n};
  });

  // ------------------------------------------------------------ 04-07 buttons
  const btn = {};
  CTL = true;
  panel(1313, 346, 258, 78, 'CHUỖI', '04');
  add(`<div style="position:absolute;left:1327px;top:381px;width:230px;height:30px;border-radius:5px;background:#e9edf0"></div>`);
  {
    const ws = SEQS.map((k) => SEQ_LABEL[k].length * 5.4 + 8);
    const tot = ws.reduce((a, b) => a + b, 0);
    let x = 1329;
    SEQS.forEach((k, i) => {
      const w = (ws[i] / tot) * 226;
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:8.2px;letter-spacing:.3px">${SEQ_LABEL[k]}</div>`);
      x += w;
    });
  }
  const btnRow = (keys, labels, x0, y, wmax = 232) => {
    let x = x0;
    let yy = y;
    for (const k of keys) {
      const w = Math.round(labels[k].length * 7.0 + 18);
      if (x + w > x0 + wmax) {
        x = x0;
        yy += 30;
      }
      btn[k] = add(`<div class="bt" style="left:${x}px;top:${yy}px;width:${w}px;height:23px">${labels[k]}</div>`);
      x += w + 6;
    }
  };
  panel(1313, 436, 258, 136, 'XEM TỪNG PHẦN', '05');
  btnRow(PARTS, PART_LABEL, 1327, 472);
  panel(1313, 584, 258, 106, 'GÓC NHÌN', '06');
  btnRow(VIEWS, VIEW_LABEL, 1327, 620);
  panel(1313, 702, 258, 106, 'HIỂN THỊ', '07');
  btnRow(DISPLAY, DISPLAY_LABEL, 1327, 738);
  CTL = false;

  // ------------------------------------------------------------ 08 timeline
  panel(392, 752, 860, 108, 'DÒNG THỜI GIAN', '08');
  CTL = true;
  btn.play = add(`<div class="bt" style="left:407px;top:795px;width:44px;height:44px;border-radius:50%;border:none;background:${C.or};color:#fff;font-size:15px"></div>`);
  CTL = false;
  const TL = {x: 470, w: 630};
  add(`<div style="position:absolute;left:${TL.x}px;top:820px;width:${TL.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  const tlFill = add(`<div style="position:absolute;left:${TL.x}px;top:820px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const ticks = add(`<div style="position:absolute;inset:0"></div>`);
  const tlKnob = add(`<div style="position:absolute;top:814px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box;z-index:2"></div>`);
  const tlTime = add(`<div class="mo" style="position:absolute;left:468px;top:840px;font-size:9.6px;color:${C.mute};letter-spacing:.8px"></div>`);
  CTL = true;
  add(`<div class="sm" style="position:absolute;left:1120px;top:790px">TỐC ĐỘ</div>`);
  const SP = {x: 1122, w: 80};
  add(`<div style="position:absolute;left:${SP.x}px;top:823px;width:${SP.w}px;height:3px;background:#e6eaee;border-radius:2px"></div>`);
  const spFill = add(`<div style="position:absolute;left:${SP.x}px;top:823px;height:3px;background:${C.or};border-radius:2px"></div>`);
  const spKnob = add(`<div style="position:absolute;top:817px;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:2px solid ${C.or};box-sizing:border-box"></div>`);
  const spVal = add(`<div class="mo" style="position:absolute;left:1208px;top:818px;font-size:10px;font-weight:700"></div>`);
  CTL = false;

  const foot = add(`<div style="position:absolute;left:0;top:868px;width:1600px;height:32px;background:rgba(231,234,236,.92)"></div>`);
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.1px;font-size:8.2px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA MIR HARDWARE HERITAGE, MIR MISSION CHRONICLE, GCTC, RUSSIANSPACEWEB · TRÁI ĐẤT: NASA BLUE MARBLE · LẦN BAY QUA VIỆT NAM, ĐƯỜNG BAY PROGRESS: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the caption, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
  const cap = add(`<div class="cap"></div>`);
  const ring = add(`<div class="ring"></div>`);
  const cur = add(`<div class="cur"><svg width="22" height="22" viewBox="0 0 34 34"><path d="M4 3 L30 13.5 L17.5 17.5 L13.5 30 Z" fill="#111" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/></svg></div>`);
  const centre = (n) => {
    const r = n.getBoundingClientRect();
    const a = app.getBoundingClientRect();
    const k = a.width / 1600 || 1;
    return [(r.left - a.left + r.width / 2) / k, (r.top - a.top + r.height / 2) / k];
  };
  const spots = Object.fromEntries(Object.entries(btn).map(([k, n]) => [k, centre(n)]));
  const pointer = (c) => {
    cur.style.display = c.x < 0 ? 'none' : 'block';
    cur.style.transform = `translate(${(c.x - 3).toFixed(2)}px, ${(c.y - 2).toFixed(2)}px) scale(${c.press ? 0.88 : 1})`;
    ring.style.left = `${c.ringX}px`;
    ring.style.top = `${c.ringY}px`;
    ring.style.opacity = String(c.ring * 0.85);
    ring.style.transform = `scale(${(0.35 + 0.9 * (1 - c.ring)).toFixed(3)})`;
  };


  // ------------------------------------------------------------ the end card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:336px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">19/2/1986 – 23/3/2001 · 86.331 VÒNG QUANH TRÁI ĐẤT</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Mir: 7 mô-đun, 15 năm, 104 người</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">CÓ NGƯỜI Ở LIÊN TỤC 3.644 NGÀY · KỶ LỤC 437 NGÀY CỦA VALERI POLYAKOV</div>
    <div class="mo" style="font-size:10px;letter-spacing:2px;margin-top:22px;color:#8f99a3">RƠI XUỐNG NAM THÁI BÌNH DƯƠNG · 23/3/2001 ≈ 06:00 UTC</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // orbit: the orbit plane seen from the side, the Sun to the left, the Earth's shadow to the right
  const OD = {cx: 100, cy: 74, rE: 34, rO: 58};
  let orbitBase = `<rect x="${OD.cx}" y="${OD.cy - OD.rE}" width="${254 - OD.cx}" height="${2 * OD.rE}" fill="${C.ink}" opacity=".08"/>`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${OD.rO}" fill="none" stroke="${C.faint}" stroke-dasharray="3 3"/>`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${OD.rE}" fill="#d7e3ee" stroke="${C.mute}" stroke-width=".8"/>`;
  orbitBase += `<path d="M${OD.cx} ${OD.cy - OD.rE} A${OD.rE} ${OD.rE} 0 0 1 ${OD.cx} ${OD.cy + OD.rE} Z" fill="${C.ink}" opacity=".35"/>`;
  orbitBase += `<circle cx="10" cy="${OD.cy}" r="7" fill="${C.gold}"/>` + T8(0, OD.cy + 20, 'MẶT TRỜI', C.mute, 6.2);
  orbitBase += T8(252, OD.cy + 3, 'BÓNG TỐI', C.mute, 6.4, 'end');
  orbitBase += T8(0, 158, `1 VÒNG ≈ ${vnN(PERIOD, 1)} PHÚT Ở ${vnN(ALT / 1000, 0)} KM · ≈ 15,6 VÒNG MỖI NGÀY`);
  orbitBase += T8(0, 170, `ĐÊM ≈ ${vnN(NIGHT_MIN, 0)} PHÚT MỖI VÒNG · GÓC BETA ≈ ${vnN(Math.abs(BETA), 0)}° (MÔ HÌNH)`);
  orbitBase += T8(0, 182, 'KHÔNG ĐÚNG TỈ LỆ: QUỸ ĐẠO THẬT CHỈ CAO ≈ 390 KM');
  const orbitNow = (x) => {
    const phi = Math.atan2(-x.sun[0], x.sun[1]);
    const ang = Math.PI - phi;
    const px = OD.cx + OD.rO * Math.cos(ang);
    const py = OD.cy - OD.rO * Math.sin(ang);
    const col = x.night ? '#fff' : C.or;
    return orbitBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5" fill="${x.night ? C.ink : C.or}" stroke="#fff" stroke-width="1.5"/>` + T8((px + 8).toFixed(1), (py - 6).toFixed(1), 'MIR', x.night ? C.ink : col, 7.2);
  };
  // build: the node's ports schematically (forward to the right, the Core and Kvant-1 to the left, ±Z as diagonals)
  const NODE = [150, 70];
  const ARM = {ax: [1, 0, 48], '+Y': [0, -1, 50], '-Y': [0, 1, 50], '+Z': [0.72, -0.7, 44], '-Z': [-0.72, 0.7, 44]};
  const PNAME = {ax: 'TRƯỚC', '+Y': '+Y', '-Y': '−Y', '+Z': '+Z', '-Z': '−Z'};
  const armEnd = (p, k = 1) => [NODE[0] + ARM[p][0] * ARM[p][2] * k, NODE[1] + ARM[p][1] * ARM[p][2] * k];
  const buildDia = (x) => {
    const P = portsAt(x.year);
    let h = '';
    h += `<rect x="${NODE[0] - 96}" y="${NODE[1] - 7}" width="86" height="14" rx="3" fill="#fff" stroke="${C.ink}" stroke-width=".9"/>` + T8(NODE[0] - 53, NODE[1] + 3, 'KHỐI LÕI', C.ink, 6.4, 'middle');
    const k1 = P.aft;
    h += `<rect x="${NODE[0] - 136}" y="${NODE[1] - 8}" width="38" height="16" rx="3" fill="${k1 && !k1.moving ? '#fde4d9' : 'none'}" stroke="${k1 ? C.or : C.faint}" stroke-width=".9" ${k1 && !k1.moving ? '' : 'stroke-dasharray="3 2"'}/>` + T8(NODE[0] - 117, NODE[1] + 21, k1 ? 'KVANT-1' : 'ĐUÔI', k1 ? C.ink : C.mute, 6.2, 'middle');
    h += `<circle cx="${NODE[0]}" cy="${NODE[1]}" r="7" fill="#fff" stroke="${C.ink}" stroke-width=".9"/>`;
    for (const port of Object.keys(ARM)) {
      const o = P[port];
      const [dx, dy] = ARM[port];
      const [x1, y1] = [NODE[0] + dx * 9, NODE[1] + dy * 9];
      const [x2, y2] = armEnd(port);
      const on = !!o;
      const col = on ? (o.moving ? C.or : C.ink) : C.faint;
      h += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${col}" stroke-width="${on ? 7 : 1}" stroke-linecap="round" opacity="${on ? (o.moving ? 0.55 : 0.85) : 1}" ${on ? '' : 'stroke-dasharray="2 2"'}/>`;
      let lx = x2 + dx * 6;
      let ly = y2 + dy * 8 + 3;
      let anchor = dx > 0.3 ? 'start' : dx < -0.3 ? 'end' : 'middle';
      if (port === 'ax') {
        lx = x2 - 4;
        ly = y2 - 8;
        anchor = 'middle';
      }
      h += T8(lx.toFixed(1), ly.toFixed(1), on ? o.name : PNAME[port], on ? (o.moving ? C.or : C.ink) : C.mute, on ? 6.8 : 6, anchor);
      if (on && o.moving && o.to !== port && ARM[o.to]) {
        const [tx, ty] = armEnd(o.to, 0.85);
        const [mx, my] = [NODE[0] + (dx + ARM[o.to][0]) * 34, NODE[1] + (dy + ARM[o.to][1]) * 34];
        h += `<path d="M${x2.toFixed(1)} ${y2.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}" fill="none" stroke="${C.or}" stroke-width="1.1" stroke-dasharray="3 2"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="2.4" fill="${C.or}"/>`;
      }
    }
    h += T8(0, 158, 'NÚT GHÉP 5 CỬA (SƠ ĐỒ, ±Z VẼ XIÊN): MÔ-ĐUN MỚI');
    h += T8(0, 170, 'GHÉP CỬA TRƯỚC, RỒI CÁNH TAY LYAPPA XOAY NÓ 90°');
    h += T8(0, 182, 'SANG MỘT CỬA BÊN TRONG KHOẢNG 1 GIỜ');
    return h;
  };
  // tour: the Core's plan with the ceiling cut away (aft left, the node right), the walker's dot
  const PL = {x0: -0.4, x1: 13.6};
  const pk = 254 / (PL.x1 - PL.x0);
  const qx = (x) => (x - PL.x0) * pk;
  const qy = (y) => 62 - y * pk;
  const planBase = (() => {
    let h = '';
    const prof = [[0.35, 0.7], [0.6, 1.0], [2.62, 1.0], [2.62, 2.075], [5.3, 2.075], [6.5, 1.45], [10.29, 1.45], [10.4, 0.95], [10.9, 1.1], [11.68, 1.15], [12.5, 1.1], [13.13, 0.6]];
    const top = prof.map(([x, r]) => `${qx(x).toFixed(1)},${qy(r).toFixed(1)}`).join(' ');
    const bot = [...prof].reverse().map(([x, r]) => `${qx(x).toFixed(1)},${qy(-r).toFixed(1)}`).join(' ');
    h += `<polygon points="${top} ${bot}" fill="#fff" stroke="${C.mute}" stroke-width=".8"/>`;
    h += `<rect x="${qx(2.62).toFixed(1)}" y="${qy(1.7).toFixed(1)}" width="${(3.88 * pk).toFixed(1)}" height="${(3.4 * pk).toFixed(1)}" fill="#f2dc98" opacity=".55"/>`;
    h += `<rect x="${qx(6.5).toFixed(1)}" y="${qy(1.1).toFixed(1)}" width="${(3.79 * pk).toFixed(1)}" height="${(2.2 * pk).toFixed(1)}" fill="#c7dcb8" opacity=".65"/>`;
    for (const [x, y, nm] of [[3.2, 2.5, 'CABIN'], [4.7, -2.75, 'BÀN ĂN'], [5.9, 2.25, 'XE ĐẠP'], [8.6, -1.85, 'BÀN ĐIỀU KHIỂN'], [11.68, 1.6, 'NÚT'], [1.3, -1.55, 'HẦM SAU']]) h += T8(qx(x).toFixed(1), (qy(y) + 3).toFixed(1), nm, C.mute, 6, 'middle');
    h += T8(0, 158, 'NHÌN TỪ TRẦN XUỐNG · ĐẦU TRẠM BÊN PHẢI');
    h += T8(0, 170, 'VÀNG: KHU SINH HOẠT · XANH: KHU ĐIỀU KHIỂN');
    h += T8(0, 182, 'VỊ TRÍ ĐỒ ĐẠC: ƯỚC TÍNH TỪ ẢNH VÀ MÔ TẢ CỦA NASA');
    return h;
  })();
  const planNow = (pos, dir) => {
    const x = qx(pos[0]);
    const y = qy(pos[1]);
    const n = Math.hypot(dir[0], dir[1]) || 1;
    return planBase + `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + (dir[0] / n) * 12).toFixed(1)}" y2="${(y - (dir[1] / n) * 12).toFixed(1)}" stroke="${C.or}" stroke-width="1.6"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${C.or}" stroke="#fff" stroke-width="1.2"/>`;
  };
  // crash: the station seen from ahead (zenith up, Spektr to the left), Progress M-34 falling onto Spektr's upper array
  const CK = 3.9;
  const fx = (z) => 132 + z * CK;
  const fy = (y) => 84 - y * CK;
  const box = (z0, z1, y0, y1, fill, stroke) => `<rect x="${fx(Math.min(z0, z1)).toFixed(1)}" y="${fy(Math.max(y0, y1)).toFixed(1)}" width="${(Math.abs(z1 - z0) * CK).toFixed(1)}" height="${(Math.abs(y1 - y0) * CK).toFixed(1)}" rx="2" fill="${fill}" stroke="${stroke}" stroke-width=".8"/>`;
  const crashBase = (() => {
    let h = '';
    h += box(1.1, 13.7, -2.2, 2.2, '#fff', C.mute) + T8(fx(7.4), fy(-2.2) + 9, 'KVANT-2', C.mute, 6, 'middle');
    h += box(-2.2, 2.2, 1.1, 13, '#fff', C.mute) + T8(fx(2.6), fy(12), 'PRIRODA', C.mute, 6);
    h += box(-2.2, 2.2, -1.1, -13.8, '#fff', C.mute) + T8(fx(2.6), fy(-12), 'KRISTALL', C.mute, 6);
    h += box(-1.1, -20, -2.2, 2.2, '#fde4d9', C.or) + T8(fx(-14), fy(-2.2) + 9, 'SPEKTR', C.or, 6.6, 'middle');
    h += `<circle cx="${fx(0)}" cy="${fy(0)}" r="${(2.1 * CK).toFixed(1)}" fill="#fff" stroke="${C.ink}" stroke-width=".9"/>`;
    // Spektr's upper array (hit) and the lower one
    h += `<rect x="${(fx(-8.05) - 2.2).toFixed(1)}" y="${fy(12.6).toFixed(1)}" width="4.4" height="${((12.6 - 2.2) * CK).toFixed(1)}" fill="#2f4f7a" opacity=".85"/>`;
    h += `<rect x="${(fx(-8.05) - 2.2).toFixed(1)}" y="${fy(-2.2).toFixed(1)}" width="4.4" height="${((12.6 - 2.2) * CK).toFixed(1)}" fill="#2f4f7a" opacity=".45"/>`;
    const pts = CRASH_PATH.slice(0, 6).map(([, p]) => `${fx(p[2]).toFixed(1)},${fy(p[1]).toFixed(1)}`).join(' ');
    h += `<polyline points="${pts}" fill="none" stroke="${C.ink}" stroke-width=".8" stroke-dasharray="3 2"/>`;
    h += T8(0, 158, 'NHÌN TỪ PHÍA TRƯỚC TRẠM · ĐƯỜNG BAY PROGRESS: MÔ HÌNH');
    h += T8(0, 170, 'TÀU HÀNG ≈ 7 TẤN, TỐC ĐỘ VA CHẠM ≈ 3 M/S (ƯỚC TÍNH)');
    h += T8(0, 182, 'ĐÂM CÁNH PIN, BỘ TẢN NHIỆT, RỒI THÂN SPEKTR');
    return h;
  })();
  const pathPos = (s) => {
    const P = CRASH_PATH;
    if (s <= P[0][0]) return P[0][1];
    for (let i = 0; i < P.length - 1; i++) {
      const [a, pa] = P[i];
      const [b, pb] = P[i + 1];
      if (s <= b) {
        const k = (s - a) / (b - a);
        return pa.map((v, j) => v + (pb[j] - v) * k);
      }
    }
    return P[P.length - 1][1];
  };
  const crashNow = (x) => {
    const p = pathPos(x.s);
    const X = fx(p[2]);
    const Y = fy(p[1]);
    const hit = x.s >= 0;
    let h = crashBase;
    if (X < -4 || X > 258 || Y < -4 || Y > 146) return h;
    if (hit) h += `<circle cx="${fx(-8.05).toFixed(1)}" cy="${fy(9.3).toFixed(1)}" r="6" fill="none" stroke="${C.red}" stroke-width="1.2"/>`;
    return h + `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="4.2" fill="${hit ? C.red : C.or}" stroke="#fff" stroke-width="1.4"/>` + T8((X + 7).toFixed(1), (Y - 6).toFixed(1), 'PROGRESS M-34', hit ? C.red : C.or, 6.6);
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt, fill = false, N = 200, f2 = null) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, (py(v) + 3).toFixed(1), fmt(v), C.mute, 7.2);
    xTicks.forEach(([s, t], i) => {
      const anchor = i === 0 ? 'start' : i === xTicks.length - 1 ? 'end' : 'middle';
      b += T8(px(s).toFixed(1), PC.y0 + 12, t, C.mute, 7.2, anchor);
    });
    const line = (g) => {
      let d = '';
      for (let i = 0; i <= N; i++) {
        const s = R[0] + ((R[1] - R[0]) * i) / N;
        d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(g(s)).toFixed(1)}`;
      }
      return d;
    };
    const d = line(f);
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    if (f2) b += `<path d="${line(f2)}" fill="none" stroke="${C.red}" stroke-width="1.1" stroke-dasharray="3 2"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  let CH = null;
  let ZAT = {aft: 0, wardroom: 2, post: 6, node: 9.7};
  let LEN = 11.6;
  const massAt = (y) => {
    let m = BUILD_EVENTS[0][4];
    for (const e of BUILD_EVENTS) if (y >= e[0]) m = e[4];
    return m;
  };
  const zoneOf = (s) => {
    let best = ZONES[0];
    let at = -1;
    for (const z of ZONES) if (s >= (ZAT[z.k] ?? 0) - 0.01 && (ZAT[z.k] ?? 0) > at) {
      best = z;
      at = ZAT[z.k] ?? 0;
    }
    return best;
  };
  const charts = () => {
    if (CH) return CH;
    const P2 = PERIOD / 2;
    CH = {
      orbit: chartOf([-P2, P2], (c) => (orbitAt(c).night ? 0 : 1), 1.25, [1], [[-P2, '−46 PH'], [0, 'QUA VN'], [P2, '+46 PH']], () => 'NGÀY', true),
      build: chartOf(RANGES.build, massAt, 130, [50, 100], [[YEAR0, '1986'], [1990, '1990'], [1995, '1995'], [YEAR_END, '1996']], (v) => `${v}`, true, 400),
      tour: chartOf([0, LEN], (s) => zoneOf(s).d, 5, [2, 4], [[0, 'SAU'], [ZAT.post, 'ĐIỀU KHIỂN'], [LEN, 'NÚT']], (v) => `${v}`, true, 300),
      crash: chartOf(RANGES.crash, pStation, 800, [400, 750], [[0, '09:18'], [1200, '09:38'], [RANGES.crash[1], '+50 PH']], (v) => `${v}`, false, 300, pSpektr),
    };
    return CH;
  };
  const CHT = {orbit: 'NGÀY / ĐÊM TRÊN MỘT VÒNG', build: 'KHỐI LƯỢNG CÁC MÔ-ĐUN · TẤN', tour: 'ĐƯỜNG KÍNH KHỐI LÕI DỌC ĐƯỜNG ĐI · M', crash: 'ÁP SUẤT · MM HG · ĐỎ: SPEKTR (MÔ HÌNH)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${(x - 0.5).toFixed(1)}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x.toFixed(1)}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px;white-space:nowrap">${n}</div>`;
    });
    return h;
  };
  let TICKS = null;
  const ticksFor = (seq) => {
    if (!TICKS) {
      const P2 = PERIOD / 2;
      const B = BUILD_EVENTS;
      TICKS = {
        orbit: tickSet([[-P2, '½ VÒNG TRƯỚC'], [EDGES.rise, 'BÌNH MINH'], [0, 'QUA VIỆT NAM'], [EDGES.set, 'HOÀNG HÔN'], [P2, '½ VÒNG SAU']].filter((e) => e[0] !== null), RANGES.orbit),
        build: tickSet([[B[0][0], 'KHỐI LÕI 1986'], [B[1][0], 'KVANT-1'], [B[2][0], 'KVANT-2'], [B[3][0], 'KRISTALL'], [B[5][0], 'SPEKTR'], [B[8][0], 'GHÉP NỐI'], [B[9][0], 'PRIRODA']], RANGES.build),
        tour: tickSet(ZONES.map((z) => [ZAT[z.k] ?? 0, z.name]).sort((a, b) => a[0] - b[0]), RANGES.tour),
        crash: tickSet([[-95, '−1:35'], [0, 'VA CHẠM ≈ 09:18'], [600, 'SPEKTR 480 MM'], [1200, 'ĐÓNG CỬA 09:38'], [3000, '+50 PHÚT']], RANGES.crash),
      };
    }
    return TICKS[seq];
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const TLTXT = {
    orbit: `20/02/1998 · MỘT VÒNG ${vnN(PERIOD, 1)} PHÚT · ĐÊM ≈ ${vnN(NIGHT_MIN, 0)} PHÚT · LẦN BAY QUA VIỆT NAM: MINH HỌA`,
    build: '19/02/1986 → 27/04/1996 · CHẬM LẠI Ở MỖI LẦN GHÉP VÀ MỖI LẦN CÁNH TAY LYAPPA XOAY',
    tour: 'TỪ HẦM SAU (SANG KVANT-1) TỚI NÚT GHÉP · MÀU SÀN, TƯỜNG THEO NASA · ĐỒ ĐẠC: ƯỚC TÍNH',
    crash: '25/06/1997 · GIÂY TỪ LÚC VA CHẠM · ÁP SUẤT: ĐIỂM ĐO CỦA NASA, ĐƯỜNG NỐI LÀ MÔ HÌNH',
  };

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    xOf,
    tOfX,
    /** the walk's length and where each zone starts (from the builder's path) */
    setTour(len, zat) {
      LEN = len;
      ZAT = zat;
      setTourLen(len);
      CH = null;
      TICKS = null;
      tickMode = '';
    },
    update(s) {
      const x = s.mission;
      const seq = s.seq;
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      const fd = s.fade ?? 0;
      fadeEl.style.opacity = String(fd);
      card.style.opacity = String(Math.max(0, Math.min(1, (fd - 0.4) / 0.5)));
      phase.textContent = x.phase;
      const CHs = charts();
      const chartMark = (v, sx) => {
        const c = CHs[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let rows;
      let mark;
      if (seq === 'orbit') {
        date.textContent = x.date;
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI`;
        dia.innerHTML = orbitNow(x);
        tag02.innerHTML = `QUỸ ĐẠO<span class="tag">51,6° · ${vnN(ALT / 1000, 0)} KM</span>`;
        rows = [
          ['ĐỘ CAO', 0.85, `≈ ${vnN(ALT / 1000, 0)} km`],
          ['TỐC ĐỘ', SPEED / 8, `${vnN(SPEED, 2)} km/s`],
          [`TỚI ${x.next}`, Math.min(1, x.to / 60), mmss(x.to)],
          ['TỚI HOÀNG SA', 1 - Math.min(1, x.dHS / 4000), `${vnN(x.dHS, 0)} km`],
          ['MÔ-ĐUN', 1, '7 + 2 TÀU'],
          ['KHỐI LƯỢNG', 1, '≈ 130 tấn'],
        ];
        mark = chartMark(x.night ? 0 : 1, x.s);
      } else if (seq === 'build') {
        date.textContent = x.date;
        clock.textContent = `NGÀY THỨ ${vnN(Math.max(0, x.days), 0)} TRÊN QUỸ ĐẠO`;
        dia.innerHTML = buildDia(x);
        tag02.innerHTML = 'LẮP GHÉP<span class="tag">1986–1996</span>';
        const ly = lyappaCount(x.year);
        rows = [
          ['MÔ-ĐUN', x.mods / 7, `${x.mods} / 7`],
          ['KHỐI LƯỢNG', x.mass / 130, `≈ ${vnN(x.mass, 0)} tấn`],
          ['THỂ TÍCH KÍN', x.vol / 400, `≈ ${vnN(x.vol, 0)} m³`],
          ['LYAPPA ĐÃ XOAY', ly / 8, `${ly} LẦN`],
          ['NĂM', (x.year - 1986) / 10.4, `${Math.floor(x.year)}`],
          ['TÀU GHÉ THĂM', 0, 'ẨN ĐI'],
        ];
        mark = chartMark(x.mass, x.year);
      } else if (seq === 'tour') {
        const z = x.z;
        date.textContent = 'KHỐI LÕI';
        clock.textContent = z.name;
        dia.innerHTML = planNow(s.camPos ?? [0, 0, 0], s.camDir ?? [1, 0, 0]);
        tag02.innerHTML = `TRONG TRẠM<span class="tag">≈ ${P_MMHG} MM HG</span>`;
        rows = [
          ['ĐÃ ĐI', x.s / LEN, `${vnN(x.s, 1)} m`],
          ['ĐƯỜNG KÍNH', z.d / 4.6, `${vnN(z.d, 2)} m`],
          ['DÀI KHỐI LÕI', 1, `${vnN(CORE.L, 2)} m`],
          ['THỂ TÍCH KÍN', CORE.vol / 100, `${CORE.vol} m³`],
          ['CỬA SỔ', 1, `${CORE.windows}`],
          ['ÁP SUẤT', P_MMHG / 800, `${P_MMHG} mm Hg`],
        ];
        mark = chartMark(z.d, x.s);
      } else {
        date.textContent = x.date;
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI`;
        dia.innerHTML = crashNow(x);
        tag02.innerHTML = 'VA CHẠM<span class="tag">T = 0 ≈ 09:18 UTC</span>';
        rows = [
          ['TỪ LÚC VA CHẠM', Math.min(1, Math.max(0, x.s) / 1800), hms(x.s)],
          ['ÁP SUẤT TRẠM', x.p / 800, `${vnN(x.p, 0)} mm Hg`],
          ['ÁP SUẤT SPEKTR', x.closed ? 0 : x.pS / 800, x.closed ? 'ĐÃ ĐÓNG CỬA' : `${vnN(x.pS, 0)} mm Hg`],
          ['ĐIỆN CÒN LẠI', x.power / 100, `≈ ${x.power}%`],
          ['TRẠM XOAY', x.spin, x.spin ? '≈ 1°/s' : '0'],
          ['TỔ BAY', 1, '3 NGƯỜI'],
        ];
        mark = chartMark(x.p, x.s);
      }
      tlTime.textContent = TLTXT[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = CHs[seq].base + mark;
      {
        const c = CARD[s.focus || 'all'] ?? CARD.all;
        cardT.textContent = c.t;
        cardD.textContent = c.d;
        cardS.forEach((o, i) => {
          o.v.textContent = c.s[i][0];
          o.n.textContent = c.s[i][1];
        });
      }
      const onBtn = (k, on) => {
        btn[k].style.background = on ? C.or : '#fff';
        btn[k].style.color = on ? '#fff' : C.ink;
        btn[k].style.borderColor = on ? C.or : C.faint;
      };
      for (const k of SEQS) {
        const on = seq === k;
        const b = btn[`seq:${k}`];
        b.style.background = on ? C.or : 'transparent';
        b.style.color = on ? '#fff' : '#7d8892';
        b.style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display?.[k]);
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== seq) {
        tickMode = seq;
        ticks.innerHTML = ticksFor(seq);
      }
      const k = xOf(seq, x.s);
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      cap.textContent = s.caption?.text ?? '';
      cap.style.opacity = String(s.caption?.o ?? 0);
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c.w + 6;
        const col = c.isl ? '#ffffff' : C.or;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${col}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${col}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call${c.isl ? ' isl' : ''}${c.bg ? ' bg' : ''}" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
