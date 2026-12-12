/**
 * Flapbase Business Architecture v1:
 * - 5 Top-level Business Activities (Strategize, Create, Acquire, Deliver, Evolve)
 * - 5 Business Models & 25 Reference Cases (Product, Service, Access, Media, Platform)
 * - 25 Core Activity Patterns (5x5 matrix) & 5 Platform Foundations
 * - Matryoshka BusinessUnit Composite Contract (Goal, Input, Execution, Output, Evaluation)
 * - 5 Maturity Stages & Circuit Freezing with Degradation Reopening
 * - 5-Primitive Resource Ledger (Resource, Location, Capacity, Movement, Time)
 * - Minimal Crossload Growth Model Simulator
 * - Flapbase Self-Improvement Loop (v1 Dogfooding Proof)
 */

export const PLATFORM_FOUNDATIONS = Object.freeze([
  Object.freeze({ id: 'Definition', role: 'Define business purpose, schema, rules, and structure.' }),
  Object.freeze({ id: 'Creation', role: 'Produce products, services, apps, sites, designs, and videos.' }),
  Object.freeze({ id: 'Execution', role: 'Execute business operations across humans, AI agents, and robotics.' }),
  Object.freeze({ id: 'Simulation', role: 'Validate future scenarios and rule changes in Crossload.' }),
  Object.freeze({ id: 'Evolution', role: 'Evolve definitions continuously from observed outcomes and knowledge.' }),
])

export const BUSINESS_ACTIVITIES = Object.freeze([
  Object.freeze({ id: 'strategize', nameEn: 'Strategize', nameJa: '構想', coreQuestion: '誰にどんな価値を提供するか' }),
  Object.freeze({ id: 'create', nameEn: 'Create', nameJa: '創造', coreQuestion: '何を作るか' }),
  Object.freeze({ id: 'acquire', nameEn: 'Acquire', nameJa: '獲得', coreQuestion: 'どう顧客に届けるか' }),
  Object.freeze({ id: 'deliver', nameEn: 'Deliver', nameJa: '提供', coreQuestion: 'どう価値を実現するか' }),
  Object.freeze({ id: 'evolve', nameEn: 'Evolve', nameJa: '改善', coreQuestion: 'どうよりよくするか' }),
])

export const BUSINESS_MODELS = Object.freeze([
  Object.freeze({ id: 'Product', valueDelivery: 'Sell created goods or digital assets', examples: ['digital_course', 'templates', 'software', 'ecommerce', 'manufacturing'] }),
  Object.freeze({ id: 'Service', valueDelivery: 'Deliver human or AI professional services', examples: ['online_consultation', 'contract_dev', 'marketing_agency', 'professional_services', 'construction_maintenance'] }),
  Object.freeze({ id: 'Access', valueDelivery: 'Provide ongoing usage rights', examples: ['saas', 'online_school', 'paid_membership', 'facility_rental', 'real_estate_lease'] }),
  Object.freeze({ id: 'Media', valueDelivery: 'Monetize information and audience attention', examples: ['sns_creator', 'owned_media', 'affiliate', 'webinar', 'live_event'] }),
  Object.freeze({ id: 'Platform', valueDelivery: 'Connect multiple participants', examples: ['digital_marketplace', 'expert_matching', 'crowdsourcing', 'recruiting', 'logistics_brokerage'] }),
])

export const REFERENCE_BUSINESS_CASES = Object.freeze([
  Object.freeze({ id: 'digital_course_sales', model: 'Product', nameJa: 'デジタル教材販売', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'template_asset_sales', model: 'Product', nameJa: 'テンプレート・素材販売', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'software_sales', model: 'Product', nameJa: 'ソフトウェア販売', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'ecommerce_retail', model: 'Product', nameJa: 'EC・物販', digitalCompleteness: 'low', priority: 'P1' }),
  Object.freeze({ id: 'manufacturing_wholesale', model: 'Product', nameJa: '製造・卸売', digitalCompleteness: 'low', priority: 'P2' }),
  Object.freeze({ id: 'online_consultation', model: 'Service', nameJa: 'オンライン相談', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'contract_development', model: 'Service', nameJa: '受託開発・制作', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'marketing_agency', model: 'Service', nameJa: 'マーケティング代行', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'professional_advisory', model: 'Service', nameJa: '士業・専門サービス', digitalCompleteness: 'medium', priority: 'P1' }),
  Object.freeze({ id: 'construction_maintenance', model: 'Service', nameJa: '建設・施工・設備保守', digitalCompleteness: 'low', priority: 'P2' }),
  Object.freeze({ id: 'saas', model: 'Access', nameJa: 'SaaS', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'online_school', model: 'Access', nameJa: 'オンラインスクール', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'paid_membership', model: 'Access', nameJa: '有料会員サービス', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'facility_rental', model: 'Access', nameJa: '施設予約・レンタル', digitalCompleteness: 'low', priority: 'P1' }),
  Object.freeze({ id: 'real_estate_lease', model: 'Access', nameJa: '住宅・不動産賃貸', digitalCompleteness: 'low', priority: 'P2' }),
  Object.freeze({ id: 'sns_creator', model: 'Media', nameJa: 'SNSクリエイター', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'owned_media', model: 'Media', nameJa: 'オウンドメディア', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'affiliate_media', model: 'Media', nameJa: 'アフィリエイト', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'webinar', model: 'Media', nameJa: 'Webセミナー', digitalCompleteness: 'high', priority: 'P0' }),
  Object.freeze({ id: 'live_event', model: 'Media', nameJa: 'リアルイベント', digitalCompleteness: 'medium', priority: 'P1' }),
  Object.freeze({ id: 'digital_marketplace', model: 'Platform', nameJa: 'デジタルマーケット', digitalCompleteness: 'high', priority: 'P1' }),
  Object.freeze({ id: 'expert_matching', model: 'Platform', nameJa: '専門家マッチング', digitalCompleteness: 'high', priority: 'P1' }),
  Object.freeze({ id: 'crowdsourcing', model: 'Platform', nameJa: 'クラウドソーシング', digitalCompleteness: 'high', priority: 'P1' }),
  Object.freeze({ id: 'recruiting_agency', model: 'Platform', nameJa: '人材紹介', digitalCompleteness: 'medium', priority: 'P1' }),
  Object.freeze({ id: 'logistics_brokerage', model: 'Platform', nameJa: '物流・配送仲介', digitalCompleteness: 'low', priority: 'P2' }),
])

export const BUSINESS_ACTIVITY_PATTERNS = Object.freeze([
  Object.freeze({ id: 'strategize.market_research', activity: 'strategize', nameJa: '市場調査', nameEn: 'Market Research' }),
  Object.freeze({ id: 'strategize.customer_understanding', activity: 'strategize', nameJa: '顧客理解', nameEn: 'Customer Understanding' }),
  Object.freeze({ id: 'strategize.value_design', activity: 'strategize', nameJa: '価値設計', nameEn: 'Value Design' }),
  Object.freeze({ id: 'strategize.business_design', activity: 'strategize', nameJa: '事業設計', nameEn: 'Business Design' }),
  Object.freeze({ id: 'strategize.planning_goals', activity: 'strategize', nameJa: '計画・目標', nameEn: 'Planning & Goals' }),
  Object.freeze({ id: 'create.product_development', activity: 'create', nameJa: '商品開発', nameEn: 'Product Development' }),
  Object.freeze({ id: 'create.content_production', activity: 'create', nameJa: 'コンテンツ制作', nameEn: 'Content Production' }),
  Object.freeze({ id: 'create.site_building', activity: 'create', nameJa: 'サイト制作', nameEn: 'Site Building' }),
  Object.freeze({ id: 'create.app_building', activity: 'create', nameJa: 'アプリ構築', nameEn: 'App Building' }),
  Object.freeze({ id: 'create.operations_building', activity: 'create', nameJa: '業務構築', nameEn: 'Operations Building' }),
  Object.freeze({ id: 'acquire.publishing', activity: 'acquire', nameJa: '情報発信', nameEn: 'Publishing' }),
  Object.freeze({ id: 'acquire.advertising', activity: 'acquire', nameJa: '広告', nameEn: 'Advertising' }),
  Object.freeze({ id: 'acquire.lead_generation', activity: 'acquire', nameJa: '見込み客獲得', nameEn: 'Lead Generation' }),
  Object.freeze({ id: 'acquire.nurturing', activity: 'acquire', nameJa: '顧客育成', nameEn: 'Customer Nurturing' }),
  Object.freeze({ id: 'acquire.sales_closing', activity: 'acquire', nameJa: '商談・販売', nameEn: 'Sales & Closing' }),
  Object.freeze({ id: 'deliver.intake', activity: 'deliver', nameJa: '受付', nameEn: 'Intake' }),
  Object.freeze({ id: 'deliver.contract_billing', activity: 'deliver', nameJa: '契約・決済', nameEn: 'Contract & Billing' }),
  Object.freeze({ id: 'deliver.fulfillment', activity: 'deliver', nameJa: '履行・納品', nameEn: 'Fulfillment & Delivery' }),
  Object.freeze({ id: 'deliver.customer_support', activity: 'deliver', nameJa: '顧客対応', nameEn: 'Customer Support' }),
  Object.freeze({ id: 'deliver.retention_renewal', activity: 'deliver', nameJa: '継続・更新', nameEn: 'Retention & Renewal' }),
  Object.freeze({ id: 'evolve.measurement', activity: 'evolve', nameJa: '計測', nameEn: 'Measurement' }),
  Object.freeze({ id: 'evolve.analysis', activity: 'evolve', nameJa: '分析', nameEn: 'Analysis' }),
  Object.freeze({ id: 'evolve.hypothesis', activity: 'evolve', nameJa: '仮説', nameEn: 'Hypothesis' }),
  Object.freeze({ id: 'evolve.experiment', activity: 'evolve', nameJa: '実験', nameEn: 'Experiment' }),
  Object.freeze({ id: 'evolve.revision', activity: 'evolve', nameJa: '改訂', nameEn: 'Revision' }),
])

export const MATURITY_STAGES = Object.freeze([
  'Explore',
  'Experiment',
  'Validated',
  'Standardized',
  'Automated',
])

export const MATURITY_STAGE_GOVERNANCE = Object.freeze({
  Explore: Object.freeze({ stage: 'Explore', executionMode: 'human_ai_freeform', ruleStrength: 'Experiment', knowledgeStatus: 'provisional' }),
  Experiment: Object.freeze({ stage: 'Experiment', executionMode: 'hypothesis_comparison', ruleStrength: 'Experiment', knowledgeStatus: 'provisional' }),
  Validated: Object.freeze({ stage: 'Validated', executionMode: 'reproducible_recipe', ruleStrength: 'Heuristic', knowledgeStatus: 'supported' }),
  Standardized: Object.freeze({ stage: 'Standardized', executionMode: 'deterministic_workflow', ruleStrength: 'Procedure', knowledgeStatus: 'supported' }),
  Automated: Object.freeze({ stage: 'Automated', executionMode: 'autonomous_within_policy', ruleStrength: 'Policy', knowledgeStatus: 'supported' }),
})

export const RESOURCE_PRIMITIVES = Object.freeze([
  'Resource',
  'Location',
  'Capacity',
  'Movement',
  'Time',
])

export const RECOMMENDED_MAX_BRANCHES = 5

function defaultClock() {
  return {
    kind: 'system',
    now: () => new Date().toISOString(),
    systemNow: () => new Date().toISOString(),
  }
}

export function createBusinessUnit(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('INVALID_BUSINESS_UNIT')
  for (const key of ['id', 'goal', 'input', 'execution', 'output', 'evaluation']) {
    if (!spec[key]) throw new Error(`MISSING_BUSINESS_UNIT_CONTRACT:${key}`)
  }
  const children = (spec.children ?? []).map((child) =>
    child._kind === 'BusinessUnit' ? child : createBusinessUnit(child),
  )
  const maxBranches = spec.maxBranches ?? RECOMMENDED_MAX_BRANCHES
  if (spec.strictBranchLimit && children.length > maxBranches) {
    throw new Error(`MATRYOSHKA_BRANCH_LIMIT_EXCEEDED:${spec.id}:${children.length}>${maxBranches}`)
  }
  return {
    _kind: 'BusinessUnit',
    id: spec.id,
    name: spec.name ?? spec.id,
    level: spec.level ?? 0,
    activity: spec.activity ?? null,
    appSurface: spec.appSurface ?? null,
    maturityStage: spec.maturityStage ?? 'Explore',
    goal: structuredClone(spec.goal),
    input: structuredClone(spec.input),
    execution: {
      workflow: spec.execution.workflow ?? null,
      executorKind: spec.execution.executorKind ?? 'deterministic_workflow',
      sideEffects: [...(spec.execution.sideEffects ?? [])],
      resourceRequirements: structuredClone(spec.execution.resourceRequirements ?? []),
      rollbackPolicy: spec.execution.rollbackPolicy ?? null,
      handler: typeof spec.execution.handler === 'function' ? spec.execution.handler : null,
    },
    output: structuredClone(spec.output),
    evaluation: structuredClone(spec.evaluation),
    children,
    branchWarning: children.length > maxBranches ? `Unit ${spec.id} has ${children.length} children (recommended <= ${maxBranches})` : null,
  }
}

export function summarizeBusinessUnitForSupervisor(unit, state = {}) {
  const childSummaries = unit.children.map((c) => {
    const cState = state.children?.[c.id] ?? {}
    return {
      id: c.id,
      name: c.name,
      status: cState.status ?? 'pending',
      hasIssues: (cState.issues?.length ?? 0) > 0,
      hasDecisionRequests: (cState.decisionRequests?.length ?? 0) > 0,
    }
  })
  const completedCount = childSummaries.filter((c) => c.status === 'completed').length
  const progressRatio =
    typeof state.progressRatio === 'number'
      ? state.progressRatio
      : childSummaries.length > 0
        ? completedCount / childSummaries.length
        : state.status === 'completed'
          ? 1
          : 0

  return {
    unitId: unit.id,
    name: unit.name,
    maturityStage: unit.maturityStage,
    goal: unit.goal,
    progress: {
      status: state.status ?? (progressRatio >= 1 ? 'completed' : progressRatio > 0 ? 'in_progress' : 'pending'),
      ratio: Number(progressRatio.toFixed(4)),
      completedChildren: completedCount,
      totalChildren: childSummaries.length,
    },
    outcomes: structuredClone(state.outcomes ?? {}),
    issues: structuredClone(state.issues ?? []),
    decisionRequests: structuredClone(state.decisionRequests ?? []),
    anomalyChildren: childSummaries.filter((c) => c.hasIssues || c.hasDecisionRequests).map((c) => c.id),
  }
}

export function drillDownBusinessUnit(unit, childId) {
  return unit.children.find((c) => c.id === childId) ?? null
}

export function executeBusinessUnit(unit, context, inputPayload = {}) {
  const conceptId = inputPayload.conceptId ?? unit.goal?.conceptId ?? unit.id
  const correlationId = inputPayload.correlationId ?? context.runId
  const childResults = {}
  const childStates = {}
  const issues = []
  const decisionRequests = []

  let localOutput = {}
  if (typeof unit.execution.handler === 'function') {
    const res = unit.execution.handler({ unit, context, input: inputPayload, conceptId, correlationId })
    localOutput = res?.output ?? res ?? {}
    if (Array.isArray(res?.issues)) issues.push(...res.issues)
    if (Array.isArray(res?.decisionRequests)) decisionRequests.push(...res.decisionRequests)
  }

  let runningPayload = { ...inputPayload, ...localOutput, conceptId, correlationId }
  for (const child of unit.children) {
    const cRes = executeBusinessUnit(child, context, runningPayload)
    childResults[child.id] = cRes
    childStates[child.id] = {
      status: cRes.status,
      outcomes: cRes.output,
      issues: cRes.issues,
      decisionRequests: cRes.decisionRequests,
    }
    if (cRes.issues.length > 0) {
      for (const iss of cRes.issues) issues.push({ unitId: child.id, ...iss })
    }
    if (cRes.decisionRequests.length > 0) {
      for (const req of cRes.decisionRequests) decisionRequests.push({ unitId: child.id, ...req })
    }
    runningPayload = { ...runningPayload, ...cRes.output, conceptId, correlationId }
  }

  const event = context.events.record({
    eventId: context.random.nextUuid(),
    environmentId: context.environmentId,
    projectId: context.projectId,
    eventType: `business_unit.${unit.id}.executed`,
    blueprintId: unit.activity ?? 'business_unit',
    recordId: context.random.nextUuid(),
    actionId: unit.execution.workflow ?? unit.id,
    actorId: context.actor.id,
    occurredAt: context.clock.now(),
    recordedAt: context.clock.systemNow(),
    correlationId,
    definitionVersion: context.definitionVersion,
    payload: {
      unitId: unit.id,
      conceptId,
      appSurface: unit.appSurface,
      maturityStage: unit.maturityStage,
      output: localOutput,
      issuesCount: issues.length,
    },
  })

  const status = issues.length > 0 ? 'attention_required' : 'completed'
  const summary = summarizeBusinessUnitForSupervisor(unit, {
    status,
    outcomes: runningPayload,
    issues,
    decisionRequests,
    children: childStates,
  })

  return {
    unitId: unit.id,
    conceptId,
    correlationId,
    status,
    output: runningPayload,
    localOutput,
    issues,
    decisionRequests,
    childResults,
    summary,
    event,
  }
}

export function createCircuitRegistry({ clock: storeClock, evolution = null, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const circuits = new Map()
  if (initialState?.circuits) {
    for (const c of initialState.circuits) circuits.set(c.id, structuredClone(c))
  }

  return {
    snapshot() {
      return { circuits: [...circuits.values()].map((c) => structuredClone(c)) }
    },

    fork({ clock, evolution: forkedEvolution } = {}) {
      return createCircuitRegistry({
        clock: clock ?? storeClock,
        evolution: forkedEvolution ?? (evolution?.fork ? evolution.fork({ clock }) : evolution),
        initialState: this.snapshot(),
      })
    },

    registerCircuit(spec) {
      const stage = spec.stage ?? 'Explore'
      if (!MATURITY_STAGES.includes(stage)) throw new Error(`UNKNOWN_MATURITY_STAGE:${stage}`)
      const clk = getClock(spec.clock)
      const record = {
        id: spec.id,
        revision: spec.revision ?? 1,
        stage,
        governance: MATURITY_STAGE_GOVERNANCE[stage],
        applicableContext: structuredClone(spec.applicableContext ?? {}),
        metrics: {
          primary: spec.metrics?.primary ?? null,
          guardrails: structuredClone(spec.metrics?.guardrails ?? []),
        },
        monitoring: {
          reviewIntervalDays: spec.monitoring?.reviewIntervalDays ?? 30,
          reopenOnDegradation: spec.monitoring?.reopenOnDegradation ?? true,
          lastReviewedAt: spec.monitoring?.lastReviewedAt ?? clk.now(),
        },
        frozenRecipe: structuredClone(spec.frozenRecipe ?? null),
        adjustable: structuredClone(spec.adjustable ?? null),
        constraints: structuredClone(spec.constraints ?? null),
        history: [{ stage, occurredAt: clk.now(), reason: 'registered' }],
      }
      circuits.set(record.id, record)
      return structuredClone(record)
    },

    getCircuit(id) {
      const rec = circuits.get(id)
      return rec ? structuredClone(rec) : null
    },

    promoteCircuit(
      id,
      nextStage,
      {
        reason = 'validated_improvement',
        frozenRecipe = undefined,
        hypothesis = null,
        evidence = null,
        approvedBy = null,
        testsPassed = false,
        delegation = null,
        budgetLimit = null,
        adjustable = undefined,
        constraints = undefined,
        guardrails = undefined,
        clock,
      } = {},
    ) {
      const rec = circuits.get(id)
      if (!rec) throw new Error(`CIRCUIT_NOT_FOUND:${id}`)
      if (!MATURITY_STAGES.includes(nextStage)) throw new Error(`UNKNOWN_MATURITY_STAGE:${nextStage}`)

      const currentIdx = MATURITY_STAGES.indexOf(rec.stage)
      const nextIdx = MATURITY_STAGES.indexOf(nextStage)
      if (nextStage !== 'Explore' && nextIdx !== currentIdx + 1) {
        throw new Error(`CIRCUIT_STAGE_SKIP_NOT_ALLOWED:${rec.stage}->${nextStage}`)
      }

      const effectiveRecipe = frozenRecipe !== undefined ? frozenRecipe : rec.frozenRecipe
      const effectiveGuardrails = guardrails !== undefined ? guardrails : rec.metrics.guardrails
      const effectiveConstraints = constraints !== undefined ? constraints : rec.constraints

      if (nextStage === 'Experiment') {
        if (!hypothesis && !rec.metrics.primary) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Experiment_requires_hypothesis_or_primary_metric')
        }
      } else if (nextStage === 'Validated') {
        const hasSampleEvidence = Boolean(evidence && (Number(evidence.sampleSize ?? 0) > 0 || evidence.reproducible === true))
        if (!hasSampleEvidence) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Validated_requires_experiment_evidence')
        }
      } else if (nextStage === 'Standardized') {
        if (!effectiveRecipe) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Standardized_requires_frozenRecipe')
        }
        if (!approvedBy && !testsPassed) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Standardized_requires_approval_or_testsPassed')
        }
      } else if (nextStage === 'Automated') {
        if (!effectiveRecipe) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Automated_requires_frozenRecipe')
        }
        if (!Array.isArray(effectiveGuardrails) || effectiveGuardrails.length === 0) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Automated_requires_monitoring_guardrails')
        }
        if (!delegation && budgetLimit === null && !effectiveConstraints) {
          throw new Error('CIRCUIT_PROMOTION_EVIDENCE_MISSING:Automated_requires_delegation_or_budget_constraints')
        }
      }

      const clk = getClock(clock)
      rec.stage = nextStage
      rec.governance = MATURITY_STAGE_GOVERNANCE[nextStage]
      rec.revision += 1
      if (frozenRecipe !== undefined) rec.frozenRecipe = structuredClone(frozenRecipe)
      if (adjustable !== undefined) rec.adjustable = structuredClone(adjustable)
      if (constraints !== undefined) rec.constraints = structuredClone(constraints)
      if (guardrails !== undefined) rec.metrics.guardrails = structuredClone(guardrails)
      rec.monitoring.lastReviewedAt = clk.now()
      rec.history.push({ stage: nextStage, occurredAt: clk.now(), reason })
      return structuredClone(rec)
    },

    evaluateCircuitHealth(id, observedMetrics = {}, { clock, authorId = 'insight-agent' } = {}) {
      const rec = circuits.get(id)
      if (!rec) throw new Error(`CIRCUIT_NOT_FOUND:${id}`)
      const clk = getClock(clock)
      const nowMs = Date.parse(clk.now())
      const violations = []

      for (const g of rec.metrics.guardrails) {
        const actual = observedMetrics[g.metric]
        if (typeof actual !== 'number') continue
        if (typeof g.max === 'number' && actual > g.max) {
          violations.push({ metric: g.metric, rule: `<= ${g.max}`, actual })
        }
        if (typeof g.min === 'number' && actual < g.min) {
          violations.push({ metric: g.metric, rule: `>= ${g.min}`, actual })
        }
      }

      const lastReviewMs = Date.parse(rec.monitoring.lastReviewedAt)
      const daysSinceReview = (nowMs - lastReviewMs) / 86_400_000
      const reviewOverdue = daysSinceReview > rec.monitoring.reviewIntervalDays

      let reopened = false
      if (violations.length > 0 && rec.monitoring.reopenOnDegradation && rec.stage !== 'Explore') {
        rec.stage = 'Explore'
        rec.governance = MATURITY_STAGE_GOVERNANCE.Explore
        rec.history.push({ stage: 'Explore', occurredAt: clk.now(), reason: 'reopened_on_guardrail_degradation' })
        reopened = true

        if (evolution) {
          evolution.record({
            id: `circuit-reopen-${rec.id}-${rec.history.length}`,
            kind: 'Knowledge',
            ruleId: rec.id,
            authorId,
            authorKind: 'ai_agent',
            summary: `Circuit ${rec.id} reopened to Explore due to guardrail violations: ${violations.map((v) => `${v.metric}=${v.actual} (${v.rule})`).join(', ')}`,
            knowledgeStatus: 'contested',
            applicableContext: rec.applicableContext,
            clock: clk,
          })
        }
      }

      return {
        circuitId: rec.id,
        stage: rec.stage,
        healthy: violations.length === 0 && !reviewOverdue,
        violations,
        reviewOverdue,
        reopened,
        evaluatedAt: clk.now(),
      }
    },
  }
}

export function createResourceLedger({ clock: storeClock, initialState = null } = {}) {
  const getClock = (c) => c ?? storeClock ?? defaultClock()
  const resources = new Map()
  const reservations = new Map()
  const movements = (initialState?.movements ?? []).map((m) => structuredClone(m))

  if (initialState) {
    for (const r of initialState.resources ?? []) resources.set(r.id, structuredClone(r))
    for (const rv of initialState.reservations ?? []) reservations.set(rv.reservationId, structuredClone(rv))
  }

  return {
    snapshot() {
      return {
        resources: [...resources.values()].map((r) => structuredClone(r)),
        reservations: [...reservations.values()].map((rv) => structuredClone(rv)),
        movements: movements.map((m) => structuredClone(m)),
      }
    },

    fork({ clock } = {}) {
      return createResourceLedger({
        clock: clock ?? storeClock,
        initialState: this.snapshot(),
      })
    },

    registerResource({ id, kind = 'digital', unit = 'count', locationId = 'default', capacity, available = capacity }) {
      if (!id || typeof capacity !== 'number' || capacity < 0) {
        throw new Error('INVALID_RESOURCE_SPEC')
      }
      const record = { id, kind, unit, locationId, capacity, available, reserved: 0 }
      resources.set(id, record)
      return structuredClone(record)
    },

    getBalance(id) {
      const rec = resources.get(id)
      return rec ? structuredClone(rec) : null
    },

    reserve({ reservationId, resourceId, quantity, validFrom = null, validUntil = null, clock }) {
      const rec = resources.get(resourceId)
      if (!rec) throw new Error(`RESOURCE_NOT_FOUND:${resourceId}`)
      if (quantity <= 0 || quantity > rec.available) {
        throw new Error(`INSUFFICIENT_CAPACITY:${resourceId}:${rec.available}<${quantity}`)
      }
      const clk = getClock(clock)
      rec.available -= quantity
      rec.reserved += quantity
      const rv = {
        reservationId,
        resourceId,
        locationId: rec.locationId,
        quantity,
        validFrom: validFrom ?? clk.now(),
        validUntil,
        status: 'reserved',
        occurredAt: clk.now(),
      }
      reservations.set(reservationId, rv)
      movements.push({ type: 'reserve', resourceId, locationId: rec.locationId, quantity, reservationId, occurredAt: clk.now() })
      return structuredClone(rv)
    },

    consume({ resourceId, quantity, reservationId = null, reason = 'execution', clock }) {
      const rec = resources.get(resourceId)
      if (!rec) throw new Error(`RESOURCE_NOT_FOUND:${resourceId}`)
      const clk = getClock(clock)
      if (reservationId) {
        const rv = reservations.get(reservationId)
        if (!rv || rv.status !== 'reserved' || rv.resourceId !== resourceId) {
          throw new Error(`RESERVATION_NOT_ACTIVE:${reservationId}`)
        }
        const consumeQty = quantity ?? rv.quantity
        if (consumeQty > rv.quantity) throw new Error(`EXCEEDS_RESERVATION:${reservationId}`)
        rec.reserved -= consumeQty
        rv.status = 'consumed'
        movements.push({ type: 'consume', resourceId, locationId: rec.locationId, quantity: consumeQty, reservationId, reason, occurredAt: clk.now() })
        return structuredClone(rec)
      }
      if (quantity <= 0 || quantity > rec.available) {
        throw new Error(`INSUFFICIENT_CAPACITY:${resourceId}:${rec.available}<${quantity}`)
      }
      rec.available -= quantity
      movements.push({ type: 'consume', resourceId, locationId: rec.locationId, quantity, reason, occurredAt: clk.now() })
      return structuredClone(rec)
    },

    release({ reservationId, clock }) {
      const rv = reservations.get(reservationId)
      if (!rv || rv.status !== 'reserved') throw new Error(`RESERVATION_NOT_ACTIVE:${reservationId}`)
      const rec = resources.get(rv.resourceId)
      const clk = getClock(clock)
      rec.reserved -= rv.quantity
      rec.available += rv.quantity
      rv.status = 'released'
      movements.push({ type: 'release', resourceId: rv.resourceId, locationId: rec.locationId, quantity: rv.quantity, reservationId, occurredAt: clk.now() })
      return structuredClone(rec)
    },

    move({ fromResourceId, toResourceId, quantity, clock }) {
      const from = resources.get(fromResourceId)
      const to = resources.get(toResourceId)
      if (!from || !to) throw new Error('RESOURCE_NOT_FOUND_FOR_MOVE')
      if (quantity <= 0 || quantity > from.available) {
        throw new Error(`INSUFFICIENT_CAPACITY:${fromResourceId}:${from.available}<${quantity}`)
      }
      const clk = getClock(clock)
      from.available -= quantity
      to.available += quantity
      to.capacity = Math.max(to.capacity, to.available + to.reserved)
      movements.push({
        type: 'move',
        fromResourceId,
        toResourceId,
        fromLocationId: from.locationId,
        toLocationId: to.locationId,
        quantity,
        occurredAt: clk.now(),
      })
      return { from: structuredClone(from), to: structuredClone(to) }
    },

    listMovements() {
      return movements.map((m) => structuredClone(m))
    },
  }
}

export function simulateGrowthModel(scenario) {
  const name = scenario.name ?? 'baseline'
  const months = Math.max(1, Math.trunc(scenario.months ?? 6))
  const postsPerMonth = scenario.postsPerMonth ?? 12
  const articlesPerMonth = scenario.articlesPerMonth ?? 4
  const demosPerMonth = scenario.demosPerMonth ?? 2
  const impressionsPerPost = scenario.impressionsPerPost ?? 2500
  const impressionsPerArticle = scenario.impressionsPerArticle ?? 1800
  const impressionsPerDemo = scenario.impressionsPerDemo ?? 4000
  const ctr = scenario.ctr ?? 0.025
  const signupRate = scenario.signupRate ?? 0.08
  const activationRate = scenario.activationRate ?? 0.55
  const paidConversionRate = scenario.paidConversionRate ?? 0.12
  const arpuMonthly = scenario.arpuMonthly ?? 49
  const monthlyChurnRate = scenario.monthlyChurnRate ?? 0.05
  const supportHoursPerPaidCustomer = scenario.supportHoursPerPaidCustomer ?? 0.25

  let activePaidCustomers = scenario.initialPaidCustomers ?? 0
  let cumulativeRevenue = 0
  let cumulativeSignups = 0
  const timeline = []

  for (let month = 1; month <= months; month++) {
    const impressions =
      postsPerMonth * impressionsPerPost +
      articlesPerMonth * impressionsPerArticle +
      demosPerMonth * impressionsPerDemo
    const visits = Math.round(impressions * ctr)
    const signups = Math.round(visits * signupRate)
    const activatedUsers = Math.round(signups * activationRate)
    const newPaid = Math.round(activatedUsers * paidConversionRate)
    const churned = Math.round(activePaidCustomers * monthlyChurnRate)
    activePaidCustomers = Math.max(0, activePaidCustomers - churned + newPaid)
    const mrr = activePaidCustomers * arpuMonthly
    cumulativeRevenue += mrr
    cumulativeSignups += signups
    const supportHours = Number((activePaidCustomers * supportHoursPerPaidCustomer).toFixed(2))
    timeline.push({ month, impressions, visits, signups, activatedUsers, newPaid, churned, activePaidCustomers, mrr, supportHours })
  }

  const finalMonth = timeline[timeline.length - 1]
  return {
    name,
    months,
    finalMrr: finalMonth.mrr,
    finalActivePaidCustomers: finalMonth.activePaidCustomers,
    cumulativeRevenue,
    cumulativeSignups,
    finalSupportHoursPerMonth: finalMonth.supportHours,
    timeline,
  }
}

export function compareGrowthScenarios(baselineInput, variants = []) {
  const baseline = simulateGrowthModel({ ...baselineInput, name: baselineInput.name ?? 'baseline' })
  const evaluated = variants.map((v) => {
    const res = simulateGrowthModel({ ...baselineInput, ...v })
    return {
      ...res,
      deltaFinalMrr: res.finalMrr - baseline.finalMrr,
      deltaCumulativeRevenue: res.cumulativeRevenue - baseline.cumulativeRevenue,
      deltaSupportHours: Number((res.finalSupportHoursPerMonth - baseline.finalSupportHoursPerMonth).toFixed(2)),
    }
  })
  evaluated.sort((a, b) => b.deltaFinalMrr - a.deltaFinalMrr)
  return {
    baseline,
    variants: evaluated,
    nextBestExperiment: evaluated[0]?.name ?? baseline.name,
  }
}

export function createFlapbaseSelfImprovementLoop({ conceptId = 'shared-understanding-demo' } = {}) {
  return createBusinessUnit({
    id: 'flapbase.self_improvement_loop',
    name: 'Flapbase Self-Improving Business (v1 Loop)',
    level: 0,
    maturityStage: 'Experiment',
    goal: { objective: 'complete_self_improving_business_loop', conceptId },
    input: { required: ['customerProblem', 'targetAudience'] },
    execution: { workflow: 'flapbase_dogfooding_v1', executorKind: 'hybrid_human_ai' },
    output: { artifacts: ['demo', 'site', 'design', 'motion', 'publication', 'signups', 'improvementProposal'] },
    evaluation: { metrics: ['qualified_signups', 'activation_rate', 'next_experiment'] },
    children: [
      {
        id: 'flapbase.strategize',
        name: '構想 (Strategize)',
        level: 1,
        activity: 'strategize',
        maturityStage: 'Validated',
        goal: { objective: 'define_problem_and_offer', conceptId },
        input: { required: ['customerProblem'] },
        execution: {
          workflow: 'strategize.value_design',
          handler: ({ input }) => ({
            output: {
              offerTitle: 'Flapbase Shared Understanding Demo',
              problemStatement: input.customerProblem ?? 'Repeated manual retraining for rotating staff',
              priceHypothesisMonthly: 49,
            },
          }),
        },
        output: { produces: ['offerTitle', 'problemStatement', 'priceHypothesisMonthly'] },
        evaluation: { metrics: ['problem_clarity'] },
      },
      {
        id: 'flapbase.create',
        name: '創造 (Create)',
        level: 1,
        activity: 'create',
        maturityStage: 'Standardized',
        goal: { objective: 'produce_linked_assets', conceptId },
        input: { required: ['offerTitle', 'problemStatement'] },
        execution: { workflow: 'create.multi_surface_bundle' },
        output: { produces: ['demoPath', 'sitePageId', 'designAssetId', 'motionVideoId'] },
        evaluation: { metrics: ['asset_bundle_completeness'] },
        children: [
          {
            id: 'flapbase.create.app',
            name: 'Flap App (デモ構築)',
            level: 2,
            activity: 'create',
            appSurface: 'Flap App',
            maturityStage: 'Standardized',
            goal: { objective: 'build_interactive_demo', conceptId },
            input: { required: ['offerTitle'] },
            execution: {
              workflow: 'app.build_demo',
              handler: () => ({ output: { demoPath: '/demos/shared-understanding' } }),
            },
            output: { produces: ['demoPath'] },
            evaluation: { metrics: ['demo_pass_rate'] },
          },
          {
            id: 'flapbase.create.site',
            name: 'Flap Site (紹介LP)',
            level: 2,
            activity: 'create',
            appSurface: 'Flap Site',
            maturityStage: 'Standardized',
            goal: { objective: 'build_landing_page', conceptId },
            input: { required: ['offerTitle', 'demoPath'] },
            execution: {
              workflow: 'site.build_lp',
              handler: () => ({ output: { sitePageId: 'lp-shared-understanding-v1' } }),
            },
            output: { produces: ['sitePageId'] },
            evaluation: { metrics: ['site_check_score'] },
          },
          {
            id: 'flapbase.create.design',
            name: 'Flap Design (SNS・説明画像)',
            level: 2,
            activity: 'create',
            appSurface: 'Flap Design',
            maturityStage: 'Validated',
            goal: { objective: 'create_social_visuals', conceptId },
            input: { required: ['offerTitle'] },
            execution: {
              workflow: 'design.render_recipe',
              handler: () => ({ output: { designAssetId: 'design-su-card-v1' } }),
            },
            output: { produces: ['designAssetId'] },
            evaluation: { metrics: ['click_through_rate'] },
          },
          {
            id: 'flapbase.create.motion',
            name: 'Flap Motion (短尺デモ動画)',
            level: 2,
            activity: 'create',
            appSurface: 'Flap Motion',
            maturityStage: 'Experiment',
            goal: { objective: 'create_demo_video', conceptId },
            input: { required: ['demoPath'] },
            execution: {
              workflow: 'motion.render_short_demo',
              handler: () => ({ output: { motionVideoId: 'motion-su-30s-v1' } }),
            },
            output: { produces: ['motionVideoId'] },
            evaluation: { metrics: ['video_completion_rate'] },
          },
        ],
      },
      {
        id: 'flapbase.acquire',
        name: '獲得 (Acquire)',
        level: 1,
        activity: 'acquire',
        appSurface: 'Publisher',
        maturityStage: 'Experiment',
        goal: { objective: 'publish_and_capture_leads', conceptId },
        input: { required: ['sitePageId', 'designAssetId', 'motionVideoId'] },
        execution: {
          workflow: 'publisher.distribute_bundle',
          sideEffects: ['PublishSite', 'Notify'],
          handler: ({ input }) => ({
            output: {
              publicationId: `pub-${input.sitePageId}`,
              attributedVisits: 320,
              attributedLeads: 28,
            },
          }),
        },
        output: { produces: ['publicationId', 'attributedVisits', 'attributedLeads'] },
        evaluation: { metrics: ['attributedVisits', 'attributedLeads'] },
      },
      {
        id: 'flapbase.deliver',
        name: '提供 (Deliver)',
        level: 1,
        activity: 'deliver',
        appSurface: 'Flap App',
        maturityStage: 'Validated',
        goal: { objective: 'onboard_and_activate_users', conceptId },
        input: { required: ['attributedLeads', 'demoPath'] },
        execution: {
          workflow: 'deliver.demo_onboarding',
          handler: ({ input }) => ({
            output: {
              activatedAccounts: Math.round((input.attributedLeads ?? 0) * 0.6),
              paidConversions: Math.max(1, Math.round((input.attributedLeads ?? 0) * 0.15)),
            },
          }),
        },
        output: { produces: ['activatedAccounts', 'paidConversions'] },
        evaluation: { metrics: ['activatedAccounts', 'paidConversions'] },
      },
      {
        id: 'flapbase.evolve',
        name: '改善 (Evolve)',
        level: 1,
        activity: 'evolve',
        appSurface: 'Insight',
        maturityStage: 'Experiment',
        goal: { objective: 'measure_and_select_next_experiment', conceptId },
        input: { required: ['attributedVisits', 'activatedAccounts', 'paidConversions'] },
        execution: {
          workflow: 'insight.analyze_and_propose',
          handler: ({ input }) => {
            const comparison = compareGrowthScenarios(
              { name: 'current_baseline', months: 6, demosPerMonth: 2, activationRate: 0.55 },
              [
                { name: 'more_demos', demosPerMonth: 4 },
                { name: 'better_onboarding', activationRate: 0.72 },
              ],
            )
            return {
              output: {
                observedActivationRate:
                  input.attributedLeads > 0 ? Number((input.activatedAccounts / input.attributedLeads).toFixed(2)) : 0,
                nextBestExperiment: comparison.nextBestExperiment,
                growthComparison: comparison,
              },
            }
          },
        },
        output: { produces: ['observedActivationRate', 'nextBestExperiment', 'growthComparison'] },
        evaluation: { metrics: ['nextBestExperiment'] },
      },
    ],
  })
}
