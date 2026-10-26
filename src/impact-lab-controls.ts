import { PHYSICAL_BODIES } from './body-physics'
import { createEncounter, DEFAULT_IMPACT, G, type Encounter, type ImpactInput } from './impact-physics'
import { PROJECTILE_PRESETS, applyProjectilePreset } from './projectile-presets'
import { sampleLabContact } from './impact-contact'
import { calculateOutcome } from './impact-outcome'
import { impactLabTemplate } from './impact-lab-template'
import type { impactDisplay } from './impact-display'
import type { ImpactSurface } from './impact-site'

/** Two native selectors choose a named object and target; the globe owns site selection. */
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
  const form = element<HTMLFormElement>('impact-lab-form'), target = element<HTMLSelectElement>('impact-target')
  const projectile = element<HTMLSelectElement>('impact-projectile'), projectileNote = element('impact-projectile-note'), projectileSource = element<HTMLAnchorElement>('impact-projectile-source')
  const error = element('impact-validation')
  let input: ImpactInput = applyProjectilePreset(DEFAULT_IMPACT, '67p')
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
  projectile.value = input.projectileId!
  const materials = { comet: say('Comet · porous ice and dust', 'Sao chổi · băng xốp và bụi'), rock: say('Rocky asteroid', 'Tiểu hành tinh đá'), iron: say('Iron asteroid', 'Tiểu hành tinh sắt') }
  const showReference = (): void => {
    const preset = PROJECTILE_PRESETS.find(preset => preset.id === projectile.value)!
    projectileNote.textContent = `${preset.note[vi ? 1 : 0]} ${say('Shared hypothetical approach: v∞ = 20 km/s, angle 45°, azimuth 0°. These are comparison settings, not the object’s predicted trajectory.', 'Điều kiện thử giả định chung: v∞ = 20 km/s, góc 45°, phương 0°. Đây là thiết lập để so sánh, không phải quỹ đạo dự báo của vật thể.')}`
    projectileSource.href = preset.source
  }
  let encounter = createEncounter(input)
  const update = (launch: boolean): boolean => {
    const body = PHYSICAL_BODIES[target.value]
    if (!body) return false
    element('impact-scenario-label').textContent = `${body.name[vi ? 1 : 0]} · ${projectile.selectedOptions[0]?.textContent ?? ''}`
    element('impact-site-label').textContent = `${input.latitudeDeg.toFixed(1)}°, ${input.longitudeDeg.toFixed(1)}°`
    rows(element('impact-target-facts'), [
      [say('Target mass', 'Khối lượng đích'), `${scientific(body.massKg)} kg`],
      [say('Mean radius', 'Bán kính trung bình'), `${number(body.radiusKm)} km`],
      [say('Mean orbital speed', 'Tốc độ quỹ đạo TB'), body.orbitalKmS === null ? say('Not listed', 'Không có trong bảng') : `${body.orbitalKmS} km/s · ${body.orbitalAround === 'earth' ? say('around Earth', 'quanh Trái Đất') : say('around Sun', 'quanh Mặt Trời')}`],
      [say('Gravity / escape speed', 'Hấp dẫn / tốc độ thoát'), `${number(G * body.massKg / (body.radiusKm * 1000) ** 2)} m/s² · ${number(Math.sqrt(2 * G * body.massKg / (body.radiusKm * 1000)) / 1000)} km/s`],
    ])
    element<HTMLAnchorElement>('impact-target-source').href = body.source
    try {
      input = applyProjectilePreset({ ...input, target: target.value }, projectile.value)
      encounter = createEncounter(input); showReference()
      element('impact-object-summary').textContent = `${materials[input.kind]} · ${say('diameter ≈', 'đường kính ≈')} ${number(encounter.summary.projectileRadiusKm * 2, 3)} km`
      error.hidden = true; element<HTMLButtonElement>('impact-launch').disabled = false
      const result = encounter.summary
      rows(element('impact-key-results'), [[say('Diameter', 'Đường kính'), `${number(result.projectileRadiusKm * 2, 3)} km`], [say('Arrival speed', 'Tốc độ đến'), `${number(result.contactSpeedKmS, 1)} km/s`], [say('Kinetic energy', 'Động năng'), `${scientific(result.energyJ)} J`]])
      rows(element('impact-results'), [
        [say('Object mass', 'Khối lượng vật thể'), `${scientific(input.massKg)} kg`],
        [say('Bulk density', 'Mật độ toàn khối'), `${number(input.densityKgM3)} kg/m³`],
        [say('Distant approach speed v∞', 'Tốc độ từ xa v∞'), `${number(input.speedKmS)} km/s`],
        [say('Equivalent diameter', 'Đường kính tương đương'), `${number(result.projectileRadiusKm * 2, 4)} km`],
        [say('Nominal vacuum arrival speed', 'Tốc độ đến danh định trong chân không'), `${number(result.contactSpeedKmS, 3)} km/s`],
        [say('Nominal contact angle', 'Góc chạm danh định'), `${number(result.contactAngleDeg)}°`],
        [say('Kinetic energy', 'Động năng'), `${scientific(result.energyJ)} J`],
        [say('TNT equivalent', 'Tương đương TNT'), `${scientific(result.tntMegatons)} Mt`],
        [say('Momentum', 'Động lượng'), `${scientific(result.momentumKgMS)} kg·m/s`],
        [say('Physical flight shown', 'Thời gian bay vật lý'), `${number(encounter.durationSeconds, 1)} s`],
      ])
      lastSurface = null
      apply(encounter, launch)
      if (launch) selectTab(1)
      if (launch && matchMedia('(max-width: 820px)').matches) element<HTMLDetailsElement>('impact-lab-panel').open = false
      return true
    } catch {
      error.hidden = false; element<HTMLButtonElement>('impact-launch').disabled = true
      selectTab(0)
      error.textContent = say('This scenario could not be calculated. Choose another object and try again.', 'Chưa tính được lần thử này. Chọn lại vật thể và thử lại.')
      return false
    }
  }
  projectile.addEventListener('change', () => update(false), { signal })
  target.addEventListener('change', () => update(false), { signal })
  form.addEventListener('submit', event => { event.preventDefault(); update(true) }, { signal })
  let lastSurface: ImpactSurface | null = null, lastPhysicalScale: boolean | null = null
  return {
    setTarget(id: string): void { selectTab(0); target.value = Object.hasOwn(PHYSICAL_BODIES, id) ? id : 'earth'; update(false) },
    state: () => encounter,
    setSite(latitudeDeg: number, longitudeDeg: number): void {
      input = { ...input, latitudeDeg: Number(latitudeDeg.toFixed(3)), longitudeDeg: Number(longitudeDeg.toFixed(3)) }; update(false)
    },
    showSurface(surface: ImpactSurface, display: ReturnType<typeof impactDisplay> | null): void {
      if (!display || surface === lastSurface && display.physicalScale === lastPhysicalScale) return
      lastSurface = surface; lastPhysicalScale = display.physicalScale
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
      element('impact-scale').textContent = display.physicalScale
        ? say('True scale: projectile and calculated crater retain their physical dimensions. Use Impact site to inspect the local event.', 'Tỉ lệ thật: vật thể và hố được tính giữ đúng kích thước. Dùng Điểm rơi để xem cận cảnh.')
        : `${say('Projectile enlarged', 'Hình vật thể phóng đại')} ×${number(display.projectileScale, 1)}. ${say('The local aftermath is enlarged for visibility.', 'Vùng hậu va chạm cũng phóng đại để quan sát.')}`
      element('impact-scale').textContent += say(' The player uses a continuous physical clock and variable playback speed to resolve brief contact. Gas and ice giants have no solid-ground crater.', ' Thanh phát có đồng hồ vật lý liên tục và thay đổi tốc độ xem để thấy giai đoạn tiếp xúc rất ngắn. Hành tinh khí và băng khổng lồ không có hố trên mặt đất rắn.')
      const data: [string, string][] = [[say('Solid mass after fast entry', 'Khối lượng rắn sau giai đoạn vào nhanh'), `${scientific(result.entry.final.massKg)} kg`], [say('Ablated material', 'Vật liệu mất do nung nóng'), `${number(result.entry.ablatedMassKg / encounter.input.massKg * 100, 2)}%`]]
      if (result.atmosphere) {
        data.push([say('Energy transferred to atmosphere / wake', 'Năng lượng vào khí quyển / vệt vật liệu'), `${scientific(result.depositedEnergyJ)} J`])
        if (result.eventAltitudeKm !== 0) data.push([say('Peak deposition altitude / reference', 'Độ cao truyền năng lượng mạnh nhất ≈'), `${number(result.eventAltitudeKm, 1)} km`])
      }
      const finalContact = sampleLabContact(60, result)
      data.push([say('Bulk momentum response Δv ≈', 'Phản hồi động lượng toàn đích Δv ≈'), `${scientific(finalContact.recoilMS)} m/s`])
      if (result.groundSpeedKmS !== null) data.push([say('Estimated ground angle', 'Góc tới nền ước tính'), `${number(result.angleDeg, 2)}°`], [say('Contact crossing time ≈', 'Thang thời gian tiếp xúc ≈'), `${number(result.shockSeconds, 5)} s`])
      if (result.groundSpeedKmS !== null) data.push([say('Estimated ground speed after drag', 'Tốc độ nền sau lực cản (ước tính)'), `${number(result.groundSpeedKmS, 3)} km/s`])
      if (result.transientCraterKm !== null) {
        data.push([say('Transient solid crater diameter ≈', 'Đường kính hố tạm thời ≈'), `${number(result.transientCraterKm, 2)} km`])
        data.push([say('Excavation time scale ≈', 'Thang thời gian đào hố ≈'), `${number(result.formationSeconds, 1)} s`])
        const enlargement = display.craterScale ?? 1
        data.push([say('Crater display enlargement', 'Phóng đại hình hố'), `×${number(enlargement, 1)}`])
      }
      rows(element('impact-outcome'), data)
      element('impact-assumptions').textContent = result.atmosphere
        ? `${say('Assumptions: curved 2D trajectory, exponential atmosphere; Cd=2, CH=0.03; heat of ablation', 'Giả định: quỹ đạo cong 2D, khí quyển hàm mũ; Cd=2, CH=0,03; năng lượng mất vật liệu')} ${scientific(result.entry.heatOfAblationJkg)} J/kg; ${say('strength ≈', 'độ bền ≈')} ${scientific(result.assumedStrengthPa)} Pa. ${say('Variable mass and pancake spreading; these material coefficients are assumptions.', 'Khối lượng thay đổi và đám mảnh vỡ dàn ngang; các hệ số vật liệu là giả định.')} ${result.family === 'rocky' ? '' : say('Giant-atmosphere extrapolation, 1-bar reference; not validated against a specific impact.', 'Ngoại suy vào khí quyển khổng lồ, mốc 1 bar; chưa hiệu chuẩn theo một vụ va chạm cụ thể.')}`
        : say('Vacuum approach; no atmospheric ablation. Ground coupling uses an estimated projectile-crossing time.', 'Tiếp cận trong chân không; không có mất vật liệu do khí quyển. Truyền năng lượng tại nền dùng thang thời gian xuyên qua vật thể ước tính.')
      if (result.transientCraterKm !== null) element('impact-assumptions').textContent += ` ${say('Assumed target material density:', 'Giả định mật độ vật liệu nền:')} ${number(result.assumedTargetDensityKgM3)} kg/m³. ${say('Gravity-dominated, local hypervelocity scaling; final collapse is not calculated.', 'Công thức cho hố cục bộ siêu tốc, do hấp dẫn chi phối; chưa tính sụp hố cuối cùng.')}`

    },
  }
}
