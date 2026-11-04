import * as THREE from 'three'
import { createMoonImpact, type MoonImpact } from './moon-origin'
import { createMoonDisk, type MoonDisk } from './moon-disk'
import { createMoonHistory, MOON_STAGES, type MoonHistory } from './moon-history'
import type { PlanetExperience } from './planet-experience'
import './planet-experience.css'

type Context = { renderer: THREE.WebGLRenderer; language: 'en' | 'vi'; onClose(): void }

/** Slider stops: the first day, the impact; then the disk on a log scale; then the young Moon to today. */
const IMPACT_SHARE = 0.4, DISK_END = 0.7

/** The Moon's origin: scrub the giant impact (scripts/moon-impact-sim.py), then the disk gathering into a Moon (scripts/moon-accretion-sim.py), then its surface from magma to today. Shares the planet-experience shell; the scenes are src/moon-origin.ts, src/moon-disk.ts and src/moon-history.ts, the same ones the channel's films use. */
export async function openMoonOriginExperience({ renderer, language, onClose }: Context): Promise<PlanetExperience> {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  const base = import.meta.env.BASE_URL
  const [impact, disk, young]: [MoonImpact, MoonDisk, MoonHistory] = await Promise.all([createMoonImpact({ url: `${base}moon-origin/impact` }), createMoonDisk({ url: `${base}moon-origin/disk` }),
    createMoonHistory({ baseUrl: base, colourFile: renderer.capabilities.maxTextureSize >= 8192 ? 'moons/luna-8k.webp' : 'moons/luna-4k.webp' })])
  impact.setTime(impact.duration); disk.setOrigin(impact.centre(new THREE.Vector3()))
  const toSlider = (h: number): number => h <= disk.start ? h / disk.start * IMPACT_SHARE : IMPACT_SHARE + (DISK_END - IMPACT_SHARE) * Math.log(h / disk.start) / Math.log(disk.end / disk.start)
  const fromSlider = (s: number): number => s <= IMPACT_SHARE ? s / IMPACT_SHARE * disk.start : disk.start * Math.pow(disk.end / disk.start, (s - IMPACT_SHARE) / (DISK_END - IMPACT_SHARE))
  const dialog = document.createElement('dialog')
  dialog.id = 'planet-experience'; dialog.setAttribute('aria-labelledby', 'planet-title')
  dialog.innerHTML = `
    <div id="planet-look" class="planet-look" tabindex="0" role="group" aria-label="${say('Drag to turn the view', 'Kéo để xoay góc nhìn')}"></div>
    <header class="planet-header">
      <a class="planet-brand" href="#" id="planet-back">← ATLAS OF SPACE</a>
      <button id="planet-exit" class="planet-button" type="button" autofocus>${say('Back to orbit', 'Về quỹ đạo')} <span aria-hidden="true">×</span></button>
    </header>
    <div class="planet-heading"><h2 id="planet-title">${say('Origin of the Moon', 'Nguồn gốc Mặt Trăng')}</h2>
      <p>${say('A Mars-sized world strikes the young Earth', 'Một thiên thể cỡ Sao Hỏa đâm vào Trái Đất trẻ')}</p></div>
    <section class="planet-report" aria-labelledby="origin-report-title">
      <h3 id="origin-report-title">${say('Giant impact', 'Va chạm khổng lồ')}</h3>
      <div class="planet-readings" aria-live="off">
        <div><span>${say('SIMULATED TIME', 'THỜI GIAN MÔ PHỎNG')}</span><strong id="origin-time"></strong></div>
        <div><span>${say('DEBRIS IN ORBIT', 'MẢNH VỠ TRÊN QUỸ ĐẠO')}</span><strong id="origin-disk"></strong></div>
        <div><span>${say('LARGEST BODY', 'KHỐI LỚN NHẤT')}</span><strong id="origin-largest"></strong></div>
      </div>
      <label for="origin-slider" class="planet-reference">${say('Time since the start', 'Thời gian từ lúc bắt đầu')}</label>
      <input id="origin-slider" type="range" min="0" max="1" step="0.001" value="0" style="width:100%;min-height:44px;accent-color:var(--accent)">
      <div class="planet-levels" role="group" aria-label="${say('Playback', 'Phát')}">
        <button type="button" id="origin-play" aria-pressed="true">${say('Play', 'Phát')}</button>
      </div>
      <p class="planet-nature">${say('Struck off-centre, the impactor is torn into a long arm. Its iron core falls into Earth, while rock moving fast and sideways enough stays in orbit. Over months, that disk gathers into a Moon, and much of it falls back to Earth. Then its magma ocean freezes, great impacts dig the basins, and lava floods them into the dark seas we see today.', 'Bị đâm lệch tâm, thiên thể ấy bị xé thành một cánh tay dài. Lõi sắt rơi vào Trái Đất, còn đá đủ nhanh và đủ ngang thì ở lại trên quỹ đạo. Qua nhiều tháng, đĩa ấy gom thành Mặt Trăng, và một phần lớn rơi về Trái Đất. Rồi đại dương magma đông lại, những cú đâm lớn khoét thành bồn trũng, và dung nham tràn vào thành những biển tối ta thấy hôm nay.')}</p>
      <p class="planet-reference">${say('Illustration from a low-resolution hydrodynamic simulation run for this site (SPH, Tillotson equation of state, impact family of Canup 2004); not research output. Debris mass is counted by equivalent circular orbit outside the planet. The count is high early on because much of that material falls back; at 24 hours this run settled near 1.7 Moon masses. Glow follows particle energy and is only roughly a temperature. Surface texture and small filler particles in the sparse debris are added for the picture. The disk stage is a separate N-body run from that same debris: gravity, collisions and merging, without vapour, tides or the flattening of Earth, and its soft haze is for the picture. This run ends a year later with a body of 0.9 Moon masses; two other runs from the same disk ended with 0.69, and with 0.68 beside a second body of 0.43, so the outcome varies. The last stage runs on a dramatic clock, not a linear one: colours and heights are real LRO and LOLA maps, basin order is relative, and the crust, flashes and flow patterns are illustration, with far-side ground standing in for what the basalt covers.','Minh họa từ một mô phỏng thủy động lực độ phân giải thấp chạy riêng cho trang này (SPH, phương trình trạng thái Tillotson, họ va chạm của Canup 2004); không phải kết quả nghiên cứu. Khối lượng mảnh vỡ tính theo quỹ đạo tròn tương đương ngoài hành tinh. Số đầu cao vì nhiều phần sẽ rơi lại; ở giờ thứ 24, lần chạy này còn khoảng 1,7 khối lượng Trăng. Độ sáng theo năng lượng hạt, chỉ gần đúng với nhiệt độ. Vân bề mặt và các hạt phụ nhỏ trong phần mảnh vỡ thưa được thêm cho hình đẹp. Giai đoạn đĩa là một lần chạy N-body riêng từ chính phần mảnh vỡ đó: có hấp dẫn, va chạm và gộp khối, nhưng không có hơi đá, thủy triều hay độ dẹt của Trái Đất; lớp sáng mờ chỉ để hình đẹp. Lần chạy này sau một năm cho khối 0,9 lần khối lượng Trăng; hai lần chạy khác từ cùng đĩa cho 0,69, và 0,68 cùng một khối thứ hai 0,43, nên kết cục không cố định. Giai đoạn cuối chạy theo nhịp kể, không theo tỷ lệ thời gian: màu và độ cao là bản đồ LRO, LOLA thật, thứ tự các bồn trũng là tương đối, còn vỏ, chớp sáng và dòng chảy là minh họa, với địa hình mặt sau thay cho vùng đất dưới lớp bazan.')}</p>
    </section>`
  document.body.append(dialog); document.body.classList.add('planet-exploring'); dialog.showModal()
  const $ = <T extends HTMLElement>(id: string): T => dialog.querySelector<T>(`#${id}`)!
  const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.05, 400)
  const slider = $<HTMLInputElement>('origin-slider'), play = $<HTMLButtonElement>('origin-play')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let hours = reduced ? 3 : 0, stage = -1, playing = !reduced, yaw = 0.55, pitch = 0.75, distance = 15, disposed = false, frames = 0
  const focus = new THREE.Vector3(), target = new THREE.Vector3(), zero = new THREE.Vector3()
  const youngScene = new THREE.Scene(); youngScene.add(young.object)
  const moons = say('Moon masses', 'lần khối lượng Trăng')
  const show = (): void => {
    const inYoung = stage >= 0, inDisk = !inYoung && hours > disk.start
    if (inYoung) young.setStage(stage); else if (inDisk) disk.setTime(hours); else impact.setTime(Math.min(hours, impact.duration))
    slider.value = String(inYoung ? DISK_END + (1 - DISK_END) * stage / MOON_STAGES.today : toSlider(hours))
    const number = (v: number, digits: number): string => v.toLocaleString(language, { maximumFractionDigits: digits, minimumFractionDigits: digits })
    const stats = disk.stats()
    const era = stage >= MOON_STAGES.today ? say('Today', 'Hôm nay') : stage >= MOON_STAGES.floodStart ? say('Lava floods the basins', 'Dung nham tràn bồn') : stage >= MOON_STAGES.crust ? say('The great impacts', 'Những cú đâm lớn') : say('Magma ocean', 'Đại dương magma')
    const when = inYoung ? era : hours < 48 ? `${number(hours, 1)} ${say('h', 'giờ')}` : `${number(hours / 24, 0)} ${say('days', 'ngày')}`
    $('origin-time').textContent = when; slider.setAttribute('aria-valuetext', when)
    $('origin-disk').textContent = inYoung ? '–' : `${number(inDisk ? stats.orbit : impact.diskMoons(), 1)} ${moons}`
    $('origin-largest').textContent = inDisk ? `${number(stats.largest, 2)} ${moons}` : '–'
    play.setAttribute('aria-pressed', String(playing))
  }
  slider.oninput = () => {
    const s = Number(slider.value); playing = false
    if (s > DISK_END) stage = (s - DISK_END) / (1 - DISK_END) * MOON_STAGES.today; else { stage = -1; hours = fromSlider(s) }
    show()
  }
  play.onclick = () => { playing = !playing; if (playing && stage >= MOON_STAGES.today) { hours = 0; stage = -1 } show() }
  const look = $('planet-look'), events = new AbortController(), { signal } = events
  let drag: { x: number; y: number } | null = null
  look.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; look.setPointerCapture(e.pointerId) }, { signal })
  look.addEventListener('pointermove', e => { if (!drag) return; yaw -= (e.clientX - drag.x) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - drag.y) * 0.006, -1.4, 1.4); drag = { x: e.clientX, y: e.clientY } }, { signal })
  look.addEventListener('pointerup', () => { drag = null }, { signal })
  look.addEventListener('wheel', e => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance * Math.exp(e.deltaY * 0.001), 3.5, 40) }, { signal, passive: false })
  look.addEventListener('keydown', e => {
    const k = { ArrowLeft: [0.08, 0], ArrowRight: [-0.08, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]
    if (k) { e.preventDefault(); yaw += k[0]; pitch = THREE.MathUtils.clamp(pitch + k[1], -1.4, 1.4) }
  }, { signal })
  const dispose = (): void => {
    if (disposed) return
    disposed = true; events.abort(); impact.dispose(); disk.dispose(); young.dispose()
    dialog.close(); dialog.remove(); document.body.classList.remove('planet-exploring'); onClose()
  }
  $('planet-exit').onclick = dispose; $('planet-back').onclick = e => { e.preventDefault(); dispose() }
  dialog.addEventListener('cancel', e => { e.preventDefault(); dispose() }, { signal })
  show()
  return {
    render(dt: number): void {
      if (disposed) return
      // A quarter hour a second through the impact, then faster as the disk settles, up to 40 hours a second: the Moon's orbit stays readable.
      if (playing) {
        if (stage >= 0) { stage = Math.min(MOON_STAGES.today, stage + dt * 0.28); if (stage >= MOON_STAGES.today) playing = false }
        else { hours += dt * (hours < disk.start ? 0.25 : Math.min(hours * 0.13, 40)); if (hours >= disk.end) stage = 0 }
        show()
      }
      impact.centre(target); focus.lerp(target, Math.min(1, dt * 1.5))
      const onMoon = stage >= 0 // the young Moon has radius 1 at the origin; everything before it is in Earth radii
      camera.position.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)).multiplyScalar(onMoon ? distance * 0.28 : distance).add(onMoon ? zero : focus)
      camera.lookAt(onMoon ? zero : focus); camera.aspect = innerWidth / innerHeight
      // Keep the planet clear of the side panel on wide screens.
      if (innerWidth > 800) camera.setViewOffset(innerWidth, innerHeight, innerWidth * 0.17, 0, innerWidth, innerHeight); else camera.clearViewOffset()
      camera.updateProjectionMatrix()
      renderer.setRenderTarget(null); renderer.setClearColor(0x01020a, 1); renderer.clear(); if (onMoon) renderer.render(youngScene, camera); else if (hours > disk.start) disk.render(renderer, camera); else impact.render(renderer, camera); frames++
    },
    state: () => ({ id: 'moon', level: 'origin', frames, world: -1, seed: 0, hypothesis: false, weather: null }),
    dispose,
  }
}
