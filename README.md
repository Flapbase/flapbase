# Flapbase — Open-Source Business Blueprints & App Foundation

**Build, launch, and operate full business applications with AI (MCP) in minutes on Cloud — or own and run them yourself with zero lock-in.**

Flapbase is the **"shadcn/ui for Business Apps"**: instead of handing you isolated UI components and leaving auth, DB/RLS, billing, workflows, and legal compliance to boilerplate, Flapbase provides **vertically integrated Business Blueprints** backed by an open TypeScript contract.

[日本語](#日本語) · [Cloud & Self-Host](#open-core-oss-and-cloud) · [Business Blueprints](#business-blueprints) · [Agent & MCP Quickstart](#agent-quickstart) · [Roadmap](#roadmap)

---

## Why Flapbase

- **Vertical Business Blueprints, Not Just UI:** Combine UI, Workflows, Actions/Tools, DB (optional fixed core + extensible FlapVDB), RLS, billing, and region-aware legal slots (`legal-jp` / `legal-eu`).
- **Build in Minutes via MCP, Own Forever:** Start free on Flapbase Cloud (`flapbase.app/<slug>`), upgrade to a paid Cloud plan for `*.flap.page` and custom domains across all projects, or run the portable contracts on your own PostgreSQL.
- **Reliable Connectors & Workflows:** Integrate external SaaS and APIs safely through `ConnectorPort` + `Outbox` (idempotency keys, retries, secret isolation).
- **4-Layer Execution Contract:** Strictly separated into `Agent` / `Workflow` / `Action` / `Tool` — keeping AI orchestration deterministic and auditable.

---

## Open Core: OSS and Cloud

| Surface | Role | Public URL / Availability |
| :--- | :--- | :--- |
| **Flapbase OSS** *(this repo)* | Portable schemas, `.base` workflow definitions, CLI/SDK, MCP contracts, and self-host runtime | **Apache-2.0** — run locally or on your own PostgreSQL ([Self-host setup](packages/self-host/README.md)) |
| **Flapbase Cloud** *(Free tier)* | Hosted builder, MCP endpoint, and instant publishing for prototypes & UGC | **`https://flapbase.app/<slug>`** (zero DNS overhead) |
| **Flapbase Cloud** *(Paid tiers)* | Production business hosting, Stripe Connect billing, custom domains, and team/partner workflows | **`*.flap.page`** + **Custom Domain per project** ([Pricing & plans](https://flapbase.com)) |

[Open Flapbase Cloud](https://app.flapbase.com) · [Cloud overview](https://flapbase.com)

---

## Business Blueprints

Flapbase covers a broad range of business patterns rather than forcing one vertical. Verified core patterns include:

- **Paid Courses & Member Portals** (`member-ai-course`, `paid-membership`)
- **Booking & Equipment / Facility Scheduling** (`booking-service`)
- **Physical Inventory & Atomic Order Fulfillment** (multi-item allocation, shipment retry, cancellation restock)
- **Digital Product Sales & Delivery** (`digital-product-sales`, `free-resource`)
- **CRM & Case / Intake Workflows** (`customer-sales`, `customer-support`, `standard-service`)
- **Community & Official Support** (participant sync, replies, moderation/reporting, CRM linkage)

Inspect the bundled business definitions locally with Node.js 22+:

```sh
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

<details>
<summary>All 11 registered workflow keys and command helper</summary>

```sh
node bin/flap.js business list | node -pe 'JSON.parse(require("node:fs").readFileSync(0)).map(b => b.businessKey).join("\n")'
```

`member-ai-course` · `standard-service` · `free-resource` · `recruitment` · `digital-product-sales` · `organization-training` · `paid-membership` · `booking-service` · `event-registration` · `customer-sales` · `customer-support`

See [All 11 workflows and MCP commands](packages/business-workflows/README.md).

</details>

---

## Quick Start (Local Starter + Cloud MCP)

1. Clone and start the local starter preview (Node.js 22+):

   ```sh
   git clone https://github.com/Flapbase/flapbase.git
   cd flapbase
   node examples/cloud-starter/run.mjs
   ```

2. Open [http://127.0.0.1:5264/](http://127.0.0.1:5264/) and customize [site.base.json](examples/cloud-starter/site.base.json).
3. Connect your AI agent via MCP to prepare offers, compose customer-facing Apps (`app_draft_create`, `app_template_get`, `app_draft_apply`), and publish with owner approval. [Starter walkthrough](examples/cloud-starter/README.md)

---

## Agent Quickstart

Connect external AI agents (Claude Code, Cursor, Codex, etc.) to Flapbase over MCP:

<details>
<summary>MCP setup for Claude Code and Cursor</summary>

For **Claude Code**, register the remote server and run `/mcp`:

```sh
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp
```

For **Cursor**, add to `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "flapbase": {
      "url": "https://mcp.flapbase.com/mcp"
    }
  }
}
```

Workspace authorization uses OAuth (HTTPS Client ID Metadata Documents). See [Flapbase connection requirements](skills/flapbase-platform/flapbase-connect-mcp/SKILL.md) · [Claude Code setup](https://code.claude.com/docs/en/mcp) · [Cursor setup](https://cursor.com/docs/mcp).

</details>

### Safety, Approvals & Connectors
- **Human-in-the-loop publishing:** Agents prepare drafts and reply candidates; owners confirm publication and customer replies in Cloud ([Execution and approval details](AGENTS.md#safety-and-approvals)).
- **Universal Connectors:** Outbound HTTP/OpenAPI calls and notifications run through `ConnectorPort` + `Outbox` with secret isolation and idempotency keys.
- **Pre-publish SEO & AI Check:** Run the bundled site check before publishing ([Site check guide](docs/site-check.md)).

---

## Repository Structure & Verification

- `packages/` — Core schemas, 11 standard business workflows, `site-check`, and `self-host` runtime
- `examples/` — Cloud starter and site fixtures ([Examples](examples/README.md))
- `skills/flapbase-platform/` & `skills/flapbase-operations/` — Optional Agent guides (not a separate execution layer)
- `docs/archive/general-agent-guides/` — Archived general guides

```sh
pnpm test
pnpm check:release
```

[Architecture](docs/architecture.md) · [Supplemental Agent Guides](docs/skills.md) · [Security reports](SECURITY.md)

---

## Roadmap

- **Universal Plugins & Workflow Triggers:** Standardized inbound webhooks, notification dispatch, PDF/CSV export, scheduler jobs, and dry-run data import.
- **Registry CLI (`npx flap init / add`):** Ejectable Vertical Slices and `flap db` (`supatool` schema integration).
- **Business as Code (`defineBase` TS):** Typed declarative `.base` configuration with round-trip JSON IR sync and dependency-graph checks across Runtime, Site, Docs, and Tests.

Apache-2.0. [License](LICENSE) · [Notices](NOTICE)

---

## 日本語

### Flapbase とは

Flapbase は、**UI・Workflow・DB（任意固定コア＋FlapVDB）・RLS・課金・法定表示** を一式にした **「ビジネス版 shadcn/ui（Business Blueprints レジストリ）」** 兼 OSS＋Cloud アプリ基盤です。

- **Cloud で 3 分公開（標準入口）：** 外部 AI エージェント（Claude Code / Cursor 等）を MCP 接続するだけで、サイト＋業務アプリを即座に構築・公開できます。サーバー構築は不要です。[Flapbase Cloudを開く](https://app.flapbase.com) · [Cloudの案内](https://flapbase.com)
- **Zero Lock-in（OSS）：** スキーマ・Workflow 契約・スターター・セルフホストランタイムを公開しており、PostgreSQL 環境での持ち出し・自走にも対応します。[セルフホストの範囲と手順](packages/self-host/README.md)

### 公開 URL と Cloud / OSS の使い分け

| 区分 | 公開 URL | 用途（詳細は [flapbase.com](https://flapbase.com)） |
| :--- | :--- | :--- |
| **OSS / Self-host** | 自前ホスト環境 | スキーマ・Workflow 契約・スターター・PostgreSQL 自走 |
| **Cloud（無料枠）** | `https://flapbase.app/<slug>` | 試作・MCP 体験・SNS 共有（DNS 消費なし） |
| **Cloud（有料プラン）** | 任意の `*.flap.page` ＋ **独自ドメイン** | 本番公開・独自ブランド・チーム／パートナー運用 |

### 検証済みの代表ビジネス型

講座販売、有料会員、予約・設備割当、物販（複数商品の同時在庫引当・出荷再送・取消在庫戻し）、デジタル商品販売・本人受取、CRM・案件対応、コミュニティ（参加者紐づけ・返信・通報・非表示）など幅広い業種・業務型をカバーしています。

```sh
# 登録済みビジネス型の一覧・詳細確認（Node.js 22+）
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

### クイックスタート ＆ MCP 連携

```sh
git clone https://github.com/Flapbase/flapbase.git
cd flapbase
node examples/cloud-starter/run.mjs
```

1. [http://127.0.0.1:5264/](http://127.0.0.1:5264/) でプレビューを開き、[site.base.json](examples/cloud-starter/site.base.json) を編集します。
2. 上記「[Agent Quickstart](#agent-quickstart)」の手順で AI エージェントを MCP（`https://mcp.flapbase.com/mcp`）に接続し、商品準備・App 構成（`app_draft_create` / `app_template_get` / `app_draft_apply`）・公開候補の作成を行います。
3. 公開や顧客返信の確定は Cloud 上でオーナーが確認して実行します。[設定と公開の手順](examples/cloud-starter/README.md) · [AGENTS.md](AGENTS.md)

### 今後のロードマップ（vNext）
- 汎用プラグイン群（受信 Webhook・通知・PDF/CSV 帳票・スケジュール・インポート）の標準カタログ整備
- `npx flap init / add`（Vertical Slice 配布）および `flap db`（`supatool` スキーマ統合）
- 型付き純粋宣言 TypeScript（`defineBase`）による `.flap` → `.base` → 実動作／Site／Docs の 3 段階連動
