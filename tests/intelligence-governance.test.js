import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AI_AUTHORITY_LEVELS,
  GOVERNANCE_ROLES,
  INTELLIGENCE_TIERS,
  OBSERVER_TYPES,
  TRIGGER_TYPES,
  createEvolutionStore,
  createIntelligenceEngine,
  createSeededRandom,
  createVirtualClock,
  createWorkspaceGovernance,
} from '../packages/blueprints/src/index.js'

test('Intelligence Engine v1 contracts: 5 tiers (T0..T4), 5 observers, 5 trigger types, 5 AI authority levels, Owner/Opti/NEO separation', () => {
  assert.deepEqual(INTELLIGENCE_TIERS, ['T0', 'T1', 'T2', 'T3', 'T4'])
  assert.equal(OBSERVER_TYPES.length, 5)
  assert.equal(TRIGGER_TYPES.length, 5)
  assert.equal(AI_AUTHORITY_LEVELS.length, 5)
  assert.equal(GOVERNANCE_ROLES.NEO.independentOf, 'Opti')
  assert.equal(GOVERNANCE_ROLES.NEO.reportsTo, 'Owner')
})

test('Observer triggers deterministically on threshold/deviation/count/time/event and respects cooldown', () => {
  const clock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const engine = createIntelligenceEngine({ clock })

  engine.registerObserver({
    id: 'lawpro.acquisition.review',
    projectId: 'lawpro',
    observerType: 'Performance',
    target: 'workflow.customer_acquisition',
    cooldownHours: 24,
    triggers: [
      { type: 'threshold', metric: 'conversion_rate', below: 0.10, minimumSamples: 50 },
      { type: 'deviation', metric: 'acquisition_cost', aboveBaseline: 0.30 },
      { type: 'count', event: 'inquiry.received', every: 100 },
    ],
  })

  const smallSample = engine.evaluateObserverTriggers('lawpro.acquisition.review', {
    metrics: { conversion_rate: 0.05 },
    samples: { conversion_rate: 20 },
  }, { clock })
  assert.equal(smallSample.triggered, false)

  const fired = engine.evaluateObserverTriggers('lawpro.acquisition.review', {
    metrics: { conversion_rate: 0.07, acquisition_cost: 150 },
    baselines: { acquisition_cost: 100 },
    samples: { conversion_rate: 60 },
  }, { clock })
  assert.equal(fired.triggered, true)
  assert.equal(fired.matchedTriggers.length, 2)

  clock.advanceByMs(6 * 3_600_000)
  const cooled = engine.evaluateObserverTriggers('lawpro.acquisition.review', {
    metrics: { conversion_rate: 0.05 },
    samples: { conversion_rate: 80 },
  }, { clock })
  assert.equal(cooled.triggered, false)
  assert.equal(cooled.reason, 'COOLDOWN_ACTIVE')
})

test('Signal deduplication, 5-tier Router with sampling audit, Budget reserve for NEO, and ROI audit', () => {
  const clock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const engine = createIntelligenceEngine({
    clock,
    budget: {
      monthly: 30000,
      currency: 'JPY',
      reserveCriticalAuditRatio: 0.10,
      allocation: { flapbase: 0.50, crossload: 0.20, lawpro: 0.30 },
    },
  })

  const s1 = engine.emitSignal({ projectId: 'lawpro', signalType: 'conversion_decline', severity: 'medium', confidence: 0.81, evidenceRefs: ['metric.inquiries.7d'] }, { clock })
  const s2 = engine.emitSignal({ projectId: 'lawpro', signalType: 'conversion_decline', severity: 'medium', confidence: 0.81 }, { clock })
  assert.equal(s1.deduplicated, false)
  assert.equal(s1.signal.recommendedTier, 'T3')
  assert.equal(s2.deduplicated, true)

  assert.equal(engine.routeIntelligence({ hasDeterministicRule: true }).tier, 'T0')
  assert.equal(engine.routeIntelligence({ severity: 'low', confidence: 0.9 }).tier, 'T2')
  assert.equal(engine.routeIntelligence({ isIndependentAudit: true }).tier, 'T4')
  const sampled = engine.routeIntelligence({ severity: 'low', confidence: 0.9, sampleAuditRate: 1.0, random: createSeededRandom(1) })
  assert.equal(sampled.tier, 'T3')
  assert.equal(sampled.sampledAudit, true)

  const r1 = engine.consumeBudget({ projectId: 'crossload', tier: 'T3', cost: 2000, purpose: 'weekly_review', clock })
  const r2 = engine.consumeBudget({ projectId: 'crossload', tier: 'T3', cost: 2000, purpose: 'funnel_check', clock })
  const r3 = engine.consumeBudget({ projectId: 'crossload', tier: 'T3', cost: 1000, purpose: 'copy_check', clock })
  assert.throws(
    () => engine.consumeBudget({ projectId: 'crossload', tier: 'T3', cost: 1000, purpose: 'over_budget', clock }),
    /PROJECT_AI_BUDGET_EXCEEDED/,
  )

  const neoAudit = engine.consumeBudget({ projectId: 'crossload', tier: 'T4', cost: 1500, purpose: 'neo_critical_audit', isCriticalAudit: true, clock })
  assert.equal(neoAudit.isCriticalAudit, true)
  assert.equal(engine.getBudgetSummary().criticalAuditReserve.remaining, 1500)

  engine.recordInferenceOutcome({ runId: r1.runId, ledToImprovement: false, verifiedByNeo: true })
  engine.recordInferenceOutcome({ runId: r2.runId, ledToImprovement: false, verifiedByNeo: true })
  engine.recordInferenceOutcome({ runId: r3.runId, ledToImprovement: false, verifiedByNeo: true })
  const roi = engine.auditIntelligenceRoi({ projectId: 'crossload' })
  assert.equal(roi.recommendation, 'downgrade_routine_checks_to_T1_or_T2')
})

test('Multi-project Workspace Governance (Flapbase, Crossload.app, LawPro): Opti proposes, NEO independently audits/halts, Owner receives compact briefing', () => {
  const clock = createVirtualClock('2026-12-12T10:00:00.000Z')
  const evolution = createEvolutionStore({ clock })
  const intelligence = createIntelligenceEngine({
    clock,
    evolution,
    budget: { monthly: 30000, reserveCriticalAuditRatio: 0.10, allocation: { flapbase: 0.50, crossload: 0.20, lawpro: 0.30 } },
  })
  const gov = createWorkspaceGovernance({
    workspaceId: 'ws-flapbase-hq',
    projects: [
      { id: 'flapbase', name: 'Flapbase', primaryGoal: 'OSS & Cloud MRR' },
      { id: 'crossload', name: 'Crossload.app', primaryGoal: 'Simulation completion' },
      { id: 'lawpro', name: 'LawPro', primaryGoal: 'Monthly consultations' },
    ],
    delegationPolicies: {
      crossload: { authorityLevel: 'L3', allowedCategories: ['schedule_tuning'] },
      flapbase: { authorityLevel: 'L2', allowedCategories: ['copy_update'] },
      lawpro: { authorityLevel: 'L1', allowedCategories: [] },
    },
    intelligence,
    evolution,
    clock,
  })

  gov.submitOptiProposal({ id: 'prop-ads', projectId: 'lawpro', title: 'Double ad spend', sampleSize: 12, authorityLevel: 'L1' }, { clock })
  const auditAds = gov.auditProposalWithNeo('prop-ads', { minSamples: 30, observedSampleSize: 12 }, { clock })
  assert.equal(auditAds.verdict, 'escalate_to_owner')
  assert.equal(auditAds.findings.some((f) => f.code === 'INSUFFICIENT_SAMPLES'), true)

  gov.submitOptiProposal({ id: 'prop-price', projectId: 'flapbase', title: 'Increase price by 20%', sampleSize: 100, authorityLevel: 'L3', withinDeclaredBounds: true }, { clock })
  const auditPrice = gov.auditProposalWithNeo('prop-price', { requiresContractCheck: true, contractVerified: false, observedSampleSize: 100 }, { clock })
  assert.equal(auditPrice.verdict, 'halted_by_neo')

  gov.submitOptiProposal({
    id: 'prop-hour',
    projectId: 'crossload',
    category: 'schedule_tuning',
    title: 'Shift publish hour 9->11',
    sampleSize: 80,
    authorityLevel: 'L3',
    withinDeclaredBounds: true,
  }, { clock })
  const auditHour = gov.auditProposalWithNeo('prop-hour', {
    minSamples: 30,
    observedSampleSize: 80,
    withinVerifiedBounds: true,
  }, { clock })
  assert.equal(auditHour.verdict, 'approved_within_bounds')

  const briefing = gov.buildOwnerBriefing()
  assert.equal(briefing.projects.length, 3)
  assert.equal(briefing.decisionsRequired.length, 2)
  assert.equal(briefing.opportunities.length, 1)
  assert.equal(evolution.explainRuleHistory('flapbase').evaluations.length, 1)
})

test('P0-1 regression: hierarchical workspace operational cap (15k x 3 > 27k rejected), monthly reset, observer cost linkage, and reserve/settle', () => {
  const clock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const engine = createIntelligenceEngine({
    clock,
    budget: {
      monthly: 30000,
      currency: 'JPY',
      reserveCriticalAuditRatio: 0.10, // operational limit = 27000, audit reserve = 3000
      allocation: { p1: 0.50, p2: 0.50, p3: 0.50 }, // intentionally oversubscribed (1.5x)
    },
  })
  engine.registerObserver({ id: 'obs-p1', projectId: 'p1', observerType: 'Performance', budget: { maxCostPerMonth: 16000 }, triggers: [] })

  // 15,000 on p1 (within 13,500? Wait: 27,000 * 0.5 = 13,500; let's use 13,000 on p1, 13,500 on p2 -> 26,500, then p3 1,000 > 500 workspace remaining!)
  engine.consumeBudget({ projectId: 'p1', observerId: 'obs-p1', tier: 'T3', cost: 13000, purpose: 'run1', clock })
  assert.equal(engine.getObserver('obs-p1').costThisMonth, 13000)

  // Observer cap enforced even when project/workspace have room
  engine.registerObserver({ id: 'obs-p2-small', projectId: 'p2', observerType: 'Performance', budget: { maxCostPerMonth: 5000 }, triggers: [] })
  assert.throws(
    () => engine.consumeBudget({ projectId: 'p2', observerId: 'obs-p2-small', tier: 'T3', cost: 6000, purpose: 'obs_over', clock }),
    /OBSERVER_BUDGET_EXCEEDED/,
  )

  // 13,500 on p2 brings workspace operational total to 26,500 (500 remaining in workspace)
  engine.consumeBudget({ projectId: 'p2', tier: 'T3', cost: 13500, purpose: 'run2', clock })
  // Any further operational spend > 500 on p3 must be rejected by workspace cap (not allowed to reach 40,500!)
  assert.throws(
    () => engine.consumeBudget({ projectId: 'p3', tier: 'T3', cost: 1000, purpose: 'run3', clock }),
    /WORKSPACE_AI_BUDGET_EXCEEDED/,
  )

  // Critical audit reserve (3,000) remains intact
  assert.equal(engine.getBudgetSummary({ clock }).criticalAuditReserve.remaining, 3000)

  // Advance clock to next month -> automatic period reset
  clock.setNow('2027-01-01T00:00:00.000Z')
  const janSummary = engine.getBudgetSummary({ clock })
  assert.equal(janSummary.period, '2027-01')
  assert.equal(janSummary.operational.spent, 0)
  assert.equal(engine.getObserver('obs-p1').costThisMonth, 0)

  // reserveBudget -> settleBudget workflow
  const res = engine.reserveBudget({ reservationId: 'res-1', projectId: 'p1', estimatedCost: 5000, clock })
  assert.equal(engine.getBudgetSummary({ clock }).operational.reserved, 5000)
  engine.settleBudget({ reservationId: res.reservationId, actualCost: 3200, tier: 'T3', purpose: 'planned', observerId: 'obs-p1', clock })
  assert.equal(engine.getBudgetSummary({ clock }).operational.reserved, 0)
  assert.equal(engine.getBudgetSummary({ clock }).operational.spent, 3200)
  assert.equal(engine.getObserver('obs-p1').costThisMonth, 3200)
})

test('P0-2 regression: observer checkpoint prevents duplicate count/event firing and missing samples does not bypass minimumSamples', () => {
  const clock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const engine = createIntelligenceEngine({ clock })

  engine.registerObserver({
    id: 'obs-dedup',
    projectId: 'proj-1',
    observerType: 'Performance',
    cooldownHours: 1,
    triggers: [
      { type: 'count', event: 'inquiry.received', every: 100 },
      { type: 'threshold', metric: 'cvr', below: 0.1, minimumSamples: 50 },
      { type: 'event', event: 'incident.critical' },
    ],
  })

  // Missing samples with minimumSamples: 50 must NOT fire
  const noSamples = engine.evaluateObserverTriggers('obs-dedup', { metrics: { cvr: 0.01 } }, { clock })
  assert.equal(noSamples.triggered, false)

  // Day 1: count=100 fires once
  const day1 = engine.evaluateObserverTriggers('obs-dedup', { counts: { 'inquiry.received': 100 } }, { clock })
  assert.equal(day1.triggered, true)
  assert.equal(day1.matchedTriggers[0].type, 'count')

  // Day 2 (cooldown expired): same cumulative count=100 must NOT re-fire
  clock.advanceByDays(1)
  const day2Same = engine.evaluateObserverTriggers('obs-dedup', { counts: { 'inquiry.received': 100 } }, { clock })
  assert.equal(day2Same.triggered, false)

  // Day 3: count=200 (delta=100) fires again
  clock.advanceByDays(1)
  const day3Delta = engine.evaluateObserverTriggers('obs-dedup', { counts: { 'inquiry.received': 200 } }, { clock })
  assert.equal(day3Delta.triggered, true)

  // Event trigger with eventId only fires once
  clock.advanceByDays(1)
  const ev1 = engine.evaluateObserverTriggers('obs-dedup', { events: ['incident.critical'], eventIds: { 'incident.critical': 'inc-1' } }, { clock })
  assert.equal(ev1.triggered, true)
  clock.advanceByDays(1)
  const ev1Again = engine.evaluateObserverTriggers('obs-dedup', { events: ['incident.critical'], eventIds: { 'incident.critical': 'inc-1' } }, { clock })
  assert.equal(ev1Again.triggered, false)
})

test('P0-3 regression: NEO rejects Opti self-asserted L4/withinDeclaredBounds/sampleSize without independent Owner delegation and verified evidence', () => {
  const clock = createVirtualClock('2026-12-12T10:00:00.000Z')
  const gov = createWorkspaceGovernance({
    workspaceId: 'ws-strict',
    projects: [{ id: 'app', name: 'App' }],
    clock,
  })

  // Opti self-asserts L4, withinDeclaredBounds: true, sampleSize: 31 — but Owner has NOT registered delegation and NEO has no verified sample/bounds
  gov.submitOptiProposal({
    id: 'prop-self-assert',
    projectId: 'app',
    title: 'Auto-change pricing without owner policy',
    authorityLevel: 'L4',
    withinDeclaredBounds: true,
    sampleSize: 31,
  }, { clock })

  const audit = gov.auditProposalWithNeo('prop-self-assert', { minSamples: 30 }, { clock })
  assert.equal(audit.verdict, 'escalate_to_owner')
  const codes = audit.findings.map((f) => f.code)
  assert.ok(codes.includes('UNVERIFIED_SAMPLE_EVIDENCE'))
  assert.ok(codes.includes('UNVERIFIED_DELEGATION'))

  // Even when Owner registers L2 delegation, Opti claiming L4 is rejected with AUTHORITY_CLAIM_MISMATCH
  gov.registerDelegationPolicy('app', { authorityLevel: 'L2', allowedCategories: ['optimization'] })
  const auditMismatch = gov.auditProposalWithNeo('prop-self-assert', { minSamples: 30, observedSampleSize: 50, withinVerifiedBounds: false }, { clock })
  assert.equal(auditMismatch.verdict, 'escalate_to_owner')
  const mismatchCodes = auditMismatch.findings.map((f) => f.code)
  assert.ok(mismatchCodes.includes('AUTHORITY_CLAIM_MISMATCH'))
  assert.ok(mismatchCodes.includes('OUTSIDE_VERIFIED_BOUNDS'))
})
