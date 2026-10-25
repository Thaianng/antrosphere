import { PHYSICAL_BODIES } from './body-physics'
import { createEncounter, DEFAULT_IMPACT, G, type Encounter, type ImpactInput, type ProjectileKind } from './impact-physics'
import { IMPACT_MARKER_RADIUS } from './cinematic-impact'
import { PROJECTILE_PRESETS, applyProjectilePreset } from './projectile-presets'
import { calculateOutcome } from './impact-outcome'
import { impactLabTemplate } from './impact-lab-template'
import type { impactDisplay } from './impact-display'
import type { ImpactSurface } from './impact-site'

/** Native form controls keep editable assumptions separate from NASA/JPL reference values. */
export function initImpactLab({ root, language, signal, apply }: {
  root: HTMLElement; language: 'en' | 'vi'; signal: AbortSignal; apply(encounter: Encounter, launch: boolean): void
}) {
  const vi = language === 'vi', say = (en: string, vn: string): string => vi ? vn : en
  root.innerHTML = impactLabTemplate(say)
  const element = <T extends HTMLElement = HTMLElement>(id: string): T => {
    const found = root.querySelector<T>(`#${id}`)
    if (!found) throw new Error(`Impact laboratory is missing #${id}.`)
    return found
  }
  const tabs = [element<HTMLButtonElement>('impact-setup-tab'), element<HTMLButtonElement>('impact-results-tab')]
  const panels = [element('impact-setup'), element('impact-result-panel')]
  const selectTab = (index: number): void => {
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; panels[i].hidden = i !== index })
    root.querySelector('.impact-form-body')!.scrollTop = 0
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(index), { signal })
    tab.addEventListener('keydown', event => {
      let next = index
      if (event.key === 'ArrowRight') next = (index + 1) % 2
      else if (event.key === 'ArrowLeft') next = (index + 1) % 2
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = 1
      else return
      event.preventDefault(); selectTab(next); tabs[next].focus()
    }, { signal })
  })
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
  const useCustom = (): void => { projectile.value = 'custom'; element<HTMLDetailsElement>('impact-material-options').open = true; showReference() }
  showReference()
  let encounter = createEncounter(DEFAULT_IMPACT)
  const read = (): ImpactInput => ({ target: target.value, projectileId: projectile.value, kind: kind.value as ProjectileKind, massKg: mass.valueAsNumber, densityKgM3: density.valueAsNumber,
    speedKmS: speed.valueAsNumber, angleDeg: angle.valueAsNumber, azimuthDeg: azimuth.valueAsNumber, latitudeDeg: latitude.valueAsNumber, longitudeDeg: longitude.valueAsNumber })
  const update = (launch: boolean): boolean => {
    const body = PHYSICAL_BODIES[target.value]
    if (!body) return false
    mass.max = String(body.massKg * .01)
    element('impact-scenario-label').textContent = `${body.name[vi ? 1 : 0]} · ${projectile.selectedOptions[0]?.textContent ?? ''}`
    element('impact-site-label').textContent = [latitude, longitude].map(field => Number.isFinite(field.valueAsNumber) ? `${field.valueAsNumber.toFixed(1)}°` : '—').join(', ')
    for (const field of [mass, density, speed, latitude, longitude]) field.removeAttribute('aria-invalid')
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
      rows(element('impact-key-results'), [[say('Diameter', 'Đường kính'), `${number(result.projectileRadiusKm * 2, 3)} km`], [say('Arrival speed', 'Tốc độ đến'), `${number(result.contactSpeedKmS, 1)} km/s`], [say('Kinetic energy', 'Động năng'), `${scientific(result.energyJ)} J`]])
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
      element('impact-scale').textContent = `${say('Projectile enlarged', 'Hình vật thể phóng đại')} ×${number(factor, 1)}. ${body.surface === 'fluid' ? say('Entry at a reference radius; no solid-ground crater.', 'Đi vào bán kính tham chiếu; không có hố trên mặt đất rắn.') : say('Transient crater estimate is listed separately from the enlarged illustration.', 'Kích thước hố tạm thời được tính riêng; hình minh họa được phóng đại để quan sát.')}`
      element('impact-scale').textContent += say(' Airburst separation is exaggerated along with the projectile. Approach: physical duration mapped to 16 s; contact: slowed over 4 s; excavation: 12 s. These are different playback scales, not a 60-second physical event.', ' Vị trí nổ trên không được tách cao để nhìn rõ khi vật thể bị phóng đại. Tiếp cận: thời gian vật lý quy đổi thành 16 s; tiếp xúc: chiếu chậm trong 4 s; đào hố: 12 s. Đây là các tỉ lệ phát khác nhau, không phải sự kiện vật lý dài 60 giây.')
      lastSurface = null
      apply(encounter, launch)
      if (launch) selectTab(1)
      if (launch && matchMedia('(max-width: 820px)').matches) element<HTMLDetailsElement>('impact-lab-panel').open = false
      return true
    } catch {
      error.hidden = false; element<HTMLButtonElement>('impact-launch').disabled = true
      selectTab(0)
      for (const field of [mass, density, speed, latitude, longitude]) if (!field.validity.valid) field.setAttribute('aria-invalid', 'true')
      error.textContent = say('Invalid scenario. Check mass, density, speed and angle; latitude must be −90…90°, longitude −180…180°.', 'Thông số chưa hợp lệ. Kiểm tra khối lượng, mật độ, tốc độ và góc; vĩ độ trong −90…90°, kinh độ trong −180…180°.')
      return false
    }
  }
  projectile.addEventListener('change', () => {
    if (projectile.value !== 'custom') {
      const selected = applyProjectilePreset(read(), projectile.value)
      kind.value = selected.kind; mass.value = String(selected.massKg); density.value = String(selected.densityKgM3)
    }
    element<HTMLDetailsElement>('impact-material-options').open = projectile.value === 'custom'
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
    setTarget(id: string): void { selectTab(0); target.value = Object.hasOwn(PHYSICAL_BODIES, id) ? id : 'earth'; update(false) },
    state: () => encounter,
    setSite(latitudeDeg: number, longitudeDeg: number): void {
      latitude.value = latitudeDeg.toFixed(3); longitude.value = longitudeDeg.toFixed(3); update(false)
    },
    showSurface(surface: ImpactSurface, display: ReturnType<typeof impactDisplay> | null): void {
      if (surface === lastSurface || !display) return
      lastSurface = surface
      const result = calculateOutcome(encounter, surface)
      const family = { rocky: say('Rocky / solid target', 'Nhóm đá / thiên thể rắn'), 'gas-giant': say('Gas giant', 'Khí khổng lồ'), 'ice-giant': say('Ice giant', 'Băng khổng lồ') }[result.family]
      element('impact-site-state').textContent = `${family} · ` + (surface === 'rock' ? say('Solid ground', 'Nền rắn') : surface === 'water' ? say('Ocean', 'Đại dương') : say('Outer atmosphere', 'Khí quyển ngoài'))
      const regimes = {
        crater: say('Ground impact · rock excavation', 'Va chạm nền rắn · đào hố'),
        'water-impact': say('Ocean impact · temporary cavity, waves and vapor', 'Va chạm Đại dương · lõm nước, sóng và hơi nước'),
        airburst: say('Atmospheric airburst · no single ground crater predicted', 'Nổ trong khí quyển · không dự báo một hố trên mặt đất'),
        'atmospheric-entry': say('Atmospheric entry · energy deposition and plume, no solid crater', 'Đi vào khí quyển · luồng khí và vệt mây tối; không có hố rắn'),
        'low-speed': say('Decelerated / low speed · no hypervelocity crater estimate', 'Đã giảm tốc / tốc độ thấp · chưa tính hố siêu tốc'),
        'outside-model': say('Beyond the local model · approach only; no global aftermath prediction', 'Vượt phạm vi mô hình cục bộ · chỉ xem tiếp cận; chưa dự báo hậu quả toàn cầu'),
      }
      element('impact-regime').textContent = regimes[result.regime]
      element('impact-regime').dataset.regime = result.regime
      const data: [string, string][] = []
      if (result.atmosphere) {
        data.push([say('Energy deposited in atmosphere', 'Năng lượng truyền vào khí quyển'), `${scientific(result.depositedEnergyJ)} J`])
        if (result.eventAltitudeKm !== 0) data.push([say('Peak deposition altitude / reference', 'Độ cao truyền năng lượng mạnh nhất ≈'), `${number(result.eventAltitudeKm, 1)} km`])
      }
      if (result.groundSpeedKmS !== null) data.push([say('Estimated ground speed after drag', 'Tốc độ nền sau lực cản (ước tính)'), `${number(result.groundSpeedKmS, 3)} km/s`])
      if (result.transientCraterKm !== null) {
        data.push([say('Transient solid crater diameter ≈', 'Đường kính hố tạm thời ≈'), `${number(result.transientCraterKm, 2)} km`])
        data.push([say('Excavation time scale ≈', 'Thang thời gian đào hố ≈'), `${number(result.formationSeconds, 1)} s`])
        const enlargement = display.craterScale ?? 1
        data.push([say('Crater display enlargement', 'Phóng đại hình hố'), `×${number(enlargement, 1)}`])
      }
      rows(element('impact-outcome'), data)
      element('impact-assumptions').textContent = result.atmosphere
        ? `${say('Assumptions: exponential atmosphere, Cd=2, constant mass, strength ≈', 'Giả định: khí quyển hàm mũ, Cd=2, khối lượng không đổi, độ bền ≈')} ${scientific(result.assumedStrengthPa)} Pa. ${result.family === 'rocky' ? say('Pancake spreading is an approximation; this does not reconstruct a historical airburst.', 'Vỡ và dàn ngang là xấp xỉ; không tái dựng chính xác vụ nổ lịch sử.') : say('Earth entry equations extrapolated to a giant: qualitative estimate; 1-bar reference, not a validated giant-atmosphere model.', 'Ngoại suy công thức vào khí quyển Trái Đất: ước tính định tính; mốc 1 bar, chưa hiệu chuẩn cho khí quyển khổng lồ.')}`
        : say('No substantial atmosphere in this model.', 'Không xét khí quyển đáng kể trong mô hình này.')
      if (result.transientCraterKm !== null) element('impact-assumptions').textContent += ` ${say('Assumed target material density:', 'Giả định mật độ vật liệu nền:')} ${number(result.assumedTargetDensityKgM3)} kg/m³. ${say('Gravity-dominated, local hypervelocity scaling; final collapse is not calculated.', 'Công thức cho hố cục bộ siêu tốc, do hấp dẫn chi phối; chưa tính sụp hố cuối cùng.')}`

    },
  }
}
