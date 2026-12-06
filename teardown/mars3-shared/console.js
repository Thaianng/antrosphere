// The Mars 3 console at 1600 x 900, in Vietnamese (Viking 1's layout): header; 01 the clock, the phase and a diagram per
// sequence (arrival: the paths near Mars, a sketch; entry: altitude against distance; chute and landing: altitude
// against time; surface: the signal's minute); 02 readouts with a chart; 03 the part card; 04-07 buttons; the signal
// panel (78 of 6,000 planned columns, the picture drawn as a grey illustration); the timeline; captions; labels; the
// closing card.
import {arriveAt, edlAt, EV, findH, hms, mmss, SURF, surfAt, T, vn, X_LAND, H_SEP, V_TD, GAMMA, AIR} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['orbiter', 'shield', 'chute', 'station', 'petals', 'propm'];
export const PART_LABEL = {orbiter: 'TÀU QUỸ ĐẠO', shield: 'NÓN HÃM', chute: 'HỘP DÙ', station: 'TRẠM', petals: 'CÁNH HOA', propm: 'XE PROP-M'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['arrive', 'entry', 'chute', 'land', 'surf'];
export const SEQ_LABEL = {arrive: 'TÁCH RA', entry: 'KHÍ QUYỂN', chute: 'BUNG DÙ', land: 'HẠ CÁNH', surf: 'MẶT ĐẤT'};
export const RANGES = {arrive: [T.sep - 3, T.entry - 60], entry: [T.entry - 40, EV.pilot], chute: [EV.pilot - 2, EV.motor - 2], land: [EV.motor - 4, EV.td + 4], surf: [0, 170]};

export const CARD = {
  all: {t: 'Mars 3 · 1971', d: 'Tàu Liên Xô: một tàu quỹ đạo mang một khoang đổ bộ. Ngày 2/12/1971 khoang đổ bộ hạ cánh mềm trong hố Ptolemaeus, lần đầu tiên trên Sao Hỏa, giữa một trận bão bụi phủ kín cả hành tinh. Trạm gửi lên tàu quỹ đạo khoảng 20 giây tín hiệu ảnh rồi im lặng.', s: [['4.650 kg', 'CẢ TÀU'], ['4,1 m', 'CAO'], ['5,9 m', 'SẢI CÁNH']]},
  orbiter: {t: 'Tàu quỹ đạo', d: 'Một bình nhiên liệu hình trụ chia hai ngăn (UDMH và N2O4), động cơ KTDU-425A 18,85 kN treo bên dưới, khoang thiết bị kín quấn quanh đáy bình, hai cánh pin, chảo ăng-ten. Ngày 2/12 nó đốt máy vào quỹ đạo nhưng tắt sớm: quỹ đạo dài 12,8 ngày thay vì 25 giờ dự kiến.', s: [['3.440 kg', 'KHỐI LƯỢNG'], ['18,85 kN', 'ĐỘNG CƠ'], ['12,8 ngày', 'MỘT VÒNG']]},
  shield: {t: 'Nón hãm và khung nối', d: 'Nón 120°, rộng 3,2 m (vừa khít tấm che đầu tên lửa Proton), mặt trước phủ vật liệu chịu nhiệt. Khung nối phía sau mang động cơ rắn chuyển quỹ đạo (+120 m/s), bình nitơ và vòi khí giữ hướng; nó bị bỏ lại trước khi vào khí quyển. Bốn động cơ rắn nhỏ trên vành nón quay nó cho vững.', s: [['Ø 3,2 m', 'NÓN'], ['120°', 'GÓC MỞ'], ['+120 m/s', 'ĐỘNG CƠ RẮN']]},
  chute: {t: 'Hộp dù hình xuyến', d: 'Trên đỉnh trạm: dù mồi 13 m², dù chính 140 m², động cơ hạ cánh mềm và các máy đo khí quyển. Dù mồi kéo nắp; 2,1 giây sau dây nổ cắt hộp, dù chính ra ở dạng thu nhỏ rồi mở hết quanh tốc độ âm thanh. Cách đất 16–30 m động cơ hãm bắn, một tên lửa nhỏ kéo dù sang bên để không trùm lên trạm.', s: [['13 m²', 'DÙ MỒI'], ['140 m²', 'DÙ CHÍNH'], ['16–30 m', 'ĐỘNG CƠ HÃM']]},
  station: {t: 'Trạm tự động', d: 'Khối cầu Ø 1,2 m, nặng khoảng 355 kg. Nửa dưới bọc xốp giảm chấn dày 200 mm, nắp trên có lớp xốp riêng; vì vậy trạm chịu được cú rơi lúc dây treo bị cắt. Bên trong: hộp thiết bị kín, máy phát lên tàu quỹ đạo, pin chỉ đủ 2–3 ngày. Cắt lớp: vị trí bên trong là mô hình.', s: [['Ø 1,2 m', 'KHỐI CẦU'], ['≈355 kg', 'KHỐI LƯỢNG'], ['200 mm', 'XỐP']]},
  petals: {t: 'Cánh hoa và máy ảnh', d: 'Khi nắp bay đi, bốn cánh hoa mở ra để đẩy khối cầu đứng thẳng; một cánh mang phổ kế gamma, một cánh mang phổ kế tia X. Bốn ăng-ten đàn hồi bật dựng. Hai máy quét ảnh Ya-198 cách nhau 125 mm, mỗi giây quét 4 dòng, nhìn qua kính lọc cam và vàng lục.', s: [['4', 'CÁNH HOA'], ['4 dòng/s', 'MÁY QUÉT'], ['500 × 6.000', 'ẢNH TOÀN CẢNH']]},
  propm: {t: 'Xe PrOP-M', d: 'Một chiếc xe 4,5 kg đi bằng hai ván trượt, kéo theo dây cáp 15 m. Tay máy sẽ đặt nó xuống trước máy ảnh; cứ 1,5 m nó dừng đo độ cứng và mật độ đất; hai thanh cảm biến phía trước báo vật cản để lùi và rẽ. Trạm im lặng quá sớm: chiếc xe chưa kịp đi bước nào.', s: [['4,5 kg', 'KHỐI LƯỢNG'], ['15 m', 'DÂY CÁP'], ['≈1 m/ph', 'TỐC ĐỘ']]},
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
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}
.hdr{position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(180deg,rgba(231,234,236,.97) 0,rgba(231,234,236,.9) 62%,rgba(231,234,236,0) 100%)}
.cap{position:absolute;left:330px;width:960px;text-align:center;font-size:17px;font-weight:600;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.9),0 0 12px rgba(0,0,0,.6)}
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const T8 = (x, y, s, fill = C.mute, size = 6.8) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono">${s}</text>`;
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** the grey strip: 78 columns x 500 rows, a flat grey with column-to-column noise (MINH HỌA: the real frames show "a
 *  gray background with no details" [S]); drawn once */
function stripCanvas() {
  const c = document.createElement('canvas');
  c.width = SURF.lines;
  c.height = 500;
  const g = c.getContext('2d');
  const im = g.createImageData(c.width, c.height);
  const r = rng(1971);
  for (let x = 0; x < c.width; x++) {
    const col = 118 + 16 * (r() - 0.5);
    for (let y = 0; y < c.height; y++) {
      const v = col + 10 * (r() - 0.5) + 14 * Math.sin(y * 0.02 + x * 0.3) * (r() < 0.02 ? 1 : 0.15);
      const i = (y * c.width + x) * 4;
      im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.max(0, Math.min(255, v));
      im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  return c.toDataURL();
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
  // the badge: the sphere with its petals open, the cone under it
  add(`<svg style="position:absolute;left:14px;top:14px" width="60" height="58" viewBox="0 0 60 58"><circle cx="30" cy="30" r="10" fill="#fff"/><path d="M20 32L6 26M40 32l14-6M22 38L12 50M38 38l10 12" stroke="#fff" stroke-width="3"/><path d="M30 20V8M26 20l-6-9M34 20l6-9" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">M-71</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Mars 3 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">LIÊN XÔ · LAVOCHKIN · PHÓNG 28/05/1971 · PROTON-K · HẠ CÁNH 02/12/1971</div>`);
  add(`<div class="sm" style="position:absolute;left:990px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1258px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1312px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">≈20 S</div>`);
  add(`<div style="position:absolute;left:1440px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1454px;top:34px;line-height:14px;letter-spacing:2px">TÍN HIỆU ẢNH<br>TỪ MẶT ĐẤT<br>SAO HỎA</div>`);

  // ------------------------------------------------------------ 01
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px;overflow:hidden" width="254" height="190"></svg>`);
  // ------------------------------------------------------------ 02
  panel(28, 444, 282, 296, 'SỐ ĐO', '02');
  const tag02 = add(`<div class="sm" style="position:absolute;left:104px;top:458px"></div>`);
  const bars = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 482 + i * 25;
    const n = add(`<div class="sm" style="position:absolute;left:42px;top:${y}px"></div>`);
    add(`<div style="position:absolute;left:136px;top:${y + 4}px;width:76px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:136px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.6px;line-height:1.42;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:13px;font-weight:700;white-space:nowrap"></div>`);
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
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.6px;letter-spacing:.1px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.2px">SỐ LIỆU PERMINOV (NASA SP-4515), SIDDIQI (SP-2018-4041), NSSDC, GEKTIN &amp; KOSTACHUK 2024, JPL HORIZONS · BẢN ĐỒ: SOLAR SYSTEM SCOPE (CC BY 4.0) · KHÍ QUYỂN, BỤI, GÓC VÀO, DÙ, ĐÁ: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ captions, labels, the pointer
  const cap = add(`<div class="cap" style="top:700px;opacity:0"></div>`);
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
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

  // ------------------------------------------------------------ the signal panel
  const pic = add(`<div style="position:absolute;left:392px;top:548px;width:860px;height:190px;display:none"></div>`);
  pic.appendChild(el(`<div class="cp" style="left:0;top:0;width:860px;height:190px"></div>`));
  pic.appendChild(el(`<div class="ph" style="left:14px;top:13px"><i></i>ẢNH TỪ MẶT ĐẤT · GỬI LÊN TÀU QUỸ ĐẠO</div>`));
  const picTag = el(`<div class="pn" style="right:14px;top:15px"></div>`);
  pic.appendChild(picTag);
  // the received strip, enlarged: 78 columns x 500 rows drawn 3 px wide
  const STRIP = typeof document !== 'undefined' ? stripCanvas() : '';
  const stripBox = el(`<div style="position:absolute;left:14px;top:38px;width:234px;height:120px;background:#0d0f12;overflow:hidden"></div>`);
  const stripImg = el(`<img src="${STRIP}" style="position:absolute;left:0;top:0;width:234px;height:120px;image-rendering:pixelated;clip-path:inset(0 100% 0 0)">`);
  const stripNoise = el(`<div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 1px,rgba(0,0,0,.25) 1px 3px);opacity:0"></div>`);
  stripBox.append(stripImg, stripNoise);
  pic.appendChild(stripBox);
  pic.appendChild(el(`<div class="sm" style="position:absolute;left:14px;top:164px;font-size:7.6px">PHÓNG TO · 78 CỘT × 500 DÒNG · MINH HỌA</div>`));
  // the planned panorama: 6,000 columns
  pic.appendChild(el(`<div class="sm" style="position:absolute;left:268px;top:40px;font-size:7.8px">ẢNH TOÀN CẢNH DỰ KIẾN · 6.000 CỘT</div>`));
  pic.appendChild(el(`<div style="position:absolute;left:268px;top:54px;width:572px;height:14px;border:1px solid ${C.faint};background:#f1f3f5"></div>`));
  const panoFill = el(`<div style="position:absolute;left:269px;top:55px;height:14px;background:#8b8f94"></div>`);
  pic.appendChild(panoFill);
  const panoTxt = el(`<div class="mo" style="position:absolute;left:268px;top:74px;font-size:9.6px;font-weight:700"></div>`);
  pic.appendChild(panoTxt);
  // the signal's minute: noise / video / near-zero / nothing
  const sigSvg = el(`<svg style="position:absolute;left:268px;top:96px" width="572" height="40"></svg>`);
  pic.appendChild(sigSvg);
  const picTxt = el(`<div style="position:absolute;left:268px;top:140px;width:572px;font-size:9.8px;line-height:1.45;color:#4b555e"></div>`);
  pic.appendChild(picTxt);
  const S0 = SURF.sig0 - 10;
  const S1 = SURF.sig1 + 14;
  const sx = (s) => ((s - S0) / (S1 - S0)) * 572;
  const sigBase = (() => {
    let b = '';
    const seg = (a, z, fill, t) => {
      b += `<rect x="${sx(a).toFixed(1)}" y="8" width="${(sx(z) - sx(a)).toFixed(1)}" height="12" fill="${fill}"/>`;
      b += T8(sx(a) + 3, 32, t, C.mute, 6.6);
    };
    seg(SURF.sig0, SURF.vid0, '#c9ced3', 'NHIỄU ≈20 S');
    seg(SURF.vid0, SURF.vid1, C.or, 'ẢNH ≈19,5 S');
    seg(SURF.vid1, SURF.sig1, '#e6e9ec', 'GẦN BẰNG 0');
    b += T8(sx(SURF.sig1) + 3, 32, 'IM LẶNG', C.ink, 6.6);
    b += `<line x1="0" x2="572" y1="20" y2="20" stroke="${C.faint}"/>`;
    return b;
  })();

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">02/12/1971 · HỐ PTOLEMAEUS · 45° NAM, 158° TÂY</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Hạ cánh mềm đầu tiên trên Sao Hỏa</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">KHOẢNG 20 GIÂY TÍN HIỆU ẢNH RỒI IM LẶNG MÃI MÃI · NGUYÊN NHÂN ĐẾN NAY VẪN CHƯA RÕ</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // arrival: a sketch (not to scale) of the orbiter's flyby and the lander's new path into Mars
  const arriveDia = (k) => {
    let b = `<circle cx="60" cy="86" r="34" fill="#e8c9a6" stroke="${C.mars}" stroke-width="1.2"/>`;
    b += `<path d="M250 14 Q120 40 100 86 Q96 130 120 176" fill="none" stroke="${C.mute}" stroke-width="1" stroke-dasharray="3 3"/>`;
    b += T8(150, 26, 'TÀU QUỸ ĐẠO BAY QUA', C.mute, 6);
    const path = 'M250 14 Q170 30 92 78';
    b += `<path d="${path}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    b += T8(110, 60, 'KHOANG ĐỔ BỘ: +120 M/S', C.ink, 6);
    // the marker along the lander's path (quadratic)
    const u = Math.max(0, Math.min(1, k));
    const qx = (1 - u) ** 2 * 250 + 2 * (1 - u) * u * 170 + u * u * 92;
    const qy = (1 - u) ** 2 * 14 + 2 * (1 - u) * u * 30 + u * u * 78;
    b += `<circle cx="${qx.toFixed(1)}" cy="${qy.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
    b += T8(0, 166, 'SƠ ĐỒ, KHÔNG THEO TỈ LỆ');
    b += T8(0, 176, `TÁCH 09:14 · ĐỘNG CƠ RẮN 09:29 · 4,5 GIỜ RƠI TỰ DO`);
    b += T8(0, 186, 'HƯỚNG ĐỐT ĐỘNG CƠ: MÔ HÌNH');
    return b;
  };
  // entry: altitude against distance (altitude x4 so the curve reads)
  const XD = {x0: 4, x1: 250, y0: 150, k: 246 / X_LAND};
  XD.ky = 140 / 110e3;
  const xyOf = (e) => [XD.x0 + e.x * XD.k, XD.y0 - e.h * XD.ky];
  let entryBase = `<line x1="${XD.x0}" x2="${XD.x1}" y1="${XD.y0}" y2="${XD.y0}" stroke="${C.mars}" stroke-width="1.4"/>`;
  {
    let d = '';
    for (let c = T.entry; c <= EV.td; c += 2) {
      const [x, y] = xyOf(edlAt(c));
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    entryBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [c, t, dy] of [[EV.pilot, 'DÙ MỒI', -8], [EV.cone, 'BỎ NÓN', 12]]) {
      const [x, y] = xyOf(edlAt(c));
      entryBase += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(x - 34, y + dy, t, C.mute, 6);
    }
    entryBase += T8(0, 166, `ĐƯỜNG BAY · ${vn(X_LAND / 1000, 0)} KM TỪ MÉP KHÍ QUYỂN (110 KM)`);
    entryBase += T8(0, 176, `ĐỘ CAO PHÓNG ĐẠI ${vn((140 / 110e3) / (246 / X_LAND), 0)} LẦN · GÓC VÀO ${vn(GAMMA, 0)}°: MÔ HÌNH`);
    entryBase += T8(0, 186, 'NGUỒN CHỈ NÓI "DƯỚI 10°" · KHÍ QUYỂN: MÔ HÌNH');
  }
  const tProf = (R, hMax, marks, notes) => {
    const px = (c) => 8 + ((c - R[0]) / (R[1] - R[0])) * 240;
    const py = (h) => 150 - (Math.max(0, h) / hMax) * 140;
    let b = `<line x1="8" x2="248" y1="150" y2="150" stroke="${C.mars}" stroke-width="1.4"/>`;
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const c = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(c).toFixed(1)} ${py(edlAt(c).h).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [c, t, dx, dy] of marks) {
      const x = px(c);
      const y = py(edlAt(c).h);
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(x + dx, y + dy, t, C.mute, 6);
    }
    notes.forEach((n, i) => (b += T8(0, 166 + i * 10, n)));
    return {base: b, px, py};
  };
  const chuteD = tProf(RANGES.chute, 16000, [[EV.pilot, `DÙ MỒI ${vn(edlAt(EV.pilot).h / 1000, 1)} KM`, 6, 2], [EV.mainOut, 'DÙ CHÍNH (THU NHỎ)', 6, 2], [EV.disreef, 'MỞ HẾT · MACH 1', 6, 2], [EV.cone, 'BỎ NÓN', 6, 10]], ['ĐỘ CAO THEO THỜI GIAN', 'MACH 3,5 · 2,1 S · MACH 1: THIẾT KẾ (PERMINOV)', 'ĐỘ CAO, THỜI ĐIỂM: TÍCH PHÂN MÔ HÌNH']);
  const landD = tProf(RANGES.land, 300, [[EV.motor, 'ĐỘNG CƠ HÃM ≈30 M', -60, -8], [EV.release, 'THẢ TRẠM 6,5 M/S', -40, -14], [EV.td, 'CHẠM ĐẤT', -36, -6]], ['ĐỘ CAO THEO THỜI GIAN · 300 M CUỐI', 'TRÊN DÙ ≈65 M/S · ĐỘNG CƠ Ở 16–30 M (NGUỒN)', `CHẠM ĐẤT ≈${vn(V_TD, 0)} M/S MÔ HÌNH · THIẾT KẾ ≤12 · BÁO CÁO 20,7`]);
  const surfDia = (s) => {
    // the station from the side: cover, petals, antennas as the clock goes
    const x = surfAt(s);
    let b = `<line x1="10" x2="244" y1="120" y2="120" stroke="${C.mars}" stroke-width="1.4"/>`;
    b += `<circle cx="127" cy="94" r="26" fill="#e9edf0" stroke="${C.ink}" stroke-width=".9"/>`;
    for (const sgn of [-1, 1]) {
      const a = (-Math.PI / 2 + sgn * (Math.PI / 2)) * 0 + sgn * (0.2 + 1.5 * x.petals);
      const ex = 127 + sgn * 26 * Math.cos(0) + sgn * 30 * Math.sin(Math.min(1.57, 1.5 * x.petals));
      const ey = 94 - 30 * Math.cos(Math.min(1.57, 1.5 * x.petals)) * (1 - x.petals * 0.2);
      void a;
      b += `<line x1="${127 + sgn * 26}" y1="94" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${C.ink}" stroke-width="2.2"/>`;
    }
    if (x.cover < 0) b += `<path d="M101 94a26 26 0 0 1 52 0z" fill="#d6dade" stroke="${C.ink}" stroke-width=".9"/>`;
    for (const dx of [-8, 8]) b += `<line x1="${127 + dx}" y1="70" x2="${127 + dx * (1 + 1.5 * x.ant)}" y2="${70 - 28 * x.ant}" stroke="${C.ink}" stroke-width="1"/>`;
    const list = [[SURF.cover, 'NẮP BẬT 17 S'], [SURF.petals0, 'CÁNH HOA'], [SURF.sig0, 'TÍN HIỆU 90 S'], [SURF.vid0, 'ẢNH'], [SURF.sig1, 'IM LẶNG']];
    list.forEach(([t, n], i) => {
      const on = s >= t;
      b += `<circle cx="${14 + i * 50}" cy="140" r="3" fill="${on ? C.or : '#fff'}" stroke="${C.ink}" stroke-width=".8"/>` + T8(4 + i * 50, 154, n, on ? C.ink : C.mute, 5.6);
    });
    b += T8(0, 176, 'THỜI ĐIỂM: PERMINOV, GEKTIN & KOSTACHUK 2024');
    b += T8(0, 186, 'BIÊN ĐỘ MỞ CÁNH, TỐC ĐỘ: MÔ HÌNH');
    return b;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CH = {
    arrive: chartOf(RANGES.arrive, (c) => arriveAt(c).h / 1e6, 60, [20, 40, 60], [[T.sep, 'TÁCH'], [T.motor + 1800, '+45 PH'], [T.entry - 300, 'GẦN TỚI']], (v) => `${v}k`),
    entry: chartOf(RANGES.entry, (c) => edlAt(c).accG, 4, [1, 2, 3, 4], [[T.entry, '110 KM'], [EV.peak, 'ĐỈNH'], [EV.pilot, 'DÙ']], (v) => `${v}g`),
    chute: chartOf(RANGES.chute, (c) => edlAt(c).v, 800, [200, 400, 600, 800], [[EV.pilot, 'MỒI'], [EV.disreef, 'MACH 1'], [EV.motor - 20, '≈65']], (v) => `${v}`),
    land: chartOf(RANGES.land, (c) => edlAt(c).v, 80, [20, 40, 60, 80], [[EV.motor, 'HÃM'], [EV.td, 'CHẠM']], (v) => `${v}`),
    surf: chartOf(RANGES.surf, (s) => surfAt(s).lines, 78, [26, 52, 78], [[0, 'CHẠM'], [SURF.sig0, '+90 S'], [SURF.sig1, 'HẾT']], (v) => `${v}`),
  };
  const CHT = {arrive: 'KHOẢNG CÁCH TỚI SAO HỎA · NGHÌN KM · MÔ HÌNH', entry: 'GIA TỐC HÃM · g TRÁI ĐẤT · MÔ HÌNH', chute: 'VẬN TỐC · M/S', land: 'VẬN TỐC · M/S', surf: 'SỐ DÒNG ẢNH ĐÃ NHẬN'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  // the arrival bar is warped: its first 70 % holds the first 30 min, the rest the 4 h coast
  const AW = (c) => {
    const a = T.sep - 3;
    const b = T.frame + 120;
    const e = RANGES.arrive[1];
    return c < b ? (0.7 * (c - a)) / (b - a) : 0.7 + (0.3 * (c - b)) / (e - b);
  };
  const TICKS = {
    arrive: (() => {
      let h = '';
      [[T.sep, 'TÁCH 09:14'], [T.motor, 'ĐỘNG CƠ RẮN'], [T.turn, 'QUAY'], [T.frame, 'BỎ KHUNG'], [T.entry - 3600, '−1 GIỜ']].forEach(([v, n], i) => {
        const x = TL.x + AW(v) * TL.w;
        h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
        h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
      });
      return h;
    })(),
    entry: tickSet([[T.entry, 'MÉP KHÍ QUYỂN'], [EV.despin, '2 g · NGỪNG XOAY'], [EV.peak, 'GIẢM TỐC MẠNH NHẤT'], [EV.pilot, 'DÙ MỒI']], RANGES.entry),
    chute: tickSet([[EV.pilot, 'DÙ MỒI'], [EV.cut, 'CẮT HỘP'], [EV.mainOut, 'DÙ CHÍNH'], [EV.disreef, 'MỞ HẾT'], [EV.cone, 'BỎ NÓN']], RANGES.chute),
    land: tickSet([[EV.motor, 'ĐỘNG CƠ HÃM'], [EV.release, 'THẢ TRẠM'], [EV.td, 'CHẠM ĐẤT']], RANGES.land),
    surf: tickSet([[0, 'CHẠM ĐẤT'], [SURF.cover, 'NẮP'], [SURF.sig0, 'TÍN HIỆU'], [SURF.vid0, 'ẢNH'], [SURF.sig1, 'IM LẶNG']], RANGES.surf),
  };
  TICKS.tour = TICKS.surf;
  let tickMode = '';
  const xOf = (seq, v) => {
    if (seq === 'arrive') return Math.max(0, Math.min(1, AW(v)));
    const R = RANGES[seq] ?? RANGES.surf;
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => {
    if (seq === 'arrive') {
      let lo = RANGES.arrive[0];
      let hi = RANGES.arrive[1];
      for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        if (AW(m) < k) lo = m;
        else hi = m;
      }
      return lo;
    }
    return RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  };
  const PHASE = {
    stack: 'TÀU QUỸ ĐẠO MANG KHOANG ĐỔ BỘ',
    sep: 'KHOANG ĐỔ BỘ TÁCH RA BẰNG CHỐT NỔ',
    burn: 'ĐỘNG CƠ RẮN: +120 M/S, VÀO ĐƯỜNG VA CHẠM',
    drift: 'CHỜ 150 GIÂY',
    turn: 'QUAY NÓN VỀ PHÍA LUỒNG KHÍ SẮP TỚI',
    spin: 'HAI ĐỘNG CƠ NHỎ TRÊN VÀNH QUAY NÓ CHO VỮNG',
    coast: 'RƠI TỰ DO ≈4,5 GIỜ VỀ PHÍA SAO HỎA',
    entry: 'NÓN HÃM ĐI ĐẦU · LUỒNG KHÍ NÓNG RỰC',
    pilot: 'DÙ MỒI KÉO NẮP HỘP DÙ',
    main: 'DÙ CHÍNH RA Ở DẠNG THU NHỎ',
    full: 'MACH 1: DÙ CHÍNH MỞ HẾT',
    chute: 'BỎ NÓN HÃM · TREO DƯỚI DÙ ≈65 M/S',
    motor: 'ĐỘNG CƠ HÃM BẮN · DÙ BỊ KÉO SANG BÊN',
    free: 'DÂY TREO BỊ CẮT · TRẠM RƠI NỐT VÀI MÉT',
    td: 'ĐÃ CHẠM ĐẤT',
  };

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
      date.textContent = '02/12/1971';
      let rows;
      let mark = '';
      const cseq = seq === 'tour' ? 'surf' : seq;
      const chartMark = (v, sx2) => {
        const c = CH[cseq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx2)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      const showPic = seq === 'surf' && !s.focus && x.s >= SURF.sig0 - 4;
      pic.style.display = showPic ? 'block' : 'none';
      cap.textContent = s.caption ?? '';
      cap.style.opacity = String(s.capO ?? 0);
      cap.style.top = showPic ? '512px' : '700px';
      let tlKey = seq;
      let tlK = 0;
      if (seq === 'arrive') {
        clock.textContent = `${hms(x.c)} UTC · CÒN ${mmss(T.entry - x.c)} TỚI KHÍ QUYỂN`;
        phase.textContent = PHASE[x.phase];
        const u = Math.max(0, Math.min(1, (x.c - T.motor) / (T.entry - T.motor)));
        dia.innerHTML = arriveDia(x.c < T.motor ? 0 : 0.08 + 0.92 * u);
        tag02.innerHTML = 'TIẾP CẬN<span class="tag">MÔ HÌNH: KHOẢNG CÁCH</span>';
        rows = [
          ['KHOẢNG CÁCH', x.h / H_SEP, `${vn(x.h / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 6000, `${vn(x.v / 1000, 2)} km/s`],
          ['ĐỘNG CƠ RẮN', x.c >= T.motorEnd ? 1 : x.burn, x.c >= T.motorEnd ? '+120 m/s' : x.burn ? 'ĐANG ĐỐT' : 'CHỜ'],
          ['HƯỚNG', x.turn, x.turn >= 1 ? 'NÓN ĐI ĐẦU' : x.turn > 0 ? 'ĐANG QUAY' : '—'],
          ['TỰ XOAY', x.spin, x.spin > 0 ? 'CÓ' : 'KHÔNG'],
          ['KHUNG NỐI', x.frameAway > 0 ? 0 : 1, x.frameAway > 0 ? 'ĐÃ BỎ' : 'CÒN GẮN'],
        ];
        mark = chartMark(x.h / 1e6, x.c);
        tlK = AW(x.c);
      } else if (seq === 'surf' || seq === 'tour') {
        const xs = seq === 'tour' ? surfAt(170) : x;
        clock.textContent = `${hms(T.td + xs.s)} UTC · SAU KHI CHẠM ĐẤT ${mmss(xs.s)}`;
        phase.textContent = xs.sig === 'dead' ? 'IM LẶNG · KHÔNG BAO GIỜ NGHE LẠI' : xs.sig === 'video' ? 'ĐANG NHẬN ẢNH: 4 DÒNG MỖI GIÂY' : xs.sig === 'noise' ? 'TÍN HIỆU BẮT ĐẦU · TOÀN NHIỄU' : xs.sig === 'low' ? 'TÍN HIỆU TỤT GẦN VỀ 0' : xs.petals > 0 ? 'CÁNH HOA MỞ, DỰNG TRẠM ĐỨNG THẲNG' : xs.cover >= 0 ? 'NẮP BỊ BẮN BAY' : 'NẰM YÊN TRÊN ĐẤT';
        dia.innerHTML = surfDia(xs.s);
        tag02.innerHTML = 'TRÊN MẶT ĐẤT<span class="tag">MÔ HÌNH: BỤI τ≈5</span>';
        rows = [
          ['NẮP', xs.cover >= 0 ? 1 : 0, xs.cover >= 0 ? 'ĐÃ BẮN' : 'CÒN'],
          ['CÁNH HOA', xs.petals, `${vn(xs.petals * 100, 0)} %`],
          ['TÍN HIỆU', xs.sig === 'video' ? 1 : xs.sig === 'noise' ? 0.5 : 0, {none: 'CHƯA', noise: 'NHIỄU', video: 'ẢNH', low: '≈0', dead: 'MẤT'}[xs.sig]],
          ['DÒNG ẢNH', xs.lines / 78, `${vn(Math.floor(xs.lines), 0)} / 6.000`],
          ['MẶT TRỜI', 0.42, 'CAO 37,6° · TÂY TÂY BẮC'],
          ['ÁNH SÁNG', 0.013, '≈1 % TRỜI QUANG'],
        ];
        mark = chartMark(xs.lines, xs.s);
        tlK = xOf('surf', xs.s);
        tlKey = 'surf';
        const k = xs.lines / 78;
        stripImg.style.clipPath = `inset(0 ${((1 - k) * 100).toFixed(2)}% 0 0)`;
        stripNoise.style.opacity = xs.sig === 'noise' || xs.sig === 'low' ? '1' : '0';
        panoFill.style.width = `${Math.max(0.5, (xs.lines / 6000) * 570).toFixed(2)}px`;
        panoTxt.textContent = `${vn(Math.floor(xs.lines), 0)} / 6.000 CỘT · ${vn((xs.lines / 6000) * 100, 1)} %`;
        picTag.textContent = xs.sig === 'dead' ? 'IM LẶNG' : xs.sig === 'video' ? 'ĐANG NHẬN' : 'CHỜ';
        const now = Math.max(S0, Math.min(S1, xs.s));
        sigSvg.innerHTML = sigBase + `<line x1="${sx(now).toFixed(1)}" x2="${sx(now).toFixed(1)}" y1="2" y2="24" stroke="${C.ink}" stroke-width="1.4"/>`;
        picTxt.innerHTML = `Trạm ghi lên <b style="color:${C.ink}">tàu quỹ đạo</b>; không có đường thẳng về Trái Đất. Thứ còn lại: một nền xám không chi tiết. Phân tích năm 2024 cho thấy cả tín hiệu dài ít nhất 62 giây, nhưng ảnh sạch chỉ ≈19,5 giây. <span class="sm" style="font-size:7.6px">CÁC NGUỒN GHI 14,5 S / 20 S · ẢNH PHÓNG TO LÀ MINH HỌA</span>`;
      } else {
        const R = RANGES[seq];
        clock.textContent = `${hms(x.c)} UTC · ${x.c < EV.td ? 'CÒN ' + mmss(EV.td - x.c) + ' TỚI LÚC CHẠM ĐẤT' : 'ĐÃ CHẠM ĐẤT ' + mmss(x.c - EV.td)}`;
        phase.textContent = PHASE[x.phase] ?? '';
        if (seq === 'entry') {
          const [px, py] = xyOf(x);
          dia.innerHTML = entryBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
          tag02.innerHTML = 'VÀO KHÍ QUYỂN<span class="tag">MÔ HÌNH: GÓC, KHÔNG KHÍ</span>';
          rows = [
            ['ĐỘ CAO', Math.sqrt(x.h / 110e3), `${vn(x.h / 1000, 1)} km`],
            ['VẬN TỐC', x.v / 5800, `${vn(x.v / 1000, 2)} km/s`],
            ['MACH', x.mach / 30, vn(x.mach, 1)],
            ['GIA TỐC HÃM', x.accG / 4, `${vn(x.accG, 1)} g`],
            ['NHIỆT NÓN', x.heat / (s.heatMax || 1), x.heat > 0 ? 'NÓNG RỰC' : '—'],
            ['CÒN PHẢI BAY', x.toGo / X_LAND, `${vn(x.toGo / 1000, 0)} km`],
          ];
          mark = chartMark(x.accG, x.c);
        } else {
          const D = seq === 'chute' ? chuteD : landD;
          const xx = D.px(Math.max(R[0], Math.min(R[1], x.c)));
          dia.innerHTML = D.base + `<circle cx="${xx.toFixed(1)}" cy="${D.py(x.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
          if (seq === 'chute') {
            tag02.innerHTML = 'TRÊN DÙ<span class="tag">TÍCH PHÂN MÔ HÌNH</span>';
            rows = [
              ['ĐỘ CAO', x.h / 16000, `${vn(x.h, 0)} m`],
              ['VẬN TỐC', x.v / 800, `${vn(x.v, 0)} m/s`],
              ['MACH', x.mach / 3.5, vn(x.mach, 2)],
              ['DÙ MỒI 13 M²', x.pilot >= 0 ? 1 : 0, x.pilot >= 0 ? 'ĐÃ BUNG' : 'TRONG HỘP'],
              ['DÙ CHÍNH 140 M²', x.disreef >= 0 ? 1 : x.cut >= 0 ? 0.3 : 0, x.disreef >= 0 ? 'MỞ HẾT' : x.cut >= 0 ? 'THU NHỎ' : 'TRONG HỘP'],
              ['NÓN HÃM', x.cone >= 0 ? 0 : 1, x.cone >= 0 ? 'ĐÃ BỎ' : 'CÒN GẮN'],
            ];
            mark = chartMark(x.v, x.c);
          } else {
            tag02.innerHTML = 'HẠ CÁNH<span class="tag">MÔ HÌNH: LỰC HÃM</span>';
            rows = [
              ['ĐỘ CAO', Math.min(1, x.h / 300), `${vn(x.h, 0)} m`],
              ['VẬN TỐC', x.v / 80, `${vn(x.v, 1)} m/s`],
              ['ĐỘNG CƠ HÃM', x.motor >= 0 && x.release < 0 ? 1 : 0, x.motor >= 0 ? (x.release >= 0 ? 'XONG' : 'ĐANG ĐỐT') : 'CHỜ'],
              ['DÙ', x.motor >= 0 ? 0 : 1, x.motor >= 0 ? 'BỊ KÉO RA XA' : 'TREO'],
              ['TRẠM', x.release >= 0 ? 0 : 1, x.ground ? 'ĐÃ CHẠM ĐẤT' : x.release >= 0 ? 'RƠI TỰ DO' : 'CÒN TREO'],
              ['CHẠM ĐẤT', x.ground ? 1 : 0, x.ground ? `≈${vn(V_TD, 0)} m/s (MH)` : 'CHƯA'],
            ];
            mark = chartMark(x.v, x.c);
          }
        }
        tlK = xOf(seq, x.c);
      }
      tlTime.textContent = {
        arrive: '02/12/1971 · TÁCH 09:14 UTC · ĐỘNG CƠ RẮN 09:29 · VÀO KHÍ QUYỂN SAU ≈4,5 GIỜ',
        entry: `02/12/1971 · VÀO KHÍ QUYỂN ≈${hms(T.entry).slice(0, 5)} (MÔ HÌNH; NGUỒN 13:44–13:47) · GẦN 5,8 KM/S`,
        chute: `02/12/1971 · DÙ MỒI ${hms(EV.pilot)} · MỞ HẾT ${hms(EV.disreef)} · BỎ NÓN ${hms(EV.cone)} (MÔ HÌNH)`,
        land: '02/12/1971 · CHẠM ĐẤT 13:50:35 UTC (NSSDC) · HỐ PTOLEMAEUS 45° NAM, 158° TÂY',
        surf: '02/12/1971 · TRUYỀN TỪ 13:52:05 · BÃO BỤI TOÀN CẦU · ẢNH CHỈ GỬI ĐƯỢC LÊN TÀU QUỸ ĐẠO',
        tour: '02/12/1971 · TRUYỀN TỪ 13:52:05 · BÃO BỤI TOÀN CẦU · ẢNH CHỈ GỬI ĐƯỢC LÊN TÀU QUỸ ĐẠO',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      chartT.textContent = CHT[cseq];
      chart.innerHTML = CH[cseq].base + mark;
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
      if (tickMode !== tlKey) {
        tickMode = tlKey;
        ticks.innerHTML = TICKS[tlKey];
      }
      tlFill.style.width = `${(tlK * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + tlK * TL.w).toFixed(1)}px`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const exx = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
export {findH, AIR};
