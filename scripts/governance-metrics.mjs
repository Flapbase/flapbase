#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function resolveDeclarationRoot(workspaceRoot) {
  if (existsSync(join(workspaceRoot, 'flapbase'))) return join(workspaceRoot, 'flapbase')
  if (existsSync(join(workspaceRoot, '.base'))) return join(workspaceRoot, '.base')
  return join(workspaceRoot, 'flapbase')
}

function loadGovernanceProjects(workspaceRoot) {
  const declRoot = resolveDeclarationRoot(workspaceRoot)
  for (const full of [join(declRoot, 'governance.json'), join(workspaceRoot, 'governance.json')]) {
    if (existsSync(full)) {
      try {
        const parsed = JSON.parse(readFileSync(full, 'utf8'))
        if (Array.isArray(parsed?.projects)) return parsed.projects.map((p) => String(p.id))
      } catch {
        return []
      }
    }
  }
  return []
}

function emptyProjectBucket() {
  return { metrics: {}, baselines: {}, samples: {}, counts: {}, events: [], eventIds: {} }
}

function normalizeProjectBucket(raw) {
  const base = emptyProjectBucket()
  if (!raw || typeof raw !== 'object') return base
  return {
    metrics: { ...(raw.metrics ?? {}) },
    baselines: { ...(raw.baselines ?? {}) },
    samples: { ...(raw.samples ?? {}) },
    counts: { ...(raw.counts ?? {}) },
    events: Array.isArray(raw.events) ? [...raw.events] : [],
    eventIds: { ...(raw.eventIds ?? {}) },
    ...(raw.sampleSize !== undefined ? { sampleSize: raw.sampleSize } : {}),
    ...(raw.windowEnd !== undefined ? { windowEnd: raw.windowEnd } : {}),
  }
}

function parseKeyNumber(raw, flagName) {
  const eq = raw.indexOf('=')
  if (eq <= 0) throw new Error(`Invalid ${flagName} format "${raw}" (expected key=number)`)
  const key = raw.slice(0, eq).trim()
  const val = Number(raw.slice(eq + 1).trim())
  if (!key || Number.isNaN(val)) throw new Error(`Invalid numeric value in ${flagName}: "${raw}"`)
  return [key, val]
}

function parseKeyString(raw, flagName) {
  const eq = raw.indexOf('=')
  if (eq <= 0) throw new Error(`Invalid ${flagName} format "${raw}" (expected key=value)`)
  const key = raw.slice(0, eq).trim()
  const val = raw.slice(eq + 1).trim()
  if (!key || !val) throw new Error(`Invalid value in ${flagName}: "${raw}"`)
  return [key, val]
}

function parseCsvRows(text) {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
  if (lines.length < 2) return []
  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase())
  const rows = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim())
    const row = {}
    for (let j = 0; j < headers.length; j++) row[headers[j]] = cols[j] ?? ''
    rows.push(row)
  }
  return rows
}

export function recordMetricsSnapshot(options) {
  const workspaceRoot = resolve(options.workspaceRoot ?? process.cwd())
  const declRoot = resolveDeclarationRoot(workspaceRoot)
  const snapshotsPath = join(declRoot, 'metrics', 'snapshots.json')
  const nowIso = options.nowIso ?? new Date().toISOString()

  const knownProjects = loadGovernanceProjects(workspaceRoot)
  const ensureKnown = (projectId) => {
    if (!options.allowUnknown && knownProjects.length > 0 && !knownProjects.includes(projectId)) {
      throw new Error(
        `Unknown project "${projectId}". Declared in governance.json: ${knownProjects.join(', ')} (pass --allow-unknown to override)`,
      )
    }
  }

  let existing = { updatedAt: nowIso, projects: {} }
  if (existsSync(snapshotsPath)) {
    try {
      const parsed = JSON.parse(readFileSync(snapshotsPath, 'utf8'))
      if (parsed && typeof parsed === 'object') {
        existing = {
          updatedAt: parsed.updatedAt ?? nowIso,
          projects: parsed.projects && typeof parsed.projects === 'object' ? { ...parsed.projects } : {},
        }
      }
    } catch {
      existing = { updatedAt: nowIso, projects: {} }
    }
  }

  const projects = {}
  for (const [pid, bucket] of Object.entries(existing.projects)) {
    projects[pid] = normalizeProjectBucket(bucket)
  }
  const getBucket = (pid) => {
    ensureKnown(pid)
    if (!projects[pid]) projects[pid] = emptyProjectBucket()
    return projects[pid]
  }

  const touched = new Set()

  if (options.fromJson) {
    const jsonData = JSON.parse(readFileSync(resolve(workspaceRoot, options.fromJson), 'utf8'))
    if (jsonData.projects && typeof jsonData.projects === 'object') {
      for (const [pid, incoming] of Object.entries(jsonData.projects)) {
        const b = getBucket(pid)
        Object.assign(b.metrics, incoming.metrics ?? {})
        Object.assign(b.baselines, incoming.baselines ?? {})
        Object.assign(b.samples, incoming.samples ?? {})
        Object.assign(b.counts, incoming.counts ?? {})
        if (Array.isArray(incoming.events)) b.events = [...new Set([...b.events, ...incoming.events])]
        Object.assign(b.eventIds, incoming.eventIds ?? {})
        touched.add(pid)
      }
    } else if (options.projectId) {
      const b = getBucket(options.projectId)
      Object.assign(b.metrics, jsonData.metrics ?? {})
      Object.assign(b.baselines, jsonData.baselines ?? {})
      Object.assign(b.samples, jsonData.samples ?? {})
      Object.assign(b.counts, jsonData.counts ?? {})
      if (Array.isArray(jsonData.events)) b.events = [...new Set([...b.events, ...jsonData.events])]
      Object.assign(b.eventIds, jsonData.eventIds ?? {})
      touched.add(options.projectId)
    } else {
      throw new Error('--from-json without a top-level "projects" map requires --project <id>')
    }
  }

  if (options.fromCsv) {
    const csvRows = parseCsvRows(readFileSync(resolve(workspaceRoot, options.fromCsv), 'utf8'))
    for (const row of csvRows) {
      const pid = row.project || options.projectId
      if (!pid) throw new Error('CSV row is missing "project" column and no --project fallback was provided')
      const kind = (row.kind || 'metric').toLowerCase()
      const key = row.key
      if (!key) continue
      const b = getBucket(pid)
      if (kind === 'event') {
        if (!b.events.includes(key)) b.events.push(key)
        if (row.value) b.eventIds[key] = row.value
      } else {
        const num = Number(row.value)
        if (Number.isNaN(num)) throw new Error(`Invalid CSV numeric value for ${pid}/${kind}/${key}: "${row.value}"`)
        if (kind === 'metric') b.metrics[key] = num
        else if (kind === 'sample') b.samples[key] = num
        else if (kind === 'baseline') b.baselines[key] = num
        else if (kind === 'count') b.counts[key] = num
        else if (kind === 'inc') b.counts[key] = (b.counts[key] ?? 0) + num
        else throw new Error(`Unsupported CSV kind "${kind}" (use metric|sample|baseline|count|inc|event)`)
      }
      touched.add(pid)
    }
  }

  const hasDirectUpdates =
    (options.metrics?.length ?? 0) > 0 ||
    (options.samples?.length ?? 0) > 0 ||
    (options.baselines?.length ?? 0) > 0 ||
    (options.counts?.length ?? 0) > 0 ||
    (options.increments?.length ?? 0) > 0 ||
    (options.events?.length ?? 0) > 0 ||
    (options.eventIds?.length ?? 0) > 0 ||
    Boolean(options.clearEvents)

  if (hasDirectUpdates) {
    if (!options.projectId) throw new Error('Direct metric/sample/count/event flags require --project <id>')
    const b = getBucket(options.projectId)
    if (options.clearEvents) {
      b.events = []
      b.eventIds = {}
    }
    for (const [k, v] of options.metrics ?? []) b.metrics[k] = v
    for (const [k, v] of options.samples ?? []) b.samples[k] = v
    for (const [k, v] of options.baselines ?? []) b.baselines[k] = v
    for (const [k, v] of options.counts ?? []) b.counts[k] = v
    for (const [k, delta] of options.increments ?? []) b.counts[k] = (b.counts[k] ?? 0) + delta
    for (const ev of options.events ?? []) {
      if (!b.events.includes(ev)) b.events.push(ev)
    }
    for (const [k, v] of options.eventIds ?? []) b.eventIds[k] = v
    touched.add(options.projectId)
  }

  if (touched.size === 0) {
    throw new Error('No metric updates provided. Pass --project <id> with --metric/--sample/--baseline/--count/--inc/--event, or --from-json / --from-csv.')
  }

  const updated = { updatedAt: nowIso, projects }
  if (!options.dryRun) {
    mkdirSync(dirname(snapshotsPath), { recursive: true })
    writeFileSync(snapshotsPath, `${JSON.stringify(updated, null, 2)}\n`, 'utf8')
  }

  return {
    snapshotsPath,
    dryRun: Boolean(options.dryRun),
    updatedAt: nowIso,
    updatedProjects: [...touched],
    snapshot: updated,
  }
}

function parseCliArgs(argv) {
  const opts = {
    metrics: [],
    samples: [],
    baselines: [],
    counts: [],
    increments: [],
    events: [],
    eventIds: [],
    clearEvents: false,
    allowUnknown: false,
    dryRun: false,
    json: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i]
    if (tok === '--') continue
    const next = () => {
      const val = argv[++i]
      if (!val || val.startsWith('--')) throw new Error(`Missing value for ${tok}`)
      return val
    }
    if (tok === '--dir') opts.workspaceRoot = next()
    else if (tok === '--project') opts.projectId = next()
    else if (tok === '--metric') opts.metrics.push(parseKeyNumber(next(), '--metric'))
    else if (tok === '--sample') opts.samples.push(parseKeyNumber(next(), '--sample'))
    else if (tok === '--baseline') opts.baselines.push(parseKeyNumber(next(), '--baseline'))
    else if (tok === '--count') opts.counts.push(parseKeyNumber(next(), '--count'))
    else if (tok === '--inc') opts.increments.push(parseKeyNumber(next(), '--inc'))
    else if (tok === '--event') opts.events.push(next())
    else if (tok === '--event-id') opts.eventIds.push(parseKeyString(next(), '--event-id'))
    else if (tok === '--from-json') opts.fromJson = next()
    else if (tok === '--from-csv') opts.fromCsv = next()
    else if (tok === '--now') opts.nowIso = next()
    else if (tok === '--clear-events') opts.clearEvents = true
    else if (tok === '--allow-unknown') opts.allowUnknown = true
    else if (tok === '--dry-run') opts.dryRun = true
    else if (tok === '--json') opts.json = true
    else if (tok === '--help' || tok === '-h') opts.help = true
    else throw new Error(`Unknown flag: ${tok}`)
  }
  return opts
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  try {
    const opts = parseCliArgs(process.argv.slice(2))
    if (opts.help) {
      console.log('Usage: pnpm gov:metrics -- --project <id> [--metric k=v] [--sample k=n] [--baseline k=v] [--count ev=n] [--inc ev=delta] [--event name] [--from-json file] [--from-csv file] [--dry-run] [--json]')
      process.exit(0)
    }
    const result = recordMetricsSnapshot(opts)
    if (opts.json) console.log(JSON.stringify(result, null, 2))
    else console.log(`${result.dryRun ? '[DRY-RUN] ' : ''}Updated ${result.snapshotsPath} (projects: ${result.updatedProjects.join(', ')}, updatedAt: ${result.updatedAt})`)
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
}
