# Custom TypeScript Extensions & Existing-System Connectors

Flapbase never traps teams inside no-code boundaries. Whenever a business needs bespoke screens, complex algorithms, or legacy ERP/accounting integrations, drop down to standard TypeScript at four fixed extension points:

- `src/pages/<route>/` — Public SSG/SSR pages (unauthenticated)
- `src/app/<route>/` — Authenticated business app routes (RBAC shell)
- `src/modules/<publisher>/` — Publisher-isolated domain modules
- `src/connectors/<publisher>/` — Publisher-isolated external system connectors

## Keeping Custom Code Visible to Impact Analysis

Attach a sibling `*.contract.json` file (or `@flap-contract` comment block) declaring `permissions`, `inputs`, `outputs`, `sideEffects`, `dependsOnBlueprints`, `dependsOnRules`, and `dependsOnWorkflows`:

```json
{
  "id": "connector:com.example:accounting-sync",
  "publisher": "com.example",
  "permissions": ["construction:quotes:read"],
  "inputs": ["quoteId"],
  "outputs": ["accountingVoucherId"],
  "sideEffects": ["accounting.api.post"],
  "dependsOnBlueprints": ["construction:quotes"],
  "dependsOnRules": ["rule:construction:quote-manager-approval"],
  "dependsOnWorkflows": ["wf:construction:quote-flow"],
  "adoptionStage": 3
}
```

With this contract in place, `flap dependencies` and `flap impact` automatically surface custom TypeScript connectors whenever an upstream business rule or Blueprint changes.
