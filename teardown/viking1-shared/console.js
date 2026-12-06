// The Viking 1 Lander console at 1600 x 900, in Vietnamese (Magellan's layout): header; 01 the clock, the phase and a
// diagram per sequence (entry: the path to scale in altitude and distance, exaggerated 2x vertically; the chute and the
// landing: altitude against time with the events; the first picture: the camera's scan seen from above); 02 readouts
// with a chart; 03 the part card; 04 sequence; 05 parts; 06 views; 07 display; the first picture itself, revealed
// column by column as the camera scanned it; the timeline along the bottom; labels with leaders; the closing card.
import {edlAt, EV, hms, mmss, PEAK_G, PIC1, S0, surfAt, T_ENTRY, TD_IDLE, vn, X_LAND} from './mission.js';
import {FIRST} from './pictures.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['legs', 'descent', 'power', 'comms', 'cameras', 'sampler', 'science'];
export const PART_LABEL = {legs: 'CHÂN', descent: 'ĐỘNG CƠ', power: 'PIN HẠT NHÂN', comms: 'ĂNG-TEN', cameras: 'MÁY ẢNH', sampler: 'CÁNH TAY', science: 'BÊN TRONG'};
export const VIEWS = ['hero', 'wide', 'top', 'low'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', low: 'SÁT ĐẤT'};
export const DISPLAY = ['labels', 'section', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', orbit: 'XOAY'};
export const SEQS = ['entry', 'chute', 'land', 'surf'];
export const SEQ_LABEL = {entry: 'VÀO KHÍ QUYỂN', chute: 'BUNG DÙ', land: 'HẠ CÁNH', surf: 'ẢNH ĐẦU TIÊN'};
export const RANGES = {entry: [T_ENTRY - 60, EV.mortar], chute: [EV.mortar - 5, EV.ign], land: [EV.ign - 3, EV.td + 10], surf: [0, 420]};
export const EDL_SEQS = new Set(['entry', 'chute', 'land']);

export const CARD = {
  all: {t: 'Viking 1 · tàu đổ bộ', d: 'Ngày 20/7/1976 nó chạm đất ở đồng bằng Chryse với 2,5 m/s: tàu đầu tiên làm việc lâu dài trên mặt Sao Hỏa. Hai máy ảnh, một cánh tay múc đất, ba thí nghiệm tìm sự sống, một trạm thời tiết. Sống 6 năm 4 tháng nhờ hai pin hạt nhân.', s: [['≈610 kg', 'KHI CHẠM ĐẤT'], ['2,21 m', 'TAM GIÁC CHÂN'], ['≈2 m', 'CAO TỚI CHẢO']]},
  legs: {t: 'Ba chân hạ cánh', d: 'Mỗi chân là một thanh chính có ống giảm chấn bằng tổ ong nhôm bóp méo được, cộng một khung chữ A đỡ đế chân. Ba đế tạo thành tam giác đều cạnh 2,21 m. Gập lại trong vỏ, 7 giây sau khi bỏ lá chắn thì lò xo bật ra và khoá. Lúc chạm đất ống giảm chấn lún khoảng 7,6 cm.', s: [['2,21 m', 'CẠNH TAM GIÁC'], ['≈30 cm', 'ĐẾ CHÂN (ƯỚC)'], ['22 cm', 'GẦM CÁCH ĐẤT']]},
  descent: {t: 'Ba động cơ hạ cánh', d: 'Ba động cơ hydrazine, mỗi chiếc tối đa 2.667 N, điều chỉnh được từ 276 N. Mỗi động cơ có 18 vòi nhỏ xoè rộng để luồng khí không cày nát đất ở nơi các thí nghiệm sẽ múc. Hai bình cầu chứa 84 kg hydrazine; khi chạm đất còn dư 12,8 kg. Bốn động cơ nhỏ giữ hướng quay.', s: [['3 × 18', 'VÒI PHUN'], ['2.667 N', 'MỖI ĐỘNG CƠ'], ['46 s', 'ĐỐT TỚI ĐẤT']]},
  power: {t: 'Hai pin hạt nhân SNAP-19', d: 'Mỗi pin là một khối plutonium-238 toả 675 W nhiệt; cặp nhiệt điện biến khoảng 6 % thành điện: cả hai cho chừng 70 W tới máy. Nhiệt thừa được dẫn vào thân để giữ ấm qua đêm −86 °C. Nắp chắn gió có vây che mỗi pin. Bên trong (cắt lớp): kích thước là mô hình.', s: [['2 × 675 W', 'NHIỆT'], ['≈70 W', 'ĐIỆN'], ['6 NĂM', 'HOẠT ĐỘNG']]},
  comms: {t: 'Ăng-ten', d: 'Chảo S-band ≈76 cm trên cột hai trục quay theo Trái Đất, nói thẳng về nhà ở 250–1.000 bit/s. Ăng-ten UHF chữ thập trên tấm lưới gửi lên tàu quỹ đạo ở 4 hoặc 16 kbit/s, đường chính cho ảnh. Thêm một ăng-ten S-band thấp để nhận lệnh dự phòng.', s: [['16 kbit/s', 'LÊN QUỸ ĐẠO'], ['≈76 cm', 'CHẢO (ƯỚC)'], ['20 W', 'MÁY PHÁT']]},
  cameras: {t: 'Hai máy ảnh quét', d: 'Không có phim, không có ma trận điểm ảnh: gương gật lên xuống quét một cột dọc lên 12 điốt quang, rồi cả đầu xoay một chút sang cột kế tiếp. Ảnh hiện từ trái sang phải. Hai máy đặt cao 1,3 m, cách nhau 0,8 m để chụp ảnh nổi khu vực cánh tay múc đất.', s: [['1,3 m', 'ĐỘ CAO'], ['0,04°', 'MỖI ĐIỂM'], ['6 BIT', '64 MỨC XÁM']]},
  sampler: {t: 'Cánh tay múc đất', d: 'Một dải thép cuộn trong hộp, khi đẩy ra tự cong lại thành ống dài tới 3,05 m. Đầu múc có xẻng, răng cào và nam châm. Nó múc đất trong khoảng 12 m² trước mặt tàu rồi đổ vào phễu của ba thí nghiệm. Ngày thứ 2 chốt khoá bị kẹt; ngày thứ 5 mới gỡ được.', s: [['3,05 m', 'TẦM VỚI'], ['≈12 m²', 'VÙNG MÚC'], ['28/7/1976', 'MẪU ĐẦU']]},
  science: {t: 'Bên trong thân', d: 'Thân sáu cạnh bằng nhôm, các cạnh 1,09 và 0,56 m. Trong đó: máy sắc ký khí – khối phổ tìm chất hữu cơ, khối thí nghiệm sinh học (ba phép thử sự sống), máy huỳnh quang tia X, hai máy tính dự phòng nhau, băng từ 40 Mbit, bốn pin NiCd. Cắt lớp: vị trí bên trong là minh hoạ.', s: [['≈91 kg', 'KHOA HỌC'], ['18.432', 'TỪ NHỚ MÁY TÍNH'], ['40 Mbit', 'BĂNG TỪ']]},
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
.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const T8 = (x, y, s, fill = C.mute, size = 6.8) => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="JetBrains Mono">${s}</text>`;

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
  // the badge: the body, three legs, the dish
  add(`<svg style="position:absolute;left:14px;top:14px" width="60" height="58" viewBox="0 0 60 58"><path d="M18 30h24l4 8H14z" fill="#fff"/><path d="M16 38L6 52M44 38l10 14M30 38v14" stroke="#fff" stroke-width="3"/><path d="M2 53h9M49 53h9M26 53h9" stroke="#fff" stroke-width="3"/><path d="M36 30V18" stroke="#fff" stroke-width="2"/><path d="M28 10a10 10 0 0 0 16 8z" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">VL-1</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Viking 1 · tàu đổ bộ <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · MARTIN MARIETTA · PHÓNG 20/08/1975 · TITAN IIIE-CENTAUR · ĐÁP XUỐNG SAO HỎA 20/07/1976</div>`);
  add(`<div class="sm" style="position:absolute;left:990px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1258px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1322px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">6 NĂM</div>`);
  add(`<div style="position:absolute;left:1440px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1454px;top:34px;line-height:14px;letter-spacing:2px">HOẠT ĐỘNG<br>TRÊN MẶT ĐẤT<br>SAO HỎA</div>`);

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
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10px;line-height:1.44;color:#4b555e"></div>`);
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
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:8px;letter-spacing:.2px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.3px;font-size:8.4px">SỐ LIỆU NASA CR-145148, TP-1793, BLDT, NSSDC · ẢNH: NASA/JPL · BẢN ĐỒ: SOLAR SYSTEM SCOPE (CC BY 4.0) · ĐÁ, BỤI, ĐỘ DÀY THÂN, VỊ TRÍ BÊN TRONG, LUẬT DẪN ĐƯỜNG: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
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

  // ------------------------------------------------------------ the first picture, column by column
  const pic = add(`<div style="position:absolute;left:392px;top:548px;width:860px;height:190px;display:none"></div>`);
  pic.appendChild(el(`<div class="cp" style="left:0;top:0;width:860px;height:190px"></div>`));
  pic.appendChild(el(`<div class="ph" style="left:14px;top:13px"><i></i>ẢNH ĐẦU TIÊN TỪ MẶT ĐẤT SAO HỎA</div>`));
  const picTag = el(`<div class="pn" style="right:14px;top:15px"></div>`);
  pic.appendChild(picTag);
  const picImg = el(`<img src="${FIRST}" style="position:absolute;left:14px;top:38px;width:416px;height:148px;object-fit:cover;filter:contrast(1.05)">`);
  const picMask = el(`<div style="position:absolute;left:14px;top:38px;width:416px;height:148px;background:#0d0f12;transform-origin:100% 50%"></div>`);
  const picScan = el(`<div style="position:absolute;top:38px;width:2px;height:148px;background:${C.or};box-shadow:0 0 6px ${C.or}"></div>`);
  pic.append(picImg, picMask, picScan);
  const picTxt = el(`<div style="position:absolute;left:446px;top:40px;width:400px;font-size:10.4px;line-height:1.5;color:#4b555e"></div>`);
  pic.appendChild(picTxt);

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:340px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">20/07/1976 · CHRYSE PLANITIA · 22,5° BẮC, 48° TÂY</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Sống 6 năm 4 tháng trên Sao Hỏa</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">THÁNG 11/1982, MỘT LỆNH SỬA PIN GHI ĐÈ LÊN DỮ LIỆU HƯỚNG ĂNG-TEN · CHẢO QUAY KHỎI TRÁI ĐẤT MÃI MÃI</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // entry: altitude against distance flown, to scale in both (the altitude x2 so the curve reads)
  const XD = {x0: 4, x1: 250, y0: 150, k: 246 / X_LAND, ky: (2 * 246) / X_LAND};
  const xyOf = (e) => [XD.x0 + e.x * XD.k, XD.y0 - e.h * XD.ky];
  let entryBase = `<line x1="${XD.x0}" x2="${XD.x1}" y1="${XD.y0}" y2="${XD.y0}" stroke="${C.mars}" stroke-width="1.4"/>`;
  {
    let d = '';
    for (let s = T_ENTRY; s <= EV.td; s += 2) {
      const [x, y] = xyOf(edlAt(s));
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    entryBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [s, t, dy] of [[EV.peak, 'GIẢM TỐC MẠNH NHẤT', -8], [EV.mortar, 'BUNG DÙ', -10]]) {
      const [x, y] = xyOf(edlAt(s));
      entryBase += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(x - 40, y + dy, t, C.mute, 6);
    }
    entryBase += T8(0, 166, `ĐƯỜNG BAY THEO TỈ LỆ · ${vn(X_LAND / 1000, 0)} KM TỪ MÉP KHÍ QUYỂN`);
    entryBase += T8(0, 176, 'ĐỘ CAO PHÓNG ĐẠI 2 LẦN · TÍCH PHÂN TỪ 243,8 KM, 4,61 KM/S');
    entryBase += T8(0, 186, 'LỰC NÂNG L/D 0,18 · HỆ SỐ ĐẠN ĐẠO: MÔ HÌNH');
  }
  // chute and landing: altitude against time with the events
  const tProf = (R, hMax, marks, notes) => {
    const px = (s) => 8 + ((s - R[0]) / (R[1] - R[0])) * 240;
    const py = (h) => 150 - (Math.max(0, h) / hMax) * 140;
    let b = `<line x1="8" x2="248" y1="150" y2="150" stroke="${C.mars}" stroke-width="1.4"/>`;
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 200;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(edlAt(s).h).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    for (const [s, t, dx, dy] of marks) {
      const x = px(s);
      const y = py(edlAt(s).h);
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(x + dx, y + dy, t, C.mute, 6);
    }
    notes.forEach((n, i) => (b += T8(0, 166 + i * 10, n)));
    return {base: b, px, py};
  };
  const chuteD = tProf(RANGES.chute, 6000, [[EV.mortar, 'BUNG DÙ 5,9 KM', 6, 2], [EV.shell, 'BỎ LÁ CHẮN', 6, 4], [EV.legs, 'BẬT CHÂN', 6, 6], [EV.ign, 'MỒI ĐỘNG CƠ', -40, -6]], ['ĐỘ CAO THEO THỜI GIAN · 62 GIÂY TRÊN DÙ', 'DÙ 16 M ĐÃ ĐẠT TỐC ĐỘ RƠI ĐỀU ≈53 M/S', 'GIÓ ĐẨY NGANG ≈26 M/S (KHÔNG VẼ)']);
  const landD = tProf(RANGES.land, 1800, [[EV.ign, 'MỒI 1,5 KM', 6, 2], [EV.ign + TD_IDLE, 'ĐẨY MẠNH', 6, 2], [EV.cv, 'ĐỀU 2,5 M/S TỪ 19 M', -70, -8], [EV.td, 'CHẠM ĐẤT', -30, -8]], ['ĐỘ CAO THEO THỜI GIAN · 46 GIÂY ĐỐT', 'LUẬT GIẢM TỐC: MÔ HÌNH · MỐC GIỜ VÀ TỐC ĐỘ: THẬT', '']);
  // surf: the lander from above, the camera's 60 deg scan sweeping toward footpad 3
  const surfBase = (() => {
    const k = 46;
    const cx = 127;
    const cy = 78;
    const P = (x, z) => [cx + x * k, cy + z * k];
    let b = '';
    // the body: the 2.21 m triangle with 0.56 m cut off each corner (legs at the corners, azimuth 0, 120, 240)
    const cor = (k) => [Math.sin((k * 2 * Math.PI) / 3) * 1.276, Math.cos((k * 2 * Math.PI) / 3) * 1.276];
    const hex = [];
    for (let k = 0; k < 3; k++) {
      const c = cor(k);
      const n = cor(k + 1);
      const e = [(n[0] - c[0]) / 2.21, (n[1] - c[1]) / 2.21];
      hex.push(P(c[0] + e[0] * 0.56, c[1] + e[1] * 0.56), P(n[0] - e[0] * 0.56, n[1] - e[1] * 0.56));
    }
    b += `<path d="M${hex.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="#e8dcc3" stroke="${C.ink}" stroke-width=".8"/>`;
    for (let i = 0; i < 3; i++) {
      const a = i * 120 * (Math.PI / 180);
      const [x, y] = P(Math.sin(a) * 1.276, Math.cos(a) * 1.276);
      b += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#fff" stroke="${C.ink}" stroke-width=".8"/>` + T8(x + 7, y + 3, `CHÂN ${i + 1}`, C.mute, 6);
    }
    return {b, P};
  })();
  const surfDia = (k) => {
    // camera 2 at (-0.4, -0.66) in the lander frame (x right, z down on the page: a view from above); the scan turns
    // clockwise (to the right) through 60 deg and ends on footpad 3 at azimuth 240
    const [ox, oy] = surfBase.P(-0.4, -0.66);
    const end = Math.atan2(-0.638 + 0.66, -1.105 + 0.4);
    const start = end - Math.PI / 3;
    const L = 72;
    const pt = (a) => [(ox + Math.cos(a) * L).toFixed(1), (oy + Math.sin(a) * L).toFixed(1)];
    const fan = (u0, u1, op) => `<path d="M${ox.toFixed(1)} ${oy.toFixed(1)}L${pt(u0).join(' ')}A${L} ${L} 0 0 1 ${pt(u1).join(' ')}Z" fill="${C.or}" opacity="${op}"/>`;
    const now = start + (end - start) * k;
    let b = surfBase.b + fan(start, end, 0.1);
    if (k > 0) b += fan(start, now, 0.22);
    b += `<line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${pt(now)[0]}" y2="${pt(now)[1]}" stroke="${C.or}" stroke-width="1.6"/>`;
    b += `<circle cx="${ox.toFixed(1)}" cy="${oy.toFixed(1)}" r="3" fill="${C.ink}"/>` + T8(ox + 6, oy - 6, 'MÁY ẢNH 2', C.ink, 6);
    b += T8(0, 166, 'NHÌN TỪ TRÊN · MÁY QUÉT 60° SANG PHẢI');
    b += T8(0, 176, 'KẾT THÚC Ở CHÂN 3 CỦA CHÍNH NÓ');
    b += T8(0, 186, 'BÁO CÁO CR-145148 GHI CHÂN 3; CHÚ THÍCH ẢNH NASA GHI CHÂN 2');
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
    entry: chartOf(RANGES.entry, (s) => edlAt(s).accG, 8, [2, 4, 6, 8], [[T_ENTRY, '243 KM'], [EV.peak, 'ĐỈNH'], [EV.mortar, 'DÙ']], (v) => `${v}g`),
    chute: chartOf(RANGES.chute, (s) => edlAt(s).v, 240, [80, 160, 240], [[EV.mortar, 'DÙ'], [EV.shell, 'LÁ CHẮN'], [EV.ign, 'ĐỘNG CƠ']], (v) => `${v}`),
    land: chartOf(RANGES.land, (s) => edlAt(s).engines * 100, 100, [25, 50, 75, 100], [[EV.ign, 'MỒI'], [EV.ign + TD_IDLE, 'ĐẨY'], [EV.td, 'CHẠM']], (v) => `${v}%`),
    surf: chartOf(RANGES.surf, (s) => surfAt(s).pic1 * 100, 100, [50, 100], [[0, 'CHẠM'], [PIC1.start, '+25 S'], [368, 'ẢNH 2']], (v) => `${v}%`),
  };
  const CHT = {entry: 'GIA TỐC HÃM · g TRÁI ĐẤT', chute: 'VẬN TỐC · M/S', land: 'LỰC ĐẨY BA ĐỘNG CƠ · % TỐI ĐA', surf: 'ẢNH ĐẦU TIÊN ĐÃ QUÉT · %'};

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
    entry: tickSet([[T_ENTRY, 'MÉP KHÍ QUYỂN'], [EV.h44, '44 KM'], [EV.peak, `${vn(PEAK_G, 1)} g`], [EV.mortar, 'BUNG DÙ']], RANGES.entry),
    chute: tickSet([[EV.mortar, 'BUNG DÙ'], [EV.shell, 'BỎ LÁ CHẮN'], [EV.legs, 'BẬT CHÂN'], [EV.ign, 'MỒI ĐỘNG CƠ']], RANGES.chute),
    land: tickSet([[EV.ign, 'MỒI'], [EV.ign + 2, 'NHẢ DÙ'], [EV.cv, '19 M'], [EV.td, 'CHẠM ĐẤT']], RANGES.land),
    surf: tickSet([[0, 'CHẠM ĐẤT'], [PIC1.start, 'ẢNH 1'], [300, 'TRẠM THỜI TIẾT'], [368, 'ẢNH 2']], RANGES.surf),
  };
  let tickMode = '';
  const xOf = (seq, v) => {
    const R = RANGES[seq];
    return (Math.max(R[0], Math.min(R[1], v)) - R[0]) / (R[1] - R[0]);
  };
  const tOfX = (seq, k) => RANGES[seq][0] + k * (RANGES[seq][1] - RANGES[seq][0]);
  const PHASE = {
    coast: 'SẮP CHẠM MÉP KHÍ QUYỂN',
    entry: 'LÁ CHẮN 3,5 M ĐI ĐẦU · BAY NGHIÊNG 11° ĐỂ TẠO LỰC NÂNG',
    chute: 'CỐI PHÓNG BẮN DÙ RA KHI CÒN NHANH HƠN TIẾNG ĐỘNG (MACH 1,1)',
    chute2: 'LÁ CHẮN NHIỆT RƠI ĐI · TREO DƯỚI DÙ 16 M',
    ign: 'BA ĐỘNG CƠ MỒI LỬA · 2 GIÂY SAU NHẢ DÙ VÀ VỎ SAU',
    descent: 'BAY XUỐNG BẰNG ĐỘNG CƠ, LỰC ĐẨY ≈50 %',
    cv: 'TỪ ĐỘ CAO 19 M: GIỮ ĐỀU 2,5 M/S',
    td: 'CHẠM ĐẤT · CÔNG TẮC Ở CHÂN TẮT ĐỘNG CƠ',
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
      const edl = EDL_SEQS.has(seq);
      date.textContent = '20/07/1976';
      let rows;
      let mark = '';
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      pic.style.display = seq === 'surf' && !s.focus ? 'block' : 'none';
      if (edl) {
        clock.textContent = `${hms(S0, x.s)} UTC · ${x.s < EV.td ? 'CÒN ' + mmss(EV.td - x.s) + ' TỚI LÚC CHẠM ĐẤT' : 'ĐÃ CHẠM ĐẤT ' + mmss(x.s - EV.td)}`;
        phase.textContent = PHASE[x.phase];
        if (seq === 'entry') {
          const [px, py] = xyOf(x);
          dia.innerHTML = entryBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
          tag02.innerHTML = 'VÀO KHÍ QUYỂN<span class="tag">MÔ HÌNH: β</span>';
          rows = [
            ['ĐỘ CAO', Math.sqrt(x.h / 244e3), `${vn(x.h / 1000, 1)} km`],
            ['VẬN TỐC', x.v / 4800, `${vn(x.v / 1000, 2)} km/s`],
            ['GIA TỐC HÃM', x.accG / 8, `${vn(x.accG, 1)} g`],
            ['NHIỆT LÁ CHẮN', x.heat / s.heatMax, x.heat / s.heatMax > 0.02 ? `${vn((x.heat / s.heatMax) * 100, 0)} % ĐỈNH` : '—'],
            ['GÓC BAY', Math.abs(x.gamma) / 1.57, `${vn((x.gamma * 180) / Math.PI, 1)}°`],
            ['CÒN PHẢI BAY', x.toGo / X_LAND, `${vn(x.toGo / 1000, 0)} km`],
          ];
          mark = chartMark(x.accG, x.s);
        } else {
          const D = seq === 'chute' ? chuteD : landD;
          const xx = D.px(Math.max(RANGES[seq][0], Math.min(RANGES[seq][1], x.s)));
          dia.innerHTML = D.base + `<circle cx="${xx.toFixed(1)}" cy="${D.py(x.h).toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
          if (seq === 'chute') {
            tag02.innerHTML = 'TRÊN DÙ<span class="tag">TÍCH PHÂN</span>';
            rows = [
              ['ĐỘ CAO', x.h / 6000, `${vn(x.h, 0)} m`],
              ['VẬN TỐC', x.v / 240, `${vn(x.v, 0)} m/s`],
              ['DÙ', x.chute, x.chute >= 1 ? 'ĐÃ BUNG 16 M' : x.chute > 0 ? 'ĐANG BUNG' : 'TRONG CỐI'],
              ['LÁ CHẮN NHIỆT', x.shellAway > 0 ? 0 : 1, x.shellAway > 0 ? 'ĐÃ RƠI' : 'CÒN GẮN'],
              ['CHÂN', x.legs, x.legs >= 1 ? 'ĐÃ KHOÁ' : x.legs > 0 ? 'ĐANG BẬT' : 'GẬP'],
              ['GIA TỐC', x.accG / 3, `${vn(x.accG, 2)} g`],
            ];
            mark = chartMark(x.v, x.s);
          } else {
            tag02.innerHTML = 'HẠ CÁNH<span class="tag">MÔ HÌNH: LUẬT GIẢM TỐC</span>';
            rows = [
              ['ĐỘ CAO', x.h / 1800, `${vn(x.h, 0)} m`],
              ['TỐC ĐỘ RƠI', x.v / 70, `${vn(x.v, 1)} m/s`],
              ['LỰC ĐẨY', x.engines, `${vn(x.engines * 100, 0)} %`],
              ['DÙ + VỎ SAU', x.chuteAway > 0 ? 0 : 1, x.chuteAway > 0 ? 'ĐÃ NHẢ' : 'CÒN TREO'],
              ['GIÓ NGANG', 0.37, '≈26 m/s'],
              ['CHẠM ĐẤT', x.ground ? 1 : 0, x.ground ? '2,5 m/s' : 'CHƯA'],
            ];
            mark = chartMark(x.engines * 100, x.s);
          }
        }
      } else {
        clock.textContent = `${hms(S0 + EV.td, x.s)} UTC · SAU KHI CHẠM ĐẤT ${mmss(x.s)}`;
        phase.textContent = x.pic1 >= 1 ? 'ẢNH 1 XONG · CỘT KHÍ TƯỢNG DỰNG LÊN · CHỜ ẢNH TOÀN CẢNH' : x.pic1 > 0 ? 'MÁY ẢNH 2 ĐANG QUÉT, TỪNG CỘT MỘT' : 'BỤI ĐANG LẮNG · CHỜ 25 GIÂY';
        dia.innerHTML = surfDia(x.pic1);
        tag02.innerHTML = 'TRÊN MẶT ĐẤT<span class="tag">ƯỚC TÍNH: THỜI LƯỢNG QUÉT</span>';
        rows = [
          ['ẢNH 1', x.pic1, `${vn(x.pic1 * 100, 0)} %`],
          ['GÓC ĐÃ QUÉT', x.pic1, `${vn(x.pic1 * 60, 0)}° / 60°`],
          ['ĐƯỜNG TRUYỀN', 1, '16 kbit/s'],
          ['TRẠM THỜI TIẾT', x.meteo, x.meteo >= 1 ? 'ĐÃ DỰNG' : x.meteo > 0 ? 'ĐANG DỰNG' : 'GẬP'],
          ['KHÔNG KHÍ', 0.3, '−32 °C'],
          ['ÁP SUẤT', 0.08, '≈7–8 mbar'],
        ];
        mark = chartMark(x.pic1 * 100, x.s);
        const k = x.pic1;
        picMask.style.transform = `scaleX(${(1 - k).toFixed(4)})`;
        picScan.style.left = `${(14 + 416 * k).toFixed(1)}px`;
        picScan.style.opacity = k > 0 && k < 1 ? '1' : '0';
        picTag.textContent = k >= 1 ? 'XONG' : `${vn(k * 100, 0)} %`;
        picTxt.innerHTML = `<b style="color:${C.ink}">25 giây sau khi chạm đất</b>, máy ảnh 2 bắt đầu quét: một cột dọc, xoay nhích một chút, cột tiếp theo. 60° sang phải, kết thúc ở chính chân đáp của nó: bụi còn đọng trên đế chân. Ảnh đi qua tàu quỹ đạo ở 16 kbit/s; tín hiệu tới Trái Đất 19 phút sau.<br><span class="sm" style="font-size:8px">ẢNH THẬT: NASA/JPL · THỜI LƯỢNG QUÉT ≈4,8 PHÚT LÀ ƯỚC TÍNH TỪ TỐC ĐỘ TRUYỀN</span>`;
      }
      tlTime.textContent = {
        entry: '20/07/1976 · TÁCH KHỎI TÀU QUỸ ĐẠO 08:32 UTC · BUNG DÙ 11:51:18 · TRÁI ĐẤT NHẬN TIN 12:12',
        chute: '20/07/1976 · BUNG DÙ 11:51:18 · BỎ LÁ CHẮN +7 S · BẬT CHÂN +14 S · MỒI ĐỘNG CƠ 11:52:20 UTC',
        land: '20/07/1976 · MỒI ĐỘNG CƠ 11:52:20 · CHẠM ĐẤT 11:53:06 UTC · TÍN HIỆU TỚI TRÁI ĐẤT 19 PHÚT SAU',
        surf: '20/07/1976 · CHRYSE PLANITIA 22,5° BẮC, 48° TÂY · 16:13 GIỜ ĐỊA PHƯƠNG · MẶT TRỜI CAO ≈32°',
      }[seq];
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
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
