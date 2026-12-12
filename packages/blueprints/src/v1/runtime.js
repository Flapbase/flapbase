import { randomUUID } from 'node:crypto'
import { evaluateActionDecision } from './shared-understanding.js'

export const EFFECT_KINDS = Object.freeze([
  'SendEmail',
  'ChargePayment',
  'PublishSite',
  'CallAPI',
  'Notify',
  'ExecuteAgent',
  'ShipProduct',
])

export const EXECUTION_ENVIRONMENT_PRINCIPLES = Object.freeze([
  'Separate declarative business definitions from runtime execution state.',
  'Acquire business time exclusively from context.clock rather than system globals.',
  'Route all external side effects through swappable EffectProvider interfaces.',
  'Isolate non-deterministic external inputs from deterministic business logic.',
  'Guarantee deterministic reproducibility from identical input, state, definition, and effect responses.',
  'Record business events with correlationId, causationId, occurredAt (business time), and recordedAt (system time).',
  'Pin business definition versions (definitionVersion) on every execution and event.',
  'Isolate data, permissions, and external credentials strictly per environmentId.',
  'Support snapshot, fork, and reset of runtime state without leaking virtual data into live environments.',
  'Avoid introducing environment-coupled dependencies that block virtual execution in Crossload.',
])

function formatLocalDate(date, timeZone = 'UTC') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]))
  return `${map.year}-${map.month}-${map.day}`
}

export function createSystemClock() {
  return {
    kind: 'system',
    now() {
      return new Date().toISOString()
    },
    systemNow() {
      return new Date().toISOString()
    },
    today(timeZone = 'UTC') {
      return formatLocalDate(new Date(), timeZone)
    },
  }
}

export function createVirtualClock(initialIso = '2026-01-01T00:00:00.000Z') {
  let currentMs = Date.parse(initialIso)
  if (!Number.isFinite(currentMs)) throw new Error('INVALID_INITIAL_CLOCK')
  return {
    kind: 'virtual',
    now() {
      return new Date(currentMs).toISOString()
    },
    systemNow() {
      return new Date().toISOString()
    },
    today(timeZone = 'UTC') {
      return formatLocalDate(new Date(currentMs), timeZone)
    },
    advanceByMs(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw new Error('INVALID_ADVANCE_MS')
      currentMs += Math.trunc(ms)
      return this.now()
    },
    advanceByDays(days) {
      if (!Number.isFinite(days) || days < 0) throw new Error('INVALID_ADVANCE_DAYS')
      currentMs += Math.trunc(days * 86_400_000)
      return this.now()
    },
    setNow(iso) {
      const next = Date.parse(iso)
      if (!Number.isFinite(next)) throw new Error('INVALID_CLOCK_ISO')
      currentMs = next
      return this.now()
    },
    snapshot() {
      return new Date(currentMs).toISOString()
    },
  }
}

export function createSystemRandom() {
  return {
    kind: 'system',
    next() {
      return Math.random()
    },
    nextInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min
    },
    nextUuid() {
      return randomUUID().toLowerCase()
    },
  }
}

export function createSeededRandom(seed = 1) {
  let state = (Number(seed) >>> 0) || 1
  const nextUint32 = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return (t ^ (t >>> 14)) >>> 0
  }
  const next = () => nextUint32() / 4294967296
  return {
    kind: 'seeded',
    seed: Number(seed) >>> 0,
    next,
    nextInt(min, max) {
      return Math.floor(next() * (max - min + 1)) + min
    },
    nextUuid() {
      const bytes = new Uint8Array(16)
      for (let i = 0; i < 16; i += 4) {
        const w = nextUint32()
        bytes[i] = (w >>> 24) & 0xff
        bytes[i + 1] = (w >>> 16) & 0xff
        bytes[i + 2] = (w >>> 8) & 0xff
        bytes[i + 3] = w & 0xff
      }
      bytes[6] = (bytes[6] & 0x0f) | 0x40
      bytes[8] = (bytes[8] & 0x3f) | 0x80
      const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
    },
  }
}

export function createInMemoryDataStore(environmentId, initialTables = {}) {
  const tables = new Map()
  for (const [table, rows] of Object.entries(initialTables)) {
    const map = new Map()
    for (const [id, row] of Object.entries(rows)) {
      map.set(id, structuredClone(row))
    }
    tables.set(table, map)
  }
  return {
    environmentId,
    get(table, id) {
      const row = tables.get(table)?.get(id)
      return row ? structuredClone(row) : null
    },
    put(table, id, row) {
      if (!tables.has(table)) tables.set(table, new Map())
      tables.get(table).set(id, structuredClone(row))
    },
    list(table) {
      const m = tables.get(table)
      return m ? [...m.values()].map((r) => structuredClone(r)) : []
    },
    snapshot() {
      const out = {}
      for (const [table, map] of tables.entries()) {
        out[table] = Object.fromEntries([...map.entries()].map(([id, row]) => [id, structuredClone(row)]))
      }
      return { environmentId, tables: out }
    },
    fork(targetEnvironmentId) {
      return createInMemoryDataStore(targetEnvironmentId, this.snapshot().tables)
    },
  }
}

export function createScheduler(clock) {
  const queue = []
  return {
    scheduleAt(runAtIso, task) {
      const ms = Date.parse(runAtIso)
      if (!Number.isFinite(ms)) throw new Error('INVALID_SCHEDULE_TIME')
      queue.push({ runAtIso, ms, task })
      queue.sort((a, b) => a.ms - b.ms)
    },
    pendingCount() {
      return queue.length
    },
    drainDue() {
      const nowMs = Date.parse(clock.now())
      const due = []
      while (queue.length > 0 && queue[0].ms <= nowMs) {
        due.push(queue.shift())
      }
      return due
    },
  }
}

export function createVirtualEffectProvider({ clock, handlers = {}, allowLiveNetwork = false } = {}) {
  const history = []
  return {
    mode: 'virtual',
    allowLiveNetwork,
    async dispatch(request) {
      if (!EFFECT_KINDS.includes(request.kind)) {
        throw new Error(`UNKNOWN_EFFECT_KIND:${request.kind}`)
      }
      if (request.credentials) {
        throw new Error('LIVE_CREDENTIALS_FORBIDDEN_IN_VIRTUAL_ENV')
      }
      const handler = handlers[request.kind]
      const response = handler ? await handler(request) : { status: 'simulated_ok', virtual: true }
      const entry = {
        kind: request.kind,
        target: request.target ?? null,
        payload: structuredClone(request.payload ?? {}),
        occurredAt: clock ? clock.now() : new Date().toISOString(),
        recordedAt: clock ? clock.systemNow() : new Date().toISOString(),
        response: structuredClone(response),
      }
      history.push(entry)
      return entry
    },
    history() {
      return history.map((e) => structuredClone(e))
    },
  }
}

export function createEventRecorder(initialEvents = []) {
  const events = initialEvents.map((e) => structuredClone(e))
  return {
    record(event) {
      const copy = structuredClone(event)
      events.push(copy)
      return copy
    },
    list() {
      return events.map((e) => structuredClone(e))
    },
    byCorrelation(correlationId) {
      return events.filter((e) => e.correlationId === correlationId).map((e) => structuredClone(e))
    },
    lineage(eventId) {
      const byId = new Map(events.map((e) => [e.eventId, e]))
      const chain = []
      let cur = byId.get(eventId)
      while (cur) {
        chain.unshift(structuredClone(cur))
        cur = cur.causationId ? byId.get(cur.causationId) : undefined
      }
      return chain
    },
  }
}

export function createExecutionContext(options) {
  const environmentKind = options.environmentKind ?? 'live'
  const clock =
    options.clock ??
    (environmentKind === 'live' ? createSystemClock() : createVirtualClock(options.initialTimeIso))
  const random =
    options.random ??
    (environmentKind === 'live' ? createSystemRandom() : createSeededRandom(options.seed ?? 1))
  const environmentId = options.environmentId ?? random.nextUuid()
  const runId = options.runId ?? random.nextUuid()
  const store = options.store ?? createInMemoryDataStore(environmentId)
  const scheduler = options.scheduler ?? createScheduler(clock)
  const effects =
    options.effects ??
    createVirtualEffectProvider({ clock, handlers: options.effectHandlers ?? {}, allowLiveNetwork: false })
  const events = options.events ?? createEventRecorder()

  return {
    workspaceId: options.workspaceId,
    projectId: options.projectId,
    environmentId,
    environmentKind,
    runId,
    definitionVersion: options.definitionVersion ?? 'v1',
    actor: options.actor,
    clock,
    random,
    store,
    scheduler,
    effects,
    events,
    changeSets: options.changeSets ?? null,
    evolution: options.evolution ?? null,
  }
}

export function forkExecutionContext(source, overrides = {}) {
  const environmentKind = overrides.environmentKind ?? 'crossload'
  const random = overrides.random ?? createSeededRandom(overrides.seed ?? 1)
  const clock = overrides.clock ?? createVirtualClock(overrides.initialTimeIso ?? source.clock.now())
  const environmentId = overrides.environmentId ?? random.nextUuid()
  return createExecutionContext({
    workspaceId: source.workspaceId,
    projectId: source.projectId,
    environmentId,
    environmentKind,
    runId: overrides.runId ?? random.nextUuid(),
    definitionVersion: overrides.definitionVersion ?? source.definitionVersion,
    actor: overrides.actor ?? source.actor,
    clock,
    random,
    store: source.store.fork(environmentId),
    effectHandlers: overrides.effectHandlers,
    changeSets:
      overrides.changeSets !== undefined
        ? overrides.changeSets
        : source.changeSets?.fork
          ? source.changeSets.fork({ clock })
          : (source.changeSets ?? null),
    evolution:
      overrides.evolution !== undefined
        ? overrides.evolution
        : source.evolution?.fork
          ? source.evolution.fork({ clock })
          : (source.evolution ?? null),
  })
}

/**
 * Executes a P0 Blueprint Action through the unified evaluateActionDecision() gate and ExecutionContext.
 * Guarantees 100% parity between UI/MCP explainability and runtime execution.
 */
export function executeBlueprintAction(context, command, current, facts, receipts = new Map(), meta = {}) {
  const decision = evaluateActionDecision(context, command, current, facts, receipts, meta)
  if (!decision.allowed || !decision.planned) {
    throw new Error(decision.reasons[0]?.code ?? 'ACTION_DENIED')
  }
  const planned = decision.planned
  if (!planned.replay) {
    receipts.set(planned.key, planned.receipt)
    const blueprintId = command.action.split('.')[0]
    const event = context.events.record({
      eventId: context.random.nextUuid(),
      environmentId: context.environmentId,
      projectId: context.projectId,
      eventType: planned.receipt.result.event,
      blueprintId,
      recordId: command.id,
      actionId: command.action,
      actorId: context.actor.id,
      occurredAt: context.clock.now(),
      recordedAt: context.clock.systemNow(),
      correlationId: meta.correlationId ?? context.runId,
      ...(meta.causationId ? { causationId: meta.causationId } : {}),
      definitionVersion: decision.definitionVersion,
      payload: {
        status: planned.receipt.result.status,
        version: planned.receipt.result.version,
        effect: planned.receipt.result.effect,
        appliedChangeSetRefs: decision.appliedChangeSetRefs,
      },
    })
    return { ...planned, decision, event }
  }
  return { ...planned, decision, event: null }
}
