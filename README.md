# Flapbase — Open-Source Business Blueprints & MCP Server for AI Agents

**Give Claude Code, Cursor & Codex real business capabilities — Checkout, Booking, Courses, CRM, and Community in 3 minutes.**

*Think of it as **shadcn/ui for full-stack business apps** — not just UI, but workflows, RLS, billing, and zero lock-in.*

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![MCP Ready](https://img.shields.io/badge/MCP-Ready-10b981.svg)](#try-in-60-seconds-mcp)
[![Flapbase Cloud](https://img.shields.io/badge/Cloud-Free%20Deploy-6366f1.svg)](https://app.flapbase.com)

[日本語](#日本語) · [Try in 60s (MCP)](#try-in-60-seconds-mcp) · [Live Blueprints](#live-business-blueprints) · [Why Flapbase](#why-flapbase-vs-ui-only-ai-builders) · [Self-Host & Zero Lock-in](#self-host--zero-lock-in) · [Roadmap](#roadmap)

---

<!-- TODO: Replace with 30s demo GIF/video showing: 1-line MCP prompt -> 60s live site at flapbase.app/<slug> -> test checkout -> CRM inbox + AI reply draft -->
```mermaid
flowchart LR
  A["1-Line Intent\n(Claude Code / Cursor)"] -->|MCP| B["Compose Blueprints\n(UI + VDB + RLS + Workflow)"]
  B -->|60s| C["Live Business\nhttps://flapbase.app/&lt;slug&gt;"]
  C -->|Test Checkout / Booking| D["CRM Inbox + AI Reply\n(Human Approval Gate)"]
```

---

## Try in 60 Seconds (MCP)

No boilerplate, no local database setup required. Connect your AI agent directly over MCP and launch a working business to `https://flapbase.app/<slug>` for free.

### 1. Connect Flapbase MCP

**Claude Code:**

```sh
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp
```

**Cursor** (`.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "flapbase": {
      "url": "https://mcp.flapbase.com/mcp"
    }
  }
}
```

### 2. Paste Your First Prompt

```text
Build a paid online consultation & booking app with CRM and publish to flapbase.app
```

> Workspace authorization uses OAuth (HTTPS Client ID Metadata Documents). Agents prepare drafts, offers, and reply candidates (`app_draft_create`, `app_template_get`, `app_draft_apply`), while owners confirm live publication and customer replies in Cloud ([Execution & approvals](AGENTS.md#safety-and-approvals) · [Connection guide](skills/flapbase-platform/flapbase-connect-mcp/SKILL.md)).

---

## Live Business Blueprints

Instead of wiring isolated UI blocks together, Flapbase ships **11 vertically integrated Business Blueprints** covering the core 80% of digital businesses (LP/Site, Commerce, Booking, Courses, Community, CRM) on a shared customer & billing kernel.

| Pattern | What's Included | Live Demo | 1-Click Remix |
| :--- | :--- | :--- | :--- |
| **Paid Courses & Member AI** (`member-ai-course`) | Sales LP, checkout, lesson unlock, AI tutor grounded in course materials | [`flapbase.app` Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=member-resources) |
| **Booking & Scheduling** (`booking-service`) | Slot availability, double-booking exclusion, reminders, CRM intake | [`flapbase.app` Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=case-registry) |
| **Digital Product Sales** (`digital-product-sales`) | Checkout, instant entitlement & file delivery, customer portal | [`flapbase.app` Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=member-resources) |
| **Physical Inventory & Orders** | Multi-item allocation, shipment retry, cancellation restock | [`flapbase.app` Demo](https://app.flapbase.com) | [Open Cloud](https://app.flapbase.com) |
| **CRM & Case / Intake Portal** (`customer-sales`) | Public intake form, case pipeline, quotes, deliverables, client portal | [`flapbase.app` Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=case-registry-with-portal) |
| **Community & Support** (`customer-support`) | Member threads, official replies, moderation, CRM linkage | [`flapbase.app` Demo](https://app.flapbase.com) | [Open Cloud](https://app.flapbase.com) |

<details>
<summary>All 11 registered workflow keys & local CLI inspection (Node.js 22+)</summary>

```sh
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

`member-ai-course` · `standard-service` · `free-resource` · `recruitment` · `digital-product-sales` · `organization-training` · `paid-membership` · `booking-service` · `event-registration` · `customer-sales` · `customer-support`

See [All 11 workflows and MCP commands](packages/business-workflows/README.md).

</details>

---

## Why Flapbase (vs. UI-Only AI Builders)

AI UI builders generate great-looking prototypes, but stop before real business operations. Flapbase connects the UI directly to a deterministic business backend:

| Capability | UI-Only AI Builders | Flapbase (OSS + Cloud) |
| :--- | :--- | :--- |
| **Landing Page & Portal UI** | Generated React / HTML | Design-system compliant Site + Member/Operator Apps |
| **Checkout, Booking & RLS** | DIY wiring or fragile boilerplate | **Pre-built fixed core** (exclusion locks, Stripe Connect, RLS) |
| **Extensible Data Model** | Ad-hoc schema drift | **FlapVDB** (type-safe extensible attributes without core drift) |
| **External Integrations** | Raw API calls in UI/handlers | **`ConnectorPort` + `Outbox`** (idempotency keys, retries, secret isolation) |
| **Compliance & Pre-publish QA** | Manual | Region-aware legal slots (`legal-jp` / `legal-eu`) + [`site-check`](docs/site-check.md) |
| **Ownership & Portability** | Platform lock-in | **Apache-2.0 contracts & Self-Host PostgreSQL runtime** |

---

## Self-Host & Zero Lock-in

Everything you build on Flapbase is backed by portable `.base` definitions and open TypeScript contracts. Run locally or eject to your own PostgreSQL anytime.

### Local Starter (Node.js 22+)

```sh
git clone https://github.com/Flapbase/flapbase.git
cd flapbase
node examples/cloud-starter/run.mjs
```

1. Open [http://127.0.0.1:5264/](http://127.0.0.1:5264/) and customize [site.base.json](examples/cloud-starter/site.base.json).
2. Follow the [Starter walkthrough](examples/cloud-starter/README.md) or [Self-host PostgreSQL setup](packages/self-host/README.md).

### 4-Layer Deterministic Execution

```mermaid
flowchart LR
  Agent["Agent\n(Intent & Proposals)"] --> Workflow["Workflow\n(State & Approval Gates)"]
  Workflow --> Action["Action\n(Idempotent Business Mutation)"]
  Action --> Tool["Tool / ConnectorPort + Outbox\n(External SaaS & DB)"]
```

### Repository Structure & Verification

- `packages/` — Core schemas, 11 standard business workflows, `site-check`, and `self-host` runtime
- `examples/` — Cloud starter and site fixtures ([Examples](examples/README.md))
- `skills/flapbase-platform/` & `skills/flapbase-operations/` — Optional Agent guides (not a separate execution layer)
- `docs/archive/general-agent-guides/` — Archived general guides

```sh
pnpm test
pnpm check:release
```

[Architecture](docs/architecture.md) · [Supplemental Agent Guides](docs/skills.md) · [Security reports](SECURITY.md)

### Cloud vs. Self-Host

| Surface | Best For | Availability |
| :--- | :--- | :--- |
| **Flapbase OSS** *(this repo)* | Full code ownership, portable `.base` contracts, local & PostgreSQL self-hosting | **Apache-2.0** ([Self-host setup](packages/self-host/README.md)) |
| **Flapbase Cloud (Free)** | Instant 60-second prototyping, MCP hosting, and sharing at `https://flapbase.app/<slug>` | Free tier ([Open Cloud](https://app.flapbase.com)) |
| **Flapbase Cloud (Paid)** | Production Stripe Connect billing, `*.flap.page` & custom domains, team/partner workflows | Paid plans ([flapbase.com](https://flapbase.com)) |

---

## Roadmap

- **1-Click Remix & Live Sandbox Seed:** Instant remix badges on `flapbase.app/<slug>` and pre-seeded test checkout/CRM flows for 30-second evaluation.
- **Universal Plugins & Workflow Triggers:** Standardized inbound webhooks, notification dispatch, PDF/CSV export, scheduler jobs, and dry-run data import.
- **Registry CLI (`npx flap init / add`):** Ejectable Vertical Slices and `flap db` (`supatool` schema integration).
- **Business as Code (`defineBase` TS):** Typed declarative `.base` configuration with round-trip JSON IR sync and dependency-graph checks across Runtime, Site, Docs, and Tests.

Apache-2.0. [License](LICENSE) · [Notices](NOTICE)

---

## 日本語

### Flapbase とは

Flapbase は、**Claude Code / Cursor / Codex などの AI エージェントに「事業を立ち上げて運営する能力」を与える OSS（Apache-2.0）＋ クラウド基盤** です。

UI だけを生成して終わりにするのではなく、**公開ページ・決済・予約排他・講座/会員・コミュニティ・CRM・承認ワークフロー** を一式で統合した **「ビジネス版 shadcn/ui（Business Blueprints レジストリ）」** として機能します。

### 60 秒で試す（MCP 1 行接続）

サーバー構築は不要です。手元の AI エージェントを MCP で繋ぎ、**やりたいことを 1 行伝えるだけ**で `https://flapbase.app/<slug>` に動く事業を公開できます。

```sh
# Claude Code の場合
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp
```

接続後、エージェントにそのまま以下を伝えてみてください：

```text
オンライン相談の予約と決済、顧客管理（CRM）を備えた事業ページを作って flapbase.app に公開して
```

> 本番公開・顧客への返信・決済設定の確定は Cloud 上でオーナーが承認する安全設計です（[設定と公開の手順](examples/cloud-starter/README.md) · [AGENTS.md](AGENTS.md)）。

### 代表的なビジネス型（Business Blueprints）

講座販売、有料会員、予約・設備割当、物販（同時在庫引当・出荷再送・取消在庫戻し）、デジタル商品販売・本人受取、CRM・案件ポータル、コミュニティ運営までカバーしています。

```sh
# ローカルで 11 種類のビジネス型を確認（Node.js 22+）
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

### Self-Host & Zero Lock-in（いつでも持ち出し可能）

Cloud の無料枠（`flapbase.app/<slug>`）で即試用することも、`.base` 定義と OSS ランタイムを使って自分の PostgreSQL 環境で自走させることもできます。

```sh
git clone https://github.com/Flapbase/flapbase.git
cd flapbase
node examples/cloud-starter/run.mjs
```

- プレビュー: [http://127.0.0.1:5264/](http://127.0.0.1:5264/)（設定ファイル: [site.base.json](examples/cloud-starter/site.base.json)）
- セルフホスト手順: [packages/self-host/README.md](packages/self-host/README.md)
- Cloud の詳細・有料プラン（`*.flap.page` / 独自ドメイン / Stripe Connect）: [flapbase.com](https://flapbase.com) · [app.flapbase.com](https://app.flapbase.com)

### 今後のロードマップ（vNext）
- `flapbase.app/<slug>` 上の 1-Click Remix バッジ ＆ 即時ライブサンドボックス（テスト決済〜CRM 体験）
- 汎用プラグイン群（受信 Webhook・通知・PDF/CSV 帳票・スケジュール・インポート）
- `npx flap init / add`（Vertical Slice 配布）および `flap db`（`supatool` スキーマ統合）
- 型付き純粋宣言 TypeScript（`defineBase`）による `.flap` → `.base` → 実動作／Site／Docs の 3 段階連動
