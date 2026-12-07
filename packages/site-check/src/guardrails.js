import { inspectChecks } from './checks.js'

const PROFILE_DEFAULTS = Object.freeze({
  standard: Object.freeze({
    'ui.customPalette': false,
    'ui.customTypography': false,
    'ui.customLayout': false,
  }),
  studio: Object.freeze({
    'ui.customPalette': true,
    'ui.customTypography': true,
    'ui.customLayout': true,
  }),
  bespoke: Object.freeze({
    'ui.customPalette': true,
    'ui.customTypography': true,
    'ui.customLayout': true,
  }),
})

export function resolveSiteGuardrails(config) {
  const raw = config?.guardrails ?? config ?? {}
  const profile = raw.profile === 'studio' || raw.profile === 'bespoke' ? raw.profile : 'standard'
  const base = PROFILE_DEFAULTS[profile]
  const uiOverrides = raw.overrides?.ui ?? {}
  return {
    profile,
    optedOut: {
      'ui.customPalette': typeof uiOverrides.customPalette === 'boolean' ? uiOverrides.customPalette : base['ui.customPalette'],
      'ui.customTypography': typeof uiOverrides.customTypography === 'boolean' ? uiOverrides.customTypography : base['ui.customTypography'],
      'ui.customLayout': typeof uiOverrides.customLayout === 'boolean' ? uiOverrides.customLayout : base['ui.customLayout'],
    },
  }
}

export function inspectGuardrails(html, url, config) {
  const resolved = resolveSiteGuardrails(config)
  const layerA = inspectChecks(html, url).map(check => ({
    ...check,
    layer: 'A',
    locked: true,
    status: check.pass ? 'pass' : 'fail',
  }))

  const hasInlineStyleBlock = /<style\b/i.test(html)
  const hasInlineStyleAttr = /\sstyle\s*=/i.test(html)
  const hasCustomFontLink = /fonts\.googleapis\.com|@font-face/i.test(html)

  const layerBSpecs = [
    {
      key: 'ui.customPalette',
      label: 'Design Palette Guardrail',
      violated: hasInlineStyleAttr,
      message: 'Inline style attributes are restricted in standard mode.',
    },
    {
      key: 'ui.customTypography',
      label: 'Typography Guardrail',
      violated: hasCustomFontLink,
      message: 'Custom web fonts are restricted in standard mode.',
    },
    {
      key: 'ui.customLayout',
      label: 'Layout Guardrail',
      violated: hasInlineStyleBlock,
      message: 'Custom <style> blocks are restricted in standard mode.',
    },
  ]

  const layerB = layerBSpecs.map(spec => {
    const optedOut = resolved.optedOut[spec.key]
    if (optedOut) {
      return {
        key: spec.key,
        layer: 'B',
        locked: false,
        label: spec.label,
        status: 'opted-out',
        pass: true,
        reason: 'OPTED-OUT (by profile/override)',
        findings: [],
      }
    }
    return {
      key: spec.key,
      layer: 'B',
      locked: false,
      label: spec.label,
      status: spec.violated ? 'fail' : 'pass',
      pass: !spec.violated,
      findings: spec.violated ? [{ severity: 'warning', code: `${spec.key}.restricted`, message: spec.message }] : [],
    }
  })

  return { profile: resolved.profile, layerA, layerB }
}
