// Eclipse geometry from the atlas ephemeris (same maths as the C++ port): node unreal/tests/eclipse_check.ts
// Solar eclipse 2026-08-12 (greatest ~17:46 UTC): Sun–Moon separation seen from Earth's centre should dip near its minimum.
// Lunar eclipse 2026-03-03 (greatest ~11:33 UTC): the Moon's distance from the anti-Sun point, vs the umbra's radius.
import { PLANET_EL, planetPos, moonGeo, toJD } from '../../src/astro.ts'

const AU = 149597870.7
const sep = (a: number[], b: number[]) => {
  const d = (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)
  return (Math.acos(Math.min(1, Math.max(-1, d))) * 180) / Math.PI
}
const scan = (iso: string, minutes: number, f: (jd: number) => number) => {
  let best = [1e9, 0]
  const t0 = Date.parse(iso)
  for (let m = -minutes; m <= minutes; m++) {
    const v = f(toJD(t0 + m * 60000))
    if (v < best[0]) best = [v, m]
  }
  return best
}
const sunGeo = (jd: number) => planetPos(PLANET_EL.earth, jd).map((v) => -v * AU)

const [s, sm] = scan('2026-08-12T17:46:00Z', 180, (jd) => sep(sunGeo(jd), moonGeo(jd)))
console.log(`solar 2026-08-12: min Sun–Moon separation ${s.toFixed(3)}° at ${sm >= 0 ? '+' : ''}${sm} min from 17:46 UTC (Sun ≈ 0.53°, Moon ≈ 0.55° wide)`)
const [l, lm] = scan('2026-03-03T11:33:00Z', 180, (jd) => sep(sunGeo(jd).map((v) => -v), moonGeo(jd)))
console.log(`lunar 2026-03-03: min Moon–antisun separation ${l.toFixed(3)}° at ${lm >= 0 ? '+' : ''}${lm} min from 11:33 UTC (umbra radius ≈ 0.7°)`)
