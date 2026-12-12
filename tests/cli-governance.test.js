import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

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
