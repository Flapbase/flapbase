# Change Impact Analysis & Governance

Before modifying a business rule, approval threshold, or workflow, both engineers and non-technical stakeholders need to know **what breaks, what shifts, and which in-flight cases are affected**.

## Commands

```sh
flap inspect --dir examples/purchase-approval
flap dependencies rule:purchase:manager-approval --dir examples/purchase-approval
flap impact --dir examples/purchase-approval \
  --rule rule:purchase:manager-approval \
  --field amount --op gte --value 300000
flap simulate --workspace --dir examples/purchase-approval \
  --rule rule:purchase:manager-approval \
  --field amount --op gte --value 300000
flap validate --dir examples/purchase-approval
```

## Example Impact Output

```text
【30万円以上の購買見積に部長承認を必須化】
- 変更対象の業務ルール: 1件
- 影響する画面: 3件
- 影響するワークフロー: 2件
- 進行中の案件: 6件
- 新たに承認が必要になる案件: 4件
- データ移行: 不要
- 自動シナリオテスト: 5/5件成功
- 管理者の確認: 必要
```

The same analysis is exposed to AI agents via the `workspace_inspect`, `workspace_dependencies`, and `workspace_impact` MCP tools.
