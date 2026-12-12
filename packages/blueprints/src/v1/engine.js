import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(new URL('./p0.json', import.meta.url), 'utf8'))

export const actions = Object.assign({}, ...Object.values(data).map((s) => s.actions))

export function vdbInput(key, projectId) {
  const b = data[key].vdb_blueprint
  return {
    tableKey: b.table_key,
    projectId,
    fields: b.fields.map((f) => ({
      key: f.key,
      type: f.vdb_type,
      required: f.required,
      ...('options' in f ? { options: f.options } : {}),
    })),
  }
}

function check(ok, code) {
  if (!ok) throw Error(code)
}

export function minor(x) {
  check(typeof x === 'string' && /^(0|[1-9][0-9]{0,18})$/.test(x), 'INVALID_AMOUNT')
  const n = BigInt(x)
  check(n <= 9223372036854775807n, 'INVALID_AMOUNT')
  return n
}

export function validate(key, row) {
  const fields = data[key].vdb_blueprint.fields
  for (const k of Object.keys(row)) check(fields.some((f) => f.key === k), 'UNKNOWN_FIELD')
  for (const f of fields) {
    const v = row[f.key]
    if (v == null) {
      check(!f.required, 'MISSING_' + f.key)
      continue
    }
    if (f.codec === 'rev') {
      check(typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 2147483647, 'INVALID_REV')
      continue
    }
    check(typeof v === 'string', 'INVALID_TYPE')
    if ('options' in f) check(f.options.includes(v), 'INVALID_ENUM')
    switch (f.codec) {
      case 'money':
        minor(v)
        break
      case 'key':
        check(v.trim().length > 0 && v.length <= 200, 'INVALID_KEY')
        break
      case 'uuid':
        check(/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v), 'INVALID_UUID')
        break
      case 'currency':
        check(/^[A-Z]{3}$/.test(v), 'INVALID_CURRENCY')
        break
      case 'hash':
        check(/^[0-9a-f]{64}$/.test(v), 'INVALID_HASH')
        break
      case 'date':
        check(
          /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v,
          'INVALID_DATE',
        )
        break
      case 'ts':
        check(Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v, 'INVALID_TS')
        break
    }
  }
  return row
}

export function balance(original, credited, allocated) {
  const o = minor(original)
  const c = minor(credited)
  const a = minor(allocated)
  const due = o - c - a
  check(o > 0n && due >= 0n, 'INVALID_BALANCE')
  return {
    outstanding_minor: due.toString(),
    status: c === o ? 'credited' : due === 0n ? 'settled' : a === 0n ? 'open' : 'partial',
  }
}

// Facts must come from authorized, locked records, never from the client.
export function guard(g, f) {
  const yes = (k, c) => check(f[k] === true, c)
  const no = (k, c) => check(f[k] === false, c)
  const m = (k) => minor(f[k])
  switch (g) {
    case 'relation':
      no('same_party', 'SELF_RELATION')
      no('overlap', 'OVERLAP')
      yes('dates_valid', 'INVALID_DATES')
      break
    case 'end_date':
      yes('dates_valid', 'INVALID_DATES')
      break
    case 'assignment':
      yes('eligible', 'INELIGIBLE')
      no('duplicate', 'DUPLICATE_ASSIGNMENT')
      break
    case 'self':
      yes('is_assignee', 'NOT_ASSIGNEE')
      break
    case 'quote':
    case 'approval':
      yes('accepted', 'QUOTE_NOT_ACCEPTED')
      yes('pin_matches', 'PIN_MISMATCH')
      if (g === 'approval') yes('independent', 'SELF_APPROVAL')
      break
    case 'active_contract':
      yes('contract_active', 'CONTRACT_INACTIVE')
      yes('within_limit', 'CONTRACT_LIMIT')
      break
    case 'fulfilled':
      yes('all_fulfilled', 'OPEN_OBLIGATIONS')
      break
    case 'evidence':
      yes('has_evidence', 'MISSING_EVIDENCE')
      break
    case 'reason':
      yes('has_reason', 'MISSING_REASON')
      break
    case 'invoice':
    case 'issue':
      yes('eligible', 'INELIGIBLE_LINES')
      check(m('total') > 0n && m('total') === m('lines'), 'TOTAL_MISMATCH')
      if (g === 'issue') yes('independent', 'SELF_APPROVAL')
      break
    case 'issued':
      yes('issued', 'NOT_ISSUED')
      check(m('total') > 0n && m('total') === m('original'), 'TOTAL_MISMATCH')
      break
    case 'partial_credit':
    case 'final_credit':
      check(m('amount') > 0n && m('amount') <= m('outstanding') && m('outstanding') <= m('net'), 'OVER_CREDIT')
      check((g === 'final_credit') === (m('amount') === m('net')), 'CREDIT_KIND')
      break
    case 'allocation':
      yes('confirmed', 'UNCONFIRMED')
      yes('same_party', 'PARTY_MISMATCH')
      yes('same_currency', 'CURRENCY_MISMATCH')
      check(m('amount') > 0n, 'ZERO_AMOUNT')
      check(m('amount') <= m('available'), 'OVER_PAYMENT')
      check(m('amount') <= m('outstanding'), 'OVER_RECEIVABLE')
      break
    default:
      check(
        g.startsWith('balance_') &&
          'balance_' + balance(String(f.original), String(f.credited), String(f.allocated)).status === g,
        'BALANCE_STATE',
      )
  }
}

export function canonical(x) {
  if (Array.isArray(x)) return '[' + x.map(canonical).join(',') + ']'
  if (x !== null && typeof x === 'object') {
    return (
      '{' +
      Object.keys(x)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + canonical(x[k]))
        .join(',') +
      '}'
    )
  }
  check(
    x === null || typeof x === 'boolean' || typeof x === 'string' || (typeof x === 'number' && Number.isSafeInteger(x)),
    'INVALID_JSON',
  )
  return JSON.stringify(x)
}

// Pure authorization and transition plan. The transaction owner commits the effect and receipt together.
export function plan(ctx, c, row, facts, receipts) {
  const a = actions[c.action]
  check(
    Object.hasOwn(actions, c.action) &&
      ctx.authorized &&
      ctx.role === a.role &&
      (a.role !== 'ledger' || ctx.internal) &&
      row.project === ctx.project &&
      row.workspace === ctx.workspace &&
      row.id === c.id,
    'FORBIDDEN',
  )
  check(c.idempotency_key.trim().length > 0 && c.idempotency_key.length <= 200, 'INVALID_KEY')
  const key = canonical([ctx.workspace, ctx.project, c.idempotency_key])
  const body = canonical(c)
  const prior = receipts.get(key)
  if (prior) {
    check(prior.actor === ctx.actor && body === prior.canonical, 'IDEMPOTENCY_CONFLICT')
    return { key, receipt: prior, replay: true }
  }
  check(row.version === c.expected_version, 'STALE_VERSION')
  check(a.from_states.includes(row.status), 'INVALID_TRANSITION')
  guard(a.guard, facts)
  const result = { id: c.id, status: a.to, version: row.version + 1, event: a.event, effect: a.effect }
  return { key, receipt: { actor: ctx.actor, canonical: body, result }, replay: false }
}

function validateObject(shape, value) {
  check(typeof value === 'object' && value !== null && !Array.isArray(value), 'BAD_OBJECT')
  const obj = value
  for (const k of Object.keys(obj)) check(Object.hasOwn(shape, k), 'UNKNOWN_INPUT')
  for (const [k, codec] of Object.entries(shape)) {
    const x = obj[k]
    if (x === undefined && codec.endsWith('?')) continue
    const t = codec.replace(/\?$/, '')
    if (t.endsWith('[]')) {
      check(Array.isArray(x) && x.length > 0, 'EMPTY_LINES')
      for (const line of x) {
        validateObject(
          t === 'invoice_line_input[]'
            ? { obligation_id: 'uuid', entitlement_id: 'uuid?', amount_minor: 'money' }
            : { invoice_line_id: 'uuid', amount_minor: 'money' },
          line,
        )
      }
    } else if (t === 'boolean') {
      check(typeof x === 'boolean', 'BAD_FLAG')
    } else if (t === 'money') {
      minor(x)
    } else if (t === 'rev') {
      check(typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 2147483647, 'INVALID_REV')
    } else {
      check(typeof x === 'string', 'BAD_FIELD')
      if (t.includes('|')) {
        check(t.split('|').includes(x), 'BAD_ENUM')
      } else if (t === 'uuid') {
        check(/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x), 'INVALID_UUID')
      } else if (t === 'key') {
        check(x.trim().length > 0 && x.length <= 200, 'INVALID_KEY')
      } else if (t === 'hash') {
        check(/^[a-f0-9]{64}$/.test(x), 'INVALID_HASH')
      } else if (t === 'currency') {
        check(/^[A-Z]{3}$/.test(x), 'INVALID_CURRENCY')
      } else if (t === 'date') {
        check(
          /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x,
          'INVALID_DATE',
        )
      } else if (t === 'ts') {
        check(Number.isFinite(Date.parse(x)) && new Date(x).toISOString() === x, 'INVALID_TS')
      } else {
        throw Error('UNKNOWN_CODEC')
      }
    }
  }
}

export function validateCommand(c) {
  check(Object.hasOwn(actions, c.action), 'UNKNOWN_ACTION')
  const { payload, expected_version, ...head } = c
  validateObject({ id: 'uuid', action: 'key', idempotency_key: 'key' }, head)
  check(Number.isSafeInteger(expected_version) && expected_version >= 0, 'INVALID_VERSION')
  validateObject(actions[c.action].input, payload)
}

export function prepare(ctx, c, row, facts, receipts) {
  validateCommand(c)
  const result = plan(ctx, c, row, facts, receipts)
  if (!result.replay) {
    validateObject(actions[c.action].trusted_facts, facts)
    if ('amount_minor' in c.payload) check(c.payload.amount_minor === facts.amount, 'AMOUNT_MISMATCH')
    if ('total_minor' in c.payload && 'total' in facts) check(c.payload.total_minor === facts.total, 'TOTAL_MISMATCH')
  }
  return result
}
