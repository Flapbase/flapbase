import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import {
  BUSINESS_ACTIVITIES,
  BUSINESS_ACTIVITY_PATTERNS,
  MATURITY_STAGES,
  PLATFORM_FOUNDATIONS,
  compareGrowthScenarios,
  createFlapbaseSelfImprovementLoop,
  executeBusinessUnit,
  simulateGrowthModel,
} from '../packages/blueprints/src/v1/business-architecture.js'
import {
  GOVERNANCE_ROLES,
  INTELLIGENCE_TIERS,
  INTELLIGENCE_TIER_SPECS,
  createIntelligenceEngine,
  createWorkspaceGovernance,
} from '../packages/blueprints/src/v1/intelligence-governance.js'
import {
  createExecutionContext,
  createSeededRandom,
  createVirtualClock,
} from '../packages/blueprints/src/v1/runtime.js'

function flagValue(args, flag) {
  const idx = args.indexOf(flag)
  if (idx === -1) return undefined
  const val = args[idx + 1]
  if (!val || val.startsWith('-')) throw new Error(`Missing value for ${flag}`)
  return val
}

function loadGovernanceFile(dir) {
  for (const rel of ['flapbase/governance.json', '.base/governance.json', 'governance.json']) {
    const full = join(dir, rel)
    if (existsSync(full)) {
      try {
        const parsed = JSON.parse(readFileSync(full, 'utf8'))
        if (parsed && typeof parsed === 'object') return parsed
      } catch {
        return {}
      }
    }
  }
  return {}
}

function governanceStatePath(dir) {
  if (existsSync(join(dir, 'flapbase'))) return join(dir, 'flapbase/.local/governance-state.json')
  if (existsSync(join(dir, '.base'))) return join(dir, '.base/local/governance-state.json')
  return join(dir, 'flapbase/.local/governance-state.json')
}

function loadGovernanceState(dir) {
  const stateFile = governanceStatePath(dir)
  if (!existsSync(stateFile)) return null
  try {
    const parsed = JSON.parse(readFileSync(stateFile, 'utf8'))
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

function saveGovernanceState(dir, snapshot) {
  const stateFile = governanceStatePath(dir)
  mkdirSync(dirname(stateFile), { recursive: true })
  writeFileSync(stateFile, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  return stateFile
}

function loadMetricsSnapshotsFile(dir) {
  for (const rel of [
    'flapbase/metrics/snapshots.json',
    '.base/metrics/snapshots.json',
    'flapbase/.local/snapshots.json',
    '.base/local/snapshots.json',
  ]) {
    const full = join(dir, rel)
    if (existsSync(full)) {
      try {
        const parsed = JSON.parse(readFileSync(full, 'utf8'))
        if (parsed && typeof parsed === 'object') return parsed
      } catch {
        return {}
      }
    }
  }
  return {}
}

function resolveProjects(dir, explicitProjects, configuredProjects) {
  if (Array.isArray(explicitProjects) && explicitProjects.length > 0) return explicitProjects
  if (Array.isArray(configuredProjects) && configuredProjects.length > 0) return configuredProjects
  const workspaceId = basename(dir) || 'workspace'
  return [{ id: workspaceId, name: workspaceId, primaryGoal: 'Primary workspace operations' }]
}

export function runGovernanceCliCommand(command, args) {
  const json = args.includes('--json')
  const targetDir = resolve(flagValue(args, '--dir') ?? process.cwd())
  const workspaceId = basename(targetDir) || 'workspace'

  if (command === 'overview') {
    const govFile = loadGovernanceFile(targetDir)
    const persistedState = loadGovernanceState(targetDir)
    const projects = resolveProjects(targetDir, undefined, govFile.projects)
    const engine = createIntelligenceEngine({
      initialState: persistedState,
      budget: govFile.budget ?? {
        monthly: 30000,
        currency: 'JPY',
        reserveCriticalAuditRatio: 0.1,
      },
    })
    let selfImprovementLoop = null
    if (args.includes('--self-loop')) {
      const loop = createFlapbaseSelfImprovementLoop()
      const ctx = createExecutionContext({
        workspaceId,
        projectId: projects[0].id,
        environmentKind: 'crossload',
        actor: { id: 'opti-crossload', role: 'operator', authorized: true },
        random: createSeededRandom(42),
      })
      const result = executeBusinessUnit(loop, ctx, {
        customerProblem: 'Repeated manual retraining for rotating staff',
        targetAudience: 'SMB operations teams',
      })
      selfImprovementLoop = {
        unitId: result.unitId,
        status: result.status,
        summary: result.summary,
        nextBestExperiment: result.output.nextBestExperiment ?? null,
      }
    }
    const overview = {
      workspaceId,
      portfolio: {
        projectsCount: projects.length,
        projects,
        configuredObserversCount: Array.isArray(govFile.observers) ? govFile.observers.length : 0,
        hasPersistedState: persistedState !== null,
        budget: engine.getBudgetSummary(),
      },
      architecture: {
        foundations: PLATFORM_FOUNDATIONS.map((f) => f.id),
        activities: BUSINESS_ACTIVITIES,
        activityPatternsCount: BUSINESS_ACTIVITY_PATTERNS.length,
        maturityStages: MATURITY_STAGES,
        intelligenceTiers: INTELLIGENCE_TIERS,
        governanceRoles: GOVERNANCE_ROLES,
      },
      selfImprovementLoop,
    }
    if (json) return JSON.stringify(overview, null, 2) + '\n'
    return [
      `Workspace Overview: ${overview.workspaceId}`,
      `- Projects (${overview.portfolio.projectsCount}): ${projects.map((p) => p.name).join(', ')}`,
      `- AI Budget: ${overview.portfolio.budget.monthly} ${overview.portfolio.budget.currency} (Audit Reserve: ${overview.portfolio.budget.criticalAuditReserve.limit})`,
      ...(selfImprovementLoop ? [`- Self-Improvement Loop: ${selfImprovementLoop.status} (next: ${selfImprovementLoop.nextBestExperiment})`] : []),
    ].join('\n') + '\n'
  }

  if (command === 'observer') {
    const rawInput = flagValue(args, '--input')
    const nowIso = flagValue(args, '--now')
    const noPersist = args.includes('--no-persist')
    const explicitPersist = args.includes('--persist')
    const workspaceMode = args.includes('--workspace') || !rawInput

    if (workspaceMode) {
      const govFile = loadGovernanceFile(targetDir)
      const metricsFile = loadMetricsSnapshotsFile(targetDir)
      const persistedState = loadGovernanceState(targetDir)
      const clock = nowIso ? createVirtualClock(nowIso) : undefined
      const engine = createIntelligenceEngine({
        clock,
        initialState: persistedState,
        budget: govFile.budget ?? null,
      })
      const projectFilter = flagValue(args, '--project')
      const configured = (Array.isArray(govFile.observers) ? govFile.observers : []).filter(
        (o) => !projectFilter || o.projectId === projectFilter,
      )
      const results = []
      for (const spec of configured) {
        const registered = engine.getObserver(spec.id) ?? engine.registerObserver(spec)
        const projectSnap = metricsFile.projects?.[spec.projectId] ?? {}
        const snapshot = {
          ...projectSnap,
          windowEnd: projectSnap.windowEnd ?? metricsFile.updatedAt ?? nowIso,
        }
        const evaluation = engine.evaluateObserverTriggers(registered.id, snapshot, { clock })
        const severity = evaluation.triggered ? 'high' : 'low'
        const routing = engine.routeIntelligence({ severity, confidence: 0.85 })
        const emitted = evaluation.triggered
          ? engine.emitSignal({
              projectId: registered.projectId,
              observerId: registered.id,
              signalType: `${registered.observerType.toLowerCase()}.trigger_matched`,
              severity,
              recommendedTier: routing.tier,
              summary: `Observer ${registered.id} matched ${evaluation.matchedTriggers.length} trigger(s)`,
            }, { clock })
          : null
        results.push({
          observerId: registered.id,
          projectId: registered.projectId,
          observerType: registered.observerType,
          evaluation,
          routing: { ...routing, tierSpec: INTELLIGENCE_TIER_SPECS[routing.tier] },
          signal: emitted?.signal ?? null,
          deduplicated: emitted?.deduplicated ?? false,
        })
      }
      let persistedTo = null
      if (!noPersist && configured.length > 0) {
        persistedTo = saveGovernanceState(targetDir, engine.snapshot())
      }
      const report = {
        workspaceRoot: targetDir,
        evaluatedCount: results.length,
        triggeredCount: results.filter((r) => r.evaluation.triggered).length,
        results,
        budgetSummary: engine.getBudgetSummary({ clock }),
        persistedTo,
      }
      if (json) return JSON.stringify(report, null, 2) + '\n'
      return [
        `Workspace Observers (${report.evaluatedCount} evaluated, ${report.triggeredCount} triggered${persistedTo ? ', state persisted' : ''})`,
        ...results.map((r) => `  - ${r.observerId} (${r.projectId}/${r.observerType}): ${r.evaluation.triggered ? 'TRIGGERED' : 'ok'} [${r.routing.tier}]`),
      ].join('\n') + '\n'
    }

    let parsed
    try {
      parsed = JSON.parse(rawInput)
    } catch {
      throw new Error('Invalid JSON passed to --input')
    }
    const effectiveNow = parsed.nowIso ?? nowIso
    const clock = effectiveNow ? createVirtualClock(effectiveNow) : undefined
    const persistedState = loadGovernanceState(targetDir)
    const engine = createIntelligenceEngine({ clock, initialState: persistedState, budget: parsed.budget ?? null })
    const obsSpec = parsed.observer ?? {
      id: 'default-observer',
      projectId: workspaceId,
      observerType: 'Performance',
      triggers: [],
    }
    const registered = engine.getObserver(obsSpec.id) ?? engine.registerObserver(obsSpec)
    const evaluation = engine.evaluateObserverTriggers(registered.id, parsed.snapshot ?? {}, { clock })
    const routingInput = parsed.routing ?? {}
    const severity = routingInput.severity ?? (evaluation.triggered ? 'high' : 'low')
    const routing = engine.routeIntelligence({
      severity,
      confidence: routingInput.confidence ?? 0.85,
      hasDeterministicRule: Boolean(routingInput.hasDeterministicRule),
      statisticalOnly: Boolean(routingInput.statisticalOnly),
      isStrategic: Boolean(routingInput.isStrategic),
      isIndependentAudit: Boolean(routingInput.isIndependentAudit),
      sampleAuditRate: routingInput.sampleAuditRate ?? 0,
      random: typeof routingInput.seed === 'number' ? createSeededRandom(routingInput.seed) : null,
    })
    const emitted = evaluation.triggered
      ? engine.emitSignal({
          projectId: registered.projectId,
          observerId: registered.id,
          signalType: `${registered.observerType.toLowerCase()}.trigger_matched`,
          severity,
          recommendedTier: routing.tier,
          summary: `Observer ${registered.id} matched ${evaluation.matchedTriggers.length} trigger(s)`,
        }, { clock })
      : null
    let persistedTo = null
    if (explicitPersist || (parsed.persist && !noPersist)) {
      persistedTo = saveGovernanceState(targetDir, engine.snapshot())
    }
    const report = {
      observer: engine.getObserver(registered.id) ?? registered,
      evaluation,
      routing: { ...routing, tierSpec: INTELLIGENCE_TIER_SPECS[routing.tier] },
      signal: emitted?.signal ?? null,
      budgetSummary: engine.getBudgetSummary({ clock }),
      persistedTo,
    }
    if (json) return JSON.stringify(report, null, 2) + '\n'
    return [
      `Observer ${registered.id} (${registered.projectId}/${registered.observerType})`,
      `- Triggered: ${evaluation.triggered ? 'YES' : 'NO'} (${evaluation.reason})`,
      `- Recommended Tier: ${routing.tier} (${INTELLIGENCE_TIER_SPECS[routing.tier].kind})`,
    ].join('\n') + '\n'
  }

  if (command === 'briefing') {
    const rawInput = flagValue(args, '--input')
    const nowIso = flagValue(args, '--now')
    const persist = args.includes('--persist')
    let parsed = {}
    if (rawInput) {
      try {
        parsed = JSON.parse(rawInput)
      } catch {
        throw new Error('Invalid JSON passed to --input')
      }
    }
    const govFile = loadGovernanceFile(targetDir)
    const persistedState = loadGovernanceState(targetDir)
    const effectiveNow = parsed.nowIso ?? nowIso
    const clock = effectiveNow ? createVirtualClock(effectiveNow) : undefined
    const projects = resolveProjects(targetDir, parsed.projects, govFile.projects)
    const engine = createIntelligenceEngine({
      clock,
      initialState: persistedState,
      budget: parsed.budget ?? govFile.budget ?? { monthly: 30000, currency: 'JPY', reserveCriticalAuditRatio: 0.1 },
    })
    for (const sig of parsed.signals ?? []) engine.emitSignal(sig, { clock })
    for (const run of parsed.inferenceRuns ?? []) {
      const logged = engine.consumeBudget({ ...run, clock })
      if (typeof run.ledToImprovement === 'boolean') {
        engine.recordInferenceOutcome({ runId: logged.runId, ledToImprovement: run.ledToImprovement, verifiedByNeo: run.verifiedByNeo })
      }
    }
    const gov = createWorkspaceGovernance({
      workspaceId: parsed.workspaceId ?? workspaceId,
      projects,
      delegationPolicies: parsed.delegationPolicies ?? govFile.delegationPolicies ?? {},
      intelligence: engine,
      clock,
    })
    const audits = []
    for (const prop of parsed.proposals ?? []) {
      gov.submitOptiProposal(prop, { clock })
      audits.push(gov.auditProposalWithNeo(prop.id, prop.auditPolicy ?? {}, { clock }))
    }
    let persistedTo = null
    if (persist || parsed.persist) {
      persistedTo = saveGovernanceState(targetDir, engine.snapshot())
    }
    const report = {
      briefing: gov.buildOwnerBriefing(),
      audits,
      roiAudit: engine.auditIntelligenceRoi(),
      governanceRoles: GOVERNANCE_ROLES,
      persistedTo,
    }
    if (json) return JSON.stringify(report, null, 2) + '\n'
    return [
      `Owner Briefing (${report.briefing.workspaceId})`,
      `- Projects: ${projects.map((p) => p.name).join(', ')}`,
      `- Decisions Required: ${report.briefing.decisionsRequired.length} | Issues: ${report.briefing.issues.length} | Opportunities: ${report.briefing.opportunities.length}`,
      `- ROI Recommendation: ${report.roiAudit.recommendation}`,
    ].join('\n') + '\n'
  }

  if (command === 'growth') {
    const rawInput = flagValue(args, '--input')
    const monthsRaw = flagValue(args, '--months')
    let parsed
    if (rawInput) {
      try {
        parsed = JSON.parse(rawInput)
      } catch {
        throw new Error('Invalid JSON passed to --input')
      }
    } else {
      parsed = { baseline: { name: 'baseline', months: monthsRaw ? Number(monthsRaw) : 6 } }
    }
    const baselineInput = parsed.baseline ?? { name: 'baseline', months: 6 }
    const variants = parsed.variants ?? []
    const result = variants.length > 0
      ? compareGrowthScenarios(baselineInput, variants)
      : { baseline: simulateGrowthModel(baselineInput), variants: [], nextBestExperiment: baselineInput.name ?? 'baseline' }
    if (json) return JSON.stringify(result, null, 2) + '\n'
    return [
      `Growth Simulation (${result.baseline.months} months)`,
      `- Baseline (${result.baseline.name}): Final MRR=${result.baseline.finalMrr}, Paid=${result.baseline.finalActivePaidCustomers}, Cumulative=${result.baseline.cumulativeRevenue}`,
      ...result.variants.map((v) => `- Variant (${v.name}): Final MRR=${v.finalMrr} (${v.deltaFinalMrr >= 0 ? '+' : ''}${v.deltaFinalMrr})`),
      `- Next Best Experiment: ${result.nextBestExperiment}`,
    ].join('\n') + '\n'
  }

  throw new Error(`Unknown governance command: ${command}`)
}
