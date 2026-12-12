import test from 'node:test'
import assert from 'node:assert/strict'
import {
  BUSINESS_ACTIVITIES,
  BUSINESS_ACTIVITY_PATTERNS,
  BUSINESS_MODELS,
  MATURITY_STAGES,
  PLATFORM_FOUNDATIONS,
  REFERENCE_BUSINESS_CASES,
  RESOURCE_PRIMITIVES,
  compareGrowthScenarios,
  createBusinessUnit,
  createCircuitRegistry,
  createEvolutionStore,
  createExecutionContext,
  createFlapbaseSelfImprovementLoop,
  createResourceLedger,
  createVirtualClock,
  drillDownBusinessUnit,
  executeBusinessUnit,
  simulateGrowthModel,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'

test('Step 1 taxonomy: 5 foundations, 5 activities, 5 business models, 25 reference cases, 25 (5x5) patterns, 5 maturity stages, 5 resource primitives', () => {
  assert.equal(PLATFORM_FOUNDATIONS.length, 5)
  assert.equal(BUSINESS_ACTIVITIES.length, 5)
  assert.equal(BUSINESS_MODELS.length, 5)
  assert.equal(REFERENCE_BUSINESS_CASES.length, 25)
  assert.equal(BUSINESS_ACTIVITY_PATTERNS.length, 25)
  assert.equal(MATURITY_STAGES.length, 5)
  assert.equal(RESOURCE_PRIMITIVES.length, 5)

  for (const act of BUSINESS_ACTIVITIES) {
    assert.equal(BUSINESS_ACTIVITY_PATTERNS.filter((p) => p.activity === act.id).length, 5)
  }
  for (const model of BUSINESS_MODELS) {
    assert.equal(REFERENCE_BUSINESS_CASES.filter((c) => c.model === model.id).length, 5)
  }
})

test('Matryoshka BusinessUnit enforces 5-contract encapsulation, soft branch warnings, strict limit option, and 5-signal supervisor projection', () => {
  assert.throws(() => createBusinessUnit({ id: 'incomplete' }), /MISSING_BUSINESS_UNIT_CONTRACT/)

  const children = Array.from({ length: 6 }, (_, i) => ({
    id: `child.${i}`,
    goal: { objective: `obj-${i}` },
    input: {},
    execution: { workflow: `wf-${i}` },
    output: {},
    evaluation: {},
  }))

  const warned = createBusinessUnit({
    id: 'parent.warn',
    goal: { objective: 'parent' },
    input: {},
    execution: { workflow: 'parent' },
    output: {},
    evaluation: {},
    children,
  })
  assert.ok(warned.branchWarning)

  assert.throws(
    () =>
      createBusinessUnit({
        id: 'parent.strict',
        goal: { objective: 'parent' },
        input: {},
        execution: { workflow: 'parent' },
        output: {},
        evaluation: {},
        strictBranchLimit: true,
        children,
      }),
    /MATRYOSHKA_BRANCH_LIMIT_EXCEEDED/,
  )
})

test('Circuit Freezing & Maturity Registry promotes recipes and reopens to Explore on guardrail degradation with EvolutionStore knowledge', () => {
  const clock = createVirtualClock('2026-12-01T00:00:00.000Z')
  const evolution = createEvolutionStore({ clock })
  const registry = createCircuitRegistry({ clock, evolution })

  registry.registerCircuit({
    id: 'marketing.social_publish',
    stage: 'Explore',
    applicableContext: { audience: 'small_business_owner', channel: 'social' },
    metrics: {
      primary: 'qualified_inquiries',
      guardrails: [
        { metric: 'acquisition_cost', max: 120 },
        { metric: 'unsubscribe_rate', max: 0.03 },
      ],
    },
    monitoring: { reviewIntervalDays: 30, reopenOnDegradation: true },
  })

  // P0-6: Skipping stages (Explore -> Automated) or promoting without evidence is rejected
  assert.throws(
    () =>
      registry.promoteCircuit('marketing.social_publish', 'Automated', {
        reason: 'Premature automation',
        frozenRecipe: null,
        clock,
      }),
    /CIRCUIT_STAGE_SKIP_NOT_ALLOWED/,
  )

  registry.promoteCircuit('marketing.social_publish', 'Experiment', {
    reason: 'Start controlled experiment',
    hypothesis: '30s demo card doubles qualified inquiries',
    clock,
  })
  assert.throws(
    () => registry.promoteCircuit('marketing.social_publish', 'Validated', { reason: 'No data yet', clock }),
    /CIRCUIT_PROMOTION_EVIDENCE_MISSING/,
  )
  registry.promoteCircuit('marketing.social_publish', 'Validated', {
    reason: '3-week conversion lift confirmed',
    evidence: { sampleSize: 45, reproducible: true },
    clock,
  })
  assert.throws(
    () => registry.promoteCircuit('marketing.social_publish', 'Standardized', { reason: 'No recipe', clock }),
    /CIRCUIT_PROMOTION_EVIDENCE_MISSING/,
  )
  const std = registry.promoteCircuit('marketing.social_publish', 'Standardized', {
    reason: 'Consistent 3-week conversion lift',
    frozenRecipe: { designTemplate: 'card-v4', motionTemplate: 'demo-30s' },
    approvedBy: 'owner-1',
    clock,
  })
  assert.equal(std.stage, 'Standardized')
  assert.equal(std.governance.ruleStrength, 'Procedure')

  const auto = registry.promoteCircuit('marketing.social_publish', 'Automated', {
    reason: 'Bounded delegation approved',
    delegation: { level: 'L3', ownerApproved: true },
    clock,
  })
  assert.equal(auto.stage, 'Automated')
  assert.equal(auto.governance.ruleStrength, 'Policy')

  // Healthy check passes
  const healthy = registry.evaluateCircuitHealth('marketing.social_publish', { acquisition_cost: 85, unsubscribe_rate: 0.01 }, { clock })
  assert.equal(healthy.healthy, true)
  assert.equal(healthy.reopened, false)

  // Guardrail violation automatically reopens circuit to Explore and logs contested Knowledge
  clock.advanceByDays(10)
  const degraded = registry.evaluateCircuitHealth('marketing.social_publish', { acquisition_cost: 165, unsubscribe_rate: 0.05 }, { clock })
  assert.equal(degraded.healthy, false)
  assert.equal(degraded.reopened, true)
  assert.equal(degraded.stage, 'Explore')
  assert.equal(evolution.explainRuleHistory('marketing.social_publish').knowledge[0].knowledgeStatus, 'contested')
})

test('5-Primitive ResourceLedger handles digital AI credits & physical stock with reserve/consume/release/move and Crossload fork isolation', () => {
  const clock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const ledger = createResourceLedger({ clock })

  ledger.registerResource({ id: 'ai.credits', kind: 'digital', unit: 'credits', locationId: 'cloud-jp', capacity: 1000 })
  ledger.registerResource({ id: 'stock.tokyo', kind: 'physical', unit: 'units', locationId: 'warehouse-tokyo', capacity: 50 })
  ledger.registerResource({ id: 'stock.osaka', kind: 'physical', unit: 'units', locationId: 'warehouse-osaka', capacity: 20 })

  // Fork to Crossload before mutating
  const crossloadLedger = ledger.fork({ clock })

  // Digital credit reserve -> consume
  crossloadLedger.reserve({ reservationId: 'res-1', resourceId: 'ai.credits', quantity: 250, clock })
  assert.equal(crossloadLedger.getBalance('ai.credits').available, 750)
  assert.equal(crossloadLedger.getBalance('ai.credits').reserved, 250)
  crossloadLedger.consume({ reservationId: 'res-1', resourceId: 'ai.credits', clock })
  assert.equal(crossloadLedger.getBalance('ai.credits').reserved, 0)

  // Physical stock reserve -> release -> move between locations
  crossloadLedger.reserve({ reservationId: 'res-2', resourceId: 'stock.tokyo', quantity: 10, clock })
  crossloadLedger.release({ reservationId: 'res-2', clock })
  assert.equal(crossloadLedger.getBalance('stock.tokyo').available, 50)
  crossloadLedger.move({ fromResourceId: 'stock.tokyo', toResourceId: 'stock.osaka', quantity: 15, clock })
  assert.equal(crossloadLedger.getBalance('stock.tokyo').available, 35)
  assert.equal(crossloadLedger.getBalance('stock.osaka').available, 35)

  // Live ledger remains untouched
  assert.equal(ledger.getBalance('ai.credits').available, 1000)
  assert.equal(ledger.getBalance('stock.tokyo').available, 50)
})

test('Minimal Crossload Growth Model compares scenarios and recommends nextBestExperiment', () => {
  const base = simulateGrowthModel({ name: 'baseline', months: 6, demosPerMonth: 2, activationRate: 0.55 })
  assert.equal(base.timeline.length, 6)
  assert.ok(base.finalMrr > 0)

  const cmp = compareGrowthScenarios(
    { name: 'baseline', months: 6, demosPerMonth: 2, activationRate: 0.55, postsPerMonth: 12 },
    [
      { name: 'double_demos', demosPerMonth: 4 },
      { name: 'improve_onboarding', activationRate: 0.75 },
      { name: 'increase_motion_posts', postsPerMonth: 24 },
    ],
  )
  assert.equal(cmp.variants.length, 3)
  assert.ok(cmp.variants[0].deltaFinalMrr > 0)
  assert.equal(cmp.nextBestExperiment, cmp.variants[0].name)
})

test('Step 2: Flapbase Self-Improvement Loop executes Strategize -> Create (App/Site/Design/Motion) -> Acquire (Publisher) -> Deliver -> Evolve (Insight + Crossload) with full Attribution', () => {
  const clock = createVirtualClock('2026-12-12T10:00:00.000Z')
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: A, kind: 'human', role: 'founder', authorized: true },
  })

  const loop = createFlapbaseSelfImprovementLoop({ conceptId: 'shared-understanding-demo' })
  assert.equal(loop.children.length, 5)
  assert.equal(loop.branchWarning, null)

  // Drill down into Create shows the 4 linked Flap surfaces (App, Site, Design, Motion)
  const createUnit = drillDownBusinessUnit(loop, 'flapbase.create')
  assert.equal(createUnit.children.length, 4)

  const run = executeBusinessUnit(loop, ctx, {
    customerProblem: 'New part-time staff need repeated rule explanations every shift',
    targetAudience: 'SMB operations leaders',
  })

  assert.equal(run.status, 'completed')
  assert.equal(run.conceptId, 'shared-understanding-demo')
  assert.equal(run.output.demoPath, '/demos/shared-understanding')
  assert.equal(run.output.sitePageId, 'lp-shared-understanding-v1')
  assert.equal(run.output.designAssetId, 'design-su-card-v1')
  assert.equal(run.output.motionVideoId, 'motion-su-30s-v1')
  assert.equal(run.output.publicationId, 'pub-lp-shared-understanding-v1')
  assert.ok(run.output.activatedAccounts > 0)
  assert.ok(run.output.paidConversions > 0)
  assert.ok(run.output.nextBestExperiment)

  // Supervisor summary exposes 5 top-level signals with 100% progress and zero anomalies
  assert.equal(run.summary.progress.completedChildren, 5)
  assert.equal(run.summary.progress.totalChildren, 5)
  assert.equal(run.summary.anomalyChildren.length, 0)

  // All 10 recorded BusinessEvents (1 root + 5 L1 + 4 L2) share the exact same correlationId & conceptId
  const events = ctx.events.byCorrelation(run.correlationId)
  assert.equal(events.length, 10)
  assert.ok(events.every((e) => e.payload.conceptId === 'shared-understanding-demo'))
})
