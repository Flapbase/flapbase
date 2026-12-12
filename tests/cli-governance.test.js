import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const BIN = resolve(import.meta.dirname, '../bin/flap.js')

function runCli(args) {
  const out = execFileSync(process.execPath, [BIN, ...args], {
    encoding: 'utf8',
    env: { ...process.env, LANG: 'en_US.UTF-8' },
  })
  return JSON.parse(out)
}

test('P0-5: Public OSS CLI implements overview, observer, briefing, and growth with --json output and zero hardcoded user portfolios', () => {
  const overview = runCli(['overview', '--self-loop', '--json'])
  assert.equal(overview.portfolio.projectsCount, 1)
  assert.equal(overview.selfImprovementLoop.status, 'completed')
  assert.ok(overview.architecture.activities.length === 5)

  const observer = runCli([
    'observer',
    '--input',
    JSON.stringify({
      observer: {
        id: 'obs-1',
        projectId: 'demo',
        observerType: 'Performance',
        triggers: [{ type: 'threshold', metric: 'cvr', below: 0.1, minimumSamples: 50 }],
      },
      snapshot: { metrics: { cvr: 0.05 }, samples: { cvr: 60 } },
    }),
    '--json',
  ])
  assert.equal(observer.evaluation.triggered, true)
  assert.ok(observer.signal)

  const briefing = runCli([
    'briefing',
    '--input',
    JSON.stringify({
      projects: [{ id: 'demo', name: 'Demo' }],
      delegationPolicies: { demo: { authorityLevel: 'L3', allowedCategories: ['schedule'] } },
      proposals: [
        {
          id: 'p1',
          projectId: 'demo',
          category: 'schedule',
          title: 'Shift hour',
          authorityLevel: 'L3',
          withinDeclaredBounds: true,
          sampleSize: 50,
          auditPolicy: { minSamples: 30, observedSampleSize: 50, withinVerifiedBounds: true },
        },
      ],
    }),
    '--json',
  ])
  assert.equal(briefing.briefing.projects.length, 1)
  assert.equal(briefing.audits[0].verdict, 'approved_within_bounds')

  const growth = runCli(['growth', '--months', '6', '--json'])
  assert.equal(growth.baseline.months, 6)
  assert.ok(growth.baseline.finalMrr > 0)
})

test('Stateful governance-state.json persistence across observer --workspace and briefing runs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'flap-oss-gov-'))
  try {
    mkdirSync(join(dir, 'flapbase/metrics'), { recursive: true })
    writeFileSync(
      join(dir, 'flapbase/governance.json'),
      JSON.stringify(
        {
          version: 1,
          projects: [{ id: 'demo-app', name: 'Demo App', primaryGoal: 'Activation' }],
          budget: { monthly: 10000, currency: 'JPY', reserveCriticalAuditRatio: 0.1, allocation: { 'demo-app': 1 } },
          observers: [
            {
              id: 'obs-signup-count',
              projectId: 'demo-app',
              observerType: 'Performance',
              cooldownHours: 1,
              triggers: [{ type: 'count', event: 'signup.completed', every: 10 }],
            },
          ],
        },
        null,
        2,
      ),
      'utf8',
    )
    writeFileSync(
      join(dir, 'flapbase/metrics/snapshots.json'),
      JSON.stringify(
        {
          updatedAt: '2026-12-10T00:00:00.000Z',
          projects: {
            'demo-app': { counts: { 'signup.completed': 15 } },
          },
        },
        null,
        2,
      ),
      'utf8',
    )

    // Day 1: fires and persists governance-state.json
    const day1 = runCli(['observer', '--workspace', '--dir', dir, '--now', '2026-12-10T01:00:00.000Z', '--json'])
    assert.equal(day1.evaluatedCount, 1)
    assert.equal(day1.triggeredCount, 1)
    assert.ok(day1.persistedTo.endsWith('flapbase/.local/governance-state.json'))

    // Day 2: same count (15) does not re-fire because persisted checkpoint is 15
    const day2 = runCli(['observer', '--workspace', '--dir', dir, '--now', '2026-12-11T01:00:00.000Z', '--json'])
    assert.equal(day2.evaluatedCount, 1)
    assert.equal(day2.triggeredCount, 0)

    // Briefing reads persisted signal from governance-state.json
    const brief = runCli(['briefing', '--dir', dir, '--now', '2026-12-11T02:00:00.000Z', '--json'])
    assert.equal(brief.briefing.projects[0].id, 'demo-app')
    assert.ok(brief.briefing.issues.length >= 1)
    assert.equal(brief.briefing.issues[0].observerId, 'obs-signup-count')

    // Overview reflects persisted state
    const overview = runCli(['overview', '--dir', dir, '--json'])
    assert.equal(overview.portfolio.configuredObserversCount, 1)
    assert.equal(overview.portfolio.hasPersistedState, true)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Governance scripts (governance-metrics.mjs + governance-cycle.mjs) ingest metrics and run full persisted cycle', async () => {
  const { recordMetricsSnapshot } = await import('../scripts/governance-metrics.mjs')
  const { runGovernanceCycle } = await import('../scripts/governance-cycle.mjs')
  const { existsSync, readFileSync } = await import('node:fs')
  const dir = mkdtempSync(join(tmpdir(), 'flap-oss-cycle-'))
  try {
    mkdirSync(join(dir, 'flapbase/metrics'), { recursive: true })
    writeFileSync(
      join(dir, 'flapbase/governance.json'),
      JSON.stringify(
        {
          version: 1,
          projects: [{ id: 'demo-app', name: 'Demo App', primaryGoal: 'Activation' }],
          budget: { monthly: 10000, currency: 'JPY', reserveCriticalAuditRatio: 0.1, allocation: { 'demo-app': 1 } },
          observers: [
            {
              id: 'obs-demo-count',
              projectId: 'demo-app',
              observerType: 'Performance',
              cooldownHours: 1,
              triggers: [{ type: 'count', event: 'signup.completed', every: 10 }],
            },
          ],
        },
        null,
        2,
      ),
      'utf8',
    )

    recordMetricsSnapshot({
      workspaceRoot: dir,
      projectId: 'demo-app',
      counts: [['signup.completed', 12]],
      nowIso: '2026-12-12T00:00:00.000Z',
    })
    const day1 = runGovernanceCycle({
      workspaceRoot: dir,
      nowIso: '2026-12-12T09:00:00.000Z',
      outPath: 'flapbase/.local/briefing-latest.md',
    })
    assert.equal(day1.observers.triggeredCount, 1)
    assert.ok(day1.markdownPath && existsSync(day1.markdownPath))
    assert.match(readFileSync(day1.markdownPath, 'utf8'), /obs-demo-count/)

    const day2 = runGovernanceCycle({
      workspaceRoot: dir,
      nowIso: '2026-12-13T09:00:00.000Z',
    })
    assert.equal(day2.observers.triggeredCount, 0)
    assert.ok(day2.briefing.briefing.issues.length >= 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
