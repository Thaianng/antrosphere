import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadCatalog, lookup, validateIdentities, checkCatalog } from './content-catalog.ts'

const fixture = [{ id: 'EP-001', kind: 'episode', aliases: ['M01-A1'] }]
assert.equal(lookup(fixture, ' m01-a1 ')?.id, 'EP-001')
assert.equal(lookup(fixture, 'ep-001')?.id, 'EP-001')
assert.equal(lookup(fixture, 'SS-999'), undefined)
assert.throws(() => validateIdentities([...fixture, { id: 'EP-002', kind: 'episode', aliases: ['m01-a1'] }]), /duplicate/i)
assert.throws(() => validateIdentities([...fixture, { id: 'EP-002', kind: 'episode', aliases: ['ep-001'] }]), /duplicate/i)
assert.throws(() => validateIdentities([{ id: 'M03-A1', kind: 'episode', aliases: [] }]), /canonical/i)
assert.throws(() => validateIdentities([{ id: 'EP-000', kind: 'episode', aliases: [] }]), /canonical/i)
assert.throws(() => validateIdentities([{ id: 'EP-001', kind: 'idea', aliases: [] }]), /kind/i)

const catalog = loadCatalog()
assert.equal(lookup(catalog.records, 'EP-017')?.project, 'videos/MAT-TROI/EP-017')
assert.equal(lookup(catalog.records, 'LF-003')?.project, 'videos/SAO-THUY/LF-003')
assert.equal(lookup(catalog.records, 'EP-025')?.topic, 'MAT-TRANG')
assert.equal(lookup(catalog.records, 'EP-026')?.topic, 'TRAI-DAT')
assert.equal(lookup(catalog.records, 'EP-023')?.topic, 'VIONA')
assert.equal(lookup(catalog.records, 'M03-A1')?.id, 'EP-017')
assert.equal(lookup(catalog.records, 'SS-009')?.id, 'EP-018')
assert.equal(lookup(catalog.records, 'M03-A2')?.kind, 'idea')
assert.notEqual(lookup(catalog.records, 'M03-A2')?.id, 'EP-018', 'Do not reuse the existing blue/red-star idea for the Sun-color episode')
assert.equal(lookup(catalog.records, 'REP-002')?.id, 'REP-002')
assert.equal(lookup(catalog.records, 'LF-001')?.id, 'LF-001')
assert.ok(catalog.records.filter(r => r.kind === 'episode').length >= 18, 'Retain the migrated episodes while allowing new EP allocations')
const report = checkCatalog(catalog)
if (!existsSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', lookup(catalog.records, 'EP-019')!.video!))) {
  assert.ok(report.inProgressMedia.includes('EP-019'), 'A newly commissioned episode without a prior production manifest is pending, not lost historical media')
}
// Exercise absence without changing any real video, including the cleaned layout with no legacy directories.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixtureRoot = mkdtempSync(join(tmpdir(), 'content-catalog-'))
try {
  symlinkSync(join(root, 'content-plan'), join(fixtureRoot, 'content-plan'), 'dir')
  mkdirSync(join(fixtureRoot, 'videos'))
  for (const record of catalog.records) {
    if (record.project && record.id !== 'EP-017' && existsSync(join(root, record.project))) {
      mkdirSync(dirname(join(fixtureRoot, record.project)), { recursive: true })
      symlinkSync(join(root, record.project), join(fixtureRoot, record.project), 'dir')
    }
  }
  assert.throws(() => checkCatalog(catalog, fixtureRoot), /Required local export missing: EP-017/, 'Missing canonical video must fail even if a historical locator is absent too')
  const missingProject = join(fixtureRoot, lookup(catalog.records, 'EP-017')!.project!)
  mkdirSync(join(missingProject, 'out'), { recursive: true })
  symlinkSync(join(fixtureRoot, 'missing.mp4'), join(missingProject, 'out/EP-017.mp4'))
  assert.throws(() => checkCatalog(catalog, fixtureRoot), /Required local export missing: EP-017/, 'A broken canonical symlink must fail')
  rmSync(missingProject, { recursive: true })
  symlinkSync(join(root, lookup(catalog.records, 'EP-017')!.project!), missingProject, 'dir')
  assert.equal(checkCatalog(catalog, fixtureRoot).availableMedia, report.availableMedia, 'Historical directory aliases are optional after cleanup')
} finally { rmSync(fixtureRoot, { recursive: true, force: true }) }
console.log('PASS: canonical/legacy lookup, collisions, invalid identifiers, format separation, all briefs, checklist identities and available media links.', report)
