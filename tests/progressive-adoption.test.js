import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, existsSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { createInMemoryVdbStore, isBareUuid } from '../packages/vdb/src/index.js'
import { composeProgressiveBase, listBlueprints, PROGRESSIVE_WEDGES } from '../packages/blueprints/src/index.js'

const projectId = '11111111-1111-4111-8111-111111111111'
const recordId = '22222222-2222-4222-8222-222222222222'
const root = resolve(import.meta.dirname, '..')

describe('OSS Progressive Adoption (4つの楔・共通契約)', () => {
  it('@flapbase/vdb 単体導入で bare UUID・型・テナント境界を強制できる', () => {
    assert.equal(isBareUuid(projectId), true)
    assert.equal(isBareUuid(`site:${projectId}`), false)

    const store = createInMemoryVdbStore()
    store.registerTable({
      tableKey: 'leads',
      projectId,
      fields: [
        { key: 'name', type: 'text', required: true },
        { key: 'status', type: 'select', required: true, options: ['new', 'qualified'] },
      ],
    })

    assert.throws(
      () => store.insert({ tableKey: 'leads', projectId: `proj:${projectId}`, recordId, values: { name: 'A', status: 'new' } }),
      /bare UUID/,
    )

    const inserted = store.insert({
      tableKey: 'leads',
      projectId,
      recordId,
      values: { name: 'Tanaka', status: 'new' },
    })
    assert.equal(inserted.values.name, 'Tanaka')
    assert.equal(store.listByProject(projectId, 'leads').length, 1)
  })

  it('単体導入した FlapVDB を書き直しゼロで @flapbase/blueprints (.base) へ昇格できる', () => {
    const store = createInMemoryVdbStore()
    store.registerTable({
      tableKey: 'consultations',
      projectId,
      fields: [{ key: 'topic', type: 'text', required: true }],
    })

    const base = composeProgressiveBase({
      projectId,
      domains: ['site-page', 'booking', 'commerce'],
      vdbTables: store.toBaseFragment(projectId),
    })

    assert.equal(base.kind, 'flap-progressive-base')
    assert.deepEqual(base.executionLayers, ['Agent', 'Workflow', 'Action', 'Tool'])
    assert.deepEqual(base.capsules, ['.base', 'surfaces', 'workflows', 'vdb', 'connectors'])
    assert.equal(base.vdb[0].tableKey, 'consultations')
    assert.ok(listBlueprints().length >= 11)
    assert.equal(PROGRESSIVE_WEDGES.length, 4)
  })

  it('flap wedges と flap init で 4つの楔確認・5カプセル初期化ができる', () => {
    const wedgesJson = execFileSync(process.execPath, [join(root, 'bin/flap.js'), 'wedges', '--json'], { encoding: 'utf8' })
    const parsedWedges = JSON.parse(wedgesJson)
    assert.equal(parsedWedges.wedges.length, 4)
    assert.deepEqual(parsedWedges.capsules, ['.base', 'surfaces', 'workflows', 'vdb', 'connectors'])

    const tempDir = mkdtempSync(join(tmpdir(), 'flap-init-'))
    try {
      const initJson = execFileSync(process.execPath, [join(root, 'bin/flap.js'), 'init', tempDir, '--json'], { encoding: 'utf8' })
      const parsedInit = JSON.parse(initJson)
      assert.deepEqual(parsedInit.capsules, ['.base', 'surfaces', 'workflows', 'vdb', 'connectors'])
      for (const dir of ['.base', 'surfaces', 'workflows', 'vdb', 'connectors']) {
        assert.equal(existsSync(join(tempDir, dir)), true)
      }
      const baseJson = JSON.parse(readFileSync(join(tempDir, '.base/project.base.json'), 'utf8'))
      assert.equal(baseJson.kind, 'flap-progressive-base')
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })
})
