# CLI & Local MCP Reference

## Workspace Intelligence & Governance CLI

| Command | Purpose |
| :--- | :--- |
| `flap inspect [--dir <path>] [--json]` | Inspect structured business model, domain coverage, and 14 UI patterns |
| `flap dependencies [targetId] [--dir <path>] [--json]` | Build dependency graph across blueprints, rules, workflows, surfaces, and `src/` extensions |
| `flap impact [--rule <id>] [--field <k>] [--op <op>] [--value <v>]` | Compute deterministic change impact report before rollout |
| `flap simulate --workspace [--rule <id>] ...` | Dry-run a rule change against current records without mutating live data |
| `flap scenario test [--dir <path>] [--json]` | Execute YAML/JSON business scenario tests |
| `flap validate [--dir <path>] [--json]` | Validate declarations, cross-references, extensions, and scenarios |
| `flap metrics [--dir <path>] [--stalled-hours <n>]` | Compute process KPIs and detect operational bottlenecks |
| `flap clone --from <src> --to <dest> --company <name>` | Clone workspace with company overlay tracking and scenario check |
| `flap overlay --dir <companyDir> [--upstream <src>]` | Compare company overlay vs. upstream pack and detect conflicts |
| `flap diff --baseline <dir> [--current <dir>]` | Structural diff across rules, surfaces, workflows, scenarios, and seeds |
| `flap blueprint list [--layer 1\|2\|3] [--obp being\|resource\|flow\|context]` | List OBP Layer 1/2/3 Standard Blueprints |
| `flap blueprint inspect <id>` | Inspect a Standard Blueprint and its 12-component bundle |
| `flap compose "<requirements>" [--apply --dir <path>]` | Decompose natural-language business requirements via OBP and materialize reusable Blueprints |

## Local MCP Tools (`flap mcp`)

- `blueprint_catalog_list` — Query OBP Layer 1/2/3 Standard Blueprints
- `blueprint_compose` — Decompose natural-language requirements via OBP, compose Blueprints, and optionally materialize & validate
- `workspace_inspect` — Structured workspace graph
- `workspace_dependencies` — Forward & reverse dependency graph
- `workspace_impact` — Deterministic pre-change impact report
- `workspace_scenario_test` — Declarative business scenario runner
- `workspace_metrics` — Process KPIs & bottleneck detection
- `workspace_clone_overlay` — Company overlay cloning & verification
- `workspace_validate` — Deep workspace integrity check
- `business_rule_upsert`, `base_surface_pin`, `workflow_upsert`, `workflow_execute`, `record_list`, `record_upsert`
