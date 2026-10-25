import { PHYSICAL_BODIES, ORBITAL_SOURCE } from './body-physics'
import { createEncounter, DEFAULT_IMPACT, G, type Encounter, type ImpactInput, type ProjectileKind } from './impact-physics'
import { IMPACT_MARKER_RADIUS } from './cinematic-impact'
import { PROJECTILE_PRESETS, applyProjectilePreset } from './projectile-presets'
import type { ImpactSurface } from './impact-site'

/** Native form controls keep editable assumptions separate from NASA/JPL reference values. */
export function initImpactLab({ root, language, signal, apply }: {
  root: HTMLElement; language: 'en' | 'vi'; signal: AbortSignal; apply(encounter: Encounter, launch: boolean): void
}) {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  root.innerHTML = `<details id="impact-lab-panel" open><summary>${say('Impact laboratory · setup', 'Trình giả lập va chạm · thiết lập')}</summary>
    <form id="impact-lab-form">
      <label for="impact-target">${say('Target · NASA/JPL', 'Thiên thể đích · NASA/JPL')}</label><select id="impact-target"></select>
      <dl id="impact-target-facts" class="impact-data"></dl>
      <p class="impact-help">${say('Click or tap the planet to choose the contact point. Drag to orbit. You can also enter coordinates below.', 'Bấm vào hành tinh để chọn điểm rơi. Kéo để xoay góc nhìn. Bạn cũng có thể nhập tọa độ bên dưới.')}</p>
      <div class="impact-input-grid"><label for="impact-latitude">${say('Latitude (° north)', 'Vĩ độ (° bắc)')}<input id="impact-latitude" type="number" min="-90" max="90" step="any" value="${DEFAULT_IMPACT.latitudeDeg}" required /></label>
        <label for="impact-longitude">${say('Longitude (° east)', 'Kinh độ (° đông)')}<input id="impact-longitude" type="number" min="-180" max="180" step="any" value="${DEFAULT_IMPACT.longitudeDeg}" required /></label></div>
      <p id="impact-site-state" class="impact-help" role="status"></p>
      <label for="impact-projectile">${say('Object to launch', 'Vật thể để thử va chạm')}</label>
      <select id="impact-projectile" aria-describedby="impact-projectile-note"><option value="custom">${say('Custom properties', 'Tự nhập thông số')}</option></select>
      <p id="impact-projectile-note" class="impact-help"></p><a id="impact-projectile-source" class="impact-projectile-source" target="_blank" rel="noopener" hidden>${say('Object reference ↗', 'Nguồn thông số vật thể ↗')}</a>
      <label for="impact-kind">${say('Projectile material', 'Vật liệu vật thể')}</label>
      <select id="impact-kind"><option value="comet">${say('Comet · porous ice', 'Sao chổi · băng xốp')}</option><option value="rock">${say('Rocky asteroid', 'Tiểu hành tinh đá')}</option><option value="iron">${say('Iron asteroid', 'Tiểu hành tinh sắt')}</option></select>
      <div class="impact-input-grid"><label for="impact-mass">${say('Mass (kg)', 'Khối lượng (kg)')}<input id="impact-mass" type="number" min="1000" step="any" value="1e13" required /></label>
        <label for="impact-density">${say('Density (kg/m³)', 'Mật độ (kg/m³)')}<input id="impact-density" type="number" min="100" max="10000" step="any" value="533" required /></label></div>
      <label for="impact-speed">${say('Distant approach speed v∞ (km/s)', 'Tốc độ tiếp cận từ xa v∞ (km/s)')}<input id="impact-speed" type="number" min="0.1" max="120" step="any" value="20" required /></label>
      <p class="impact-help">${say('Relative to the target. Gravity increases the contact speed; the planet’s orbital speed is shown separately.', 'So với thiên thể đích. Hấp dẫn làm tăng tốc độ lúc chạm; tốc độ quỹ đạo của hành tinh được ghi riêng.')}</p>
      <label for="impact-angle">${say('Contact angle from the tangent', 'Góc chạm so với tiếp tuyến')} <output id="impact-angle-label">45°</output><input id="impact-angle" type="range" min="5" max="90" value="45" /></label>
      <p class="impact-help">${say('90°: vertical. 5°: grazing. The incoming orbit is solved to meet this contact angle.', '90°: đâm thẳng. 5°: sượt. Quỹ đạo được tính để đạt góc này tại lúc chạm.')}</p>
      <label for="impact-azimuth">${say('Approach azimuth', 'Phương tiếp cận')} <output id="impact-azimuth-label">0°</output><input id="impact-azimuth" type="range" min="-180" max="180" value="0" /></label>
      <p id="impact-validation" role="alert" hidden></p>
      <div class="impact-actions"><button id="impact-launch" type="submit">${say('Launch projectile', 'Ném vật thể')}</button><button id="impact-focus" type="button">${say('Focus contact point', 'Xem gần điểm rơi')}</button></div>
      <h3>${say('Calculated encounter', 'Kết quả tính toán')}</h3><dl id="impact-results" class="impact-data"></dl>
      <p id="impact-scale" class="impact-help"></p>
      <p class="impact-model-note">${say('Newtonian gravity around a fixed spherical target. No atmospheric-drag or material-strength solver. Breakup, craters, waves and plumes are enlarged visual illustrations, not calibrated damage predictions. Projectile mass is limited to 1% of target mass.', 'Hấp dẫn Newton quanh thiên thể cầu cố định. Chưa tính lực cản khí quyển hay độ bền vật liệu. Hình vỡ, hố, sóng và luồng khí là minh họa phóng đại, không dự báo thiệt hại đã hiệu chuẩn. Khối lượng vật thể tối đa 1% thiên thể đích.')}</p>
      <nav class="impact-sources"><a id="impact-target-source" target="_blank" rel="noopener">NASA/JPL ↗</a><a href="${ORBITAL_SOURCE}" target="_blank" rel="noopener">${say('NASA orbital speed ↗', 'Tốc độ quỹ đạo NASA ↗')}</a><a href="https://www.esa.int/Science_Exploration/Space_Science/Rosetta/Inside_Rosetta_s_comet" target="_blank" rel="noopener">${say('Comet density reference: ESA/67P ↗', 'Mật độ sao chổi tham chiếu: ESA/67P ↗')}</a></nav>
    </form></details>`
  const element = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const found = root.querySelector<T>(`#${id}`)
    if (!found) throw new Error(`Impact laboratory is missing #${id}.`)
    return found
  }
  const form = element<HTMLFormElement>('impact-lab-form'), target = element<HTMLSelectElement>('impact-target'), kind = element<HTMLSelectElement>('impact-kind')
  const projectile = element<HTMLSelectElement>('impact-projectile'), projectileNote = element('impact-projectile-note'), projectileSource = element<HTMLAnchorElement>('impact-projectile-source')
  const mass = element<HTMLInputElement>('impact-mass'), density = element<HTMLInputElement>('impact-density'), speed = element<HTMLInputElement>('impact-speed')
  const angle = element<HTMLInputElement>('impact-angle'), azimuth = element<HTMLInputElement>('impact-azimuth'), error = element('impact-validation')
  const latitude = element<HTMLInputElement>('impact-latitude'), longitude = element<HTMLInputElement>('impact-longitude')
  const locale = vi ? 'vi-VN' : 'en-US'
  const number = (value: number, digits = 2): string => value.toLocaleString(locale, { maximumFractionDigits: digits })
  const scientific = (value: number): string => value.toExponential(3).replace('e+', ' × 10^').replace('e-', ' × 10^-')
  const rows = (where: HTMLElement, data: readonly (readonly [string, string])[]): void => {
    where.replaceChildren(...data.flatMap(([key, value]) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = key; dd.textContent = value; return [dt, dd]
    }))
  }
  for (const [id, body] of Object.entries(PHYSICAL_BODIES)) { const option = document.createElement('option'); option.value = id; option.textContent = body.name[vi ? 1 : 0]; target.append(option) }
  target.value = DEFAULT_IMPACT.target
  const categories = { asteroid: say('Asteroids', 'Tiểu hành tinh'), comet: say('Comets', 'Sao chổi'), impactor: say('Historical impactors · reference scenarios', 'Vật thể va chạm lịch sử · kịch bản tham khảo') }
  for (const category of ['asteroid', 'comet', 'impactor'] as const) {
    const group = document.createElement('optgroup'); group.label = categories[category]
    for (const preset of PROJECTILE_PRESETS.filter(preset => preset.category === category)) {
      const option = document.createElement('option'); option.value = preset.id; option.textContent = preset.name; group.append(option)
    }
    projectile.append(group)
  }
  const showReference = (): void => {
    const preset = PROJECTILE_PRESETS.find(preset => preset.id === projectile.value)
    projectileNote.textContent = preset ? `${preset.note[vi ? 1 : 0]} ${say('Speed and direction are your experiment settings.', 'Tốc độ và hướng bay do bạn đặt cho thí nghiệm.')}`
      : say('Choose a known object to fill its mass and bulk density, or enter your own values. Speed and direction remain editable.', 'Chọn vật thể nổi tiếng để điền khối lượng và mật độ toàn khối, hoặc tự nhập. Tốc độ và hướng bay vẫn chỉnh được.')
    projectileSource.hidden = !preset
    if (preset) projectileSource.href = preset.source
    else projectileSource.removeAttribute('href')
  }
  const useCustom = (): void => { projectile.value = 'custom'; showReference() }
  showReference()
  let encounter = createEncounter(DEFAULT_IMPACT)
  const read = (): ImpactInput => ({ target: target.value, kind: kind.value as ProjectileKind, massKg: mass.valueAsNumber, densityKgM3: density.valueAsNumber,
    speedKmS: speed.valueAsNumber, angleDeg: angle.valueAsNumber, azimuthDeg: azimuth.valueAsNumber, latitudeDeg: latitude.valueAsNumber, longitudeDeg: longitude.valueAsNumber })
  const update = (launch: boolean): boolean => {
    const body = PHYSICAL_BODIES[target.value]
    if (!body) return false
    mass.max = String(body.massKg * .01)
    element('impact-angle-label').textContent = `${angle.value}°`; element('impact-azimuth-label').textContent = `${azimuth.value}°`
    rows(element('impact-target-facts'), [
      [say('Target mass', 'Khối lượng đích'), `${scientific(body.massKg)} kg`],
      [say('Mean radius', 'Bán kính trung bình'), `${number(body.radiusKm)} km`],
      [say('Mean orbital speed', 'Tốc độ quỹ đạo TB'), body.orbitalKmS === null ? say('Not listed', 'Không có trong bảng') : `${body.orbitalKmS} km/s · ${body.orbitalAround === 'earth' ? say('around Earth', 'quanh Trái Đất') : say('around Sun', 'quanh Mặt Trời')}`],
      [say('Gravity / escape speed', 'Hấp dẫn / tốc độ thoát'), `${number(G * body.massKg / (body.radiusKm * 1000) ** 2)} m/s² · ${number(Math.sqrt(2 * G * body.massKg / (body.radiusKm * 1000)) / 1000)} km/s`],
    ])
    element<HTMLAnchorElement>('impact-target-source').href = body.source
    try {
      encounter = createEncounter(read()); error.hidden = true; element<HTMLButtonElement>('impact-launch').disabled = false
      const result = encounter.summary
      rows(element('impact-results'), [
        [say('Equivalent diameter', 'Đường kính tương đương'), `${number(result.projectileRadiusKm * 2, 4)} km`],
        [say('Contact speed', 'Tốc độ lúc chạm'), `${number(result.contactSpeedKmS, 3)} km/s`],
        [say('Contact angle', 'Góc chạm'), `${number(result.contactAngleDeg)}°`],
        [say('Kinetic energy', 'Động năng'), `${scientific(result.energyJ)} J`],
        [say('TNT equivalent', 'Tương đương TNT'), `${scientific(result.tntMegatons)} Mt`],
        [say('Momentum', 'Động lượng'), `${scientific(result.momentumKgMS)} kg·m/s`],
        [say('Physical flight shown', 'Thời gian bay vật lý'), `${number(encounter.durationSeconds, 1)} s`],
      ])
      const factor = Math.max(1, IMPACT_MARKER_RADIUS / (result.projectileRadiusKm * 2.8 / body.radiusKm))
      element('impact-scale').textContent = `${say('Projectile marker enlarged', 'Ký hiệu vật thể được phóng đại')} ×${number(factor, 1)}. ${body.surface === 'fluid' ? say('Entry at a reference radius; no solid-ground crater.', 'Đi vào bán kính tham chiếu; không có hố trên mặt đất rắn.') : say('Plume and crater effects are illustrative, not a crater-size calculation.', 'Hiệu ứng điểm rơi mang tính minh họa, không phải kết quả tính kích thước hố.')}`
      element('impact-scale').textContent += say(' The physical flight duration above is mapped to 16 approach seconds on the timeline.', ' Thời gian bay vật lý ở trên được quy đổi thành 16 giây tiếp cận trên thanh thời gian.')
      element('impact-scale').textContent += say(' The impact mark is also enlarged for visibility; its size is illustrative.', ' Dấu va chạm cũng được phóng đại để dễ quan sát; kích thước dấu là minh họa.')
      apply(encounter, launch)
      if (launch && matchMedia('(max-width: 820px)').matches) element<HTMLDetailsElement>('impact-lab-panel').open = false
      return true
    } catch {
      error.hidden = false; element<HTMLButtonElement>('impact-launch').disabled = true
      error.textContent = say('Invalid scenario. Check mass, density, speed and angle; latitude must be −90…90°, longitude −180…180°.', 'Thông số chưa hợp lệ. Kiểm tra khối lượng, mật độ, tốc độ và góc; vĩ độ trong −90…90°, kinh độ trong −180…180°.')
      return false
    }
  }
  projectile.addEventListener('change', () => {
    if (projectile.value !== 'custom') {
      const selected = applyProjectilePreset(read(), projectile.value)
      kind.value = selected.kind; mass.value = String(selected.massKg); density.value = String(selected.densityKgM3)
    }
    showReference(); update(false)
  }, { signal })
  kind.addEventListener('change', () => { density.value = String({ comet: 533, rock: 3000, iron: 7800 }[kind.value as ProjectileKind]); useCustom(); update(false) }, { signal })
  for (const input of [target, mass, density, speed, angle, azimuth, latitude, longitude]) input.addEventListener('input', () => {
    if (input === mass || input === density) useCustom()
    update(false)
  }, { signal })
  form.addEventListener('submit', event => { event.preventDefault(); update(true) }, { signal })
  let lastSurface: ImpactSurface | null = null
  return {
    setTarget(id: string): void { target.value = Object.hasOwn(PHYSICAL_BODIES, id) ? id : 'earth'; update(false) },
    state: () => encounter,
    focusButton: element('impact-focus'),
    setSite(latitudeDeg: number, longitudeDeg: number): void {
      latitude.value = latitudeDeg.toFixed(3); longitude.value = longitudeDeg.toFixed(3); update(false)
    },
    showSurface(surface: ImpactSurface): void {
      if (surface === lastSurface) return
      lastSurface = surface
      element('impact-site-state').textContent = surface === 'rock'
        ? say('Rock: a local crater, ejecta and cooling scar. Aftermath size is illustrative.', 'Nền đá: hố cục bộ, vật chất văng ra và dấu nguội dần. Kích thước hậu quả là minh họa.')
        : surface === 'water'
          ? say('Ocean: temporary water cavity, waves and vapor. No permanent crater on the water surface.', 'Đại dương: lõm nước tạm thời, sóng và hơi nước. Không tạo hố cố định trên mặt biển.')
          : say('Atmosphere: entry, a plume and dark cloud debris, rather than a solid-ground crater.', 'Khí quyển: vật thể đi vào, tạo luồng khí và vệt mây tối, không có hố trên mặt đất rắn.')
    },
  }
}
