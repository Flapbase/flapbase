# Operational & Process Metrics

Continuous improvement requires measuring how the business actually runs after launch. Flapbase standardizes operational KPIs across Actions, Workflows, and AI runs (`flap metrics` / `workspace_metrics`):

- **Inquiry-to-First-Response Time** (avg & p90 minutes)
- **Quote-to-Order Lead Time** (avg & p90 hours)
- **Approval Queue Dwell Time** (avg, max, and stalled count above threshold)
- **Throughput by Owner** (total cases, completed cases, completion rate)
- **Cancellation & Rework Rate**
- **Automation Success Rate** & **AI Run Cost (USD)**
- **Pre/Post Change Comparison** (percentage reduction in approval dwell time before vs. after a rule change)

When bottlenecks are detected (for example, approvals stalled for over 24 hours), Flapbase surfaces the affected case IDs and proposes concrete conditional rule changes to test with `flap impact`.
