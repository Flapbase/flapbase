import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ACKNOWLEDGEMENT_LEVELS,
  ACTIVATION_POLICIES,
  CHANGE_SET_STATUSES,
  EVOLUTION_CONCEPTS,
  EVOLUTION_RELATIONS,
  FLAPBASE_CAPABILITIES,
  FLAPBASE_DESIGN_PILLARS,
  KNOWLEDGE_STATUSES,
  RULE_STRENGTHS,
  UI_MODES,
  createChangeSetStore,
  createEvolutionStore,
  createExecutionContext,
  createVirtualClock,
  evaluateActionAvailability,
  evaluateActionDecision,
  executeBlueprintAction,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'
const B = '00000000-0000-4000-8000-000000000004'
const C = '00000000-0000-4000-8000-000000000005'
const D = '00000000-0000-4000-8000-000000000006'

test('Core contracts: Build/Operate/Evolve, 5 pillars, 7 rule strengths, 3 activation policies, 15 concepts & 9 relations', () => {
  assert.deepEqual(FLAPBASE_CAPABILITIES, ['Build', 'Operate', 'Evolve'])
  assert.equal(FLAPBASE_DESIGN_PILLARS.length, 5)
  assert.equal(RULE_STRENGTHS.length, 7)
  assert.equal(UI_MODES.length, 5)
  assert.equal(CHANGE_SET_STATUSES.length, 8)
  assert.equal(ACTIVATION_POLICIES.length, 3)
  assert.equal(Object.keys(ACKNOWLEDGEMENT_LEVELS).length, 5)
  assert.equal(EVOLUTION_CONCEPTS.length, 15)
  assert.equal(EVOLUTION_RELATIONS.length, 9)
  assert.equal(KNOWLEDGE_STATUSES.length, 4)
})

test('P0-1 & P0-4: evaluateActionAvailability and executeBlueprintAction share one ActionDecision gate scoped to ChangeImpact', () => {
  const clock = createVirtualClock('2026-12-14T09:00:00.000Z')
  const changeSets = createChangeSetStore({ clock })
  changeSets.createChangeSet({
    id: 'cs-alloc-reverse-v2',
    title: 'Require manager sign-off on allocation reversal',
    reason: 'Prevent erroneous chargeback reversals',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_with_actor_gate',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    changes: ['rule.payment_allocation.reverse@2'],
    impact: {
      blueprintRefs: ['payment_allocation'],
      actionRefs: ['payment_allocation.reverse'],
      audienceRoles: ['finance_manager'],
    },
  })
  changeSets.transitionChangeSet('cs-alloc-reverse-v2', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-alloc-reverse-v2', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-alloc-reverse-v2', 'Scheduled', { clock })

  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: B, kind: 'human', role: 'finance_manager', authorized: true },
    changeSets,
  })

  const reverseCmd = {
    action: 'payment_allocation.reverse',
    id: C,
    idempotency_key: 'rev-gate-1',
    expected_version: 1,
    payload: { reason: 'chargeback' },
  }
  const reverseCurrent = { workspace: W, project: P, id: C, status: 'applied', version: 1 }

  // Before acknowledgement: ALL THREE agree -> blocked with CHANGE_SET_ACK_REQUIRED
  assert.equal(
    changeSets.canExecuteAction({ actorId: B, actorKind: 'human', role: 'finance_manager', action: 'payment_allocation.reverse', blueprintId: 'payment_allocation', clock }).allowed,
    false,
  )
  const availBefore = evaluateActionAvailability(ctx, reverseCmd, reverseCurrent, { has_reason: true })
  assert.equal(availBefore.allowed, false)
  assert.equal(availBefore.reasons[0].code, 'CHANGE_SET_ACK_REQUIRED')
  assert.throws(
    () => executeBlueprintAction(ctx, reverseCmd, reverseCurrent, { has_reason: true }),
    /CHANGE_SET_ACK_REQUIRED/,
  )

  // Unrelated action outside ChangeImpact (party_relation.open) is NOT blocked
  const crmCtx = { ...ctx, actor: { id: B, kind: 'human', role: 'crm_manager', authorized: true } }
  const unrelatedAvail = evaluateActionAvailability(
    crmCtx,
    {
      action: 'party_relation.open',
      id: D,
      idempotency_key: 'rel-1',
      expected_version: 0,
      payload: { from_party_id: A, to_party_id: B, relation_kind: 'customer', valid_from: '2026-12-14' },
    },
    { workspace: W, project: P, id: D, status: 'NEW', version: 0 },
    { same_party: false, overlap: false, dates_valid: true },
  )
  assert.equal(unrelatedAvail.allowed, true)

  // After acknowledging: BOTH evaluateActionAvailability and executeBlueprintAction succeed
  changeSets.acknowledgeChangeSet('cs-alloc-reverse-v2', { actorId: B, role: 'finance_manager', clock })
  assert.equal(evaluateActionAvailability(ctx, reverseCmd, reverseCurrent, { has_reason: true }).allowed, true)
  const execRes = executeBlueprintAction(ctx, reverseCmd, reverseCurrent, { has_reason: true })
  assert.equal(execRes.receipt.result.status, 'reversed')
  assert.deepEqual(execRes.decision.appliedChangeSetRefs, ['cs-alloc-reverse-v2'])
})

test('P0-2: Effective Definition Resolver uniquely resolves latest revision, supersedes old Active ChangeSet, and honors pinnedVersion', () => {
  const clock = createVirtualClock('2026-12-01T00:00:00.000Z')
  const store = createChangeSetStore({ clock })

  store.createChangeSet({
    id: 'cs-rep-v1',
    title: 'Replenishment v1',
    reason: 'Initial baseline',
    ruleStrength: 'Heuristic',
    effectiveAt: '2026-12-01T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: ['inventory.replenishment@1'],
  })
  store.transitionChangeSet('cs-rep-v1', 'Proposed', { clock })
  store.transitionChangeSet('cs-rep-v1', 'Approved', { clock })
  store.transitionChangeSet('cs-rep-v1', 'Scheduled', { clock })
  store.resolveEffectiveChangeSets(clock)
  assert.equal(store.getChangeSet('cs-rep-v1').status, 'Active')

  store.createChangeSet({
    id: 'cs-rep-v2',
    title: 'Replenishment v2',
    reason: 'Weekend threshold update',
    ruleStrength: 'Heuristic',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: ['inventory.replenishment@2'],
  })
  store.transitionChangeSet('cs-rep-v2', 'Proposed', { clock })
  store.transitionChangeSet('cs-rep-v2', 'Approved', { clock })
  store.transitionChangeSet('cs-rep-v2', 'Scheduled', { clock })

  // Before Monday -> resolves v1
  assert.equal(store.resolveEffectiveDefinition({ definitionId: 'inventory.replenishment', businessTime: '2026-12-10T00:00:00.000Z' }).revision, 1)

  // On Monday -> v2 activates and v1 becomes Superseded automatically
  clock.setNow('2026-12-14T09:00:00.000Z')
  store.resolveEffectiveChangeSets(clock)
  assert.equal(store.getChangeSet('cs-rep-v2').status, 'Active')
  assert.equal(store.getChangeSet('cs-rep-v1').status, 'Superseded')

  // Uniquely resolves v2 for new cases, and pinned v1 for in-flight cases under keep_previous
  assert.equal(store.resolveEffectiveDefinition({ definitionId: 'inventory.replenishment', businessTime: clock.now() }).revision, 2)
  const pinned = store.resolveEffectiveDefinition({ definitionId: 'inventory.replenishment', businessTime: clock.now(), pinnedVersion: 1 })
  assert.equal(pinned.revision, 1)
  assert.equal(pinned.source, 'pinned_in_flight')
})

test('P0-3 & P0-4: ReadinessEvidence binds definitionDigest, unifies AI scenario_test with execution gate, enforces L4 independent manager_approval, and supports activate_when_ready', () => {
  const clock = createVirtualClock('2026-12-11T09:00:00.000Z')
  const store = createChangeSetStore({ clock })
  const cs = store.createChangeSet({
    id: 'cs-l4-critical',
    title: 'Critical L4 procedure',
    reason: 'Safety compliance',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_when_ready',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L4',
    requiredBeforeExecution: true,
    changes: ['rule.safety@2'],
    impact: { audienceRoles: ['operator'] },
  })
  store.transitionChangeSet('cs-l4-critical', 'Proposed', { clock })
  store.transitionChangeSet('cs-l4-critical', 'Approved', { clock })
  store.transitionChangeSet('cs-l4-critical', 'Scheduled', { clock })

  // 1. Stale digest for AI agent does NOT count as verified
  store.verifyAgentForChangeSet('cs-l4-critical', {
    agentId: 'agent-1',
    definitionVersion: 'v1-old',
    definitionDigest: '0'.repeat(64),
    scenarioPassed: true,
    practiced: true,
    managerApprovedBy: 'mgr-1',
    clock,
  })
  assert.equal(
    store.computeChangeSetReadiness('cs-l4-critical', { expectedByRole: { operator: 1 }, expectedAgents: ['agent-1'] }).agents.verified,
    0,
  )

  // 2. Self-approval on L4 for human does NOT satisfy manager_approval
  const selfAck = store.acknowledgeChangeSet('cs-l4-critical', {
    actorId: 'staff-1',
    role: 'operator',
    understood: true,
    practiced: true,
    managerApprovedBy: 'staff-1', // self-approval forbidden
    clock,
  })
  assert.equal(selfAck.satisfied, false)
  assert.deepEqual(selfAck.missingEvidence, ['manager_approval'])

  // 3. activate_when_ready holds activation on Monday because readiness is incomplete
  clock.setNow('2026-12-14T09:00:00.000Z')
  const held = store.resolveEffectiveChangeSets(clock, {
    'cs-l4-critical': { expectedByRole: { operator: 1 }, expectedAgents: ['agent-1'] },
  })
  assert.equal(held.newlyActivated.length, 0)
  assert.equal(held.pendingReadiness.length, 1)
  assert.equal(store.getChangeSet('cs-l4-critical').status, 'Scheduled')

  // 4. Independent manager approval + current digest AI verification -> ready & activates
  store.acknowledgeChangeSet('cs-l4-critical', {
    actorId: 'staff-1',
    role: 'operator',
    understood: true,
    practiced: true,
    managerApprovedBy: 'mgr-1',
    clock,
  })
  store.verifyAgentForChangeSet('cs-l4-critical', {
    agentId: 'agent-1',
    definitionVersion: 'v2',
    definitionDigest: cs.definitionDigest,
    scenarioPassed: true,
    practiced: true,
    managerApprovedBy: 'mgr-1',
    clock,
  })
  const activated = store.resolveEffectiveChangeSets(clock, {
    'cs-l4-critical': { expectedByRole: { operator: 1 }, expectedAgents: ['agent-1'] },
  })
  assert.equal(activated.newlyActivated.length, 1)

  // 5. Verified AI agent passes execution gate without needing human acknowledgement
  assert.equal(store.canExecuteAction({ actorId: 'agent-1', actorKind: 'ai_agent', role: 'ai_agent', clock }).allowed, true)
})

test('14-step E2E Living SSOT Demo: From frontline observation to scheduled rollout, readiness, activation, evaluation & contribution', () => {
  const clock = createVirtualClock('2026-12-11T09:00:00.000Z') // Friday
  const changeSets = createChangeSetStore({ clock })
  const evolution = createEvolutionStore({ clock })

  // Step 1-2: Purpose & Knowledge baseline + "?" explanation with Level 3 background
  evolution.record({ id: 'pur-1', kind: 'Purpose', ruleId: 'inventory.replenishment', authorId: 'founder', summary: 'Ensure customers never face empty shelves.' })
  evolution.record({
    id: 'kn-1',
    kind: 'Knowledge',
    ruleId: 'inventory.replenishment',
    authorId: 'ops-agent',
    authorKind: 'ai_agent',
    summary: 'Replenishment takes ~10 minutes; weekend foot traffic is 2.4x weekday.',
    knowledgeStatus: 'supported',
    applicableContext: { dayType: 'weekend' },
    limitations: ['Holiday spikes not yet modeled'],
    reviewAfter: '2027-03-01',
  })

  // Step 3-5: Frontline observation -> AI insight -> Hypothesis -> Proposal
  evolution.record({ id: 'obs-1', kind: 'Observation', ruleId: 'inventory.replenishment', authorId: 'staff-1', summary: 'At <=3 units on weekends, shelves empty before restock finishes.' })
  evolution.record({ id: 'ins-1', kind: 'Insight', ruleId: 'inventory.replenishment', authorId: 'ops-agent', authorKind: 'ai_agent', summary: 'Raising weekend threshold to 8 avoids stockouts.' })
  evolution.record({ id: 'hyp-1', kind: 'Hypothesis', ruleId: 'inventory.replenishment', authorId: 'ops-agent', authorKind: 'ai_agent', summary: 'Threshold 8 cuts weekend stockout duration by >=25%.' })
  evolution.record({ id: 'prop-1', kind: 'Proposal', ruleId: 'inventory.replenishment', authorId: 'ops-agent', authorKind: 'ai_agent', summary: 'Update weekend replenishment threshold from 3 to 8.' })
  evolution.linkRecords({ fromId: 'ins-1', toId: 'obs-1', relation: 'derived_from' })
  evolution.linkRecords({ fromId: 'prop-1', toId: 'hyp-1', relation: 'tests' })

  // Step 6-9: ChangeSet approved, scheduled for Monday, notice generated
  changeSets.createChangeSet({
    id: 'inventory-policy-005',
    title: 'Weekend replenishment threshold 3 -> 8',
    reason: 'Prevent weekend stockouts',
    purposeRef: 'pur-1',
    ruleStrength: 'Heuristic',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    changes: ['inventory.replenishment@5'],
    diffSummary: [{ scope: 'weekend', before: '<= 3', after: '<= 8' }],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('inventory-policy-005', 'Proposed', { clock, actorId: 'ops-agent' })
  changeSets.transitionChangeSet('inventory-policy-005', 'Approved', { clock, actorId: 'mgr-1' })
  changeSets.transitionChangeSet('inventory-policy-005', 'Scheduled', { clock, actorId: 'mgr-1' })
  const notice = changeSets.generateChangeNotice('inventory-policy-005', { audienceRole: 'assignee' })
  assert.equal(notice.applicable, true)

  // Step 10: Human & AI readiness confirmed
  changeSets.acknowledgeChangeSet('inventory-policy-005', { actorId: A, role: 'assignee', clock })
  changeSets.verifyAgentForChangeSet('inventory-policy-005', { agentId: 'ops-agent', definitionVersion: 'v5', scenarioPassed: true, clock })
  assert.equal(
    changeSets.computeChangeSetReadiness('inventory-policy-005', { expectedByRole: { assignee: 1 }, expectedAgents: ['ops-agent'] }).readyForActivation,
    true,
  )

  // Step 11-12: Advance clock to Monday -> auto-activates & ActionDecision reflects new revision + Level 3 history (including Hypothesis!)
  clock.advanceByDays(3)
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: A, kind: 'human', role: 'assignee', authorized: true },
    changeSets,
    evolution,
  })
  const decision = evaluateActionDecision(
    ctx,
    { action: 'assignment.start', id: C, idempotency_key: 'mon-1', expected_version: 1, payload: {} },
    { workspace: W, project: P, id: C, status: 'assigned', version: 1 },
    { is_assignee: true },
    new Map(),
    { definitionId: 'inventory.replenishment', ruleId: 'inventory.replenishment' },
  )
  assert.equal(decision.allowed, true)
  assert.equal(decision.definitionVersion, 'inventory.replenishment@5')
  assert.equal(decision.explanation.level3Background.hypotheses.length, 1)
  assert.equal(decision.explanation.level3Background.knowledge[0].knowledgeStatus, 'supported')
  assert.equal(decision.explanation.level3Background.relations.length, 2)

  // Step 13-14: 30 days later -> Evaluation & Contribution recorded back to staff-1
  clock.advanceByDays(30)
  evolution.record({ id: 'eval-1', kind: 'Evaluation', ruleId: 'inventory.replenishment', changeSetId: 'inventory-policy-005', authorId: 'ops-agent', authorKind: 'ai_agent', summary: 'Stockout duration -32%.', metricsDelta: { stockout_duration_pct: -32 } })
  evolution.record({ id: 'contrib-1', kind: 'Contribution', ruleId: 'inventory.replenishment', changeSetId: 'inventory-policy-005', authorId: 'staff-1', summary: 'Frontline observation drove -32% stockout reduction.' })
  evolution.linkRecords({ fromId: 'eval-1', toId: 'hyp-1', relation: 'evaluates' })
  evolution.linkRecords({ fromId: 'contrib-1', toId: 'eval-1', relation: 'contributes_to' })
  assert.equal(evolution.listByAuthor('staff-1').length, 2)
})

test('P0-5: setup.mjs connects 092_business_blueprints-platform.sql and SQL includes ReadinessEvidence & Evolution Relations', () => {
  const setupSrc = readFileSync(resolve(import.meta.dirname, '../packages/self-host/setup.mjs'), 'utf8')
  assert.ok(setupSrc.includes('schema/092_business_blueprints-platform.sql'))
  assert.ok(setupSrc.includes('setupBlueprintsSchema'))

  const sql = readFileSync(
    resolve(import.meta.dirname, '../packages/self-host/schema/092_business_blueprints-platform.sql'),
    'utf8',
  )
  for (const token of ['bp_change_sets', 'bp_change_acknowledgements', 'bp_evolution_records', 'bp_evolution_relations', 'definition_digest', 'activation_policy', 'knowledge_status']) {
    assert.ok(sql.includes(token), `Expected ${token} in 092_business_blueprints-platform.sql`)
  }
})
