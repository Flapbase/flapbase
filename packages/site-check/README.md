# @flapbase/site-check

基本11項目・構造化データ・AI からの読まれ方（LLMO）・公開事故（`.env` / HTTP 資源混入）を、外部パッケージへの依存なしで点検します。Node.js 22 以上で動きます。

## 60秒で試す（インストール直後の 1 コマンド）

```sh
npm install @flapbase/site-check && node --input-type=module -e "import { check, formatReport } from '@flapbase/site-check'; console.log(formatReport(await check('./site')))"
```

期待する出力例：

```text
公開前に直すべき問題が 7 件
1. 公開用フォルダに .env が混ざっています（1ページ: .env）。直す所: .env を公開用フォルダから外します。
2. HTTPS のページが HTTP の資源を読んでいます（1ページ: index.html）。直す所: 資源の URL を HTTPS に直します。
3. 公開するページに noindex が指定されています（3ページ: en/index.html、index.html、rates.html）。直す所: 共通の head にある noindex を外します。
```

CLI から直接実行したい場合は `@flapbase/cli` の `flap check`（例: `npx @flapbase/cli check https://example.com --json`）も利用できます。

## JavaScript / TypeScript API

```js
import { check, inspectChecks, formatReport } from '@flapbase/site-check'
const report = await check('./site/index.html')
console.log(formatReport(report))
const checks = inspectChecks('<!doctype html><html lang="ja"></html>', 'https://example.com/')
```

`check` は公開 URL、HTML ファイル、フォルダを読みます。`inspectChecks` と `buildReport` は通信・保存をしない関数です。公開 URL は確認した公開 IP に接続を固定します。HTML は 1 MiB、robots.txt は 64 KiB、サイトマップは 256 KiB、転送は3回までです。フォルダは HTML 100ファイル・合計8 MiB・深さ8までです。

Apache-2.0。由来と著作権は NOTICE に記載しています。
