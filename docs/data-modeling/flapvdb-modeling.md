# Data Modeling with FlapVDB

FlapVDB provides a typed, extensible business data layer so multiple applications (CRM, procurement, construction, booking, portals) share canonical records without schema fragmentation.

- **Core Blueprints**: Define required fields, types (`text`, `number`, `date`, `choice`, `boolean`, `relation`, `email`, `url`), and state transitions.
- **Role-Based Multi-Surface Projection**: A single entity such as `construction:quotes` or `school:bookings` projects simultaneously to internal operators (`inbox`, `data-grid`, `resource-scheduler`), customers (`portal`), partners (`mobile-form`), and AI agents (`MCP`).
- **Extension Without Drift**: Company-specific fields and rules layer cleanly via overlays rather than forking core tables.

See the runnable reference implementation in [packages/vdb/](../../packages/vdb/).
