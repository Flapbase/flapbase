const BARE_UUID_RE = /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
const KEY_RE = /^[a-z][a-z0-9_-]{0,63}$/
const FIELD_TYPES = new Set(['text', 'number', 'boolean', 'date', 'select'])

/** Enforce bare UUIDs without prefixes like `site:<id>`. */
export function isBareUuid(value) {
  return typeof value === 'string' && BARE_UUID_RE.test(value)
}

export function assertBareUuid(value, label = 'id') {
  if (!isBareUuid(value)) {
    throw new Error(`${label} must be a bare UUID (prefixes are not allowed)`)
  }
  return value.toLowerCase()
}

export function defineVdbTable({ tableKey, projectId, fields }) {
  if (typeof tableKey !== 'string' || !KEY_RE.test(tableKey)) {
    throw new Error('tableKey must match ^[a-z][a-z0-9_-]{0,63}$')
  }
  const normalizedProjectId = assertBareUuid(projectId, 'projectId')
  if (!Array.isArray(fields) || fields.length === 0) {
    throw new Error('fields must be a non-empty array')
  }
  const seen = new Set()
  const normalizedFields = fields.map((field) => {
    if (!field || typeof field !== 'object' || typeof field.key !== 'string' || !KEY_RE.test(field.key)) {
      throw new Error('Each field requires a valid key')
    }
    if (seen.has(field.key)) throw new Error(`Duplicate field key: ${field.key}`)
    seen.add(field.key)
    if (!FIELD_TYPES.has(field.type)) {
      throw new Error(`Unsupported field type "${field.type}" on ${field.key}`)
    }
    return {
      key: field.key,
      type: field.type,
      required: Boolean(field.required),
      ...(Array.isArray(field.options) ? { options: [...field.options] } : {}),
    }
  })

  return Object.freeze({
    version: 1,
    kind: 'flap-vdb-table',
    tableKey,
    projectId: normalizedProjectId,
    fields: Object.freeze(normalizedFields),
  })
}

export function validateVdbRecord({ table, recordId, projectId, values }) {
  const id = assertBareUuid(recordId, 'recordId')
  const pid = assertBareUuid(projectId, 'projectId')
  if (pid !== table.projectId) {
    throw new Error('Tenant boundary mismatch: projectId does not match table.projectId')
  }
  if (!values || typeof values !== 'object' || Array.isArray(values)) {
    throw new Error('values must be a plain object')
  }

  const fieldMap = new Map(table.fields.map((f) => [f.key, f]))
  for (const key of Object.keys(values)) {
    if (!fieldMap.has(key)) throw new Error(`Unknown field: ${key}`)
  }

  const sanitized = {}
  for (const field of table.fields) {
    const val = values[field.key]
    if (val === undefined || val === null) {
      if (field.required) throw new Error(`Missing required field: ${field.key}`)
      continue
    }
    if (field.type === 'text' || field.type === 'date') {
      if (typeof val !== 'string') throw new Error(`Field ${field.key} must be a string`)
    } else if (field.type === 'number') {
      if (typeof val !== 'number' || !Number.isFinite(val)) throw new Error(`Field ${field.key} must be a finite number`)
    } else if (field.type === 'boolean') {
      if (typeof val !== 'boolean') throw new Error(`Field ${field.key} must be a boolean`)
    } else if (field.type === 'select') {
      if (typeof val !== 'string' || (field.options && !field.options.includes(val))) {
        throw new Error(`Field ${field.key} has invalid option`)
      }
    }
    sanitized[field.key] = val
  }

  return Object.freeze({ recordId: id, projectId: pid, tableKey: table.tableKey, values: Object.freeze(sanitized) })
}

export function createInMemoryVdbStore() {
  const tables = new Map()
  const rows = []

  return {
    registerTable(definition) {
      const table = defineVdbTable(definition)
      tables.set(`${table.projectId}:${table.tableKey}`, table)
      return table
    },
    insert({ tableKey, projectId, recordId, values }) {
      const pid = assertBareUuid(projectId, 'projectId')
      const table = tables.get(`${pid}:${tableKey}`)
      if (!table) throw new Error(`Table not found: ${tableKey}`)
      const validated = validateVdbRecord({ table, recordId, projectId: pid, values })
      rows.push(validated)
      return validated
    },
    listByProject(projectId, tableKey) {
      const pid = assertBareUuid(projectId, 'projectId')
      return rows.filter((r) => r.projectId === pid && (!tableKey || r.tableKey === tableKey))
    },
    toBaseFragment(projectId) {
      const pid = assertBareUuid(projectId, 'projectId')
      return [...tables.values()]
        .filter((t) => t.projectId === pid)
        .map((t) => ({ tableKey: t.tableKey, fields: t.fields }))
    },
  }
}
