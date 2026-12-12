# Flapbase — Build, Operate, Evolve: Shared Understanding & Living SSOT

**Build, Operate, Evolve.** Flapbase extends **Single Source of Truth (SSOT)** into **Shared Understanding** and **Continuous Evolution**: build the business model once, operate it with humans, AI agents, and robotics under one deterministic contract, and evolve it from frontline observations—in both live production and the **Crossload** virtual execution environment.

## The Five Design Pillars

| Pillar | Meaning |
| :--- | :--- |
| **Single Source of Truth** | Manage each business fact, schema, rule, and workflow from one canonical definition. |
| **Shared Understanding** | Align humans, AI agents, and robotics on purpose, active rules, rationale, and upcoming changes. |
| **Unified Execution** | Project one Business Definition SSOT into human UI/guidance, AI Skills/MCP, and robotics commands. |
| **Continuous Evolution** | Turn frontline observations and AI insights into tested proposals, controlled rollouts, and measured improvements. |
| **Environment Independence** | Execute identical applications in live production and in Crossload virtual environments. |

## 1. Unified Action Evaluation (`evaluateActionDecision`)

UI buttons, `"?"` contextual help, chat support, MCP tools, Workflows, and `executeBlueprintAction()` all pass through the **same** `evaluateActionDecision()` pipeline:

```mermaid
flowchart TD
  UI["UI / '?' Help / Chat"] --> DEC["evaluateActionDecision()"]
  AI["AI Agent / MCP"] --> DEC
  WF["Workflow / executeBlueprintAction()"] --> DEC
  DEC --> RES["Effective Definition Resolver"]
  DEC --> RBAC["RBAC & Blueprint Invariants"]
  DEC --> GATE["ChangeImpact-Scoped Readiness Gate"]
  DEC --> OUT["ActionDecision<br/>(Level 1 Operation / Level 2 Decision / Level 3 Background)"]
```

- **Zero Drift Between Help and Execution**: If a ChangeSet requires confirmation for an action in its `impact`, `evaluateActionAvailability()` and `executeBlueprintAction()` both reject with `CHANGE_SET_ACK_REQUIRED`. Unrelated actions outside `impact` are never blocked.
- **3-Level Explainability**:
  - **Level 1 (Operation)**: What the action does, required role, expected state transition and event.
  - **Level 2 (Decision)**: Why it is currently allowed or blocked, active rule/ChangeSet refs, and executable next steps.
  - **Level 3 (Background)**: Business purpose, past observations, hypotheses, evaluations, and who proposed the change.

## 2. Effective Definition Resolver & ChangeSet Rollout

`resolveEffectiveDefinition({ definitionId, businessTime, pinnedVersion })` uniquely resolves the active revision for any definition at any business timestamp, honoring `inFlightPolicy` (`keep_previous` | `migrate_to_new`).

Every ChangeSet carries a SHA-256 `definitionDigest`, scoped `impact`, and one of three **Activation Policies**:

| Activation Policy | Behavior |
| :--- | :--- |
| `activate_on_schedule` | Activates automatically when `clock.now() >= effectiveAt`. |
| `activate_with_actor_gate` | Activates on schedule and gates affected actions per unverified actor until readiness evidence is recorded. |
| `activate_when_ready` | Holds activation in `Scheduled` until all expected humans, AI agents, and robots satisfy readiness and open questions reach 0. |

## 3. Unified `ReadinessEvidence` (Human, AI Agent, Robot)

All confirmation and verification records use `ReadinessEvidence` bound to `definitionDigest` so stale approvals from an older revision never carry over:

- **Humans**: `acknowledgement` (L2) -> `comprehension_test` (L3) -> `practice` + independent `manager_approval` where `verifiedBy !== actorId` (L4).
- **AI Agents & Robots**: `scenario_test` pinned to `definitionDigest` (L2/L3) -> `practice` in Crossload + independent `manager_approval` (L4).

## 4. Living SSOT Knowledge Graph & Rule Strength

The Evolution Store connects all 15 Domain-17 concepts (`Purpose` through `Contribution`) with 9 typed relations (`supports`, `contradicts`, `derived_from`, `addresses`, `tests`, `evaluates`, `implements`, `supersedes`, `contributes_to`) and tracks epistemic `knowledgeStatus` (`supported`, `provisional`, `contested`, `deprecated`) separately from active rules.

Immutable tiers (`Principle`, `Mandatory`, `Invariant`) cannot be overridden from company overlays, while evolvable tiers (`Policy`, `Procedure`, `Heuristic`, `Experiment`) evolve safely through ChangeSets.
