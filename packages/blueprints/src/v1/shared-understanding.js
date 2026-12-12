import { createHash } from 'node:crypto'
import { actions, canonical, prepare } from './engine.js'

/**
 * Flapbase's 5 Fundamental Design Pillars & Build / Operate / Evolve triad.
 */
export const FLAPBASE_CAPABILITIES = Object.freeze(['Build', 'Operate', 'Evolve'])

export const FLAPBASE_DESIGN_PILLARS = Object.freeze([
  Object.freeze({
    id: 'single_source_of_truth',
    name: 'Single Source of Truth',
    meaning: 'Manage each business fact, schema, rule, and workflow from a single canonical definition.',
  }),
  Object.freeze({
    id: 'shared_understanding',
    name: 'Shared Understanding',
    meaning: 'Align humans and AI on business purpose, current rules, rationale, and upcoming changes.',
  }),
  Object.freeze({
    id: 'unified_execution',
    name: 'Unified Execution',
    meaning: 'Execute the same business definition across humans, AI agents, and robotics via role-appropriate projections.',
  }),
  Object.freeze({
    id: 'continuous_evolution',
    name: 'Continuous Evolution',
    meaning: 'Turn frontline observations and AI insights into tested proposals, controlled rollouts, and measured improvements.',
  }),
  Object.freeze({
    id: 'environment_independence',
    name: 'Environment Independence',
    meaning: 'Run identical applications in live production and in the Crossload virtual execution environment.',
  }),
])

export const RULE_STRENGTHS = Object.freeze([
  'Principle',
  'Mandatory',
  'Invariant',
  'Policy',
  'Procedure',
  'Heuristic',
  'Experiment',
])

export const RULE_STRENGTH_GOVERNANCE = Object.freeze({
  Principle: Object.freeze({ changeAuthority: 'executive', enforcement: 'mandatory', overridePolicy: 'forbidden', overlayOverridable: false }),
  Mandatory: Object.freeze({ changeAuthority: 'compliance_specialist', enforcement: 'mandatory', overridePolicy: 'forbidden', overlayOverridable: false }),
  Invariant: Object.freeze({ changeAuthority: 'architecture_verified', enforcement: 'mandatory', overridePolicy: 'forbidden', overlayOverridable: false }),
  Policy: Object.freeze({ changeAuthority: 'authorized_approver', enforcement: 'required', overridePolicy: 'approval_required', overlayOverridable: true }),
  Procedure: Object.freeze({ changeAuthority: 'frontline_improvement', enforcement: 'recommended', overridePolicy: 'allowed', overlayOverridable: true }),
  Heuristic: Object.freeze({ changeAuthority: 'hypothesis_testing', enforcement: 'recommended', overridePolicy: 'allowed', overlayOverridable: true }),
  Experiment: Object.freeze({ changeAuthority: 'time_bounded_trial', enforcement: 'optional', overridePolicy: 'allowed', overlayOverridable: true }),
})

export const UI_MODES = Object.freeze(['Standard', 'Guided', 'Professional', 'Mobile', 'Management'])
export const EXECUTOR_KINDS = Object.freeze(['human', 'ai_agent', 'robot'])

export const CHANGE_SET_STATUSES = Object.freeze([
  'Draft',
  'Proposed',
  'Approved',
  'Scheduled',
  'Active',
  'Superseded',
  'Withdrawn',
  'Suspended',
])

export const ACTIVATION_POLICIES = Object.freeze([
  'activate_on_schedule',
  'activate_with_actor_gate',
  'activate_when_ready',
])

export const AUDIENCE_STATUSES = Object.freeze([
  'unresolved',
  'resolved',
  'empty',
])

const ALLOWED_CHANGE_SET_TRANSITIONS = Object.freeze({
  Draft: ['Proposed', 'Withdrawn'],
  Proposed: ['Approved', 'Withdrawn', 'Draft'],
  Approved: ['Scheduled', 'Active', 'Withdrawn'],
  Scheduled: ['Active', 'Withdrawn', 'Suspended'],
  Active: ['Superseded', 'Suspended'],
  Suspended: ['Active', 'Withdrawn', 'Superseded'],
  Superseded: [],
  Withdrawn: [],
})

export const ACKNOWLEDGEMENT_LEVELS = Object.freeze({
  L0: Object.freeze({ level: 'L0', label: 'Auto-applied', requiredHumanEvidence: [], requiredAgentEvidence: [], requiredRobotEvidence: [] }),
  L1: Object.freeze({ level: 'L1', label: 'Notification only', requiredHumanEvidence: [], requiredAgentEvidence: [], requiredRobotEvidence: [] }),
  L2: Object.freeze({
    level: 'L2',
    label: 'Acknowledgement required',
    requiredHumanEvidence: ['acknowledgement'],
    requiredAgentEvidence: ['scenario_test'],
    requiredRobotEvidence: ['scenario_test'],
  }),
  L3: Object.freeze({
    level: 'L3',
    label: 'Comprehension check required',
    requiredHumanEvidence: ['acknowledgement', 'comprehension_test'],
    requiredAgentEvidence: ['scenario_test'],
    requiredRobotEvidence: ['scenario_test'],
  }),
  L4: Object.freeze({
    level: 'L4',
    label: 'Practical / Crossload & manager sign-off required',
    requiredHumanEvidence: ['acknowledgement', 'comprehension_test', 'practice', 'manager_approval'],
    requiredAgentEvidence: ['scenario_test', 'practice', 'manager_approval'],
    requiredRobotEvidence: ['scenario_test', 'practice', 'manager_approval'],
  }),
})

export const READINESS_EVIDENCE_TYPES = Object.freeze([
  'acknowledgement',
  'comprehension_test',
  'scenario_test',
  'practice',
  'manager_approval',
])

const DEFAULT_MANAGER_VERIFIER_ROLES = Object.freeze([
  'manager',
  'admin',
  'owner',
  'supervisor',
  'finance_manager',
  'ops_manager',
])

export const EVOLUTION_CONCEPTS = Object.freeze([
  'Purpose',
  'Vision',
  'Principle',
  'Goal',
  'Strategy',
  'Hypothesis',
  'Observation',
  'Insight',
  'Knowledge',
  'Proposal',
  'Experiment',
  'Evaluation',
  'Decision',
  'Revision',
  'Contribution',
])

export const EVOLUTION_RELATIONS = Object.freeze([
  'supports',
  'contradicts',
  'derived_from',
  'addresses',
  'tests',
  'evaluates',
  'implements',
  'supersedes',
  'contributes_to',
])

export const KNOWLEDGE_STATUSES = Object.freeze(['supported', 'provisional', 'contested', 'deprecated'])

const REASON_CATALOG = Object.freeze({
  FORBIDDEN: { ruleRef: 'policy.role_authorization', messageKey: 'action.forbidden.role_or_scope' },
  INVALID_TRANSITION: { ruleRef: 'lifecycle.state_matrix', messageKey: 'action.invalid_transition.state_mismatch' },
  STALE_VERSION: { ruleRef: 'concurrency.optimistic_lock', messageKey: 'action.stale_version.reload_required' },
  SELF_APPROVAL: { ruleRef: 'invariant.independent_approval', messageKey: 'action.denied.self_approval_forbidden' },
  OVER_RECEIVABLE: { ruleRef: 'invariant.receivable_balance', messageKey: 'action.denied.exceeds_receivable_outstanding' },
  OVER_PAYMENT: { ruleRef: 'invariant.payment_available', messageKey: 'action.denied.exceeds_payment_available' },
  MISSING_EVIDENCE: { ruleRef: 'invariant.completion_evidence', messageKey: 'action.denied.evidence_required' },
  MISSING_REASON: { ruleRef: 'invariant.audit_reason', messageKey: 'action.denied.reason_required' },
  UNCONFIRMED: { ruleRef: 'invariant.payment_confirmed', messageKey: 'action.denied.payment_not_confirmed' },
  CHANGE_SET_ACK_REQUIRED: { ruleRef: 'shared_understanding.readiness_gate', messageKey: 'action.denied.change_set_acknowledgement_required' },
})

function defaultClock() {
  return {
    kind: 'system',
    now: () => new Date().toISOString(),
    systemNow: () => new Date().toISOString(),
  }
}

export function computeDefinitionDigest(payload) {
  return createHash('sha256').update(canonical(payload)).digest('hex')
}

function normalizeChangeEntry(entry) {
  if (typeof entry === 'string') {
    const [definitionId, revStr] = entry.split('@')
    return {
      definitionId: definitionId.trim(),
      revision: revStr && /^\d+$/.test(revStr) ? Number(revStr) : 1,
      rule: null,
    }
  }
  return {
    definitionId: String(entry.definitionId),
    revision: Number(entry.revision ?? 1),
    rule: entry.rule ? structuredClone(entry.rule) : null,
  }
}

function normalizeAudience(spec, clk, prevRevision = 0) {
  if (!spec) {
    return {
      status: 'unresolved',
      humanActorIds: [],
      humanRolesByActorId: {},
      expectedByRole: {},
      agentIds: [],
      robotIds: [],
      audienceRevision: prevRevision,
      resolvedAt: null,
    }
  }
  const humanActorIds = [...new Set(spec.humanActorIds ?? [])]
  const humanRolesByActorId = { ...(spec.humanRolesByActorId ?? {}) }
  const expectedByRole = { ...(spec.expectedByRole ?? {}) }
  const agentIds = [...new Set(spec.agentIds ?? [])]
  const robotIds = [...new Set(spec.robotIds ?? [])]
  const hasTargets =
    humanActorIds.length > 0 ||
    Object.values(expectedByRole).some((n) => Number(n) > 0) ||
    agentIds.length > 0 ||
    robotIds.length > 0

  const status = spec.status ?? (hasTargets ? 'resolved' : 'unresolved')
  if (!AUDIENCE_STATUSES.includes(status)) {
    throw new Error(`UNKNOWN_AUDIENCE_STATUS:${status}`)
  }
  return {
    status,
    humanActorIds,
    humanRolesByActorId,
    expectedByRole,
    agentIds,
    robotIds,
    audienceRevision: spec.audienceRevision ?? (status === 'unresolved' ? prevRevision : prevRevision + 1),
    resolvedAt: status === 'unresolved' ? null : (spec.resolvedAt ?? clk.now()),
  }
}

function evaluateConditionNode(node, inputs, evaluatedConditions) {
  if (!node || typeof node !== 'object') return false
  if (Array.isArray(node.all)) {
    let result = true
    for (const child of node.all) {
      if (!evaluateConditionNode(child, inputs, evaluatedConditions)) result = false
    }
    return result
  }
  if (Array.isArray(node.any)) {
    let result = false
    for (const child of node.any) {
      if (evaluateConditionNode(child, inputs, evaluatedConditions)) result = true
    }
    return result
  }
  if (node.not) {
    return !evaluateConditionNode(node.not, inputs, evaluatedConditions)
  }

  const field = node.field
  const operator = node.operator
  const expected = node.value
  const actual = Object.hasOwn(inputs, field) ? inputs[field] : undefined
  let passed = false

  switch (operator) {
    case 'eq':
      passed = actual === expected
      break
    case 'neq':
      passed = actual !== expected
      break
    case 'gt':
      passed = typeof actual === 'number' && typeof expected === 'number' && actual > expected
      break
    case 'gte':
      passed = typeof actual === 'number' && typeof expected === 'number' && actual >= expected
      break
    case 'lt':
      passed = typeof actual === 'number' && typeof expected === 'number' && actual < expected
      break
    case 'lte':
      passed = typeof actual === 'number' && typeof expected === 'number' && actual <= expected
      break
    case 'in':
      passed = Array.isArray(expected) && expected.includes(actual)
      break
    case 'not_in':
      passed = Array.isArray(expected) && !expected.includes(actual)
      break
    default:
      throw new Error(`UNKNOWN_RULE_OPERATOR:${operator}`)
  }

  evaluatedConditions.push({ field, operator, expected, actual, passed })
  return passed
}

/**
 * Deterministic declarative rule evaluator.
 * Proves that changing a rule definition changes actual business decisions & explanations.
 */
export function evaluateRuleDefinition(ruleDef, inputs = {}, clock = defaultClock()) {
  if (!ruleDef || typeof ruleDef !== 'object') {
    throw new Error('INVALID_RULE_DEFINITION')
  }
  const evaluatedConditions = []
  const matched = ruleDef.condition ? evaluateConditionNode(ruleDef.condition, inputs, evaluatedConditions) : true
  return {
    ruleId: ruleDef.id ?? ruleDef.definitionId ?? 'unknown',
    revision: ruleDef.revision ?? null,
    matched,
    inputs: structuredClone(inputs),
    evaluatedConditions,
    outcome: matched ? structuredClone(ruleDef.then ?? null) : structuredClone(ruleDef.otherwise ?? null),
    explanationKey: matched
      ? (ruleDef.explanationKey ?? ruleDef.then?.explanationKey ?? 'rule.matched')
      : (ruleDef.otherwiseExplanationKey ?? ruleDef.otherwise?.explanationKey ?? 'rule.not_matched'),
    evaluatedAt: clock.now(),
  }
}

/**
 * Unified Action Decision evaluator used by UI, "?" contextual help, chat support, MCP, and executeBlueprintAction().
 * Guarantees 100% consistency between explanation and execution.
 */
export function evaluateActionDecision(context, command, current, facts, receipts = new Map(), options = {}) {
  const actionDef = Object.hasOwn(actions, command.action) ? actions[command.action] : null
  const blueprintId = command.action.split('.')[0] ?? 'unknown'
  const clock = context.clock ?? defaultClock()
  const changeSetStore = options.changeSetStore ?? context.changeSets ?? null
  const evolutionStore = options.evolutionStore ?? context.evolution ?? null

  let appliedChangeSetRefs = []
  let appliedRuleRefs = []
  let effectiveDefinitions = []
  let resolvedDefinitionVersion = context.definitionVersion ?? 'v1'

  const pinnedVersions = { ...(options.pinnedVersions ?? {}) }
  if (options.definitionId && options.pinnedVersion !== undefined && options.pinnedVersion !== null) {
    pinnedVersions[options.definitionId] = options.pinnedVersion
  }

  if (changeSetStore) {
    changeSetStore.resolveEffectiveChangeSets(clock)
    const defSet = changeSetStore.resolveEffectiveDefinitionSet({
      businessTime: clock.now(),
      pinnedVersions,
      action: command.action,
      blueprintId,
      clock,
    })
    effectiveDefinitions = defSet.definitions
    appliedRuleRefs = defSet.appliedRuleRefs
    appliedChangeSetRefs = defSet.appliedChangeSetRefs

    if (options.definitionId) {
      const eff = defSet.byId[options.definitionId] ?? changeSetStore.resolveEffectiveDefinition({
        definitionId: options.definitionId,
        businessTime: clock.now(),
        pinnedVersion: pinnedVersions[options.definitionId] ?? null,
      })
      if (eff) resolvedDefinitionVersion = `${eff.definitionId}@${eff.revision}`
    }
  }

  const ruleEvaluations = []
  if (options.ruleInputs && effectiveDefinitions.length > 0) {
    for (const def of effectiveDefinitions) {
      if (def.rule) {
        ruleEvaluations.push(
          evaluateRuleDefinition(
            { ...def.rule, id: def.rule.id ?? def.definitionId, revision: def.revision },
            options.ruleInputs,
            clock,
          ),
        )
      }
    }
  }

  const level1Operation = {
    action: command.action,
    blueprintId,
    intent: options.intent ?? `Execute ${command.action} on ${blueprintId}`,
    semanticDescription:
      options.semanticDescription ??
      (actionDef
        ? `Transitions ${blueprintId} from [${actionDef.from_states.join(', ')}] to '${actionDef.to}' (effect: ${actionDef.effect}).`
        : `Unknown action '${command.action}'.`),
    requiredRole: actionDef?.role ?? null,
    expectedOutcome: actionDef ? { status: actionDef.to, event: actionDef.event, effect: actionDef.effect } : null,
  }

  const level3Background = evolutionStore && options.ruleId
    ? evolutionStore.explainRuleHistory(options.ruleId)
    : null

  const base = {
    action: command.action,
    blueprintId,
    intent: level1Operation.intent,
    semanticDescription: level1Operation.semanticDescription,
    requiredRole: level1Operation.requiredRole,
    expectedOutcome: level1Operation.expectedOutcome,
    definitionVersion: resolvedDefinitionVersion,
    effectiveDefinitions,
    appliedRuleRefs,
    appliedChangeSetRefs,
    ruleEvaluations,
    guidanceRefs: options.guidanceRefs ?? [`guidance.${blueprintId}`, `guidance.${command.action}`],
    uiModes: options.uiModes ?? [...UI_MODES],
  }

  if (!actionDef) {
    return {
      ...base,
      allowed: false,
      reasons: [{ code: 'UNKNOWN_ACTION', ruleRef: 'catalog.actions', messageKey: 'action.unknown', parameters: { action: command.action } }],
      nextActions: [],
      requiredAcknowledgements: [],
      explanation: { level1Operation, level2Decision: { allowed: false, blockingCodes: ['UNKNOWN_ACTION'], ruleEvaluations }, level3Background },
    }
  }

  // 1. Evaluate Shared Understanding readiness gate scoped to this action/blueprint & Effective Definition Set
  const requiredAcknowledgements = []
  if (changeSetStore) {
    const actorKind = context.actor.kind ?? 'human'
    const gate = changeSetStore.canExecuteAction({
      actorId: context.actor.id,
      actorKind,
      role: context.actor.role,
      action: command.action,
      blueprintId,
      pinnedVersions,
      effectiveDefinitions,
      clock,
    })
    if (!gate.allowed) {
      for (const b of gate.blockingChangeSets) requiredAcknowledgements.push(b)
    }
  }

  // 2. Evaluate deterministic Blueprint engine (RBAC, idempotency, version, transition, guards)
  const engineCtx = {
    workspace: context.workspaceId,
    project: context.projectId,
    actor: context.actor.id,
    role: context.actor.role,
    authorized: context.actor.authorized ?? true,
    internal: context.actor.internal ?? context.actor.role === 'ledger',
  }

  const reasons = []
  const nextActions = []

  if (requiredAcknowledgements.length > 0) {
    for (const req of requiredAcknowledgements) {
      reasons.push({
        code: 'CHANGE_SET_ACK_REQUIRED',
        ruleRef: REASON_CATALOG.CHANGE_SET_ACK_REQUIRED.ruleRef,
        messageKey: REASON_CATALOG.CHANGE_SET_ACK_REQUIRED.messageKey,
        parameters: {
          changeSetId: req.changeSetId,
          title: req.title,
          acknowledgementLevel: req.acknowledgementLevel,
          missingEvidence: req.missingEvidence,
        },
      })
      nextActions.push({
        action: `changeset.acknowledge:${req.changeSetId}`,
        kind: 'shared_understanding_gate',
        executable: true,
        role: context.actor.role,
        label: `Complete required readiness (${req.missingEvidence.join(', ')}) for ${req.title}`,
      })
    }
  }

  let planned = null
  try {
    planned = prepare(engineCtx, command, current, facts, receipts)
  } catch (err) {
    const code = err instanceof Error ? err.message : 'UNKNOWN_ERROR'
    const meta = REASON_CATALOG[code] ?? {
      ruleRef: `guard.${actionDef.guard}`,
      messageKey: `action.denied.${code.toLowerCase()}`,
    }
    reasons.push({
      code,
      ruleRef: meta.ruleRef,
      messageKey: meta.messageKey,
      parameters: {
        action: command.action,
        currentStatus: current.status,
        allowedFromStates: actionDef.from_states,
        actorRole: context.actor.role,
        requiredRole: actionDef.role,
        ...(options.parameters ?? {}),
      },
    })
    if (code === 'FORBIDDEN' && context.actor.role !== actionDef.role) {
      nextActions.push({
        action: command.action,
        kind: 'role_handoff',
        executableByCurrentActor: false,
        role: actionDef.role,
        label: `Hand off ${command.action} to ${actionDef.role}`,
      })
    } else if (code === 'SELF_APPROVAL') {
      nextActions.push({
        action: command.action,
        kind: 'independent_approver_handoff',
        executableByCurrentActor: false,
        role: actionDef.role,
        label: `Request an independent ${actionDef.role} to execute ${command.action}`,
      })
    } else if (code === 'STALE_VERSION') {
      nextActions.push({
        action: `${blueprintId}.reload`,
        kind: 'state_refresh',
        executableByCurrentActor: true,
        role: context.actor.role,
        label: 'Reload latest record version before retrying',
      })
    }
  }

  const allowed = reasons.length === 0
  if (allowed) {
    nextActions.push({
      action: command.action,
      kind: 'registered_action',
      executableByCurrentActor: true,
      role: actionDef.role,
      label: `Execute ${command.action}`,
    })
  }

  return {
    ...base,
    allowed,
    reasons,
    nextActions,
    requiredAcknowledgements,
    planned: allowed ? planned : null,
    explanation: {
      level1Operation,
      level2Decision: {
        allowed,
        currentStatus: current.status,
        appliedRuleRefs,
        appliedChangeSetRefs,
        ruleEvaluations,
        blockingCodes: reasons.map((r) => r.code),
        requiredAcknowledgements,
      },
      level3Background,
    },
  }
}

/**
 * Backward-compatible alias for evaluateActionDecision().
 */
export function evaluateActionAvailability(context, command, current, facts, receipts = new Map(), options = {}) {
  return evaluateActionDecision(context, command, current, facts, receipts, options)
}

/**
 * ChangeSet lifecycle, Effective Definition Set Resolver, persisted ChangeSetAudience,
 * ReadinessEvidence (expiration/revocation/verifierRole), 3 activation policies, and snapshot/fork isolation.
 */
export function createChangeSetStore({ clock: storeClock, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const changeSets = new Map()
  const evidences = new Map() // changeSetId -> ReadinessEvidence[]

  if (initialState) {
    for (const rec of initialState.changeSets ?? []) {
      changeSets.set(rec.id, structuredClone(rec))
    }
    for (const [csId, list] of initialState.evidences ?? []) {
      evidences.set(csId, structuredClone(list))
    }
  }

  function requiredEvidenceTypesFor(ackLevel, actorKind) {
    const spec = ACKNOWLEDGEMENT_LEVELS[ackLevel]
    if (actorKind === 'ai_agent') return spec.requiredAgentEvidence
    if (actorKind === 'robot') return spec.requiredRobotEvidence
    return spec.requiredHumanEvidence
  }

  function evaluateActorReadiness(rec, actorId, actorKind, clock = null) {
    const required = requiredEvidenceTypesFor(rec.acknowledgementLevel, actorKind)
    if (required.length === 0) return { satisfied: true, missingEvidence: [] }
    const nowMs = Date.parse(getClock(clock).now())
    const allForActor = (evidences.get(rec.id) ?? [])
      .map((e, index) => ({ ...e, _index: index }))
      .filter(
        (e) =>
          e.actorId === actorId &&
          e.actorKind === actorKind &&
          e.definitionDigest === rec.definitionDigest,
      )

    const allowedManagerRoles = rec.managerVerifierRoles ?? DEFAULT_MANAGER_VERIFIER_ROLES
    const missing = []

    for (const reqType of required) {
      const ofType = allForActor
        .filter((e) => e.evidenceType === reqType)
        .sort((a, b) => Date.parse(b.verifiedAt) - Date.parse(a.verifiedAt) || b._index - a._index)
      const latest = ofType[0]
      if (!latest) {
        missing.push(reqType)
        continue
      }
      if (latest.result !== 'passed') {
        missing.push(reqType)
        continue
      }
      if (latest.revokedAt && Date.parse(latest.revokedAt) <= nowMs) {
        missing.push(reqType)
        continue
      }
      if (latest.expiresAt && Date.parse(latest.expiresAt) <= nowMs) {
        missing.push(reqType)
        continue
      }
      if (reqType === 'manager_approval') {
        if (!latest.verifiedBy || latest.verifiedBy === actorId) {
          missing.push(reqType)
          continue
        }
        if (latest.verifierRole && !allowedManagerRoles.includes(latest.verifierRole)) {
          missing.push(reqType)
          continue
        }
      }
    }
    return { satisfied: missing.length === 0, missingEvidence: missing }
  }

  return {
    snapshot() {
      return {
        changeSets: [...changeSets.values()].map((r) => structuredClone(r)),
        evidences: [...evidences.entries()].map(([id, list]) => [id, structuredClone(list)]),
      }
    },

    fork({ clock } = {}) {
      return createChangeSetStore({
        clock: clock ?? storeClock,
        initialState: this.snapshot(),
      })
    },

    createChangeSet(spec) {
      if (!spec.id || !spec.title || !spec.reason) {
        throw new Error('INVALID_CHANGE_SET: id, title, and reason are required')
      }
      const ruleStrength = spec.ruleStrength ?? 'Policy'
      if (!RULE_STRENGTHS.includes(ruleStrength)) {
        throw new Error(`UNKNOWN_RULE_STRENGTH:${ruleStrength}`)
      }
      if (spec.isOverlayOverride && !RULE_STRENGTH_GOVERNANCE[ruleStrength].overlayOverridable) {
        throw new Error(`IMMUTABLE_RULE_STRENGTH_OVERRIDE_FORBIDDEN:${ruleStrength}`)
      }
      const ackLevel = spec.acknowledgementLevel ?? 'L2'
      if (!Object.hasOwn(ACKNOWLEDGEMENT_LEVELS, ackLevel)) {
        throw new Error(`UNKNOWN_ACK_LEVEL:${ackLevel}`)
      }
      const activationPolicy = spec.activationPolicy ?? 'activate_with_actor_gate'
      if (!ACTIVATION_POLICIES.includes(activationPolicy)) {
        throw new Error(`UNKNOWN_ACTIVATION_POLICY:${activationPolicy}`)
      }
      const clk = getClock(spec.clock)
      const normalizedChanges = (spec.changes ?? []).map(normalizeChangeEntry)
      const impact = {
        blueprintRefs: [...(spec.impact?.blueprintRefs ?? [])],
        actionRefs: [...(spec.impact?.actionRefs ?? [])],
        workflowRefs: [...(spec.impact?.workflowRefs ?? [])],
        surfaceRefs: [...(spec.impact?.surfaceRefs ?? [])],
        audienceRoles: [...(spec.impact?.audienceRoles ?? spec.audienceRoles ?? [])],
        organizationRefs: [...(spec.impact?.organizationRefs ?? [])],
        locationRefs: [...(spec.impact?.locationRefs ?? [])],
      }
      const audience = normalizeAudience(spec.audience, clk, 0)
      const definitionDigest = computeDefinitionDigest({
        id: spec.id,
        ruleStrength,
        changes: normalizedChanges,
        diffSummary: spec.diffSummary ?? [],
        inFlightPolicy: spec.inFlightPolicy ?? 'keep_previous',
      })
      const record = {
        id: spec.id,
        title: spec.title,
        reason: spec.reason,
        purposeRef: spec.purposeRef ?? null,
        goalRef: spec.goalRef ?? null,
        ruleStrength,
        governance: RULE_STRENGTH_GOVERNANCE[ruleStrength],
        status: 'Draft',
        activationPolicy,
        effectiveAt: spec.effectiveAt ?? null,
        inFlightPolicy: spec.inFlightPolicy ?? 'keep_previous',
        definitionDigest,
        changes: normalizedChanges,
        diffSummary: structuredClone(spec.diffSummary ?? []),
        audienceRoles: [...impact.audienceRoles],
        impact,
        audience,
        managerVerifierRoles: spec.managerVerifierRoles ? [...spec.managerVerifierRoles] : null,
        acknowledgementLevel: ackLevel,
        requiredBeforeExecution: Boolean(spec.requiredBeforeExecution),
        evaluation: spec.evaluation ? structuredClone(spec.evaluation) : null,
        proposalRef: spec.proposalRef ?? null,
        recordedAt: clk.systemNow(),
        history: [{ status: 'Draft', occurredAt: spec.createdAt ?? clk.now(), recordedAt: clk.systemNow(), by: spec.createdBy ?? 'system' }],
      }
      changeSets.set(record.id, record)
      evidences.set(record.id, [])
      return structuredClone(record)
    },

    getChangeSet(id) {
      const rec = changeSets.get(id)
      return rec ? structuredClone(rec) : null
    },

    setChangeSetAudience(id, audienceSpec, { clock } = {}) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const clk = getClock(clock)
      rec.audience = normalizeAudience(audienceSpec, clk, rec.audience?.audienceRevision ?? 0)
      return structuredClone(rec.audience)
    },

    transitionChangeSet(id, nextStatus, meta = {}) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const allowed = ALLOWED_CHANGE_SET_TRANSITIONS[rec.status] ?? []
      if (!allowed.includes(nextStatus)) {
        throw new Error(`INVALID_CHANGE_SET_TRANSITION:${rec.status}->${nextStatus}`)
      }
      if (nextStatus === 'Scheduled' && !(meta.effectiveAt ?? rec.effectiveAt)) {
        throw new Error('EFFECTIVE_AT_REQUIRED_FOR_SCHEDULED')
      }
      const clk = getClock(meta.clock)
      rec.status = nextStatus
      if (meta.effectiveAt) rec.effectiveAt = meta.effectiveAt
      rec.history.push({
        status: nextStatus,
        occurredAt: meta.at ?? clk.now(),
        recordedAt: clk.systemNow(),
        by: meta.actorId ?? 'system',
      })
      return structuredClone(rec)
    },

    /**
     * Append-only ReadinessEvidence recorder for humans, AI agents, and robots.
     * Supports definitionDigest pinning, verifierRole, scenarioVersion, expiresAt, and revokedAt.
     */
    recordReadinessEvidence(changeSetId, evidence) {
      const rec = changeSets.get(changeSetId)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${changeSetId}`)
      if (!EXECUTOR_KINDS.includes(evidence.actorKind)) {
        throw new Error(`UNKNOWN_ACTOR_KIND:${evidence.actorKind}`)
      }
      if (!READINESS_EVIDENCE_TYPES.includes(evidence.evidenceType)) {
        throw new Error(`UNKNOWN_EVIDENCE_TYPE:${evidence.evidenceType}`)
      }
      const clk = getClock(evidence.clock)
      const entry = {
        changeSetId,
        actorId: evidence.actorId,
        actorKind: evidence.actorKind,
        role: evidence.role ?? (evidence.actorKind === 'human' ? 'member' : evidence.actorKind),
        definitionDigest: evidence.definitionDigest ?? rec.definitionDigest,
        definitionVersion: evidence.definitionVersion ?? null,
        evidenceType: evidence.evidenceType,
        result: evidence.result ?? 'passed',
        verifiedBy: evidence.verifiedBy ?? evidence.actorId,
        verifierRole: evidence.verifierRole ?? null,
        scenarioVersion: evidence.scenarioVersion ?? null,
        verifiedAt: evidence.verifiedAt ?? clk.now(),
        expiresAt: evidence.expiresAt ?? null,
        revokedAt: evidence.revokedAt ?? null,
        recordedAt: clk.systemNow(),
        evidenceRef: evidence.evidenceRef ?? null,
      }
      evidences.get(changeSetId).push(entry)
      return structuredClone(entry)
    },

    /**
     * Human acknowledgement helper backed by ReadinessEvidence.
     */
    acknowledgeChangeSet(id, {
      actorId,
      role,
      understood = false,
      practiced = false,
      managerApprovedBy = null,
      managerVerifierRole = null,
      definitionDigest,
      expiresAt = null,
      clock,
    }) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const digest = definitionDigest ?? rec.definitionDigest
      this.recordReadinessEvidence(id, {
        actorId,
        actorKind: 'human',
        role,
        definitionDigest: digest,
        evidenceType: 'acknowledgement',
        result: 'passed',
        verifiedBy: actorId,
        expiresAt,
        clock,
      })
      if (understood) {
        this.recordReadinessEvidence(id, {
          actorId,
          actorKind: 'human',
          role,
          definitionDigest: digest,
          evidenceType: 'comprehension_test',
          result: 'passed',
          verifiedBy: actorId,
          expiresAt,
          clock,
        })
      }
      if (practiced) {
        this.recordReadinessEvidence(id, {
          actorId,
          actorKind: 'human',
          role,
          definitionDigest: digest,
          evidenceType: 'practice',
          result: 'passed',
          verifiedBy: actorId,
          expiresAt,
          clock,
        })
      }
      if (managerApprovedBy) {
        this.recordReadinessEvidence(id, {
          actorId,
          actorKind: 'human',
          role,
          definitionDigest: digest,
          evidenceType: 'manager_approval',
          result: 'passed',
          verifiedBy: managerApprovedBy,
          verifierRole: managerVerifierRole,
          expiresAt,
          clock,
        })
      }
      const status = evaluateActorReadiness(rec, actorId, 'human', clock)
      return {
        changeSetId: id,
        actorId,
        role,
        definitionDigest: digest,
        satisfied: status.satisfied,
        missingEvidence: status.missingEvidence,
      }
    },

    /**
     * AI agent verification helper backed by ReadinessEvidence + definitionDigest pinning.
     */
    verifyAgentForChangeSet(id, {
      agentId,
      definitionVersion,
      definitionDigest,
      scenarioPassed,
      scenarioVersion = null,
      practiced = false,
      managerApprovedBy = null,
      managerVerifierRole = null,
      expiresAt = null,
      clock,
    }) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const digest = definitionDigest ?? rec.definitionDigest
      this.recordReadinessEvidence(id, {
        actorId: agentId,
        actorKind: 'ai_agent',
        role: 'ai_agent',
        definitionDigest: digest,
        definitionVersion,
        scenarioVersion,
        evidenceType: 'scenario_test',
        result: scenarioPassed ? 'passed' : 'failed',
        verifiedBy: 'scenario_runner',
        expiresAt,
        clock,
      })
      if (practiced) {
        this.recordReadinessEvidence(id, {
          actorId: agentId,
          actorKind: 'ai_agent',
          role: 'ai_agent',
          definitionDigest: digest,
          definitionVersion,
          scenarioVersion,
          evidenceType: 'practice',
          result: 'passed',
          verifiedBy: 'crossload_runner',
          expiresAt,
          clock,
        })
      }
      if (managerApprovedBy) {
        this.recordReadinessEvidence(id, {
          actorId: agentId,
          actorKind: 'ai_agent',
          role: 'ai_agent',
          definitionDigest: digest,
          definitionVersion,
          evidenceType: 'manager_approval',
          result: 'passed',
          verifiedBy: managerApprovedBy,
          verifierRole: managerVerifierRole,
          expiresAt,
          clock,
        })
      }
      const status = evaluateActorReadiness(rec, agentId, 'ai_agent', clock)
      return {
        changeSetId: id,
        agentId,
        definitionVersion,
        definitionDigest: digest,
        satisfied: status.satisfied,
        missingEvidence: status.missingEvidence,
      }
    },

    computeChangeSetReadiness(id, options = {}) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const clk = getClock(options.clock)
      const evList = evidences.get(id) ?? []
      const openQuestionsCount = options.openQuestionsCount ?? 0

      const hasExplicitOverride =
        options.expectedByRole !== undefined ||
        options.humanActorIds !== undefined ||
        options.expectedAgents !== undefined ||
        options.expectedRobots !== undefined

      const audienceStatus = hasExplicitOverride ? 'resolved' : (rec.audience?.status ?? 'unresolved')

      if (!hasExplicitOverride && audienceStatus === 'unresolved') {
        return {
          changeSetId: rec.id,
          title: rec.title,
          status: rec.status,
          activationPolicy: rec.activationPolicy,
          audienceStatus: 'unresolved',
          blockingReason: 'AUDIENCE_UNRESOLVED',
          definitionDigest: rec.definitionDigest,
          effectiveAt: rec.effectiveAt,
          acknowledgementLevel: rec.acknowledgementLevel,
          humansByRole: {},
          unacknowledgedHumansCount: 0,
          agents: { verified: 0, expected: 0, remaining: 0 },
          robots: { verified: 0, expected: 0, remaining: 0 },
          openQuestionsCount,
          readyForActivation: false,
        }
      }

      const humanActorIds = hasExplicitOverride
        ? (options.humanActorIds ?? [])
        : (audienceStatus === 'empty' ? [] : (rec.audience.humanActorIds ?? []))
      const humanRolesByActorId = hasExplicitOverride
        ? (options.humanRolesByActorId ?? {})
        : (rec.audience.humanRolesByActorId ?? {})
      const expectedByRole = hasExplicitOverride
        ? (options.expectedByRole ?? {})
        : (audienceStatus === 'empty' ? {} : (rec.audience.expectedByRole ?? {}))
      const expectedAgents = hasExplicitOverride
        ? (options.expectedAgents ?? [])
        : (audienceStatus === 'empty' ? [] : (rec.audience.agentIds ?? []))
      const expectedRobots = hasExplicitOverride
        ? (options.expectedRobots ?? [])
        : (audienceStatus === 'empty' ? [] : (rec.audience.robotIds ?? []))

      const humansByRole = {}
      let totalExpectedHumans = 0
      let totalSatisfiedHumans = 0

      if (humanActorIds.length > 0) {
        for (const actorId of humanActorIds) {
          const role = humanRolesByActorId[actorId] ?? 'member'
          if (!humansByRole[role]) humansByRole[role] = { acknowledged: 0, expected: 0, remaining: 0 }
          humansByRole[role].expected += 1
          totalExpectedHumans += 1
          if (evaluateActorReadiness(rec, actorId, 'human', clk).satisfied) {
            humansByRole[role].acknowledged += 1
            totalSatisfiedHumans += 1
          }
        }
        for (const role of Object.keys(humansByRole)) {
          humansByRole[role].remaining = Math.max(0, humansByRole[role].expected - humansByRole[role].acknowledged)
        }
      } else {
        for (const [role, expectedCount] of Object.entries(expectedByRole)) {
          const actorIds = new Set(evList.filter((e) => e.actorKind === 'human' && e.role === role).map((e) => e.actorId))
          let satisfiedCount = 0
          for (const actorId of actorIds) {
            if (evaluateActorReadiness(rec, actorId, 'human', clk).satisfied) satisfiedCount++
          }
          humansByRole[role] = {
            acknowledged: satisfiedCount,
            expected: expectedCount,
            remaining: Math.max(0, expectedCount - satisfiedCount),
          }
          totalExpectedHumans += expectedCount
          totalSatisfiedHumans += Math.min(satisfiedCount, expectedCount)
        }
      }

      const verifiedAgents = expectedAgents.filter((agentId) => evaluateActorReadiness(rec, agentId, 'ai_agent', clk).satisfied).length
      const verifiedRobots = expectedRobots.filter((robotId) => evaluateActorReadiness(rec, robotId, 'robot', clk).satisfied).length

      return {
        changeSetId: rec.id,
        title: rec.title,
        status: rec.status,
        activationPolicy: rec.activationPolicy,
        audienceStatus,
        blockingReason: null,
        definitionDigest: rec.definitionDigest,
        effectiveAt: rec.effectiveAt,
        acknowledgementLevel: rec.acknowledgementLevel,
        humansByRole,
        unacknowledgedHumansCount: Math.max(0, totalExpectedHumans - totalSatisfiedHumans),
        agents: {
          verified: verifiedAgents,
          expected: expectedAgents.length,
          remaining: Math.max(0, expectedAgents.length - verifiedAgents),
        },
        robots: {
          verified: verifiedRobots,
          expected: expectedRobots.length,
          remaining: Math.max(0, expectedRobots.length - verifiedRobots),
        },
        openQuestionsCount,
        readyForActivation:
          totalExpectedHumans - totalSatisfiedHumans <= 0 &&
          verifiedAgents >= expectedAgents.length &&
          verifiedRobots >= expectedRobots.length &&
          openQuestionsCount === 0,
      }
    },

    /**
     * Activates due Scheduled ChangeSets respecting activationPolicy and persisted ChangeSetAudience,
     * and marks earlier Active ChangeSets covering the exact same definitionId(s) as Superseded.
     */
    resolveEffectiveChangeSets(clock, readinessOptionsById = {}) {
      const clk = getClock(clock)
      const nowMs = Date.parse(clk.now())
      const newlyActivated = []
      const pendingReadiness = []

      const due = [...changeSets.values()]
        .filter((rec) => rec.status === 'Scheduled' && rec.effectiveAt && Date.parse(rec.effectiveAt) <= nowMs)
        .sort((a, b) => Date.parse(a.effectiveAt) - Date.parse(b.effectiveAt))

      for (const rec of due) {
        if (rec.activationPolicy === 'activate_when_ready') {
          const override = readinessOptionsById[rec.id]
          const readiness = this.computeChangeSetReadiness(rec.id, override ? { ...override, clock: clk } : { clock: clk })
          if (!readiness.readyForActivation) {
            pendingReadiness.push({ changeSetId: rec.id, readiness })
            continue
          }
        }
        const newDefIds = new Set(rec.changes.map((c) => c.definitionId))
        if (newDefIds.size > 0) {
          for (const existing of changeSets.values()) {
            if (existing.id === rec.id || existing.status !== 'Active') continue
            if (existing.changes.length > 0 && existing.changes.every((c) => newDefIds.has(c.definitionId))) {
              existing.status = 'Superseded'
              existing.history.push({ status: 'Superseded', occurredAt: clk.now(), recordedAt: clk.systemNow(), by: `superseded_by:${rec.id}` })
            }
          }
        }
        rec.status = 'Active'
        rec.history.push({ status: 'Active', occurredAt: clk.now(), recordedAt: clk.systemNow(), by: 'scheduler.effective_at' })
        newlyActivated.push(structuredClone(rec))
      }

      const active = [...changeSets.values()].filter((r) => r.status === 'Active').map((r) => structuredClone(r))
      const scheduled = [...changeSets.values()].filter((r) => r.status === 'Scheduled').map((r) => structuredClone(r))
      return { asOf: clk.now(), newlyActivated, pendingReadiness, active, scheduled }
    },

    /**
     * Effective Definition Resolver — uniquely resolves a single definitionId at a given businessTime,
     * respecting pinnedVersion when inFlightPolicy === 'keep_previous'.
     */
    resolveEffectiveDefinition({ definitionId, businessTime, pinnedVersion = null }) {
      const targetMs = Date.parse(businessTime)
      const candidates = []
      for (const rec of changeSets.values()) {
        if (rec.status !== 'Active' && rec.status !== 'Superseded') continue
        const effMs = rec.effectiveAt ? Date.parse(rec.effectiveAt) : 0
        if (effMs > targetMs) continue
        for (const ch of rec.changes) {
          if (ch.definitionId === definitionId) {
            candidates.push({
              definitionId,
              revision: ch.revision,
              changeSetId: rec.id,
              definitionDigest: rec.definitionDigest,
              effectiveFrom: rec.effectiveAt,
              inFlightPolicy: rec.inFlightPolicy,
              rule: ch.rule ? structuredClone(ch.rule) : null,
              source: 'approved',
              effMs,
            })
          }
        }
      }
      if (candidates.length === 0) return null
      candidates.sort((a, b) => b.effMs - a.effMs || b.revision - a.revision)
      const latest = candidates[0]
      if (pinnedVersion !== null && latest.inFlightPolicy === 'keep_previous') {
        const pinned = candidates.find((c) => c.revision === pinnedVersion)
        if (pinned) {
          const { effMs: _ignoredPinned, ...resolvedPinned } = pinned
          return { ...resolvedPinned, source: 'pinned_in_flight' }
        }
      }
      const { effMs: _ignored, ...resolved } = latest
      return resolved
    },

    /**
     * Effective Definition Set Resolver — returns 1 uniquely resolved revision per definitionId
     * scoped to optional action/blueprintId, preventing superseded revisions from leaking into appliedRuleRefs.
     */
    resolveEffectiveDefinitionSet({ businessTime, pinnedVersions = {}, action = null, blueprintId = null, clock = null } = {}) {
      const time = businessTime ?? getClock(clock).now()
      const targetMs = Date.parse(time)
      const definitionIds = new Set()

      for (const rec of changeSets.values()) {
        if (rec.status !== 'Active' && rec.status !== 'Superseded') continue
        const effMs = rec.effectiveAt ? Date.parse(rec.effectiveAt) : 0
        if (effMs > targetMs) continue
        const matchesAction = !action || rec.impact.actionRefs.length === 0 || rec.impact.actionRefs.includes(action)
        const matchesBlueprint = !blueprintId || rec.impact.blueprintRefs.length === 0 || rec.impact.blueprintRefs.includes(blueprintId)
        if (!matchesAction || !matchesBlueprint) continue
        for (const ch of rec.changes) definitionIds.add(ch.definitionId)
      }

      const definitions = []
      const byId = {}
      for (const defId of [...definitionIds].sort()) {
        const pinned = Object.hasOwn(pinnedVersions, defId) ? pinnedVersions[defId] : null
        const resolved = this.resolveEffectiveDefinition({ definitionId: defId, businessTime: time, pinnedVersion: pinned })
        if (resolved) {
          definitions.push(resolved)
          byId[defId] = resolved
        }
      }

      return {
        asOf: time,
        definitions,
        byId,
        appliedRuleRefs: definitions.map((d) => `${d.definitionId}@${d.revision}`),
        appliedChangeSetRefs: [...new Set(definitions.map((d) => d.changeSetId))],
      }
    },

    generateChangeNotice(id, { audienceRole }) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const applicable = rec.audienceRoles.length === 0 || rec.audienceRoles.includes(audienceRole)
      return {
        changeSetId: rec.id,
        applicable,
        audienceRole,
        title: rec.title,
        status: rec.status,
        activationPolicy: rec.activationPolicy,
        audienceStatus: rec.audience.status,
        definitionDigest: rec.definitionDigest,
        effectiveAt: rec.effectiveAt,
        reason: rec.reason,
        inFlightPolicy: rec.inFlightPolicy,
        diffSummary: structuredClone(rec.diffSummary),
        impact: structuredClone(rec.impact),
        acknowledgementLevel: rec.acknowledgementLevel,
        requiredBeforeExecution: rec.requiredBeforeExecution,
      }
    },

    /**
     * Action-, Impact-, & Effective-Definition-Set-scoped readiness gate for humans, AI agents, and robots.
     * Respects pinnedVersions (keep_previous) while still enforcing Mandatory/Principle/Invariant overrides.
     */
    canExecuteAction({ actorId, actorKind = 'human', role, action, blueprintId, pinnedVersions = null, effectiveDefinitions = null, clock }) {
      const clk = getClock(clock)
      this.resolveEffectiveChangeSets(clk)
      const resolvedDefs = effectiveDefinitions ?? this.resolveEffectiveDefinitionSet({
        businessTime: clk.now(),
        pinnedVersions: pinnedVersions ?? {},
        action: action ?? null,
        blueprintId: blueprintId ?? null,
        clock: clk,
      }).definitions
      const effectiveChangeSetIds = new Set(resolvedDefs.map((d) => d.changeSetId))
      const pinnedDefIds = new Set(resolvedDefs.filter((d) => d.source === 'pinned_in_flight').map((d) => d.definitionId))
      const MANDATORY_STRENGTHS = new Set(['Principle', 'Mandatory', 'Invariant'])

      const blocking = []
      for (const rec of changeSets.values()) {
        const isEffective = effectiveChangeSetIds.has(rec.id)
        const isMandatoryOverride = rec.status === 'Active' && MANDATORY_STRENGTHS.has(rec.ruleStrength)
        const isUnversionedActive = rec.status === 'Active' && rec.changes.length === 0

        if (!isEffective && !isMandatoryOverride && !isUnversionedActive) {
          if (rec.status !== 'Active') continue
          const allPinnedOlder = rec.changes.length > 0 && rec.changes.every((c) => pinnedDefIds.has(c.definitionId))
          if (allPinnedOlder) continue
        }
        if (rec.status !== 'Active' && !isEffective) continue

        const gateActive = rec.requiredBeforeExecution || rec.activationPolicy === 'activate_with_actor_gate'
        if (!gateActive) continue
        if (rec.activationPolicy === 'activate_on_schedule' && !rec.requiredBeforeExecution) continue
        if (actorKind === 'human' && rec.audienceRoles.length > 0 && !rec.audienceRoles.includes(role)) continue

        const actionScoped = rec.impact.actionRefs.length > 0
        const bpScoped = rec.impact.blueprintRefs.length > 0
        if (actionScoped && action && !rec.impact.actionRefs.includes(action)) continue
        if (bpScoped && blueprintId && !rec.impact.blueprintRefs.includes(blueprintId)) continue

        const readiness = evaluateActorReadiness(rec, actorId, actorKind, clk)
        if (!readiness.satisfied) {
          blocking.push({
            changeSetId: rec.id,
            title: rec.title,
            acknowledgementLevel: rec.acknowledgementLevel,
            definitionDigest: rec.definitionDigest,
            missingEvidence: readiness.missingEvidence,
          })
        }
      }
      return { allowed: blocking.length === 0, blockingChangeSets: blocking }
    },

    canExecuteWithChangeSets(actorId, role, clock, actorKind = 'human') {
      return this.canExecuteAction({ actorId, actorKind, role, clock })
    },
  }
}

/**
 * Living SSOT / Continuous Evolution Graph Store (Domain 17 cross-cutting foundation).
 * Tracks all 15 concepts, 9 typed knowledge relations, Knowledge epistemic status, Valid vs Recorded time,
 * and supports snapshot/fork for Crossload environment isolation.
 */
export function createEvolutionStore({ clock: storeClock, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const records = (initialState?.records ?? []).map((r) => structuredClone(r))
  const relations = (initialState?.relations ?? []).map((e) => structuredClone(e))

  return {
    snapshot() {
      return {
        records: records.map((r) => structuredClone(r)),
        relations: relations.map((e) => structuredClone(e)),
      }
    },

    fork({ clock } = {}) {
      return createEvolutionStore({
        clock: clock ?? storeClock,
        initialState: this.snapshot(),
      })
    },

    record(entry) {
      if (!EVOLUTION_CONCEPTS.includes(entry.kind)) {
        throw new Error(`UNKNOWN_EVOLUTION_CONCEPT:${entry.kind}`)
      }
      if (entry.knowledgeStatus && !KNOWLEDGE_STATUSES.includes(entry.knowledgeStatus)) {
        throw new Error(`UNKNOWN_KNOWLEDGE_STATUS:${entry.knowledgeStatus}`)
      }
      const clk = getClock(entry.clock)
      const item = {
        id: entry.id,
        kind: entry.kind,
        ruleId: entry.ruleId ?? null,
        purposeRef: entry.purposeRef ?? null,
        goalRef: entry.goalRef ?? null,
        authorId: entry.authorId,
        authorKind: entry.authorKind ?? 'human',
        summary: entry.summary,
        evidenceRefs: [...(entry.evidenceRefs ?? [])],
        metricsDelta: entry.metricsDelta ? structuredClone(entry.metricsDelta) : null,
        changeSetId: entry.changeSetId ?? null,
        knowledgeStatus: entry.knowledgeStatus ?? null,
        applicableContext: entry.applicableContext ? structuredClone(entry.applicableContext) : null,
        limitations: [...(entry.limitations ?? [])],
        reviewAfter: entry.reviewAfter ?? null,
        occurredAt: entry.occurredAt ?? clk.now(),
        recordedAt: clk.systemNow(),
      }
      records.push(item)
      return structuredClone(item)
    },

    linkRecords({ fromId, toId, relation, clock }) {
      if (!EVOLUTION_RELATIONS.includes(relation)) {
        throw new Error(`UNKNOWN_EVOLUTION_RELATION:${relation}`)
      }
      const clk = getClock(clock)
      const edge = { fromId, toId, relation, recordedAt: clk.systemNow() }
      relations.push(edge)
      return structuredClone(edge)
    },

    explainRuleHistory(ruleId) {
      const related = records.filter((r) => r.ruleId === ruleId)
      const idSet = new Set(related.map((r) => r.id))
      const byKind = {}
      for (const kind of EVOLUTION_CONCEPTS) {
        byKind[kind] = related.filter((r) => r.kind === kind).map((r) => structuredClone(r))
      }
      return {
        ruleId,
        entriesCount: related.length,
        timeline: related.map((r) => structuredClone(r)),
        byKind,
        relations: relations.filter((e) => idSet.has(e.fromId) || idSet.has(e.toId)).map((e) => structuredClone(e)),
        observations: byKind.Observation,
        insights: byKind.Insight,
        hypotheses: byKind.Hypothesis,
        proposals: byKind.Proposal,
        experiments: byKind.Experiment,
        evaluations: byKind.Evaluation,
        decisions: byKind.Decision,
        revisions: byKind.Revision,
        contributions: byKind.Contribution,
        knowledge: byKind.Knowledge,
      }
    },

    listByAuthor(authorId) {
      return records.filter((r) => r.authorId === authorId).map((r) => structuredClone(r))
    },
  }
}
