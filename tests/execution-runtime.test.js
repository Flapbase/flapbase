import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  EFFECT_KINDS,
  EXECUTION_ENVIRONMENT_PRINCIPLES,
  OPERATIONAL_SEMANTICS_V1,
  createExecutionContext,
  createSeededRandom,
  createVirtualClock,
  executeBlueprintAction,
  forkExecutionContext,
  getCatalogV1Concept,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'
const B = '00000000-0000-4000-8000-000000000004'
const C = '00000000-0000-4000-8000-000000000005'

test('Execution Environment Independence principles, 7 effect kinds, and operational semantics', () => {
  assert.equal(EXECUTION_ENVIRONMENT_PRINCIPLES.length, 10)
  assert.equal(EFFECT_KINDS.length, 7)
  assert.ok(OPERATIONAL_SEMANTICS_V1.service)
  assert.deepEqual(OPERATIONAL_SEMANTICS_V1.service.controllable, ['price_minor', 'duration_minutes', 'capacity'])
  assert.ok(getCatalogV1Concept('invoice')?.operationalSemantics)
})

test('VirtualClock separates Business Time from System Time and SeededRandom is deterministic', () => {
  const clock = createVirtualClock('2026-01-01T15:30:00.000Z')
  assert.equal(clock.now(), '2026-01-01T15:30:00.000Z')
  assert.equal(clock.today('UTC'), '2026-01-01')
  assert.equal(clock.today('Asia/Tokyo'), '2026-01-02')
  clock.advanceByDays(365)
  assert.equal(clock.today('UTC'), '2027-01-01')

  const r1 = createSeededRandom(2026)
  const r2 = createSeededRandom(2026)
  assert.equal(r1.nextUuid(), r2.nextUuid())
  assert.equal(r1.nextInt(1, 1000), r2.nextInt(1, 1000))
})

test('VirtualEffectProvider blocks live credentials and simulates external failures', async () => {
  const ctx = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'crossload',
    initialTimeIso: '2026-06-01T00:00:00.000Z',
    seed: 7,
    actor: { id: A, role: 'cashier', authorized: true },
    effectHandlers: {
      ChargePayment: () => ({ status: 'declined', reason: 'insufficient_funds' }),
    },
  })

  await assert.rejects(
    () => ctx.effects.dispatch({ kind: 'ChargePayment', target: 'stripe', credentials: { secret: 'sk_test' } }),
    /LIVE_CREDENTIALS_FORBIDDEN_IN_VIRTUAL_ENV/,
  )

  const payment = await ctx.effects.dispatch({ kind: 'ChargePayment', target: 'virtual-ledger', payload: { amount: 5000 } })
  assert.equal(payment.response.status, 'declined')
  assert.equal(payment.occurredAt, '2026-06-01T00:00:00.000Z')

  const email = await ctx.effects.dispatch({ kind: 'SendEmail', target: 'customer@example.test', payload: { template: 'receipt' } })
  assert.equal(email.response.virtual, true)
  assert.equal(ctx.effects.history().length, 2)
})

test('forkExecutionContext isolates virtual state and executeBlueprintAction records causal BusinessEvents', () => {
  const live = createExecutionContext({
    workspaceId: W,
    projectId: P,
    environmentKind: 'live',
    actor: { id: A, role: 'cashier', authorized: true },
  })
  live.store.put('receivables', C, { outstanding_minor: '1000', status: 'open' })

  const branchA = forkExecutionContext(live, {
    environmentKind: 'crossload',
    initialTimeIso: '2026-12-01T00:00:00.000Z',
    seed: 101,
    definitionVersion: 'v1.2-price-up',
  })
  branchA.store.put('receivables', C, { outstanding_minor: '400', status: 'partial' })

  // Live store remains untouched by virtual branch
  assert.equal(live.store.get('receivables', C).outstanding_minor, '1000')
  assert.equal(branchA.store.get('receivables', C).outstanding_minor, '400')

  const receipts = new Map()
  const correlationId = branchA.random.nextUuid()
  const step1 = executeBlueprintAction(
    branchA,
    {
      action: 'payment_allocation.apply',
      id: C,
      idempotency_key: 'alloc-1',
      expected_version: 0,
      payload: { payment_id: A, receivable_id: B, currency: 'JPY', amount_minor: '600' },
    },
    { workspace: W, project: P, id: C, status: 'NEW', version: 0 },
    { confirmed: true, same_party: true, same_currency: true, amount: '600', available: '1000', outstanding: '1000' },
    receipts,
    { correlationId },
  )
  assert.equal(step1.receipt.result.status, 'applied')
  assert.equal(step1.event.occurredAt, '2026-12-01T00:00:00.000Z')
  assert.equal(step1.event.definitionVersion, 'v1.2-price-up')
  assert.equal(step1.event.environmentId, branchA.environmentId)

  branchA.clock.advanceByDays(5)
  const financeCtx = { ...branchA, actor: { id: B, role: 'finance_manager', authorized: true } }
  const step2 = executeBlueprintAction(
    financeCtx,
    {
      action: 'payment_allocation.reverse',
      id: C,
      idempotency_key: 'alloc-1-rev',
      expected_version: 1,
      payload: { reason: 'chargeback' },
    },
    { workspace: W, project: P, id: C, status: 'applied', version: 1 },
    { has_reason: true },
    receipts,
    { correlationId, causationId: step1.event.eventId },
  )
  assert.equal(step2.receipt.result.status, 'reversed')
  assert.equal(step2.event.occurredAt, '2026-12-06T00:00:00.000Z')
  assert.equal(branchA.events.byCorrelation(correlationId).length, 2)
  assert.equal(branchA.events.lineage(step2.event.eventId).length, 2)
})

test('092_business_blueprints-platform.sql separates environment_id, Business/Event Time, and System Time', () => {
  const sql = readFileSync(
    resolve(import.meta.dirname, '../packages/self-host/schema/092_business_blueprints-platform.sql'),
    'utf8',
  )
  for (const col of ['environment_id', 'definition_version', 'correlation_id', 'causation_id', 'occurred_at', 'recorded_at']) {
    assert.ok(sql.includes(col), `Expected column ${col} in 092_business_blueprints-platform.sql`)
  }
})
