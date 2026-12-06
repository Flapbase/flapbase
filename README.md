# Flapbase — Open-Source Business Blueprints & MCP Server for AI Agents

**Give Claude Code, Cursor & Codex real business capabilities — Checkout, Booking, Courses, CRM, and Community in 3 minutes.**

*Think of it as **shadcn/ui for full-stack business apps** — not just UI, but workflows, RLS, billing, and zero lock-in.*

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![MCP Ready](https://img.shields.io/badge/MCP-Ready-10b981.svg)](#try-in-60-seconds-mcp)
[![Flapbase Cloud](https://img.shields.io/badge/Cloud-Free%20Deploy-6366f1.svg)](https://app.flapbase.com)

[日本語](#日本語) · [Try in 60s (MCP)](#try-in-60-seconds-mcp) · [Live Blueprints](#live-business-blueprints) · [Why Flapbase](#why-flapbase-vs-ui-only-ai-builders) · [Self-Host & Zero Lock-in](#self-host--zero-lock-in) · [Roadmap](#roadmap)

---

![Flapbase 60-Second Business Launch Demo](docs/assets/flapbase-demo-en.gif)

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

**Codex:**

```sh
codex mcp add flapbase --url https://mcp.flapbase.com/mcp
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

Everything you build on Flapbase is backed by portable `.base` definitions and open TypeScript contracts. **Adopt one building block or the full stack** — all packages live in this single monorepo and share the same `.base`, bare UUID, and 4-layer contracts with zero rewrites.

### Progressive Adoption (3-Step Ladder)

1. **Start with one tool:** Add `site-check` or `FlapVDB` (`@flapbase/vdb`) into an existing app.
2. **Compose a Business Blueprint:** Add full vertical capabilities via `claude mcp add` or `node bin/flap.js business inspect`.
3. **Run & Scale:** Self-host on PostgreSQL or publish on Flapbase Cloud (`flapbase.app/<slug>` free → custom domains).

| Entry Point | Best For | Upgrade Path |
| :--- | :--- | :--- |
| **`flap` CLI** (`@flapbase/cli`) | Local & CI validation (`flap check`, `business inspect`) | `flap init` → MCP → Cloud deploy |
| **`@flapbase/site-check`** | 1-command SEO, structured data & LLMO check ([Guide](docs/site-check.md)) | Site composition & hosting |
| **`@flapbase/vdb` (FlapVDB)** | Type-safe extensible business DB layer + RLS in existing apps | Admin UI & Workflow automation |
| **`@flapbase/blueprints` + MCP** | 3-minute AI business launch (`Checkout`, `Booking`, `Courses`, `CRM`) | `flapbase.app/<slug>` → 1-Click Remix → Cloud |

<details>
<summary>Sample <code>flap check</code> output (<code>examples/travel-broken</code>)</summary>

```text
Problems to fix before publishing: 7
1. The publish folder contains .env (1 page: .env). Fix: Remove .env from the publish folder.
2. An HTTPS page loads an HTTP resource (1 page: index.html). Fix: Use HTTPS for the resource URL.
```

</details>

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

![Flapbase 60秒ビジネス立ち上げデモ](docs/assets/flapbase-demo-ja.gif)

サーバー構築は不要です。手元の AI エージェントを MCP で繋ぎ、**やりたいことを 1 行伝えるだけ**で `https://flapbase.app/<slug>` に動く事業を公開できます。

```sh
# Claude Code の場合
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp

# Codex の場合
codex mcp add flapbase --url https://mcp.flapbase.com/mcp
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

### 単体導入から丸ごと稼働まで（Progressive Adoption）

1 つのモノレポ（`Flapbase/flapbase`）から各 `@flapbase/*` 部品を共通契約（`.base` / bare UUID / 4層実行）で提供しており、**単体導入から丸ごと稼働まで書き直しなし** で段階的に拡張できます。

1. **まず 1 つ入れる**: `flap check` / `@flapbase/site-check`（SEO/LLMO 検査）/ `@flapbase/vdb`（FlapVDB）
2. **業務の型を足す**: `claude mcp add` または Business Blueprints（決済・予約・講座・CRM）
3. **自走または Cloud で拡大**: PostgreSQL Self-Host または Flapbase Cloud（`flapbase.app/<slug>` → 独自ドメイン）

<details>
<summary><code>flap check</code> の点検出力例（<code>examples/travel-broken</code>）</summary>

```text
公開前に直すべき問題が 7 件
1. 公開用フォルダに .env が混ざっています（1ページ: .env）。直す所: .env を公開用フォルダから外します。
2. HTTPS のページが HTTP の資源を読んでいます（1ページ: index.html）。直す所: 資源の URL を HTTPS に直します。
```

</details>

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
