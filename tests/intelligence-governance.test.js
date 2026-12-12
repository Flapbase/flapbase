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
    intelligence,
    evolution,
    clock,
  })

  gov.submitOptiProposal({ id: 'prop-ads', projectId: 'lawpro', title: 'Double ad spend', sampleSize: 12, authorityLevel: 'L1' }, { clock })
  const auditAds = gov.auditProposalWithNeo('prop-ads', { minSamples: 30 }, { clock })
  assert.equal(auditAds.verdict, 'escalate_to_owner')
  assert.equal(auditAds.findings[0].code, 'INSUFFICIENT_SAMPLES')

  gov.submitOptiProposal({ id: 'prop-price', projectId: 'flapbase', title: 'Increase price by 20%', sampleSize: 100, authorityLevel: 'L3', withinDeclaredBounds: true }, { clock })
  const auditPrice = gov.auditProposalWithNeo('prop-price', { requiresContractCheck: true, contractVerified: false }, { clock })
  assert.equal(auditPrice.verdict, 'halted_by_neo')

  gov.submitOptiProposal({ id: 'prop-hour', projectId: 'crossload', title: 'Shift publish hour 9->11', sampleSize: 80, authorityLevel: 'L3', withinDeclaredBounds: true }, { clock })
  const auditHour = gov.auditProposalWithNeo('prop-hour', { minSamples: 30 }, { clock })
  assert.equal(auditHour.verdict, 'approved_within_bounds')

  const briefing = gov.buildOwnerBriefing()
  assert.equal(briefing.projects.length, 3)
  assert.equal(briefing.decisionsRequired.length, 2)
  assert.equal(briefing.opportunities.length, 1)
  assert.equal(evolution.explainRuleHistory('flapbase').evaluations.length, 1)
})
