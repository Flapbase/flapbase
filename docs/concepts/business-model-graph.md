# Business Model Graph & 10 Universal Domain Primitives

Flapbase models any business application as a structured, machine-readable graph inside `flapbase/`. Instead of scattering business intent across ad-hoc tables, controllers, UI components, and tribal knowledge, every industry pack and company app composes reusable primitives across **10 universal domain categories**:

| Category | Japanese | Canonical Examples |
| :--- | :--- | :--- |
| **Subject** | 主体 | Person, company, organization, department, owner, member, subcontractor |
| **Relation** | 関係 | Membership, contract, partnership, assignment, ownership |
| **Resource** | 資源 | Product, equipment, facility, inventory, vehicle, room, material |
| **Work** | 業務 | Project, case, request, application, task, site work |
| **Transaction** | 取引 | Quote, order, purchase order, delivery, invoice, payment, cost |
| **Time** | 時間 | Schedule, booking, deadline, period, shift, lesson slot |
| **Information** | 情報 | Document, file, record, knowledge, report, photo |
| **Entitlement** | 権利 | Access right, contract term, qualification, membership tier, license |
| **Decision** | 判断 | Approval, rejection, review, evaluation, audit |
| **Measurement** | 計測 | Metric, KPI, target, actual, event, telemetry |

## Design Evaluation Criterion

When supporting a new industry (construction management, procurement, membership schools, logistics, clinics), the design metric is **how many existing primitives, UI patterns, rules, and workflows can be reused without rewriting core infrastructure**.

Inspect domain coverage of any workspace with:

```sh
flap inspect --dir examples/construction-management
```
