/**
 * Flapbase Intelligence Engine & Dual-Agent Governance v1 (Public OSS Contract):
 * - 5 Intelligence Tiers (T0 Deterministic .. T4 Advanced Reasoning)
 * - 5 Standard Observers (Performance, Process, Customer, Resource, Strategy) & 5 Deterministic Triggers
 * - 5 Core Primitives: Signal, Observer (with Checkpoint), Router, Hierarchical Budget (with period reset & NEO reserve), Evaluation
 * - COO (Opti) & Independent Auditor (NEO) dual-agent governance with independent evidence verification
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

function periodKeyFromClock(clk) {
  return String(clk.now()).slice(0, 7) // YYYY-MM
}

/**
 * Intelligence Engine v1: Signal, Observer (with Checkpoint), Router, Hierarchical Budget, Evaluation.
 * Supports snapshot() and fork() for Crossload environment isolation.
 */
export function createIntelligenceEngine({ clock: storeClock, budget = null, evolution = null, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const observers = new Map()
  const signals = (initialState?.signals ?? []).map((s) => structuredClone(s))
  const inferenceLogs = (initialState?.inferenceLogs ?? []).map((l) => structuredClone(l))
  const reservations = new Map((initialState?.reservations ?? []).map((r) => [r.reservationId, structuredClone(r)]))

  if (initialState?.observers) {
    for (const obs of initialState.observers) observers.set(obs.id, structuredClone(obs))
  }

  const initialPeriod = periodKeyFromClock(getClock())
  const budgetState = initialState?.budgetState
    ? structuredClone(initialState.budgetState)
    : {
        period: initialPeriod,
        monthly: budget?.monthly ?? 30000,
        currency: budget?.currency ?? 'JPY',
        reserveCriticalAuditRatio: budget?.reserveCriticalAuditRatio ?? 0.1,
        allocation: { ...(budget?.allocation ?? {}) },
        spentByProject: {},
        reservedByProject: {},
        spentOperationalTotal: 0,
        reservedOperationalTotal: 0,
        spentCriticalAudit: 0,
        reservedCriticalAudit: 0,
      }

  // Sync updated budget configuration while preserving persisted runtime counters.
  if (initialState?.budgetState && budget) {
    if (typeof budget.monthly === 'number') budgetState.monthly = budget.monthly
    if (typeof budget.currency === 'string') budgetState.currency = budget.currency
    if (typeof budget.reserveCriticalAuditRatio === 'number') {
      budgetState.reserveCriticalAuditRatio = budget.reserveCriticalAuditRatio
    }
    if (budget.allocation) {
      budgetState.allocation = { ...budget.allocation }
    }
  }

  function operationalLimit() {
    return Number((budgetState.monthly * (1 - budgetState.reserveCriticalAuditRatio)).toFixed(2))
  }

  function projectBudgetLimit(projectId) {
    const distributable = operationalLimit()
    const share = budgetState.allocation[projectId]
    return typeof share === 'number' ? Number((distributable * share).toFixed(2)) : distributable
  }

  function criticalAuditReserveLimit() {
    return Number((budgetState.monthly * budgetState.reserveCriticalAuditRatio).toFixed(2))
  }

  function ensurePeriod(clk) {
    const currentPeriod = periodKeyFromClock(clk)
    if (budgetState.period !== currentPeriod) {
      budgetState.period = currentPeriod
      budgetState.spentByProject = {}
      budgetState.reservedByProject = {}
      budgetState.spentOperationalTotal = 0
      budgetState.reservedOperationalTotal = 0
      budgetState.spentCriticalAudit = 0
      budgetState.reservedCriticalAudit = 0
      reservations.clear()
      for (const obs of observers.values()) {
        obs.runsThisMonth = 0
        obs.costThisMonth = 0
      }
    }
  }

  return {
    snapshot() {
      return {
        observers: [...observers.values()].map((o) => structuredClone(o)),
        signals: signals.map((s) => structuredClone(s)),
        inferenceLogs: inferenceLogs.map((l) => structuredClone(l)),
        reservations: [...reservations.values()].map((r) => structuredClone(r)),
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
        checkpoint: {
          lastEvaluatedAt: spec.checkpoint?.lastEvaluatedAt ?? null,
          lastTriggeredAt: spec.checkpoint?.lastTriggeredAt ?? spec.lastTriggeredAt ?? null,
          lastObservedCounts: { ...(spec.checkpoint?.lastObservedCounts ?? {}) },
          lastProcessedEvents: [...(spec.checkpoint?.lastProcessedEvents ?? [])],
        },
      }
      observers.set(record.id, record)
      return structuredClone(record)
    },

    syncObserver(spec) {
      const existing = observers.get(spec.id)
      if (!existing) return this.registerObserver(spec)
      if (!spec.projectId || !OBSERVER_TYPES.includes(spec.observerType)) {
        throw new Error(`INVALID_OBSERVER_SPEC:${spec?.id ?? 'unknown'}`)
      }
      const authorityLevel = spec.authorityLevel ?? 'L1'
      if (!AI_AUTHORITY_LEVELS.includes(authorityLevel)) {
        throw new Error(`UNKNOWN_AUTHORITY_LEVEL:${authorityLevel}`)
      }
      existing.projectId = spec.projectId
      existing.observerType = spec.observerType
      existing.target = spec.target ?? null
      existing.triggers = structuredClone(spec.triggers ?? [])
      existing.cooldownHours = spec.cooldownHours ?? 24
      existing.budget = {
        maxRunsPerMonth: spec.budget?.maxRunsPerMonth ?? 20,
        maxCostPerMonth: spec.budget?.maxCostPerMonth ?? 3000,
        currency: spec.budget?.currency ?? budgetState.currency,
      }
      existing.authorityLevel = authorityLevel
      existing.adjustableBounds = structuredClone(spec.adjustableBounds ?? null)
      return structuredClone(existing)
    },

    getObserver(observerId) {
      const obs = observers.get(observerId)
      return obs ? structuredClone(obs) : null
    },

    evaluateObserverTriggers(observerId, snapshot = {}, { clock } = {}) {
      const obs = observers.get(observerId)
      if (!obs) throw new Error(`OBSERVER_NOT_FOUND:${observerId}`)
      const clk = getClock(clock)
      ensurePeriod(clk)
      const nowMs = Date.parse(clk.now())
      obs.checkpoint.lastEvaluatedAt = clk.now()

      if (obs.lastTriggeredAt) {
        const elapsedHours = (nowMs - Date.parse(obs.lastTriggeredAt)) / 3_600_000
        if (elapsedHours < obs.cooldownHours) {
          return { observerId, projectId: obs.projectId, triggered: false, reason: 'COOLDOWN_ACTIVE', matchedTriggers: [], evaluatedAt: clk.now() }
        }
      }
      if (obs.runsThisMonth >= obs.budget.maxRunsPerMonth || obs.costThisMonth >= obs.budget.maxCostPerMonth) {
        return { observerId, projectId: obs.projectId, triggered: false, reason: 'OBSERVER_BUDGET_EXHAUSTED', matchedTriggers: [], evaluatedAt: clk.now() }
      }

      const matchedTriggers = []
      const countUpdates = {}
      const newProcessedEvents = []

      for (const t of obs.triggers) {
        if (!TRIGGER_TYPES.includes(t.type)) throw new Error(`UNKNOWN_TRIGGER_TYPE:${t.type}`)
        if (t.type === 'time') {
          const intervalMs = (t.intervalDays ?? 7) * 86_400_000
          const lastMs = obs.lastTriggeredAt ? Date.parse(obs.lastTriggeredAt) : 0
          if (nowMs - lastMs >= intervalMs) matchedTriggers.push({ type: 'time', detail: `interval >= ${t.intervalDays ?? 7}d` })
        } else if (t.type === 'count') {
          const count = snapshot.counts?.[t.event] ?? 0
          const prevCount = obs.checkpoint.lastObservedCounts[t.event] ?? 0
          const delta = count - prevCount
          const step = t.every ?? 100
          if (delta >= step) {
            matchedTriggers.push({ type: 'count', event: t.event, count, delta, previousCount: prevCount })
            countUpdates[t.event] = count
          }
        } else if (t.type === 'threshold') {
          const actual = snapshot.metrics?.[t.metric]
          const minSamples = t.minimumSamples ?? 0
          const providedSamples = snapshot.samples?.[t.metric] ?? snapshot.sampleSize
          const samples = typeof providedSamples === 'number' ? providedSamples : (minSamples > 0 ? 0 : Infinity)
          if (typeof actual === 'number' && samples >= minSamples) {
            if (typeof t.below === 'number' && actual < t.below) {
              matchedTriggers.push({ type: 'threshold', metric: t.metric, actual, samples, rule: `< ${t.below}` })
            }
            if (typeof t.above === 'number' && actual > t.above) {
              matchedTriggers.push({ type: 'threshold', metric: t.metric, actual, samples, rule: `> ${t.above}` })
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
            const eventKey = snapshot.eventIds?.[t.event] ?? `${t.event}@${snapshot.windowEnd ?? 'snapshot'}`
            if (!obs.checkpoint.lastProcessedEvents.includes(eventKey)) {
              matchedTriggers.push({ type: 'event', event: t.event, eventKey })
              newProcessedEvents.push(eventKey)
            }
          }
        }
      }

      if (matchedTriggers.length > 0) {
        obs.lastTriggeredAt = clk.now()
        obs.checkpoint.lastTriggeredAt = clk.now()
        for (const [ev, cnt] of Object.entries(countUpdates)) {
          obs.checkpoint.lastObservedCounts[ev] = cnt
        }
        for (const evKey of newProcessedEvents) {
          obs.checkpoint.lastProcessedEvents.push(evKey)
        }
        obs.runsThisMonth += 1
        return {
          observerId,
          projectId: obs.projectId,
          triggered: true,
          reason: 'TRIGGERS_MATCHED',
          matchedTriggers,
          checkpoint: structuredClone(obs.checkpoint),
          evaluatedAt: clk.now(),
        }
      }
      return {
        observerId,
        projectId: obs.projectId,
        triggered: false,
        reason: 'NO_TRIGGER_MATCHED',
        matchedTriggers: [],
        checkpoint: structuredClone(obs.checkpoint),
        evaluatedAt: clk.now(),
      }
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

    reserveBudget({ reservationId, projectId, estimatedCost, isCriticalAudit = false, clock }) {
      const clk = getClock(clock)
      ensurePeriod(clk)
      if (estimatedCost < 0) throw new Error('INVALID_BUDGET_AMOUNT')
      if (isCriticalAudit) {
        const remaining = criticalAuditReserveLimit() - (budgetState.spentCriticalAudit + budgetState.reservedCriticalAudit)
        if (estimatedCost > remaining) throw new Error(`CRITICAL_AUDIT_RESERVE_EXCEEDED:${remaining}<${estimatedCost}`)
        budgetState.reservedCriticalAudit += estimatedCost
      } else {
        const wsRemaining = operationalLimit() - (budgetState.spentOperationalTotal + budgetState.reservedOperationalTotal)
        if (estimatedCost > wsRemaining) throw new Error(`WORKSPACE_AI_BUDGET_EXCEEDED:${wsRemaining}<${estimatedCost}`)
        const projSpent = (budgetState.spentByProject[projectId] ?? 0) + (budgetState.reservedByProject[projectId] ?? 0)
        const projLimit = projectBudgetLimit(projectId)
        if (projSpent + estimatedCost > projLimit) {
          throw new Error(`PROJECT_AI_BUDGET_EXCEEDED:${projectId}:${projLimit - projSpent}<${estimatedCost}`)
        }
        budgetState.reservedOperationalTotal += estimatedCost
        budgetState.reservedByProject[projectId] = (budgetState.reservedByProject[projectId] ?? 0) + estimatedCost
      }
      const rv = { reservationId, projectId, estimatedCost, isCriticalAudit, status: 'reserved', occurredAt: clk.now() }
      reservations.set(reservationId, rv)
      return structuredClone(rv)
    },

    settleBudget({ reservationId, actualCost, tier, purpose, observerId = null, clock }) {
      const clk = getClock(clock)
      ensurePeriod(clk)
      const rv = reservations.get(reservationId)
      if (!rv || rv.status !== 'reserved') throw new Error(`BUDGET_RESERVATION_NOT_ACTIVE:${reservationId}`)
      if (rv.isCriticalAudit) {
        budgetState.reservedCriticalAudit = Math.max(0, budgetState.reservedCriticalAudit - rv.estimatedCost)
      } else {
        budgetState.reservedOperationalTotal = Math.max(0, budgetState.reservedOperationalTotal - rv.estimatedCost)
        budgetState.reservedByProject[rv.projectId] = Math.max(0, (budgetState.reservedByProject[rv.projectId] ?? 0) - rv.estimatedCost)
      }
      rv.status = 'settled'
      return this.consumeBudget({
        projectId: rv.projectId,
        tier,
        cost: actualCost,
        purpose,
        observerId,
        isCriticalAudit: rv.isCriticalAudit,
        clock: clk,
      })
    },

    consumeBudget({ projectId, tier, cost, purpose, observerId = null, isCriticalAudit = false, clock }) {
      const clk = getClock(clock)
      ensurePeriod(clk)
      if (!INTELLIGENCE_TIERS.includes(tier)) throw new Error(`UNKNOWN_INTELLIGENCE_TIER:${tier}`)

      if (isCriticalAudit) {
        const remainingReserve = criticalAuditReserveLimit() - (budgetState.spentCriticalAudit + budgetState.reservedCriticalAudit)
        if (cost > remainingReserve) {
          throw new Error(`CRITICAL_AUDIT_RESERVE_EXCEEDED:${remainingReserve}<${cost}`)
        }
        budgetState.spentCriticalAudit += cost
      } else {
        const wsRemaining = operationalLimit() - (budgetState.spentOperationalTotal + budgetState.reservedOperationalTotal)
        if (cost > wsRemaining) {
          throw new Error(`WORKSPACE_AI_BUDGET_EXCEEDED:${wsRemaining}<${cost}`)
        }
        const spent = (budgetState.spentByProject[projectId] ?? 0) + (budgetState.reservedByProject[projectId] ?? 0)
        const limit = projectBudgetLimit(projectId)
        if (spent + cost > limit) {
          throw new Error(`PROJECT_AI_BUDGET_EXCEEDED:${projectId}:${limit - spent}<${cost}`)
        }
        if (observerId) {
          const obs = observers.get(observerId)
          if (obs) {
            const obsRemaining = obs.budget.maxCostPerMonth - obs.costThisMonth
            if (cost > obsRemaining) {
              throw new Error(`OBSERVER_BUDGET_EXCEEDED:${observerId}:${obsRemaining}<${cost}`)
            }
            obs.costThisMonth += cost
          }
        }
        budgetState.spentOperationalTotal += cost
        budgetState.spentByProject[projectId] = (budgetState.spentByProject[projectId] ?? 0) + cost
      }

      const log = {
        runId: `inf-${inferenceLogs.length + 1}`,
        projectId,
        observerId,
        tier,
        cost,
        purpose,
        isCriticalAudit,
        period: budgetState.period,
        ledToImprovement: null,
        verifiedByNeo: false,
        occurredAt: clk.now(),
      }
      inferenceLogs.push(log)
      return structuredClone(log)
    },

    getBudgetSummary({ clock } = {}) {
      if (clock) ensurePeriod(getClock(clock))
      const projects = {}
      const allIds = new Set([...Object.keys(budgetState.allocation), ...Object.keys(budgetState.spentByProject)])
      const opLimit = operationalLimit()
      const opRemaining = Number((opLimit - budgetState.spentOperationalTotal - budgetState.reservedOperationalTotal).toFixed(2))
      for (const pid of allIds) {
        const limit = projectBudgetLimit(pid)
        const spent = budgetState.spentByProject[pid] ?? 0
        const reserved = budgetState.reservedByProject[pid] ?? 0
        projects[pid] = {
          limit,
          spent,
          reserved,
          remaining: Number(Math.min(limit - spent - reserved, opRemaining).toFixed(2)),
        }
      }
      const auditLimit = criticalAuditReserveLimit()
      return {
        period: budgetState.period,
        monthly: budgetState.monthly,
        currency: budgetState.currency,
        operational: {
          limit: opLimit,
          spent: budgetState.spentOperationalTotal,
          reserved: budgetState.reservedOperationalTotal,
          remaining: opRemaining,
        },
        criticalAuditReserve: {
          limit: auditLimit,
          spent: budgetState.spentCriticalAudit,
          reserved: budgetState.reservedCriticalAudit,
          remaining: Number((auditLimit - budgetState.spentCriticalAudit - budgetState.reservedCriticalAudit).toFixed(2)),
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

export function createWorkspaceGovernance({
  workspaceId,
  projects = [],
  delegationPolicies = {},
  intelligence,
  evolution = null,
  clock: storeClock,
} = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const projectMap = new Map(projects.map((p) => [p.id, structuredClone(p)]))
  const delegationMap = new Map(Object.entries(delegationPolicies).map(([pid, pol]) => [pid, structuredClone(pol)]))
  const proposals = new Map()
  const audits = new Map()

  return {
    listProjects() {
      return [...projectMap.values()].map((p) => structuredClone(p))
    },

    registerDelegationPolicy(projectId, policy) {
      if (!projectId || !policy || !AI_AUTHORITY_LEVELS.includes(policy.authorityLevel)) {
        throw new Error(`INVALID_DELEGATION_POLICY:${projectId}`)
      }
      delegationMap.set(projectId, structuredClone(policy))
      return structuredClone(policy)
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
      const actualDelegation = policy.actualDelegation ?? delegationMap.get(prop.projectId) ?? null
      const minSamples = policy.minSamples ?? actualDelegation?.minSamples ?? 30

      // 1. Independent sample evidence verification (never trust Opti's self-reported sampleSize alone)
      const observedSampleSize = typeof policy.observedSampleSize === 'number' ? policy.observedSampleSize : null
      if (observedSampleSize === null) {
        findings.push({
          code: 'UNVERIFIED_SAMPLE_EVIDENCE',
          severity: 'medium',
          message: 'NEO requires independently observed sample size rather than Opti self-report',
        })
        if (prop.sampleSize < minSamples) {
          findings.push({ code: 'INSUFFICIENT_SAMPLES', severity: 'high', message: `Reported sample size ${prop.sampleSize} < required ${minSamples}` })
        }
      } else if (observedSampleSize < minSamples) {
        findings.push({ code: 'INSUFFICIENT_SAMPLES', severity: 'high', message: `Observed sample size ${observedSampleSize} < required ${minSamples}` })
      }

      // 2. Independent Owner delegation verification (never trust Opti's self-reported authorityLevel/withinDeclaredBounds)
      if (!actualDelegation) {
        findings.push({
          code: 'UNVERIFIED_DELEGATION',
          severity: 'medium',
          message: `No independent Owner delegation policy found for project ${prop.projectId}`,
        })
      } else {
        const claimedIdx = AI_AUTHORITY_LEVELS.indexOf(prop.authorityLevel)
        const delegatedIdx = AI_AUTHORITY_LEVELS.indexOf(actualDelegation.authorityLevel)
        if (claimedIdx > delegatedIdx) {
          findings.push({
            code: 'AUTHORITY_CLAIM_MISMATCH',
            severity: 'high',
            message: `Opti claimed ${prop.authorityLevel} but Owner delegated ${actualDelegation.authorityLevel}`,
          })
        }
        if (Array.isArray(actualDelegation.allowedCategories) && !actualDelegation.allowedCategories.includes(prop.category)) {
          findings.push({
            code: 'CATEGORY_OUTSIDE_DELEGATION',
            severity: 'high',
            message: `Category ${prop.category} is outside delegated categories`,
          })
        }
        if (policy.withinVerifiedBounds === false) {
          findings.push({
            code: 'OUTSIDE_VERIFIED_BOUNDS',
            severity: 'high',
            message: 'NEO verified that proposed parameters exceed delegated bounds',
          })
        }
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
      } else if (
        findings.length === 0 &&
        actualDelegation &&
        (actualDelegation.authorityLevel === 'L3' || actualDelegation.authorityLevel === 'L4') &&
        policy.withinVerifiedBounds === true
      ) {
        verdict = 'approved_within_bounds'
      }

      prop.status = verdict
      const auditRecord = {
        proposalId,
        auditedBy: 'NEO',
        independentOf: 'Opti',
        verdict,
        verifiedDelegation: actualDelegation ? structuredClone(actualDelegation) : null,
        observedSampleSize,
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
