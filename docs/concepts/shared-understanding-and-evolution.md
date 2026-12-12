# Shared Understanding, Living SSOT & Continuous Evolution

Flapbase extends **Single Source of Truth (SSOT)** beyond data and code into **Shared Understanding** and **Continuous Evolution**: define how a business works once so humans, AI agents, and robotics can understand, execute, and improve it together—in both live operations and the Crossload virtual execution environment.

## The Five Design Pillars

| Pillar | Meaning |
| :--- | :--- |
| **Single Source of Truth** | Manage each business fact, schema, rule, and workflow from one canonical definition. |
| **Shared Understanding** | Align all humans and AI agents on business purpose, current rules, rationale, and upcoming changes. |
| **Unified Execution** | Project the same Business Definition SSOT into human UI/guidance, AI Skills/MCP, and robotics commands. |
| **Continuous Evolution** | Turn frontline observations and AI insights into tested proposals, controlled rollouts, and measured improvements. |
| **Environment Independence** | Execute identical applications in live production and in Crossload virtual environments. |

## 1. Unified Projections from One Business Definition SSOT

```mermaid
flowchart TD
  SSOT["Business Definition SSOT<br/>(Purpose · Blueprint · Action · Rule · Policy · Knowledge · Procedure)"]
  SSOT --> H["Humans"]
  SSOT --> AI["AI Agents"]
  SSOT --> R["Robotics"]
  H --> UI["Stable UI (5 Modes)<br/>Standard / Guided / Professional / Mobile / Management"]
  H --> HELP["Contextual '?' Help & Dynamic Manuals"]
  AI --> MCP["Skills / MCP / Deterministic Actions"]
  R --> DEV["Certified Device / Equipment Interfaces"]
  UI --> RT["Shared Execution Runtime (ExecutionContext)"]
  HELP --> RT
  MCP --> RT
  DEV --> RT
  RT --> LIVE["Live Operations"]
  RT --> XL["Crossload Virtual Environment"]
```

- **Stable UI, Dynamic Guidance**: Layout and action names stay stable across 5 standard modes (`Standard`, `Guided`, `Professional`, `Mobile`, `Management`) so teammates share a common vocabulary, while instruction detail, checklists, warnings, and recommended next actions adapt to role, proficiency, and current context.
- **Deterministic Explainability (`ActionAvailability`)**: Every button, tooltip, `"?"` help drawer, chat assistant, and AI agent consumes the exact same deterministic `ActionAvailability` contract (`allowed`, `reasons[]` with `code` + `ruleRef` + `messageKey` + `parameters`, `nextActions[]`, `guidanceRefs[]`). When an action is blocked, the runtime explains *why* and *how to resolve it* (for example, requesting approval from the authorized role).

## 2. Living SSOT: Stable Purpose at the Top, Evolvable Operations Below

Higher layers (`Purpose` -> `Vision` -> `Principle` -> `Goal` -> `Strategy`) change rarely and give direction. Lower layers (`Business Model` -> `Knowledge` -> `Rules` -> `Workflow` -> `Action`) evolve continuously from frontline `Observation`, `Insight`, `Hypothesis`, `Proposal`, `Experiment`, `Evaluation`, and `Contribution`.

Rules carry an explicit **Rule Strength** tier so immutable safety or domain invariants can never be silently overridden by local overlays:

| Rule Strength | Example | Change Governance | Overlay Overridable |
| :--- | :--- | :--- | :--- |
| `Principle` | Respect customer interest | Executive decision | No |
| `Mandatory` | Legal & safety compliance | Compliance specialist | No |
| `Invariant` | Never double-allocate inventory | Verified architecture change | No |
| `Policy` | Executive approval above threshold | Authorized approver | Yes |
| `Procedure` | Store opening checklist order | Frontline improvement | Yes |
| `Heuristic` | Replenish shelf at <= 3 units | Hypothesis testing | Yes |
| `Experiment` | Weekend threshold = 8 units | Time-bounded trial | Yes |

## 3. ChangeSet Lifecycle: From Insight to Common Understanding

Business rule changes do not wait for a code redeploy or manual word-of-mouth rollout. A **ChangeSet** bundles related rule, workflow, and procedure revisions and moves through an explicit lifecycle:

`Draft -> Proposed -> Approved -> Scheduled -> Active -> Superseded / Withdrawn / Suspended`

- **Scheduled Activation (`effectiveAt`)**: Future rules coexist with active rules and switch automatically when `context.clock.now()` reaches `effectiveAt` (in both live production and Crossload virtual time). `inFlightPolicy` (`keep_previous` | `migrate_to_new`) explicitly governs already-open cases.
- **Graduated Confirmation (`L0`–`L4`)**:
  - `L0`: Auto-applied (minor display updates)
  - `L1`: Notification only
  - `L2`: Explicit acknowledgement required (`[Confirmed]`)
  - `L3`: Comprehension check required
  - `L4`: Practical / Crossload exercise & manager sign-off required
- **Unified Readiness**: Managers track confirmation progress across human roles **and** AI agents (where agent verification records definition version pinning and scenario test pass status) before rollout.

## 日本語まとめ

Flapbase は「業務定義を一度書けば、人間・AI・ロボットがそれぞれ最適な表現で理解し、実環境と Crossload 仮想環境の両方で実行・改善できる」基盤です。

- **5大設計原則**: Single Source of Truth / Shared Understanding / Unified Execution / Continuous Evolution / Environment Independence
- **説明可能性（`ActionAvailability`）**: すべての UI・`?` ヘルプ・チャット・AI エージェントが同一の決定論的判定結果と解決アクションを参照します。
- **ChangeSet による周知・確認・自動適用**: 現場の気づきや AI の分析から提案された業務ルール変更を、`effectiveAt` 指定で事前周知（`L0`〜`L4` 確認レベル）し、対象者・AI エージェントの準備状況を把握したうえで予定日時に自動切替・効果検証まで一貫管理します。
