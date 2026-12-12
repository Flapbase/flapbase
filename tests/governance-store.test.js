import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  createCloudflareGovernanceHandler,
  createD1GovernanceStore,
  createKvGovernanceStore,
  createMemoryGovernanceStore,
  createSqlGovernanceStore,
  executeGovernanceCycleAsync,
} from '../packages/blueprints/src/v1/governance-store.js'

const SAMPLE_CONFIG = {
  version: 1,
  projects: [{ id: 'demo-app', name: 'Demo App', primaryGoal: 'Activation' }],
  budget: { monthly: 15000, currency: 'JPY', reserveCriticalAuditRatio: 0.1, allocation: { 'demo-app': 1 } },
  delegationPolicies: { 'demo-app': { authorityLevel: 'L2', allowedCategories: ['optimization'] } },
  observers: [
    {
      id: 'obs-demo-signup',
      projectId: 'demo-app',
      observerType: 'Performance',
      cooldownHours: 1,
      triggers: [{ type: 'count', event: 'signup.completed', every: 10 }],
    },
  ],
}

function createMockKv() {
  const map = new Map()
  return {
    async get(key, type) {
      const val = map.get(key)
      if (val === undefined) return null
      return type === 'json' ? JSON.parse(val) : val
    },
    async put(key, value) {
      map.set(key, value)
    },
  }
}

function createMockSql() {
  const tables = {
    governance_configs: new Map(),
    governance_snapshots: new Map(),
    governance_states: new Map(),
  }
  return {
    async query(sql, params = []) {
      const wsId = String(params[0])
      for (const [tbl, col] of [
        ['governance_configs', 'config_json'],
        ['governance_snapshots', 'snapshots_json'],
        ['governance_states', 'state_json'],
      ]) {
        if (sql.includes(tbl)) {
          if (sql.trim().startsWith('SELECT')) {
            const v = tables[tbl].get(wsId)
            return { rows: v ? [{ [col]: JSON.parse(v) }] : [] }
          }
          tables[tbl].set(wsId, String(params[1]))
          return { rows: [] }
        }
      }
      return { rows: [] }
    },
  }
}

function createMockD1() {
  const tables = {
    governance_configs: new Map(),
    governance_snapshots: new Map(),
    governance_states: new Map(),
  }
  return {
    prepare(sql) {
      let bound = []
      const stmt = {
        bind(...values) {
          bound = values
          return stmt
        },
        async first() {
          const wsId = String(bound[0])
          if (sql.includes('governance_configs')) {
            const v = tables.governance_configs.get(wsId)
            return v ? { config_json: v } : null
          }
          if (sql.includes('governance_snapshots')) {
            const v = tables.governance_snapshots.get(wsId)
            return v ? { snapshots_json: v } : null
          }
          if (sql.includes('governance_states')) {
            const v = tables.governance_states.get(wsId)
            return v ? { state_json: v } : null
          }
          return null
        },
        async run() {
          const wsId = String(bound[0])
          const json = String(bound[1])
          if (sql.includes('governance_configs')) tables.governance_configs.set(wsId, json)
          else if (sql.includes('governance_snapshots')) tables.governance_snapshots.set(wsId, json)
          else if (sql.includes('governance_states')) tables.governance_states.set(wsId, json)
          return { success: true }
        },
      }
      return stmt
    },
  }
}

async function assertDay1Day2Parity(store, workspaceId) {
  await store.saveMetricsSnapshots(workspaceId, {
    updatedAt: '2026-12-12T00:00:00.000Z',
    projects: { 'demo-app': { counts: { 'signup.completed': 12 } } },
  })
  const day1 = await executeGovernanceCycleAsync({
    workspaceId,
    store,
    nowIso: '2026-12-12T09:00:00.000Z',
  })
  assert.equal(day1.observers.triggeredCount, 1)
  assert.ok(day1.observers.persistedTo)

  const day2 = await executeGovernanceCycleAsync({
    workspaceId,
    store,
    nowIso: '2026-12-13T09:00:00.000Z',
  })
  assert.equal(day2.observers.triggeredCount, 0)
  assert.equal(day2.briefing.briefing.issues[0]?.observerId, 'obs-demo-signup')
}

test('GovernanceStateStore adapters (memory, kv, sql, d1) produce identical Day1/Day2 state transitions', async () => {
  await assertDay1Day2Parity(createMemoryGovernanceStore({ configs: { ws1: SAMPLE_CONFIG } }), 'ws1')

  const kv = createMockKv()
  await kv.put('flapbase:governance:ws-kv:config', JSON.stringify(SAMPLE_CONFIG))
  await assertDay1Day2Parity(createKvGovernanceStore(kv), 'ws-kv')

  const sql = createMockSql()
  await sql.query('INSERT INTO platform.governance_configs VALUES ($1, $2)', ['ws-sql', JSON.stringify(SAMPLE_CONFIG)])
  await assertDay1Day2Parity(createSqlGovernanceStore(sql), 'ws-sql')

  const d1 = createMockD1()
  await d1.prepare('INSERT INTO governance_configs VALUES (?1, ?2)').bind('ws-d1', JSON.stringify(SAMPLE_CONFIG)).run()
  await assertDay1Day2Parity(createD1GovernanceStore(d1), 'ws-d1')
})

test('createCloudflareGovernanceHandler handles Cron scheduled() and authenticated HTTP fetch() endpoints', async () => {
  const kv = createMockKv()
  await kv.put('flapbase:governance:ws-prod:config', JSON.stringify(SAMPLE_CONFIG))
  const handler = createCloudflareGovernanceHandler({
    resolveStore: (env) => createKvGovernanceStore(env.KV),
    resolveWorkspaceId: () => 'ws-prod',
    resolveAuthToken: (env) => env.TOKEN,
  })
  const env = { KV: kv, TOKEN: 'tok-123' }

  const unauth = await handler.fetch(new Request('https://api.example.test/governance/overview'), env)
  assert.equal(unauth.status, 401)

  const headers = { authorization: 'Bearer tok-123', 'content-type': 'application/json' }
  const ingest = await handler.fetch(
    new Request('https://api.example.test/governance/metrics', {
      method: 'POST',
      headers,
      body: JSON.stringify({ projectId: 'demo-app', counts: { 'signup.completed': 15 }, nowIso: '2026-12-12T00:00:00.000Z' }),
    }),
    env,
  )
  assert.equal(ingest.status, 200)

  const cron1 = await handler.scheduled({ scheduledTime: Date.parse('2026-12-12T09:00:00.000Z') }, env)
  assert.equal(cron1.observers.triggeredCount, 1)

  const cycle2 = await handler.fetch(
    new Request('https://api.example.test/governance/cycle', {
      method: 'POST',
      headers,
      body: JSON.stringify({ nowIso: '2026-12-13T09:00:00.000Z' }),
    }),
    env,
  )
  assert.equal(cycle2.status, 200)
  assert.equal((await cycle2.json()).observers.triggeredCount, 0)
})

test('096_governance_state-platform.sql is idempotent and registered in packages/self-host/setup.mjs', () => {
  const sql = readFileSync(resolve(import.meta.dirname, '../packages/self-host/schema/096_governance_state-platform.sql'), 'utf8')
  const setup = readFileSync(resolve(import.meta.dirname, '../packages/self-host/setup.mjs'), 'utf8')
  assert.match(sql, /CREATE TABLE IF NOT EXISTS platform\.governance_configs/)
  assert.match(sql, /CREATE TABLE IF NOT EXISTS platform\.governance_snapshots/)
  assert.match(sql, /CREATE TABLE IF NOT EXISTS platform\.governance_states/)
  assert.match(setup, /096_governance_state-platform\.sql/)
})

test('config updates sync observer triggers and budget while preserving persisted checkpoints, and sql store supports serializeJson: false', async () => {
  const kv = createMockKv()
  await kv.put('flapbase:governance:ws-sync:config', JSON.stringify(SAMPLE_CONFIG))
  const store = createKvGovernanceStore(kv)

  await store.saveMetricsSnapshots('ws-sync', {
    updatedAt: '2026-12-12T00:00:00.000Z',
    projects: { 'demo-app': { counts: { 'signup.completed': 12 } } },
  })
  const day1 = await executeGovernanceCycleAsync({ workspaceId: 'ws-sync', store, nowIso: '2026-12-12T09:00:00.000Z' })
  assert.equal(day1.observers.triggeredCount, 1)
  assert.equal(day1.overview.portfolio.budget.monthly, 15000)

  await kv.put(
    'flapbase:governance:ws-sync:config',
    JSON.stringify({
      ...SAMPLE_CONFIG,
      budget: { monthly: 40000, currency: 'JPY', reserveCriticalAuditRatio: 0.1, allocation: { 'demo-app': 1 } },
      observers: [{ ...SAMPLE_CONFIG.observers[0], triggers: [{ type: 'count', event: 'signup.completed', every: 2 }] }],
    }),
  )
  await store.saveMetricsSnapshots('ws-sync', {
    updatedAt: '2026-12-13T00:00:00.000Z',
    projects: { 'demo-app': { counts: { 'signup.completed': 15 } } },
  })
  const day2 = await executeGovernanceCycleAsync({ workspaceId: 'ws-sync', store, nowIso: '2026-12-13T09:00:00.000Z' })
  assert.equal(day2.observers.triggeredCount, 1)
  assert.equal(day2.overview.portfolio.budget.monthly, 40000)

  // Verify serializeJson: false passes native object to $2::jsonb
  let capturedParam = null
  const nativeSql = createSqlGovernanceStore(
    {
      async query(_sql, params) {
        capturedParam = params[1]
        return { rows: [] }
      },
    },
    { serializeJson: false },
  )
  await nativeSql.saveMetricsSnapshots('ws-native', { projects: {} })
  assert.equal(typeof capturedParam, 'object')
})
