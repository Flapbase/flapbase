# Construction & Site Operations (建設・施工管理)

Multi-party construction project, quote approval, subcontractor schedule, and site cost management built on Flapbase.

## Covered Domain Primitives
Subject (clients, subcontractors, site managers), Relation (contracts, assignments), Resource (materials, equipment), Work (projects, site tasks), Transaction (quotes, costs), Time (milestones, schedules), Information (site reports), Decision (manager approval), Measurement (process KPIs).

## Verify Locally
```bash
flap inspect --dir examples/construction-management
flap impact --dir examples/construction-management --rule rule:construction:quote-manager-approval --field amount --op gte --value 300000
flap scenario test --dir examples/construction-management
flap validate --dir examples/construction-management
```
