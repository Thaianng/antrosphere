// Run: npm run check — sanity checks against known sky events.
import assert from 'node:assert'
import { Vector3 } from 'three'
import { fromJD } from './astro.ts'
import { PLANET_EL, planetPos, moonGeo, toJD, iauQuat, eclToScene, OBLIQ, DEG, AU, sunGalacticVelocityEq } from './astro.ts'
import { ECLIPSES } from './events.ts'
import { viNum } from './i18n.ts'
import { sunState, futureRate, sliderToFuture, futureToSlider } from './sunfuture.ts'
import { makeTDE } from './tde.ts'
import { tonight } from './tonight.ts'
import { chart, aspects } from './natal.ts'
import { cookieDomain, safeReturn, idClaims, cleanBirthday, cleanStarMap, cleanReading } from '../worker/index.ts'
import { facts, chartPayload, birthChart } from './reading.ts'
import { birthSky } from './birth.ts'
import { toLunar, jdFromDate, dayName, yearName, termsBetween } from './lunar.ts'
import { APOPHIS_2029, flybyGeo, kepler, tableAt } from './flyby.ts'
import { gw150914, binary } from './gw.ts'
import { twoline2satrec } from 'satellite.js'
import { findPasses } from './passes.ts'
import { calendarMoment, calendarMotion, moonAt } from './calendar-machine.ts'

const ang = (a: number[], b: number[]) => new Vector3(...a).angleTo(new Vector3(...b)) / DEG
const jd = (iso: string) => toJD(Date.parse(iso))

// Earth at J2000 epoch ≈ 0.9833 AU (near perihelion).
const e0 = planetPos(PLANET_EL.earth, 2451545)
assert(Math.abs(Math.hypot(...e0) - 0.9833) < 0.001, 'earth distance')

// Jupiter opposition 2026-01-10: Jupiter and Earth on the same side of the Sun.
let t = jd('2026-01-10T00:00Z')
assert(ang(planetPos(PLANET_EL.jupiter, t), planetPos(PLANET_EL.earth, t)) < 1.5, 'jupiter opposition')

// Total lunar eclipse 2026-03-03 11:34 UTC: Moon opposite the Sun, near the ecliptic.
t = jd('2026-03-03T11:34Z')
assert(ang(moonGeo(t), planetPos(PLANET_EL.earth, t)) < 0.8, 'lunar eclipse')

// Total solar eclipse 2026-08-12 17:46 UTC: Moon in front of the Sun.
t = jd('2026-08-12T17:46Z')
const sun = planetPos(PLANET_EL.earth, t).map((v) => -v)
assert(ang(moonGeo(t), sun) < 1.0, 'solar eclipse')
assert(moonAt(Date.parse('2026-08-12T17:46Z')).lit < 0.001, 'calendar instrument: dark Moon at solar eclipse')
assert(moonAt(Date.parse('2026-03-03T11:34Z')).lit > 0.999, 'calendar instrument: full Moon at lunar eclipse')
const tetMoment = calendarMotion(Date.parse('2026-02-16T17:00Z'))
assert.deepEqual(tetMoment.day, { y: 2026, m: 2, d: 17 }, 'instrument uses Vietnamese civil dates')
assert(tetMoment.lunar.day === 1 && tetMoment.lunar.month === 1, 'instrument crosses Tết at Vietnamese midnight')
assert.equal(calendarMoment({ y: 2026, m: 2, d: 17 }), Date.parse('2026-02-17T13:00Z'), 'selected date is viewed at 20:00 Vietnam')
assert.throws(() => calendarMoment({ y: 2026, m: 2, d: 29 }), RangeError, 'instrument rejects impossible dates')

// Earth pole in scene frame = (0, cos ε, -sin ε).
const pole = new Vector3(0, 1, 0).applyQuaternion(iauQuat(0, 90, 0))
assert(pole.distanceTo(eclToScene(0, Math.sin(OBLIQ), Math.cos(OBLIQ))) < 1e-9, 'earth pole')

// Sun moves ~245 km/s toward Cygnus (galactic l≈90°: RA ≈ 21.2 h, Dec ≈ +48°).
const [vx, vy, vz] = sunGalacticVelocityEq(), vs = Math.hypot(vx, vy, vz)
const raH = ((Math.atan2(vy, vx) * 12) / Math.PI + 24) % 24, decD = Math.asin(vz / vs) / DEG
assert(Math.abs(vs - 245.4) < 1 && Math.abs(raH - 21.1) < 0.5 && Math.abs(decD - 48) < 4, `galactic velocity ${vs} ${raH} ${decD}`)

// Moon accurate enough to put an eclipse on the right country: the 2027-08-02 shadow axis meets Earth near
// NASA's point of greatest eclipse (25.5°N 33.2°E).
{
  const t = jd('2027-08-02T10:07:50Z'), S = planetPos(PLANET_EL.earth, t).map((v) => -v * AU), M = moonGeo(t)
  const d = M.map((v, i) => v - S[i]), L = Math.hypot(...d), u = d.map((v) => v / L)
  const b = M.reduce((s, v, i) => s + v * u[i], 0), c = M.reduce((s, v) => s + v * v, 0) - 6371 ** 2
  const P = M.map((v, i) => v + u[i] * (-b - Math.sqrt(b * b - c)))
  const y = P[1] * Math.cos(OBLIQ) - P[2] * Math.sin(OBLIQ), z = P[1] * Math.sin(OBLIQ) + P[2] * Math.cos(OBLIQ)
  const gmst = (280.46061837 + 360.98564736629 * (t - 2451545)) % 360
  const lat = Math.atan2(z, Math.hypot(P[0], y)) / DEG, lon = ((Math.atan2(y, P[0]) / DEG - gmst + 540) % 360) - 180
  assert(Math.abs(lat - 25.5) < 1 && Math.abs(lon - 33.2) < 1.5, `eclipse shadow at ${lat} ${lon}`)
}

// Every listed eclipse really is one: Moon on the Sun (solar) or opposite it (lunar) at the listed time.
for (const [iso] of ECLIPSES.SOLAR) { const t = jd(iso); assert(ang(moonGeo(t), planetPos(PLANET_EL.earth, t).map((v) => -v)) < 1.6, `solar ${iso}`) }
for (const [iso] of ECLIPSES.LUNAR) { const t = jd(iso); assert(ang(moonGeo(t), planetPos(PLANET_EL.earth, t)) < 1.6, `lunar ${iso}`) }

// Vietnamese number style swaps separators between digits only.
for (const [a, b] of [['1.0032 AU', '1,0032 AU'], ['1,234.5 km', '1.234,5 km'], ['2030-01-01 07:00', '2030-01-01 07:00'], ['up to 1,000.', 'up to 1.000.']]) assert.equal(viNum(a), b)

// The Sun's future: today, red-giant tip (~1.2 AU, swallows Earth's orbit), white dwarf that remembers how big it got.
assert(Math.abs(sunState(0).R - 1) < 1e-9 && sunState(0).stage === 'Main sequence')
assert(sunState(7.597).R * 695700 > 1.0 * 1.496e8 && sunState(7.597).R * 695700 < 1.52 * 1.496e8, 'tip swallows Earth, spares Mars')
assert(futureRate(7.73, 5e7) === 5e6 && futureRate(7.73, -2e8) === -5e6 && futureRate(5, 5e7) === 5e7, 'short stages play slower')
assert(sunState(7.8).stage === 'White dwarf' && sunState(7.8).R < 0.02 && sunState(7.8).maxR === 256)
assert(sunState(3).L > 1.2 && sunState(3).L < 1.4, 'main-sequence brightening')
// cooling on from the track without a jump, visible glow gone after ~140 Gyr, ~10 K at 10^15 years
assert(Math.abs(sunState(7.8).T - sunState(7.8001).T) < 50 && sunState(17.7).T > 3000 && sunState(17.7).T < 4500, `WD at 10 Gyr ${sunState(17.7).T}`)
assert(sunState(120).stage === 'White dwarf' && sunState(160).stage === 'Black dwarf' && sunState(1e6).T > 5 && sunState(1e6).T < 20)
for (const yr of [0, 3e9, 7.7e9, 7.8e9, 1e11, 1e15]) assert(Math.abs(sliderToFuture(futureToSlider(yr)) - yr) <= yr * 1e-9 + 1, `slider ${yr}`)
assert(futureRate(100, 5e7) > 5e8, 'the long cooling plays faster')

// Tidal disruption: about half the star stays bound, and the first gas returns after weeks (PW potential: ~2 months).
// A lighter hole brings the gas back sooner (fallback time ∝ M^½).
const firstReturn = (mass?: number) => {
  const t = makeTDE(1500, 7, mass)
  while (t.s.released < 0) t.step(20)
  let d = 100
  while (t.s.firstReturn < 0 || t.s.tau - t.s.released < 6e5) { t.step(d); d = Math.min(d * 1.05, 5000) }
  assert(t.s.bound / t.N > 0.4 && t.s.bound / t.N < 0.65, `bound fraction ${t.s.bound / t.N}`)
  return ((t.s.firstReturn - t.s.released) * t.tauS) / 86400
}
{
  const days = firstReturn(), light = firstReturn(1e6)
  assert(days > 35 && days < 100, `first return ${days} d`)
  assert(light < days * 0.7 && light > days * 0.3, `1e6 M☉ returns in ${light} d vs ${days} d`)
}
// After the ~2 years the 3D view shows, the star is far from all swallowed: some is still falling back, a lot is leaving.
{
  const t = makeTDE(1500)
  while (t.s.released < 0) t.step(20)
  while (t.s.tau - t.s.released < 1.5e6) t.step((150 + 0.3 * (t.s.tau - t.s.released)) / 60)
  const b = t.budget()
  // scrubbing back: a snapshot brings the whole state back
  const k = t.snapshot(), x0 = t.pos[30]
  t.step(5000); t.restore(k)
  assert(t.pos[30] === x0 && t.s.tau === k.s.tau, 'snapshot restores the state')
  assert(b.swallowed > 0.25 && b.swallowed < 0.6 && b.back > 0.05 && b.away > 0.3, `2-year budget ${JSON.stringify(b)}`)
}

// Apophis, 13 April 2029: closest at 21:46 UTC, 38,000 km from Earth's centre (31,600 km up)
{
  let best = [Infinity, 0]
  for (let t = Date.UTC(2029, 3, 13, 20); t < Date.UTC(2029, 3, 13, 24); t += 10e3) {
    const g = flybyGeo(APOPHIS_2029, t)!
    const r = Math.hypot(g.p[0], g.p[1], g.p[2])
    if (r < best[0]) best = [r, t]
    assert(g.w === 1)
  }
  const min = (best[1] - Date.UTC(2029, 3, 13, 21, 46)) / 60e3
  assert(best[0] > 37900 && best[0] < 38100 && Math.abs(min) < 3, `Apophis ${best[0]} km at ${min} min`)
  assert(flybyGeo(APOPHIS_2029, Date.UTC(2029, 3, 9)) === null && flybyGeo(APOPHIS_2029, Date.UTC(2029, 3, 18)) === null)
}

// ISS passes over Hanoi, from a fixed TLE: one every orbit or two, each a few minutes, rise < peak < set
{
  const rec = twoline2satrec('1 25544U 98067A   26265.85181744  .00007689  00000+0  14639-3 0  9994', '2 25544  51.6316 176.7315 0004733 169.8211 190.2874 15.49234213586890')
  const ps = findPasses(rec, 21.03, 105.85, Date.parse('2026-09-25T00:00:00Z'), 5)
  assert(ps.length > 15 && ps.length < 40, `${ps.length} passes`)
  for (const p of ps) assert(p.rise <= p.max && p.max <= p.set && p.set - p.rise < 15 * 60e3 && p.maxEl <= 90, 'pass shape')
  assert(ps.some((p) => p.maxEl > 50), 'some high passes')
  assert(ps.some((p) => p.visible), 'at least one visible pass in 5 days')
}

console.log('astro checks ok')

// GW150914: ~0.2 s from 35 Hz to merger; ~1,000 km apart at 30 Hz; the horizons touch at a few hundred Hz
{
  const g = gw150914()
  const from35 = g.tMerge - (g.t0 - binary(36, 29, 62, 35, 251, 0.004).t0)
  assert(from35 > 0.12 && from35 < 0.25, `35 Hz → merger ${from35} s`)
  assert(g.at(0).sep > 800 && g.at(0).sep < 1300, `sep at 30 Hz ${g.at(0).sep}`)
  const m = g.at(g.tMerge - 1e-4)
  assert(m.f > 250 && m.f < 450 && Math.abs(m.sep - g.rs1 - g.rs2) < 20 && g.at(g.tMerge).merged, `merger at ${m.f} Hz`)
}

// Probe tables: two-body propagation keeps a circular orbit on its circle and brings it round in one period.
{
  const mu = 398600.4, r = 7000, v = Math.sqrt(mu / r), P = 2 * Math.PI * Math.sqrt(r ** 3 / mu)
  const q = kepler([r, 0, 0], [0, v, 0], P / 4, mu)
  assert(Math.abs(q[0]) < 1e-3 && Math.abs(q[1] - r) < 1e-3, 'kepler quarter orbit')
  const h = kepler([r, 0, 0], [0, 1.5 * Math.sqrt(2 * mu / r), 0], 3600, mu), hb = kepler(h, [0, 0, 0], 0, mu) // hyperbolic: moves outward, dt 0 is identity
  assert(Math.hypot(...h) > r * 5 && Math.hypot(...hb) === Math.hypot(...h), 'kepler hyperbola')
  const nh = kepler([13685, 0, 0], [0, 14, 0], 300, 869.6) // New Horizons past Pluto: nearly a straight line
  assert(Math.abs(Math.hypot(...nh) - Math.hypot(13685, 4200)) < 50, 'kepler fast hyperbola')
  const th = (2 * Math.PI * 3600) / P
  const s = { t0: 0, step: 3600e3, rows: [[r, 0, 0, 0, v, 0], [r * Math.cos(th), r * Math.sin(th), 0, -v * Math.sin(th), v * Math.cos(th), 0]] }
  assert(Math.abs(Math.hypot(...tableAt(s, mu, 1800e3)!) - r) < 1, 'table stays on the orbit between rows')
}

// Tonight: sunset/sunrise to a few minutes (timeanddate.com), midnight sun, and a full Moon up all night
{
  const near = (ms: number, iso: string, min = 4) => Math.abs(ms - Date.parse(iso)) < min * 60e3
  const ha = tonight(21.0285, 105.8542, Date.parse('2026-06-21T05:00Z')) // Hanoi, solstice: 18:42 → 05:13 local
  assert(ha.night && near(ha.night[0], '2026-06-21T11:42Z') && near(ha.night[1], '2026-06-21T22:13Z'), 'Hanoi sunset/sunrise ' + ha.night?.map((t) => new Date(t).toISOString()))
  const lo = tonight(51.5074, -0.1278, Date.parse('2026-03-20T12:00Z')) // London, equinox: 18:14 → 06:00 GMT
  assert(lo.night && near(lo.night[0], '2026-03-20T18:14Z') && near(lo.night[1], '2026-03-21T06:00Z'), 'London sunset/sunrise ' + lo.night?.map((t) => new Date(t).toISOString()))
  assert(tonight(69.65, 18.96, Date.parse('2026-06-21T12:00Z')).night === null, 'midnight sun in Tromsø')
  const fm = tonight(21.0285, 105.8542, Date.parse('2026-03-03T06:00Z')) // full Moon (the eclipse night)
  assert(fm.moon && fm.moon.lit > 0.97 && fm.moon.to - fm.moon.from > 9 * 3600e3, 'full Moon all night')
  assert(fm.planets.every((p) => p.alt > 5 && p.mag < 3), 'planets above 5°, bright')
}

// Vietnamese lunar calendar: Tết, a leap month, Mid-Autumn, can chi of a known day and year, and the equinox as a solar term
{
  const eq = (a: object, b: object, m: string) => assert.deepEqual(a, b, m)
  const l = (d: number, m: number, y: number) => { const x = toLunar(d, m, y); return [x.day, x.month, x.year, x.leap] }
  eq(l(29, 1, 2025), [1, 1, 2025, false], 'Tết 2025'); eq(l(17, 2, 2026), [1, 1, 2026, false], 'Tết 2026'); eq(l(6, 2, 2027), [1, 1, 2027, false], 'Tết 2027')
  eq(l(16, 2, 2026), [29, 12, 2025, false], 'New Year’s Eve 2026 (a 29-day month 12)')
  eq(l(25, 7, 2025), [1, 6, 2025, true], 'leap month 6 of 2025')
  eq(l(25, 9, 2026), [15, 8, 2026, false], 'Mid-Autumn 2026')
  assert(dayName(jdFromDate(1, 1, 2000)) === 'Mậu Ngọ' && yearName(2026) === 'Bính Ngọ' && yearName(1990) === 'Canh Ngọ', 'can chi')
  const xp = termsBetween(toJD(Date.parse('2026-03-15')), toJD(Date.parse('2026-03-25')))
  assert(xp.length === 1 && xp[0][0] === 0 && Math.abs(fromJD(xp[0][1]) - Date.parse('2026-03-20T14:46Z')) < 30 * 60e3, 'Xuân phân 2026 ' + new Date(fromJD(xp[0]?.[1])).toISOString())
}

// Birth sky: the sign vs the constellation the Sun was really in (precession has slid them ~1 sign apart; Ophiuchus is 13th)
{
  const sun = (iso: string) => { const s = birthSky(Date.parse(iso))[0]; return [s.sign[0], s.constellation[0]] }
  assert.deepEqual(sun('2000-01-01T12:00Z'), ['Capricorn', 'Sagittarius'], 'J2000 Sun')
  assert.deepEqual(sun('1990-03-01T12:00Z'), ['Pisces', 'Aquarius'], 'early March')
  assert.deepEqual(sun('2026-12-05T12:00Z'), ['Sagittarius', 'Ophiuchus'], 'Ophiuchus in December')
  assert.deepEqual(sun('2026-06-25T12:00Z'), ['Cancer', 'Gemini'], 'late June')
}

// Worker: which hosts share the sign-in cookie, where people may be sent back to, and which Google id_tokens we accept
{
  assert(cookieDomain('calendar.example.com') === 'example.com' && cookieDomain('lich.example.com') === 'example.com' && cookieDomain('example.com') === 'example.com' && cookieDomain('antrosphere.x.workers.dev') === '' && cookieDomain('localhost') === '', 'cookie domain')
  const self = new URL('https://example.com/api/auth/login')
  assert(safeReturn('https://calendar.example.com/a', self) === 'https://calendar.example.com/a' && safeReturn('https://evil.com/', self) === 'https://example.com/' && safeReturn('https://example.com.evil.com/', self) === 'https://example.com/', 'return URL')
  const tok = (c: object) => 'x.' + Buffer.from(JSON.stringify(c)).toString('base64url') + '.y'
  const good = { sub: '1', aud: 'cid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 60, email: 'a@b.c', email_verified: true }
  assert(idClaims(tok(good), 'cid') && !idClaims(tok({ ...good, aud: 'other' }), 'cid') && !idClaims(tok({ ...good, email_verified: false }), 'cid') && !idClaims(tok({ ...good, exp: 1 }), 'cid') && !idClaims('junk', 'cid'), 'id_token claims')
}
{
  assert(cleanBirthday({ name: ' Mẹ ', date: '1965-03-08', time: '06:30' })?.name === 'Mẹ' && cleanBirthday({ name: 'A', date: '1990-01-01' })?.time === null, 'birthday ok')
  assert(cleanBirthday({ name: 'A', date: '1990-01-01' })?.self === false && cleanBirthday({ name: 'A', date: '1990-01-01', gender: 'female', self: true })?.gender === 'female'
    && !cleanBirthday({ name: 'A', date: '1990-01-01', gender: 'x' }) && !cleanBirthday({ name: 'A', date: '1990-01-01', self: 1 }), 'profile fields')
  assert(cleanBirthday({ name: 'A', date: '1990-01-01', place: 'Hanoi', lat: 21.03, lon: 105.85 })?.lat === 21.03 && cleanBirthday({ name: 'A', date: '1990-01-01', place: '' })?.place === null, 'birthplace ok')
  assert(!cleanBirthday({ name: 'A', date: '1990-01-01', place: 'Hanoi' }) && !cleanBirthday({ name: 'A', date: '1990-01-01', place: 'X', lat: 91, lon: 0 }) && !cleanBirthday({ name: 'A', date: '1990-01-01', place: 'X', lat: NaN, lon: 0 }), 'birthplace rejects')
  assert(!cleanBirthday({ name: 'A', date: '2026-02-30' }) && !cleanBirthday({ name: '', date: '1990-01-01' }) && !cleanBirthday({ name: 'A', date: '1990-01-01', time: '25:00' }) && !cleanBirthday({ name: 'x'.repeat(61), date: '1990-01-01' }) && !cleanBirthday(null), 'birthday rejects')
}
{
  const m = { title: ' Our night ', date: '2020-02-14', time: '21:30', tz: 420, place: 'Hanoi', lat: 21.03, lon: 105.85, theme: 'navy', names: true }
  assert(cleanStarMap(m)?.title === 'Our night' && cleanStarMap({ ...m, title: undefined, place: undefined })?.place === '', 'star map ok')
  assert(!cleanStarMap({ ...m, time: '' }) && !cleanStarMap({ ...m, date: '2021-02-29' }) && !cleanStarMap({ ...m, lat: 91 }) && !cleanStarMap({ ...m, tz: 7.5 }) && !cleanStarMap({ ...m, theme: 'x' }) && !cleanStarMap({ ...m, names: 'yes' }) && !cleanStarMap({ ...m, title: 'x'.repeat(81) }) && !cleanStarMap(null), 'star map rejects')
  const nc = chart(Date.UTC(2004, 11, 28, 14, 9), 20.42, 106.17), f = facts(chartPayload(nc, 'vi'))
  for (const t of ['Cung Mọc: 28° Sư Tử', 'Chủ tinh lá số: Mặt Trời (chủ cung Sư Tử), ở Ma Kết, nhà 5', '- Mặt Trời: 7° Ma Kết, nhà 5', '- Sao Thổ: 25° Cự Giải, nhà 11, nghịch hành, ở cung đối diện', '- Sao Mộc: 16° Thiên Bình, nhà 2\n', '- Nhà 10: Kim Ngưu; chủ nhà Sao Kim ở nhà 4', 'Lửa 4 (Sao Thủy, Sao Kim, Sao Hỏa, Diêm Vương)', '4 hành tinh ở Nhân Mã (Sao Thủy nhà 4, Sao Kim nhà 4', '4 hành tinh ở nhà 4 (Sao Thủy Nhân Mã', '- Sao Thủy hợp Sao Kim (0.1°, chặt)', 'nhà Placidus'])
    assert(f.includes(t), `AI facts: ${t}`)
  assert(facts(chartPayload(chart(Date.UTC(1995, 7, 8, 8, 8), 69.65, 18.96), 'en')).includes('equal houses'), 'AI facts: polar')
  const rq = { lang: 'vi', name: 'Thư', date: '2004-12-28', time: '21:09', tz: 420, place: 'Nam Định', lat: 20.42, lon: 106.17 }, rc = cleanReading(rq)
  assert(rc && !('kind' in rc.birth) && facts(chartPayload(birthChart(rc.birth), rc.lang)) === f, 'AI reading request → the same chart')
  assert(!cleanReading({ ...rq, lang: 'fr' }) && !cleanReading({ ...rq, time: '' }) && !cleanReading({ ...rq, tz: 7 * 60 + 0.5 }) && !cleanReading({ ...rq, tz: 900 }) && !cleanReading({ ...rq, place: '' }) && !cleanReading({ ...rq, lat: 95 }) && !cleanReading({ ...rq, name: '' }) && !cleanReading(null), 'AI reading request rejects')
}

// Birth charts against astro.com (Placidus, true node): a chart for Nam Định, 28 Dec 2004 21:09 (UTC+7), and the planets at 26 Sep 2026 05:52 UT
{
  const Z = ['Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir', 'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis'], at = (s: string) => { const [d, z, m] = s.split(' '); return Z.indexOf(z) * 30 + +d + +m / 60 }
  const off = (a: number, b: string) => Math.abs(((a - at(b) + 540) % 360) - 180) * 60 // arcminutes
  const c = chart(Date.UTC(2004, 11, 28, 14, 9), 20 + 25 / 60, 106 + 10 / 60)
  const want = ['7 Cap 11.5', '28 Can 28.5', '14 Sag 53.4', '14 Sag 50', '2 Sag 0.2', '16 Lib 56.9', '25 Can 11.6', '3 Pis 46.9', '13 Aqu 44.2', '22 Sag 36', '29 Ari 30', '25 Cap 15.1']
  c.bodies.forEach((b, i) => assert(off(b.lon, want[i]) < (b.id === 'node' ? 12 : 2), `natal ${b.id} ${off(b.lon, want[i]).toFixed(1)}'`))
  assert(c.bodies.find((b) => b.id === 'saturn')!.retro && !c.bodies.find((b) => b.id === 'jupiter')!.retro, 'saturn retrograde')
  const cusps = ['28 Leo 13', '25 Vir 52', '26 Lib 26', '28 Sco 3', '28 Sag 59', '28 Cap 57', '28 Aqu 13', '25 Pis 52', '26 Ari 26', '28 Tau 3', '28 Gem 59', '28 Can 57']
  c.cusps.forEach((l, i) => assert(off(l, cusps[i]) < 2, `house ${i + 1} ${off(l, cusps[i]).toFixed(1)}'`))
  const now = chart(Date.UTC(2026, 8, 26, 5, 52), 21, 105.8)
  const want2 = ['3 Lib 10.4', '27 Pis 28.2', '24 Lib 9.5', '7 Sco 34', '28 Can 53.7', '18 Leo 43.5', '11 Ari 56.9', '5 Gem 35.8', '2 Ari 59.6', '3 Aqu 9.6', '29 Aqu 33.2', '29 Ari 41.2']
  now.bodies.forEach((b, i) => assert(off(b.lon, want2[i]) < (b.id === 'node' ? 12 : 2), `now ${b.id} ${off(b.lon, want2[i]).toFixed(1)}'`))
  assert(['saturn', 'uranus', 'neptune', 'pluto', 'chiron'].every((id) => now.bodies.find((b) => b.id === id)!.retro) && !now.bodies.find((b) => b.id === 'mars')!.retro, 'retrogrades 2026')
}
