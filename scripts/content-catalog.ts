import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

type Identity = { id: string; kind: string; aliases: string[] }
export type ContentRecord = Identity & {
  title: string; chapter: string; brief: string; legacyBrief: string
  topic?: string
  project?: string; archiveProject?: string; video?: string; archiveVideo?: string
  subtitles?: string; archiveSubtitles?: string
  archiveOnly?: boolean
}
export type Catalog = { schemaVersion: number; topicFolders: Record<string, { title: string; directory: string }>; records: ContentRecord[] }
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PREFIX: Record<string, string> = { episode: 'EP', reply: 'REP', longform: 'LF', idea: 'IDEA' }
const normalize = (code: string) => code.trim().toUpperCase()

export function validateIdentities(records: readonly Identity[]) {
  const tokens = new Set<string>()
  for (const record of records) {
    assert.match(record.id, /^(EP|REP|LF|IDEA)-(?!000)\d{3}$/, 'Invalid canonical ID')
    assert.equal(record.id.split('-')[0], PREFIX[record.kind], `Wrong kind for ${record.id}`)
    assert.ok(Array.isArray(record.aliases), `Missing aliases for ${record.id}`)
    for (const token of [record.id, ...record.aliases]) {
      const key = normalize(token)
      assert.match(key, /^(M\d{2}-[ABC]\d+|(?:SS|EP|REP|LF|IDEA)-\d{3})$/, `Invalid alias ${token}`)
      assert.ok(!tokens.has(key), `Duplicate ID/alias ${token}`)
      tokens.add(key)
    }
  }
}

export function lookup<T extends Identity>(records: readonly T[], code: string): T | undefined {
  const key = normalize(code)
  return records.find(r => [r.id, ...r.aliases].some(token => normalize(token) === key))
}

export function loadCatalog(): Catalog {
  const catalog: Catalog = JSON.parse(readFileSync(resolve(ROOT, 'content-plan/content-catalog.json'), 'utf8'))
  assert.equal(catalog.schemaVersion, 2, 'Unsupported content catalog version')
  validateIdentities(catalog.records)
  return catalog
}

export function checkCatalog(catalog: Catalog, root = ROOT) {
  validateIdentities(catalog.records)
  const local = (path: string) => {
    assert.ok(!isAbsolute(path) && !path.split(/[\\/]/).includes('..'), `Unsafe catalog path: ${path}`)
    return resolve(root, path)
  }
  const briefSources = new Set<string>()
  const byKind: Record<string, number> = {}
  const unavailableMedia: string[] = []
  const inProgressMedia: string[] = []
  let availableMedia = 0
  const checklist = readFileSync(resolve(root, 'content-plan/03-CHECKLIST-SAN-XUAT.txt'), 'utf8')
  const index = readFileSync(resolve(root, 'content-plan/02-DANH-MUC.txt'), 'utf8')
  const crosswalk = readFileSync(resolve(root, 'content-plan/12-DOI-CHIEU-MA.txt'), 'utf8')
  const checklistEntries = [...checklist.matchAll(/^\[([x ])\] ((?:EP|REP|LF|IDEA)-\d{3})\b/gm)]
  const checklistIds = checklistEntries.map(m => m[2])
  const pendingIds = new Set(checklistEntries.filter(m => m[1] === ' ').map(m => m[2]))
  for (const id of checklistIds) assert.ok(lookup(catalog.records, id), `Unregistered checklist ID ${id}`)
  for (const record of catalog.records) {
    assert.ok(record.title.trim() && record.chapter.trim(), `Missing title/chapter: ${record.id}`)
    assert.ok(index.includes(record.id + ' — ' + record.title) && index.includes(record.brief.replace('content-plan/', '')), `Stale index: ${record.id}`)
    const crosswalkRow = (record.aliases.length ? record.aliases.join(', ') + ' → ' : '(giữ) → ') + record.id + ' | ' + record.title
    assert.ok(crosswalk.split('\n').includes(crosswalkRow), `Stale crosswalk: ${record.id}`)
    assert.ok(record.brief.startsWith(`content-plan/${record.kind === 'idea' ? 'ideas' : 'episodes'}/`), `Noncanonical brief: ${record.id}`)
    assert.equal(record.brief.split('/').at(-1), `${record.id}.txt`)
    const brief = local(record.brief), legacy = local(record.legacyBrief)
    assert.ok(existsSync(brief), `Missing/broken canonical brief ${record.brief}`)
    assert.equal(realpathSync(brief), realpathSync(legacy), `Brief alias diverges: ${record.id}`)
    assert.ok(!briefSources.has(realpathSync(legacy)), `Duplicate source brief: ${record.id}`)
    briefSources.add(realpathSync(legacy))
    assert.ok(readFileSync(brief, 'utf8').startsWith(record.id + ' — '), `Wrong brief identity: ${record.id}`)
    byKind[record.kind] = (byKind[record.kind] ?? 0) + 1
    const occurrences = checklistIds.filter(id => id === record.id).length
    assert.ok(occurrences <= 1, `Duplicate checklist entry: ${record.id}`)
    if (record.kind === 'idea') continue
    assert.equal(occurrences, 1, `Missing produced checklist entry: ${record.id}`)
    assert.ok(record.topic && catalog.topicFolders[record.topic], `Missing/unknown video topic: ${record.id}`)
    const folder = catalog.topicFolders[record.topic!]
    assert.equal(folder.directory, `videos/${record.topic}`, `Wrong topic directory: ${record.id}`)
    assert.equal(record.project, `${folder.directory}/${record.id}`, `Wrong project identity: ${record.id}`)
    assert.equal(record.video, `${record.project}/out/${record.id}.mp4`, `Wrong delivery identity: ${record.id}`)
    assert.ok(record.archiveProject && record.archiveVideo, `Missing archive locator: ${record.id}`)
    assert.equal(typeof record.archiveOnly, 'boolean', `Missing media availability baseline: ${record.id}`)
    if (!existsSync(local(record.video!))) {
      // Canonical delivery is required; archive fields remain historical locators after cleanup.
      if (pendingIds.has(record.id) && !existsSync(resolve(local(record.project!), 'production.json'))) {
        inProgressMedia.push(record.id)
        continue
      }
      assert.ok(record.archiveOnly, `Required local export missing: ${record.id}`)
      assert.ok(!existsSync(local(record.archiveVideo)), `Archived export needs a canonical delivery: ${record.id}`)
      unavailableMedia.push(record.id)
      continue
    }
    if (existsSync(local(record.archiveProject!))) {
      assert.equal(realpathSync(local(record.project!)), realpathSync(local(record.archiveProject!)), `Project alias diverges: ${record.id}`)
    }
    if (existsSync(local(record.archiveVideo!))) {
      assert.equal(realpathSync(local(record.video!)), realpathSync(local(record.archiveVideo!)), `Delivery alias diverges: ${record.id}`)
    }
    if (record.archiveSubtitles && existsSync(local(record.archiveSubtitles))) {
      assert.ok(record.subtitles, `Missing canonical subtitle locator: ${record.id}`)
      assert.equal(realpathSync(local(record.subtitles!)), realpathSync(local(record.archiveSubtitles)), `Subtitle alias diverges: ${record.id}`)
    }
    const manifest = resolve(local(record.project!), 'production.json')
    if (existsSync(manifest)) {
      const metadata = JSON.parse(readFileSync(manifest, 'utf8'))
      assert.equal(metadata.episode, record.id, `Manifest identity differs: ${record.id}`)
      assert.equal(realpathSync(resolve(local(record.project!), metadata.video)), realpathSync(local(record.video!)), `Manifest selects another revision: ${record.id}`)
    }
    availableMedia++
  }
  // Cover the complete inherited collection, not only the two newest videos.
  for (const dir of readdirSync(resolve(root, 'content-plan'), { withFileTypes: true })) {
    if (!dir.isDirectory() || !/^(M\d{2}-|HE-MAT-TROI$|REPLY$|LONG-FORM$)/.test(dir.name)) continue
    for (const file of readdirSync(resolve(root, 'content-plan', dir.name))) {
      if (!/^(M\d{2}-[ABC]\d|(?:SS|REP|LF)-\d{3})\.txt$/.test(file)) continue
      assert.ok(briefSources.has(realpathSync(resolve(root, 'content-plan', dir.name, file))), `Unregistered source brief: ${dir.name}/${file}`)
    }
  }
  return { records: catalog.records.length, byKind, availableMedia, inProgressMedia, historicalMediaNotPresent: unavailableMedia }
}

if (import.meta.main) {
  const [command = 'check', code] = process.argv.slice(2)
  const catalog = loadCatalog()
  if (command === 'check') console.log(JSON.stringify(checkCatalog(catalog), null, 2))
  else if (command === 'lookup' && code) {
    const record = lookup(catalog.records, code)
    assert.ok(record, `Unknown content code: ${code}`)
    console.log(JSON.stringify(record, null, 2))
  } else throw new Error('Usage: node scripts/content-catalog.ts check | lookup CODE')
}
