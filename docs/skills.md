# Supplemental Agent Guides

`skills/` contains optional Agent instructions for Flapbase-specific setup, construction, and Cloud operations. It is not a separate business execution layer. The executable contracts are Agent, Workflow, Action, and Tool; use the MCP catalog and registered operations to determine what can actually run.

The guides are grouped by purpose:

- [Platform setup and construction](../skills/flapbase-platform/README.md)
- [Cloud business operations](../skills/flapbase-operations/README.md)

Install these guides only if the Agent client uses the Skills format:

```sh
npx skills add Flapbase/flapbase
```

General-purpose guides that do not depend on Flapbase were removed from the active directory and retained in [`archive/general-agent-guides`](archive/general-agent-guides/README.md) for possible future productization.

## 日本語

`skills/` には、Flapbase固有の接続・構築・Cloud運営を補助するAgent向け指示書があります。独立した業務実行層ではありません。実行できる業務の正本は Agent／Workflow／Action／Tool にあり、実行可否はMCPカタログと登録済み操作で確認します。

- [Flapbaseへの接続・構築](../skills/flapbase-platform/README.md)
- [Cloud上の事業運営](../skills/flapbase-operations/README.md)

Skills形式に対応したAgentで補助ガイドを読み込む場合だけ、次を使います。

```sh
npx skills add Flapbase/flapbase
```

Flapbaseに依存しない一般ガイドは、現行の利用対象から外し、将来の製品化候補として[アーカイブ](archive/general-agent-guides/README.md)に保全しました。
