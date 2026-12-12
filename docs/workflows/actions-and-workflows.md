# Deterministic Actions & Workflows

Every state change in Flapbase executes through an explicit **Action** governed by MECE business rules (`invariant`, `routing`, `derivation`, `authority`, `guidance`) and composable **Workflows**.

## Safety Properties

1. **RBAC Authority Gates**: Unauthorized roles (e.g., a requester attempting self-approval) are rejected deterministically with explicit error codes (`RBAC_SELF_APPROVAL_FORBIDDEN`).
2. **Idempotency Keys**: Re-submitting an Action with the same `idempotencyKey` executes exactly once.
3. **Human-in-the-Loop Approvals**: High-impact transitions (such as quotes `>= ¥300,000`) pause external customer notifications and route to `pending_approval` with an assigned approver role (`department_manager`).
4. **Audit Trail**: Every Action, rule evaluation, and workflow step emits structured events consumed by process metrics.
