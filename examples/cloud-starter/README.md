# Cloud Starter — Public Intake & Portal Starter

Build a local public landing and intake page with zero API keys or secrets in the frontend, and connect submissions, fulfillment, and operational tracking to Flapbase.

> For full internal + external business application examples (including rules, workflows, impact analysis, and executable scenarios), also see:
> - [Construction & Site Operations](../construction-management/overview.md)
> - [Purchase & Approval Management](../purchase-approval/overview.md)
> - [Membership & School Operations](../membership-service/overview.md)

## Local Preview (Node.js 22+)

Run from the repository root:

```sh
node examples/cloud-starter/run.mjs
```

Open [http://127.0.0.1:5264/](http://127.0.0.1:5264/) and edit `title` and `description` in [site.base.json](site.base.json).

## Build Static Output

```sh
mkdir -p dist
node examples/cloud-starter/run.mjs build dist/index.html
```

Deploy `dist/` to any static host while keeping intake, entitlements, and operational workflows in Flapbase Cloud or your self-hosted Flapbase instance.

## 日本語

公開用の案内・申込ページをローカルで構築し、受付・利用権付与・社内運用を Flapbase と連携させる最小スターターです。フロントエンドには API キーや認証情報を置きません。

```sh
node examples/cloud-starter/run.mjs
```

[http://127.0.0.1:5264/](http://127.0.0.1:5264/) を開いて [site.base.json](site.base.json) を編集し、`node examples/cloud-starter/run.mjs build dist/index.html` で静的 HTML を書き出せます。業務ルール・影響解析・シナリオテストを含む完全な業務アプリ構成は [購買・稟議管理](../purchase-approval/overview.md) や [建設・施工管理](../construction-management/overview.md) を参照してください。
