# Flapbase Architecture

Flapbase is an **open-source business application platform for AI agents and developers**. It unifies declarative business models (`flapbase/`), deterministic Actions and Workflows, role-based UI surfaces (internal operations + customer/partner portals), and TypeScript extension points (`src/`) so both humans and AI agents can build, operate, and continuously improve business applications without losing structural visibility.

## Core Architecture Layers

```mermaid
flowchart TD
  subgraph SSOT["Declarative Business SSOT (flapbase/)"]
    B["Blueprints & 10 Domain Primitives (FlapVDB)"]
    R["Business Rules (invariant / routing / derivation / authority / guidance)"]
    W["Deterministic Workflows & Actions"]
    S["14 Standard UI Surface Patterns"]
    T["Executable Business Scenarios (YAML/JSON)"]
    M["Process Metrics & Telemetry"]
  end
  subgraph EXT["Fixed TypeScript Extension Points (src/)"]
    P["src/pages/ (Public Site SSG/SSR)"]
    A["src/app/ (Authenticated App Routes)"]
    MOD["src/modules/<publisher>/"]
    CON["src/connectors/<publisher>/ (Existing Systems)"]
  end
  subgraph GOV["Workspace Intelligence & MCP"]
    INS["inspect / dependencies / diff"]
    IMP["impact / simulate / validate"]
    OVL["clone / overlay diff (Multi-Company)"]
  end
  SSOT --> GOV
  EXT --> GOV
```

## Building Blocks

- **FlapVDB & Universal Domain Primitives** — Typed, extensible business records composed from 10 reusable domain categories (Subject, Relation, Resource, Work, Transaction, Time, Information, Entitlement, Decision, Measurement).
- **Standardized Business UI Surfaces** — 14 canonical patterns (`dashboard`, `data-grid`, `record-detail`, `master-detail`, `kanban`, `calendar`, `timeline`, `resource-scheduler`, `inbox`, `wizard`, `document`, `portal`, `analytics`, `mobile-form`) projected from entity schemas, relations, states, audience, and permitted Actions.
- **Actions & Business Rules** — Every state mutation flows through a deterministic Action with RBAC checks, idempotency keys, and MECE business rules (`invariant`, `routing`, `derivation`, `authority`, `guidance`).
- **Deterministic Workflows** — Multi-step approval gates, notifications, derivations, and external connector calls with full auditability.
- **Executable Business Scenarios** — Declarative YAML/JSON specifications verifying happy paths, exceptions, RBAC enforcement, double-execution idempotency, cancellations, retries, and in-flight rule changes.
- **Change Impact Analysis & Process Metrics** — Mechanical extraction of affected rules, surfaces, workflows, custom extensions, and in-flight records before any change ships, paired with operational bottleneck detection.
- **MCP Interface** — AI agents inspect the structured business graph, analyze process bottlenecks, propose rule changes, run impact and scenario checks, and prepare overlay clones while humans confirm production rollouts.

- **Trust Boundaries & Execution Environment Independence** — Business logic accesses time (`clock`), randomness (`random`), persistence (`store`), and external effects (`effects`) exclusively through `ExecutionContext`, enabling identical applications to run in live production or in the **Crossload** virtual execution environment (see [concepts/execution-environment-independence.md](concepts/execution-environment-independence.md)).
- **Shared Understanding & Living SSOT** — Every Action returns deterministic `ActionAvailability` for UI, `"?"` help, chat, and AI agents; business rule updates ship as versioned `ChangeSet`s with graduated `L0`–`L4` confirmation, human+AI readiness tracking, and clock-driven activation (see [concepts/shared-understanding-and-evolution.md](concepts/shared-understanding-and-evolution.md)).

## Trust Boundaries

Data lives in three separate boundaries, and information crosses them only through Actions and explicit Projections:

1. **Internal Operations (`src/app/` & operator surfaces)** — Role-based access across departments, approvers, and operators.
2. **External Authenticated Users (customer & partner portals)** — Scoped strictly to their own records and active entitlements.
3. **Public Delivery (`src/pages/` & static releases)** — Immutable public pages that never read internal operational tables directly.

## Multi-Company Layering (Overlays)

Development partners and enterprises structure multi-tenant deployments in four explicit layers:

`Core Platform -> Common Package -> Industry Pack -> Company Overlay`

Company-specific branding, approval thresholds, and custom connectors live in the overlay layer so upstream pack improvements can be diffed, conflict-checked, and verified against business scenarios before upgrading.

## 日本語

Flapbase は、**AI エージェントとともに事業のアプリケーションを構築・運用・継続改善できるオープンソースのビジネスアプリケーション基盤**です。

- **構造化された業務モデル (`flapbase/`)**: FlapVDB（10の普遍的業務ドメイン基本概念）、MECE 5分類の業務ルール、決定論的 Action / Workflow、14の標準業務UIパターン、宣言的ビジネスシナリオ、プロセスメトリクスを1つの構造として保持します。
- **変更影響解析と検証**: ルールや承認閾値を変更する前に、影響する画面・ワークフロー・カスタムコード拡張・進行中案件・新規承認対象件数・シナリオテスト結果を機械的に抽出します。
- **信頼の境界**: 社内業務（RBAC 配下）・顧客/取引先ポータル（本人レコードと利用権に限定）・公開サイト（`src/pages/` の静的/SSR 配信）を明確に分離し、境界越えは Action と Projection のみに限定します。
- **企業別オーバーレイ**: `Core → 共通パッケージ → 業種パック → 企業別オーバーレイ` の4層構造で、複数社への横展開と共通改善の還元を両立します。
