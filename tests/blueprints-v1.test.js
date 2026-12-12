import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineVdbTable } from '../packages/vdb/src/index.js'
import {
  ADAPTERS_V1,
  BLUEPRINT_CATALOG_V1,
  BLUEPRINT_METADATA_V1,
  BRIDGES_V1,
  P0_SPECS_V1,
  SCENARIOS_V1,
  actions,
  balance,
  caseProjection,
  getCatalogV1Concept,
  listCatalogV1Concepts,
  minor,
  offerKeys,
  plan,
  prepare,
  validate,
  validateCommand,
  vdbInput,
} from '../packages/blueprints/src/index.js'

const W = '00000000-0000-4000-8000-000000000001'
const P = '00000000-0000-4000-8000-000000000002'
const A = '00000000-0000-4000-8000-000000000003'
const B = '00000000-0000-4000-8000-000000000004'
const C = '00000000-0000-4000-8000-000000000005'
const H = 'a'.repeat(64)

const baseCtx = { workspace: W, project: P, actor: A, authorized: true, internal: false }

test('catalog v1 metadata, 155 concepts, 42 adapters, 7 P0 specs, 11 bridges', () => {
  assert.equal(BLUEPRINT_CATALOG_V1.length, 155)
  assert.equal(BLUEPRINT_METADATA_V1.counts.domains, 17)
  assert.equal(BLUEPRINT_METADATA_V1.counts.archetypes, 20)
  assert.equal(Object.keys(ADAPTERS_V1).length, 42)
  assert.equal(Object.keys(P0_SPECS_V1).length, 7)
  assert.equal(Object.keys(BRIDGES_V1).length, 11)
  assert.equal(Object.keys(actions).length, 27)
  assert.equal(SCENARIOS_V1.length, 21)

  const p0s = listCatalogV1Concepts({ priority: 'P0' })
  assert.equal(p0s.length, 49)
  assert.equal(listCatalogV1Concepts({ priority: 'P0', implStatus: 'missing' }).length, 7)

  const agreement = getCatalogV1Concept('agreement')
  assert.equal(agreement?.concept.domain_id, '07')
  assert.ok(agreement?.p0Spec)
  assert.equal(agreement?.adapter, null)
})

for (const sc of SCENARIOS_V1) {
  test(`scenario ${sc.id}`, () => {
    const receipts = new Map()
    const ctx = {
      ...baseCtx,
      role: sc.role,
      authorized: true,
      internal: sc.role === 'ledger',
    }
    const cmd = {
      action: sc.action,
      id: C,
      idempotency_key: sc.id,
      expected_version: 0,
      payload: { case: sc.id },
    }
    const row = { workspace: W, project: P, id: C, status: sc.from_state, version: 0 }
    if (sc.expect) {
      const r1 = plan(ctx, cmd, row, sc.facts, receipts)
      assert.equal(r1.replay, false)
      assert.equal(r1.receipt.result.status, sc.expect)
      receipts.set(r1.key, r1.receipt)
      const r2 = plan(ctx, cmd, { ...row, status: r1.receipt.result.status, version: r1.receipt.result.version }, sc.facts, receipts)
      assert.equal(r2.replay, true)
      assert.deepEqual(r2.receipt.result, r1.receipt.result)
      assert.throws(() => plan(ctx, { ...cmd, payload: { conflict: true } }, row, sc.facts, receipts), /IDEMPOTENCY_CONFLICT/)
    } else {
      assert.throws(() => plan(ctx, cmd, row, sc.facts, receipts), new RegExp(sc.error))
    }
  })
}

test('all 7 P0 specs define valid @flapbase/vdb tables and validate field codecs', () => {
  for (const key of Object.keys(P0_SPECS_V1)) {
    const table = defineVdbTable(vdbInput(key, P))
    assert.equal(table.projectId, P)
    assert.ok(table.fields.length >= 6)
  }
  assert.equal(minor('0'), 0n)
  assert.equal(minor('9223372036854775807'), 9223372036854775807n)
  assert.throws(() => minor('01'), /INVALID_AMOUNT/)
  assert.throws(() => minor('9223372036854775808'), /INVALID_AMOUNT/)
  assert.deepEqual(balance('1000', '200', '300'), { outstanding_minor: '500', status: 'partial' })
  assert.deepEqual(balance('1000', '1000', '0'), { outstanding_minor: '0', status: 'credited' })
  assert.deepEqual(balance('1000', '0', '1000'), { outstanding_minor: '0', status: 'settled' })

  validate('agreement', {
    agreement_id: C,
    workspace_id: W,
    project_id: P,
    quote_id: A,
    quote_version: 1,
    case_id: A,
    contact_id: B,
    creditor_party_id: A,
    debtor_party_id: B,
    currency: 'JPY',
    total_minor: '10000',
    terms_digest: H,
    effective_on: '2026-01-01',
    status: 'draft',
    version: 1,
    idempotency_key: 'k1',
    created_by: A,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  })
})

test('typed prepare() validates commands and binds payment allocation amount to locked facts', () => {
  const receipts = new Map()
  const cmd = {
    action: 'payment_allocation.apply',
    id: C,
    idempotency_key: 'alloc-1',
    expected_version: 0,
    payload: { payment_id: A, receivable_id: B, currency: 'JPY', amount_minor: '600' },
  }
  validateCommand(cmd)
  const ctx = { ...baseCtx, role: 'cashier' }
  const row = { workspace: W, project: P, id: C, status: 'NEW', version: 0 }
  const res = prepare(
    ctx,
    cmd,
    row,
    { confirmed: true, same_party: true, same_currency: true, amount: '600', available: '1000', outstanding: '1000' },
    receipts,
  )
  assert.equal(res.receipt.result.status, 'applied')
  assert.throws(
    () =>
      prepare(
        ctx,
        cmd,
        row,
        { confirmed: true, same_party: true, same_currency: true, amount: '500', available: '1000', outstanding: '1000' },
        receipts,
      ),
    /AMOUNT_MISMATCH/,
  )
})

test('compat layer preserves legacy decision/delivery isolation and offer identity stability', () => {
  assert.deepEqual(caseProjection('decision', 'approved'), {
    primary: 'decision',
    secondary: null,
    source_status: 'approved',
    approval_result: null,
    received: false,
    acceptance_result: null,
  })
  assert.equal(caseProjection('decision', 'approved', 'approval').approval_result, 'approved')
  assert.equal(caseProjection('deliverable', 'received').received, true)
  assert.equal(caseProjection('deliverable', 'received').acceptance_result, null)

  const booking = offerKeys({ workspace_id: W, project_id: P, origin: 'booking', offer_id: A, revision: 2 })
  const listing = offerKeys({ workspace_id: W, project_id: P, origin: 'listing', listing_id: A, release_id: B })
  assert.deepEqual(booking.revision, [W, P, 'booking', A, 'rev:2'])
  assert.deepEqual(listing.revision, [W, P, 'listing', A, 'release:' + B])
  assert.notDeepEqual(booking.offering, listing.offering)
})

test('PostgreSQL schema 092_business_blueprints-platform.sql defines all 7 P0 tables and outbox', () => {
  const sql = readFileSync(
    resolve(import.meta.dirname, '../packages/self-host/schema/092_business_blueprints-platform.sql'),
    'utf8',
  )
  for (const table of [
    'platform.bp_parties',
    'platform.bp_party_relations',
    'platform.bp_assignments',
    'platform.bp_agreements',
    'platform.bp_obligations',
    'platform.bp_invoices',
    'platform.bp_receivables',
    'platform.bp_payment_allocations',
    'platform.bp_action_receipts',
    'platform.bp_event_outbox',
  ]) {
    assert.ok(sql.includes(table), `Missing table ${table} in 092_business_blueprints-platform.sql`)
  }
})
