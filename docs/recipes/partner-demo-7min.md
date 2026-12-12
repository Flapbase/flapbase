# 7-Minute Partner Demo Script

A reproducible 7-minute walkthrough demonstrating how Flapbase builds, operates, analyzes, safely modifies, and clones a business application for another company.

| Minute | Step | What to Show |
| :--- | :--- | :--- |
| **1 min** | Structured Business Model | Run `flap inspect` across `construction-management`, `purchase-approval`, and `membership-service` to show domain primitives and 14 standard UI patterns. |
| **2–3 min** | Customer Portal + Internal Ops + Custom Connector | Run `flap dependencies` on `rule:construction:quote-manager-approval` to show how customer portals, internal inboxes, workflows, and ERP connectors share one graph. |
| **4 min** | AI Operational Analysis | Run `flap metrics` on `examples/purchase-approval` to surface stalled approvals (`>= 24h`) and a concrete rule recommendation. |
| **5 min** | Rule Change & Impact Analysis | Run `flap impact` for the ¥300,000 department manager approval rule: affected rules (1), surfaces (3), workflows (2), in-flight cases (6), newly gated cases (4), migration (not required), scenarios (5/5 passed), admin confirmation (required). |
| **6 min** | Executable Business Scenarios | Run `flap scenario test` and `flap validate` across all 3 examples (happy path, RBAC violation, double-submit idempotency, retry, cancellation). |
| **7 min** | Company B Clone & Customization | Run `flap clone` to create Company B's overlay (¥500,000 threshold + custom branding), run `flap diff`, and verify all scenarios pass. |
