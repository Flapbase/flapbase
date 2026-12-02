# Flapbase — Platform to Launch and Grow Your Business

**Flapbase is a platform for launching, acquiring customers, running daily operations, and continuously growing a business in one workspace.**

This repository provides the open core of Flapbase: standard business data schemas, portable workflows, CLI/SDK tools, MCP integration, and standard business playbooks.

[日本語](#日本語) · [Architecture & Roles](#open-core-oss-and-cloud) · [Agent & MCP Quickstart](#agent-quickstart)

The latest tagged OSS preview is [v0.3.0-preview.1](https://github.com/Flapbase/flapbase/tree/v0.3.0-preview.1). For that version, follow the [self-host guide at the tag](https://github.com/Flapbase/flapbase/blob/v0.3.0-preview.1/packages/self-host/README.md). The Cloud starter and the workflow catalog below use the current `main` branch.

## What Flapbase Does (4 Business Phases)

Flapbase integrates the four phases required to launch and grow a business, with AI workflows and MCP serving as the automation engine behind them:

| Phase | What you do |
| --- | --- |
| **1. Launch** | Define business goals and principles, and build your site and promotional assets |
| **2. Acquire & Convert** | Optimize search/AI visibility, run forms and consultation funnels, and accept signups or orders |
| **3. Operate** | Run deliverable-based workflows, handle customer inquiries and cases, handoffs, and monthly close |
| **4. Grow** | Track business metrics (Business Map), run daily reflection cycles, and execute improvements |

| What you can launch | What you can run |
| --- | --- |
| Free resource or digital product | Accept signups, deliver downloads, and handle order questions |
| Online course | Prepare lessons, give members access, and review unanswered questions |
| Booking service | Publish availability, take bookings, and track outcomes |
| Paid membership | Publish an offer and manage member access, renewals, and cancellations |

## Open Core: OSS and Cloud

Flapbase separates open portability from managed execution:

- **Flapbase OSS (this repository):** The open business OS specification and core — portable data schemas, `.base` workflow definitions, CLI/SDK tools, MCP protocol integration, and standard business playbooks (`skills/`). Ensures zero lock-in and full portability.
- **Flapbase Cloud ([flapbase.com](https://flapbase.com)):** The managed execution and growth environment for non-engineers and teams — hosting, custom domains, Flap ID auth, payments, visual Site/Design UI, external channel integrations, managed AI/verification, and Business Map.

## Try it with a free download

`Preview the landing page → Prepare the offer with your agent → Review and publish → Take signups with Flap ID → Deliver the file and handle inquiries`

1. With Node.js 22 or later, clone `main` and start the preview.

   ```sh
   git clone --branch main https://github.com/Flapbase/flapbase.git
   cd flapbase
   node examples/cloud-starter/run.mjs
   ```

2. Open [the local preview](http://127.0.0.1:5264/) and edit the title and description in [site.base.json](examples/cloud-starter/site.base.json).
3. Connect your agent to Flapbase Cloud over MCP. It can prepare a free offer from your file. Review and publish it in Cloud, then set `productId` in the starter to enable signups. [MCP setup](#agent-quickstart) · [Starter walkthrough](examples/cloud-starter/README.md)
4. Check signups in Orders. When a customer asks about their order, your agent can find the inquiry through MCP and save a reply draft for you to review.

## Start another business

List the available workflows and inspect the one you want to use.

```sh
node bin/flap.js business list
node bin/flap.js business inspect booking-service
```

The list is returned as JSON and includes these business keys.

```text
member-ai-course
standard-service
free-resource
recruitment
digital-product-sales
organization-training
paid-membership
booking-service
event-registration
customer-sales
customer-support
```

<details>
<summary>Command to print only the business keys</summary>

```sh
node bin/flap.js business list | node -pe 'JSON.parse(require("node:fs").readFileSync(0)).map(b => b.businessKey).join("\n")'
```

</details>

The `.base` catalog records the workflow, the inputs and the operations an agent can call. The connected agent can look up the catalog with `app_template_get` and execute a registered step with `business_workflow_step_run`. Publishing and customer-facing actions follow the project's permissions and approvals. [All 11 workflows and MCP commands](packages/business-workflows/README.md)

## Agent quickstart

Connect external AI agents (Claude Code, Cursor, ChatGPT) to Flapbase over MCP. Standard business playbooks are being integrated directly into MCP (Prompts & Resources) alongside operational tools, while `skills/` remains as the portable playbook module.

Use the [agent guide](AGENTS.md) to map an owner's request to one of the 11 workflows and find the exact CLI and MCP inputs. On the managed path, reuse Flap ID sign-in, download delivery, order tracking, and the operator's order view while customizing the frontend.

<details>
<summary>MCP setup for Claude Code and Cursor</summary>

For Claude Code, register the remote server and open `/mcp` to connect.

```sh
claude mcp add --transport http flapbase https://mcp.flapbase.com/mcp
```

For Cursor, merge this entry into `.cursor/mcp.json` and connect from MCP settings.

```json
{
  "mcpServers": {
    "flapbase": {
      "url": "https://mcp.flapbase.com/mcp"
    }
  }
}
```

The owner signs in and selects a workspace. These snippets register the endpoint. Workspace authorization requires an OAuth client that supports HTTPS Client ID Metadata Documents. For a client without that support, use a supported OAuth connection or prepare the inputs locally with `business prepare`. [Flapbase connection requirements](skills/flapbase-connect-mcp/SKILL.md) · [Claude Code setup](https://code.claude.com/docs/en/mcp) · [Cursor setup](https://cursor.com/docs/mcp)

</details>

### Safety and approvals

The agent uses the workspace and Project permissions granted by the owner. It can prepare offers and save reply drafts through the available actions. For these workflows, the owner reviews and confirms publication and customer replies in Cloud. [Execution and approval details](AGENTS.md#safety-and-approvals)

## Where it runs

- **With your own frontend.** Use the OSS starter or your own code, and connect the operational backend to Flapbase Cloud.
- **In Flapbase Cloud.** Build and operate from the hosted interface and connect your agent over MCP. [Flapbase Cloud](https://flapbase.com)
- **On your own host.** Run the documented local workflows with PostgreSQL. [Self-host setup and scope](packages/self-host/README.md)

## Before publishing

Use the bundled site check to review how search engines and AI read your pages and to spot common publishing problems. [Site check guide](docs/site-check.md)

## Repository modules & playbooks

- `packages/` — Core schemas, 11 standard business workflows, site-check, and self-host runtime
- `examples/` — Cloud starter and site fixtures
- `skills/` — Standard business playbooks (being consolidated into MCP Prompts & Resources; see [Playbooks documentation](docs/skills.md))

```sh
pnpm test
pnpm check:release
```

[Architecture](docs/architecture.md) · [Examples](examples/README.md) · [Business Playbooks](docs/skills.md)

Send feedback through the app or an agent connected over MCP. Issues and pull requests are closed. [Security reports](SECURITY.md)

Apache-2.0. [License](LICENSE) · [Notices](NOTICE)

---

## 日本語

**Flapbase — ビジネスを立ち上げて成長させるプラットフォーム**

Flapbase は、事業の立ち上げ（制作・発信）から、集客・成約・日々の運営・数字の振り返りまでをひとつに統合し、ビジネスを継続的に成長させるプラットフォームです。

このリポジトリでは、ロックインされない事業OSのコア仕様・ツール・11事業の標準ワークフロー・MCP連携・標準業務プレイブックを公開しています。

OSS の最新タグはプレビュー版 [v0.3.0-preview.1](https://github.com/Flapbase/flapbase/tree/v0.3.0-preview.1) です。この版を使う場合は、[タグに対応するセルフホスト手順](https://github.com/Flapbase/flapbase/blob/v0.3.0-preview.1/packages/self-host/README.md)を参照してください。以下の Cloud スターターとワークフロー一覧は、開発ブランチ `main` の内容です。

### 4つの事業フェーズと OSS / Cloud の役割

1. **立ち上げる（Launch）：** 事業の軸・目標の定義、発信サイトや案内物の構築
2. **集客・成約する（Acquire & Convert）：** 外部からの見え方最適化、フォーム・相談導線、申込・購入受付
3. **回す・仕組み化する（Operate）：** 成果物ベースのワークフロー、顧客・案件対応、引き継ぎ、月次確認
4. **振り返り・伸ばす（Grow）：** 事業数値（Business Map）の把握、振り返りと改善サイクルの実行

- **Flapbase OSS：** データ構造・ワークフロー定義・CLI/SDK・MCP接続プロトコル・標準業務プレイブック（ロックインされない信頼の土台）
- **Flapbase Cloud：** ホスティング・認証・決済・チャネル連携・マネージドAI・承認UIを備えた実行・成長環境（[flapbase.com](https://flapbase.com)）

### 無料資料で始める

`告知ページをプレビュー → AIが出品を準備 → 人が確認して公開 → Flap IDで申込 → 本人受取・問い合わせ対応`

Node.js 22以上で `main` を取得し、プレビューを起動します。

```sh
git clone --branch main https://github.com/Flapbase/flapbase.git
cd flapbase
node examples/cloud-starter/run.mjs
```

[ローカルプレビュー](http://127.0.0.1:5264/)を開き、[site.base.json](examples/cloud-starter/site.base.json)で告知を編集します。AIエージェントをMCPでCloudにつなぐと、登録した資料をもとに無料商品の準備を任せられます。確認して公開した商品のIDを `productId` に設定すると、告知ページから申込へ進めます。 [MCP接続](#agent-quickstart) · [設定と公開の手順](examples/cloud-starter/README.md)

運営者はCloudの「注文」で申込を確認できます。問い合わせが入ったら、AIが該当する注文を照会し、返信案を保存します。返信は運営者が確認します。

### 持ち込みAIを MCP でつなぐ

依頼に合う事業キーと操作を選び、オーナーがOAuthで許可したWorkspaceとProjectで作業します。業務プレイブックは順次 MCP（Prompts / Resources）へ統合されており、無料資料の出品準備や問い合わせの返信案をAIに任せ、公開と返信確定はオーナーがCloudで行います。 [事業の選び方と実行手順](AGENTS.md) · [MCPの設定例](#agent-quickstart)
