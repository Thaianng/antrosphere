// The Soyuz 37 console at 1600 x 900, in Vietnamese (Magellan's layout): header; 01 the clock, the phase and a diagram per
// sequence (dock: the last 300 m; stay: the week's programme as bars; home: the steps back to Earth); 02 the readouts
// with a chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline along the bottom; labels with
// leaders; the black card after the landing.
import {DOCK, dockAt, EXPS, HOME, homeAt, mmss, STAY} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', red: '#c8102e'};
export const PARTS = ['bo', 'sa', 'pao', 'ro', 'bst', 'wings'];
export const PART_LABEL = {bo: 'KHOANG Ở', sa: 'KHOANG HẠ CÁNH', pao: 'KHOANG MÁY', ro: 'SALYUT-6', bst: 'KÍNH BST-1M', wings: 'CÁNH PIN'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'earth', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', earth: 'BẢN ĐỒ VN', orbit: 'XOAY'};
export const SEQS = ['dock', 'stay', 'home'];
export const SEQ_LABEL = {dock: 'GHÉP NỐI', stay: 'TUẦN TRÊN TRẠM', home: 'TRỞ VỀ'};
export const RANGES = {dock: [-900, 60], stay: [-0.05, STAY.days], home: [-60, HOME.dur + 120]};

export const CARD = {
  all: {t: 'Soyuz-37 và Salyut-6', d: 'Tháng 7/1980, Phạm Tuân (33 tuổi) và Viktor Gorbatko bay Soyuz-37 lên trạm Salyut-6, nơi hai nhà du hành Popov và Ryumin đang sống. Phạm Tuân là người Việt Nam và người châu Á đầu tiên bay vào vũ trụ. Một tuần, 30 thí nghiệm, rồi về bằng tàu cũ Soyuz-36.', s: [['7,9 ngày', 'BAY'], ['124', 'VÒNG'], ['≈33 tấn', 'CẢ TỔ HỢP']]},
  bo: {t: 'Khoang ở (BO)', d: 'Quả cầu đường kính 2,26 m ở mũi tàu, chứa phần lớn hàng mang lên. Phía trước là đầu dò ghép nối: đầu dò cắm vào phễu của trạm, kéo hai tàu sát lại rồi khoá móc; sau đó mở đường hầm để người đi qua không cần ra ngoài.', s: [['2,26 m', 'ĐƯỜNG KÍNH'], ['1.350 kg', 'KHỐI LƯỢNG'], ['5 m³', 'THỂ TÍCH Ở']]},
  sa: {t: 'Khoang hạ cánh (SA)', d: 'Chiếc "đèn pha" chở hai người khi phóng và khi về. Ô cửa giữa gắn kính Vzor, vừa để định hướng vừa làm kính tiềm vọng khi ghép nối. Lá chắn nhiệt ở đáy; hai hộp dù bên hông. Cắt lớp: hai ghế, Gorbatko chỉ huy, Phạm Tuân nhà du hành nghiên cứu.', s: [['2,17 m', 'ĐƯỜNG KÍNH'], ['2.850 kg', 'KHỐI LƯỢNG'], ['3–4 g', 'KHI VÀO KHÍ QUYỂN']]},
  pao: {t: 'Khoang máy (PAO)', d: 'Động cơ chính KTDU-35 (một máy chính, một máy dự phòng), bình nhiên liệu, máy điều hướng và tấm tản nhiệt có gân. Bản 7K-T không có tấm pin mặt trời: chỉ có ắc quy, đủ bay tự lực khoảng 2 ngày; khi ghép vào trạm, tàu dùng điện của trạm.', s: [['2,72 m', 'VÁY ĐUÔI'], ['≈4 kN', 'MỖI ĐỘNG CƠ'], ['0', 'TẤM PIN']]},
  ro: {t: 'Trạm Salyut-6', d: 'Thân dài 14,4 m, rộng nhất 4,15 m, nặng gần 20 tấn, 90 m³ để sống và làm việc. Hai cửa ghép nối, nên một tàu mới có thể đến khi tàu cũ còn ở đó. Cắt lớp: bàn điều khiển chính ở phía trước, lò Kristall nơi chạy thí nghiệm Hạ Long.', s: [['14,4 m', 'CHIỀU DÀI'], ['19.824 kg', 'LÚC PHÓNG'], ['2', 'CỬA GHÉP']]},
  bst: {t: 'Kính thiên văn BST-1M', d: 'Gương 1,5 m nằm trong khoang hình nón giữa trạm, mở ra phía bụng trạm, nơi không có cánh pin che. Nó nhìn tia cực tím, hồng ngoại và sóng dưới milimét; bộ thu được làm lạnh rất sâu. Kích thước nắp trên mô hình là ước tính.', s: [['1,5 m', 'GƯƠNG'], ['UV · IR', 'DẢI SÓNG'], ['BỤNG TRẠM', 'HƯỚNG MỞ']]},
  wings: {t: 'Ba cánh pin xoay', d: 'Hai cánh hai bên, một cánh trên nóc; không có cánh thứ tư dưới bụng để khỏi che kính BST-1M. Mỗi cánh có mô-tơ và cảm biến để tự quay theo Mặt Trời; ăng-ten gắn ở đầu cánh. Sải cánh 17 m.', s: [['17 m', 'SẢI CÁNH'], ['3', 'CÁNH'], ['TỰ QUAY', 'THEO MẶT TRỜI']]},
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
  // the badge: the complex in profile (Soyuz, station, Soyuz)
  add(`<svg style="position:absolute;left:14px;top:22px" width="62" height="46" viewBox="0 0 62 46"><rect x="2" y="19" width="12" height="8" rx="3" fill="#fff"/><rect x="16" y="15" width="16" height="16" fill="#fff"/><rect x="32" y="18" width="12" height="10" fill="#fff"/><rect x="46" y="19" width="12" height="8" rx="3" fill="#fff"/><path d="M38 18V4M38 28V42" stroke="#fff" stroke-width="3"/><path d="M38 23H38" stroke="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:82px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">S37</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Soyuz-37 <span style="color:${C.or};font-weight:400">/</span> Salyut-6</div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · VIỆT NAM · INTERCOSMOS · 23–31/07/1980 · PHẠM TUÂN, NGƯỜI CHÂU Á ĐẦU TIÊN BAY VÀO VŨ TRỤ</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1380px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">124</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">VÒNG<br>QUANH<br>TRÁI ĐẤT</div>`);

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
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: KOSMICHESKOE SODRUZHESTVO 1987, NASA RP-1357, SPACEFACTS · TRÁI ĐẤT: NASA BLUE MARBLE · ĐƯỜNG TIẾP CẬN, VỊ TRÍ TRÊN TRÁI ĐẤT, CÁC BƯỚC VỀ: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the black card after the landing
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">31/07/1980 · 22:15 GIỜ HÀ NỘI · CÁCH DZHEZKAZGAN 180 KM VỀ PHÍA ĐÔNG NAM</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Phạm Tuân và Viktor Gorbatko đã về tới mặt đất</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">7 NGÀY 20 GIỜ 42 PHÚT · 124 VÒNG QUANH TRÁI ĐẤT · 30 THÍ NGHIỆM</div>
    <div class="mo" style="font-size:10px;letter-spacing:2px;margin-top:22px;color:#8f99a3">SOYUZ-37 Ở LẠI TRẠM, ĐỂ POPOV VÀ RYUMIN DÙNG ĐỂ VỀ VÀO THÁNG 10</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // dock: the range on a square-root scale from 300 m to contact, the station's tail at the right
  const DD = {x0: 8, x1: 196, y: 70};
  const dx = (r) => DD.x1 - Math.sqrt(Math.max(0, Math.min(DOCK.r0, r)) / DOCK.r0) * (DD.x1 - DD.x0);
  let dockBase = `<line x1="${DD.x0}" x2="${DD.x1}" y1="${DD.y}" y2="${DD.y}" stroke="${C.faint}" stroke-width="1"/>`;
  for (const r of [300, 100, 30, 10, 0]) dockBase += `<line x1="${dx(r).toFixed(1)}" x2="${dx(r).toFixed(1)}" y1="${DD.y + 14}" y2="${DD.y + 19}" stroke="${C.mute}"/>` + T8(dx(r), DD.y + 30, r ? `${r} M` : '0', C.mute, 6.8, 'middle');
  dockBase += `<rect x="${DD.x1 + 2}" y="${DD.y - 20}" width="40" height="40" fill="${C.ink}" opacity=".85"/><rect x="${DD.x1}" y="${DD.y - 5}" width="4" height="10" fill="${C.ink}"/>` + T8(DD.x1 + 22, DD.y + 32, 'SALYUT-6', C.mute, 6.4, 'middle');
  dockBase += T8(0, 130, 'IGLA TỰ ĐỘNG DẪN TỪ 25 KM, TỚI 200–300 M');
  dockBase += T8(0, 142, 'ĐÈN PHA BẬT TỪ 2 KM · GHÉP NỐI TRONG ĐÊM');
  dockBase += T8(0, 176, 'THANG CĂN BẬC HAI · ĐƯỜNG TIẾP CẬN: MÔ HÌNH');
  dockBase += T8(0, 186, 'TIẾP XÚC 20:02 UTC = 03:02 SÁNG 25/7 GIỜ HÀ NỘI');
  const soyuzIcon = (x, y, lamp) => `<g transform="translate(${x.toFixed(1)} ${y})"><rect x="-26" y="-7" width="9" height="14" fill="${C.ink}"/><rect x="-17" y="-6" width="9" height="12" rx="4" fill="${C.ink}"/><circle cx="-3" cy="0" r="6" fill="${C.ink}"/><rect x="3" y="-1" width="4" height="2" fill="${C.ink}"/>${lamp ? `<path d="M7 0 L40 -11 L40 11 Z" fill="${C.gold}" opacity=".25"/>` : ''}</g>`;
  // stay: the programme as bars over the week (dates [S KS]; spans within a day: MODEL)
  const GD = {x0: 66, x1: 250, y0: 14, row: 18};
  const gx = (d) => GD.x0 + (Math.max(0, Math.min(STAY.days, d)) / STAY.days) * (GD.x1 - GD.x0);
  let stayBase = '';
  const DAY0 = (Date.UTC(1980, 6, 25) / 1000 - Date.UTC(1980, 6, 24, 20, 2) / 1000) / 86400;
  for (let i = 0; i < 7; i++) {
    const d = DAY0 + i;
    stayBase += `<line x1="${gx(d).toFixed(1)}" x2="${gx(d).toFixed(1)}" y1="${GD.y0 - 6}" y2="${GD.y0 + GD.row * 6}" stroke="${C.line}"/>` + T8(gx(d + 0.5), GD.y0 + GD.row * 6 + 10, `${25 + i}`, C.mute, 6.8, 'middle');
  }
  stayBase += T8(GD.x0 - 2, GD.y0 + GD.row * 6 + 10, '7/1980 →', C.mute, 6.2, 'end');
  EXPS.forEach((e, i) => {
    const y = GD.y0 + i * GD.row;
    stayBase += T8(0, y + 8, e.name, C.ink, 6.8) + `<rect x="${gx(e.d0).toFixed(1)}" y="${y + 2}" width="${Math.max(2, gx(e.d1) - gx(e.d0)).toFixed(1)}" height="7" rx="2" fill="${C.faint}"/>`;
  });
  stayBase += T8(0, 176, 'NGÀY THEO NHẬT KÝ CHUYẾN BAY · ĐỘ DÀI THANH: MÔ HÌNH');
  stayBase += T8(0, 186, '30 THÍ NGHIỆM: QUAN SÁT VIỆT NAM, SINH HỌC, VẬT LIỆU');
  const stayNow = (d, on) => {
    let h = stayBase;
    EXPS.forEach((e, i) => {
      if (!on.includes(e.k)) return;
      const y = GD.y0 + i * GD.row;
      h += `<rect x="${gx(e.d0).toFixed(1)}" y="${y + 2}" width="${Math.max(2, gx(Math.min(d, e.d1)) - gx(e.d0)).toFixed(1)}" height="7" rx="2" fill="${C.or}"/>`;
    });
    EXPS.forEach((e, i) => {
      if (on.includes(e.k) || d < e.d1) return;
      const y = GD.y0 + i * GD.row;
      h += `<rect x="${gx(e.d0).toFixed(1)}" y="${y + 2}" width="${Math.max(2, gx(e.d1) - gx(e.d0)).toFixed(1)}" height="7" rx="2" fill="${C.ink}" opacity=".55"/>`;
    });
    const x = gx(d);
    h += `<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${GD.y0 - 8}" y2="${GD.y0 + GD.row * 6 + 1}" stroke="${C.or}" stroke-width="1.2"/>`;
    return h;
  };
  // home: the steps, the one now in orange (times from the undocking; the steps: generic Soyuz sequence, MODEL)
  const STEPS = [
    ['away', 'TÁCH KHỎI CỬA TRƯỚC', '11:55 UTC'],
    ['burn', 'ĐỐT HÃM ≈188 S', 'KTDU-35'],
    ['sep', 'TÁCH 3 KHOANG', 'BO, PAO CHÁY TRONG KHÍ QUYỂN'],
    ['entry', 'VÀO KHÍ QUYỂN', '3–4 G'],
    ['chute', 'BUNG DÙ', 'ĐỘNG CƠ HÃM CÁCH ĐẤT ~1 M'],
    ['landed', 'HẠ CÁNH 15:15 UTC', '180 KM ĐN DZHEZKAZGAN'],
  ];
  const ORDER = ['still', 'away', 'coast', 'burn', 'fall', 'sep', 'entry', 'chute', 'landed'];
  const stepIdx = (k) => ({still: -1, away: 0, coast: 0, burn: 1, fall: 1, sep: 2, entry: 3, chute: 4, landed: 5})[k];
  const homeDia = (step) => {
    const now = stepIdx(step);
    let h = '';
    STEPS.forEach(([, n, sub], i) => {
      const y = 12 + i * 25;
      const done = i < now;
      const on = i === now;
      h += `<circle cx="7" cy="${y}" r="${on ? 4.5 : 3.5}" fill="${on ? C.or : done ? C.ink : '#fff'}" stroke="${on ? C.or : C.mute}"/>`;
      if (i < STEPS.length - 1) h += `<line x1="7" x2="7" y1="${y + 5}" y2="${y + 20}" stroke="${done ? C.ink : C.faint}"/>`;
      h += T8(18, y + 2.5, n, on ? C.or : done ? C.ink : C.mute, 7.6) + T8(18, y + 12, sub, C.mute, 6.2);
    });
    h += T8(0, 176, 'GIỜ TÁCH VÀ GIỜ HẠ CÁNH: SPACEFACTS · CÁC BƯỚC');
    h += T8(0, 186, 'GIỮA: TRÌNH TỰ SOYUZ CHUNG (MÔ HÌNH)');
    void ORDER;
    return h;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, fill = false) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.5, 'middle');
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    if (fill) b += `<path d="${d}L${PC.x1} ${PC.y0}L${PC.x0} ${PC.y0}Z" fill="${C.ink}" opacity=".06"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CR = {dock: [-900, 0], stay: [0, STAY.days], home: [0, HOME.dur]};
  const runningAt = (d) => EXPS.filter((e) => e.k !== 'hatch' && d >= e.d0 && d <= e.d1).length;
  const CH = {
    dock: chartOf(CR.dock, (c) => dockAt(c).r, 300, [100, 200, 300], [[-900, '−15 PH'], [-450, '−7,5'], [-60, 'TIẾP XÚC']], (v) => `${v}`),
    stay: chartOf(CR.stay, runningAt, 5, [1, 3, 5], [[DAY0 + 0.5, '25/7'], [DAY0 + 2.5, '27/7'], [DAY0 + 4.5, '29/7'], [DAY0 + 6.2, '31/7']], (v) => `${v}`, true),
    home: chartOf(CR.home, (c) => homeAt(c).alt / 1000, 360, [100, 200, 350], [[0, '11:55'], [HOME.burn, 'ĐỐT'], [HOME.dur - 400, '15:15']], (v) => `${v}`),
  };
  const CHT = {dock: 'KHOẢNG CÁCH TỚI TRẠM · M (MÔ HÌNH)', stay: 'SỐ NHÓM THÍ NGHIỆM ĐANG CHẠY (MÔ HÌNH)', home: 'ĐỘ CAO · KM (MÔ HÌNH)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const TICKS = {
    dock: tickSet([[-900, '300 M'], [-120, 'CÒN 2 PHÚT'], [0, 'TIẾP XÚC']], RANGES.dock),
    stay: tickSet([[EXPS[0].d0, 'MỞ CỬA'], [EXPS[1].d0, 'AZOLA'], [EXPS[2].d0, 'ĐỔI TÀU'], [DAY0 + 4, '29/7'], [STAY.days, 'RỜI TRẠM']], RANGES.stay),
    home: tickSet([[0, 'TÁCH'], [HOME.burn, 'ĐỐT HÃM'], [HOME.sep, 'TÁCH KHOANG'], [HOME.chute, 'DÙ'], [HOME.dur, 'HẠ CÁNH']], RANGES.home),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    xOf,
    tOfX,
    update(s) {
      const x = s.mission;
      const seq = s.seq;
      ui.classList.toggle('dark', !!s.dark);
      hdr.style.opacity = s.dark ? '1' : '0';
      foot.style.opacity = s.dark ? '1' : '0';
      const fd = s.fade ?? 0;
      fadeEl.style.opacity = String(fd);
      card.style.opacity = String(Math.max(0, (fd - 0.4) / 0.5));
      date.textContent = x.date;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      if (seq === 'dock') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'CÒN ' + mmss(-x.s) + ' TỚI TIẾP XÚC' : 'SAU TIẾP XÚC ' + mmss(x.s)}`;
        dia.innerHTML = dockBase + soyuzIcon(dx(x.r) - 7, DD.y, x.s < 0);
        tag02.innerHTML = 'GHÉP NỐI<span class="tag">TIẾP CẬN: MÔ HÌNH</span>';
        rows = [
          ['KHOẢNG CÁCH', Math.sqrt(x.r / 300), `${vn(x.r, x.r < 10 ? 1 : 0)} m`],
          ['TỐC ĐỘ TIẾP CẬN', x.v / 0.5, `${vn(x.v, 2)} m/s`],
          ['ĐÈN PHA', 1, 'BẬT'],
          ['ĐẦU DÒ', x.s < 0 ? 0.5 : 1 - 0.5 * x.latch, x.s < 0 ? 'DUỖI RA' : x.latch < 1 ? 'ĐANG KÉO' : 'ĐÃ KHOÁ'],
          ['GIỜ HÀ NỘI', 0.5, x.hanoi],
          ['SAU KHI PHÓNG', x.since / 26, `${vn(x.since, 1)} giờ`],
        ];
        mark = x.s <= 0 ? chartMark(x.r, x.s) : '';
      } else if (seq === 'stay') {
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI · NGÀY ${Math.floor(Math.max(0, x.day)) + 1} TRÊN TRẠM`;
        dia.innerHTML = stayNow(x.day, x.on);
        tag02.innerHTML = 'TUẦN TRÊN TRẠM<span class="tag">ĐỘ CAO ≈350 KM</span>';
        const n = runningAt(x.day);
        rows = [
          ['VÒNG (TỪ LÚC PHÓNG)', x.orbits / 124, vn(Math.floor(x.orbits))],
          ['NGƯỜI TRÊN TRẠM', x.day < EXPS[0].d0 ? 0.5 : 1, x.day < EXPS[0].d0 ? '2 + 2 CHỜ' : '4'],
          ['THÍ NGHIỆM CHẠY', n / 5, `${n} NHÓM`],
          ['TÀU GHÉP', 1, '2 SOYUZ'],
          ['KHỐI LƯỢNG', 0.9, '≈33 TẤN'],
          ['MỘT VÒNG', 0.6, '≈91 PHÚT'],
        ];
        mark = chartMark(n, x.day);
      } else {
        clock.textContent = `${x.clock} UTC · ${x.hanoi} HÀ NỘI · ${x.landed ? 'ĐÃ HẠ CÁNH' : 'CÒN ' + hm(HOME.dur - x.s)}`;
        dia.innerHTML = homeDia(x.step);
        tag02.innerHTML = 'TRỞ VỀ<span class="tag">CÁC BƯỚC: MÔ HÌNH</span>';
        const burnK = Math.min(1, Math.max(0, (x.s - HOME.burn) / HOME.burnLen));
        rows = [
          ['ĐỘ CAO', x.alt / 350e3, `${vn(x.alt / 1000, 0)} km`],
          ['CÁCH TRẠM', Math.min(1, x.sepD / 400), x.s < 0 ? '0 m' : x.sepD >= 400 ? '> 400 m' : `${vn(x.sepD, 0)} m`],
          ['ĐỐT HÃM', burnK, `${vn(burnK * HOME.burnLen, 0)} / 188 s`],
          ['SỐ KHOANG', x.step === 'entry' || x.step === 'chute' || x.step === 'landed' || x.step === 'sep' ? 1 / 3 : 1, x.s >= HOME.sep ? '1' : '3'],
          ['TRÊN TÀU', 1, 'GORBATKO, PHẠM TUÂN'],
          ['GIỜ HÀ NỘI', 0.5, x.hanoi],
        ];
        mark = chartMark(x.alt / 1000, Math.max(0, x.s));
      }
      tlTime.textContent = {
        dock: '24/07/1980 · TIẾP XÚC 20:02 UTC (23:02 MOSKVA, 03:02 HÀ NỘI 25/7) · 25 GIỜ 29 PHÚT SAU KHI PHÓNG',
        stay: '24/07 → 31/07/1980 · BỐN NGƯỜI TRÊN TRẠM · AZOLA, HẠ LONG 1–5, BIOSFERA-V, Y SINH',
        home: '31/07/1980 · TÁCH 11:55 UTC · HẠ CÁNH 15:15 UTC = 22:15 HÀ NỘI · TRÊN SOYUZ-36',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 66).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[seq];
      chart.innerHTML = CH[seq].base + mark;
      {
        const c = CARD[s.focus || 'all'];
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
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== seq) {
        tickMode = seq;
        ticks.innerHTML = TICKS[seq];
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
        ch += `<div class="call${c.isl ? ' isl' : ''}" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
const hm = (s) => {
  const m = Math.max(0, Math.round(s / 60));
  return `${Math.floor(m / 60)} GIỜ ${String(m % 60).padStart(2, '0')} PHÚT`;
};
