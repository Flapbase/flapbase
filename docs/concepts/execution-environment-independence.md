# Execution Environment Independence & Crossload Virtual Runtime

Flapbase is designed so that the **exact same business application** (Blueprints, FlapVDB schemas, Actions, Business Rules, Workflows, UI Surfaces, and AI Agents) can execute in both:

- **Live Runtime** — real customers, real payments, real emails, wall-clock time.
- **Crossload (Virtual Execution Environment)** — virtual customers, virtual payments/emails, accelerated or paused virtual time, seeded randomness, and parallel scenario branching.

Building an application on Flapbase automatically produces the executable foundation model for business simulation, regression verification, fault injection, and AI agent evaluation.

```mermaid
flowchart TD
    A[Business Application] --> B[Flapbase]
    B --> C[Blueprint & FlapVDB]
    B --> D[Action & Workflow]
    B --> E[Agent & Policy]
    C --> F[Execution Runtime]
    D --> F
    E --> F
    F --> G[Live Environment]
    F --> H[Crossload Virtual Environment]
    G --> I[Actual Operations]
    H --> J[Virtual Operations]
    I --> K[Observed Metrics]
    J --> L[Forecasts & Scenarios]
    K --> M[Compare · Verify · Improve]
    L --> M
```

## Core Design Principle: Execution Environment Independence

Every Flapbase v1 component follows 10 foundational rules:

1. **Separate declarative definitions from execution state** — Rules, workflows, pricing, and schemas live in `flapbase/`; runtime records live per environment.
2. **Acquire business time from `ExecutionContext.clock`** — Never call `new Date()` or SQL `now()` directly for business deadlines (contracts, reservations, invoices, entitlements).
3. **Route all external effects through `EffectProvider`** — `SendEmail`, `ChargePayment`, `PublishSite`, `CallAPI`, `Notify`, `ExecuteAgent`, `ShipProduct`. Virtual environments block live network calls and forbid live credentials by default.
4. **Separate deterministic business logic from stochastic external worlds** — Flapbase executes deterministic Actions and Business Rules; Crossload models uncertain external events (demand, cancellations, payment failures).
5. **Reproduce identical outcomes** — Identical input, state, `definitionVersion`, seeded PRNG, and effect responses always yield identical state transitions and events.
6. **Record lineage-rich `BusinessEvent` logs** — Every state change records `eventId`, `environmentId`, `projectId`, `blueprintId`, `recordId`, `actionId`, `actorId`, `occurredAt` (Business/Event Time), `recordedAt` (System Time), `correlationId`, `causationId`, and `definitionVersion`.
7. **Pin `definitionVersion`** — Every execution and event records the exact definition version evaluated.
8. **Isolate data, permissions, and connectors by `environmentId`** — Live and virtual records never share mutable state or credentials.
9. **Support snapshot, fork, and reset** — Snapshot a live baseline, fork into parallel Crossload scenarios, compare outcomes, and promote **only declarative definitions** (rules, pricing, workflows, policies) back to live — never virtual customers, invoices, or payments.
10. **Treat v1 Scenario Tests as the minimal Crossload runtime** — Virtual clock, virtual effects, seeded randomness, and event recording power local scenario testing today and scale directly into Crossload.

## Time Separation (System vs. Business vs. Event Time)

| Time Dimension | Meaning | Typical Usage |
| :--- | :--- | :--- |
| **System Time** (`clock.systemNow()`, SQL `recorded_at`) | Real wall-clock timestamp when processing ran | Auth token expiry, audit logging, infrastructure telemetry |
| **Business Time** (`clock.now()`, `clock.today(tz)`) | Logical business clock (acceleratable in Crossload) | Contract validity, booking deadlines, invoice due dates, entitlement expiry |
| **Event Time** (`occurredAt` / SQL `occurred_at`) | Timestamp when the business event occurred | Funnel lead-time analysis, cohort retention, causal replay |

## Operational Semantics vs. Crossload Simulation Overlays

Blueprints carry environment-agnostic operational semantics (`packages/blueprints/src/v1/operational-semantics.json`): `temporal`, `quantity`, `capacity`, `duration`, `cost`, `resource_usage`, `observable`, `controllable`, `external_input`, and `external_effect`.

Crossload-specific probability distributions (e.g., Poisson demand arrival, normal duration variance, cancellation probability) remain in separate simulation overlays so live-only users incur zero overhead.

## CLI & Runtime Entry Points

```sh
flap crossload run --duration 30d --scenario baseline --seed 42
flap crossload compare --duration 90d --scenario price-up --seed 42
```
