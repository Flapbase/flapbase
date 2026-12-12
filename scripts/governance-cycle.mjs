#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runGovernanceCliCommand } from '../bin/governance.js'

export function formatGovernanceCycleMarkdown(result) {
  const { overview, observers, briefing, ranAt } = result
  const budget = overview.portfolio.budget
  const lines = [
    `# Governance Cycle Report (${overview.workspaceId})`,
    '',
    `- Run At: \`${ranAt}\``,
    `- Projects (${overview.portfolio.projectsCount}): ${overview.portfolio.projects.map((p) => p.name).join(', ')}`,
    `- AI Budget: ${budget.spent} / ${budget.monthly} ${budget.currency} (Audit Reserve: ${budget.criticalAuditReserve.spent} / ${budget.criticalAuditReserve.limit} ${budget.currency})`,
    `- State Persisted: ${observers.persistedTo ? `\`${observers.persistedTo}\`` : 'no (dry-run)'}`,
    '',
    `## Observers (${observers.evaluatedCount} evaluated, ${observers.triggeredCount} triggered)`,
    '',
    '| Observer | Project | Type | Status | Tier | Reason |',
    '|---|---|---|---|---|---|',
    ...observers.results.map(
      (r) =>
        `| \`${r.observerId}\` | ${r.projectId} | ${r.observerType} | ${r.evaluation.triggered ? 'TRIGGERED' : 'ok'} | ${r.routing.tier} | ${r.evaluation.reason} |`,
    ),
    '',
    '## Owner Briefing',
    '',
    `- Decisions Required: ${briefing.briefing.decisionsRequired.length}`,
    `- High/Critical Issues: ${briefing.briefing.issues.length}`,
    `- Approved Opportunities: ${briefing.briefing.opportunities.length}`,
    `- Intelligence ROI Recommendation: \`${briefing.roiAudit.recommendation}\` (high-tier runs: ${briefing.roiAudit.highTierRuns})`,
  ]
  if (briefing.briefing.issues.length > 0) {
    lines.push('', '### Active Issues', '')
    for (const issue of briefing.briefing.issues) {
      lines.push(`- [${issue.severity}] (${issue.projectId}) ${issue.summary}`)
    }
  }
  return `${lines.join('\n')}\n`
}

export function runGovernanceCycle(options = {}) {
  const workspaceRoot = resolve(options.workspaceRoot ?? process.cwd())
  const ranAt = options.nowIso ?? new Date().toISOString()
  const persist = options.persist !== false

  const obsArgs = ['--workspace', '--dir', workspaceRoot, '--now', ranAt, '--json']
  if (options.projectId) obsArgs.push('--project', options.projectId)
  if (!persist) obsArgs.push('--no-persist')
  const observers = JSON.parse(runGovernanceCliCommand('observer', obsArgs))

  const ovArgs = ['--dir', workspaceRoot, '--json']
  if (options.includeSelfLoop) ovArgs.push('--self-loop')
  const overview = JSON.parse(runGovernanceCliCommand('overview', ovArgs))

  const briefing = JSON.parse(runGovernanceCliCommand('briefing', ['--dir', workspaceRoot, '--now', ranAt, '--json']))

  const result = { workspaceRoot, ranAt, overview, observers, briefing, markdownPath: null }
  const markdown = formatGovernanceCycleMarkdown(result)
  if (options.outPath) {
    const outFull = resolve(workspaceRoot, options.outPath)
    mkdirSync(dirname(outFull), { recursive: true })
    writeFileSync(outFull, markdown, 'utf8')
    result.markdownPath = outFull
  }
  return { ...result, markdown }
}

function parseCliArgs(argv) {
  const opts = { persist: true, includeSelfLoop: false, json: false, markdown: false }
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
    else if (tok === '--now') opts.nowIso = next()
    else if (tok === '--out') opts.outPath = next()
    else if (tok === '--no-persist') opts.persist = false
    else if (tok === '--self-loop') opts.includeSelfLoop = true
    else if (tok === '--markdown') opts.markdown = true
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
      console.log('Usage: pnpm gov:cycle -- [--dir <path>] [--project <id>] [--now <iso>] [--no-persist] [--self-loop] [--out <file.md>] [--markdown] [--json]')
      process.exit(0)
    }
    const result = runGovernanceCycle(opts)
    if (opts.json) {
      const { markdown: _md, ...jsonPayload } = result
      console.log(JSON.stringify(jsonPayload, null, 2))
    } else if (opts.markdown) {
      process.stdout.write(result.markdown)
    } else {
      console.log(
        [
          `Governance Cycle (${result.overview.workspaceId}) @ ${result.ranAt}`,
          `- Projects: ${result.overview.portfolio.projects.map((p) => p.name).join(', ')}`,
          `- Observers: ${result.observers.evaluatedCount} evaluated, ${result.observers.triggeredCount} triggered${result.observers.persistedTo ? ' (state persisted)' : ' (dry-run)'}`,
          `- Briefing: decisions=${result.briefing.briefing.decisionsRequired.length}, issues=${result.briefing.briefing.issues.length}, opportunities=${result.briefing.briefing.opportunities.length}`,
          ...(result.markdownPath ? [`- Markdown Report: ${result.markdownPath}`] : []),
        ].join('\n'),
      )
    }
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err))
    process.exit(1)
  }
}
