# Flapbase Platform Overview & Capability Implementation Status

**Positioning (EN)**: Open-source business application platform for AI agents and developers. Build, run, and continuously improve business applications with shared data models, workflows, and business rules.

**ポジショニング (JA)**: AIとともに、事業のシステムをつくり、育てる。Flapbaseは、社内業務システムから顧客向けサービスまで、構築・運用・改善を一貫して行えるオープンソースのビジネスアプリケーション基盤です。

## Flagship Business Examples

| Example | Domain Coverage | Source & Walkthrough |
| :--- | :--- | :--- |
| **Construction & Site Operations** (`construction-management`) | Multi-party projects, quotes, schedules, subcontractors, costs, ERP connector | [examples/construction-management/overview.md](../examples/construction-management/overview.md) |
| **Purchase & Approval Management** (`purchase-approval`) | Org hierarchy, conditional ¥300k approval gate, audit trail, process metrics | [examples/purchase-approval/overview.md](../examples/purchase-approval/overview.md) |
| **Membership & School Operations** (`membership-service`) | Public portal, member bookings, instructor scheduler, entitlements | [examples/membership-service/overview.md](../examples/membership-service/overview.md) |
| **Cloud Starter (Public Intake)** (`cloud-starter`) | Public landing/intake page + static build | [examples/cloud-starter/README.md](../examples/cloud-starter/README.md) |

## Capability Implementation Status

| Capability | Status | Verification Command / Reference |
| :--- | :--- | :--- |
| Declarative Workspace SSOT (`flapbase/`) | **Stable** | `npx @flapbase/cli init ./my-app` · [architecture.md](architecture.md) |
| FlapVDB Typed Extensible Data Model | **Stable** | `pnpm test` · [packages/vdb/](../packages/vdb/) |
| Business Workflows & Blueprints (11 workflows + 17-domain / 155-concept v1 catalog & 7 P0 engine) | **Stable** | `pnpm test` · [packages/blueprints/](../packages/blueprints/) · [packages/business-workflows/](../packages/business-workflows/README.md) |
| Pre-Publish Site & LLMO Check (`@flapbase/site-check`) | **Stable** | `npx @flapbase/cli check ./examples/travel-broken --lang en` · [site-check.md](site-check.md) |
| Self-Host PostgreSQL + Auth + MCP Runtime | **Stable** | [packages/self-host/README.md](../packages/self-host/README.md) |
| Change Impact Analysis & Dependency Graph (`inspect`, `dependencies`, `impact`, `simulate`) | **Beta** | [operations/change-impact-analysis.md](operations/change-impact-analysis.md) |
| Executable Business Scenario Runner (`scenario test`, `validate`) | **Beta** | [operations/business-scenarios.md](operations/business-scenarios.md) |
| Process Metrics & Bottleneck Detection (`metrics`) | **Beta** | [operations/process-metrics.md](operations/process-metrics.md) |
| Company Overlay Cloning & Upstream Diff (`clone`, `overlay`) | **Beta** | [operations/company-overlays.md](operations/company-overlays.md) |
| Execution Environment Independence & Crossload Virtual Runtime (`ExecutionContext`, `crossload`) | **Beta** | `pnpm test` · [concepts/execution-environment-independence.md](concepts/execution-environment-independence.md) |
| Shared Understanding, Action Explainability & ChangeSet Rollout (`ActionAvailability`, `ChangeSet`) | **Beta** | `pnpm test` · [concepts/shared-understanding-and-evolution.md](concepts/shared-understanding-and-evolution.md) |
| Automated Zero-Downtime Data Migration Generator (`migrate`, `rollback`) | **Planned** | [migration/incremental-adoption.md](migration/incremental-adoption.md) |

## AI-Agent Documentation Index

- [concepts/obp-and-world-filter.md](concepts/obp-and-world-filter.md) — Open Business Protocol (OBP) 4 elements, World Filter & 3-Layer Blueprint Catalog
- [concepts/execution-environment-independence.md](concepts/execution-environment-independence.md) — Execution Environment Independence & Crossload virtual execution runtime
- [concepts/shared-understanding-and-evolution.md](concepts/shared-understanding-and-evolution.md) — 5 Design Pillars, Explainability (`ActionAvailability`), Living SSOT & ChangeSet rollout
- [concepts/business-model-graph.md](concepts/business-model-graph.md) — 10 universal business domain primitives
- [application-development/standard-ui-patterns.md](application-development/standard-ui-patterns.md) — 14 standardized business UI patterns
- [data-modeling/flapvdb-modeling.md](data-modeling/flapvdb-modeling.md) — FlapVDB modeling & multi-surface projection
- [workflows/actions-and-workflows.md](workflows/actions-and-workflows.md) — Deterministic Actions, RBAC & Workflows
- [extensions/custom-code-and-connectors.md](extensions/custom-code-and-connectors.md) — Custom TypeScript & existing-system connectors
- [operations/change-impact-analysis.md](operations/change-impact-analysis.md) — Pre-change impact & dependency analysis
- [operations/business-scenarios.md](operations/business-scenarios.md) — Executable YAML/JSON business scenarios
- [operations/process-metrics.md](operations/process-metrics.md) — Operational KPIs & bottleneck detection
- [operations/company-overlays.md](operations/company-overlays.md) — Multi-company overlays & upstream diff
- [migration/incremental-adoption.md](migration/incremental-adoption.md) — 4-stage coexistence with existing systems
- [reference/cli-and-mcp.md](reference/cli-and-mcp.md) — CLI & Local MCP tool reference
- [recipes/partner-demo-7min.md](recipes/partner-demo-7min.md) — 7-minute partner demo walkthrough
