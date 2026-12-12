import { readFileSync } from 'node:fs'
import {
  actions,
  balance,
  canonical,
  guard,
  minor,
  plan,
  prepare,
  validate,
  validateCommand,
  vdbInput,
} from './engine.js'
import { caseProjection, offerKeys } from './compat.js'

function loadJson(relativePath) {
  return JSON.parse(readFileSync(new URL(relativePath, import.meta.url), 'utf8'))
}

export const BLUEPRINT_CATALOG_V1 = Object.freeze(loadJson('./catalog.json'))
const rawMetadata = loadJson('./metadata.json')
export const BLUEPRINT_METADATA_V1 = Object.freeze({
  ...rawMetadata,
  version: 'flapbase.blueprints/v1',
  counts: Object.freeze({
    domains: Object.keys(rawMetadata.domains).length,
    concepts: BLUEPRINT_CATALOG_V1.length,
    archetypes: rawMetadata.archetypes.length,
    priority: Object.freeze({
      P0: BLUEPRINT_CATALOG_V1.filter((c) => c.priority === 'P0').length,
      P1: BLUEPRINT_CATALOG_V1.filter((c) => c.priority === 'P1').length,
      P2: BLUEPRINT_CATALOG_V1.filter((c) => c.priority === 'P2').length,
    }),
    impl_status: Object.freeze({
      implemented: BLUEPRINT_CATALOG_V1.filter((c) => c.impl_status === 'implemented').length,
      partial: BLUEPRINT_CATALOG_V1.filter((c) => c.impl_status === 'partial').length,
      missing: BLUEPRINT_CATALOG_V1.filter((c) => c.impl_status === 'missing').length,
    }),
  }),
})
export const P0_SPECS_V1 = Object.freeze(loadJson('./p0.json'))
export const BRIDGES_V1 = Object.freeze(loadJson('./bridges.json'))
export const ADAPTERS_V1 = Object.freeze(loadJson('./adapters.json'))
export const SCENARIOS_V1 = Object.freeze(loadJson('./scenarios.json'))
export const OPERATIONAL_SEMANTICS_V1 = Object.freeze(loadJson('./operational-semantics.json'))

export function listCatalogV1Concepts(filter = {}) {
  const q = typeof filter.query === 'string' ? filter.query.trim().toLowerCase() : ''
  return BLUEPRINT_CATALOG_V1.filter((c) => {
    if (filter.domainId && c.domain_id !== filter.domainId) return false
    if (filter.priority && c.priority !== filter.priority) return false
    if (filter.archetype && c.archetype.toLowerCase() !== filter.archetype.toLowerCase()) return false
    if (filter.implStatus && c.impl_status !== filter.implStatus) return false
    if (filter.obpElement && !c.obp_elements.includes(filter.obpElement)) return false
    if (q) {
      const hay = `${c.id} ${c.name_en} ${c.name_ja} ${c.archetype} ${c.key_actions.join(' ')}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function getCatalogV1Concept(id) {
  const concept = BLUEPRINT_CATALOG_V1.find((c) => c.id === id)
  if (!concept) return undefined
  const domJa = BLUEPRINT_METADATA_V1.domains[concept.domain_id] ?? '不明'
  const p0Spec = Object.hasOwn(P0_SPECS_V1, id) ? P0_SPECS_V1[id] : null
  const adapter = Object.hasOwn(ADAPTERS_V1, id) ? ADAPTERS_V1[id] : null
  const operationalSemantics = Object.hasOwn(OPERATIONAL_SEMANTICS_V1, id) ? OPERATIONAL_SEMANTICS_V1[id] : null
  return {
    concept,
    domain: { id: concept.domain_id, ja: domJa },
    p0Spec,
    adapter,
    operationalSemantics,
  }
}

export {
  actions,
  balance,
  canonical,
  caseProjection,
  guard,
  minor,
  offerKeys,
  plan,
  prepare,
  validate,
  validateCommand,
  vdbInput,
}

export * from './runtime.js'
export * from './shared-understanding.js'
export * from './business-architecture.js'
export * from './intelligence-governance.js'
