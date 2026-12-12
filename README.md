# Flapbase — Open-Source Declarative Foundation for Business Apps & Public Sites

**Build, operate, and own full-stack business apps and public sites from a single declarative repository — with AI agents (MCP) or by hand, and zero lock-in.**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](LICENSE)
[![MCP Ready](https://img.shields.io/badge/MCP-Ready-10b981.svg)](#try-in-60-seconds-mcp)
[![Flapbase Cloud](https://img.shields.io/badge/Cloud-Free%20Deploy-6366f1.svg)](https://app.flapbase.com)

[日本語](#日本語) · [Try in 60s (MCP)](#try-in-60-seconds-mcp) · [Workspace Architecture](#workspace-architecture) · [Marketplace Registry](#marketplace-registry-comflapbase) · [Live Business Blueprints](#live-business-blueprints) · [Self-Host & Zero Lock-in](#self-host--zero-lock-in)

![Flapbase 60-Second Business Launch Demo](docs/assets/flapbase-demo-en.gif)

```mermaid
flowchart LR
  A["Declarative Spec\n(flapbase/ + AI MCP)"] --> B["Local Preview\n(flap dev: App + Public Site)"]
  B --> C["Deterministic Rules\n(flap rules check)"]
  C --> D["Portable Build\n(Workers / Node / Static Site)"]
```

## Try in 60 Seconds (1 Command)

Run a pre-publish SEO, structured data, and AI-readability check on any local folder, HTML file, or live URL immediately after install:

```sh
npx @flapbase/cli check ./examples/travel-broken --lang en
```

Expected output:

```text
Problems to fix before publishing: 7
1. The publish folder contains .env (1 page: .env). Fix: Remove .env from the publish folder.
2. An HTTPS page loads an HTTP resource (1 page: index.html). Fix: Use HTTPS for the resource URL.
3. A public page has noindex (3 pages: en/index.html, index.html, rates.html). Fix: Remove noindex from the shared head.
4. A booking, contact or purchase link is broken (1 page: index.html). Fix: Point the link or form to an existing public page.
5. Address details do not match (4 pages: booking.html, en/index.html, index.html, rates.html). Fix: Use the same details in page text, translations and JSON-LD.
6. Price details do not match (3 pages: booking.html, en/index.html, index.html). Fix: Use the same details in page text, translations and JSON-LD.
7. The initial HTML has no price (1 page: rates.html). Fix: Add the price to the page text or JSON-LD.
```

You can also inspect the 11 built-in business workflows or initialize the 5-capsule workspace layout locally:

```sh
npx @flapbase/cli business list
npx @flapbase/cli init ./my-app
```

## Try in 60 Seconds (MCP)

Connect your AI agent directly over MCP and launch a working business app to Flapbase Cloud for free, or run everything locally with zero external dependencies.

| Endpoint Role | URL | Auth |
| :--- | :--- | :--- |
| **Workspace (Main)** | `https://mcp.flapbase.com/mcp` | OAuth required |
| **Public Read-Only** | `https://mcp.flapbase.com/public/mcp` | None |
| **Join / Onboarding** | `https://mcp.flapbase.com/join/mcp` | None |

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
Build a paid online consultation & booking app with CRM and publish to Flapbase Cloud
```

> Workspace authorization uses OAuth. Agents prepare drafts, offers, and reply candidates while owners confirm live publication and customer replies in Cloud ([Execution & approvals](AGENTS.md#safety-and-approvals) · [Connection guide](skills/flapbase-platform/flapbase-connect-mcp/SKILL.md)).

## Workspace Architecture

A Flapbase project starts from a barebone starter and keeps **declarative definitions** strictly separated from **optional custom code** and **public site vs. authenticated app boundaries**:

```text
my-app/
├── flapbase/                   # Declarative SSOT root (Git-tracked)
│   ├── .gitignore              # Auto-ignores .local/, .dist/, .cache/
│   ├── workspace.json          # Workspace metadata
│   ├── theme.json              # Shared design tokens (App + Public Site)
│   ├── settings.json           # Navigation, layout, and notification settings
│   ├── rules.json              # Level 0 deterministic guardrails
│   ├── surfaces/               # Declarative UI surfaces (VDB-backed)
│   ├── rules/                  # Business rules & approval gates
│   ├── workflows/              # Deterministic workflows
│   ├── seeds/                  # Initial seed data
│   └── specs/                  # Design & specification documents
├── src/                        # Fixed Extension Points (added only when needed)
│   ├── pages/<route>/          # Public site pages (no auth, SSG/SSR: route.json + page.ts)
│   ├── app/<route>/            # Authenticated app routes (RBAC shell: route.json + page.ts)
│   ├── modules/<publisher>/    # Publisher-isolated feature modules (e.g. com.flapbase/)
│   └── connectors/<publisher>/ # Publisher-isolated external adapters
├── AGENTS.md                   # AI agent operating guide
└── .mcp.json                   # Local stdio MCP server configuration
```

## Marketplace Registry (`com.flapbase.*`)

Packs, public site templates, themes, feature modules, and connectors are distributed from a decoupled registry using **Reverse-Domain publisher namespaces** (`com.flapbase.*` for official items). Installed code extensions are automatically isolated under `src/modules/<publisher>/` and `src/connectors/<publisher>/` so publishers never collide.

```sh
# 1. List available items (local or remote HTTPS registry)
flap registry list

# 2. Install packs, themes, features, connectors, or site templates (--dry-run supported)
flap add com.flapbase.pack.crm com.flapbase.theme.warm-clinic com.flapbase.template.landing-site

# Install from a remote registry URL
flap add com.flapbase.pack.booking --registry <remote-registry-url>

# 3. Start local live preview (/ = App, /_dev = Studio, /home & /pricing = Public Site)
flap dev

# 4. Run deterministic rule checks
flap rules check

# 5. Build portable outputs into flapbase/.dist/
#    cloudflare : Workers + Hyperdrive + R2
#    node       : Node.js + Dockerfile
#    site       : Static HTML + flap-static-site-files/v1 manifest
#    all        : Emit all targets together
flap build --target all
```

## Live Business Blueprints

Flapbase ships vertically integrated Business Blueprints covering the core 80% of digital businesses (Public Site, Commerce, Booking, Courses, Community, CRM, Support) on a shared customer & billing kernel.

| Pattern | What's Included | Live Demo | 1-Click Remix |
| :--- | :--- | :--- | :--- |
| **Paid Courses & Member AI** (`member-ai-course`) | Sales LP, checkout, lesson unlock, AI tutor grounded in course materials | [Open Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=member-resources) |
| **Booking & Scheduling** (`booking-service`) | Slot availability, double-booking exclusion, reminders, CRM intake | [Open Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=case-registry) |
| **Digital Product Sales** (`digital-product-sales`) | Checkout, instant entitlement & file delivery, customer portal | [Open Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=member-resources) |
| **Physical Inventory & Orders** | Multi-item allocation, shipment retry, cancellation restock | [Open Demo](https://app.flapbase.com) | [Open Cloud](https://app.flapbase.com) |
| **CRM & Case / Intake Portal** (`customer-sales`) | Public intake form, case pipeline, quotes, deliverables, client portal | [Open Demo](https://app.flapbase.com) | [Remix Template](https://app.flapbase.com/new?template=case-registry-with-portal) |
| **Community & Support** (`customer-support`) | Member threads, official replies, moderation, CRM linkage | [Open Demo](https://app.flapbase.com) | [Open Cloud](https://app.flapbase.com) |

<details>
<summary>All 11 registered workflow keys & local CLI inspection (Node.js 22+)</summary>

```sh
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

`member-ai-course` · `standard-service` · `free-resource` · `recruitment` · `digital-product-sales` · `organization-training` · `paid-membership` · `booking-service` · `event-registration` · `customer-sales` · `customer-support`

See [All 11 workflows and MCP commands](packages/business-workflows/README.md).

</details>

## Why Flapbase (vs. UI-Only AI Builders)

| Capability | UI-Only AI Builders | Flapbase (OSS + Cloud) |
| :--- | :--- | :--- |
| **Public Site & App Boundary** | Single entangled SPA bundle | Strict `src/pages/` (SSG/SSR, public) vs. `src/app/` (RBAC app shell) |
| **Checkout, Booking & RLS** | DIY wiring or fragile boilerplate | Pre-built deterministic core (exclusion locks, billing, RLS) |
| **Extensible Data Model** | Ad-hoc schema drift | **FlapVDB** (type-safe extensible attributes without core drift) |
| **External Integrations** | Raw API calls in UI/handlers | Publisher-isolated `src/connectors/<publisher>/` + idempotent Outbox |
| **Compliance & Pre-publish QA** | Manual | Region-aware legal slots (`legal-jp` / `legal-eu`) + [`site-check`](docs/site-check.md) |
| **Ownership & Portability** | Platform lock-in | **Apache-2.0** definitions, portable Workers / Node / Static Site builds |

## Self-Host & Zero Lock-in

Everything you build on Flapbase is backed by portable `flapbase/` definitions and open TypeScript contracts. Adopt one building block or the full stack with zero rewrites.

| Entry Point | Best For | Upgrade Path |
| :--- | :--- | :--- |
| **`flap` CLI** (`@flapbase/cli`) | Workspace init, registry install, local preview (`flap dev`), portable builds (`flap build`) | Local → Workers / Node / Cloud |
| **`@flapbase/site-check`** | 1-command SEO, structured data & LLMO check ([Guide](docs/site-check.md)) | Static site & hosting |
| **`@flapbase/vdb` (FlapVDB)** | Type-safe extensible business DB layer + RLS in existing apps | Admin UI & Workflow automation |
| **`@flapbase/blueprints` + MCP** | Rapid AI-assisted business launch (Checkout, Booking, Courses, CRM) | Self-host or Flapbase Cloud |

### Local Starter (Node.js 22+)

```sh
git clone https://github.com/Flapbase/flapbase.git
cd flapbase
node examples/cloud-starter/run.mjs
```

1. Open [http://127.0.0.1:5264/](http://127.0.0.1:5264/) and customize [site.base.json](examples/cloud-starter/site.base.json).
2. Follow the [Starter walkthrough](examples/cloud-starter/README.md) or [Self-host PostgreSQL setup](packages/self-host/README.md).

### Verification

```sh
pnpm test
pnpm check:release
```

[Architecture](docs/architecture.md) · [Supplemental Agent Guides](docs/skills.md) · [Security reports](SECURITY.md)

### Cloud vs. Self-Host

| Surface | Best For | Availability |
| :--- | :--- | :--- |
| **Flapbase OSS** *(this repo)* | Full code ownership, portable `flapbase/` definitions, Workers / Node / PostgreSQL self-hosting | **Apache-2.0** ([Self-host setup](packages/self-host/README.md)) |
| **Flapbase Cloud (Free)** | Instant prototyping, hosted MCP, and live sharing | Free tier ([Open Cloud](https://app.flapbase.com)) |
| **Flapbase Cloud (Paid)** | Production billing, custom domains, team & partner workflows | Paid plans ([flapbase.com](https://flapbase.com)) |

Apache-2.0. [License](LICENSE) · [Notices](NOTICE)

## 日本語

### Flapbase とは

Flapbase は、**宣言的な定義（`flapbase/`）から業務アプリと公開サイトを構築・運用できるオープンソース基盤（Apache-2.0）** です。AI エージェント（MCP）連携にも手動開発にも対応し、Cloud でも自分の環境（Cloudflare Workers / Node.js / PostgreSQL / 静的サイト）でもロックインなく運用できます。

### ディレクトリ構成と設計の特徴

- **宣言 SSOT の一元化 (`flapbase/`)**: 画面（`surfaces/`）・業務ルール（`rules/`）・ワークフロー（`workflows/`）・初期データ（`seeds/`）・テーマ（`theme.json`）・設定（`settings.json`）を `flapbase/` に集約（実行時生成物は `.local/`・`.dist/`・`.cache/` へ分離し Git 除外）。
- **公開サイトと認証アプリの明確な分離**: `src/pages/<route>/`（認証不要・SSG/SSR 対応の公開サイト）と `src/app/<route>/`（認証・RBAC 配下の業務アプリ）をフォルダ単位で分離し、軽量な `route.json` ＋ 標準 TypeScript の `page.ts` だけで安全にカスタム実装できます。
- **リバースドメイン名前空間によるレジストリ配布 (`com.flapbase.*`)**: Pack・公開サイトテンプレート・Theme・Feature・Connector を CLI から分離した `registry/`（ローカル／リモート HTTPS 両対応）で配布し、拡張コードは `src/modules/<publisher>/`・`src/connectors/<publisher>/` へ発行者単位で隔離配置します。

### クイックスタート（インストール直後の 1 コマンド）

```sh
# 公開前のサイト・HTML・フォルダを 1 コマンドで点検
npx @flapbase/cli check ./examples/travel-broken --lang ja
```

期待する出力例：

```text
公開前に直すべき問題が 7 件
1. 公開用フォルダに .env が混ざっています（1ページ: .env）。直す所: .env を公開用フォルダから外します。
2. HTTPS のページが HTTP の資源を読んでいます（1ページ: index.html）。直す所: 資源の URL を HTTPS に直します。
3. 公開するページに noindex が指定されています（3ページ: en/index.html、index.html、rates.html）。直す所: 共通の head にある noindex を外します。
```

続けて 11 種類の事業ワークフロー確認や 5 カプセル構成の初期化も行えます。

```sh
npx @flapbase/cli business list
npx @flapbase/cli init ./my-app
```

### MCP 1 行接続（Cloud で 60 秒試用）

![Flapbase 60秒ビジネス立ち上げデモ](docs/assets/flapbase-demo-ja.gif)

```sh
# Claude Code の場合
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp

# Codex の場合
codex mcp add flapbase --url https://mcp.flapbase.com/mcp
```

- セルフホスト手順: [packages/self-host/README.md](packages/self-host/README.md)
- Flapbase Cloud: [flapbase.com](https://flapbase.com) · [app.flapbase.com](https://app.flapbase.com)
