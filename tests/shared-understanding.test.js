import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ACKNOWLEDGEMENT_LEVELS,
  CHANGE_SET_STATUSES,
  EVOLUTION_CONCEPTS,
  FLAPBASE_DESIGN_PILLARS,
  RULE_STRENGTHS,
  UI_MODES,
  createChangeSetStore,
  createEvolutionStore,
  createExecutionContext,
  createVirtualClock,
  evaluateActionAvailability,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'
const B = '00000000-0000-4000-8000-000000000004'
const C = '00000000-0000-4000-8000-000000000005'

test('Flapbase 5 design pillars, 7 rule strengths, 5 UI modes, 8 ChangeSet statuses, and 15 evolution concepts', () => {
  assert.equal(FLAPBASE_DESIGN_PILLARS.length, 5)
  assert.equal(RULE_STRENGTHS.length, 7)
  assert.equal(UI_MODES.length, 5)
  assert.equal(CHANGE_SET_STATUSES.length, 8)
  assert.equal(Object.keys(ACKNOWLEDGEMENT_LEVELS).length, 5)
  assert.equal(EVOLUTION_CONCEPTS.length, 15)
})

test('evaluateActionAvailability returns structured reasons and resolution nextActions for ? help and AI agents', () => {
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    actor: { id: A, role: 'cashier', authorized: true },
  })

  // Cashier trying finance_manager-only reversal -> structured FORBIDDEN + escalation nextAction
  const denied = evaluateActionAvailability(
    ctx,
    {
      action: 'payment_allocation.reverse',
      id: C,
      idempotency_key: 'rev-check-1',
      expected_version: 1,
      payload: { reason: 'customer_refund' },
    },
    { workspace: W, project: P, id: C, status: 'applied', version: 1 },
    { has_reason: true },
  )
  assert.equal(denied.allowed, false)
  assert.equal(denied.reasons[0].code, 'FORBIDDEN')
  assert.equal(denied.reasons[0].ruleRef, 'policy.role_authorization')
  assert.equal(denied.reasons[0].parameters.requiredRole, 'finance_manager')
  assert.equal(denied.nextActions[0].action, 'approval.request')
  assert.equal(denied.nextActions[0].role, 'finance_manager')

  // Finance manager with valid state -> allowed
  const allowed = evaluateActionAvailability(
    { ...ctx, actor: { id: B, role: 'finance_manager', authorized: true } },
    {
      action: 'payment_allocation.reverse',
      id: C,
      idempotency_key: 'rev-check-2',
      expected_version: 1,
      payload: { reason: 'customer_refund' },
    },
    { workspace: W, project: P, id: C, status: 'applied', version: 1 },
    { has_reason: true },
  )
  assert.equal(allowed.allowed, true)
  assert.equal(allowed.reasons.length, 0)
  assert.equal(allowed.expectedOutcome.status, 'reversed')
})

test('ChangeSet enforces rule strength immutability, schedules rollout, tracks human+AI readiness, and activates via VirtualClock', () => {
  const store = createChangeSetStore()
  const clock = createVirtualClock('2026-12-11T09:00:00.000Z') // Friday

  // Cannot override an Invariant from a company overlay
  assert.throws(
    () =>
      store.createChangeSet({
        id: 'bad-override',
        title: 'Disable double allocation check',
        reason: 'speed',
        ruleStrength: 'Invariant',
        isOverlayOverride: true,
      }),
    /IMMUTABLE_RULE_STRENGTH_OVERRIDE_FORBIDDEN:Invariant/,
  )

  store.createChangeSet({
    id: 'inventory-policy-005',
    title: 'Weekend replenishment threshold update',
    reason: 'Prevent weekend stockouts during high traffic',
    purposeRef: 'customer.satisfaction',
    goalRef: 'minimize.stockouts',
    ruleStrength: 'Heuristic',
    effectiveAt: '2026-12-14T00:00:00.000Z', // Monday
    inFlightPolicy: 'keep_previous',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    audienceRoles: ['store_manager', 'store_staff'],
    changes: ['rule.inventory.replenishment@5', 'procedure.replenishment@4'],
    diffSummary: [{ scope: 'weekend', before: 'remaining <= 3', after: 'remaining <= 8' }],
  })

  store.transitionChangeSet('inventory-policy-005', 'Proposed', { clock, actorId: 'staff-1' })
  store.transitionChangeSet('inventory-policy-005', 'Approved', { clock, actorId: 'mgr-1' })
  store.transitionChangeSet('inventory-policy-005', 'Scheduled', { clock, actorId: 'mgr-1' })

  const notice = store.generateChangeNotice('inventory-policy-005', { audienceRole: 'store_staff' })
  assert.equal(notice.applicable, true)
  assert.equal(notice.diffSummary[0].after, 'remaining <= 8')

  // Partial confirmations on Friday
  store.acknowledgeChangeSet('inventory-policy-005', { actorId: 'mgr-1', role: 'store_manager', clock })
  store.verifyAgentForChangeSet('inventory-policy-005', {
    agentId: 'ops-agent-1',
    definitionVersion: 'v5',
    scenarioPassed: true,
    clock,
  })
  const preReadiness = store.computeChangeSetReadiness('inventory-policy-005', {
    expectedByRole: { store_manager: 1, store_staff: 1 },
    expectedAgents: ['ops-agent-1'],
  })
  assert.equal(preReadiness.readyForActivation, false)
  assert.equal(preReadiness.unacknowledgedHumansCount, 1)
  assert.equal(preReadiness.agents.verified, 1)

  // Advance virtual clock to Monday -> Scheduled ChangeSet automatically becomes Active
  clock.advanceByDays(3)
  const resolved = store.resolveEffectiveChangeSets(clock)
  assert.equal(resolved.newlyActivated.length, 1)
  assert.equal(resolved.active[0].id, 'inventory-policy-005')

  // Unacknowledged store_staff is prompted before execution
  const beforeAck = store.canExecuteWithChangeSets('staff-1', 'store_staff', clock)
  assert.equal(beforeAck.allowed, false)
  assert.equal(beforeAck.blockingChangeSets[0].changeSetId, 'inventory-policy-005')

  // After acknowledging, execution is permitted and readiness reaches 100%
  store.acknowledgeChangeSet('inventory-policy-005', { actorId: 'staff-1', role: 'store_staff', clock })
  assert.equal(store.canExecuteWithChangeSets('staff-1', 'store_staff', clock).allowed, true)
  const ready = store.computeChangeSetReadiness('inventory-policy-005', {
    expectedByRole: { store_manager: 1, store_staff: 1 },
    expectedAgents: ['ops-agent-1'],
  })
  assert.equal(ready.readyForActivation, true)
})

test('EvolutionStore records frontline Observation -> Insight -> Proposal -> Evaluation -> Contribution and explains rule history', () => {
  const evo = createEvolutionStore()
  evo.record({
    id: 'obs-1',
    kind: 'Observation',
    ruleId: 'inventory.replenishment',
    authorId: 'staff-1',
    authorKind: 'human',
    summary: 'Weekend stock runs out before replenishment finishes at threshold 3.',
  })
  evo.record({
    id: 'ins-1',
    kind: 'Insight',
    ruleId: 'inventory.replenishment',
    authorId: 'ops-agent-1',
    authorKind: 'ai_agent',
    summary: 'Weekend sales velocity is 2.4x weekday velocity; threshold 8 prevents stockouts.',
  })
  evo.record({
    id: 'eval-1',
    kind: 'Evaluation',
    ruleId: 'inventory.replenishment',
    changeSetId: 'inventory-policy-005',
    authorId: 'ops-agent-1',
    authorKind: 'ai_agent',
    summary: 'Stockout duration decreased by 32% over 30 days.',
    metricsDelta: { stockout_duration_pct: -32 },
  })
  evo.record({
    id: 'contrib-1',
    kind: 'Contribution',
    ruleId: 'inventory.replenishment',
    changeSetId: 'inventory-policy-005',
    authorId: 'staff-1',
    authorKind: 'human',
    summary: 'Initiated weekend threshold improvement.',
  })

  const history = evo.explainRuleHistory('inventory.replenishment')
  assert.equal(history.entriesCount, 4)
  assert.equal(history.observations.length, 1)
  assert.equal(history.evaluations[0].metricsDelta.stockout_duration_pct, -32)
  assert.equal(evo.listByAuthor('staff-1').length, 2)
})

test('092_business_blueprints-platform.sql includes ChangeSet, Acknowledgement, and Evolution tables', () => {
  const sql = readFileSync(
    resolve(import.meta.dirname, '../packages/self-host/schema/092_business_blueprints-platform.sql'),
    'utf8',
  )
  for (const table of ['bp_change_sets', 'bp_change_acknowledgements', 'bp_evolution_records']) {
    assert.ok(sql.includes(table), `Expected table ${table} in 092_business_blueprints-platform.sql`)
  }
})
