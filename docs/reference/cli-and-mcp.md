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
| `flap overview [--dir <path>] [--self-loop] [--json]` | Summarize multi-project portfolio, Matryoshka 5-activity architecture, process health, and AI budget |
| `flap observer --input '<json>' [--json]` | Evaluate deterministic Observer triggers and T0–T4 intelligence routing |
| `flap briefing [--dir <path>] [--input '<json>'] [--json]` | Generate Owner briefing with Opti proposals, independent NEO audits, budget, and ROI audit |
| `flap growth [--months <n>] [--input '<json>'] [--json]` | Simulate and compare Crossload 5-stage funnel growth scenarios |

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
- `workspace_crossload_run` — Run business scenarios inside the isolated Crossload virtual runtime
- `workspace_explain_action` — Evaluate deterministic Action availability and structured explanations
- `workspace_overview` — Multi-project portfolio overview, 5-activity architecture, and optional self-improvement loop
- `observer_evaluate` — Deterministic Observer trigger evaluation, deduplicated Signal emission, and T0–T4 routing
- `owner_briefing` — Dual-agent governance briefing (Opti COO proposals audited by independent NEO for Owner)
- `growth_simulate` — 5-stage funnel growth simulation and next-best experiment comparison
- `business_rule_upsert`, `base_surface_pin`, `workflow_upsert`, `workflow_execute`, `record_list`, `record_upsert`
