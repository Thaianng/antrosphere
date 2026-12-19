// Rời Trái Đất: game state, workshop, mini games, flight.
import * as T from 'three'
import { World, geo } from './world.ts'
import { Show, CAMS, autoWarp, type CamKey, type Shot } from './show.ts'
import { setLogo } from './rocket.ts'
import { Flight, design, type Build, type StageBuild } from './sim.ts'
import { FUELS, FUEL_IDS, MISSIONS, RE, air, type FuelId, type Mission } from './data.ts'
import { LESSONS, verdict } from './lessons.ts'
import { Sound } from './audio.ts'

const $ = <E extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as E
const ui = $('#ui'), q = new URLSearchParams(location.search), snd = new Sound(), vi = (n: number, d = 1) => n.toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d }), clamp = T.MathUtils.clamp

// --- saved state ---
interface Save { m: number; max: number; spent: number; got: string[]; open: FuelId[]; q: Partial<Record<FuelId, number>>; builds: Record<number, StageBuild[]>; auto: Record<number, boolean>; flights: number; mute: boolean }
const KEY = 'roi-trai-dat-1', fresh = (): Save => ({ m: 1, max: 1, spent: 0, got: [], open: ['bp'], q: {}, builds: { 1: [{ fuel: 'bp', prop: 6, engines: 2 }], 2: [{ fuel: 'bp', prop: 20, engines: 6 }] }, auto: { 1: false, 2: false }, flights: 0, mute: false })
let S: Save = fresh(); try { const j = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (j && !q.has('new')) S = { ...fresh(), ...j } } catch { /* private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private mode */ } }
const points = () => S.got.reduce((a, id) => a + (LESSONS[id]?.pts ?? 0), 0) - S.spent, has = (id: string) => S.got.includes(id), mission = (): Mission => MISSIONS[S.m - 1], stages = () => S.builds[S.m]
const learn = (ids: string[]) => { const n = ids.filter(i => LESSONS[i] && !has(i)); S.got.push(...new Set(n)); save(); return [...new Set(n)] }
const build = (): Build => ({ stages: stages().map(s => ({ ...s })), payload: mission().payload, q: Object.fromEntries(FUEL_IDS.map(f => [f, S.q[f] ?? 0.85])) as Record<FuelId, number>, tested: Object.fromEntries(FUEL_IDS.map(f => [f, S.q[f] !== undefined])) as Record<FuelId, boolean> })

// --- world ---
const canvas = $<HTMLCanvasElement>('#view'), w = new World(canvas), img = new Image(); img.src = './tex/logo.png'
let show: Show, screen: 'title' | 'shop' | 'balloon' | 'cannon' | 'test' | 'flight' | 'result' = 'title', tab = 0, time = 0
function resize() { const W = innerWidth, H = innerHeight, p = H > W; w.size(W, H, Math.min(devicePixelRatio, +(q.get('dpr') ?? (W * H > 2.2e6 ? 1 : 1.5)))); if (show) show.portrait = p; layout() }
function layout() { const p = innerHeight > innerWidth, side = screen === 'shop' || screen === 'balloon' || screen === 'cannon' || screen === 'test' || screen === 'result'; w.shiftX = side && !p ? Math.min(0.17, 212 / innerWidth) : screen === 'title' && !p ? 0.16 : 0; if (!p) { w.shiftY = 0; if (show) show.fit = 1 } else fitPortrait(1) }
// portrait: centre the picture in the space left above the card, and pull the camera back until it fits
function fitPortrait(k: number) { if (!show) return; const c = screen === 'flight' ? null : ui.querySelector('.panel,.card,.result,.title'), H = innerHeight, top = screen === 'title' ? 0 : 62, y = c ? Math.max(top + 90, c.getBoundingClientRect().top) : H, free = (y - top) / H, sy = c ? (top + y) / 2 / H - 0.5 : 0, ft = c ? clamp(0.62 / free, 1, 2.6) : 1; w.shiftY += (sy - w.shiftY) * k; show.fit += (ft - show.fit) * k }
const go = (s: typeof screen) => { screen = s; show.yaw = show.tilt = 0; show.zoom = 1; layout(); $('#labels').innerHTML = '' }

// pointer: drag to look around, wheel or pinch to zoom
{ let last: [number, number] | null = null, pinch = 0; const pts = new Map<number, [number, number]>()
  canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); pinch = 0 })
  canvas.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !show) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) show.zoom = clamp(show.zoom * pinch / d, 0.45, 3.5); pinch = d; return } if (last) { show.yaw -= (e.clientX - last[0]) * 0.006; show.tilt = clamp(show.tilt + (e.clientY - last[1]) * 0.004, -0.9, 1.3); last = [e.clientX, e.clientY] } })
  const up = (e: PointerEvent) => { pts.delete(e.pointerId); last = null; pinch = 0 }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (show) show.zoom = clamp(show.zoom * Math.exp(e.deltaY * 0.001), 0.45, 3.5) }, { passive: false }) }

// --- title ---
function title() {
  go('title'); ui.innerHTML = `<section class="title"><h1>Rời Trái Đất</h1><p>Muốn bay tới đâu, phải hiểu nơi đó trước.</p><div class="row"><button class="b main" id="go">${S.flights || S.got.length ? 'Chơi tiếp' : 'Ra bãi phóng'}</button>${S.flights || S.got.length ? '<button class="b" id="re">Chơi lại từ đầu</button>' : ''}</div></section>`
  $('#go').onclick = () => { snd.start(); snd.mute(S.mute); shop(S.got.length ? 2 : 0) }; const re = $('#re'); if (re) re.onclick = () => { if (confirm('Xoá tiến trình và chơi lại từ đầu?')) { S = fresh(); save(); show.setRocket(build(), mission().ap); title() } }
}

// --- workshop ---
const TABS = ['Thăm dò', 'Nhiên liệu', 'Lắp ráp', 'Phóng']
function shop(t = tab) { tab = t; go('shop'); show.setRocket(build(), mission().ap); snd.engine(0, 1); drawShop() }
function topBar() { return `<div class="top"><div class="pts" title="Điểm hiểu biết">Hiểu biết <b class="num">${points()}</b></div><button class="b" id="notes">Sổ tay</button><button class="b" id="mute">${S.mute ? 'Bật tiếng' : 'Tắt tiếng'}</button></div>` }
function bindTop() { $('#notes').onclick = notes; $('#mute').onclick = () => { S.mute = !S.mute; snd.start(); snd.mute(S.mute); save(); $('#mute').textContent = S.mute ? 'Bật tiếng' : 'Tắt tiếng' } }
function drawShop() {
  const m = mission(), y = $('.body')?.scrollTop ?? 0
  ui.innerHTML = `${topBar()}<section class="panel"><header class="head"><div class="row sp"><h2>${m.title}</h2>${S.max > 1 ? `<button class="b" id="sw" style="min-height:38px;padding:4px 12px;font-size:15px">${S.m === 1 ? 'Sang nhiệm vụ 2' : 'Về nhiệm vụ 1'}</button>` : ''}</div><p>${m.goal}</p></header><nav class="tabs" role="tablist">${TABS.map((x, i) => `<button role="tab" aria-selected="${i === tab}" data-t="${i}">${x}</button>`).join('')}</nav><div class="body">${[scoutTab, fuelTab, buildTab, launchTab][tab]()}</div>${tab >= 2 ? foot() : ''}</section>`
  bindTop(); const sw = $('#sw'); if (sw) sw.onclick = () => { S.m = 3 - S.m; save(); shop(0) }
  ui.querySelectorAll<HTMLElement>('[data-t]').forEach(b => b.onclick = () => { tab = +b.dataset.t!; drawShop() }); $('.body').scrollTop = y; [bindScout, bindFuel, bindBuild, bindLaunch][tab](); const lb = $('#launch'); if (lb) lb.onclick = launch
}
const fact = (a: string, b: string | null) => `<div><span>${a}</span>${b === null ? '<b class="q">?</b>' : `<b>${b}</b>`}</div>`
function scoutTab() {
  const a = has('air'), o = has('orbit')
  return S.m === 1 ? `<h3>${mission().ask}</h3><p>Chưa ai đo, nên chưa biết tên lửa phải mạnh cỡ nào. Thả một quả bóng mang hộp đo lên trước.</p><div class="facts">${fact('Không khí ở độ cao 30 km', a ? 'còn 1,5%' : null)}${fact('Đoạn phải chống gió', a ? '1–2 phút đầu' : null)}${fact('Sức bay cần có', a ? `khoảng ${vi(mission().need / 1000)} km/s` : null)}</div><button class="b ${a ? '' : 'main'}" id="bal">${a ? 'Thả bóng lần nữa' : 'Thả bóng thám không'}</button>`
    : `<h3>${mission().ask}</h3><p>Hộp đo lên tới vũ trụ rồi vẫn rơi. Muốn ở lại trên đó, phải biết cần bay nhanh cỡ nào. Newton từng nghĩ ra một khẩu đại bác để trả lời.</p><div class="facts">${fact('Tốc độ ngang để không rơi xuống', o ? '7,8 km/s' : null)}${fact('Sức bay cần có', o ? `khoảng ${vi(mission().need / 1000)} km/s` : null)}${fact('Máy lái tự động', o ? 'đã biết đường' : null)}</div><button class="b ${o ? '' : 'main'}" id="can">${o ? 'Bắn đại bác lần nữa' : 'Bắn đại bác của Newton'}</button>${a ? '' : '<button class="b" id="bal">Thả bóng thám không</button>'}`
}
function bindScout() { const b = $('#bal'), c = $('#can'); if (b) b.onclick = balloon; if (c) c.onclick = cannon }
function fuelTab() {
  const vmax = 4420
  return `<p>Tên lửa tiến lên nhờ ném khí ra sau. <strong>Khí phụt càng nhanh, càng cần ít nhiên liệu.</strong></p>` + FUEL_IDS.map(id => { const f = FUELS[id], op = S.open.includes(id), t = S.q[id]; return `<article class="fuel ${op ? '' : 'lock'}"><div class="row sp"><h3>${f.name}</h3><b class="num">${vi(f.first.ve / 1000)} km/s</b></div><div class="bar"><i style="width:${f.first.ve / vmax * 100}%"></i></div><small>${f.note} Giống ${f.like}.</small><div class="row sp">${op ? `<span class="small ${t === undefined ? 'bad' : 'ok'}">${t === undefined ? 'Động cơ chưa thử' : `Động cơ đạt ${Math.round(t * 100)}%`}</span><button class="b ${t === undefined ? 'main' : ''}" data-try="${id}">${t === undefined ? 'Đưa ra bệ thử' : 'Thử lại'}</button>` : `<span class="small">Cần ${f.cost} điểm hiểu biết</span><button class="b dark" data-buy="${id}" ${points() < f.cost ? 'disabled' : ''}>Nghiên cứu</button>`}</div></article>` }).join('')
}
function bindFuel() { ui.querySelectorAll<HTMLElement>('[data-buy]').forEach(b => b.onclick = () => { const id = b.dataset.buy as FuelId; S.spent += FUELS[id].cost; S.open.push(id); save(); snd.win(); drawShop() }); ui.querySelectorAll<HTMLElement>('[data-try]').forEach(b => b.onclick = () => testStand(b.dataset.try as FuelId)) }
const PROP = (v: number) => { const x = 0.3 * Math.pow(160 / 0.3, v); return x < 3 ? Math.round(x * 10) / 10 : x < 20 ? Math.round(x * 2) / 2 : Math.round(x) }, PINV = (p: number) => Math.log(p / 0.3) / Math.log(160 / 0.3)
function buildTab() {
  const st = stages(), r = design(build())
  return `<div class="row sp"><span>${mission().payloadName} nằm trên cùng</span><button class="b" id="add" ${st.length >= mission().maxStages ? 'disabled' : ''}>Thêm tầng</button></div>` + st.map((s, i) => ({ s, i })).reverse().map(({ s, i }) => `<article class="stage" data-i="${i}"><div class="row sp"><h3>Tầng ${i + 1}</h3>${st.length > 1 ? `<button class="b" data-del="${i}" style="min-height:36px;padding:3px 11px;font-size:14px">Bỏ tầng</button>` : ''}</div><div class="chips">${FUEL_IDS.filter(f => S.open.includes(f)).map(f => `<button data-f="${f}" aria-pressed="${s.fuel === f}">${FUELS[f].short}</button>`).join('')}</div><label class="small">Nhiên liệu <b class="num" data-p>${vi(s.prop, s.prop < 20 ? 1 : 0)} tấn</b><input type="range" min="0" max="1000" value="${Math.round(PINV(s.prop) * 1000)}" aria-label="Nhiên liệu tầng ${i + 1}"></label><div class="row sp"><span class="small">Động cơ</span><div class="step"><button data-e="-1" aria-label="Bớt động cơ">−</button><b>${s.engines}</b><button data-e="1" aria-label="Thêm động cơ">+</button></div><span class="small num" data-tw>${liftTxt(r.stages[i].twr, i)}</span></div></article>`).join('')
}
const liftTxt = (t: number, i: number) => `<span class="${t < (i ? 0.6 : 1.05) ? 'bad' : t < (i ? 0.85 : 1.2) ? 'warn' : 'ok'}">lực nâng gấp ${vi(t)} lần trọng lượng</span>`
function bindBuild() {
  $('#add').onclick = () => { const st = stages(), b = st[st.length - 1]; st.push({ fuel: b.fuel, prop: Math.max(0.5, PROP(PINV(b.prop / 5))), engines: 1 }); changed() }
  ui.querySelectorAll<HTMLElement>('.stage').forEach(el => { const i = +el.dataset.i!, s = stages()[i]; el.querySelectorAll<HTMLElement>('[data-f]').forEach(b => b.onclick = () => { s.fuel = b.dataset.f as FuelId; changed() }); el.querySelectorAll<HTMLElement>('[data-e]').forEach(b => b.onclick = () => { s.engines = clamp(s.engines + +b.dataset.e!, 1, 9); changed() }); const d = $('[data-del]', el); if (d) d.onclick = () => { stages().splice(i, 1); changed() }
    $<HTMLInputElement>('input', el).oninput = e => { s.prop = PROP(+(e.target as HTMLInputElement).value / 1000); $('[data-p]', el).textContent = `${vi(s.prop, s.prop < 20 ? 1 : 0)} tấn`; const r = design(build()); ui.querySelectorAll<HTMLElement>('.stage').forEach(x => $('[data-tw]', x).innerHTML = liftTxt(r.stages[+x.dataset.i!].twr, +x.dataset.i!)); refoot(); save(); clearTimeout(later); later = window.setTimeout(() => show.setRocket(build(), mission().ap), 90) } })
}
let later = 0
const changed = () => { save(); show.setRocket(build(), mission().ap); drawShop() }
function foot() { return `<footer class="foot" id="foot">${footIn()}</footer>` }
function footIn() { const r = design(build()), m = mission(), known = has(m.id === 1 ? 'air' : 'orbit'), dv = r.dv / 1000, nd = m.need / 1000, over = r.mass / 1000 > m.padT; return `<div class="row sp"><span>Sức bay <b class="num">${vi(dv)} km/s</b></span><span>${known ? `cần khoảng ${vi(nd)}` : 'cần: <b class="bad">?</b>'}</span></div><div class="bar ${known ? (dv >= nd ? 'ok' : 'bad') : ''}"><i style="width:${Math.min(100, dv / nd * (known ? 88 : 60))}%"></i></div><div class="row sp small"><span class="num ${over ? 'bad' : ''}">Nặng ${vi(r.mass / 1000)} / ${m.padT} tấn</span><span class="num">Cao ${Math.round(r.len)} m</span></div><button class="b main launch" id="launch" ${over ? 'disabled' : ''}>${over ? 'Quá nặng cho bệ phóng' : 'Phóng'}</button>` }
function refoot() { $('#foot').innerHTML = footIn(); $('#launch').onclick = launch }
function launchTab() {
  const b = build(), r = design(b), m = mission(), known = has(m.id === 1 ? 'air' : 'orbit'), un = [...new Set(b.stages.filter(s => !b.tested[s.fuel]).map(s => FUELS[s.fuel].short.toLowerCase()))], canAuto = m.id === 1 || has('orbit'); if (!canAuto) S.auto[m.id] = false
  const li = (c: string, t: string) => `<li class="${c}"><span>${t}</span></li>`
  return `<p>Vẫn phóng được khi chưa đủ. Hỏng kiểu mới cũng là một bài học, và được cộng điểm.</p><ul class="check">${li(known ? 'y' : 'm', known ? 'Đã thăm dò, biết cần sức bay bao nhiêu' : 'Chưa thăm dò, đang đoán sức bay')}${li(un.length ? '' : 'y', un.length ? `Động cơ ${un.join(', ')} chưa thử` : 'Mọi động cơ đã qua bệ thử')}${li(r.stages[0].twr >= 1.05 ? 'y' : '', r.stages[0].twr >= 1.05 ? 'Đủ lực để nhấc khỏi bệ' : 'Không đủ lực để nhấc khỏi bệ')}${known ? li(r.dv >= m.need ? 'y' : '', r.dv >= m.need ? 'Đủ sức bay' : 'Chưa đủ sức bay') : ''}</ul><h3>Ai cầm lái?</h3><div class="chips"><button data-a="0" aria-pressed="${!S.auto[m.id]}">Tôi tự lái</button><button data-a="1" aria-pressed="${!!S.auto[m.id]}" ${canAuto ? '' : 'disabled'}>Máy lái tự động</button></div><p class="small">${canAuto ? 'Tự lái: phím cách để tách tầng, mũi tên trái phải để nghiêng, X để tắt hoặc bật động cơ.' + (m.id === 2 ? ' Bám theo vạch vàng để không bị gió bẻ gãy.' : '') : 'Máy lái cần biết tốc độ quỹ đạo. Hãy bắn đại bác của Newton trước.'}</p>`
}
function bindLaunch() { ui.querySelectorAll<HTMLElement>('[data-a]').forEach(b => b.onclick = () => { S.auto[S.m] = b.dataset.a === '1'; save(); drawShop() }) }
function notes() {
  const d = document.createElement('div'); d.className = 'modal'; d.innerHTML = `<div class="sheet" role="dialog" aria-label="Sổ tay"><div class="row sp"><h2>Sổ tay</h2><button class="b" id="cl">Đóng</button></div><p>${S.got.length} trong ${Object.keys(LESSONS).length} điều đã biết. Mỗi điều mới cho điểm để nghiên cứu nhiên liệu.</p><div class="notes">${Object.values(LESSONS).map(l => has(l.id) ? `<article><h3>${l.title}</h3><p>${l.text}</p></article>` : '<article class="lock"><h3>Chưa biết</h3><p>Thăm dò, thử nghiệm hoặc bay để mở.</p></article>').join('')}</div><p class="small">Bãi phóng là tưởng tượng, Trái Đất là thật. Ảnh mặt đất: Sentinel-2 cloudless, https://s2maps.eu, của EOX IT Services GmbH (có dữ liệu Copernicus Sentinel 2016 đã chỉnh sửa), giấy phép CC BY 4.0. Độ cao: Terrain Tiles trên AWS.</p></div>`
  const close = () => { d.remove(); removeEventListener('keydown', esc) }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', esc); d.onclick = e => { if (e.target === d) close() }; document.body.append(d); $('#cl', d).onclick = close; $('#cl', d).focus()
}
const gained = (ids: string[]) => ids.length ? `<div class="got">${ids.map(i => `<div><strong>${LESSONS[i].title}</strong> <span class="ok">+${LESSONS[i].pts}</span><p class="small">${LESSONS[i].text}</p></div>`).join('')}</div>` : ''

// --- balloon: guess the air at 30 km, then ride up and see ---
let bal = { run: false, h: 0, guess: 40, done: false }
function balloon() {
  go('balloon'); bal = { run: false, h: 0, guess: 40, done: false }
  ui.innerHTML = `${topBar()}<section class="card"><h2>Ở độ cao 30 km, không khí còn lại bao nhiêu?</h2><p class="big num" id="gv">40%</p><input type="range" id="g" min="0" max="100" value="40" aria-label="Phần không khí còn lại"><p class="small">Đoán trước đã, rồi thả bóng lên xem.</p><div class="row"><button class="b main" id="up">Thả bóng</button><button class="b" id="bk">Quay lại</button></div></section>`
  bindTop(); $<HTMLInputElement>('#g').oninput = e => { bal.guess = +(e.target as HTMLInputElement).value; $('#gv').textContent = bal.guess + '%' }; $('#bk').onclick = () => shop(0)
  $('#up').onclick = () => { snd.start(); bal.run = true; $('.card').innerHTML = `<div class="row sp"><span class="big num" id="bh">0 km</span><span class="big num" id="bp">100%</span></div><div class="row sp small"><span>độ cao</span><span>không khí còn lại</span></div><canvas id="bc" width="760" height="380"></canvas><div id="bx"></div>` }
}
function balloonFrame(dt: number) {
  if (bal.run && !bal.done) { const v = bal.h < 500 ? 120 : Math.abs(bal.h - 5500) < 450 ? 320 : 1750; bal.h = Math.min(30000, bal.h + v * dt * (bal.h < 500 ? 1 + bal.h / 80 : 1)); if (bal.h >= 30000) { bal.done = true; const n = learn(['air']); snd.win(); const off = Math.abs(bal.guess - 1.5); $('.card').classList.add('done'); $('#bx').innerHTML = `<h2>Chỉ còn 1,5%</h2><p>${off < 4 ? 'Bạn đoán gần như chính xác.' : `Bạn đoán ${bal.guess}%.`} Gần hết không khí nằm dưới chân quả bóng.</p>${gained(n)}<button class="b main" id="ok">Về bãi phóng</button>`; $('#ok').onclick = () => shop(1); $('.pts b').textContent = String(points()) } }
  show.ride(bal.h, time); const c = $<HTMLCanvasElement>('#bc'); if (!c) return; const k = air(bal.h).rho / 1.225 * 100; $('#bh').textContent = `${vi(bal.h / 1000)} km`; $('#bp').textContent = `${vi(k, k < 10 ? 1 : 0)}%`
  const g = c.getContext('2d')!; g.clearRect(0, 0, 760, 380); const X = (p: number) => 60 + p / 100 * 680, Y = (h: number) => 340 - h / 30000 * 310; g.font = '600 24px "Space Grotesk"'; g.fillStyle = '#57607a'; g.strokeStyle = '#ded5bf'; g.lineWidth = 2; for (const h of [0, 10, 20, 30]) { g.beginPath(); g.moveTo(60, Y(h * 1000)); g.lineTo(740, Y(h * 1000)); g.stroke(); g.textAlign = 'right'; g.fillText(String(h), 48, Y(h * 1000) + 8) } g.textAlign = 'center'; for (const p of [0, 50, 100]) g.fillText(p + '%', X(p) + (p === 100 ? -22 : 0), 372)
  g.strokeStyle = '#e8461e'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); for (let h = 0; h <= bal.h; h += 250) g.lineTo(X(air(h).rho / 1.225 * 100), Y(h)); g.lineTo(X(k), Y(bal.h)); g.stroke(); g.fillStyle = '#e8461e'; g.beginPath(); g.arc(X(k), Y(bal.h), 10, 0, 7); g.fill(); if (bal.h > 5500) { g.fillStyle = '#14213d'; g.textAlign = 'right'; g.fillText('5,5 km: còn khoảng một nửa', 738, Y(5500) - 34) }
}

// --- Newton's cannon ---
let can: { shots: { s: Shot; col: number }[]; t: number; v: number; live: boolean; sp: number } = { shots: [], t: 0, v: 4, live: false, sp: 300 }
function cannon() {
  go('cannon'); can = { shots: [], t: 0, v: 4, live: false, sp: 300 }; snd.start()
  ui.innerHTML = `${topBar()}<section class="card"><h2>Bắn ngang nhanh cỡ nào thì viên đạn không rơi xuống đất?</h2><p class="small">Một khẩu đại bác trên ngọn núi tưởng tượng cao 200 km, không có gió cản. Hãy tìm tốc độ để đạn bay vòng về đúng chỗ cũ.</p><div class="row sp"><span class="big num" id="cv">4,0 km/s</span><button class="b main" id="fire">Bắn</button></div><input type="range" id="c" min="10" max="120" value="40" aria-label="Tốc độ bắn"><div id="cx" aria-live="polite"></div><button class="b" id="bk">Quay lại</button></section>`
  bindTop(); $('#bk').onclick = () => shop(0); $<HTMLInputElement>('#c').oninput = e => { can.v = +(e.target as HTMLInputElement).value / 10; $('#cv').textContent = `${vi(can.v)} km/s` }
  $('#fire').onclick = () => { if (can.live) return; const s = Show.shot(can.v * 1000), c = s.hit ? 0xff5a1f : s.esc ? 0xd58bff : 0x53e0ff; can.shots = [...can.shots.slice(-4), { s, col: c }]; can.t = 0; can.live = true; can.sp = s.hit ? clamp(s.t[s.t.length - 1] / 3.2, 60, 900) : s.esc ? 3200 : s.t[s.t.length - 1] / 8; $<HTMLButtonElement>('#fire').disabled = true; $('#cx').innerHTML = ''; snd.boom() }
}
function cannonFrame(dt: number) {
  if (can.live) { can.t += dt * can.sp; const s = can.shots[can.shots.length - 1].s; if (can.t >= s.t[s.t.length - 1] || (s.esc && can.t > 26000)) { can.live = false; $<HTMLButtonElement>('#fire').disabled = false; const e = s.c[s.c.length - 1], far = (Math.atan2(e.x, e.y + RE) + 2 * Math.PI) % (2 * Math.PI) * RE / 1000, circ = s.lap && Math.abs(s.v - 7788) < 160, r = s.c.reduce((m, p) => Math.max(m, Math.hypot(p.x, p.y + RE)), 0)
    if (s.hit) $('#cx').innerHTML = `<p><strong>Rơi xuống, cách ${Math.round(far / 10) * 10 >= 1000 ? (Math.round(far / 100) * 100).toLocaleString('vi-VN') : Math.round(far / 10) * 10} km.</strong> Mất ${s.t[s.t.length - 1] > 5999 ? Math.round(s.t[s.t.length - 1] / 60) : vi(s.t[s.t.length - 1] / 60)} phút. Thử nhanh hơn.</p>`
    else if (s.esc) $('#cx').innerHTML = '<p><strong>Bay đi luôn.</strong> Trên khoảng 11 km/s, Trái Đất không kéo lại được nữa. Thử chậm hơn.</p>'
    else if (!circ) $('#cx').innerHTML = `<p><strong>Không rơi, nhưng văng xa tới ${(Math.round((r - RE) / 1e5) * 100).toLocaleString('vi-VN')} km rồi mới quay về.</strong> Tìm tốc độ để đạn bay vòng tròn sát Trái Đất.</p>`
    else { const n = learn(['orbit']); snd.win(); $('.card').classList.add('done'); $('#cx').innerHTML = `<h2>Bay vòng tròn</h2><p>Viên đạn vẫn rơi suốt, nhưng mặt đất cong xuống nhanh đúng như thế.</p>${gained(n)}<button class="b main" id="ok" style="margin-top:10px">Về bãi phóng</button>`; $('#ok').onclick = () => shop(1); $('.pts b').textContent = String(points()) } } }
  show.cannon(can.shots, can.t, time, dt, can.shots.some(x => x.s.v > 8600) ? 1.5 : 1); label([['Bãi phóng', SITE_P]])
}

// --- test stand: hold to raise the pressure, let go before it bursts ---
let ts = { f: 'bp' as FuelId, p: 0, hold: false, fire: 0, boom: -1, done: false, thr: 0, wait: 0 }
function testStand(f: FuelId) {
  go('test'); snd.start(); ts = { f, p: 0, hold: false, fire: 0, boom: -1, done: false, thr: 0, wait: 0 }; const F = FUELS[f]
  ui.innerHTML = `${topBar()}<section class="card"><h2>Thử động cơ ${F.short.toLowerCase()}</h2><p>Giữ nút để tăng áp suất, thả tay khi kim vào vùng xanh. Quá vạch đỏ là nổ.</p><div class="gauge" aria-hidden="true"><s style="left:${ZONE[0] * 80}%;width:${(1 - ZONE[0]) * 80}%"></s><u style="left:80%;right:0"></u><i id="gi"></i></div><div class="row sp"><span class="big num" id="gp">0 bar</span><button class="b main" id="hold" style="min-width:150px;min-height:58px;user-select:none;touch-action:none">Giữ để đốt</button></div><div id="tx"></div><button class="b" id="bk">Quay lại</button></section>`
  bindTop(); $('#bk').onclick = () => shop(1); const h = $('#hold'), dn = (e: Event) => { e.preventDefault(); if (!ts.done && ts.boom < 0) ts.hold = true }, up = () => { if (ts.hold) release() }; h.onpointerdown = e => { h.setPointerCapture(e.pointerId); dn(e) }; h.onpointerup = h.onpointercancel = up; h.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) dn(e) }; h.onkeyup = e => { if (e.key === ' ' || e.key === 'Enter') up() }
}
const ZONE = [0.86, 1]
function release() { ts.hold = false; if (ts.done || ts.boom >= 0) return; ts.done = true; ts.wait = ts.p < 0.3 ? 0.3 : 2.6 }
function testResult() {
  const F = FUELS[ts.f], p = ts.p; let html: string, ids: string[] = []
  if (ts.boom >= 0) { ids = learn(['test']); html = `<h2 class="bad">Nổ</h2><p>Thành buồng đốt chịu không nổi. May là mới trên bệ thử.</p>` }
  else if (p < 0.3) html = '<p>Áp suất thấp quá, lửa chưa cháy đều. Giữ lâu hơn.</p>'
  else { const ql = p >= ZONE[0] ? 0.97 + 0.03 * (p - ZONE[0]) / (1 - ZONE[0]) : 0.8 + 0.17 * (p - 0.3) / (ZONE[0] - 0.3), n2 = Object.keys(S.q).filter(k => k !== ts.f).length > 0; S.q[ts.f] = Math.max(S.q[ts.f] ?? 0, Math.round(ql * 100) / 100); ids = learn(n2 ? ['test', 've'] : ['test']); save(); html = `<h2 class="ok">Động cơ đạt ${Math.round(ql * 100)}%</h2><p>Khí phụt ra ${vi(F.first.ve * ql / 1000)} km mỗi giây.${ql < 0.97 ? ' Vùng xanh cho kết quả tốt hơn.' : ''}</p>` }
  $('#tx').innerHTML = `${html}${gained(ids)}<div class="row" style="margin-top:10px">${S.q[ts.f] !== undefined ? '<button class="b main" id="ok">Lắp vào tên lửa</button>' : ''}<button class="b" id="ag">Thử lại</button></div>`; $('#ag').onclick = () => testStand(ts.f); const ok = $('#ok'); if (ok) ok.onclick = () => { shop(2) }; $('.pts b').textContent = String(points()); $('#hold').style.display = 'none'
}
function testFrame(dt: number) {
  const F = FUELS[ts.f]; if (ts.hold) { ts.p += dt * (0.2 + 0.34 * ts.p); if (ts.p > 1) { ts.p = 1.02; ts.hold = false; ts.boom = 0; snd.boom(); setTimeout(testResult, 1500) } }
  if (ts.boom >= 0) ts.boom += dt; if (ts.done && ts.wait > 0) { ts.wait -= dt; if (ts.wait <= 0) testResult() } const want = ts.boom >= 0 ? 0 : ts.hold || (ts.done && ts.wait > 0) ? 0.12 + 0.88 * ts.p : 0; ts.thr += (want - ts.thr) * Math.min(1, dt * (ts.boom >= 0 ? 60 : 9)); snd.engine(ts.thr, 1)
  const gi = $('#gi'); if (gi) { gi.style.width = Math.min(100, ts.p * 80) + '%'; $('#gp').textContent = `${Math.round(ts.p * F.pMax)} bar` } show.test(ts.f, ts.thr, ts.boom, time, dt)
}

// --- flight ---
let fl: { f: Flight; t: number; warp: number; man: number; evi: number; rt: number; count: number; replay: boolean; tail: number; tilt: number } | null = null
const WARP = [0, 1, 3, 10, 30]
function launch() {
  snd.start(); const b = build(), m = mission(), f = new Flight(b, m.ap); if (S.auto[m.id]) f.cmd('auto', 1); S.flights++; save(); fl = { f, t: 0, warp: 1, man: 0, evi: 0, rt: 0, count: 3.2, replay: false, tail: 0, tilt: 0 }; startFlight()
}
function startFlight() {
  const F = fl!, m = F.f.kind === 'up' ? MISSIONS[0] : MISSIONS[1]; go('flight'); show.cam = 'auto'; const auto = F.f.cmds.some(c => c.k === 'auto' && c.v)
  ui.innerHTML = `<section class="hud ${auto || F.replay ? 'auto' : ''}"><div class="phase" id="ph"></div>${m.id === 1 ? `<div class="ladder">${([[3.147, 'Đỉnh Fansipan'], [11, 'Máy bay chở khách'], [30, 'Bóng thám không'], [100, 'Vũ trụ, 100 km']] as [number, string][]).map(([h, t]) => `<i style="bottom:${lad(h)}%"></i><span style="bottom:${lad(h)}%;transform:translateY(50%)">${t}</span>`).join('')}<b id="lb"></b></div>` : '<canvas class="map" id="mp" width="440" height="440"></canvas><p class="orb num" id="mo"></p><div class="side">' + (auto || F.replay || !has('orbit') ? '' : '<div class="row sp"><span class="num" id="pa"></span><span class="num" id="pc"></span></div><div class="pit"><i id="pi"></i><u id="pu"></u></div>') + '<div class="row sp"><span>Tốc độ ngang</span><span class="num" id="sv"></span></div><div class="bar"><i id="sb"></i></div></div>'}<div class="toast" id="to" aria-live="polite"></div><div class="read"><div><b class="num" id="rh"></b><span>độ cao</span></div><div><b class="num" id="rv"></b><span>tốc độ</span></div></div><div class="tank" id="tk">${F.f.r.stages.map((_, i) => `<div data-k="${i}">Tầng ${i + 1}<span class="bar" style="display:block"><i></i></span></div>`).reverse().join('')}</div><div class="cams"><button class="b" id="cm">Máy quay: Tự động</button></div><div class="ctl">${F.replay || auto ? '' : `<button class="b main" id="st" ${F.f.r.stages.length < 2 ? 'hidden' : ''}>Tách tầng</button><div class="row"><button class="b" id="tl" aria-label="Nghiêng về phía thẳng đứng">Dựng lên</button><button class="b" id="tr" aria-label="Nghiêng về hướng đông">Nghiêng</button></div><div class="row"><button class="b" id="pr">Theo đường bay</button><button class="b" id="en">Tắt động cơ</button></div>`}<div class="row"><button class="b" id="wp">Nhịp: tự động</button><button class="b" id="qt">${F.replay ? 'Thôi xem' : 'Kết thúc'}</button></div></div></section>`
  $('#cm').onclick = camNext; $('#qt').onclick = () => finish(); $('#wp').onclick = () => { F.man = (F.man + 1) % WARP.length; $('#wp').textContent = `Nhịp: ${F.man ? WARP[F.man] + '×' : 'tự động'}` }
  const b = (id: string, fn: () => void) => { const e = $(id); if (e) e.onclick = fn }; b('#st', () => act('stage')); b('#en', () => act('eng')); b('#tl', () => act('up')); b('#tr', () => act('down')); b('#pr', () => act('pro'))
}
const lad = (h: number) => Math.min(100, Math.pow(h / 120, 0.5) * 100)
function camNext() { const i = CAMS.findIndex(c => c[0] === show.cam), n = CAMS[(i + 1) % CAMS.length]; show.cam = n[0] as CamKey; show.yaw = show.tilt = 0; show.zoom = 1; $('#cm').textContent = `Máy quay: ${n[1]}` }
function act(a: 'stage' | 'eng' | 'up' | 'down' | 'pro') {
  if (!fl || fl.replay || fl.f.over || fl.f.auto) return; const f = fl.f; if (a === 'stage') f.cmd('stage'); else if (a === 'eng') f.cmd(f.lit ? 'cut' : 'fire'); else if (a === 'pro') f.cmd('pro', 1); else { if (f.pro) { fl.tilt = Math.round(f.att * 57.3) } fl.tilt = clamp(fl.tilt + (a === 'down' ? 3 : -3), -20, 110); f.cmd('pitch', fl.tilt) }
}
addEventListener('keydown', e => { if (screen !== 'flight' || e.target instanceof HTMLInputElement) return; const k = e.key; if (k === ' ') { e.preventDefault(); if (!e.repeat) act('stage') } else if (k === 'ArrowRight') { e.preventDefault(); act('down') } else if (k === 'ArrowLeft') { e.preventDefault(); act('up') } else if (/^x$/i.test(k)) act('eng'); else if (/^c$/i.test(k)) camNext(); else if (/^v$/i.test(k)) act('pro'); else if (/^h$/i.test(k)) document.body.classList.toggle('film') })
let toastT = 0; const toast = (a: string, b = '') => { const t = $('#to'); if (!t) return; t.innerHTML = a + (b ? `<small>${b}</small>` : ''); t.classList.add('on'); toastT = 2.6 }
const EV: Record<string, () => void> = {
  liftoff: () => toast('Rời bệ'), sep: () => { toast('Tách tầng'); snd.clunk() }, maxq: () => toast('', 'Đoạn gió ép mạnh nhất đã qua'), fairing: () => { toast('', 'Bỏ nắp chụp: ở đây không còn gió'); snd.clunk() }, space: () => { toast('100 km', 'Chạm vũ trụ'); snd.win() }, orbit: () => { toast('Vào quỹ đạo', 'Từ giờ không cần đốt nhiên liệu nữa'); snd.win() },
  burnout: () => toast('', 'Hết nhiên liệu tầng này'), boom: () => { toast(''); snd.boom() }, break: () => { toast(''); snd.boom() }, crash: () => snd.boom(), burnup: () => snd.boom()
}
function flightFrame(dt: number) {
  const F = fl!, f = F.f; F.rt += dt; if (toastT > 0 && (toastT -= dt) <= 0) $('#to')?.classList.remove('on')
  if (F.count > 0 && !F.replay) { const a = Math.ceil(F.count); F.count -= dt; const b = Math.ceil(F.count); if (a !== b || F.rt < 0.05) { if (b > 0) { toast(String(b)); snd.beep() } else { snd.beep(1320, 0.4); $('#to').classList.remove('on') } } if (F.count > 0) { show.setRocket(f.b, f.kind); show.flight(f, 0.0001, F.rt); hud(f, 0); return } }
  let tw = F.man ? WARP[F.man] : autoWarp(f, F.t); if (!F.man && !F.replay && f.kind === 'orbit' && !f.auto && f.lit && F.t > 5) tw = Math.min(tw, Math.abs(f.cue - f.att) * 57.3 > 4 || f.cueCut ? 1.2 : f.at(F.t).h < 55e3 ? 2 : 4)   // hand flying: slow down whenever the rocket is off the cue
  F.warp += (tw - F.warp) * Math.min(1, dt * 3.6); F.t += dt * F.warp; if (!F.replay) { f.run(Math.min(F.t, f.t + 12)); if (!f.over) F.t = Math.min(F.t, f.t) } const t = F.t
  while (F.evi < f.events.length && f.events[F.evi].t <= t) { const e = f.events[F.evi++]; EV[e.k]?.() }
  if (f.over && t >= f.t) { F.tail += dt; if (F.tail > 4.5) { finish(); return } } else if (f.orbitAt >= 0 && t > f.orbitAt) { F.tail += dt; if (F.tail > 26) { finish(); return } } else if (f.kind === 'up' && f.has('space') && f.has('apogee') && t > f.events.find(e => e.k === 'apogee')!.t) { F.tail += dt; if (F.tail > 5) { finish(); return } }
  const s = f.at(t); snd.engine(f.over && t >= f.t ? 0 : Math.min(1, s.thr), air(s.h).p / 101325); show.flight(f, t, F.rt); hud(f, t); if (s.h > 120e3) label([['Bãi phóng', SITE_P]]); else $('#labels').innerHTML = ''
}
const spd = (v: number) => v < 1000 ? `${Math.round(v)}<small>m/s</small>` : `${vi(v / 1000, 2)}<small>km/s</small>`, alt = (h: number) => h < 1000 ? `${Math.max(0, Math.round(h))}<small>m</small>` : `${h < 1e5 ? vi(h / 1000) : Math.round(h / 1000).toLocaleString('vi-VN')}<small>km</small>`
function phase(f: Flight, t: number) { const e = f.events.filter(x => x.t <= t).map(x => x.k), s = f.at(t), h = (k: string) => e.includes(k as never); return h('boom') || h('break') || h('crash') || h('burnup') ? 'Mất tên lửa' : h('noLift') ? 'Không nhấc nổi' : h('orbit') ? 'Trên quỹ đạo' : !h('liftoff') ? (t < 0.2 ? 'Chuẩn bị phóng' : 'Đốt động cơ') : s.thr > 0.02 ? `Đốt tầng ${s.st + 1}` : s.vz > 0 ? 'Trôi lên theo đà' : 'Đang rơi' }
function hud(f: Flight, t: number) {
  const s = f.at(t); if (!$('#rh')) return; $('#rh').innerHTML = alt(s.h); $('#rv').innerHTML = spd(f.kind === 'orbit' && s.h > 60e3 ? s.vi : s.vs); const mm = Math.floor(t / 60), sc = Math.floor(t % 60); $('#ph').innerHTML = `${phase(f, t)}<span class="num">${mm}:${String(sc).padStart(2, '0')}${fl!.warp > 1.6 ? `, nhanh ${Math.round(fl!.warp)}×` : ''}</span>`
  ui.querySelectorAll<HTMLElement>('[data-k]').forEach(e => { const i = +e.dataset.k!; e.classList.toggle('off', i < s.st); $('i', e).style.width = `${i < s.st ? 0 : i === s.st ? s.prop * 100 : 100}%` }); const en = $('#en'); if (en) en.textContent = f.lit ? 'Tắt động cơ' : 'Bật động cơ'
  const lb = $('#lb'); if (lb) lb.style.bottom = lad(Math.max(0, s.h / 1000)) + '%'
  const pa = $('#pa'); if (pa) { const a = s.att * 57.3, c = f.cue * 57.3, P = (d: number) => clamp(d / 100 * 100, 0, 100) + '%', off = Math.abs(a - c) > 4 && s.h > 300; pa.textContent = `Đang nghiêng ${Math.round(a)}°`; $('#pc').textContent = f.cueCut && f.lit ? 'Đủ rồi, tắt động cơ' : `nên nghiêng ${Math.round(c)}°`; $('#pc').className = `num ${off || (f.cueCut && f.lit) ? 'hot' : ''}`; $('#pi').style.left = P(a); $('#pu').style.left = P(c) }
  const sv = $('#sv'); if (sv) { sv.textContent = `${vi(s.vh / 1000)} / 7,8 km/s`; const b = $('#sb'); b.style.width = clamp(s.vh / 7790 * 100, 0, 100) + '%'; b.classList.toggle('full', s.vh > 7700); map(f, t) }
}
function map(f: Flight, t: number) {   // altitude ×6 so that a 200 km orbit is visible beside a 6,371 km Earth
  const c = $<HTMLCanvasElement>('#mp').getContext('2d')!, s = f.at(t), K = 6, e = f.elements(s.x, s.y, s.vx, s.vy), top = Math.max(250e3, Math.min(1.6e6, Number.isFinite(e.apo) ? e.apo : 1.6e6)), R0 = 190 / (1 + K * top / RE), r2 = (r: number) => R0 * (1 + K * (r - RE) / RE), P = (x: number, y: number): [number, number] => { const r = Math.hypot(x, y), q = r2(r) / r; return [220 + x * q, 220 - y * q] }
  c.clearRect(0, 0, 440, 440); c.fillStyle = '#2f7fc4'; c.beginPath(); c.arc(220, 220, R0, 0, 7); c.fill(); c.lineWidth = 3; c.strokeStyle = '#cfe8ff'; c.stroke()
  $('#mo').innerHTML = s.h < 4000 ? '' : `Chỗ cao nhất ${Number.isFinite(e.apo) && e.apo > 0 ? Math.round(e.apo / 1000).toLocaleString('vi-VN') + ' km' : 'ở vô tận'}<br>${e.peri > 0 ? `Chỗ thấp nhất ${Math.round(e.peri / 1000).toLocaleString('vi-VN')} km` : 'Vẫn sẽ rơi xuống đất'}`
  if (s.h > 4000) { const hx = s.x * s.vy - s.y * s.vx, mu = 3.986004418e14, r = Math.hypot(s.x, s.y), ex = (s.vy * hx) / mu - s.x / r, ey = (-s.vx * hx) / mu - s.y / r, w0 = Math.atan2(ey, ex), p = hx * hx / mu, ec = Math.hypot(ex, ey); c.strokeStyle = 'rgba(255,255,255,.85)'; c.setLineDash([9, 8]); c.lineWidth = 3.5; c.beginPath(); let pen = false; for (let i = 0; i <= 360; i++) { const a = i * Math.PI / 180, rr = p / (1 + ec * Math.cos(a - w0)); if (rr < RE || rr > RE * 3) { pen = false; continue } const [X, Y] = P(rr * Math.cos(a), rr * Math.sin(a)); if (pen) c.lineTo(X, Y); else c.moveTo(X, Y); pen = true } c.stroke(); c.setLineDash([]) }
  c.strokeStyle = '#ffc21f'; c.lineWidth = 5; c.beginPath(); const N = f.samples.length, st = Math.max(1, Math.floor(N / 500)); for (let i = 0; i < N; i += st) { const a = f.samples[i]; if (a.t > t) break; c.lineTo(...P(a.x, a.y)) } c.lineTo(...P(s.x, s.y)); c.stroke(); c.fillStyle = '#e8461e'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(...P(s.x, s.y), 10, 0, 7); c.fill(); c.stroke()
}
const SITE_P = geo(11.3918, 109.0009, 3000)
function label(extra: [string, T.Vector3][] = []) {   // Hoàng Sa and Trường Sa are always named when Vietnam is in view from space
  const L = $('#labels'), all: [string, T.Vector3][] = [...extra, ['Hoàng Sa (Việt Nam)', geo(16.5, 112, 0)], ['Trường Sa (Việt Nam)', geo(9.6, 113.4, 0)]]; if (L.children.length !== all.length) L.innerHTML = all.map((a, i) => `<span class="${i < extra.length ? 'l' : ''}">${a[0]}</span>`).join('')
  all.forEach(([, p], i) => { const s = w.project(p), e = L.children[i] as HTMLElement; e.style.display = s ? '' : 'none'; if (s && (s.x < 4 || s.x > innerWidth - 4)) e.style.display = 'none'; else if (s) { e.classList.toggle('l', s.x > innerWidth - 190 || (i < extra.length && s.x > 110)); e.style.left = s.x + 'px'; e.style.top = s.y + 'px' } })
}
function finish() {
  const F = fl!, f = F.f; snd.engine(0, 1); if (F.replay) { result(f, [], true); return } const m = f.kind === 'up' ? MISSIONS[0] : MISSIONS[1], v = verdict(f, m), n = f.t < 1 ? [] : learn(v.lessons); if (v.win && S.max < MISSIONS.length && m.id === S.max) { S.max++ } save()
  try { localStorage.setItem(KEY + '-last', JSON.stringify({ b: f.b, kind: f.kind, cmds: f.cmds })) } catch { /* private mode */ } result(f, n)
}
function result(f: Flight, n: string[], again = false) {
  const m = f.kind === 'up' ? MISSIONS[0] : MISSIONS[1], v = verdict(f, m), tEnd = fl!.t; screen = 'result'; layout(); show.cam = 'auto'
  ui.innerHTML = `${topBar()}<section class="result ${v.win ? 'win' : 'lose'}"><h2>${v.head}</h2><p>${v.why}</p>${v.fix ? `<p><strong>${v.fix}</strong></p>` : ''}${again ? '' : gained(n)}<div class="row">${v.win && m.id < MISSIONS.length ? '<button class="b main" id="nx">Nhiệm vụ tiếp theo</button>' : ''}<button class="b ${v.win && m.id < MISSIONS.length ? '' : 'main'}" id="fx">${v.win ? 'Về xưởng' : 'Sửa tên lửa'}</button><button class="b" id="rp">Xem lại</button><button class="b" id="dl">Lưu chuyến bay</button></div></section>`
  bindTop(); fl!.t = tEnd; const nx = $('#nx'); if (nx) nx.onclick = () => { S.m = 2; if (S.builds[2].length === 1 && S.builds[2][0].fuel === 'bp') S.builds[2] = f.b.stages.map(s => ({ ...s })); save(); shop(0) }; $('#fx').onclick = () => { S.m = m.id; shop(v.win ? 0 : has(m.id === 1 ? 'air' : 'orbit') ? 2 : 0) }
  $('#rp').onclick = () => { fl = { f, t: 0, warp: 1, man: 0, evi: 0, rt: 0, count: 0, replay: true, tail: 0, tilt: 0 }; startFlight() }
  $('#dl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ b: f.b, kind: f.kind, cmds: f.cmds })], { type: 'application/json' })); a.download = `chuyen-bay-${S.flights}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
}
function resultFrame(dt: number) { const F = fl!, f = F.f; F.rt += dt; F.t += dt * (f.orbitAt >= 0 ? 2 : 1); if (!f.over) f.run(F.t); show.flight(f, F.t, F.rt); if (f.at(F.t).h > 120e3) label([['Bãi phóng', SITE_P]]); else $('#labels').innerHTML = '' }

// draw one frame of every effect behind the loading screen, so the first lift-off does not stall on shader compilation
function warmUp() {
  const all = <V,>(v: V) => Object.fromEntries(FUEL_IDS.map(f => [f, v])) as Record<FuelId, V>, k = { payload: 50, q: all(1) }, st = [{ fuel: 'eth' as FuelId, prop: 8, engines: 1 }]
  const ok = new Flight({ ...k, stages: st, tested: all(true) }, 'up'), bad = new Flight({ ...k, stages: st, tested: all(false) }, 'up'); ok.run(40); bad.run(10)
  for (const t of [1.5, 4, 9, 16, 38]) show.flight(ok, t, t); for (const t of [0.2, 1.5, 4]) show.flight(bad, bad.t + t, t)
  show.test('bp', 1, -1, 0, 0); show.test('bp', 0, 0.4, 0, 0); show.ride(100, 0); show.cannon([{ s: Show.shot(4000), col: 0xff5a1f }], 200, 0, 0); show.cannon([], 0, 0, 0); show.resetPose()
}

// --- loop ---
function frame(dt: number) { time += dt; if (innerHeight > innerWidth) fitPortrait(1 - Math.exp(-dt * 7)); if (screen === 'title' || screen === 'shop') show.idle(time, dt); else if (screen === 'balloon') balloonFrame(dt); else if (screen === 'cannon') cannonFrame(dt); else if (screen === 'test') testFrame(dt); else if (screen === 'flight') flightFrame(dt); else resultFrame(dt) }
;(async () => {
  try {
    await Promise.all([w.load('./', f => { $('#loadbar i').style.width = f * 100 + '%' }), document.fonts.load('700 40px "Space Grotesk"'), img.decode()]); setLogo(img); show = new Show(w); resize(); addEventListener('resize', resize); warmUp(); show.setRocket(build(), mission().ap); title()
    let last = performance.now(); const manual = q.has('manual'); const loop = (n: number) => { const dt = Math.min(0.05, (n - last) / 1000); last = n; frame(dt); requestAnimationFrame(loop) }; if (!manual) requestAnimationFrame(loop); else frame(0.016)
    ;(window as any).game = { frame, get S() { return S }, get screen() { return screen }, get fl() { return fl }, get ts() { return ts }, get bal() { return bal }, get can() { return can }, show, w, points }; $('#load').classList.add('off')
  } catch (e) { console.error(e); $('#loadmsg').textContent = 'Không mở được cảnh 3D. Hãy thử trình duyệt Chrome hoặc Edge bản mới trên máy có card đồ hoạ.' }
})()
