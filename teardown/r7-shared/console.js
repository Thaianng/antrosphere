// The R-7 / Sputnik console at 1600 x 900, in Vietnamese (the Voyager/Cassini/V-2 layout): header; 01 the T clock, the
// phase and the climb to orbit drawn to true scale over the curved Earth; 02 the readouts with a speed curve; 03 the
// part card; 04 sequence; 05 parts; 06 views; 07 display; the timeline; labels with leaders; the pointer.
import {MARKS, ORBIT, P, SIM, stateAt, T_CUT, T_END, T_PS, T_SEP} from './flight.js';

export const C = {ink: '#1f2428', mute: '#86909a', faint: '#cfd6dc', line: '#dfe4e8', panel: 'rgba(250,251,252,.95)', or: '#e3562a', gold: '#c48a1e', blue: '#2f6fa3', green: '#2f9e6b'};
export const PARTS = ['ps', 'gyro', 'lox', 'ker', 'eng', 'side', 'pad'];
export const PART_LABEL = {ps: 'SPUTNIK', gyro: 'KHOANG MÁY', lox: 'BÌNH OXY', ker: 'DẦU HOẢ', eng: 'RD-108', side: 'KHỐI BÊN', pad: 'BỆ TULPAN'};
export const VIEWS = ['hero', 'wide', 'tail', 'chase'];
export const VIEW_LABEL = {hero: 'CẬN CẢNH', wide: 'TOÀN CẢNH', tail: 'ĐUÔI', chase: 'BAY THEO'};
export const DISPLAY = ['labels', 'section', 'exploded', 'orbit'];
export const DISPLAY_LABEL = {labels: 'NHÃN', section: 'CẮT LỚP', exploded: 'TÁCH RỜI', orbit: 'XOAY'};
export const SEQS = ['fire', 'arc'];
export const SEQ_LABEL = {fire: 'PHÓNG', arc: 'LÊN QUỸ ĐẠO'};
export const FIRE_RANGE = [-22, 30];
export const ARC_RANGE = [0, T_END];

const vn = (x, d = 0) => x.toLocaleString('vi-VN', {minimumFractionDigits: d, maximumFractionDigits: d});
export const CARD = {
  all: {t: 'R-7 · Sputnik 1', d: 'Tên lửa liên lục địa đầu tiên, bỏ đầu đạn để mang vệ tinh. Khi rời bệ, 20 buồng đốt chính và 12 buồng lái cùng cháy; 4 khối bên tách ra ở giây 116, khối lõi đốt tiếp tới giây 295 rồi cùng Sputnik vào quỹ đạo.', s: [['29,2 m', 'CHIỀU CAO'], ['267 t', 'LÚC PHÓNG'], ['~400 t', 'LỰC ĐẨY']]},
  ps: {t: 'Sputnik 1 (PS-1)', d: 'Quả cầu hợp kim nhôm AMg6 dày 2 mm, nạp nitơ khô 1,3 atm. Khối pin bạc-kẽm bát giác 51 kg ôm máy phát ở giữa; quạt thổi nitơ dọc vỏ để giữ nhiệt. Bốn ăng-ten gập sát trong phễu nối, bật ra 35° khi tách.', s: [['83,6 kg', 'KHỐI LƯỢNG'], ['58 cm', 'ĐƯỜNG KÍNH'], ['20 + 40 MHz', 'TẦN SỐ']]},
  gyro: {t: 'Khoang thiết bị', d: 'Điều khiển tự động: con quay giữ hướng, con lắc đo gia tốc, bộ chương trình nghiêng tên lửa theo giờ đã định, máy phát đo xa Tral. Bản 8K71PS đã bỏ hệ điều khiển vô tuyến của tên lửa chiến đấu.', s: [['2', 'CON QUAY'], ['Tral', 'ĐO XA'], ['2,1 m', 'DÀI']]},
  lox: {t: 'Bình oxy + vành chịu lực', d: 'Bình oxy lỏng ở trên, hai mặt nón úp đáy vào nhau. Chỗ rộng nhất (2,95 m) là vành chịu lực có 4 hốc cầu: mũi 4 khối bên tì vào đây mà đẩy cả tên lửa. Oxy −183 °C làm vỏ phủ băng trắng.', s: [['64,7 t', 'OXY LỎNG'], ['2,95 m', 'CHỖ RỘNG NHẤT'], ['4', 'HỐC CẦU']]},
  ker: {t: 'Bình dầu hoả + bình xuyến', d: 'Dầu hoả ở dưới, ống oxy chạy xuyên qua giữa. Dưới nữa là bình xuyến hydro peroxit (chạy tua-bin) và bình nitơ lỏng (nén bình). Chuyến này hệ cân bình hỏng ở giây 16: dầu hoả cạn sớm, máy tắt sớm 1 giây.', s: [['27,1 t', 'DẦU HOẢ'], ['~2,7 t', 'H₂O₂'], ['−1 s', 'TẮT SỚM']]},
  eng: {t: 'Động cơ lõi RD-108', d: 'Bốn buồng chính cố định và bốn buồng lái xoay ±45° nằm giữa các khối bên. Tua-bin chạy bằng hơi hydro peroxit, 8.300 vòng/phút, kéo bơm oxy và bơm dầu hoả. Buồng đốt 3.520 K, làm mát bằng chính dầu hoả.', s: [['~92 t', 'LỰC ĐẨY (CK)'], [vn(P.rpm), 'VÒNG/PHÚT'], ['295 s', 'THỜI GIAN ĐỐT']]},
  side: {t: 'Khối bên + RD-107', d: 'Bốn khối giống nhau, mỗi khối dài 19,6 m. Bình oxy hình nón ở trên, dầu hoả ở dưới; RD-107 có 4 buồng chính, 2 buồng lái và một bánh lái gió tam giác. Khi tách, khí trong bình oxy phụt qua lỗ ở mũi, đẩy mũi khối văng ra.', s: [['42 t', 'MỖI KHỐI'], ['81 t', 'LỰC ĐẨY MỖI KHỐI'], ['116 s', 'TÁCH']]},
  pad: {t: 'Bệ phóng Tulpan', d: 'Tên lửa không đứng trên đuôi mà treo: bốn giàn đỡ ôm mũi các khối bên, giữ 270 tấn lơ lửng trên hố lửa sâu 45 m. Tên lửa nhích lên, đối trọng kéo giàn đỡ ngả ra như cánh hoa tulip nở.', s: [['45 m', 'HỐ LỬA SÂU'], ['40 × 40 m', 'SÀN PHÓNG'], ['4', 'GIÀN ĐỠ']]},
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
.bt{position:absolute;height:21px;padding:0 8px;display:flex;align-items:center;justify-content:center;border:1px solid ${C.faint};border-radius:4px;background:#fff;font:700 9.4px 'JetBrains Mono',monospace;letter-spacing:1px;color:${C.ink};white-space:nowrap}
.call{position:absolute;white-space:nowrap}
.call b{display:flex;align-items:center;gap:6px;font:700 10.5px 'JetBrains Mono',monospace;letter-spacing:1px;color:#f4f6f8;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.call b i{display:block;width:6px;height:6px;background:${C.or}}
.call span{display:block;font:600 8.6px 'JetBrains Mono',monospace;letter-spacing:.8px;color:#cdd5dc;margin-top:2px;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 8px rgba(0,0,0,.7)}
.hd{color:#eef2f5!important;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 1px 2px rgba(0,0,0,.3))}
.ring{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:1.5px solid ${C.or};opacity:0;z-index:49}
.tag{display:inline-block;margin-left:6px;padding:0 4px;border:1px solid ${C.faint};border-radius:3px;font:700 7.4px 'JetBrains Mono',monospace;letter-spacing:.8px;color:${C.mute};vertical-align:1px}

.film .ctl{display:none!important}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
const mmss = (s) => {
  const a = Math.abs(s);
  const m = Math.floor(a / 60);
  const x = a - m * 60;
  return `${String(m).padStart(2, '0')}:${x.toFixed(1).padStart(4, '0').replace('.', ',')}`;
};
export const xClock = (t) => `T ${t < 0 ? '−' : '+'} ${mmss(t)}`;

/** what is happening at T (the orange line in panel 01) */
export function phaseText(f) {
  const t = f.t;
  if (t < P.tCmd) return 'ĐÃ NẠP NHIÊN LIỆU · OXY LỎNG BỐC HƠI QUA VAN XẢ · GIÀN PHỤC VỤ ĐÃ HẠ';
  if (t < P.tPre) return 'LỆNH PHÓNG: NGÒI LỬA CHÁY CÙNG LÚC TRONG CẢ 32 BUỒNG ĐỐT';
  if (t < P.tInter) return 'TẦNG SƠ BỘ: NHIÊN LIỆU TỰ CHẢY, CHƯA CÓ BƠM · 32 NGỌN ĐUỐC NHỎ';
  if (t < 0) return 'TẦNG TRUNG GIAN: TUA-BIN BỐN KHỐI BÊN QUAY LÊN, 73 % LỰC ĐẨY';
  if (t < 1.2) return 'LÕI VÀO TẦNG CHÍNH · LỰC ĐẨY VƯỢT TRỌNG LƯỢNG: RỜI BỆ';
  if (t < 6.5) return 'GIÀN ĐỠ NGẢ RA NHƯ CÁNH HOA · TÊN LỬA NHÍCH LÊN CHẬM';
  if (t < 20) return 'KHỐI G LÊN LỰC CHẬM: BUỒNG LÁI XOAY 17°, BÁNH LÁI 10° GIỮ HƯỚNG';
  if (t < MARKS.sonic.t) return 'NGHIÊNG DẦN VỀ HƯỚNG ĐÔNG BẮC (37°) · SẮP VƯỢT TỐC ĐỘ ÂM THANH';
  if (t < 75) return 'VƯỢT ÂM · ÁP SUẤT ĐỘNG LỚN NHẤT ~42 KPA Ở ĐỘ CAO 11 KM';
  if (t < P.tThr) return 'KHÔNG KHÍ LOÃNG DẦN · LUỒNG LỬA PHÌNH TO';
  if (t < T_SEP) return 'KHỐI BÊN GIẢM CÒN 73 % · SẮP TÁCH';
  if (t < T_SEP + 8) return 'TÁCH KHỐI: “CHỮ THẬP KOROLEV” · BỐN KHỐI VĂNG RA';
  if (t < 260) return 'KHỐI LÕI ĐỐT MỘT MÌNH · CÀNG NHẸ CÀNG TĂNG TỐC';
  if (t < T_CUT) return 'SẮP ĐỦ TỐC ĐỘ QUỸ ĐẠO · GIA TỐC LÊN TỚI 12 g';
  if (t < T_CUT + 3) return 'TẮT MÁY: HẾT DẦU HOẢ, SỚM 1 GIÂY · CAO 228 KM';
  if (t < T_PS) return 'BAY TỰ DO 20 GIÂY TRƯỚC KHI TÁCH VỆ TINH';
  if (t < T_PS + 3) return 'NẮP MŨI BẬT RA · LÒ XO ĐẨY SPUTNIK RA, ĂNG-TEN BUNG';
  return `BÍP… BÍP… · QUỸ ĐẠO 228 × 947 KM · ${vn(96.2, 1)} PHÚT MỘT VÒNG`;
}

export function createConsole(app, opts = {}) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  if (opts.film) ui.classList.add('film');
  let CTL = false; // controls: hidden in the film (nobody can press them in a video)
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
  add(`<div style="position:absolute;left:0;top:0;width:1600px;height:150px;background:linear-gradient(rgba(5,9,16,.82),rgba(5,9,16,.45) 60%,rgba(5,9,16,0))"></div>`);
  add(`<div style="position:absolute;left:0;top:850px;width:1600px;height:50px;background:linear-gradient(rgba(5,9,16,0),rgba(5,9,16,.7))"></div>`);
  add(`<div style="position:absolute;left:0;top:0;width:160px;height:89px;background:${C.or}"></div>`);
  add(`<svg style="position:absolute;left:24px;top:18px" width="40" height="52" viewBox="0 0 40 52"><path d="M20 3c5 6 6 12 6 18v19h-12V21c0-6 1-12 6-18z" fill="#fff"/><path d="M14 32l-7 9v5l7-4zM26 32l7 9v5l-7-4z" fill="#fff"/><path d="M17 44h6l-1 5h-4z" fill="#fff" opacity=".8"/></svg>`);
  add(`<div class="mo" style="position:absolute;left:74px;top:34px;color:#fff;font-size:17px;font-weight:700;letter-spacing:3px">R-7</div>`);
  add(`<div class="sm hd" style="position:absolute;left:182px;top:21px;letter-spacing:2.2px">MỘT CHÚT VŨ TRỤ · MỔ XẺ TÊN LỬA</div>`);
  add(`<div class="hd" style="position:absolute;left:181px;top:36px;font-size:33px;font-weight:700;letter-spacing:-.6px;line-height:1">R-7 + Sputnik 1 <span style="color:${C.or};font-weight:400">/</span></div>`);
  add(`<div class="mo" style="position:absolute;left:182px;top:76px;font-size:11.2px;letter-spacing:1.8px;color:#b9c3cc">LIÊN XÔ · TYURATAM (BAIKONUR) · 04/10/1957, 22:28 GIỜ MOSKVA · VỆ TINH NHÂN TẠO ĐẦU TIÊN</div>`);
  add(`<div class="sm hd" style="position:absolute;left:1046px;top:49px;letter-spacing:2.2px;font-size:9.6px">MÔ HÌNH THEO KÍCH THƯỚC THẬT</div>`);
  add(`<div class="mo" style="position:absolute;left:1316px;top:47px;color:${C.or};font-size:12px;letter-spacing:-1px">//////</div>`);
  add(`<div style="position:absolute;left:1376px;top:34px;color:${C.or};font-size:39px;font-weight:700;letter-spacing:-.8px;line-height:1">29 M</div>`);
  add(`<div style="position:absolute;left:1484px;top:33px;width:1px;height:44px;background:${C.faint}"></div>`);
  add(`<div class="sm hd" style="position:absolute;left:1498px;top:34px;line-height:14px;letter-spacing:2px">CAO<br>267 TẤN<br>LÚC PHÓNG</div>`);
  {
    let h = '';
    for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) h += `<path d="M${c * 25.5 + 4} ${r * 25.5}v8M${c * 25.5} ${r * 25.5 + 4}h8" stroke="${C.or}" stroke-width="1.1" opacity=".6"/>`;
    add(`<svg style="position:absolute;left:808px;top:80px" width="300" height="64">${h}</svg>`);
  }

  // ------------------------------------------------------------ 01 clock, phase, trajectory
  panel(28, 112, 282, 318, 'NHIỆM VỤ', '01');
  const date = add(`<div class="mo" style="position:absolute;left:42px;top:146px;font-size:25px;font-weight:700;letter-spacing:-.5px"></div>`);
  const clock = add(`<div class="sm" style="position:absolute;left:43px;top:178px"></div>`);
  const phase = add(`<div class="mo" style="position:absolute;left:42px;top:196px;width:256px;font-size:9.6px;line-height:1.45;font-weight:700;letter-spacing:.8px;color:${C.or};white-space:normal"></div>`);
  add(`<div style="position:absolute;left:42px;top:236px;width:254px;height:1px;background:${C.line}"></div>`);
  const dia = add(`<svg style="position:absolute;left:42px;top:242px" width="254" height="182"></svg>`);

  // ------------------------------------------------------------ 02 readouts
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

  // ------------------------------------------------------------ 03 card
  panel(1313, 112, 258, 222, 'BỘ PHẬN', '03');
  const cardT = add(`<div style="position:absolute;left:1327px;top:146px;font-size:17px;font-weight:700;letter-spacing:-.2px"></div>`);
  const cardD = add(`<div style="position:absolute;left:1327px;top:172px;width:232px;font-size:10.6px;line-height:1.5;color:#4b555e"></div>`);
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
  btn.fire = add(`<div class="bt" style="left:1330px;top:384px;width:84px;height:24px;border:none;background:transparent">${SEQ_LABEL.fire}</div>`);
  btn.arc = add(`<div class="bt" style="left:1414px;top:384px;width:140px;height:24px;border:none;background:transparent">${SEQ_LABEL.arc}</div>`);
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

  // ------------------------------------------------------------ footer
  add(`<div class="sm" style="position:absolute;left:27px;top:880px;letter-spacing:2px;color:#aeb8c2">MÔ HÌNH ANTROSPHERE · SỐ LIỆU: RUSSIANSPACEWEB (A. ZAK) · LPRE.DE (ENERGOMASH) · QUỸ ĐẠO: MÔ HÌNH, KHỚP TELEMETRY · ĐÈN PHA: MINH HOẠ</div>`);
  add(`<div class="sm hd" style="position:absolute;right:28px;top:880px;letter-spacing:2px">MỘT CHÚT VŨ TRỤ <span style="color:${C.or}">//////</span></div>`);

  // ------------------------------------------------------------ labels, the pointer
  const callSvg = add(`<svg data-callouts style="position:absolute;inset:0;overflow:visible" width="1600" height="900"></svg>`);
  const callG = add(`<div data-callouts style="position:absolute;inset:0"></div>`);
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

  // ------------------------------------------------------------ 01 diagram: the climb to orbit to true scale, over the curved Earth
  const TD = {x0: 8, x1: 246, y0: 132};
  const kx = (TD.x1 - TD.x0) / 860000; // px per metre, both axes (true scale)
  const RE = 6371000;
  // a point at down-range distance x and altitude h, the launch site's local horizontal along the page
  const tdp = (x, h) => {
    const a = x / RE;
    return [TD.x0 + (RE + h) * Math.sin(a) * kx, TD.y0 - ((RE + h) * Math.cos(a) - RE) * kx];
  };
  let arcBase = '';
  {
    const line = (h, x1 = 900000) => {
      let e = '';
      for (let x = 0; x <= x1; x += 20000) {
        const [px, py] = tdp(x, h);
        e += `${e ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      return e;
    };
    arcBase += `<path d="${line(0)}" fill="none" stroke="${C.ink}" stroke-width="1"/>`;
    arcBase += `<path d="${line(100000)}" fill="none" stroke="${C.line}" stroke-dasharray="2 2"/>`;
    const [gx, gy] = tdp(880000, 100000);
    arcBase += `<text x="${(gx - 32).toFixed(1)}" y="${(gy - 3).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">100 KM</text>`;
    let b = '';
    let c = '';
    SIM.rows.forEach((r) => {
      const [px, py] = tdp(r[1], r[2]);
      if (r[0] <= T_CUT) b += `${b ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
      else c += `${c ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`;
    });
    arcBase += `<path d="${b}" fill="none" stroke="${C.or}" stroke-width="3" opacity=".45"/>`;
    arcBase += `<path d="${c}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-dasharray="3 2"/>`;
    const mark = (x, h, txt, dx, dy) => {
      const [px, py] = tdp(x, h);
      return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="${C.ink}"/><text x="${(px + dx).toFixed(1)}" y="${(py + dy).toFixed(1)}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">${txt}</text>`;
    };
    arcBase += mark(MARKS.sep.x, MARKS.sep.h, `TÁCH KHỐI ${vn(MARKS.sep.h / 1000, 0)} KM`, 4, -4);
    arcBase += mark(MARKS.cut.x, MARKS.cut.h, `TẮT MÁY ${vn(MARKS.cut.h / 1000, 0)} KM`, -44, -7);
    arcBase += `<text x="${TD.x0}" y="${TD.y0 + 12}" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">BỆ PHÓNG</text>`;
    arcBase += `<text x="0" y="164" font-size="6.8" fill="${C.ink}" font-family="JetBrains Mono" font-weight="700">QUỸ ĐẠO 228 × 947 KM · ${vn(96.2, 1)} PHÚT · NGHIÊNG 65,1°</text>`;
    arcBase += `<text x="0" y="177" font-size="6.8" fill="${C.mute}" font-family="JetBrains Mono">ĐÚNG TỈ LỆ, CẢ ĐỘ CONG TRÁI ĐẤT · MÔ HÌNH ${vn(ORBIT.per, 0)} × ${vn(ORBIT.apo, 0)} KM</text>`;
  }

  // ------------------------------------------------------------ 02 charts: thrust on the pad; speed through the climb
  const PC = {x0: 22, x1: 250, y0: 62, y1: 6};
  const fChart = (() => {
    const px = (t) => PC.x0 + ((t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0])) * (PC.x1 - PC.x0);
    const py = (F) => PC.y0 - (F / 450) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [100, 200, 300, 400]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    for (const t of [-20, -10, 0, 10, 20]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t}</text>`;
    let d = '';
    let w = '';
    for (let t = FIRE_RANGE[0]; t <= FIRE_RANGE[1]; t += 0.25) {
      const f = stateAt(t);
      d += `${d ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.thrust / 9806.65).toFixed(1)}`;
      w += `${w ? 'L' : 'M'}${px(t).toFixed(1)} ${py(f.m / 1000).toFixed(1)}`;
    }
    b += `<path d="${w}" fill="none" stroke="${C.mute}" stroke-width=".8" stroke-dasharray="2 2"/>`;
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();
  const vChart = (() => {
    const px = (t) => PC.x0 + (t / ARC_RANGE[1]) * (PC.x1 - PC.x0);
    const py = (v) => PC.y0 - (v / 8200) * (PC.y0 - PC.y1);
    let b = `<line x1="${PC.x0}" x2="${PC.x1}" y1="${PC.y0}" y2="${PC.y0}" stroke="${C.ink}" stroke-width="1"/>`;
    for (const v of [2, 4, 6, 8]) b += `<line x1="${PC.x0}" x2="${PC.x1}" y1="${py(v * 1000).toFixed(1)}" y2="${py(v * 1000).toFixed(1)}" stroke="${C.line}"/><text x="0" y="${(py(v * 1000) + 3).toFixed(1)}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${v}</text>`;
    for (const t of [0, 100, 200, 300]) b += `<text x="${(px(t) - 6).toFixed(1)}" y="${PC.y0 + 12}" font-size="7.5" fill="${C.mute}" font-family="JetBrains Mono">${t} s</text>`;
    let d = '';
    SIM.rows.forEach((r, i) => {
      if (i % 10) return;
      d += `${d ? 'L' : 'M'}${px(r[0]).toFixed(1)} ${py(r[3]).toFixed(1)}`;
    });
    b += `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
    return {base: b, px, py};
  })();

  // ------------------------------------------------------------ timeline ticks per sequence
  const tickSet = (list, xOf) => {
    let h = '';
    list.forEach(([v, n], i) => {
      const x = TL.x + xOf(v) * TL.w;
      h += `<div style="position:absolute;left:${x - 0.5}px;top:814px;width:1px;height:15px;background:${C.mute}"></div>`;
      h += `<div class="sm" style="position:absolute;left:${x}px;top:${i % 2 ? 802 : 790}px;transform:translateX(-50%);font-size:7.6px;letter-spacing:.6px">${n}</div>`;
    });
    return h;
  };
  const fireX = (t) => (t - FIRE_RANGE[0]) / (FIRE_RANGE[1] - FIRE_RANGE[0]);
  const arcX = (t) => (t - ARC_RANGE[0]) / (ARC_RANGE[1] - ARC_RANGE[0]);
  const TICKS = {
    fire: tickSet([[P.tCmd, 'LỆNH PHÓNG'], [P.tInter, 'TRUNG GIAN'], [0, 'RỜI BỆ'], [P.tMain, 'TẦNG CHÍNH']], fireX),
    arc: tickSet([[MARKS.maxq.t, 'MAX Q'], [T_SEP, 'TÁCH KHỐI'], [T_CUT, 'TẮT MÁY'], [T_PS, 'SPUTNIK']], arcX),
  };
  let tickMode = '';

  return {
    spots,
    btn,
    root: ui,
    TL,
    SP,
    fireX,
    arcX,
    update(s) {
      const f = s.mission;
      const arc = s.seq === 'arc';
      // 01
      date.textContent = xClock(f.t);
      clock.textContent = f.lifted ? `T = 22:28:34 GIỜ MOSKVA, RỜI BỆ · ĐÃ BAY ${vn(Math.max(0, f.t), 0)} S` : 'T = 22:28:34 GIỜ MOSKVA, LÚC RỜI BỆ';
      phase.textContent = phaseText(f);
      {
        const [px, py] = tdp(f.x, f.h);
        dia.innerHTML = arcBase + `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${C.or}" stroke="#fff" stroke-width="1.5"/>`;
      }
      // 02
      tag02.innerHTML = 'TÊN LỬA<span class="tag">QUỸ ĐẠO: MÔ HÌNH</span>';
      const rows = [
        ['LỰC ĐẨY', f.thrust / 4.2e6, f.thrust > 1000 ? `${vn(f.thrust / 9806.65, 0)} tấn` : '—'],
        ['VẬN TỐC', f.v / 7900, f.v < 1 ? '0 m/s' : f.v < 3000 ? `${vn(f.v, 0)} m/s · M${vn(f.mach, 1)}` : `${vn(f.v, 0)} m/s`],
        ['ĐỘ CAO', f.h / 230000, f.h < 1000 ? `${vn(f.h, 0)} m` : `${vn(f.h / 1000, 1)} km`],
        ['GIA TỐC', f.acc / 12.6, f.lifted ? `${vn(f.cut ? 0 : f.acc, 1)} g` : '1,0 g'],
        ['KHỐI LƯỢNG', f.m / 272000, `${vn(f.m / 1000, 1)} tấn`],
        ['DẦU HOẢ LÕI', f.fillCoreKer, `${vn(f.coreKerKg, 0)} kg`],
      ];
      if (!arc) {
        chartT.textContent = 'LỰC ĐẨY · TẤN (NÉT ĐỨT: TRỌNG LƯỢNG)';
        const tt = Math.min(FIRE_RANGE[1], Math.max(FIRE_RANGE[0], f.t));
        const mx = fChart.px(tt);
        const my = fChart.py(f.thrust / 9806.65);
        chart.innerHTML = fChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      } else {
        chartT.textContent = 'VẬN TỐC · KM/S';
        const mx = vChart.px(Math.max(0, f.t));
        const my = vChart.py(f.v);
        chart.innerHTML = vChart.base + `<line x1="${mx.toFixed(1)}" x2="${mx.toFixed(1)}" y1="${PC.y1}" y2="${PC.y0}" stroke="${C.or}" stroke-width=".8" stroke-dasharray="2 2"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="3.4" fill="${C.or}"/>`;
      }
      bars.forEach((b, i) => {
        b.n.textContent = rows[i][0];
        b.f.style.width = `${(Math.min(1, Math.max(0, rows[i][1])) * 76).toFixed(1)}px`;
        b.v.textContent = rows[i][2];
      });
      // 03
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
        const on = s.seq === k;
        btn[k].style.background = on ? C.or : 'transparent';
        btn[k].style.color = on ? '#fff' : '#7d8892';
        btn[k].style.borderRadius = '4px';
      }
      for (const k of PARTS) onBtn(k, s.focus === k);
      for (const k of VIEWS) onBtn(k, s.view === k);
      for (const k of DISPLAY) onBtn(k, !!s.display[k]);
      // 08
      btn.play.innerHTML = s.paused ? '▶' : '❚❚';
      if (tickMode !== s.seq) {
        tickMode = s.seq;
        ticks.innerHTML = TICKS[s.seq];
      }
      const k = arc ? arcX(Math.max(ARC_RANGE[0], Math.min(ARC_RANGE[1], f.t))) : fireX(Math.max(FIRE_RANGE[0], Math.min(FIRE_RANGE[1], f.t)));
      tlFill.style.width = `${(k * TL.w).toFixed(1)}px`;
      tlKnob.style.left = `${(TL.x + k * TL.w).toFixed(1)}px`;
      tlTime.textContent = arc ? `RỜI BỆ → QUỸ ĐẠO · ${xClock(f.t)} · CÁCH BỆ ${vn(f.x / 1000, 0)} KM` : `LỆNH PHÓNG → RỜI BỆ · ${xClock(f.t)}`;
      const sk = s.speedK;
      spFill.style.width = `${(sk * SP.w).toFixed(1)}px`;
      spKnob.style.left = `${(SP.x + sk * SP.w).toFixed(1)}px`;
      spVal.textContent = `${s.speed.toFixed(1)}×`;
      // labels
      let lh = '';
      let ch = '';
      for (const c of s.callouts) {
        if (c.o < 0.02 || !c.at) continue;
        const [ax, ay] = c.at;
        const [lx, ly] = c.label;
        const right = lx > ax;
        const ex = right ? lx - 6 : lx + c.w + 6;
        lh += `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${(ly + 7).toFixed(1)}" fill="none" stroke="${C.or}" stroke-width=".9" opacity="${c.o.toFixed(2)}"/><circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.6" fill="${C.or}" opacity="${c.o.toFixed(2)}"/>`;
        ch += `<div class="call" style="left:${lx.toFixed(1)}px;top:${(ly - 1).toFixed(1)}px;opacity:${c.o.toFixed(2)}"><b><i></i>${c.name}</b><span>${c.sub}</span></div>`;
      }
      callSvg.innerHTML = lh;
      callG.innerHTML = ch;
      pointer(s.cursor);
    },
    pointer,
  };
}
