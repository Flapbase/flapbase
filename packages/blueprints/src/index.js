import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const BARE_UUID_RE = /^[\da-f]{8}-[\da-f]{4}-[1-8][\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i
export const CORE_BUSINESS_DOMAINS = Object.freeze(['site-page', 'commerce', 'booking', 'course', 'community'])
export const FOUR_LAYER_EXECUTION = Object.freeze(['Agent', 'Workflow', 'Action', 'Tool'])
export const FIVE_CAPSULE_DIRS = Object.freeze(['.base', 'surfaces', 'workflows', 'vdb', 'connectors'])

export const PROGRESSIVE_WEDGES = Object.freeze([
  {
    packageName: '@flapbase/cli',
    role: 'Local & CI inspection, 5-capsule init, business blueprint inspection',
    upgradePath: 'flap check -> flap init -> MCP & Cloud deploy',
  },
  {
    packageName: '@flapbase/site-check',
    role: '1-command SEO, structured data & AI search (LLMO) verification',
    upgradePath: 'site-check -> Site composition -> Cloud hosting',
  },
  {
    packageName: '@flapbase/vdb',
    role: 'Type-safe extensible business DB layer with bare UUID & RLS boundaries',
    upgradePath: 'FlapVDB -> Admin UI & Workflow triggers',
  },
  {
    packageName: '@flapbase/blueprints',
    role: 'Vertically integrated 5-domain Business Blueprints & MCP starter',
    upgradePath: 'flapbase.app/<slug> -> 1-Click Remix -> Cloud paid tiers',
  },
])

export function listBlueprints() {
  const catalogPath = resolve(import.meta.dirname, '../../business-workflows/.base/business-workflows.json')
  const raw = JSON.parse(readFileSync(catalogPath, 'utf8'))
  if (Array.isArray(raw.businesses)) return raw.businesses
  if (raw.businesses && typeof raw.businesses === 'object') {
    return Object.entries(raw.businesses).map(([businessKey, value]) => ({ businessKey, ...value }))
  }
  return []
}

/** Compose standalone parts (VDB tables, Site, Blueprints) into one `.base` definition with zero rewrites. */
export function composeProgressiveBase({ projectId, domains = [], vdbTables = [], site = null }) {
  if (typeof projectId !== 'string' || !BARE_UUID_RE.test(projectId)) {
    throw new Error('projectId must be a bare UUID')
  }
  for (const domain of domains) {
    if (!CORE_BUSINESS_DOMAINS.includes(domain)) {
      throw new Error(`Unknown core domain: ${domain}`)
    }
  }
  return Object.freeze({
    version: 1,
    kind: 'flap-progressive-base',
    projectId: projectId.toLowerCase(),
    executionLayers: FOUR_LAYER_EXECUTION,
    capsules: FIVE_CAPSULE_DIRS,
    domains: [...new Set(domains)],
    vdb: vdbTables.map((t) => ({ tableKey: t.tableKey, fields: t.fields })),
    ...(site ? { site } : {}),
  })
}

export * from './v1/index.js'
