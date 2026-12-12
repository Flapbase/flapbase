import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ACKNOWLEDGEMENT_LEVELS,
  ACTIVATION_POLICIES,
  AUDIENCE_STATUSES,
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
  evaluateRuleDefinition,
  executeBlueprintAction,
  forkExecutionContext,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'
const B = '00000000-0000-4000-8000-000000000004'
const C = '00000000-0000-4000-8000-000000000005'
const D = '00000000-0000-4000-8000-000000000006'

test('Core contracts: Build/Operate/Evolve, 5 pillars, 7 rule strengths, 3 activation policies, 3 audience statuses, 15 concepts & 9 relations', () => {
  assert.deepEqual(FLAPBASE_CAPABILITIES, ['Build', 'Operate', 'Evolve'])
  assert.equal(FLAPBASE_DESIGN_PILLARS.length, 5)
  assert.equal(RULE_STRENGTHS.length, 7)
  assert.equal(UI_MODES.length, 5)
  assert.equal(CHANGE_SET_STATUSES.length, 8)
  assert.equal(ACTIVATION_POLICIES.length, 3)
  assert.deepEqual(AUDIENCE_STATUSES, ['unresolved', 'resolved', 'empty'])
  assert.equal(Object.keys(ACKNOWLEDGEMENT_LEVELS).length, 5)
  assert.equal(EVOLUTION_CONCEPTS.length, 15)
  assert.equal(EVOLUTION_RELATIONS.length, 9)
  assert.equal(KNOWLEDGE_STATUSES.length, 4)
})

test('ActionDecision & ChangeImpact: evaluateActionAvailability and executeBlueprintAction share one gate scoped to ChangeImpact', () => {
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

  changeSets.acknowledgeChangeSet('cs-alloc-reverse-v2', { actorId: B, role: 'finance_manager', clock })
  assert.equal(evaluateActionAvailability(ctx, reverseCmd, reverseCurrent, { has_reason: true }).allowed, true)
  const execRes = executeBlueprintAction(ctx, reverseCmd, reverseCurrent, { has_reason: true })
  assert.equal(execRes.receipt.result.status, 'reversed')
  assert.deepEqual(execRes.decision.appliedChangeSetRefs, ['cs-alloc-reverse-v2'])
})

test('P0-1 regression: activate_when_ready persists audience and never activates prematurely on unresolved or incomplete audience during action evaluation', () => {
  const clock = createVirtualClock('2026-12-14T09:00:00.000Z')
  const changeSets = createChangeSetStore({ clock })

  // 1. Unresolved audience -> NEVER activates even when evaluateActionDecision() triggers resolveEffectiveChangeSets(clock)
  changeSets.createChangeSet({
    id: 'cs-unresolved',
    title: 'Unresolved audience change',
    reason: 'Must not activate before audience resolution',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_when_ready',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L2',
    changes: ['rule.unresolved@1'],
  })
  changeSets.transitionChangeSet('cs-unresolved', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-unresolved', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-unresolved', 'Scheduled', { clock })

  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: A, kind: 'human', role: 'assignee', authorized: true },
    changeSets,
  })
  evaluateActionDecision(
    ctx,
    { action: 'assignment.start', id: C, idempotency_key: 'p01-1', expected_version: 1, payload: {} },
    { workspace: W, project: P, id: C, status: 'assigned', version: 1 },
    { is_assignee: true },
  )
  assert.equal(changeSets.getChangeSet('cs-unresolved').status, 'Scheduled')
  assert.equal(changeSets.computeChangeSetReadiness('cs-unresolved').blockingReason, 'AUDIENCE_UNRESOLVED')

  // 2. Resolved audience with 1 unacknowledged human + 1 unverified AI -> stays Scheduled during action evaluation
  changeSets.setChangeSetAudience('cs-unresolved', {
    status: 'resolved',
    humanActorIds: [A],
    humanRolesByActorId: { [A]: 'assignee' },
    agentIds: ['ops-agent'],
  }, { clock })
  evaluateActionDecision(
    ctx,
    { action: 'assignment.start', id: C, idempotency_key: 'p01-2', expected_version: 1, payload: {} },
    { workspace: W, project: P, id: C, status: 'assigned', version: 1 },
    { is_assignee: true },
  )
  assert.equal(changeSets.getChangeSet('cs-unresolved').status, 'Scheduled')

  // 3. Once persisted audience satisfies readiness -> activates automatically without passing readinessOptionsById
  changeSets.acknowledgeChangeSet('cs-unresolved', { actorId: A, role: 'assignee', clock })
  changeSets.verifyAgentForChangeSet('cs-unresolved', { agentId: 'ops-agent', definitionVersion: 'v1', scenarioPassed: true, clock })
  const res = changeSets.resolveEffectiveChangeSets(clock)
  assert.equal(res.newlyActivated.length, 1)
  assert.equal(changeSets.getChangeSet('cs-unresolved').status, 'Active')

  // 4. Explicit 'empty' audience allows 0 expected actors
  changeSets.createChangeSet({
    id: 'cs-empty-audience',
    title: 'Internal schema-only change',
    reason: 'No human/AI audience required',
    ruleStrength: 'Procedure',
    activationPolicy: 'activate_when_ready',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L2',
    audience: { status: 'empty' },
    changes: ['rule.empty@1'],
  })
  changeSets.transitionChangeSet('cs-empty-audience', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-empty-audience', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-empty-audience', 'Scheduled', { clock })
  changeSets.resolveEffectiveChangeSets(clock)
  assert.equal(changeSets.getChangeSet('cs-empty-audience').status, 'Active')
})

test('P0-2 regression: forkExecutionContext isolates ChangeSetStore and EvolutionStore so Crossload time travel never mutates live source', () => {
  const liveClock = createVirtualClock('2026-12-12T09:00:00.000Z')
  const changeSets = createChangeSetStore({ clock: liveClock })
  const evolution = createEvolutionStore({ clock: liveClock })

  changeSets.createChangeSet({
    id: 'cs-mon-rollout',
    title: 'Monday rollout',
    reason: 'Scheduled for Dec 14',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_on_schedule',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    changes: ['rule.restock@2'],
  })
  changeSets.transitionChangeSet('cs-mon-rollout', 'Proposed', { clock: liveClock })
  changeSets.transitionChangeSet('cs-mon-rollout', 'Approved', { clock: liveClock })
  changeSets.transitionChangeSet('cs-mon-rollout', 'Scheduled', { clock: liveClock })

  evolution.record({ id: 'obs-live', kind: 'Observation', ruleId: 'rule.restock', authorId: 'staff-1', summary: 'Live observation' })

  const liveCtx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'live',
    clock: liveClock,
    actor: { id: A, kind: 'human', role: 'assignee', authorized: true },
    changeSets,
    evolution,
  })

  // Fork to Crossload and advance Crossload clock to Dec 14
  const crossloadCtx = forkExecutionContext(liveCtx, { initialTimeIso: '2026-12-14T09:00:00.000Z' })
  evaluateActionDecision(
    crossloadCtx,
    { action: 'assignment.start', id: C, idempotency_key: 'xl-1', expected_version: 1, payload: {} },
    { workspace: W, project: P, id: C, status: 'assigned', version: 1 },
    { is_assignee: true },
  )
  crossloadCtx.evolution.record({ id: 'exp-xl', kind: 'Experiment', ruleId: 'rule.restock', authorId: 'ops-agent', authorKind: 'ai_agent', summary: 'Virtual run' })

  // Crossload activated cs-mon-rollout and recorded virtual experiment
  assert.equal(crossloadCtx.changeSets.getChangeSet('cs-mon-rollout').status, 'Active')
  assert.equal(crossloadCtx.evolution.explainRuleHistory('rule.restock').entriesCount, 2)

  // Live source at Dec 12 is 100% untouched
  assert.equal(liveCtx.changeSets.getChangeSet('cs-mon-rollout').status, 'Scheduled')
  assert.equal(liveCtx.evolution.explainRuleHistory('rule.restock').entriesCount, 1)
})

test('P0-3 regression: resolveEffectiveDefinitionSet deduplicates partial overrides and honors pinnedVersions without leaking A@2', () => {
  const clock = createVirtualClock('2026-12-01T00:00:00.000Z')
  const changeSets = createChangeSetStore({ clock })

  // ChangeSet 1 defines A@1 and B@1
  changeSets.createChangeSet({
    id: 'cs-1',
    title: 'Initial A@1 and B@1',
    reason: 'Baseline bundle',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_on_schedule',
    effectiveAt: '2026-12-01T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: ['rule.A@1', 'rule.B@1'],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'] },
  })
  changeSets.transitionChangeSet('cs-1', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-1', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-1', 'Scheduled', { clock })
  changeSets.resolveEffectiveChangeSets(clock)

  // ChangeSet 2 updates only A@2 (so cs-1 stays Active for B@1)
  changeSets.createChangeSet({
    id: 'cs-2',
    title: 'Update A@2 only',
    reason: 'Refine rule A',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_on_schedule',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: ['rule.A@2'],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'] },
  })
  changeSets.transitionChangeSet('cs-2', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-2', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-2', 'Scheduled', { clock })

  clock.setNow('2026-12-14T09:00:00.000Z')
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: A, kind: 'human', role: 'assignee', authorized: true },
    changeSets,
  })
  const cmd = { action: 'assignment.start', id: C, idempotency_key: 'p03-1', expected_version: 1, payload: {} }
  const cur = { workspace: W, project: P, id: C, status: 'assigned', version: 1 }

  // New case (no pin): gets A@2 and B@1, NEVER A@1 + A@2 duplicate
  const newCase = evaluateActionDecision(ctx, cmd, cur, { is_assignee: true })
  assert.deepEqual(newCase.appliedRuleRefs, ['rule.A@2', 'rule.B@1'])

  // In-flight case pinned to A@1: gets strictly A@1 and B@1, NEVER leaks A@2
  const pinnedCase = evaluateActionDecision(ctx, cmd, cur, { is_assignee: true }, new Map(), {
    pinnedVersions: { 'rule.A': 1 },
  })
  assert.deepEqual(pinnedCase.appliedRuleRefs, ['rule.A@1', 'rule.B@1'])
  assert.deepEqual(pinnedCase.appliedChangeSetRefs, ['cs-1'])
})

test('ReadinessEvidence expiration, revocation, latest-wins, and verifierRole enforcement', () => {
  const clock = createVirtualClock('2026-12-14T09:00:00.000Z')
  const store = createChangeSetStore({ clock })
  const cs = store.createChangeSet({
    id: 'cs-l4-ev',
    title: 'L4 evidence lifecycle',
    reason: 'Audit compliance',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_with_actor_gate',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    acknowledgementLevel: 'L4',
    requiredBeforeExecution: true,
    changes: ['rule.safety@2'],
    impact: { audienceRoles: ['operator'] },
  })
  store.transitionChangeSet('cs-l4-ev', 'Proposed', { clock })
  store.transitionChangeSet('cs-l4-ev', 'Approved', { clock })
  store.transitionChangeSet('cs-l4-ev', 'Scheduled', { clock })
  store.resolveEffectiveChangeSets(clock)

  // 1. Non-manager verifierRole on manager_approval is rejected
  const badRole = store.acknowledgeChangeSet('cs-l4-ev', {
    actorId: 'staff-1',
    role: 'operator',
    understood: true,
    practiced: true,
    managerApprovedBy: 'peer-2',
    managerVerifierRole: 'operator',
    clock,
  })
  assert.equal(badRole.satisfied, false)
  assert.deepEqual(badRole.missingEvidence, ['manager_approval'])

  // 2. Valid manager role with expiration date passes before expiry
  const validAck = store.acknowledgeChangeSet('cs-l4-ev', {
    actorId: 'staff-1',
    role: 'operator',
    understood: true,
    practiced: true,
    managerApprovedBy: 'mgr-1',
    managerVerifierRole: 'manager',
    expiresAt: '2026-12-20T00:00:00.000Z',
    clock,
  })
  assert.equal(validAck.satisfied, true)
  assert.equal(store.canExecuteAction({ actorId: 'staff-1', actorKind: 'human', role: 'operator', clock }).allowed, true)

  // 3. After expiresAt passes -> readiness automatically expires and blocks execution
  clock.setNow('2026-12-21T00:00:00.000Z')
  assert.equal(store.canExecuteAction({ actorId: 'staff-1', actorKind: 'human', role: 'operator', clock }).allowed, false)

  // 4. Latest-wins revocation: passed evidence followed by revoked/failed evidence blocks AI agent
  clock.setNow('2026-12-15T00:00:00.000Z')
  store.verifyAgentForChangeSet('cs-l4-ev', {
    agentId: 'agent-1',
    definitionVersion: 'v2',
    definitionDigest: cs.definitionDigest,
    scenarioPassed: true,
    practiced: true,
    managerApprovedBy: 'mgr-1',
    managerVerifierRole: 'manager',
    clock,
  })
  assert.equal(store.canExecuteAction({ actorId: 'agent-1', actorKind: 'ai_agent', role: 'ai_agent', clock }).allowed, true)

  // Append revoked evidence -> latest wins -> blocked
  store.recordReadinessEvidence('cs-l4-ev', {
    actorId: 'agent-1',
    actorKind: 'ai_agent',
    role: 'ai_agent',
    definitionDigest: cs.definitionDigest,
    evidenceType: 'scenario_test',
    result: 'passed',
    revokedAt: '2026-12-15T00:00:00.000Z',
    verifiedAt: '2026-12-15T00:00:01.000Z',
    clock,
  })
  assert.equal(store.canExecuteAction({ actorId: 'agent-1', actorKind: 'ai_agent', role: 'ai_agent', clock }).allowed, false)
})

test('Behavioral E2E (6 cases): Declarative rule change alters actual business decisions across weekend/weekday, pinned v4, unacknowledged human, and verified AI', () => {
  const clock = createVirtualClock('2026-12-01T00:00:00.000Z')
  const changeSets = createChangeSetStore({ clock })

  const ruleV4 = {
    id: 'inventory.replenishment',
    condition: {
      all: [
        { field: 'dayType', operator: 'in', value: ['saturday', 'sunday'] },
        { field: 'stock', operator: 'lte', value: 3 },
      ],
    },
    then: { action: 'restock', threshold: 3, explanationKey: 'replenishment.weekend_v4.restock' },
    otherwise: { action: 'no_restock', threshold: 3, explanationKey: 'replenishment.v4.sufficient' },
  }

  const ruleV5 = {
    id: 'inventory.replenishment',
    condition: {
      all: [
        { field: 'dayType', operator: 'in', value: ['saturday', 'sunday'] },
        { field: 'stock', operator: 'lte', value: 8 },
      ],
    },
    then: { action: 'restock', threshold: 8, explanationKey: 'replenishment.weekend_v5.restock' },
    otherwise: { action: 'no_restock', threshold: 8, explanationKey: 'replenishment.v5.sufficient' },
  }

  // Standalone rule evaluation sanity check
  assert.equal(evaluateRuleDefinition(ruleV4, { dayType: 'saturday', stock: 6 }, clock).outcome.action, 'no_restock')
  assert.equal(evaluateRuleDefinition(ruleV5, { dayType: 'saturday', stock: 6 }, clock).outcome.action, 'restock')

  // v4 baseline Active
  changeSets.createChangeSet({
    id: 'cs-rep-v4',
    title: 'Weekend replenishment v4 (<=3)',
    reason: 'Baseline rule',
    ruleStrength: 'Heuristic',
    activationPolicy: 'activate_on_schedule',
    effectiveAt: '2026-12-01T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: [{ definitionId: 'inventory.replenishment', revision: 4, rule: ruleV4 }],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('cs-rep-v4', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-rep-v4', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-rep-v4', 'Scheduled', { clock })
  changeSets.resolveEffectiveChangeSets(clock)

  // v5 scheduled for Dec 14 with actor gate
  changeSets.createChangeSet({
    id: 'cs-rep-v5',
    title: 'Weekend replenishment v5 (<=8)',
    reason: 'Prevent weekend stockouts',
    ruleStrength: 'Heuristic',
    activationPolicy: 'activate_with_actor_gate',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    changes: [{ definitionId: 'inventory.replenishment', revision: 5, rule: ruleV5 }],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('cs-rep-v5', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-rep-v5', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-rep-v5', 'Scheduled', { clock })

  const cmd = { action: 'assignment.start', id: C, idempotency_key: 'beh-1', expected_version: 1, payload: {} }
  const cur = { workspace: W, project: P, id: C, status: 'assigned', version: 1 }

  const makeCtx = (actor) =>
    createExecutionContext({
      workspaceId: W,
      projectId: P,
      environmentKind: 'crossload',
      clock,
      actor,
      changeSets,
    })

  // Before Dec 14 (Old rule v4):
  // Case 1 (old): Saturday, stock=6 -> no_restock
  const oldSat6 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 6 },
  })
  assert.equal(oldSat6.ruleEvaluations[0].outcome.action, 'no_restock')

  // Case 2 (old): Saturday, stock=2 -> restock
  const oldSat2 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 2 },
  })
  assert.equal(oldSat2.ruleEvaluations[0].outcome.action, 'restock')

  // Case 3 (old): Weekday, stock=6 -> no_restock
  const oldWk6 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'tuesday', stock: 6 },
  })
  assert.equal(oldWk6.ruleEvaluations[0].outcome.action, 'no_restock')

  // Advance to Dec 14 -> v5 activates
  clock.setNow('2026-12-14T09:00:00.000Z')
  changeSets.acknowledgeChangeSet('cs-rep-v5', { actorId: A, role: 'assignee', clock })
  changeSets.verifyAgentForChangeSet('cs-rep-v5', { agentId: 'ops-agent', definitionVersion: 'v5', scenarioPassed: true, clock })

  // Case 1 (new): Saturday, stock=6 -> restock (behavior flipped!)
  const newSat6 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 6 },
  })
  assert.equal(newSat6.allowed, true)
  assert.equal(newSat6.ruleEvaluations[0].revision, 5)
  assert.equal(newSat6.ruleEvaluations[0].outcome.action, 'restock')

  // Case 2 (new): Saturday, stock=2 -> restock
  const newSat2 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 2 },
  })
  assert.equal(newSat2.ruleEvaluations[0].outcome.action, 'restock')

  // Case 3 (new): Weekday, stock=6 -> no_restock
  const newWk6 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'tuesday', stock: 6 },
  })
  assert.equal(newWk6.ruleEvaluations[0].outcome.action, 'no_restock')

  // Case 4: In-flight case pinned to v4 keeps old behavior (Saturday, stock=6 -> no_restock)
  const pinnedV4 = evaluateActionDecision(makeCtx({ id: A, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    pinnedVersions: { 'inventory.replenishment': 4 },
    ruleInputs: { dayType: 'saturday', stock: 6 },
  })
  assert.equal(pinnedV4.ruleEvaluations[0].revision, 4)
  assert.equal(pinnedV4.ruleEvaluations[0].outcome.action, 'no_restock')

  // Case 5: Unacknowledged human staff B is blocked on affected action
  const unackStaff = evaluateActionDecision(makeCtx({ id: B, kind: 'human', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 6 },
  })
  assert.equal(unackStaff.allowed, false)
  assert.equal(unackStaff.reasons[0].code, 'CHANGE_SET_ACK_REQUIRED')

  // Case 6: Verified AI agent executes under new v5 rule
  const verifiedAi = evaluateActionDecision(makeCtx({ id: 'ops-agent', kind: 'ai_agent', role: 'assignee', authorized: true }), cmd, cur, { is_assignee: true }, new Map(), {
    ruleInputs: { dayType: 'saturday', stock: 6 },
  })
  assert.equal(verifiedAi.allowed, true)
  assert.equal(verifiedAi.ruleEvaluations[0].revision, 5)
  assert.equal(verifiedAi.ruleEvaluations[0].outcome.action, 'restock')
})

test('P0-4 regression: pinned in-flight case (keep_previous) is allowed for unacknowledged v2 staff, while Mandatory v2 still blocks immediately', () => {
  const clock = createVirtualClock('2026-12-01T00:00:00.000Z')
  const changeSets = createChangeSetStore({ clock })

  changeSets.createChangeSet({
    id: 'cs-v1',
    title: 'Baseline v1',
    reason: 'Initial policy',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_on_schedule',
    effectiveAt: '2026-12-01T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    changes: ['rule.shipping@1'],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('cs-v1', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-v1', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-v1', 'Scheduled', { clock })
  changeSets.resolveEffectiveChangeSets(clock)

  changeSets.createChangeSet({
    id: 'cs-v2',
    title: 'Updated Policy v2',
    reason: 'New workflow for new cases',
    ruleStrength: 'Policy',
    activationPolicy: 'activate_with_actor_gate',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    inFlightPolicy: 'keep_previous',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    changes: ['rule.shipping@2'],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('cs-v2', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-v2', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-v2', 'Scheduled', { clock })

  clock.setNow('2026-12-14T09:00:00.000Z')
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    clock,
    actor: { id: B, kind: 'human', role: 'assignee', authorized: true },
    changeSets,
  })
  const cmd = { action: 'assignment.start', id: C, idempotency_key: 'pin-1', expected_version: 1, payload: {} }
  const cur = { workspace: W, project: P, id: C, status: 'assigned', version: 1 }

  // Unpinned new case is blocked for unacknowledged staff B
  const unpinned = evaluateActionDecision(ctx, cmd, cur, { is_assignee: true })
  assert.equal(unpinned.allowed, false)
  assert.equal(unpinned.reasons[0].code, 'CHANGE_SET_ACK_REQUIRED')

  // In-flight case pinned to v1 is ALLOWED for staff B because v2 does not apply to this pinned case
  const pinnedV1 = evaluateActionDecision(ctx, cmd, cur, { is_assignee: true }, new Map(), {
    pinnedVersions: { 'rule.shipping': 1 },
  })
  assert.equal(pinnedV1.allowed, true)
  assert.deepEqual(pinnedV1.appliedRuleRefs, ['rule.shipping@1'])
  assert.deepEqual(pinnedV1.appliedChangeSetRefs, ['cs-v1'])

  // Mandatory safety/legal rule overrides keep_previous and blocks even pinned cases until acknowledged
  changeSets.createChangeSet({
    id: 'cs-mandatory-v3',
    title: 'Mandatory legal compliance v3',
    reason: 'Immediate regulatory requirement',
    ruleStrength: 'Mandatory',
    activationPolicy: 'activate_with_actor_gate',
    effectiveAt: '2026-12-14T00:00:00.000Z',
    inFlightPolicy: 'apply_immediately',
    acknowledgementLevel: 'L2',
    requiredBeforeExecution: true,
    changes: ['rule.shipping@3'],
    impact: { blueprintRefs: ['assignment'], actionRefs: ['assignment.start'], audienceRoles: ['assignee'] },
  })
  changeSets.transitionChangeSet('cs-mandatory-v3', 'Proposed', { clock })
  changeSets.transitionChangeSet('cs-mandatory-v3', 'Approved', { clock })
  changeSets.transitionChangeSet('cs-mandatory-v3', 'Scheduled', { clock })

  const pinnedUnderMandatory = evaluateActionDecision(ctx, cmd, cur, { is_assignee: true }, new Map(), {
    pinnedVersions: { 'rule.shipping': 1 },
  })
  assert.equal(pinnedUnderMandatory.allowed, false)
  assert.equal(pinnedUnderMandatory.reasons[0].code, 'CHANGE_SET_ACK_REQUIRED')
})

test('P0-4: setup.mjs connects 092-095 idempotent migrations for upgrading older 092 databases', () => {
  const setupSrc = readFileSync(resolve(import.meta.dirname, '../packages/self-host/setup.mjs'), 'utf8')
  for (const file of [
    'schema/092_business_blueprints-platform.sql',
    'schema/093_shared_understanding-platform.sql',
    'schema/094_readiness_evidence-platform.sql',
    'schema/095_evolution_graph-platform.sql',
  ]) {
    assert.ok(setupSrc.includes(file), `Expected ${file} in setup.mjs`)
  }

  const sql093 = readFileSync(resolve(import.meta.dirname, '../packages/self-host/schema/093_shared_understanding-platform.sql'), 'utf8')
  const sql094 = readFileSync(resolve(import.meta.dirname, '../packages/self-host/schema/094_readiness_evidence-platform.sql'), 'utf8')
  const sql095 = readFileSync(resolve(import.meta.dirname, '../packages/self-host/schema/095_evolution_graph-platform.sql'), 'utf8')

  assert.ok(sql093.includes('ALTER TABLE IF EXISTS platform.bp_change_sets'))
  assert.ok(sql093.includes('audience_status'))
  assert.ok(sql094.includes('CREATE TABLE IF NOT EXISTS platform.bp_readiness_evidences'))
  assert.ok(sql094.includes('expires_at'))
  assert.ok(sql094.includes('revoked_at'))
  assert.ok(sql095.includes('ALTER TABLE IF EXISTS platform.bp_evolution_records'))
  assert.ok(sql095.includes('CREATE TABLE IF NOT EXISTS platform.bp_evolution_relations'))
})
