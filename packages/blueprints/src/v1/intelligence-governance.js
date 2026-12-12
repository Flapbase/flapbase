/**
 * Flapbase Intelligence Engine & Dual-Agent Governance v1 (Public OSS Contract):
 * - 5 Intelligence Tiers (T0 Deterministic .. T4 Advanced Reasoning)
 * - 5 Standard Observers (Performance, Process, Customer, Resource, Strategy) & 5 Deterministic Triggers
 * - 5 Core Primitives: Signal, Observer, Router, Budget (with independent critical_audit reserve), Evaluation
 * - COO (Opti) & Independent Auditor (NEO) dual-agent governance across multi-project Workspaces
 */

export const INTELLIGENCE_TIERS = Object.freeze(['T0', 'T1', 'T2', 'T3', 'T4'])

export const INTELLIGENCE_TIER_SPECS = Object.freeze({
  T0: Object.freeze({ tier: 'T0', kind: 'Deterministic', role: 'Fixed rules, constraints, and deterministic branching', relativeCost: 0 }),
  T1: Object.freeze({ tier: 'T1', kind: 'Statistical', role: 'Aggregation, trend, correlation, and change-point detection', relativeCost: 1 }),
  T2: Object.freeze({ tier: 'T2', kind: 'Decision Model', role: 'Lightweight classification, severity, relevance, and routing', relativeCost: 5 }),
  T3: Object.freeze({ tier: 'T3', kind: 'General LLM', role: 'Summarization, interpretation, comparison, and proposals', relativeCost: 50 }),
  T4: Object.freeze({ tier: 'T4', kind: 'Advanced Reasoning', role: 'Strategy, root-cause analysis, and independent audit', relativeCost: 200 }),
})

export const OBSERVER_TYPES = Object.freeze(['Performance', 'Process', 'Customer', 'Resource', 'Strategy'])
export const TRIGGER_TYPES = Object.freeze(['time', 'count', 'threshold', 'deviation', 'event'])
export const AI_AUTHORITY_LEVELS = Object.freeze(['L0', 'L1', 'L2', 'L3', 'L4'])

export const GOVERNANCE_ROLES = Object.freeze({
  Owner: Object.freeze({ role: 'Owner', title: 'CEO', responsibilities: ['Direction', 'Discovery', 'Judgement', 'Allocation', 'Evolution'] }),
  Opti: Object.freeze({ role: 'Opti', title: 'COO', responsibilities: ['Planning', 'Execution', 'Optimization', 'Allocation', 'Growth'], reportsTo: 'Owner' }),
  NEO: Object.freeze({ role: 'NEO', title: 'Auditor', responsibilities: ['Integrity', 'Compliance', 'Risk', 'Verification', 'Alignment'], reportsTo: 'Owner', independentOf: 'Opti' }),
})

function defaultClock() {
  return {
    kind: 'system',
    now: () => new Date().toISOString(),
    systemNow: () => new Date().toISOString(),
  }
}

/**
 * Intelligence Engine v1: Signal, Observer, Router, Budget, Evaluation.
 * Supports snapshot() and fork() for Crossload environment isolation.
 */
export function createIntelligenceEngine({ clock: storeClock, budget = null, evolution = null, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const observers = new Map()
  const signals = (initialState?.signals ?? []).map((s) => structuredClone(s))
  const inferenceLogs = (initialState?.inferenceLogs ?? []).map((l) => structuredClone(l))

  if (initialState?.observers) {
    for (const obs of initialState.observers) observers.set(obs.id, structuredClone(obs))
  }

  const budgetState = initialState?.budgetState
    ? structuredClone(initialState.budgetState)
    : {
        monthly: budget?.monthly ?? 30000,
        currency: budget?.currency ?? 'JPY',
        reserveCriticalAuditRatio: budget?.reserveCriticalAuditRatio ?? 0.1,
        allocation: { ...(budget?.allocation ?? {}) },
        spentByProject: {},
        spentCriticalAudit: 0,
      }

  function projectBudgetLimit(projectId) {
    const distributable = budgetState.monthly * (1 - budgetState.reserveCriticalAuditRatio)
    const share = budgetState.allocation[projectId]
    return typeof share === 'number' ? distributable * share : distributable
  }

  function criticalAuditReserveLimit() {
    return budgetState.monthly * budgetState.reserveCriticalAuditRatio
  }

  return {
    snapshot() {
      return {
        observers: [...observers.values()].map((o) => structuredClone(o)),
        signals: signals.map((s) => structuredClone(s)),
        inferenceLogs: inferenceLogs.map((l) => structuredClone(l)),
        budgetState: structuredClone(budgetState),
      }
    },

    fork({ clock, evolution: forkedEvolution } = {}) {
      return createIntelligenceEngine({
        clock: clock ?? storeClock,
        evolution: forkedEvolution ?? (evolution?.fork ? evolution.fork({ clock }) : evolution),
        initialState: this.snapshot(),
      })
    },

    registerObserver(spec) {
      if (!spec.id || !spec.projectId || !OBSERVER_TYPES.includes(spec.observerType)) {
        throw new Error(`INVALID_OBSERVER_SPEC:${spec?.id ?? 'unknown'}`)
      }
      const authorityLevel = spec.authorityLevel ?? 'L1'
      if (!AI_AUTHORITY_LEVELS.includes(authorityLevel)) {
        throw new Error(`UNKNOWN_AUTHORITY_LEVEL:${authorityLevel}`)
      }
      const record = {
        id: spec.id,
        projectId: spec.projectId,
        observerType: spec.observerType,
        target: spec.target ?? null,
        triggers: structuredClone(spec.triggers ?? []),
        cooldownHours: spec.cooldownHours ?? 24,
        budget: {
          maxRunsPerMonth: spec.budget?.maxRunsPerMonth ?? 20,
          maxCostPerMonth: spec.budget?.maxCostPerMonth ?? 3000,
          currency: spec.budget?.currency ?? budgetState.currency,
        },
        authorityLevel,
        adjustableBounds: structuredClone(spec.adjustableBounds ?? null),
        lastTriggeredAt: spec.lastTriggeredAt ?? null,
        runsThisMonth: spec.runsThisMonth ?? 0,
        costThisMonth: spec.costThisMonth ?? 0,
      }
      observers.set(record.id, record)
      return structuredClone(record)
    },

    evaluateObserverTriggers(observerId, snapshot = {}, { clock } = {}) {
      const obs = observers.get(observerId)
      if (!obs) throw new Error(`OBSERVER_NOT_FOUND:${observerId}`)
      const clk = getClock(clock)
      const nowMs = Date.parse(clk.now())

      if (obs.lastTriggeredAt) {
        const elapsedHours = (nowMs - Date.parse(obs.lastTriggeredAt)) / 3_600_000
        if (elapsedHours < obs.cooldownHours) {
          return { observerId, triggered: false, reason: 'COOLDOWN_ACTIVE', matchedTriggers: [] }
        }
      }
      if (obs.runsThisMonth >= obs.budget.maxRunsPerMonth || obs.costThisMonth >= obs.budget.maxCostPerMonth) {
        return { observerId, triggered: false, reason: 'OBSERVER_BUDGET_EXHAUSTED', matchedTriggers: [] }
      }

      const matchedTriggers = []
      for (const t of obs.triggers) {
        if (!TRIGGER_TYPES.includes(t.type)) throw new Error(`UNKNOWN_TRIGGER_TYPE:${t.type}`)
        if (t.type === 'time') {
          const intervalMs = (t.intervalDays ?? 7) * 86_400_000
          const lastMs = obs.lastTriggeredAt ? Date.parse(obs.lastTriggeredAt) : 0
          if (nowMs - lastMs >= intervalMs) matchedTriggers.push({ type: 'time', detail: `interval >= ${t.intervalDays ?? 7}d` })
        } else if (t.type === 'count') {
          const count = snapshot.counts?.[t.event] ?? 0
          if (count > 0 && count >= (t.every ?? 100)) {
            matchedTriggers.push({ type: 'count', event: t.event, count })
          }
        } else if (t.type === 'threshold') {
          const actual = snapshot.metrics?.[t.metric]
          const samples = snapshot.samples?.[t.metric] ?? snapshot.sampleSize ?? Infinity
          if (typeof actual === 'number' && samples >= (t.minimumSamples ?? 0)) {
            if (typeof t.below === 'number' && actual < t.below) {
              matchedTriggers.push({ type: 'threshold', metric: t.metric, actual, rule: `< ${t.below}` })
            }
            if (typeof t.above === 'number' && actual > t.above) {
              matchedTriggers.push({ type: 'threshold', metric: t.metric, actual, rule: `> ${t.above}` })
            }
          }
        } else if (t.type === 'deviation') {
          const actual = snapshot.metrics?.[t.metric]
          const baseline = snapshot.baselines?.[t.metric]
          if (typeof actual === 'number' && typeof baseline === 'number' && baseline > 0) {
            const deltaRatio = (actual - baseline) / baseline
            if (typeof t.aboveBaseline === 'number' && deltaRatio > t.aboveBaseline) {
              matchedTriggers.push({ type: 'deviation', metric: t.metric, deltaRatio: Number(deltaRatio.toFixed(3)) })
            }
            if (typeof t.belowBaseline === 'number' && -deltaRatio > t.belowBaseline) {
              matchedTriggers.push({ type: 'deviation', metric: t.metric, deltaRatio: Number(deltaRatio.toFixed(3)) })
            }
          }
        } else if (t.type === 'event') {
          if (Array.isArray(snapshot.events) && snapshot.events.includes(t.event)) {
            matchedTriggers.push({ type: 'event', event: t.event })
          }
        }
      }

      if (matchedTriggers.length > 0) {
        obs.lastTriggeredAt = clk.now()
        obs.runsThisMonth += 1
        return { observerId, projectId: obs.projectId, triggered: true, reason: 'TRIGGERS_MATCHED', matchedTriggers, evaluatedAt: clk.now() }
      }
      return { observerId, projectId: obs.projectId, triggered: false, reason: 'NO_TRIGGER_MATCHED', matchedTriggers: [], evaluatedAt: clk.now() }
    },

    emitSignal(spec, { clock, dedupeWindowHours = 24 } = {}) {
      const clk = getClock(clock)
      const nowMs = Date.parse(clk.now())
      const duplicate = signals.find(
        (s) =>
          s.projectId === spec.projectId &&
          s.signalType === spec.signalType &&
          (nowMs - Date.parse(s.occurredAt)) / 3_600_000 < dedupeWindowHours,
      )
      if (duplicate) {
        return { deduplicated: true, signal: structuredClone(duplicate) }
      }
      const recommendedTier = spec.recommendedTier ?? this.routeIntelligence({
        severity: spec.severity ?? 'low',
        confidence: spec.confidence ?? 0.8,
        isStrategic: Boolean(spec.isStrategic),
        isIndependentAudit: Boolean(spec.isIndependentAudit),
      }).tier
      const record = {
        id: spec.id ?? `sig-${signals.length + 1}`,
        projectId: spec.projectId,
        observerId: spec.observerId ?? null,
        signalType: spec.signalType,
        severity: spec.severity ?? 'medium',
        confidence: spec.confidence ?? 0.8,
        trend: spec.trend ?? 'stable',
        requiresAnalysis: spec.requiresAnalysis ?? (recommendedTier === 'T3' || recommendedTier === 'T4'),
        recommendedTier,
        evidenceRefs: [...(spec.evidenceRefs ?? [])],
        summary: spec.summary ?? spec.signalType,
        occurredAt: clk.now(),
      }
      signals.push(record)
      return { deduplicated: false, signal: structuredClone(record) }
    },

    listSignals(filter = {}) {
      return signals
        .filter((s) => (!filter.projectId || s.projectId === filter.projectId) && (!filter.severity || s.severity === filter.severity))
        .map((s) => structuredClone(s))
    },

    routeIntelligence({
      severity = 'low',
      confidence = 0.9,
      hasDeterministicRule = false,
      statisticalOnly = false,
      isStrategic = false,
      isIndependentAudit = false,
      sampleAuditRate = 0,
      random = null,
    } = {}) {
      if (isIndependentAudit || isStrategic) {
        return { tier: 'T4', reason: isIndependentAudit ? 'independent_audit_requires_t4' : 'strategic_planning_requires_t4', sampledAudit: false }
      }
      if (hasDeterministicRule) {
        const sampled = sampleAuditRate > 0 && (random ? random.next() : 1) < sampleAuditRate
        return sampled
          ? { tier: 'T3', reason: 'random_audit_sample_on_deterministic_rule', sampledAudit: true }
          : { tier: 'T0', reason: 'resolved_by_deterministic_rule', sampledAudit: false }
      }
      if (statisticalOnly && severity === 'low') {
        return { tier: 'T1', reason: 'statistical_monitoring_sufficient', sampledAudit: false }
      }
      if (severity === 'low' && confidence >= 0.75) {
        const sampled = sampleAuditRate > 0 && (random ? random.next() : 1) < sampleAuditRate
        return sampled
          ? { tier: 'T3', reason: 'random_audit_sample_on_t2_decision_model', sampledAudit: true }
          : { tier: 'T2', reason: 'lightweight_decision_model_sufficient', sampledAudit: false }
      }
      if (severity === 'critical') {
        return { tier: 'T4', reason: 'critical_severity_escalation', sampledAudit: false }
      }
      return { tier: 'T3', reason: 'anomaly_or_uncertainty_requires_general_llm', sampledAudit: false }
    },

    consumeBudget({ projectId, tier, cost, purpose, isCriticalAudit = false, clock }) {
      const clk = getClock(clock)
      if (!INTELLIGENCE_TIERS.includes(tier)) throw new Error(`UNKNOWN_INTELLIGENCE_TIER:${tier}`)
      if (isCriticalAudit) {
        const remainingReserve = criticalAuditReserveLimit() - budgetState.spentCriticalAudit
        if (cost > remainingReserve) {
          throw new Error(`CRITICAL_AUDIT_RESERVE_EXCEEDED:${remainingReserve}<${cost}`)
        }
        budgetState.spentCriticalAudit += cost
      } else {
        const spent = budgetState.spentByProject[projectId] ?? 0
        const limit = projectBudgetLimit(projectId)
        if (spent + cost > limit) {
          throw new Error(`PROJECT_AI_BUDGET_EXCEEDED:${projectId}:${limit - spent}<${cost}`)
        }
        budgetState.spentByProject[projectId] = spent + cost
      }

      const log = {
        runId: `inf-${inferenceLogs.length + 1}`,
        projectId,
        tier,
        cost,
        purpose,
        isCriticalAudit,
        ledToImprovement: null,
        verifiedByNeo: false,
        occurredAt: clk.now(),
      }
      inferenceLogs.push(log)
      return structuredClone(log)
    },

    getBudgetSummary() {
      const projects = {}
      const allIds = new Set([...Object.keys(budgetState.allocation), ...Object.keys(budgetState.spentByProject)])
      for (const pid of allIds) {
        const limit = projectBudgetLimit(pid)
        const spent = budgetState.spentByProject[pid] ?? 0
        projects[pid] = { limit, spent, remaining: Number((limit - spent).toFixed(2)) }
      }
      const auditLimit = criticalAuditReserveLimit()
      return {
        monthly: budgetState.monthly,
        currency: budgetState.currency,
        criticalAuditReserve: {
          limit: auditLimit,
          spent: budgetState.spentCriticalAudit,
          remaining: Number((auditLimit - budgetState.spentCriticalAudit).toFixed(2)),
        },
        projects,
      }
    },

    recordInferenceOutcome({ runId, ledToImprovement, verifiedByNeo = false }) {
      const log = inferenceLogs.find((l) => l.runId === runId)
      if (!log) throw new Error(`INFERENCE_RUN_NOT_FOUND:${runId}`)
      log.ledToImprovement = Boolean(ledToImprovement)
      log.verifiedByNeo = Boolean(verifiedByNeo)
      return structuredClone(log)
    },

    auditIntelligenceRoi({ projectId = null } = {}) {
      const relevant = inferenceLogs.filter((l) => !projectId || l.projectId === projectId)
      const highTier = relevant.filter((l) => l.tier === 'T3' || l.tier === 'T4')
      const improved = highTier.filter((l) => l.ledToImprovement === true)
      const totalCost = relevant.reduce((sum, l) => sum + l.cost, 0)
      const improvementRate = highTier.length > 0 ? Number((improved.length / highTier.length).toFixed(3)) : 0
      return {
        projectId,
        totalRuns: relevant.length,
        highTierRuns: highTier.length,
        verifiedImprovements: improved.length,
        highTierImprovementRate: improvementRate,
        totalCost,
        recommendation:
          highTier.length >= 3 && improvementRate < 0.3
            ? 'downgrade_routine_checks_to_T1_or_T2'
            : 'maintain_current_tier_routing',
      }
    },
  }
}

export function createWorkspaceGovernance({ workspaceId, projects = [], intelligence, evolution = null, clock: storeClock } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const projectMap = new Map(projects.map((p) => [p.id, structuredClone(p)]))
  const proposals = new Map()
  const audits = new Map()

  return {
    listProjects() {
      return [...projectMap.values()].map((p) => structuredClone(p))
    },

    submitOptiProposal(spec, { clock } = {}) {
      if (!spec.id || !spec.projectId || !spec.title) {
        throw new Error('INVALID_OPTI_PROPOSAL')
      }
      const clk = getClock(clock)
      const record = {
        id: spec.id,
        proposedBy: 'Opti',
        projectId: spec.projectId,
        title: spec.title,
        category: spec.category ?? 'optimization',
        authorityLevel: spec.authorityLevel ?? 'L1',
        withinDeclaredBounds: Boolean(spec.withinDeclaredBounds),
        sampleSize: spec.sampleSize ?? 0,
        parameters: structuredClone(spec.parameters ?? {}),
        expectedImpact: structuredClone(spec.expectedImpact ?? {}),
        status: 'pending_neo_audit',
        createdAt: clk.now(),
      }
      proposals.set(record.id, record)
      return structuredClone(record)
    },

    auditProposalWithNeo(proposalId, policy = {}, { clock } = {}) {
      const prop = proposals.get(proposalId)
      if (!prop) throw new Error(`PROPOSAL_NOT_FOUND:${proposalId}`)
      const clk = getClock(clock)
      const findings = []
      const minSamples = policy.minSamples ?? 30

      if (prop.sampleSize < minSamples) {
        findings.push({ code: 'INSUFFICIENT_SAMPLES', severity: 'high', message: `Sample size ${prop.sampleSize} < required ${minSamples}` })
      }
      if (policy.requiresContractCheck && !policy.contractVerified) {
        findings.push({ code: 'CONTRACT_COMPLIANCE_UNVERIFIED', severity: 'high', message: 'Existing customer contract terms not verified' })
      }
      if (policy.exceptionCasesVerified === false) {
        findings.push({ code: 'UNVERIFIED_EXCEPTION_CASES', severity: 'high', message: 'Automation lacks verified exception handling' })
      }
      if (policy.guardrailRiskDetected) {
        findings.push({ code: 'GUARDRAIL_RISK', severity: 'high', message: String(policy.guardrailRiskMessage ?? 'Secondary guardrail degradation detected') })
      }

      let verdict = 'escalate_to_owner'
      if (policy.forceHalt || findings.some((f) => f.code === 'CONTRACT_COMPLIANCE_UNVERIFIED' || f.code === 'UNVERIFIED_EXCEPTION_CASES')) {
        verdict = 'halted_by_neo'
      } else if (findings.length === 0 && prop.withinDeclaredBounds && (prop.authorityLevel === 'L3' || prop.authorityLevel === 'L4')) {
        verdict = 'approved_within_bounds'
      }

      prop.status = verdict
      const auditRecord = {
        proposalId,
        auditedBy: 'NEO',
        independentOf: 'Opti',
        verdict,
        findings,
        auditedAt: clk.now(),
      }
      audits.set(proposalId, auditRecord)

      if (evolution) {
        evolution.record({
          id: `neo-audit-${proposalId}`,
          kind: 'Evaluation',
          ruleId: prop.projectId,
          authorId: 'NEO',
          authorKind: 'ai_agent',
          summary: `NEO verdict=${verdict} on Opti proposal "${prop.title}" (${findings.length} findings)`,
          clock: clk,
        })
      }

      return structuredClone(auditRecord)
    },

    buildOwnerBriefing() {
      const allProposals = [...proposals.values()]
      const decisionsRequired = allProposals
        .filter((p) => p.status === 'escalate_to_owner' || p.status === 'halted_by_neo')
        .map((p) => ({
          proposalId: p.id,
          projectId: p.projectId,
          title: p.title,
          status: p.status,
          neoFindings: audits.get(p.id)?.findings ?? [],
        }))

      const allSignals = intelligence ? intelligence.listSignals() : []
      return {
        workspaceId,
        projects: this.listProjects(),
        decisionsRequired,
        signalsCount: allSignals.length,
        issues: allSignals.filter((s) => s.severity === 'high' || s.severity === 'critical'),
        opportunities: allProposals.filter((p) => p.status === 'approved_within_bounds'),
        budget: intelligence ? intelligence.getBudgetSummary() : null,
      }
    },
  }
}
