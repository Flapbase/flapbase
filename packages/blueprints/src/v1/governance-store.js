/**
 * Storage-Agnostic & Trigger-Agnostic Governance Runtime (Edge / Cloudflare Workers / Node compatible).
 *
 * Zero Node-specific imports (`node:fs`, `node:path`, etc.) and zero runtime dependencies so the exact
 * same Observer evaluation, Owner briefing, and Cron/HTTP handler runs identically locally,
 * on Cloudflare Workers (KV / D1), or on PostgreSQL.
 */

import {
  BUSINESS_ACTIVITIES,
  BUSINESS_ACTIVITY_PATTERNS,
  MATURITY_STAGES,
  PLATFORM_FOUNDATIONS,
  createFlapbaseSelfImprovementLoop,
  executeBusinessUnit,
} from './business-architecture.js'
import {
  GOVERNANCE_ROLES,
  INTELLIGENCE_TIERS,
  INTELLIGENCE_TIER_SPECS,
  createIntelligenceEngine,
  createWorkspaceGovernance,
} from './intelligence-governance.js'
import {
  createExecutionContext,
  createSeededRandom,
  createVirtualClock,
} from './runtime.js'

function deepClone(value) {
  return value === undefined || value === null ? value : JSON.parse(JSON.stringify(value))
}

export function createMemoryGovernanceStore(init = {}) {
  const configs = new Map(Object.entries(init.configs ?? {}).map(([k, v]) => [k, deepClone(v)]))
  const snapshots = new Map(Object.entries(init.snapshots ?? {}).map(([k, v]) => [k, deepClone(v)]))
  const states = new Map(Object.entries(init.states ?? {}).map(([k, v]) => [k, deepClone(v)]))

  return {
    kind: 'memory',
    async loadGovernanceConfig(workspaceId) {
      return deepClone(configs.get(workspaceId) ?? {})
    },
    async loadMetricsSnapshots(workspaceId) {
      return deepClone(snapshots.get(workspaceId) ?? {})
    },
    async saveMetricsSnapshots(workspaceId, bundle) {
      snapshots.set(workspaceId, deepClone(bundle))
    },
    async loadState(workspaceId) {
      const s = states.get(workspaceId)
      return s ? deepClone(s) : null
    },
    async saveState(workspaceId, snapshot) {
      states.set(workspaceId, deepClone(snapshot))
      return `memory://${workspaceId}/governance-state`
    },
  }
}

export function createKvGovernanceStore(kv, options = {}) {
  const prefix = options.keyPrefix ?? 'flapbase:governance'
  const keyFor = (workspaceId, segment) => `${prefix}:${workspaceId}:${segment}`

  async function readJson(key, fallback) {
    const raw = await kv.get(key, 'json')
    if (raw === null || raw === undefined) return fallback
    if (typeof raw === 'string') {
      try {
        return JSON.parse(raw)
      } catch {
        return fallback
      }
    }
    return raw
  }

  return {
    kind: 'kv',
    async loadGovernanceConfig(workspaceId) {
      return readJson(keyFor(workspaceId, 'config'), {})
    },
    async loadMetricsSnapshots(workspaceId) {
      return readJson(keyFor(workspaceId, 'snapshots'), {})
    },
    async saveMetricsSnapshots(workspaceId, bundle) {
      await kv.put(keyFor(workspaceId, 'snapshots'), JSON.stringify(bundle))
    },
    async loadState(workspaceId) {
      return readJson(keyFor(workspaceId, 'state'), null)
    },
    async saveState(workspaceId, snapshot) {
      const key = keyFor(workspaceId, 'state')
      await kv.put(key, JSON.stringify(snapshot))
      return `kv://${key}`
    },
  }
}

/**
 * PostgreSQL / Cloud SQL GovernanceStateStore.
 * Set `options.serializeJson = false` for drivers that natively encode objects for `$2::jsonb` (e.g. `postgres.js`);
 * defaults to `true` for `node-postgres` (`pg`) string parameter binding.
 */
export function createSqlGovernanceStore(db, options = {}) {
  const schema = options.schema ?? 'platform'
  const serializeJson = options.serializeJson !== false
  const tblConfigs = `${schema}.governance_configs`
  const tblSnapshots = `${schema}.governance_snapshots`
  const tblStates = `${schema}.governance_states`

  const encodeJsonb = (val) => (serializeJson ? JSON.stringify(val) : val)

  function parseJsonb(val, fallback) {
    if (val === null || val === undefined) return fallback
    if (typeof val === 'string') {
      try {
        return JSON.parse(val)
      } catch {
        return fallback
      }
    }
    return val
  }

  return {
    kind: 'sql',
    async loadGovernanceConfig(workspaceId) {
      const res = await db.query(
        `SELECT config_json FROM ${tblConfigs} WHERE workspace_id = $1`,
        [workspaceId],
      )
      return parseJsonb(res.rows[0]?.config_json, {})
    },
    async loadMetricsSnapshots(workspaceId) {
      const res = await db.query(
        `SELECT snapshots_json FROM ${tblSnapshots} WHERE workspace_id = $1`,
        [workspaceId],
      )
      return parseJsonb(res.rows[0]?.snapshots_json, {})
    },
    async saveMetricsSnapshots(workspaceId, bundle) {
      await db.query(
        `INSERT INTO ${tblSnapshots} (workspace_id, snapshots_json, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (workspace_id)
         DO UPDATE SET snapshots_json = EXCLUDED.snapshots_json, updated_at = NOW()`,
        [workspaceId, encodeJsonb(bundle)],
      )
    },
    async loadState(workspaceId) {
      const res = await db.query(
        `SELECT state_json FROM ${tblStates} WHERE workspace_id = $1`,
        [workspaceId],
      )
      return parseJsonb(res.rows[0]?.state_json, null)
    },
    async saveState(workspaceId, snapshot) {
      await db.query(
        `INSERT INTO ${tblStates} (workspace_id, state_json, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (workspace_id)
         DO UPDATE SET state_json = EXCLUDED.state_json, updated_at = NOW()`,
        [workspaceId, encodeJsonb(snapshot)],
      )
      return `sql://${tblStates}/${workspaceId}`
    },
  }
}

export function createD1GovernanceStore(db) {
  function parseJson(val, fallback) {
    if (val === null || val === undefined) return fallback
    if (typeof val === 'string') {
      try {
        return JSON.parse(val)
      } catch {
        return fallback
      }
    }
    return val
  }

  return {
    kind: 'd1',
    async loadGovernanceConfig(workspaceId) {
      const row = await db
        .prepare('SELECT config_json FROM governance_configs WHERE workspace_id = ?1')
        .bind(workspaceId)
        .first()
      return parseJson(row?.config_json, {})
    },
    async loadMetricsSnapshots(workspaceId) {
      const row = await db
        .prepare('SELECT snapshots_json FROM governance_snapshots WHERE workspace_id = ?1')
        .bind(workspaceId)
        .first()
      return parseJson(row?.snapshots_json, {})
    },
    async saveMetricsSnapshots(workspaceId, bundle) {
      const now = new Date().toISOString()
      await db
        .prepare(
          `INSERT INTO governance_snapshots (workspace_id, snapshots_json, updated_at)
           VALUES (?1, ?2, ?3)
           ON CONFLICT (workspace_id)
           DO UPDATE SET snapshots_json = excluded.snapshots_json, updated_at = excluded.updated_at`,
        )
        .bind(workspaceId, JSON.stringify(bundle), now)
        .run()
    },
    async loadState(workspaceId) {
      const row = await db
        .prepare('SELECT state_json FROM governance_states WHERE workspace_id = ?1')
        .bind(workspaceId)
        .first()
      return parseJson(row?.state_json, null)
    },
    async saveState(workspaceId, snapshot) {
      const now = new Date().toISOString()
      await db
        .prepare(
          `INSERT INTO governance_states (workspace_id, state_json, updated_at)
           VALUES (?1, ?2, ?3)
           ON CONFLICT (workspace_id)
           DO UPDATE SET state_json = excluded.state_json, updated_at = excluded.updated_at`,
        )
        .bind(workspaceId, JSON.stringify(snapshot), now)
        .run()
      return `d1://governance_states/${workspaceId}`
    },
  }
}

export async function executeGovernanceCycleAsync(options) {
  const { workspaceId, store } = options
  const ranAt = options.nowIso ?? new Date().toISOString()
  const clock = createVirtualClock(ranAt)
  const persist = options.persist !== false

  const [govConfig, snapshotsBundle, persistedState] = await Promise.all([
    store.loadGovernanceConfig(workspaceId),
    store.loadMetricsSnapshots(workspaceId),
    store.loadState(workspaceId),
  ])

  const projects =
    Array.isArray(govConfig.projects) && govConfig.projects.length > 0
      ? [...govConfig.projects]
      : [{ id: workspaceId, name: workspaceId, primaryGoal: 'Primary workspace operations' }]

  const engine = createIntelligenceEngine({
    clock,
    initialState: persistedState,
    budget: govConfig.budget ?? {
      monthly: 30000,
      currency: 'JPY',
      reserveCriticalAuditRatio: 0.1,
      allocation: Object.fromEntries(projects.map((p) => [p.id, Number((1 / projects.length).toFixed(4))])),
    },
  })

  const configuredObservers = (Array.isArray(govConfig.observers) ? govConfig.observers : []).filter(
    (o) => !options.projectId || o.projectId === options.projectId,
  )
  const observerResults = []

  for (const spec of configuredObservers) {
    const registered = engine.syncObserver(spec)
    const storedSnap = snapshotsBundle.projects?.[spec.projectId]
    const snapshot = options.measuredSnapshotProvider
      ? options.measuredSnapshotProvider(spec.projectId, storedSnap)
      : {
          ...(storedSnap ?? {}),
          windowEnd: storedSnap?.windowEnd ?? snapshotsBundle.updatedAt ?? ranAt,
        }

    const evaluation = engine.evaluateObserverTriggers(registered.id, snapshot, { clock })
    const severity = evaluation.triggered ? 'high' : 'low'
    const routing = engine.routeIntelligence({ severity, confidence: 0.85 })
    const emitted = evaluation.triggered
      ? engine.emitSignal(
          {
            projectId: registered.projectId,
            observerId: registered.id,
            signalType: `${registered.observerType.toLowerCase()}.trigger_matched`,
            severity,
            confidence: 0.85,
            recommendedTier: routing.tier,
            summary: `Observer ${registered.id} matched ${evaluation.matchedTriggers.length} trigger(s)`,
          },
          { clock },
        )
      : null

    observerResults.push({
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
  if (persist && configuredObservers.length > 0) {
    persistedTo = await store.saveState(workspaceId, engine.snapshot())
  }

  let selfImprovementLoop = null
  if (options.includeSelfLoop) {
    const loop = createFlapbaseSelfImprovementLoop()
    const ctx = createExecutionContext({
      workspaceId,
      projectId: projects[0]?.id ?? workspaceId,
      environmentKind: 'crossload',
      actor: { id: 'opti-crossload', role: 'operator', authorized: true },
      clock,
      random: createSeededRandom(42),
    })
    const loopRes = executeBusinessUnit(loop, ctx, {
      customerProblem: 'Repeated manual retraining for rotating staff',
      targetAudience: 'SMB operations teams',
    })
    selfImprovementLoop = {
      unitId: loopRes.unitId,
      status: loopRes.status,
      summary: loopRes.summary,
      nextBestExperiment: loopRes.output.nextBestExperiment ?? null,
    }
  }

  const governance = createWorkspaceGovernance({
    workspaceId,
    projects,
    delegationPolicies: govConfig.delegationPolicies ?? {},
    intelligence: engine,
    clock,
  })

  const budgetSummary = engine.getBudgetSummary({ clock })
  return {
    workspaceId,
    storeKind: store.kind,
    ranAt,
    overview: {
      workspaceId,
      portfolio: {
        projectsCount: projects.length,
        projects,
        configuredObserversCount: Array.isArray(govConfig.observers) ? govConfig.observers.length : 0,
        hasPersistedState: persistedState !== null || persistedTo !== null,
        budget: budgetSummary,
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
    },
    observers: {
      evaluatedCount: observerResults.length,
      triggeredCount: observerResults.filter((r) => r.evaluation.triggered).length,
      results: observerResults,
      budgetSummary,
      persistedTo,
    },
    briefing: {
      briefing: governance.buildOwnerBriefing(),
      roiAudit: engine.auditIntelligenceRoi(),
      governanceRoles: GOVERNANCE_ROLES,
    },
  }
}

export function createCloudflareGovernanceHandler(options) {
  const getWorkspaceId = (env, request) => {
    if (options.resolveWorkspaceId) return options.resolveWorkspaceId(env, request)
    if (request) {
      const url = new URL(request.url)
      const q = url.searchParams.get('workspaceId')
      if (q) return q
    }
    return 'default'
  }

  const jsonResponse = (body, status = 200) =>
    new Response(JSON.stringify(body, null, 2), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    })

  return {
    async scheduled(event, env, ctx) {
      const store = options.resolveStore(env)
      const workspaceId = getWorkspaceId(env)
      const nowIso = event?.scheduledTime ? new Date(event.scheduledTime).toISOString() : new Date().toISOString()
      const promise = executeGovernanceCycleAsync({ workspaceId, store, nowIso, persist: true })
      if (ctx?.waitUntil) ctx.waitUntil(promise)
      return promise
    },

    async fetch(request, env) {
      const expectedToken = options.resolveAuthToken?.(env)
      if (expectedToken) {
        const auth = request.headers.get('authorization') ?? ''
        if (auth !== `Bearer ${expectedToken}`) {
          return jsonResponse({ error: 'Unauthorized' }, 401)
        }
      }

      const url = new URL(request.url)
      const path = url.pathname.replace(/\/+$/, '')
      const store = options.resolveStore(env)
      const workspaceId = getWorkspaceId(env, request)

      if (request.method === 'POST' && path.endsWith('/governance/metrics')) {
        const body = await request.json()
        const existing = await store.loadMetricsSnapshots(workspaceId)
        const projects = { ...(existing.projects ?? {}) }
        const mergeProject = (pid, incoming) => {
          const cur = projects[pid] ?? {}
          projects[pid] = {
            metrics: { ...(cur.metrics ?? {}), ...(incoming.metrics ?? {}) },
            baselines: { ...(cur.baselines ?? {}), ...(incoming.baselines ?? {}) },
            samples: { ...(cur.samples ?? {}), ...(incoming.samples ?? {}) },
            counts: { ...(cur.counts ?? {}), ...(incoming.counts ?? {}) },
            events: [...new Set([...(cur.events ?? []), ...(incoming.events ?? [])])],
            eventIds: { ...(cur.eventIds ?? {}), ...(incoming.eventIds ?? {}) },
          }
        }
        if (body.projects) {
          for (const [pid, snap] of Object.entries(body.projects)) mergeProject(pid, snap)
        } else if (body.projectId) {
          mergeProject(body.projectId, body)
        } else {
          return jsonResponse({ error: 'Provide projectId or projects map' }, 400)
        }
        const updated = { updatedAt: body.nowIso ?? new Date().toISOString(), projects }
        await store.saveMetricsSnapshots(workspaceId, updated)
        return jsonResponse({ ok: true, workspaceId, storeKind: store.kind, updated })
      }

      if (request.method === 'POST' && path.endsWith('/governance/cycle')) {
        const body = await request.json().catch(() => ({}))
        const result = await executeGovernanceCycleAsync({
          workspaceId,
          store,
          projectId: body.projectId,
          nowIso: body.nowIso,
          persist: body.persist !== false,
          includeSelfLoop: Boolean(body.includeSelfLoop),
        })
        return jsonResponse(result)
      }

      if (request.method === 'GET' && path.endsWith('/governance/overview')) {
        const result = await executeGovernanceCycleAsync({
          workspaceId,
          store,
          persist: false,
          nowIso: url.searchParams.get('now') ?? undefined,
        })
        return jsonResponse(result.overview)
      }

      if (request.method === 'GET' && path.endsWith('/governance/briefing')) {
        const result = await executeGovernanceCycleAsync({
          workspaceId,
          store,
          persist: false,
          nowIso: url.searchParams.get('now') ?? undefined,
        })
        return jsonResponse(result.briefing)
      }

      return jsonResponse({ error: 'Not Found' }, 404)
    },
  }
}
