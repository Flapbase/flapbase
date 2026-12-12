# Business Architecture, Matryoshka Composition & Self-Improvement Loop

Flapbase organizes any business on top of 5 foundational layers (**Definition**, **Creation**, **Execution**, **Simulation**, **Evolution**) and 5 top-level business activities:

| Activity | Japanese | Core Question |
|---|---|---|
| **Strategize** | 構想 | Who do we serve and what value do we provide? |
| **Create** | 創造 | What product, site, app, visual, or workflow do we build? |
| **Acquire** | 獲得 | How do we reach, nurture, and convert customers? |
| **Deliver** | 提供 | How do we fulfill, bill, support, and retain customers? |
| **Evolve** | 改善 | How do we measure, analyze, experiment, and revise? |

## 1. Matryoshka `BusinessUnit` Contract

To keep cognitive load and AI context bounded (~5 elements per level), every level implements the same 5-part `BusinessUnit` composite contract:

- **Goal**: Objective and cross-cutting `conceptId`
- **Input**: Required upstream inputs
- **Execution**: Deterministic workflow, hybrid handler, side effects, resource requirements, and rollback policy
- **Output**: Produced deliverables and metrics
- **Evaluation**: Success criteria and guardrails

Upper-tier supervisors (human leaders or coordinating AI agents) inspect only 5 projected signals (`goal`, `progress`, `outcomes`, `issues`, `decisionRequests`) and drill down only into `anomalyChildren`. All executed units propagate `conceptId` and `correlationId` into `BusinessEvent` records so Creative surfaces (Flap Site, Flap Design, Flap Motion, Flap App, Publisher) stay attributable in Insight.

## 2. Circuit Freezing (5 Maturity Stages)

Proven workflows move through **Explore → Experiment → Validated → Standardized → Automated** via `createCircuitRegistry()`. Each frozen circuit stores `applicableContext`, `metrics.guardrails`, and `monitoring` (`reviewIntervalDays`, `reopenOnDegradation`). When a guardrail degrades, the circuit automatically reopens to `Explore` and records a `contested` `Knowledge` entry in `EvolutionStore`.

## 3. Unified Digital & Physical Resource Contract

`createResourceLedger()` unifies digital resources (AI credits, API concurrency, storage) and physical resources (inventory, warehouses, equipment, staff slots) under 5 primitives (**Resource**, **Location**, **Capacity**, **Movement**, **Time**) and 4 operations (`reserve`, `consume`, `release`, `move`) with Crossload-safe `snapshot()` / `fork()`.

## 4. Flapbase Self-Improvement Loop (v1 Completion Criterion)

`createFlapbaseSelfImprovementLoop()` models Flapbase's own dogfooding loop — planning, creating (App / Site / Design / Motion), publishing (Publisher), delivering, and evolving (Insight + `compareGrowthScenarios()`) — as a single executable `BusinessUnit` tree.
