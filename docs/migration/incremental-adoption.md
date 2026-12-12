# 4-Stage Incremental Adoption (Coexistence with Existing Systems)

Most enterprises already run ERP, accounting, CRM, Slack/Teams, spreadsheets, and legacy databases. Flapbase supports **gradual coexistence** rather than risky big-bang rewrites:

1. **Stage 1 — Read & Visualize**: Connect existing systems via `src/connectors/<publisher>/` in read-only mode to unify dashboards, timelines, and process metrics.
2. **Stage 2 — Add Business UI over Existing Data**: Project standardized `inbox`, `kanban`, `portal`, and `mobile-form` surfaces on top of existing data sources without replacing the core database.
3. **Stage 3 — Cross-System Workflow & Approval Automation**: Introduce deterministic approval gates, RBAC checks, and idempotent Outbox connectors across legacy tools.
4. **Stage 4 — Gradual Core Migration**: Move selected entities and rules into FlapVDB one bounded context at a time, verified by executable business scenarios before each cutover.
