# Executable Business Scenarios

AI-assisted changes are only safe when business behavior is verified automatically. Flapbase defines business scenarios in declarative YAML or JSON under `flapbase/scenarios/`.

## Supported Scenario Categories

- `happy_path` — Expected business transitions and approvals
- `exception` — Invariant violations (e.g., booking with 0 remaining credits)
- `rbac_violation` — Unauthorized role actions (e.g., requester attempting self-approval)
- `idempotency` — Repeated submission with the same `idempotencyKey` executes once
- `cancellation` — Clean cancellation with suppressed external notifications
- `retry` — Recovery after transient integration failures
- `rule_change` — Simulating rule overrides against in-flight records

## Example Scenario (`flapbase/scenarios/purchase-scenarios.yaml`)

```yaml
- scenario: 30万円以上の購買申請は部長承認待ちになり外部通知を送らない
  category: happy_path
  given:
    entity: procurement:purchase_requests
    amount: 500000
    status: draft
  when:
    action: submit_quote
    actorRole: requester
  then:
    status: pending_approval
    approver: department_manager
    customer_notification: false
```

Run all scenarios via CLI (`flap scenario test`) or MCP (`workspace_scenario_test`).
