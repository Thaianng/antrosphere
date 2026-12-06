// The Hubble console at 1600 x 900, in Vietnamese (Soyuz 37's layout): header; 01 the clock, the phase and a diagram per
// sequence (orbit: the Earth and the 470 km orbit to scale; light: the optical path drawn as the light runs; flaw: the
// edge error against the radius; sun: the Sun's angle on a polar plot with the 35 and 20 deg rings); 02 readouts with a
// chart (orbit: the altitude since 1990 and the forecast; light: metres against nanoseconds; flaw: the 70 % light radius
// by year; sun: the Sun's angle and the door); 03 the part card; 04-07 buttons; the timeline; labels with leaders; the
// caption line.
import {FLAW, LIGHT, ORB, SLEW, flawAt, sunAt} from './mission.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', red: '#c8102e'};
export const PARTS = ['ota', 'si', 'eq', 'wings', 'hga', 'door'];
export const PART_LABEL = {ota: 'GƯƠNG', si: 'THIẾT BỊ', eq: 'KHOANG MÁY', wings: 'CÁNH PIN', hga: 'ĂNG-TEN', door: 'CỬA KHẨU'};
export const VIEWS = ['hero', 'wide', 'front', 'aft'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', front: 'TỪ PHÍA TRƯỚC', aft: 'TỪ PHÍA SAU'};
export const DISPLAY = ['labels', 'section', 'light', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', light: 'TIA SÁNG', orbit: 'XOAY'};
export const SEQS = ['orbit', 'light', 'flaw', 'sun'];
export const SEQ_LABEL = {orbit: 'QUỸ ĐẠO', light: 'ÁNH SÁNG', flaw: 'GƯƠNG LỖI', sun: 'CỬA TỰ ĐÓNG'};
export const RANGES = {orbit: [0, 900], light: [0, 80], flaw: [FLAW.launch, FLAW.end], sun: [0, Math.ceil(SLEW.dur)]};

export const CARD = {
  all: {t: 'Kính viễn vọng Hubble', d: 'Phóng ngày 24/4/1990 trên tàu con thoi Discovery. Dài 13,2 m, nặng khoảng 12 tấn. Gương 2,4 m nhìn từ tử ngoại tới cận hồng ngoại, ở trên lớp khí quyển làm nhòe ảnh. Phi hành gia đã 5 lần bay lên sửa và nâng cấp, lần cuối năm 2009.', s: [['13,2 m', 'CHIỀU DÀI'], ['≈12 tấn', 'KHỐI LƯỢNG'], ['2,4 m', 'GƯƠNG CHÍNH']]},
  ota: {t: 'Hai tấm gương', d: 'Kiểu Ritchey–Chrétien: gương chính 2,4 m hắt ánh sáng lên gương phụ 0,3 m, gương phụ hắt ngược xuống qua lỗ giữa gương chính. Tiêu cự 57,6 m gấp gọn trong ống 6,4 m. Gương chính bằng thủy tinh ULE lõi tổ ong, nặng 816 kg, phủ nhôm và MgF₂ mỏng cỡ 0,1 µm, luôn giữ ở 21 °C.', s: [['f/24', 'TỈ SỐ TIÊU CỰ'], ['57,6 m', 'TIÊU CỰ'], ['816 kg', 'GƯƠNG CHÍNH']]},
  si: {t: 'Các thiết bị khoa học', d: 'Sau gương chính, quanh tiêu điểm: bốn khoang dọc trục (ACS, COS, STIS, và NICMOS nay đã nghỉ) và các khoang hướng kính: camera WFC3 với tấm tản nhiệt trên vỏ, ba cảm biến dẫn đường FGS. Phi hành gia rút ra, lắp mới được: COS và WFC3 lên năm 2009.', s: [['0,007″', 'GIỮ HƯỚNG 24 GIỜ'], ['4 + 4', 'KHOANG'], ['2009', 'WFC3, COS']]},
  eq: {t: 'Khoang máy', d: 'Vòng 12 khoang quanh thân chứa khoảng 90 % đồ điện tử: máy tính, 6 pin NiH₂ (khoang 2 và 3), 4 bánh đà nặng 45 kg (khoang 6 và 9) để xoay cả kính mà không tốn nhiên liệu. Cửa khoang bọc chăn bạc cách nhiệt, vài khoang gắn tấm phản xạ NOBL lắp năm 2009.', s: [['12', 'KHOANG'], ['6', 'PIN NiH₂'], ['4 × 45 kg', 'BÁNH ĐÀ']]},
  wings: {t: 'Cánh pin SA3', d: 'Hai cánh cứng, mỗi cánh 7,1 × 2,6 m, nặng 290 kg, lắp năm 2002 thay cho đôi cánh cuộn dẻo cũ. Mỗi cánh quay quanh cần đỡ để đón Mặt Trời. Khi kính đi vào bóng Trái Đất, pin NiH₂ cấp điện.', s: [['7,1 × 2,6 m', 'MỖI CÁNH'], ['5.270 W', 'SAU 6 NĂM (DỰ TÍNH)'], ['2002', 'LẮP']]},
  hga: {t: 'Ăng-ten', d: 'Hai chảo ăng-ten độ lợi cao trên cần dài gửi dữ liệu khoa học qua vệ tinh chuyển tiếp TDRS. Mọi lệnh điều khiển đi qua hai ăng-ten nón mạ vàng (LGA) ở hai đầu kính. Khi phóng, hai cần ép sát thân.', s: [['2', 'CHẢO HGA'], ['2', 'NÓN LGA'], ['TDRS', 'TRẠM CHUYỂN TIẾP']]},
  door: {t: 'Cửa khẩu độ', d: 'Nắp nhôm tổ ong rộng khoảng 3 m, mặt ngoài phản xạ nắng, mặt trong sơn đen. Mở tối đa 105°. Nếu Mặt Trời lọt vào trong 35° quanh hướng nhìn, cửa tự đóng trong chưa đầy 60 giây và kín trước khi tới 20°, để nắng không chiếu thẳng vào gương và thiết bị.', s: [['≈3 m', 'ĐƯỜNG KÍNH'], ['105°', 'MỞ TỐI ĐA'], ['35°', 'NGƯỠNG ĐÓNG']]},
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
.cap{position:absolute;left:330px;width:940px;top:690px;text-align:center;font:600 17px/1.4 Inter,system-ui,sans-serif;color:${C.ink};letter-spacing:-.1px}
.dark .cap{color:#f4f6f8;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.note{position:absolute;left:800px;top:178px;transform:translateX(-50%);font:700 9px 'JetBrains Mono',monospace;letter-spacing:1.4px;color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.9);white-space:nowrap}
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
  // the badge: the telescope in profile (tube, door, arrays)
  add(`<svg style="position:absolute;left:12px;top:20px" width="64" height="50" viewBox="0 0 64 50"><rect x="6" y="18" width="18" height="16" fill="#fff"/><rect x="24" y="20" width="28" height="12" fill="#fff"/><path d="M52 20 L60 9" stroke="#fff" stroke-width="3"/><rect x="18" y="3" width="16" height="10" fill="none" stroke="#fff" stroke-width="2"/><rect x="18" y="39" width="16" height="10" fill="none" stroke="#fff" stroke-width="2"/><path d="M26 13V18M26 34V39" stroke="#fff" stroke-width="2"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:84px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">HST</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Kính Hubble <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · ESA · PHÓNG 24/04/1990 · STS-31 DISCOVERY · 5 LẦN SỬA CHỮA 1993–2009 · ĐANG HOẠT ĐỘNG</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1300px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1362px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">2,4 m</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">GƯƠNG<br>CHÍNH<br>AL + MgF₂</div>`);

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
    add(`<div style="position:absolute;left:150px;top:${y + 4}px;width:66px;height:4px;background:#e6eaee;border-radius:2px"></div>`);
    const f = add(`<div style="position:absolute;left:150px;top:${y + 4}px;height:4px;background:${C.or};border-radius:2px"></div>`);
    const v = add(`<div class="mo" style="position:absolute;right:${1600 - 296}px;top:${y - 2}px;font-size:11px;font-weight:700"></div>`);
    return {n, f, v};
  });
  add(`<div style="position:absolute;left:42px;top:634px;width:254px;height:1px;background:${C.line}"></div>`);
  const chartT = add(`<div class="sm" style="position:absolute;left:42px;top:642px"></div>`);
  const chart = add(`<svg style="position:absolute;left:42px;top:656px" width="254" height="76"></svg>`);

  // ------------------------------------------------------------ 03
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:9.8px;line-height:1.44;color:#4b555e"></div>`);
  add(`<div style="position:absolute;left:1327px;top:268px;width:232px;height:1px;background:${C.line}"></div>`);
  const cardS = [0, 1, 2].map((i) => {
    const x = 1327 + i * 80;
    if (i) add(`<div style="position:absolute;left:${x - 8}px;top:278px;width:1px;height:42px;background:${C.line}"></div>`);
    const v = add(`<div style="position:absolute;left:${x}px;top:280px;font-size:13px;font-weight:700;white-space:nowrap"></div>`);
    const n = add(`<div class="sm" style="position:absolute;left:${x}px;top:303px;font-size:7.4px;letter-spacing:.6px"></div>`);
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
      btn[`seq:${k}`] = add(`<div class="bt" style="left:${x.toFixed(1)}px;top:384px;width:${w.toFixed(1)}px;height:24px;padding:0;border:none;background:transparent;font-size:7.8px;letter-spacing:.2px">${SEQ_LABEL[k]}</div>`);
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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.2px;font-size:8.4px">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: NASA SM4 MEDIA GUIDE, BÁO CÁO ALLEN (NASA TM-103443), NASA SCIENCE, CELESTRAK · TRÁI ĐẤT: NASA BLUE MARBLE · VỊ TRÍ TRÊN TRÁI ĐẤT, ĐƯỜNG XOAY: MÔ HÌNH</div>`);
  add(`<div class="sm" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the caption, the note, the pointer
  const callWrap = add(`<div style="position:absolute;inset:0"></div>`);
  const callSvg = el(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = el(`<div data-callouts style="position:absolute;inset:0"></div>`);
  callWrap.append(callSvg, callG);
  const cap = add(`<div class="cap"></div>`);
  const note = add(`<div class="note"></div>`);
  // the image of one star (flaw sequence): a core and a halo; the halo holds the light the flawed edge sends astray
  const psfBox = add(`<div style="position:absolute;left:1000px;top:420px;width:270px;height:236px;border-radius:6px;background:rgba(10,12,16,.78);border:1px solid rgba(255,255,255,.14);opacity:0"></div>`);
  add(`<div class="sm" data-psf style="position:absolute;left:1014px;top:432px;color:#c9d0d6;opacity:0">ẢNH MỘT NGÔI SAO · MINH HỌA</div>`);
  const psfCv = add(`<canvas width="160" height="160" style="position:absolute;left:1014px;top:452px;width:160px;height:160px;opacity:0"></canvas>`);
  const psfTxt = add(`<div class="mo" style="position:absolute;left:1184px;top:462px;width:80px;font-size:9px;line-height:1.5;letter-spacing:.6px;color:#f4f6f8;white-space:normal;opacity:0"></div>`);
  const psfFoot = add(`<div class="sm" style="position:absolute;left:1014px;top:622px;color:#9aa4ad;font-size:7.6px;opacity:0">VÒNG TRẮNG: 0,1″ · 70 % ÁNH SÁNG PHẢI NẰM TRONG ĐÓ</div>`);
  const psfEls = [psfBox, psfCv, psfTxt, psfFoot, ...ui.querySelectorAll('[data-psf]')];
  const psfG = psfCv.getContext('2d');
  const psfImg = psfG.createImageData(160, 160);
  const drawPsf = (k) => {
    // 80 px per arcsecond; core sigma 0.04"; halo sigma 0.4" (MINH HỌA), the halo's share 0.8 k
    const ppa = 80;
    const sc = 0.04;
    const sh = 0.3;
    const fh = 0.85 * k;
    const ac = (1 - fh) / (sc * sc);
    const ah = fh / (sh * sh);
    const peak = ac + ah;
    for (let y = 0; y < 160; y++)
      for (let x = 0; x < 160; x++) {
        const r = Math.hypot(x - 79.5, y - 79.5) / ppa;
        const I = ac * Math.exp((-r * r) / (2 * sc * sc)) + ah * Math.exp((-r * r) / (2 * sh * sh));
        const v = Math.min(255, Math.pow(I / peak, 0.22) * 255);
        const o = (y * 160 + x) * 4;
        psfImg.data[o] = v;
        psfImg.data[o + 1] = v * 0.97;
        psfImg.data[o + 2] = v * 0.9;
        psfImg.data[o + 3] = 255;
      }
    psfG.putImageData(psfImg, 0, 0);
    psfG.strokeStyle = 'rgba(255,255,255,.85)';
    psfG.lineWidth = 1;
    psfG.beginPath();
    psfG.arc(80, 80, 0.1 * ppa, 0, Math.PI * 2);
    psfG.stroke();
  };
  let psfK = -1;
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

  // ------------------------------------------------------------ 01 diagrams
  // orbit: the Earth's limb and the orbit to scale (6,371 km; 470 km), the telescope's dot moving along it
  const OD = {cx: 127, cy: 205, R: 150};
  const orbR = OD.R * (1 + ORB.h / 6371e3);
  let orbitBase = `<defs><clipPath id="hc"><rect x="0" y="0" width="254" height="160"/></clipPath></defs><g clip-path="url(#hc)">`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${OD.R}" fill="#dce6ee" stroke="${C.blue}" stroke-width="1"/>`;
  orbitBase += `<circle cx="${OD.cx}" cy="${OD.cy}" r="${orbR.toFixed(1)}" fill="none" stroke="${C.ink}" stroke-width=".8" stroke-dasharray="3 2"/></g>`;
  orbitBase += T8(127, 40, 'TRÁI ĐẤT · BÁN KÍNH 6.371 KM', C.blue, 6.6, 'middle');
  orbitBase += T8(0, 176, 'VẼ ĐÚNG TỈ LỆ: 470 KM CHỈ BẰNG 7 % BÁN KÍNH');
  orbitBase += T8(0, 186, 'MỖI NGÀY ≈15,3 VÒNG · NGHIÊNG 28,5° SO VỚI XÍCH ĐẠO');
  const orbitNow = (frac) => {
    const a = -Math.PI / 2 - 0.5 + frac * (RANGES.orbit[1] / ORB.T) * 2 * Math.PI; // the real angle swept
    const x = OD.cx + Math.cos(a) * orbR;
    const y = OD.cy + Math.sin(a) * orbR;
    return orbitBase + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="${C.or}"/>` + T8(x + 8, y - 6, 'HUBBLE · 470 KM', C.or, 6.8);
  };
  // light: the tube from the side (aft at the left), the mirrors, the ray drawn to its head
  const LD = {x0: 6, x1: 248, y: 64, k: 242 / 14.0};
  const lx = (y) => LD.x0 + (y + 3.2) * LD.k;
  const lz = (z) => LD.y - z * 22;
  let lightBase = '';
  lightBase += `<rect x="${lx(-3.0).toFixed(1)}" y="${lz(2.05).toFixed(1)}" width="${(lx(2.2) - lx(-3.0)).toFixed(1)}" height="${(2 * 2.05 * 22).toFixed(1)}" fill="none" stroke="${C.faint}"/>`;
  lightBase += `<rect x="${lx(2.2).toFixed(1)}" y="${lz(1.55).toFixed(1)}" width="${(lx(10.2) - lx(2.2)).toFixed(1)}" height="${(2 * 1.55 * 22).toFixed(1)}" fill="none" stroke="${C.faint}"/>`;
  lightBase += `<path d="M${lx(0.065).toFixed(1)} ${lz(1.2)} Q${lx(-0.06).toFixed(1)} ${lz(0)} ${lx(0.065).toFixed(1)} ${lz(-1.2)}" fill="none" stroke="${C.ink}" stroke-width="2.2"/>`;
  lightBase += `<line x1="${lx(4.9).toFixed(1)}" x2="${lx(4.9).toFixed(1)}" y1="${lz(0.15)}" y2="${lz(-0.15)}" stroke="${C.ink}" stroke-width="2.2"/>`;
  lightBase += `<circle cx="${lx(-1.5).toFixed(1)}" cy="${lz(0)}" r="2" fill="${C.ink}"/>`;
  lightBase += T8(lx(0), lz(-1.2) + 12, 'GƯƠNG CHÍNH', C.mute, 6.4, 'middle') + T8(lx(4.9), lz(0.15) - 5, 'GƯƠNG PHỤ', C.mute, 6.4, 'middle') + T8(lx(-1.5), lz(0) + 14, 'TIÊU ĐIỂM', C.mute, 6.4, 'middle');
  lightBase += T8(0, 158, `ĐƯỜNG ÁNH SÁNG ${vn(LIGHT.path, 1)} M TRONG ${vn(LIGHT.t3, 0)} NANO GIÂY`);
  lightBase += T8(0, 170, 'TIÊU CỰ 57,6 M GẤP TRONG ỐNG 6,4 M · f/24');
  lightBase += T8(0, 182, '1 NANO GIÂY = 1 PHẦN TỈ GIÂY: ÁNH SÁNG ĐI ~30 CM');
  const lightNow = (metres, path) => {
    let left = metres;
    let d = '';
    let head = null;
    for (let i = 0; i < 3; i++) {
      const a = path[i];
      const b = path[i + 1];
      const L = Math.hypot(b[1] - a[1], b[2] - a[2]);
      const u = Math.max(0, Math.min(1, left / L));
      left -= L;
      if (u <= 0) break;
      const ex = a[1] + (b[1] - a[1]) * u;
      const ez = a[2] + (b[2] - a[2]) * u;
      d += `${d ? '' : `M${lx(a[1]).toFixed(1)} ${lz(a[2]).toFixed(1)}`}L${lx(ex).toFixed(1)} ${lz(ez).toFixed(1)}`;
      head = [lx(ex), lz(ez)];
    }
    return lightBase + (d ? `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="1.4"/>` : '') + (head ? `<circle cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="3" fill="${C.or}"/>` : '');
  };
  // flaw: the edge error against the radius, Δz = Δk r⁴ / (8 R³) (Allen report conics [S], the 2.1 µm [D])
  const FD = {x0: 22, x1: 248, y0: 118, y1: 18};
  const dk = 1.013236 - 1.0022985;
  const dz = (r) => (dk * Math.pow(r, 4)) / (8 * Math.pow(11.04, 3)) * 1e6;
  const fx = (r) => FD.x0 + (r / 1.2) * (FD.x1 - FD.x0);
  const fy = (v) => FD.y0 - (v / 2.2) * (FD.y0 - FD.y1);
  let flawBase = `<line x1="${FD.x0}" x2="${FD.x1}" y1="${FD.y0}" y2="${FD.y0}" stroke="${C.ink}"/>`;
  for (const v of [1, 2]) flawBase += `<line x1="${FD.x0}" x2="${FD.x1}" y1="${fy(v).toFixed(1)}" y2="${fy(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, fy(v) + 3, `${v} µm`, C.mute, 6.8);
  for (const r of [0, 0.3, 0.6, 0.9, 1.2]) flawBase += T8(fx(r), FD.y0 + 11, `${vn(r, 1)}`, C.mute, 6.8, 'middle');
  flawBase += T8(FD.x1, FD.y0 + 22, 'BÁN KÍNH TRÊN GƯƠNG · M', C.mute, 6.4, 'end');
  {
    let d = '';
    for (let i = 0; i <= 60; i++) {
      const r = (1.2 * i) / 60;
      d += `${i ? 'L' : 'M'}${fx(r).toFixed(1)} ${fy(dz(r)).toFixed(1)}`;
    }
    flawBase += `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="1.6"/>`;
    flawBase += `<circle cx="${fx(1.2).toFixed(1)}" cy="${fy(dz(1.2)).toFixed(1)}" r="3" fill="${C.or}"/>` + T8(fx(1.2) - 4, fy(dz(1.2)) - 6, `MÉP: ${vn(dz(1.2), 1)} µm`, C.or, 7, 'end');
  }
  flawBase += T8(0, 158, 'GƯƠNG BỊ MÀI QUÁ PHẲNG Ở MÉP · TÍNH TỪ HÌNH DẠNG');
  flawBase += T8(0, 170, 'THIẾT KẾ VÀ THỰC TẾ (BÁO CÁO ALLEN 1990)');
  flawBase += T8(0, 182, 'SỢI TÓC DÀY ~100 µm: LỖI NHỎ HƠN 1/50 SỢI TÓC');
  // sun: the line of sight at the centre, the Sun at its angle, rings at 35 and 20 deg
  const SD = {cx: 127, cy: 76, k: 0.82};
  let sunBase = '';
  for (const [a, n, col] of [[80, '80°', C.faint], [35, '35° · BẮT ĐẦU ĐÓNG', C.or], [20, '20° · PHẢI KÍN', C.red]]) sunBase += `<circle cx="${SD.cx}" cy="${SD.cy}" r="${(a * SD.k).toFixed(1)}" fill="none" stroke="${col}" stroke-width="${a === 80 ? 1 : 1.1}" ${a === 80 ? '' : 'stroke-dasharray="3 2"'}/>` + T8(SD.cx + a * SD.k * 0.72 + 3, SD.cy - a * SD.k * 0.72 - 2, n, col, 6.4);
  sunBase += `<path d="M${SD.cx - 5} ${SD.cy}H${SD.cx + 5}M${SD.cx} ${SD.cy - 5}V${SD.cy + 5}" stroke="${C.ink}" stroke-width="1.2"/>` + T8(SD.cx, SD.cy + 16, 'HƯỚNG NHÌN', C.ink, 6.4, 'middle');
  sunBase += T8(0, 170, 'MÔ PHỎNG: BÌNH THƯỜNG HUBBLE KHÔNG XOAY VỀ MẶT TRỜI');
  sunBase += T8(0, 182, 'NGƯỠNG 35°, 20° VÀ 60 GIÂY: NASA · ĐƯỜNG XOAY: MÔ HÌNH');
  const sunNow = (x) => {
    const r = x.ang * SD.k;
    const a = -2.4;
    const sx = SD.cx + Math.cos(a) * r;
    const sy = SD.cy + Math.sin(a) * r;
    const doorK = x.door / SLEW.doorOpen;
    let h = sunBase + `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="6" fill="${C.gold}"/>` + T8(sx, sy - 10, 'MẶT TRỜI', C.gold, 6.6, 'middle');
    // the door, as an eyelid over a circle at the right
    h += `<circle cx="226" cy="132" r="14" fill="#11151a"/><rect x="212" y="${(118).toFixed(1)}" width="28" height="${(28 * (1 - doorK)).toFixed(1)}" fill="${C.faint}"/>`;
    h += `<circle cx="226" cy="132" r="14" fill="none" stroke="${C.ink}"/>` + T8(226, 156, doorK > 0.98 ? 'CỬA MỞ' : doorK > 0 ? 'ĐANG ĐÓNG' : 'ĐÃ ĐÓNG', doorK > 0.98 ? C.ink : C.or, 6.6, 'middle');
    return h;
  };

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 26, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMin, yMax, yTicks, xTicks, fmt = (v) => v) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - ((Math.min(yMax, Math.max(yMin, v)) - yMin) / (yMax - yMin)) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.2);
    for (const [s, t] of xTicks) b += T8(px(s), PC.y0 + 12, t, C.mute, 7.2, 'middle');
    if (f) {
      let d = '';
      for (let i = 0; i <= 200; i++) {
        const s = R[0] + ((R[1] - R[0]) * i) / 200;
        d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
      }
      b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    }
    return {base: b, px, py, R};
  };
  // the altitude: 612 km at deploy (1990), 563 at SM4 (2009) [S], 468 now [D]; the forecast to the 2033-34 re-entry
  // window [S NASA] drawn as a dashed band (shape: MODEL)
  const ALT = [[1990.3, 612], [2009.4, 563], [2026.92, 468]];
  const altAt = (y) => {
    if (y <= ALT[1][0]) return ALT[0][1] + ((ALT[1][1] - ALT[0][1]) * (y - ALT[0][0])) / (ALT[1][0] - ALT[0][0]);
    return ALT[1][1] + ((ALT[2][1] - ALT[1][1]) * (y - ALT[1][0])) / (ALT[2][0] - ALT[1][0]);
  };
  const altCh = chartOf([1990, 2035], null, 100, 650, [200, 400, 600], [[1990, '1990'], [2009, '2009'], [2026.9, '2026'], [2033.5, '2033–34']], (v) => `${v}`);
  {
    let dm = '';
    for (let i = 0; i <= 80; i++) {
      const y = 1990.3 + ((2026.92 - 1990.3) * i) / 80;
      dm += `${i ? 'L' : 'M'}${altCh.px(y).toFixed(1)} ${altCh.py(altAt(y)).toFixed(1)}`;
    }
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const y = 2026.92 + (6.6 * i) / 40;
      const h = 468 - (468 - 120) * Math.pow(i / 40, 2.2);
      d += `${i ? 'L' : 'M'}${altCh.px(y).toFixed(1)} ${altCh.py(h).toFixed(1)}`;
    }
    altCh.base += `<rect x="${altCh.px(2033).toFixed(1)}" y="${PC.y1}" width="${(altCh.px(2034.9) - altCh.px(2033)).toFixed(1)}" height="${PC.y0 - PC.y1}" fill="${C.or}" opacity=".12"/>`;
    altCh.base += `<path d="${dm}" fill="none" stroke="${C.ink}" stroke-width="1.3"/><path d="${d}" fill="none" stroke="${C.or}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
    for (const [y, h] of ALT) altCh.base += `<circle cx="${altCh.px(y).toFixed(1)}" cy="${altCh.py(h).toFixed(1)}" r="2.4" fill="${C.ink}"/>`;
  }
  const lightCh = chartOf([0, 80], (ns) => Math.min(ns, LIGHT.t3) * 0.299792458, 0, 22, [10, 20], [[0, '0'], [LIGHT.t1, `${vn(LIGHT.t1, 0)}`], [LIGHT.t2, `${vn(LIGHT.t2, 0)}`], [LIGHT.t3, `${vn(LIGHT.t3, 0)} NS`]], (v) => `${v} m`);
  const flawCh = chartOf([FLAW.launch, FLAW.end], (y) => flawAt(y).ee70, 0, 0.8, [0.1, 0.7], [[1990.5, '1990'], [1992, '1992'], [1993.93, '12/1993']], (v) => `${vn(v, 1)}″`);
  const sunCh = chartOf([0, SLEW.dur], (s) => sunAt(s).ang, 0, 90, [20, 35, 80], [[0, '0'], [SLEW.t35, `${Math.round(SLEW.t35 / 60)} PH`], [SLEW.dur, `${vn(SLEW.dur / 60, 0)} PH`]], (v) => `${v}°`);
  {
    let d = '';
    for (let i = 0; i <= 200; i++) {
      const s = (SLEW.dur * i) / 200;
      d += `${i ? 'L' : 'M'}${sunCh.px(s).toFixed(1)} ${sunCh.py(sunAt(s).door).toFixed(1)}`;
    }
    sunCh.base += `<path d="${d}" fill="none" stroke="${C.or}" stroke-width="1.2" stroke-dasharray="3 2"/>`;
  }
  const CH = {orbit: altCh, light: lightCh, flaw: flawCh, sun: sunCh};
  const CHT = {orbit: 'ĐỘ CAO QUỸ ĐẠO · KM · DỰ BÁO RƠI 2033–34', light: 'QUÃNG ĐƯỜNG ÁNH SÁNG · M / NANO GIÂY', flaw: 'BÁN KÍNH CHỨA 70 % ÁNH SÁNG MỘT NGÔI SAO', sun: 'GÓC TỚI MẶT TRỜI (ĐEN) · CỬA MỞ (CAM, °)'};

  const tickSet = (list, R) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + ((v - R[0]) / (R[1] - R[0])) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(${x > TL.x + TL.w - 60 ? -100 : -50}%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const TICKS = {
    orbit: tickSet([[0, '11:54 UTC'], [450, '+7,5 PHÚT'], [900, '+15 PHÚT · 6.300 KM']], RANGES.orbit),
    light: tickSet([[0, 'QUA CỬA'], [LIGHT.t1, 'GƯƠNG CHÍNH'], [LIGHT.t2, 'GƯƠNG PHỤ'], [LIGHT.t3, 'TIÊU ĐIỂM']], RANGES.light),
    flaw: tickSet([[FLAW.launch, 'PHÓNG 4/1990'], [FLAW.first, 'ẢNH ĐẦU 5/1990'], [FLAW.sm1, 'SỬA 12/1993']], RANGES.flaw),
    sun: tickSet([[0, 'BẮT ĐẦU XOAY'], [SLEW.t35, '35°'], [SLEW.tShut, 'ĐÓNG KÍN'], [SLEW.dur, 'DỪNG']], RANGES.sun),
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
      date.textContent = x.date;
      clock.textContent = x.clock;
      phase.textContent = x.phase;
      let rows;
      const chartMark = (v, sx) => {
        const c = CH[seq];
        const px = c.px(Math.max(c.R[0], Math.min(c.R[1], sx)));
        return `<line x1="${px.toFixed(1)}" x2="${px.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${px.toFixed(1)}" cy="${c.py(v).toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      };
      let mark = '';
      if (seq === 'orbit') {
        dia.innerHTML = orbitNow(x.s / RANGES.orbit[1]);
        tag02.innerHTML = 'QUỸ ĐẠO<span class="tag">TLE 30/11/2026</span>';
        rows = [
          ['ĐỘ CAO', 0.47, '467–470 km'],
          ['VẬN TỐC', 0.76, '7,63 km/s'],
          ['MỘT VÒNG', 0.94, '94 phút'],
          ['VÒNG MỖI NGÀY', 0.6, '15,3'],
          ['ĐÃ BAY (ĐOẠN NÀY)', x.km / 6300, `${vn(x.km, 0)} km`],
          ['ĐỘNG CƠ', 0, 'KHÔNG CÓ'],
        ];
        mark = chartMark(468, 2026.92);
      } else if (seq === 'light') {
        dia.innerHTML = lightNow(x.metres + 0.0, s.rayPath);
        tag02.innerHTML = 'ĐƯỜNG ÁNH SÁNG<span class="tag">RITCHEY–CHRÉTIEN</span>';
        rows = [
          ['ĐÃ ĐI', x.metres / LIGHT.path, `${vn(x.metres, 1)} m`],
          ['THỜI GIAN', x.ns / LIGHT.t3, `${vn(Math.min(x.ns, 99), 1)} ns`],
          ['GƯƠNG CHÍNH', 1, '2,4 m'],
          ['GƯƠNG PHỤ', 0.125, '0,3 m'],
          ['TIÊU CỰ', 1, '57,6 m'],
          ['GOM ÁNH SÁNG', 1, '≈117.000 × MẮT'],
        ];
        mark = chartMark(Math.min(x.ns, LIGHT.t3) * 0.299792458, x.ns);
      } else if (seq === 'flaw') {
        dia.innerHTML = flawBase;
        tag02.innerHTML = 'LỖI CỦA GƯƠNG<span class="tag">BÁO CÁO ALLEN</span>';
        rows = [
          ['MÉP GƯƠNG LỆCH', 1, '≈2 µm'],
          ['THẤU KÍNH ĐO LỆCH', 1, '1,3 mm'],
          ['70 % ÁNH SÁNG TRONG', x.ee70 / 0.7, `${vn(x.ee70, 1)}″`],
          ['YÊU CẦU', 0.1 / 0.7, '0,1″'],
          ['SAI SỐ SÓNG', x.flawK, x.flawK > 0.5 ? '10 × CHO PHÉP' : 'ĐÃ BÙ'],
          ['KÍNH SỬA', x.flawK > 0.5 ? 0 : 1, x.flawK > 0.5 ? 'CHƯA CÓ' : 'COSTAR + WFPC2'],
        ];
        mark = chartMark(x.ee70, x.year);
      } else {
        dia.innerHTML = sunNow(x);
        tag02.innerHTML = 'CỬA TỰ ĐÓNG<span class="tag">MÔ PHỎNG</span>';
        rows = [
          ['GÓC TỚI MẶT TRỜI', x.ang / 80, `${vn(x.ang, 1)}°`],
          ['TỐC ĐỘ XOAY', x.rate / 0.1, `${vn(x.rate, 3)}°/s`],
          ['ĐÃ XOAY', x.turned / 55, `${vn(x.turned, 1)}°`],
          ['BÁNH ĐÀ', x.wheel, x.rate < 1e-4 ? 'ĐỨNG YÊN' : x.turned < SLEW.dr ? 'TĂNG TỐC' : x.turned > 55 - SLEW.dr ? 'HÃM LẠI' : 'QUAY ĐỀU'],
          ['CỬA KHẨU ĐỘ', x.door / 90, `${vn(x.door, 0)}°`],
          ['CON QUAY DÙNG', 1 / 3, '1 (TỪ 2024)'],
        ];
        mark = chartMark(x.ang, x.s);
      }
      tlTime.textContent = {
        orbit: '30/11/2026 · QUỸ ĐẠO TỪ TLE CELESTRAK · ĐỘ CAO GIẢM VÀI KM MỖI THÁNG',
        light: 'ÁNH SÁNG ĐI QUA KÍNH · 1 NANO GIÂY = 1 PHẦN TỈ GIÂY',
        flaw: '25/4/1990 THẢ KHỎI TÀU CON THOI · 12/1993 STS-61 LẮP COSTAR VÀ WFPC2',
        sun: 'MÔ PHỎNG CƠ CHẾ AN TOÀN · TỐC ĐỘ XOAY NHANH NHẤT ≈ KIM PHÚT ĐỒNG HỒ',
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
      note.textContent = s.note ?? '';
      {
        const on = s.psf === undefined || s.psf === null ? 0 : s.psfO ?? 1;
        for (const e of psfEls) e.style.opacity = String(on);
        if (on > 0 && Math.abs(s.psf - psfK) > 0.004) {
          psfK = s.psf;
          drawPsf(psfK);
          psfTxt.innerHTML = psfK > 0.5 ? '1990–1993<br><br>LÕI SÁNG NHỎ<br>+ QUẦNG RỘNG<br><br>70 % ÁNH SÁNG<br>TRẢI RA 0,7″' : 'TỪ 12/1993<br><br>ÁNH SÁNG DỒN<br>VÀO MỘT ĐIỂM<br><br>70 % TRONG<br>≈0,1″';
        }
      }
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx2, ly] = c.label;
        const right = lx2 > ax;
        const exx = right ? lx2 - 6 : lx2 + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${exx.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx2.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
