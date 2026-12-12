# Purchase & Approval Management (購買・稟議管理)

Enterprise purchase request, conditional threshold approval (¥300,000+ department manager gate), RBAC enforcement, audit trail, and impact-analyzed rule changes.

## Verify Locally
```bash
flap inspect --dir examples/purchase-approval
flap metrics --dir examples/purchase-approval
flap impact --dir examples/purchase-approval --rule rule:purchase:manager-approval --field amount --op gte --value 300000
flap scenario test --dir examples/purchase-approval
```
