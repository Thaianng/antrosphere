// "Tiến hoá Venera": every Soviet craft sent to Venus 1961-1984, generation by generation — what broke and what the next
// one changed. 3D landers: scripts/crafts/venera-landers.mjs; data: ./data.js (from teardown/venera-evo-shared/FACTS.md).
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { BUILDERS, VL_MAT } from '../../scripts/crafts/venera-landers.mjs'
import { GENS, CATS, LAUNCHES, PRESSURE, DEPTH, SURFACE, STORIES } from './data.js'

const $ = (s, r = document) => r.querySelector(s)
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v)
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k))
  return e
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const fmt = (n) => String(n).replace('.', ',')
document.documentElement.lang = 'vi'
document.title = 'Tiến hoá Venera 1961–1985 · Antrosphere'

// ------------------------------------------------------------ page skeleton
const counts = Object.fromEntries(Object.keys(CATS).map((k) => [k, LAUNCHES.filter((l) => l[3] === k).length]))
const app = $('#app')
app.className = 'vevo'
app.innerHTML = `
<header class="hero">
  <p class="kicker">ANTROSPHERE · MỔ XẺ · TIẾN HOÁ</p>
  <h1>Tiến hoá Venera<span>1961 → 1985</span></h1>
  <p class="lede">Liên Xô phóng <b>29 lần</b> tới Sao Kim. Mỗi lần hỏng, các kỹ sư sửa một thứ: vỏ dày hơn, dù nhỏ hơn, titan thay nhôm, nắp ống kính được thử 78 lần ở 450 °C. Đây là 11 thế hệ tàu, từ quả cầu làm để nổi trên biển tới khinh khí cầu bay trong mây axit.</p>
  <div class="tally" role="img" aria-label="29 lần phóng: ${Object.entries(counts).map(([k, n]) => `${n} ${CATS[k].vi}`).join(', ')}">
    <div class="tbar">${Object.entries(counts).map(([k, n]) => `<i style="flex:${n};background:${CATS[k].c}" title="${esc(CATS[k].vi)}: ${n}"></i>`).join('')}</div>
    <ul class="legend">${Object.entries(counts).map(([k, n]) => `<li><i style="background:${CATS[k].c}"></i><b>${n}</b> ${esc(CATS[k].vi)}</li>`).join('')}</ul>
  </div>
</header>

<section class="gens" id="the-he">
  <div class="viewer">
    <canvas id="cv" aria-label="Mô hình 3D tàu đổ bộ"></canvas>
    <div id="labels" class="labels"></div>
    <p id="empty" class="empty" hidden>1VA không có tàu đổ bộ — cả con tàu định đâm thẳng vào Sao Kim.<br>Bấm "Thế hệ sau" hoặc "Xếp hàng theo tỉ lệ".</p>
    <div class="vbar">
      <button id="bCut" aria-pressed="false">Mặt cắt</button>
      <button id="bLine" aria-pressed="false">Xếp hàng theo tỉ lệ</button>
      <button id="bBal" aria-pressed="false" hidden>Khinh khí cầu</button>
      <button id="bSpin" aria-pressed="true">Tự xoay</button>
    </div>
    <p class="vnote">Kéo để xoay · cuộn để phóng to. Hình dáng ngoài, độ dày vỏ và vị trí chi tiết là <b>MÔ HÌNH</b> theo tư liệu, không phải bản vẽ gốc.</p>
  </div>
  <div class="gside">
    <h2>11 thế hệ</h2>
    <ol class="steps" id="steps"></ol>
    <article class="card" id="card" aria-live="polite"></article>
    <div class="nav"><button id="prev">← Thế hệ trước</button><button id="next">Thế hệ sau →</button></div>
  </div>
</section>

<section class="charts" id="so-lieu">
  <h2>Mỗi thế hệ xuống sâu hơn, sống lâu hơn</h2>
  <figure class="chart" id="cPress"><figcaption><b>Áp suất thiết kế và áp suất thật</b><span>atm, bên ngoài tàu. Từ Venera 9, vỏ chỉ dư khoảng 5–10% so với mặt đất — phần an toàn đến từ thử nghiệm, không từ vỏ dày.</span></figcaption></figure>
  <div class="two">
    <figure class="chart" id="cDepth"><figcaption><b>Tín hiệu tắt ở độ cao nào</b><span>km trên mặt đất. 0 = gửi được dữ liệu từ mặt đất.</span></figcaption></figure>
    <figure class="chart" id="cSurf"><figcaption><b>Thời gian sống trên mặt đất</b><span>phút. Từ Venera 9, giới hạn là vệ tinh chuyển tiếp bay khỏi tầm, không phải nhiệt.</span></figcaption></figure>
  </div>
</section>

<section class="timeline" id="dong-thoi-gian">
  <h2>29 lần phóng: hỏng gì, sửa gì</h2>
  <div class="filters" id="filters" role="group" aria-label="Lọc theo kết quả"></div>
  <ol class="launches" id="launches"></ol>
</section>

<section class="stories" id="cau-chuyen">
  <h2>15 bài học</h2>
  <div class="sgrid" id="stories"></div>
</section>

<footer class="foot">
  <p>Nguồn chính: A. Siddiqi, <i>Beyond Earth</i> (NASA SP-2018-4041); Don P. Mitchell, mentallandscape.com (loạt bài Venera); NPO Lavochkin (qua hồ sơ Venera 7 và Venera 13); RussianSpaceWeb. Chỗ các nguồn lệch nhau được ghi ⚠. Số liệu "MÔ HÌNH" là lựa chọn dựng hình khi không nguồn nào cho kích thước.</p>
  <p><a href="/venera-13/">Mổ xẻ Venera 13 →</a> · <a href="/tien-hoa/">Cây phả hệ tên lửa →</a> · <a href="/">Tất cả mô hình</a></p>
</footer>
<div class="tip" id="tip" role="tooltip" hidden></div>`

// ------------------------------------------------------------ 3D
const cv = $('#cv')
const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true })
r.toneMapping = THREE.NeutralToneMapping
r.outputColorSpace = THREE.SRGBColorSpace
r.localClippingEnabled = true
r.setPixelRatio(Math.min(2, devicePixelRatio))
const scene = new THREE.Scene()
scene.background = new THREE.Color('#0a101c')
scene.add(new THREE.HemisphereLight('#e9f0ff', '#3a3226', 1.1))
const key = new THREE.DirectionalLight('#fff1dc', 2.8); key.position.set(6, 10, 8); scene.add(key)
const rim = new THREE.DirectionalLight('#ffb27a', 1.2); rim.position.set(-8, 4, -6); scene.add(rim)
{
  const pm = new THREE.PMREMGenerator(r), env = new THREE.Scene()
  env.background = new THREE.Color('#9aa3ad')
  const warm = new THREE.Mesh(new THREE.SphereGeometry(5, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5a4636', side: THREE.BackSide })); env.add(warm)
  scene.environment = pm.fromScene(env).texture
}
const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#141b27', roughness: 0.95 }))
floor.position.y = -0.002; scene.add(floor)
const grid = new THREE.GridHelper(40, 80, '#2a3446', '#1b2332'); grid.position.y = 0; scene.add(grid)
const cam = new THREE.PerspectiveCamera(32, 1, 0.05, 500)
const ctl = new OrbitControls(cam, cv)
ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2; ctl.maxPolarAngle = Math.PI * 0.62
ctl.addEventListener('start', () => setSpin(false))

const M = VL_MAT()
const cache = new Map()
const get = (k) => { if (!cache.has(k)) { const b = BUILDERS[k]({ mat: M }); scene.add(b.root); cache.set(k, b) } return cache.get(k) }
const clip = [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)]
let cut = false, lineup = false, balloon = false, cur = 0
const LINE = ['3MV', 'V-67', 'V-69', 'V-70', 'V-72', '4V-1', '4V-1b', '4V-1M', '5VK']
const LINE_VI = { '3MV': '3MV 1965', 'V-67': 'V-67 1967', 'V-69': 'V-69 1969', 'V-70': 'V-70 1970', 'V-72': 'V-72 1972', '4V-1': '4V-1 1975', '4V-1b': '4V-1 1978', '4V-1M': '4V-1M 1981', '5VK': '5VK 1984' }
let person = null
function personMesh() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#5d6878', roughness: 0.8 })
  const a = (geo, y) => { const x = new THREE.Mesh(geo, m); x.position.y = y; g.add(x) }
  a(new THREE.CapsuleGeometry(0.17, 0.75, 6, 16), 0.95); a(new THREE.SphereGeometry(0.12, 16, 12), 1.63)
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.62, 4, 10), m); l.position.set(s * 0.09, 0.38, 0); g.add(l) }
  return g
}
function show() {
  for (const b of cache.values()) b.root.visible = false
  if (person) person.visible = false
  const items = []
  if (lineup) {
    let x = -1.1
    if (!person) { person = personMesh(); scene.add(person) }
    person.visible = true; person.position.set(x, 0, 0); items.push({ o: person, t: 'người 1,75 m' }); x += 0.7
    for (const k of LINE) {
      const b = get(k), box = new THREE.Box3().setFromObject(b.root.children[0]), w = box.max.x - box.min.x
      b.root.position.set(0, 0, 0); b.root.updateMatrixWorld(true)
      const bb = new THREE.Box3().setFromObject(b.root)
      b.root.position.x = x - bb.min.x; b.root.visible = true; x += w + 0.28
      items.push({ o: b.root, t: LINE_VI[k] })
    }
  } else {
    const g = GENS[cur]
    if (g.model) {
      const b = get(balloon && g.extra ? g.extra : g.model)
      b.root.position.set(0, 0, 0); b.root.visible = true; items.push({ o: b.root })
    }
  }
  for (const b of cache.values()) b.root.traverse((o) => { if (o.isMesh) o.material.clippingPlanes = cut && !lineup ? clip : null })
  $('#empty').hidden = lineup || !!GENS[cur].model
  labels = lineup ? items : []
  const narrow = cv.clientWidth < 640
  $('#labels').innerHTML = labels.map((l) => `<span>${esc(narrow ? l.t.replace(/ \d{4}$/, '').replace('người 1,75 m', 'người') : l.t)}</span>`).join('')
  frame(items.map((i) => i.o))
}
let labels = []
function frame(objs) {
  if (!objs.length) { cam.position.set(4, 2.5, 6); ctl.target.set(0, 1, 0); return }
  const box = new THREE.Box3(); for (const o of objs) box.expandByObject(o)
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3())
  const fov = (cam.fov * Math.PI) / 180, fit = Math.max(s.y, s.x / cam.aspect, s.z * 0.8) * (lineup ? 0.6 : 0.62)
  const d = fit / Math.tan(fov / 2) + (lineup ? 0 : Math.max(s.x, s.z) * 0.4)
  const dir = lineup ? new THREE.Vector3(0.05, 0.12, 1).normalize() : new THREE.Vector3(0.55, 0.32, 0.78).normalize()
  ctl.target.copy(c); cam.position.copy(c).addScaledVector(dir, d)
  cam.near = d / 100; cam.far = d * 20; cam.updateProjectionMatrix()
}
function resize() {
  const w = cv.clientWidth, hh = cv.clientHeight
  if (!w || !hh) return
  r.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix()
}
new ResizeObserver(() => { resize(); show() }).observe(cv)
const lp = new THREE.Vector3()
let visible = true
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(cv)
r.setAnimationLoop(() => {
  if (!visible) return
  ctl.update(); r.render(scene, cam)
  if (labels.length) {
    const spans = $('#labels').children
    labels.forEach((l, i) => {
      const b = new THREE.Box3().setFromObject(l.o); lp.set((b.min.x + b.max.x) / 2, 0, 0).project(cam)
      spans[i].style.transform = `translate(${((lp.x + 1) / 2) * cv.clientWidth}px, ${((1 - lp.y) / 2) * cv.clientHeight + 6 + (i % (cv.clientWidth < 640 ? 3 : 2)) * 17}px) translateX(-50%)`
    })
  }
})
const toggle = (id, on) => $(id).setAttribute('aria-pressed', String(on))
function setSpin(on) { ctl.autoRotate = on; toggle('#bSpin', on) }
$('#bSpin').onclick = () => setSpin(!ctl.autoRotate)
$('#bCut').onclick = () => { cut = !cut; if (cut) lineup = false; sync(); show() }
$('#bLine').onclick = () => { lineup = !lineup; if (lineup) { cut = false; balloon = false } sync(); show() }
$('#bBal').onclick = () => { balloon = !balloon; sync(); show() }
function sync() { toggle('#bCut', cut); toggle('#bLine', lineup); toggle('#bBal', balloon); $('#bBal').hidden = !GENS[cur].extra || lineup }

// ------------------------------------------------------------ generation steps + card
const steps = $('#steps')
GENS.forEach((g, i) => steps.append(h('li', {}, h('button', { 'data-i': i, onclick: () => pick(i) }, h('b', {}, g.id === '4V-1b' ? '4V-1′' : g.id), h('span', {}, g.years)))))
function pick(i) {
  cur = (i + GENS.length) % GENS.length; lineup = false; balloon = false
  const g = GENS[cur]
  steps.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-current', j === cur ? 'step' : 'false'))
  $('#card').innerHTML = `
    <p class="meta">${esc(g.years)} · ${esc(g.flights)}</p>
    <h3>${esc(g.name)}</h3>
    ${g.model ? '' : '<p class="nomodel">Thế hệ này không có tàu đổ bộ riêng.</p>'}
    <dl>${g.spec.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <h4 class="broke">Chuyện gì đã xảy ra</h4><p>${esc(g.broke)}</p>
    <h4 class="fix">Thế hệ sau sửa gì</h4><p>${esc(g.fix)}</p>`
  sync(); show()
}
$('#prev').onclick = () => pick(cur - 1)
$('#next').onclick = () => pick(cur + 1)
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return
  const rect = $('.gens').getBoundingClientRect()
  if (rect.bottom < 0 || rect.top > innerHeight) return
  if (e.key === 'ArrowRight') pick(cur + 1); else if (e.key === 'ArrowLeft') pick(cur - 1)
})

// ------------------------------------------------------------ charts (SVG, hover tooltips, table view)
const tip = $('#tip')
const showTip = (e, html) => { tip.innerHTML = html; tip.hidden = false; const x = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14); tip.style.transform = `translate(${x}px, ${e.clientY + 14}px)` }
const hideTip = () => (tip.hidden = true)
const NS = 'http://www.w3.org/2000/svg'
const S = (tag, a = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e }
function table(fig, head, rows) {
  fig.append(h('details', { class: 'tbl' }, h('summary', {}, 'Xem bảng số liệu'), h('table', {}, h('thead', {}, h('tr', {}, head.map((c) => h('th', {}, c)))), h('tbody', {}, rows.map((rw) => h('tr', {}, rw.map((c) => h('td', {}, c))))))))
}
const BLUE = '#338ced', ORANGE = '#e76624'
function hoverRow(svg, x, y, w, hgt, html) {
  const hit = S('rect', { x, y, width: w, height: hgt, fill: 'transparent', class: 'hit' })
  hit.addEventListener('pointermove', (e) => showTip(e, html)); hit.addEventListener('pointerleave', hideTip)
  svg.append(hit)
}
function bar(x, y, w, hgt, fill) { // 4 px rounded data end on the right, square at the baseline
  const rr = Math.min(4, w, hgt / 2)
  return S('path', { d: `M${x},${y}h${Math.max(0, w - rr)}a${rr},${rr} 0 0 1 ${rr},${rr}v${hgt - 2 * rr}a${rr},${rr} 0 0 1 ${-rr},${rr}h${-Math.max(0, w - rr)}z`, fill })
}
function vbar(x, y0, w, hgt, fill) { // rounded top, square base at y0
  const rr = Math.min(4, w / 2, hgt)
  return S('path', { d: `M${x},${y0}v${-(hgt - rr)}a${rr},${rr} 0 0 1 ${rr},${-rr}h${w - 2 * rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${hgt - rr}z`, fill })
}
function pressureChart() {
  const fig = $('#cPress'), W = 760, L = 92, R = 40, rowH = 26, top = 34, Hh = top + PRESSURE.length * rowH + 26
  const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, role: 'img', 'aria-label': 'Áp suất thiết kế so với áp suất thật của từng tàu' })
  const leg = S('g', { class: 'leg' })
  ;[[BLUE, 'Thiết kế chịu'], [ORANGE, 'Áp suất thật nơi tàu dừng / hạ cánh']].forEach(([c, t], i) => { const gx = L + i * 150; leg.append(S('rect', { x: gx, y: 8, width: 12, height: 12, rx: 3, fill: c })); const tx = S('text', { x: gx + 18, y: 18 }); tx.textContent = t; leg.append(tx) })
  svg.append(leg)
  const xs = (v) => L + (v / 200) * (W - L - R)
  for (const v of [0, 50, 100, 150, 200]) { svg.append(S('line', { x1: xs(v), x2: xs(v), y1: top - 4, y2: Hh - 22, class: v ? 'gl' : 'base' })); const t = S('text', { x: xs(v), y: Hh - 6, class: 'ax', 'text-anchor': 'middle' }); t.textContent = v; svg.append(t) }
  PRESSURE.forEach(([n, d, a, note], i) => {
    const y = top + i * rowH
    const t = S('text', { x: L - 8, y: y + 15, class: 'rl', 'text-anchor': 'end' }); t.textContent = n; svg.append(t)
    svg.append(bar(xs(0), y + 3, xs(d) - xs(0), 9, BLUE), bar(xs(0), y + 14, xs(a) - xs(0), 9, ORANGE))
    if (a > d) { const w = S('text', { x: xs(a) + 6, y: y + 23, class: 'dl' }); w.textContent = `vượt ${fmt(Math.round((a / d - 1) * 100))}%`; svg.append(w) }
    hoverRow(svg, 0, y, W, rowH, `<b>${esc(n)}</b><br>Thiết kế: ${fmt(d)} atm<br>Thật: ${fmt(a)} atm${note ? `<br><small>${esc(note)}</small>` : ''}`)
  })
  fig.append(svg)
  table(fig, ['Tàu', 'Thiết kế (atm)', 'Thật (atm)', 'Ghi chú'], PRESSURE.map(([n, d, a, note]) => [n, fmt(d), fmt(a), note]))
}
function depthChart() {
  const fig = $('#cDepth'), W = 380, L = 34, B = 64, T = 14, Hh = 240, n = DEPTH.length, step = (W - L - 8) / n
  const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, role: 'img', 'aria-label': 'Độ cao tín hiệu tắt của từng tàu' })
  const ys = (v) => Hh - B - (v / 30) * (Hh - B - T)
  for (const v of [0, 10, 20, 30]) { svg.append(S('line', { x1: L, x2: W - 4, y1: ys(v), y2: ys(v), class: v ? 'gl' : 'base' })); const t = S('text', { x: L - 6, y: ys(v) + 4, class: 'ax', 'text-anchor': 'end' }); t.textContent = v; svg.append(t) }
  const g0 = S('text', { x: W - 6, y: ys(0) - 5, class: 'ax', 'text-anchor': 'end' }); g0.textContent = 'mặt đất'; svg.append(g0)
  DEPTH.forEach(([nm, km, note], i) => {
    const cx = L + step * (i + 0.5), c = km ? CATS.atmo.c : CATS.landed.c
    if (km) svg.append(S('line', { x1: cx, x2: cx, y1: T, y2: ys(km), class: 'drop', stroke: c }))
    svg.append(S('circle', { cx, cy: ys(km), r: 5, fill: c, stroke: '#080d18', 'stroke-width': 2 }))
    if (km && nm !== 'Venera 5') { const t = S('text', { x: cx + 8, y: ys(km) + 4, class: 'dl' }); t.textContent = `${km} km`; svg.append(t) }
    const t = S('text', { x: cx, y: Hh - B + 14, class: 'rl sm', 'text-anchor': 'end', transform: `rotate(-50 ${cx} ${Hh - B + 14})` }); t.textContent = nm; svg.append(t)
    hoverRow(svg, cx - step / 2, T, step, Hh - T, `<b>${esc(nm)}</b><br>${km ? `Tín hiệu tắt ở ~${km} km` : 'Gửi dữ liệu từ mặt đất'}${note ? `<br><small>${esc(note)}</small>` : ''}`)
  })
  fig.append(svg)
  table(fig, ['Tàu', 'Tín hiệu tắt (km)', 'Ghi chú'], DEPTH.map(([n, k, note]) => [n, k ? `~${k}` : 'mặt đất', note]))
}
function surfChart() {
  const fig = $('#cSurf'), W = 380, L = 34, B = 64, T = 14, Hh = 240, n = SURFACE.length, step = (W - L - 8) / n
  const svg = S('svg', { viewBox: `0 0 ${W} ${Hh}`, role: 'img', 'aria-label': 'Số phút sống trên mặt đất của từng tàu' })
  const ys = (v) => Hh - B - (v / 140) * (Hh - B - T)
  for (const v of [0, 30, 60, 90, 120]) { svg.append(S('line', { x1: L, x2: W - 4, y1: ys(v), y2: ys(v), class: v ? 'gl' : 'base' })); const t = S('text', { x: L - 6, y: ys(v) + 4, class: 'ax', 'text-anchor': 'end' }); t.textContent = v; svg.append(t) }
  SURFACE.forEach(([nm, min, yr], i) => {
    const x = L + step * i + 3, w = step - 6
    svg.append(vbar(x, ys(0), w, ys(0) - ys(min), CATS.landed.c))
    if (min === 23 || min === 127) { const t = S('text', { x: x + w / 2, y: ys(min) - 6, class: 'dl', 'text-anchor': 'middle' }); t.textContent = min; svg.append(t) }
    const t = S('text', { x: x + w / 2, y: Hh - B + 14, class: 'rl sm', 'text-anchor': 'end', transform: `rotate(-50 ${x + w / 2} ${Hh - B + 14})` }); t.textContent = nm; svg.append(t)
    hoverRow(svg, x - 3, T, step, Hh - T, `<b>${esc(nm)}</b> (${yr})<br>${min} phút trên mặt đất`)
  })
  fig.append(svg)
  table(fig, ['Tàu', 'Năm', 'Phút trên mặt đất'], SURFACE.map(([n, m, y]) => [n, y, m]))
}
pressureChart(); depthChart(); surfChart()

// ------------------------------------------------------------ timeline
let filt = null
const fl = $('#filters')
fl.append(h('button', { 'aria-pressed': 'true', 'data-k': '', onclick: () => setFilt(null) }, `Tất cả (${LAUNCHES.length})`))
for (const [k, c] of Object.entries(CATS)) fl.append(h('button', { 'aria-pressed': 'false', 'data-k': k, onclick: () => setFilt(k) }, h('i', { style: `background:${c.c}` }), `${c.vi} (${counts[k]})`))
function setFilt(k) {
  filt = k
  fl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.k || null) === k)))
  $('#launches').querySelectorAll('li').forEach((li) => (li.hidden = !!k && li.dataset.k !== k))
}
const ul = $('#launches')
LAUNCHES.forEach(([date, name, gen, k, res, cause, fix], i) => {
  const gi = GENS.findIndex((g) => g.id === gen || (gen === '2MV' && g.id === '3MV') || (gen === '4V-1' && g.id === (date.endsWith('1978') ? '4V-1b' : '4V-1')))
  ul.append(h('li', { 'data-k': k, style: `--c:${CATS[k].c}` },
    h('div', { class: 'when' }, h('span', { class: 'n' }, `#${i + 1}`), h('time', {}, date)),
    h('div', { class: 'what' },
      h('p', { class: 'nm' }, h('b', {}, name), ' ', h('button', { class: 'gen', title: 'Xem thế hệ này trong mô hình 3D', onclick: () => { pick(gi); $('#the-he').scrollIntoView({ behavior: 'smooth' }) } }, gen), h('span', { class: 'cat' }, CATS[k].vi)),
      h('p', { class: 'res' }, res),
      cause && !cause.startsWith('—') ? h('p', { class: 'cause' }, h('em', {}, 'Nguyên nhân: '), cause) : null,
      fix && !fix.startsWith('—') && fix !== 'không ghi nhận' ? h('p', { class: 'fx' }, h('em', {}, 'Sửa: '), fix) : null)))
})

// ------------------------------------------------------------ stories
const sg = $('#stories')
STORIES.forEach(([t, b], i) => sg.append(h('article', {}, h('span', { class: 'sn' }, String(i + 1).padStart(2, '0')), h('h3', {}, t), h('p', {}, b))))

pick(0)
lineup = true; sync(); show()
