import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inspectGuardrails } from './index.js'

const sampleHtml = `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Flapbase Studio Sample Page</title>
  <meta name="description" content="Sample description with sufficient length for site-check validation.">
  <link rel="canonical" href="https://example.com/">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage"}</script>
  <style>.hero { color: #111; }</style>
</head>
<body>
  <main>
    <h1 style="color:red">Main Heading</h1>
    <p>${'Hello Flapbase '.repeat(20)}</p>
  </main>
</body>
</html>`

test('enforces Layer A always and respects Layer B profile/override opt-outs', () => {
  const standard = inspectGuardrails(sampleHtml, 'https://example.com/')
  assert.equal(standard.profile, 'standard')
  assert.ok(standard.layerA.every(c => c.locked === true && c.pass))
  assert.equal(standard.layerB.find(c => c.key === 'ui.customPalette')?.status, 'fail')
  assert.equal(standard.layerB.find(c => c.key === 'ui.customLayout')?.status, 'fail')

  const partial = inspectGuardrails(sampleHtml, 'https://example.com/', {
    guardrails: { profile: 'standard', overrides: { ui: { customPalette: true } } },
  })
  assert.equal(partial.layerB.find(c => c.key === 'ui.customPalette')?.status, 'opted-out')
  assert.equal(partial.layerB.find(c => c.key === 'ui.customLayout')?.status, 'fail')

  const studio = inspectGuardrails(sampleHtml, 'https://example.com/', {
    guardrails: { profile: 'studio' },
  })
  assert.equal(studio.profile, 'studio')
  assert.ok(studio.layerB.every(c => c.status === 'opted-out' && c.pass))
})
