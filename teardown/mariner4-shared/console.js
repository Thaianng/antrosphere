// The Mariner 4 console at 1600 x 900, in Vietnamese (Magellan's layout): header; 01 the clock, the phase and a
// diagram per sequence (departure: the escape hyperbola to scale; midcourse: the miss distance before and after;
// flyby: the path past Mars to scale with the pictures' arc and the zone hidden from Earth; playback: the picture
// arriving line by line, the real one); 02 readouts with a chart; 03 the part card; 04 sequence; 05 parts; 06 views;
// 07 display; the timeline along the bottom; labels with leaders; the closing card.
import {DEP, depAt, ENC, encAt, hyper, MCC, mccAt, mmss, MU_E, MU_M, PICS, PLAY, playAt, RE, RM, vn} from './mission.js';
import {F11, HAND} from './pictures.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b', mars: '#c2643c'};
export const PARTS = ['wings', 'hga', 'lga', 'bus', 'scan', 'motor'];
export const PART_LABEL = {wings: 'CÁNH PIN', hga: 'CHẢO', lga: 'CỘT ĂNG-TEN', bus: 'THÂN', scan: 'CAMERA', motor: 'ĐỘNG CƠ'};
export const VIEWS = ['hero', 'wide', 'top', 'under'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN THÂN', top: 'TỪ TRÊN', under: 'TỪ DƯỚI'};
export const DISPLAY = ['labels', 'section', 'feet', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', feet: 'KHUNG ẢNH', orbit: 'XOAY'};
export const SEQS = ['dep', 'mcc', 'enc', 'play'];
export const SEQ_LABEL = {dep: 'RỜI TRÁI ĐẤT', mcc: 'CHỈNH HƯỚNG', enc: 'QUA SAO HỎA', play: 'GỬI ẢNH'};
export const RANGES = {dep: [-30, 1500], mcc: [-1150, 120], enc: [-3600, 8400], play: [0, 230]};

export const CARD = {
  all: {t: 'Mariner 4', d: 'Tàu đầu tiên chụp được Sao Hỏa ở cự ly gần. Ngày 15/7/1965 nó lướt qua cách bề mặt khoảng 9.800 km, chụp 21 bức ảnh 200 × 200 điểm, rồi mất gần ba tuần để gửi về Trái Đất ở 8⅓ bit mỗi giây. Không kênh đào, chỉ có hố va chạm.', s: [['260,7 kg', 'LÚC PHÓNG'], ['21 + ½', 'BỨC ẢNH'], ['6,9 m', 'SẢI CÁNH']]},
  wings: {t: 'Bốn tấm pin và cánh buồm', d: 'Mỗi tấm 1,81 × 0,90 m, tổng 28.224 tế bào: 640 W gần Trái Đất, còn 310 W ở Sao Hỏa. Lúc phóng gập dựng đứng, lò xo xoè ra 90°. Đầu mỗi tấm có một cánh buồm 0,65 m² nghiêng 35°: ánh nắng đẩy lên đó giữ tàu thăng bằng mà không tốn khí.', s: [['28.224', 'TẾ BÀO'], ['640→310 W', 'ĐIỆN'], ['0,65 m²', 'MỖI CÁNH BUỒM']]},
  hga: {t: 'Chảo ăng-ten elip', d: 'Chảo 1,17 × 0,53 m gắn chết, lệch 38° so với hướng Mặt Trời: tính sẵn để khi tới Sao Hỏa nó chĩa đúng về Trái Đất. Từ tháng 3/1965 mọi dữ liệu đi qua chảo này, máy phát 10 W ở 2.295 MHz.', s: [['10 W', 'MÁY PHÁT'], ['2.295 MHz', 'TẦN SỐ'], ['38°', 'LỆCH TRỤC']]},
  lga: {t: 'Cột ăng-ten 2,24 m', d: 'Ống nhôm Ø10 cm vừa là ống dẫn sóng vừa là cột, đầu bóp thành khe chữ thập. Đặt trên cao, xa thân tàu: từ kế heli gần đỉnh, buồng ion hoá và ống đếm Geiger ở giữa thân cột. Mọi lệnh từ Trái Đất đi qua ăng-ten này.', s: [['2,235 m', 'CHIỀU CAO'], ['HELI', 'TỪ KẾ'], ['1 bit/s', 'LỆNH']]},
  bus: {t: 'Thân tám cạnh', d: 'Khung magie rộng 1,38 m, cao 46 cm, tám khoang điện tử. Sáu khoang có cửa chớp tự đóng mở để giữ nhiệt. Bên trong: máy ghi băng từ vòng kín (5,24 triệu bit), pin bạc-kẽm 1.200 Wh, hai bình nitơ 23 cm cho 12 vòi khí lạnh. Cắt lớp: vị trí bên trong là minh hoạ.', s: [['1,38 m', 'BỀ RỘNG'], ['5,24 Mbit', 'BĂNG TỪ'], ['12', 'VÒI KHÍ']]},
  scan: {t: 'Camera trên bàn quét', d: 'Một ống vidicon sau kính Cassegrain f/8, tiêu cự 305 mm, trường nhìn 1,05°. Mỗi ảnh 200 × 200 điểm, 64 mức xám, chụp 0,2 giây, đổi kính lọc đỏ/xanh luân phiên. Bàn quét xoay 180° để giữ Sao Hỏa trong khung. Hai ống đen bên cạnh là cảm biến tìm hành tinh.', s: [['200 × 200', 'ĐIỂM ẢNH'], ['6 bit', '64 MỨC XÁM'], ['48 s', 'MỖI KHUNG']]},
  motor: {t: 'Động cơ chỉnh hướng', d: 'Động cơ 222 N đốt hydrazine, mồi bằng N₂O₄, nằm ở khoang VIII, đẩy vuông góc với trục tàu. Bốn cánh lái trong luồng phụt bẻ hướng ±5°. Chỉ đốt một lần: 20,06 giây ngày 5/12/1964, đủ đưa điểm đến từ 253.800 km xuống còn ~10.000 km.', s: [['222 N', 'LỰC ĐẨY'], ['20,06 s', 'THỜI GIAN ĐỐT'], ['16,70 m/s', 'TĂNG TỐC']]},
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
  // the badge: the octagon, four panels, the mast
  add(`<svg style="position:absolute;left:14px;top:16px" width="60" height="56" viewBox="0 0 60 56"><path d="M30 8v18" stroke="#fff" stroke-width="2"/><path d="M24 26h12l4 4v6l-4 4H24l-4-4v-6z" fill="#fff"/><path d="M2 33h17M41 33h17" stroke="#fff" stroke-width="5"/><path d="M30 40v12" stroke="#fff" stroke-width="5"/><circle cx="30" cy="7" r="2" fill="#fff"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:80px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">M-IV</div>`);
  add(`<div class="sm" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÀU VŨ TRỤ</div>`);
  add(`<div style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">Mariner 4 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#59636c">NASA · JPL · PHÓNG 28/11/1964 · ATLAS-AGENA D · BAY QUA SAO HỎA 15/07/1965</div>`);
  add(`<div class="sm" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1380px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">21</div>`);
  add(`<div style="position:absolute;left:1440px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm" style="position:absolute;left:1454px;top:34px;line-height:14px;letter-spacing:2px">ẢNH CẬN CẢNH<br>ĐẦU TIÊN CỦA<br>SAO HỎA</div>`);

  // ------------------------------------------------------------ 01
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:228px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:234px;overflow:hidden" width="254" height="190"></svg>`);
  // the picture: a 200 x 200 canvas painted line by line from the real picture 11; the hand-coloured picture 1
  const picBox = add(`<div style="position:absolute;left:42px;top:238px;width:254px;height:188px;display:none"></div>`);
  const picCv = document.createElement('canvas');
  picCv.width = 200;
  picCv.height = 200;
  Object.assign(picCv.style, {position: 'absolute', left: '0px', top: '0px', width: '140px', height: '140px', imageRendering: 'pixelated', background: '#0d0f12', border: `1px solid ${C.faint}`});
  picBox.appendChild(picCv);
  const picTxt = el(`<div class="sm" style="position:absolute;left:150px;top:0px;width:104px;white-space:normal;line-height:1.5;font-size:8px"></div>`);
  picBox.appendChild(picTxt);
  const picFoot = el(`<div class="sm" style="position:absolute;left:0px;top:148px;width:254px;white-space:normal;line-height:1.45;font-size:7.6px"></div>`);
  picBox.appendChild(picFoot);
  const handImg = el(`<img src="${HAND}" style="position:absolute;left:0;top:0;width:254px;height:132px;object-fit:cover;border:1px solid ${C.faint};display:none">`);
  picBox.appendChild(handImg);
  const handMask = el(`<div style="position:absolute;left:0;top:0;width:254px;height:132px;background:#f6f7f8;transform-origin:100% 50%"></div>`);
  picBox.appendChild(handMask);
  const f11 = new Image();
  f11.src = F11;
  let f11px = null;
  f11.onload = () => {
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 200;
    const g = c.getContext('2d');
    g.drawImage(f11, 0, 0);
    f11px = g.getImageData(0, 0, 200, 200);
  };
  const pg = picCv.getContext('2d');
  let picDrawn = -1;
  let picKey = '';
  /** paints lines [0, n) of the picture: the real picture 11; for the others, only the scan progress (no data shown) */
  const paintPic = (pic, n) => {
    const key = `${pic}`;
    if (key !== picKey) {
      picKey = key;
      picDrawn = -1;
      pg.fillStyle = '#0d0f12';
      pg.fillRect(0, 0, 200, 200);
    }
    if (n === picDrawn) return;
    if (n < picDrawn) {
      pg.fillStyle = '#0d0f12';
      pg.fillRect(0, 0, 200, 200);
      picDrawn = -1;
    }
    if (pic === 11 && f11px) {
      if (n > 0) pg.putImageData(new ImageData(new Uint8ClampedArray(f11px.data.buffer.slice(0, n * 200 * 4)), 200, n), 0, 0);
    } else {
      // no real data for this picture on the page: rows of the digits' strip pattern (paper printout), grey
      pg.fillStyle = '#1b1f24';
      pg.fillRect(0, 0, 200, n);
      pg.fillStyle = 'rgba(140,150,160,.35)';
      for (let y = Math.max(0, picDrawn); y < n; y += 4) pg.fillRect(0, y, 200, 1);
    }
    // the scan line
    if (n > 0 && n < 200) {
      pg.fillStyle = C.or;
      pg.fillRect(0, n, 200, 1.5);
    }
    picDrawn = n;
  };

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
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:1.3px;font-size:8.4px">SỐ LIỆU JPL TR 32-740/813/881, NSSDC · ẢNH: NASA/JPL · BẢN ĐỒ SAO HỎA: SOLAR SYSTEM SCOPE (CC BY 4.0) · HƯỚNG TÀU LÚC RỜI TRÁI ĐẤT, TRỤC SAO HỎA, VỊ TRÍ BÊN TRONG: MÔ HÌNH</div>`);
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

  // ------------------------------------------------------------ the closing card
  const fadeEl = add(`<div style="position:absolute;left:0;top:0;width:1600px;height:900px;background:#000;opacity:0;z-index:40"></div>`);
  const card = add(`<div style="position:absolute;left:0;top:350px;width:1600px;text-align:center;opacity:0;z-index:41;color:#f4f6f8">
    <div class="mo" style="font-size:12px;letter-spacing:3px;color:#c9d0d6">15/07/1965 · 21 BỨC ẢNH · 5,2 TRIỆU BIT</div>
    <div style="font-size:34px;font-weight:700;margin-top:14px;letter-spacing:-.4px">Sao Hỏa không có kênh đào</div>
    <div class="mo" style="font-size:11px;letter-spacing:2px;margin-top:16px;color:#c9d0d6">HƠN 70 HỐ VA CHẠM · ÁP SUẤT 4–7 MILIBAR · MARINER 4 LIÊN LẠC TỚI 21/12/1967</div></div>`);

  // ------------------------------------------------------------ 01 diagrams
  // dep: the escape hyperbola to scale in its plane, Earth at the focus
  const DD = {cx: 60, cy: 92, k: 70 / 16000e3};
  const depP = (s) => {
    const H = hyper(DEP.rp, DEP.vinf, MU_E, s + (DEP.sep - DEP.inj));
    return [DD.cx + Math.cos(H.nu) * H.r * DD.k, DD.cy - Math.sin(H.nu) * H.r * DD.k];
  };
  let depBase = `<circle cx="${DD.cx}" cy="${DD.cy}" r="${(RE * DD.k).toFixed(1)}" fill="#cfe0ef" stroke="${C.blue}" stroke-width=".8"/>` + T8(DD.cx - 14, DD.cy + 3, 'TRÁI ĐẤT', C.blue, 6);
  {
    let d = '';
    for (let s = -161; s <= 2400; s += 20) {
      const [x, y] = depP(s);
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    depBase += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>`;
    const [ix, iy] = depP(-161);
    depBase += `<circle cx="${ix.toFixed(1)}" cy="${iy.toFixed(1)}" r="2" fill="${C.ink}"/>` + T8(ix + 4, iy + 10, 'AGENA ĐẨY 15:04', C.mute, 6);
    const [px, py] = depP(DEP.deploy);
    depBase += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.or}"/>` + T8(px + 5, py + 3, 'XOÈ PIN 15:15', C.or, 6);
  }
  depBase += T8(0, 176, 'ĐƯỜNG THOÁT KHỎI TRÁI ĐẤT THEO TỈ LỆ');
  depBase += T8(0, 186, 'HYPERBOL TỪ ĐIỂM ĐẨY: 197 KM, 11,45 KM/S');
  // mcc: the aim point at Mars before and after (log scale of the miss distance)
  const lg = (km) => 18 + ((Math.log10(km) - 3) / (6 - 3)) * 220;
  let mccBase = `<line x1="18" x2="238" y1="70" y2="70" stroke="${C.ink}"/>`;
  for (const [km, t] of [[1e3, '1.000'], [1e4, '10.000'], [1e5, '100.000'], [1e6, '1 TRIỆU']]) mccBase += `<line x1="${lg(km)}" x2="${lg(km)}" y1="66" y2="74" stroke="${C.ink}"/>` + T8(lg(km) - 12, 86, t, C.mute, 6.4);
  mccBase += `<circle cx="${lg(253800).toFixed(1)}" cy="70" r="4" fill="none" stroke="${C.mute}" stroke-width="1.4"/>` + T8(lg(253800) - 30, 56, 'TRƯỚC: 253.800 KM', C.mute, 6.4);
  mccBase += T8(0, 108, 'KHOẢNG CÁCH SÍT QUA SAO HỎA · KM (THANG LOG)');
  mccBase += T8(0, 176, 'XOAY −39,16° RỒI +156,06°, ĐỐT 20,06 S');
  mccBase += T8(0, 186, 'TỐC ĐỘ XOAY: MÔ HÌNH');
  // enc: the flyby to scale in the plane F (periapsis right), the pictures' arc, the zone hidden from Earth
  const ED = {cx: 112, cy: 64, k: 52 / 14000e3};
  const encP = (s) => {
    const H = hyper(ENC.rp, ENC.vinf, MU_M, s);
    return [Math.cos(H.nu) * H.r, Math.sin(H.nu) * H.r];
  };
  const ept = (x, y) => [ED.cx + y * ED.k, ED.cy - x * ED.k]; // periapsis up, the motion to the right
  let encBase = '';
  let earthArrow = [0, 0];
  const setEarth = (e) => {
    // e: Earth's direction in F, (x, y) components; the shadow behind Mars away from Earth (its projection)
    const u = [e.x, e.y];
    const L = Math.hypot(u[0], u[1]);
    u[0] /= L;
    u[1] /= L;
    const n = [-u[1], u[0]];
    const sb = Math.max(0.08, Math.abs(e.z));
    const Lz = Math.min(RM * 14, RM / sb);
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI;
      const par = -Math.sin(a) * Lz;
      const perp = Math.cos(a) * RM;
      const [x, y] = ept(par * u[0] + perp * n[0], par * u[1] + perp * n[1]);
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    encBase = `<path d="${d}Z" fill="#2a2f35" opacity=".12"/>`;
    const [ax, ay] = ept(u[0] * RM * 1.6, u[1] * RM * 1.6);
    const [bx, by] = ept(u[0] * RM * 4.2, u[1] * RM * 4.2);
    earthArrow = [bx, by];
    encBase += `<defs><marker id="ar4" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6Z" fill="${C.blue}"/></marker></defs>`;
    encBase += `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="${C.blue}" stroke-width="1.2" marker-end="url(#ar4)"/>`;
    encBase += T8(bx - 34, by + (by < ED.cy ? -4 : 10), 'TRÁI ĐẤT', C.blue, 6.4);
    encBase += `<circle cx="${ED.cx}" cy="${ED.cy}" r="${(RM * ED.k).toFixed(1)}" fill="#e3b49a"/>`;
    let pth = '';
    let rec = '';
    for (let s = -5400; s <= 9000; s += 30) {
      const [x, y] = ept(...encP(s));
      pth += `${pth ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      if (s >= ENC.rec0 && s <= ENC.rec1) rec += `${rec ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    encBase += `<path d="${pth}" fill="none" stroke="${C.ink}" stroke-width="1"/><path d="${rec}" fill="none" stroke="${C.or}" stroke-width="2.6"/>`;
    encBase += T8(0, 166, 'ĐƯỜNG BAY THEO TỈ LỆ · CAM: 25 PHÚT CHỤP ẢNH');
    encBase += T8(0, 176, 'VÙNG XÁM: TRÁI ĐẤT KHÔNG THẤY TÀU');
    encBase += T8(0, 186, 'HƯỚNG TRÁI ĐẤT SUY RA TỪ GIỜ MẤT/CÓ LẠI TÍN HIỆU');
  };
  void earthArrow;

  // ------------------------------------------------------------ 02 charts
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const chartOf = (R, f, yMax, yTicks, xTicks, fmt = (v) => v, band = null) => {
    const px = (s) => PC.x0 + ((s - R[0]) / (R[1] - R[0])) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (Math.min(yMax, Math.max(0, v)) / yMax) * (PC.y0 - PC.y1);
    let b = '';
    if (band) b += `<rect x="${px(band[0]).toFixed(1)}" y="${PC.y1}" width="${(px(band[1]) - px(band[0])).toFixed(1)}" height="${PC.y0 - PC.y1}" fill="${band[2]}" opacity=".16"/>`;
    b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}"/>`;
    for (const v of yTicks) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/>` + T8(0, py(v) + 3, fmt(v), C.mute, 7.5);
    for (const [s, t] of xTicks) b += T8(px(s) - 10, PC.y0 + 12, t, C.mute, 7.5);
    let d = '';
    for (let i = 0; i <= 160; i++) {
      const s = R[0] + ((R[1] - R[0]) * i) / 160;
      d += `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(f(s)).toFixed(1)}`;
    }
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py, R};
  };
  const CH = {
    dep: chartOf(RANGES.dep, (s) => depAt(s).alt / 1e6, 8, [2, 4, 6, 8], [[0, 'TÁCH'], [605, '15:17'], [1431, '15:31']], (v) => `${v}k`),
    mcc: chartOf(RANGES.mcc, (s) => mccAt(s).dv, 18, [6, 12, 18], [[MCC.t0, 'XOAY'], [0, 'ĐỐT'], [60, '+1 PH']], (v) => `${v}`),
    enc: chartOf(RANGES.enc, (s) => encAt(s).alt / 1e6, 40, [10, 20, 30, 40], [[-3600, '00:00'], [0, '01:01'], [4694, '02:19'], [7927, '03:13']], (v) => `${v}k`, [ENC.rec0, ENC.rec1, C.or]),
    play: chartOf(RANGES.play, (h) => playAt(h).bits / 1e6, 5.5, [1, 3, 5], [[0, '15/7'], [96, '19/7'], [216, '24/7']], (v) => `${v}M`),
  };
  const CHT = {dep: 'ĐỘ CAO · NGHÌN KM', mcc: 'ĐÃ TĂNG TỐC · M/S', enc: 'ĐỘ CAO TRÊN SAO HỎA · NGHÌN KM', play: 'DỮ LIỆU ẢNH ĐÃ NHẬN · TRIỆU BIT'};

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
    dep: tickSet([[0, 'TÁCH AGENA'], [DEP.deploy, 'XOÈ PIN'], [DEP.sunrise, 'RA KHỎI BÓNG'], [DEP.sun, 'KHOÁ MẶT TRỜI']], RANGES.dep),
    mcc: tickSet([[MCC.t0, 'XOAY CHÚC'], [MCC.t0 + MCC.tPitch, 'XOAY LĂN'], [0, 'ĐỐT'], [MCC.burn, 'TẮT']], RANGES.mcc),
    enc: tickSet([[ENC.gate, 'THẤY SAO HỎA'], [ENC.rec0, 'ẢNH 1'], [ENC.rec1, 'BĂNG ĐẦY'], [0, 'GẦN NHẤT'], [ENC.occIn, 'KHUẤT'], [ENC.occOut, 'LÓ RA']], RANGES.enc),
    play: tickSet([[PLAY.first, 'ẢNH 1'], [PLAY.first + 10 * PLAY.per, 'ẢNH 11'], [PLAY.first + 20 * PLAY.per, 'ẢNH 21']], RANGES.play),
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
    setEarth,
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
      picBox.style.display = seq === 'play' ? 'block' : 'none';
      dia.style.display = seq === 'play' ? 'none' : 'block';
      if (seq === 'dep') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'TRƯỚC KHI TÁCH' : 'SAU KHI TÁCH ' + mmss(x.s)}`;
        const [px, py] = depP(x.s);
        dia.innerHTML = depBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'RỜI TRÁI ĐẤT<span class="tag">MÔ HÌNH: GIỜ XOÈ</span>';
        rows = [
          ['ĐỘ CAO', Math.sqrt(x.alt / 8e6), `${vn(x.alt / 1000, 0)} km`],
          ['VẬN TỐC', x.v / 11500, `${vn(x.v / 1000, 2)} km/s`],
          ['CÁNH PIN', x.panels, x.panels >= 1 ? 'ĐÃ XOÈ' : x.panels > 0 ? 'ĐANG XOÈ' : 'GẬP'],
          ['CÁNH BUỒM', x.vanes, x.vanes >= 1 ? '35°' : x.vanes > 0 ? 'ĐANG DỰNG' : 'GẬP'],
          ['ĐIỆN PIN', x.lit ? x.panels : 0, x.lit && x.panels >= 1 ? '≈640 W' : 'PIN ẮC-QUY'],
          ['MẶT TRỜI', x.sunLock ? 1 : x.lit ? 0.5 : 0, x.sunLock ? 'ĐÃ KHOÁ' : x.lit ? 'ĐANG TÌM' : 'BỊ TRÁI ĐẤT CHE'],
        ];
        mark = chartMark(x.alt / 1e6, x.s);
      } else if (seq === 'mcc') {
        clock.textContent = x.s < 0 ? `TRƯỚC KHI ĐỐT ${mmss(-x.s)}` : `SAU KHI ĐỐT ${mmss(x.s)} · CÁCH TRÁI ĐẤT 2,02 TRIỆU KM`;
        const k = Math.min(1, Math.max(0, x.dv / MCC.dv));
        const aim = Math.exp(Math.log(253800) + (Math.log(10000) - Math.log(253800)) * k);
        dia.innerHTML = mccBase + `<circle cx="${lg(aim).toFixed(1)}" cy="70" r="5" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>` + (k >= 1 ? T8(lg(10000) - 26, 56, 'SAU: ~10.000 KM', C.or, 6.4) : '');
        tag02.innerHTML = 'CHỈNH HƯỚNG<span class="tag">MÔ HÌNH: TỐC ĐỘ XOAY</span>';
        rows = [
          ['XOAY CHÚC', Math.abs(x.pitch) / 40, `${vn(x.pitch, 1)}°`],
          ['XOAY LĂN', x.roll / 160, `${vn(x.roll, 1)}°`],
          ['ĐỘNG CƠ', x.burning ? 1 : 0, x.burning ? 'ĐANG ĐỐT' : x.s < 0 ? 'CHỜ' : 'TẮT'],
          ['LỰC ĐẨY', x.burning ? 1 : 0, x.burning ? '222 N' : '0'],
          ['TĂNG TỐC', x.dv / MCC.dv, `${vn(x.dv, 2)} m/s`],
          ['ĐÃ ĐỐT', Math.min(1, Math.max(0, x.s / MCC.burn)), `${vn(Math.min(MCC.burn, Math.max(0, x.s)), 1)} s`],
        ];
        mark = chartMark(x.dv, x.s);
      } else if (seq === 'enc') {
        clock.textContent = `${x.clock} UTC · ${x.s < 0 ? 'TRƯỚC LÚC GẦN NHẤT ' + mmss(-x.s) : 'SAU LÚC GẦN NHẤT ' + mmss(x.s)}`;
        const [px, py] = ept(...encP(x.s));
        dia.innerHTML = encBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${x.hidden ? C.mute : C.or}" stroke="#fff" stroke-width="1.5"/>`;
        tag02.innerHTML = 'QUA SAO HỎA<span class="tag">MÔ HÌNH: TRỤC</span>';
        const tape = Math.min(1, Math.max(0, (x.s - ENC.rec0) / (ENC.rec1 - ENC.rec0)));
        rows = [
          ['ĐỘ CAO', Math.sqrt(Math.max(0, x.alt) / 40e6), `${vn(x.alt / 1000, 0)} km`],
          ['ẢNH ĐÃ CHỤP', Math.min(21, x.pics) / 21, x.pics >= 22 ? '21 + ½' : `${x.pics}`],
          ['BĂNG TỪ', tape, `${vn(tape * 100, 0)} %`],
          ['CAMERA', x.recording ? 1 : 0, x.recording ? 'ĐANG CHỤP' : x.s < ENC.rec0 ? 'CHỜ' : 'TẮT'],
          ['TÍN HIỆU TÀU', x.hidden ? 0 : 1, x.hidden ? 'BỊ CHE' : 'CÓ'],
          ['TRÁI ĐẤT NHẬN', x.earthLost ? 0 : 1, x.earthLost ? 'MẤT' : 'TRỄ 12 PHÚT'],
        ];
        mark = chartMark(x.alt / 1e6, x.s);
      } else {
        clock.textContent = `${x.clock} UTC · ${x.pic ? `ẢNH ${x.pic} · DÒNG ${x.lines} / 200` : 'CHỜ ẢNH ĐẦU TIÊN'}`;
        const showHand = x.pic === 1 && !x.done;
        handImg.style.display = showHand ? 'block' : 'none';
        handMask.style.display = showHand ? 'block' : 'none';
        picCv.style.display = showHand ? 'none' : 'block';
        if (showHand) {
          handMask.style.transform = `scaleX(${(1 - x.lines / 200).toFixed(3)})`;
          picTxt.textContent = '';
          picFoot.textContent = 'ẢNH SỐ 1 (MÉP HÀNH TINH), BẢN TÔ MÀU TAY NGAY ĐÊM 15/7/1965: DÁN TỪNG DẢI GIẤY IN SỐ, TÔ THEO BẢNG MÀU · NASA/JPL-CALTECH/DAN GOODS';
        } else {
          const pic = x.done ? 11 : x.pic;
          paintPic(pic, x.done ? 200 : x.lines);
          picTxt.innerHTML = pic === 11 ? `ẢNH SỐ 11<br>HỐ VA CHẠM ~120 KM<br>VÙNG ATLANTIS<br><br>${x.done ? 200 : x.lines} / 200 DÒNG` : `ẢNH SỐ ${pic}<br><br>${x.lines} / 200 DÒNG<br><br>TRANG CHỈ CÓ<br>DỮ LIỆU THẬT CỦA<br>ẢNH SỐ 11`;
          picFoot.textContent = pic === 11 ? 'ẢNH THẬT (NASA/JPL PIA02980), 200 × 200 ĐIỂM, 64 MỨC XÁM: ĐÚNG ĐỘ PHÂN GIẢI CỦA CAMERA' : 'MỖI DÒNG 200 ĐIỂM × 6 BIT = 1.200 BIT · Ở 8⅓ BIT/S MẤT 2,4 PHÚT MỘT DÒNG';
        }
        tag02.innerHTML = 'GỬI ẢNH VỀ<span class="tag">ƯỚC TÍNH: GIỜ</span>';
        rows = [
          ['ẢNH', x.pic / 21, x.done ? '21 / 21' : `${x.pic} / 21`],
          ['DÒNG', x.lines / 200, `${x.lines} / 200`],
          ['TỐC ĐỘ', 0.05, '8⅓ bit/s'],
          ['MỖI ẢNH', 0.4, '240.000 bit'],
          ['MỘT ẢNH MẤT', 0.4, '≈8 giờ'],
          ['ĐÃ NHẬN', x.bits / 5.04e6, `${vn(x.bits / 1e6, 2)} Mbit`],
        ];
        mark = chartMark(x.bits / 1e6, x.h);
      }
      tlTime.textContent = {
        dep: '28/11/1964 · ATLAS-AGENA PHÓNG 14:22 UTC · TÁCH 15:07 · XOÈ PIN 15:15 · KHOÁ MẶT TRỜI ≈15:31',
        mcc: '05/12/1964 · CÁCH TRÁI ĐẤT 2.022.400 KM · LẦN ĐỐT DUY NHẤT CỦA CHUYẾN BAY',
        enc: '15/07/1965 · ẢNH 00:18–00:43 · GẦN NHẤT 01:00:57 · KHUẤT 02:19–03:13 UTC (TRÊN TÀU)',
        play: '15/07 → 24/07/1965 · 8⅓ BIT/S · MỖI ẢNH GỬI 2 LẦN, XONG HẲN 03/08/1965',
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
export {PICS};
