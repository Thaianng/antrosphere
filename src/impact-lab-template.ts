import { DEFAULT_IMPACT } from './impact-physics'
import { ORBITAL_SOURCE } from './body-physics'
import { ABLATION_SOURCE } from './impact-entry'
import { IMPACT_MODEL_SOURCE } from './impact-outcome'

export function impactLabTemplate(say: (en: string, vi: string) => string): string {
  return `<details id="impact-lab-panel" open>
    <summary><span class="impact-panel-title">${say('Impact laboratory', 'Phòng thí nghiệm')}<small id="impact-scenario-label"></small></span><span class="impact-panel-chevron" aria-hidden="true">⌃</span></summary>
    <div class="impact-tabs" role="tablist" aria-label="${say('Experiment panels', 'Bảng thí nghiệm')}">
      <button id="impact-setup-tab" type="button" role="tab" aria-selected="true" aria-controls="impact-setup">${say('Setup', 'Thiết lập')}</button>
      <button id="impact-results-tab" type="button" role="tab" aria-selected="false" aria-controls="impact-result-panel" tabindex="-1">${say('Results', 'Kết quả dự tính')}</button>
    </div>
    <form id="impact-lab-form">
      <div class="impact-form-body">
        <section id="impact-setup" role="tabpanel" aria-labelledby="impact-setup-tab">
          <fieldset class="impact-step"><legend><b>01</b> ${say('Choose a target', 'Chọn đích')}</legend>
            <label class="cinematic-sr" for="impact-target">${say('Target', 'Thiên thể đích')}</label><select id="impact-target"></select>
            <p id="impact-site-state" class="impact-help" role="status"></p>
            <p class="impact-help">${say('Tap the planet to place the impact. Drag to orbit.', 'Bấm hành tinh để đặt điểm rơi. Kéo để xoay góc nhìn.')}</p>
            <details id="impact-site-options" class="impact-disclosure"><summary>${say('Impact site & direction', 'Điểm rơi & hướng bay')} <output id="impact-site-label"></output></summary>
              <div class="impact-input-grid">
                <label for="impact-latitude">${say('Latitude (° north)', 'Vĩ độ (° bắc)')}<input id="impact-latitude" type="number" min="-90" max="90" step="any" value="${DEFAULT_IMPACT.latitudeDeg}" required /></label>
                <label for="impact-longitude">${say('Longitude (° east)', 'Kinh độ (° đông)')}<input id="impact-longitude" type="number" min="-180" max="180" step="any" value="${DEFAULT_IMPACT.longitudeDeg}" required /></label>
              </div>
              <label for="impact-azimuth">${say('Approach azimuth', 'Phương tiếp cận')} <output id="impact-azimuth-label">0°</output><input id="impact-azimuth" type="range" min="-180" max="180" value="0" /></label>
            </details>
          </fieldset>
          <fieldset class="impact-step"><legend><b>02</b> ${say('Choose an object', 'Chọn vật thể')}</legend>
            <label class="cinematic-sr" for="impact-projectile">${say('Object to launch', 'Vật thể để thử va chạm')}</label>
            <select id="impact-projectile" aria-describedby="impact-projectile-note"><option value="custom">${say('Custom object', 'Vật thể tùy chỉnh')}</option></select>
            <details id="impact-material-options" class="impact-disclosure" open><summary>${say('Mass & material', 'Khối lượng & vật liệu')}</summary>
              <label for="impact-kind">${say('Material', 'Vật liệu')}</label><select id="impact-kind"><option value="comet">${say('Comet · porous ice and dust', 'Sao chổi · băng xốp và bụi')}</option><option value="rock">${say('Rocky asteroid', 'Tiểu hành tinh đá')}</option><option value="iron">${say('Iron asteroid', 'Tiểu hành tinh sắt')}</option></select>
              <div class="impact-input-grid"><label for="impact-mass">${say('Mass (kg)', 'Khối lượng (kg)')}<input id="impact-mass" type="number" min="1000" step="any" value="1e13" required /></label>
                <label for="impact-density">${say('Density (kg/m³)', 'Mật độ (kg/m³)')}<input id="impact-density" type="number" min="100" max="10000" step="any" value="533" required /></label></div>
            </details>
            <details class="impact-disclosure impact-reference"><summary>${say('Object reference & assumptions', 'Thông tin vật thể & nguồn')}</summary><p id="impact-projectile-note" class="impact-help"></p><a id="impact-projectile-source" target="_blank" rel="noopener" hidden>${say('Object source ↗', 'Nguồn vật thể ↗')}</a></details>
          </fieldset>
          <fieldset class="impact-step"><legend><b>03</b> ${say('Set the approach', 'Đặt đường bay')}</legend>
            <label for="impact-speed">${say('Distant approach speed v∞ (km/s)', 'Tốc độ từ xa v∞ (km/s)')}<input id="impact-speed" type="number" min="0.1" max="120" step="any" value="20" required /></label>
            <p class="impact-help">${say('Relative to the target; gravity increases arrival speed.', 'So với thiên thể đích; hấp dẫn làm tăng tốc độ lúc đến.')}</p>
            <label for="impact-angle">${say('Angle above the surface', 'Góc so với bề mặt')} <output id="impact-angle-label">45°</output><input id="impact-angle" type="range" min="5" max="90" value="45" /></label>
            <div class="impact-range-labels"><span>${say('5° · grazing', '5° · sượt')}</span><span>${say('90° · vertical', '90° · đâm thẳng')}</span></div>
          </fieldset>
        </section>
        <section id="impact-result-panel" role="tabpanel" aria-labelledby="impact-results-tab" hidden>
          <p class="impact-result-eyebrow">${say('ESTIMATE FOR THIS EXPERIMENT', 'DỰ TÍNH CHO LẦN THỬ NÀY')}</p>
          <p id="impact-regime" role="status"></p>
          <dl id="impact-key-results" class="impact-metrics"></dl>
          <h3>${say('Expected aftermath', 'Hậu quả dự tính')}</h3><dl id="impact-outcome" class="impact-data"></dl>
          <details class="impact-disclosure"><summary>${say('Encounter details', 'Thông số lần thử')}</summary><dl id="impact-results" class="impact-data"></dl></details>
          <details class="impact-disclosure"><summary>${say('Target · NASA/JPL', 'Thiên thể đích · NASA/JPL')}</summary><dl id="impact-target-facts" class="impact-data"></dl><a id="impact-target-source" target="_blank" rel="noopener">NASA/JPL ↗</a></details>
          <details class="impact-disclosure"><summary>${say('Scale, model & sources', 'Tỉ lệ, mô hình & nguồn dữ liệu')}</summary>
            <p id="impact-scale" class="impact-help"></p><p id="impact-assumptions" class="impact-help"></p>
            <p class="impact-help">${say('Coupled gravity, drag, mass loss and spreading; finite contact and empirical crater scaling. Fragment shapes, luminosity and plume structure remain illustrations. Shock hydrodynamics, material phase changes, final crater collapse, tsunami and global disruption are not solved.', 'Tính liên tục trọng lực, lực cản, mất khối lượng và dàn ngang; tiếp xúc hữu hạn và hố theo công thức thực nghiệm. Hình mảnh vỡ, độ sáng và cấu trúc luồng phụt vẫn là minh họa. Chưa giải động lực học sóng xung kích, chuyển pha vật liệu, sụp hố cuối cùng, sóng thần hay phá hủy toàn cầu.')}</p>
            <nav class="impact-sources"><a href="${IMPACT_MODEL_SOURCE}" target="_blank" rel="noopener">Collins et al. (2005) ↗</a><a href="${ABLATION_SOURCE}" target="_blank" rel="noopener">NASA · ablation ↗</a><a href="${ORBITAL_SOURCE}" target="_blank" rel="noopener">NASA fact sheets ↗</a></nav>
          </details>
        </section>
      </div>
      <footer class="impact-action-bar"><p id="impact-validation" role="alert" hidden></p>
        <button id="impact-launch" type="submit"><svg aria-hidden="true"><use href="#i-play"/></svg>${say('Run experiment', 'Chạy mô phỏng')}</button>
        <p>${say('Physical units · reduced-order simulation', 'Đơn vị thực · mô hình vật lý xấp xỉ')}</p>
      </footer>
    </form>
  </details>`
}
