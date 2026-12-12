import { actions, prepare } from './engine.js'

/**
 * Flapbase's 5 Fundamental Design Pillars.
 */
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

/**
 * 7-tier Rule Strength hierarchy distinguishing immutable principles/invariants from evolvable heuristics/experiments.
 */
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
  Principle: Object.freeze({ changeAuthority: 'executive', overlayOverridable: false }),
  Mandatory: Object.freeze({ changeAuthority: 'compliance_specialist', overlayOverridable: false }),
  Invariant: Object.freeze({ changeAuthority: 'architecture_verified', overlayOverridable: false }),
  Policy: Object.freeze({ changeAuthority: 'authorized_approver', overlayOverridable: true }),
  Procedure: Object.freeze({ changeAuthority: 'frontline_improvement', overlayOverridable: true }),
  Heuristic: Object.freeze({ changeAuthority: 'hypothesis_testing', overlayOverridable: true }),
  Experiment: Object.freeze({ changeAuthority: 'time_bounded_trial', overlayOverridable: true }),
})

/**
 * 5 stable UI modes — keeping layout and action names stable while adapting guidance density and recommended actions.
 */
export const UI_MODES = Object.freeze([
  'Standard',
  'Guided',
  'Professional',
  'Mobile',
  'Management',
])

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
  L0: Object.freeze({ level: 'L0', label: 'Auto-applied', requiresAck: false, requiresComprehension: false, requiresPractice: false }),
  L1: Object.freeze({ level: 'L1', label: 'Notification only', requiresAck: false, requiresComprehension: false, requiresPractice: false }),
  L2: Object.freeze({ level: 'L2', label: 'Acknowledgement required', requiresAck: true, requiresComprehension: false, requiresPractice: false }),
  L3: Object.freeze({ level: 'L3', label: 'Comprehension check required', requiresAck: true, requiresComprehension: true, requiresPractice: false }),
  L4: Object.freeze({ level: 'L4', label: 'Practical / Crossload & manager sign-off required', requiresAck: true, requiresComprehension: true, requiresPractice: true }),
})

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

const REASON_CATALOG = Object.freeze({
  FORBIDDEN: {
    ruleRef: 'policy.role_authorization',
    messageKey: 'action.forbidden.role_or_scope',
  },
  INVALID_TRANSITION: {
    ruleRef: 'lifecycle.state_matrix',
    messageKey: 'action.invalid_transition.state_mismatch',
  },
  STALE_VERSION: {
    ruleRef: 'concurrency.optimistic_lock',
    messageKey: 'action.stale_version.reload_required',
  },
  SELF_APPROVAL: {
    ruleRef: 'invariant.independent_approval',
    messageKey: 'action.denied.self_approval_forbidden',
  },
  OVER_RECEIVABLE: {
    ruleRef: 'invariant.receivable_balance',
    messageKey: 'action.denied.exceeds_receivable_outstanding',
  },
  OVER_PAYMENT: {
    ruleRef: 'invariant.payment_available',
    messageKey: 'action.denied.exceeds_payment_available',
  },
  MISSING_EVIDENCE: {
    ruleRef: 'invariant.completion_evidence',
    messageKey: 'action.denied.evidence_required',
  },
  MISSING_REASON: {
    ruleRef: 'invariant.audit_reason',
    messageKey: 'action.denied.reason_required',
  },
  UNCONFIRMED: {
    ruleRef: 'invariant.payment_confirmed',
    messageKey: 'action.denied.payment_not_confirmed',
  },
})

/**
 * Deterministic ActionAvailability evaluator for UI buttons, "?" contextual help, chat support, and AI agents.
 */
export function evaluateActionAvailability(context, command, current, facts, receipts = new Map(), options = {}) {
  const actionDef = Object.hasOwn(actions, command.action) ? actions[command.action] : null
  const blueprintId = command.action.split('.')[0] ?? 'unknown'
  const base = {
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
    guidanceRefs: options.guidanceRefs ?? [`guidance.${blueprintId}`, `guidance.${command.action}`],
    uiModes: options.uiModes ?? [...UI_MODES],
  }

  if (!actionDef) {
    return {
      ...base,
      allowed: false,
      reasons: [
        {
          code: 'UNKNOWN_ACTION',
          ruleRef: 'catalog.actions',
          messageKey: 'action.unknown',
          parameters: { action: command.action },
        },
      ],
      nextActions: [],
    }
  }

  const engineCtx = {
    workspace: context.workspaceId,
    project: context.projectId,
    actor: context.actor.id,
    role: context.actor.role,
    authorized: context.actor.authorized ?? true,
    internal: context.actor.internal ?? context.actor.role === 'ledger',
  }

  try {
    prepare(engineCtx, command, current, facts, receipts)
    return {
      ...base,
      allowed: true,
      reasons: [],
      nextActions: [{ action: command.action, role: actionDef.role, label: `Execute ${command.action}` }],
    }
  } catch (err) {
    const code = err instanceof Error ? err.message : 'UNKNOWN_ERROR'
    const meta = REASON_CATALOG[code] ?? {
      ruleRef: `guard.${actionDef.guard}`,
      messageKey: `action.denied.${code.toLowerCase()}`,
    }

    const parameters = {
      action: command.action,
      currentStatus: current.status,
      allowedFromStates: actionDef.from_states,
      actorRole: context.actor.role,
      requiredRole: actionDef.role,
      ...(options.parameters ?? {}),
    }

    const nextActions = []
    if (code === 'FORBIDDEN' && context.actor.role !== actionDef.role) {
      nextActions.push({
        action: 'approval.request',
        role: actionDef.role,
        label: `Request ${actionDef.role} to execute ${command.action}`,
      })
    } else if (code === 'SELF_APPROVAL') {
      nextActions.push({
        action: 'approval.request_independent',
        role: actionDef.role,
        label: `Request an independent ${actionDef.role} approver`,
      })
    } else if (code === 'STALE_VERSION') {
      nextActions.push({
        action: `${blueprintId}.reload`,
        role: context.actor.role,
        label: 'Reload latest record version before retrying',
      })
    }

    return {
      ...base,
      allowed: false,
      reasons: [
        {
          code,
          ruleRef: meta.ruleRef,
          messageKey: meta.messageKey,
          parameters,
        },
      ],
      nextActions,
    }
  }
}

/**
 * ChangeSet lifecycle, pre-rollout notice, acknowledgement, AI verification, and clock-driven activation store.
 */
export function createChangeSetStore() {
  const changeSets = new Map()
  const acknowledgements = new Map() // changeSetId -> Map<actorId, ackRecord>
  const agentVerifications = new Map() // changeSetId -> Map<agentId, verificationRecord>

  return {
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
      const record = {
        id: spec.id,
        title: spec.title,
        reason: spec.reason,
        purposeRef: spec.purposeRef ?? null,
        goalRef: spec.goalRef ?? null,
        ruleStrength,
        status: 'Draft',
        effectiveAt: spec.effectiveAt ?? null,
        inFlightPolicy: spec.inFlightPolicy ?? 'keep_previous',
        changes: structuredClone(spec.changes ?? []),
        diffSummary: structuredClone(spec.diffSummary ?? []),
        audienceRoles: [...(spec.audienceRoles ?? [])],
        acknowledgementLevel: ackLevel,
        requiredBeforeExecution: Boolean(spec.requiredBeforeExecution),
        evaluation: spec.evaluation ? structuredClone(spec.evaluation) : null,
        proposalRef: spec.proposalRef ?? null,
        history: [{ status: 'Draft', at: spec.createdAt ?? new Date().toISOString(), by: spec.createdBy ?? 'system' }],
      }
      changeSets.set(record.id, record)
      acknowledgements.set(record.id, new Map())
      agentVerifications.set(record.id, new Map())
      return structuredClone(record)
    },

    getChangeSet(id) {
      const rec = changeSets.get(id)
      return rec ? structuredClone(rec) : null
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
      rec.status = nextStatus
      if (meta.effectiveAt) rec.effectiveAt = meta.effectiveAt
      rec.history.push({
        status: nextStatus,
        at: meta.clock ? meta.clock.now() : meta.at ?? new Date().toISOString(),
        by: meta.actorId ?? 'system',
      })
      return structuredClone(rec)
    },

    /**
     * Automatically activates any Scheduled ChangeSet whose effectiveAt <= clock.now().
     * Works identically with both SystemClock (Live) and VirtualClock (Crossload).
     */
    resolveEffectiveChangeSets(clock) {
      const nowMs = Date.parse(clock.now())
      const activated = []
      const active = []
      const scheduled = []
      for (const rec of changeSets.values()) {
        if (rec.status === 'Scheduled' && rec.effectiveAt && Date.parse(rec.effectiveAt) <= nowMs) {
          rec.status = 'Active'
          rec.history.push({ status: 'Active', at: clock.now(), by: 'scheduler.effective_at' })
          activated.push(structuredClone(rec))
        }
        if (rec.status === 'Active') active.push(structuredClone(rec))
        else if (rec.status === 'Scheduled') scheduled.push(structuredClone(rec))
      }
      return { asOf: clock.now(), newlyActivated: activated, active, scheduled }
    },

    acknowledgeChangeSet(id, { actorId, role, level, understood = false, practiced = false, clock }) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const req = ACKNOWLEDGEMENT_LEVELS[rec.acknowledgementLevel]
      const satisfied =
        (!req.requiresComprehension || understood) && (!req.requiresPractice || practiced)
      const entry = {
        changeSetId: id,
        actorId,
        role,
        level: level ?? rec.acknowledgementLevel,
        understood,
        practiced,
        satisfied,
        acknowledgedAt: clock ? clock.now() : new Date().toISOString(),
      }
      acknowledgements.get(id).set(actorId, entry)
      return structuredClone(entry)
    },

    verifyAgentForChangeSet(id, { agentId, definitionVersion, scenarioPassed, clock }) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const entry = {
        changeSetId: id,
        agentId,
        definitionVersion,
        scenarioPassed: Boolean(scenarioPassed),
        verifiedAt: clock ? clock.now() : new Date().toISOString(),
      }
      agentVerifications.get(id).set(agentId, entry)
      return structuredClone(entry)
    },

    computeChangeSetReadiness(id, { expectedByRole = {}, expectedAgents = [], openQuestionsCount = 0 } = {}) {
      const rec = changeSets.get(id)
      if (!rec) throw new Error(`CHANGE_SET_NOT_FOUND:${id}`)
      const acks = [...acknowledgements.get(id).values()]
      const agentVers = [...agentVerifications.get(id).values()]

      const byRole = {}
      let totalExpectedHumans = 0
      let totalSatisfiedHumans = 0
      for (const [role, expectedCount] of Object.entries(expectedByRole)) {
        const acknowledgedCount = acks.filter((a) => a.role === role && a.satisfied).length
        byRole[role] = {
          acknowledged: acknowledgedCount,
          expected: expectedCount,
          remaining: Math.max(0, expectedCount - acknowledgedCount),
        }
        totalExpectedHumans += expectedCount
        totalSatisfiedHumans += Math.min(acknowledgedCount, expectedCount)
      }

      const verifiedAgentsCount = expectedAgents.filter((agentId) => {
        const v = agentVers.find((a) => a.agentId === agentId)
        return Boolean(v && v.scenarioPassed)
      }).length

      return {
        changeSetId: rec.id,
        title: rec.title,
        status: rec.status,
        effectiveAt: rec.effectiveAt,
        acknowledgementLevel: rec.acknowledgementLevel,
        humansByRole: byRole,
        unacknowledgedHumansCount: Math.max(0, totalExpectedHumans - totalSatisfiedHumans),
        agents: {
          verified: verifiedAgentsCount,
          expected: expectedAgents.length,
          remaining: Math.max(0, expectedAgents.length - verifiedAgentsCount),
        },
        openQuestionsCount,
        readyForActivation:
          totalExpectedHumans - totalSatisfiedHumans <= 0 &&
          verifiedAgentsCount >= expectedAgents.length &&
          openQuestionsCount === 0,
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
        effectiveAt: rec.effectiveAt,
        reason: rec.reason,
        inFlightPolicy: rec.inFlightPolicy,
        diffSummary: structuredClone(rec.diffSummary),
        acknowledgementLevel: rec.acknowledgementLevel,
        requiredBeforeExecution: rec.requiredBeforeExecution,
      }
    },

    canExecuteWithChangeSets(actorId, role, clock) {
      this.resolveEffectiveChangeSets(clock)
      const blocking = []
      for (const rec of changeSets.values()) {
        if (rec.status !== 'Active' || !rec.requiredBeforeExecution) continue
        if (rec.audienceRoles.length > 0 && !rec.audienceRoles.includes(role)) continue
        const ack = acknowledgements.get(rec.id).get(actorId)
        if (!ack || !ack.satisfied) {
          blocking.push({
            changeSetId: rec.id,
            title: rec.title,
            acknowledgementLevel: rec.acknowledgementLevel,
          })
        }
      }
      return {
        allowed: blocking.length === 0,
        blockingChangeSets: blocking,
      }
    },
  }
}

/**
 * Living SSOT / Continuous Evolution Store (Domain 17 cross-cutting foundation).
 * Tracks Observation -> Insight -> Hypothesis -> Proposal -> Evaluation -> Contribution.
 */
export function createEvolutionStore() {
  const records = []
  return {
    record(entry) {
      if (!EVOLUTION_CONCEPTS.includes(entry.kind)) {
        throw new Error(`UNKNOWN_EVOLUTION_CONCEPT:${entry.kind}`)
      }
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
        occurredAt: entry.occurredAt ?? new Date().toISOString(),
      }
      records.push(item)
      return structuredClone(item)
    },

    explainRuleHistory(ruleId) {
      const related = records.filter((r) => r.ruleId === ruleId)
      return {
        ruleId,
        entriesCount: related.length,
        observations: related.filter((r) => r.kind === 'Observation'),
        insights: related.filter((r) => r.kind === 'Insight'),
        proposals: related.filter((r) => r.kind === 'Proposal'),
        evaluations: related.filter((r) => r.kind === 'Evaluation'),
        contributions: related.filter((r) => r.kind === 'Contribution'),
      }
    },

    listByAuthor(authorId) {
      return records.filter((r) => r.authorId === authorId).map((r) => structuredClone(r))
    },
  }
}
