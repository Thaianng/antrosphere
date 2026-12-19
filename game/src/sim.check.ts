// node game/src/sim.check.ts — physics and balance checks
import { Flight, design, type Build, type StageBuild } from './sim.ts'
import { air, MU, RE, V_ROT, type FuelId } from './data.ts'
const Q = (v: number) => ({ bp: v, eth: v, ker: v, hyd: v }), T = { bp: true, eth: true, ker: true, hyd: true }
const S = (f: FuelId, p: number, n: number): StageBuild => ({ fuel: f, prop: p, engines: n })
let bad = 0; const ok = (n: string, c: boolean, v: unknown = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, v) }
const near = (a: number, b: number, e: number) => Math.abs(a / b - 1) < e
ok('air 0 km', near(air(0).rho, 1.225, 0.002), air(0).rho); ok('air 5.5 km', near(air(5500).rho, 0.6975, 0.01), air(5500).rho); ok('air 30 km', near(air(30000).rho, 0.01841, 0.01), air(30000).rho); ok('air 80 km', near(air(80000).p, 1.052, 0.02), air(80000).p)
const fly = (st: StageBuild[], kind: 'up' | 'orbit', pay: number, q = 1) => { const b: Build = { stages: st, payload: pay, q: Q(q), tested: T }; const f = new Flight(b, kind, [{ t: 0, k: 'auto', v: 1 }]); f.run(kind === 'up' ? 900 : 1500); return f }
const show = (n: string, f: Flight) => console.log(n.padEnd(34), `${(f.r.mass / 1000).toFixed(1)} t`, `dv ${(f.r.dv / 1000).toFixed(2)}`, `twr ${f.r.stages.map(s => s.twr.toFixed(1)).join('/')}`, `maxH ${(f.maxH / 1000).toFixed(0)} km`, `maxQ ${(f.maxQ / 1000).toFixed(0)} kPa`, `peri ${(f.elements().peri / 1000).toFixed(0)} apo ${(f.elements().apo / 1000).toFixed(0)}`, `len ${f.r.len.toFixed(0)}×${f.r.d.toFixed(1)}`, f.events.map(e => e.k + (e.i ? e.i : '')).join(' '))
console.log('--- mission 1')
const m1: [string, StageBuild[], number?][] = [['bp 1×2t', [S('bp', 2, 1)]], ['bp 1×20t', [S('bp', 20, 6)]], ['bp 3: 24/5/1', [S('bp', 24, 8), S('bp', 5, 5), S('bp', 1, 2)]], ['bp 3 q.85', [S('bp', 24, 8), S('bp', 5, 5), S('bp', 1, 2)], 0.85], ['eth 4t', [S('eth', 4, 1)]], ['eth 8t', [S('eth', 8, 1)]], ['eth 8t q.85', [S('eth', 8, 1)], 0.85], ['eth 25t 1 eng (too heavy)', [S('eth', 30, 1)]]]
for (const [n, st, q] of m1) show(n, fly(st, 'up', 50, q))
console.log('--- mission 2')
const m2: [string, StageBuild[], number?][] = [['ker 60/9', [S('ker', 60, 1), S('ker', 9, 1)]], ['ker 100/12', [S('ker', 100, 2), S('ker', 12, 2)]], ['ker 60/9 q.9', [S('ker', 60, 1), S('ker', 9, 1)], 0.9], ['ker 40/8', [S('ker', 40, 1), S('ker', 8, 1)]], ['ker60/hyd5', [S('ker', 55, 1), S('hyd', 6, 1)]], ['hyd 40/5', [S('hyd', 40, 1), S('hyd', 5, 1)]], ['eth 150/24/3', [S('eth', 150, 9), S('eth', 24, 6), S('eth', 3, 1)]], ['eth 60/10', [S('eth', 60, 4), S('eth', 10, 3)]], ['ker 1 stage 80', [S('ker', 80, 2)]], ['hyd 1 stage 80', [S('hyd', 80, 2)]], ['ker 90/20/2', [S('ker', 90, 2), S('ker', 20, 3), S('ker', 2, 1)]]]
for (const [n, st, q] of m2) show(n, fly(st, 'orbit', 90, q))
{ const f = new Flight({ stages: [S('ker', 60, 1), S('ker', 9, 1)], payload: 90, q: Q(1), tested: T }, 'orbit', [{ t: 0, k: 'auto', v: 1 }]); f.run(900); const e0 = f.elements(); f.run(6300); const e1 = f.elements(); ok('orbit energy kept over one lap', near(e0.a, e1.a, 2e-4), [e0.a, e1.a]) }
{ const f = new Flight({ stages: [S('eth', 8, 1)], payload: 50, q: Q(1), tested: { ...T, eth: false } }, 'up'); f.run(60); ok('untested engine explodes', f.has('boom')) }
{ const f = new Flight({ stages: [S('eth', 8, 1)], payload: 50, q: Q(1), tested: T }, 'up', [{ t: 30, k: 'pitch', v: 80 }]); f.run(400); ok('hard turn at high q breaks', f.has('break')) }
{ const f = fly([S('ker', 60, 1), S('ker', 9, 1)], 'orbit', 90), s = f.at(1.5), u = f.at(6); ok('stands still on the pad', Math.abs(s.phi * 6371000) < 0.01, s.phi * 6371000); ok('leaves straight up', Math.abs(u.phi * 6371000) < 1, u.phi * 6371000) }
{ const run = () => { const f = fly([S('ker', 60, 1), S('ker', 9, 1)], 'orbit', 90); return JSON.stringify(f.samples[4000]) }; ok('deterministic', run() === run()) }
ok('circular speed 200 km', near(Math.sqrt(MU / (RE + 200e3)), 7788, 0.001)); ok('rotation', near(V_ROT, 456, 0.01), V_ROT)
console.log(bad ? `${bad} FAILED` : 'all ok'); process.exitCode = bad ? 1 : 0
