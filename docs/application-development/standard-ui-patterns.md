# 14 Standardized Business UI Patterns

To eliminate repetitive UI generation for both AI agents and engineers, Flapbase projects **14 canonical business UI patterns** directly from entity field types, relations, state fields, audience (`operator`, `customer`, `partner`), and permitted Actions:

| Pattern | Purpose |
| :--- | :--- |
| `dashboard` | KPI summary and operational overview |
| `data-grid` | Search, filter, sort, and bulk record editing |
| `record-detail` | Individual record view with related records and Actions |
| `master-detail` | Split list + detail workspace for high-throughput triage |
| `kanban` | State and pipeline progression across columns |
| `calendar` | Schedules, bookings, and due dates |
| `timeline` | Chronological milestones, phases, and audit trails |
| `resource-scheduler` | Staff, instructor, room, vehicle, or equipment allocation |
| `inbox` | Action-required queue for approvals, inquiries, and escalations |
| `wizard` | Multi-step guided intake, application, or onboarding |
| `document` | Quotes, invoices, contracts, and printable/shareable reports |
| `portal` | Customer, member, or partner authenticated self-service portal |
| `analytics` | Aggregations, charts, and operational funnels |
| `mobile-form` | Field reporting, inspection checklists, and photo upload |

Custom screens that go beyond standard patterns can be implemented in standard TypeScript under `src/pages/` (public) or `src/app/` (authenticated) while keeping the same underlying VDB and Actions.
