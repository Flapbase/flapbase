# Open Business Protocol (OBP) & World Filter Reference Implementation

Flapbase serves as an executable **World Filter** runtime and general-purpose reference implementation of the [Open Business Protocol (OBP)](https://openbusinessprotocol.org/).

- **OBP** provides the universal, technology-independent grammar for describing any business (`Being`, `Resource`, `Flow`, `Context`) and the **World Filter** pattern for projecting that grammar into domain-specific vocabularies.
- **Flapbase** turns those concepts into executable, verified, and composable business applications (VDB schemas, Actions, Business Rules, Workflows, 14 Standard UI Surfaces, Executable Scenarios, and Process Metrics).

## Layered Architecture (OBP to Application)

```mermaid
flowchart TD
    A["OBP<br/>Universal Business Grammar (Being / Resource / Flow / Context)"]
    B["Flapbase Core<br/>FlapVDB · Action · Workflow · Rule · Scenario"]
    C["Standard Business Blueprints<br/>Layer 1 (17 Core) & Layer 2 (15 Cross-Industry)"]
    D["Industry Blueprints<br/>Layer 3 (Construction, Recruiting, Education, Real Estate, etc.)"]
    E["Company Overlay<br/>Company-specific Fields, Thresholds, RBAC & Connectors"]
    F["Application<br/>Internal Ops · Customer/Partner Portals · AI Agents (MCP)"]

    A --> B --> C --> D --> E --> F
    C --> E
```

## OBP 4 Universal Elements & Role-in-Context

| OBP Element | Meaning | Concrete Examples |
| :--- | :--- | :--- |
| **Being** | Entities with agency and intent | Person, Organization, AI Agent |
| **Resource** | Assets owned, consumed, allocated, or transformed | Product, Money, Equipment, Information, Entitlement |
| **Flow** | State transitions and value exchanges over time | Sales, Manufacturing, Application, Approval, Delivery, Reservation |
| **Context** | Agreements, relationships, rules, periods, locations | Contract terms, Purpose, Policy, Period, Location |

**Role-in-Context Principle**: A `Customer` is never modeled as a rigid subtype of `Being`. The same `Organization` can simultaneously act as a customer, vendor, subcontractor, distributor, or partner. In Flapbase, `Customer` is a composition of `Being × Relationship × Role × Context`.

## 3-Layer Standard Blueprint Catalog (40 Reusable Concepts)

- **Layer 1 (17 Core Concepts)**: `Person`, `Organization`, `Agent`, `Role`, `Relationship`, `Membership`, `Asset`, `Product`, `Service`, `Document`, `Location`, `Period`, `Event`, `Agreement`, `Policy`, `Goal`, `Metric`.
- **Layer 2 (15 Cross-Industry Concepts)**: `Customer`, `Employee`, `Inquiry`, `Case`, `Project`, `Task`, `Approval`, `Quote`, `Order`, `Invoice`, `Payment`, `Reservation`, `Inventory`, `Entitlement`, `Subscription`.
- **Layer 3 (8 Industry Blueprints)**: `Construction`, `Recruiting`, `Education`, `Real Estate`, `Manufacturing`, `Logistics`, `Professional Services`, `SaaS`.

## 12-Component Executable Blueprint Bundles

A Flapbase Blueprint is not just a data table. Each Layer 2 Blueprint (such as `Reservation`, `Approval`, `Subscription`, `Entitlement`) bundles references to **12 separated, composable artifacts**:

`Schema` · `Relation` · `State` · `Action` · `Invariant` · `Policy` · `Workflow` · `Permission` · `Surface` · `Projection` · `Metric` · `Test`

## Machine-Readable Standard Blueprint Catalog v1 (`@flapbase/blueprints/v1`)

Beyond the 3-layer conceptual hierarchy, `@flapbase/blueprints/v1` ships a machine-readable catalog of **17 business domains**, **155 business concepts**, and **20 shared archetypes** mapped to OBP's 4 elements (`being`, `resource`, `flow`, `context`):

| Dimension | Count | Details |
| :--- | ---: | :--- |
| **Business Domains** | 17 | `01` Party & Relations through `17` Goals & Improvement |
| **Business Concepts** | 155 | `P0`: 49 (`implemented`: 19, `partial`: 23, `missing`: 7), `P1`: 93, `P2`: 13 |
| **Shared Archetypes** | 20 | `Party`, `Relationship`, `Resource`, `Role`, `Agreement`, `Obligation`, `Entitlement`, `Case`, `Work`, `Request`, `Decision`, `Transaction`, `LineItem`, `Movement`, `Allocation`, `Schedule`, `Document`, `Communication`, `Event`, `Measurement` |
| **New P0 Executable Specs** | 7 | `party_relation` (2), `assignment` (4), `agreement` (5), `obligation` (4), `invoice` (5), `receivable` (5), `payment_allocation` (2) — **27 Actions**, **11 Bridges**, **21 Scenarios** |
| **Existing P0 Adapters** | 42 | Compatibility adapters (`adapters.json` + `compat.js`) preserving legacy `case_actions` projections, `booking`/`listing` offer identity pins, and branded `WorkspaceProjectId` vs `BusinessProjectId` boundaries |

The pure action engine (`prepare` / `plan` / `validate` / `vdbInput` / `balance`) enforces bare lowercase UUIDs, `bigint` minor-unit currency strings, optimistic locking (`version`), strict state transition matrices, canonical-JSON idempotency receipts (`IDEMPOTENCY_CONFLICT`), immutable issued invoices with `CreditNote` adjustments, double-bound payment allocation checks, and PostgreSQL constraints in `packages/self-host/schema/092_business_blueprints-platform.sql`.

## Concept Composition & AI Requirement Decomposition

Rental cars, online expert consultations, and meeting rooms share the exact same `Reservation` + `Payment` + `Entitlement` backbone — differing only in domain-specific extensions (vehicle inspection, video meeting connector, smart-lock PIN).

AI agents and developers can inspect the 155-concept catalog, validate P0 action plans, and decompose natural-language requirements directly into reusable OBP Blueprints via CLI or MCP:

```sh
flap blueprint list --layer 2
flap blueprint list --catalog v1 --priority P0 --status missing
flap blueprint inspect payment_allocation
flap compose "法人向けに、月額制で専門家に相談できるサービスを作りたい。月3回まで相談でき、超過分は追加料金とする。"
```
