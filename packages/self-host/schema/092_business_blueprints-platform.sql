-- Standard Business Blueprints v1 (7 P0 Concepts + 11 Auxiliary Bridges + Idempotency Receipts & Outbox)
-- Aligns with @flapbase/blueprints/v1 (catalog.json / p0.json / bridges.json).
-- All monetary amounts are stored as bigint minor units (>= 0). All logical FKs are scoped by (workspace_id, project_id).

CREATE TABLE IF NOT EXISTS platform.bp_parties (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    party_id uuid NOT NULL DEFAULT gen_random_uuid(),
    source_kind text NOT NULL CHECK (source_kind IN ('contact', 'organization')),
    source_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (party_id),
    UNIQUE (workspace_id, project_id, party_id),
    UNIQUE (workspace_id, project_id, source_kind, source_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_business_projects (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    business_project_id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 200),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (business_project_id),
    UNIQUE (workspace_id, project_id, business_project_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_party_relations (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    party_relation_id uuid NOT NULL DEFAULT gen_random_uuid(),
    from_party_id uuid NOT NULL,
    to_party_id uuid NOT NULL,
    relation_kind text NOT NULL CHECK (length(btrim(relation_kind)) BETWEEN 1 AND 200),
    effective_from date NOT NULL,
    effective_until date,
    status text NOT NULL CHECK (status IN ('active', 'ended')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (party_relation_id),
    UNIQUE (workspace_id, project_id, party_relation_id),
    FOREIGN KEY (workspace_id, project_id, from_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, to_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    CHECK (from_party_id <> to_party_id),
    CHECK (effective_until IS NULL OR effective_from < effective_until),
    CHECK ((status = 'ended') = (effective_until IS NOT NULL AND status = 'ended') OR status = 'active')
);

CREATE INDEX IF NOT EXISTS bp_party_relations_scope_idx
    ON platform.bp_party_relations (workspace_id, project_id, from_party_id, to_party_id, relation_kind);

CREATE OR REPLACE FUNCTION platform.bp_enforce_party_relation_no_overlap()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM platform.bp_party_relations r
        WHERE r.workspace_id = NEW.workspace_id
          AND r.project_id = NEW.project_id
          AND r.from_party_id = NEW.from_party_id
          AND r.to_party_id = NEW.to_party_id
          AND r.relation_kind = NEW.relation_kind
          AND r.party_relation_id <> NEW.party_relation_id
          AND daterange(r.effective_from, r.effective_until, '[)') && daterange(NEW.effective_from, NEW.effective_until, '[)')
    ) THEN
        RAISE EXCEPTION 'OVERLAP' USING ERRCODE = '23P01';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bp_party_relations_no_overlap_guard ON platform.bp_party_relations;
CREATE TRIGGER bp_party_relations_no_overlap_guard
    BEFORE INSERT OR UPDATE ON platform.bp_party_relations
    FOR EACH ROW EXECUTE FUNCTION platform.bp_enforce_party_relation_no_overlap();

CREATE TABLE IF NOT EXISTS platform.bp_assignments (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    assignment_id uuid NOT NULL DEFAULT gen_random_uuid(),
    target_kind text NOT NULL CHECK (target_kind IN ('case', 'task', 'obligation')),
    target_id uuid NOT NULL,
    assignee_principal_id uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    role_key text NOT NULL CHECK (length(btrim(role_key)) BETWEEN 1 AND 200),
    due_at timestamptz,
    completed_at timestamptz,
    status text NOT NULL CHECK (status IN ('assigned', 'working', 'completed', 'cancelled')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (assignment_id),
    UNIQUE (workspace_id, project_id, assignment_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS bp_assignments_active_uidx
    ON platform.bp_assignments (workspace_id, project_id, target_kind, target_id, assignee_principal_id, role_key)
    WHERE status IN ('assigned', 'working');

CREATE TABLE IF NOT EXISTS platform.bp_agreements (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    agreement_id uuid NOT NULL DEFAULT gen_random_uuid(),
    quote_id uuid NOT NULL,
    quote_version integer NOT NULL CHECK (quote_version BETWEEN 1 AND 2147483647),
    case_id uuid NOT NULL,
    contact_id uuid NOT NULL,
    creditor_party_id uuid NOT NULL,
    debtor_party_id uuid NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    total_minor bigint NOT NULL CHECK (total_minor > 0),
    terms_digest text NOT NULL CHECK (terms_digest ~ '^[0-9a-f]{64}$'),
    effective_on date NOT NULL,
    expires_on date,
    status text NOT NULL CHECK (status IN ('draft', 'active', 'finished', 'terminated', 'cancelled')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_by uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (agreement_id),
    UNIQUE (workspace_id, project_id, agreement_id),
    FOREIGN KEY (workspace_id, project_id, creditor_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, debtor_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    CHECK (creditor_party_id <> debtor_party_id),
    CHECK (expires_on IS NULL OR effective_on < expires_on)
);

CREATE TABLE IF NOT EXISTS platform.bp_obligations (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    obligation_id uuid NOT NULL DEFAULT gen_random_uuid(),
    agreement_id uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('deliver', 'grant', 'perform', 'pay')),
    billable_minor bigint NOT NULL CHECK (billable_minor >= 0),
    due_on date NOT NULL,
    fulfilled_at timestamptz,
    status text NOT NULL CHECK (status IN ('planned', 'fulfilled', 'waived', 'cancelled')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (obligation_id),
    UNIQUE (workspace_id, project_id, obligation_id),
    FOREIGN KEY (workspace_id, project_id, agreement_id) REFERENCES platform.bp_agreements(workspace_id, project_id, agreement_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_entitlements (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    entitlement_id uuid NOT NULL DEFAULT gen_random_uuid(),
    obligation_id uuid NOT NULL,
    agreement_id uuid NOT NULL,
    beneficiary_party_id uuid NOT NULL,
    valid_from date NOT NULL,
    valid_until date,
    status text NOT NULL CHECK (status IN ('active', 'revoked', 'expired')),
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (entitlement_id),
    UNIQUE (workspace_id, project_id, entitlement_id),
    UNIQUE (workspace_id, project_id, obligation_id),
    FOREIGN KEY (workspace_id, project_id, obligation_id) REFERENCES platform.bp_obligations(workspace_id, project_id, obligation_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, agreement_id) REFERENCES platform.bp_agreements(workspace_id, project_id, agreement_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, beneficiary_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    CHECK (valid_until IS NULL OR valid_from < valid_until)
);

CREATE TABLE IF NOT EXISTS platform.bp_invoices (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    invoice_id uuid NOT NULL DEFAULT gen_random_uuid(),
    agreement_id uuid NOT NULL,
    debtor_party_id uuid NOT NULL,
    invoice_number text CHECK (invoice_number IS NULL OR length(btrim(invoice_number)) BETWEEN 1 AND 200),
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    total_minor bigint NOT NULL CHECK (total_minor > 0),
    lines_digest text NOT NULL CHECK (lines_digest ~ '^[0-9a-f]{64}$'),
    due_on date NOT NULL,
    issued_at timestamptz,
    status text NOT NULL CHECK (status IN ('draft', 'issued', 'partially_credited', 'credited', 'discarded')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_by uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (invoice_id),
    UNIQUE (workspace_id, project_id, invoice_id),
    FOREIGN KEY (workspace_id, project_id, agreement_id) REFERENCES platform.bp_agreements(workspace_id, project_id, agreement_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, debtor_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS bp_invoices_number_uidx
    ON platform.bp_invoices (workspace_id, project_id, invoice_number)
    WHERE invoice_number IS NOT NULL;

CREATE TABLE IF NOT EXISTS platform.bp_invoice_lines (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    invoice_line_id uuid NOT NULL DEFAULT gen_random_uuid(),
    invoice_id uuid NOT NULL,
    line_no integer NOT NULL CHECK (line_no BETWEEN 1 AND 2147483647),
    obligation_id uuid NOT NULL,
    entitlement_id uuid,
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    PRIMARY KEY (invoice_line_id),
    UNIQUE (workspace_id, project_id, invoice_line_id),
    UNIQUE (workspace_id, project_id, invoice_id, line_no),
    UNIQUE (workspace_id, project_id, invoice_id, obligation_id),
    FOREIGN KEY (workspace_id, project_id, invoice_id) REFERENCES platform.bp_invoices(workspace_id, project_id, invoice_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, obligation_id) REFERENCES platform.bp_obligations(workspace_id, project_id, obligation_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, entitlement_id) REFERENCES platform.bp_entitlements(workspace_id, project_id, entitlement_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_credit_notes (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    credit_note_id uuid NOT NULL DEFAULT gen_random_uuid(),
    invoice_id uuid NOT NULL,
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 200),
    issued_at timestamptz NOT NULL DEFAULT now(),
    issued_by uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    PRIMARY KEY (credit_note_id),
    UNIQUE (workspace_id, project_id, credit_note_id),
    FOREIGN KEY (workspace_id, project_id, invoice_id) REFERENCES platform.bp_invoices(workspace_id, project_id, invoice_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_credit_lines (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    credit_note_id uuid NOT NULL,
    invoice_line_id uuid NOT NULL,
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    PRIMARY KEY (workspace_id, project_id, credit_note_id, invoice_line_id),
    FOREIGN KEY (workspace_id, project_id, credit_note_id) REFERENCES platform.bp_credit_notes(workspace_id, project_id, credit_note_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, invoice_line_id) REFERENCES platform.bp_invoice_lines(workspace_id, project_id, invoice_line_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_payments (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    payment_id uuid NOT NULL DEFAULT gen_random_uuid(),
    provider text NOT NULL CHECK (length(btrim(provider)) BETWEEN 1 AND 200),
    external_payment_key text NOT NULL CHECK (length(btrim(external_payment_key)) BETWEEN 1 AND 200),
    debtor_party_id uuid NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    refunded_minor bigint NOT NULL DEFAULT 0 CHECK (refunded_minor >= 0 AND refunded_minor <= amount_minor),
    status text NOT NULL CHECK (status IN ('pending', 'confirmed', 'reversed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (payment_id),
    UNIQUE (workspace_id, project_id, payment_id),
    UNIQUE (workspace_id, project_id, provider, external_payment_key),
    FOREIGN KEY (workspace_id, project_id, debtor_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_receivables (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    receivable_id uuid NOT NULL DEFAULT gen_random_uuid(),
    invoice_id uuid NOT NULL,
    debtor_party_id uuid NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    original_minor bigint NOT NULL CHECK (original_minor > 0),
    credited_minor bigint NOT NULL DEFAULT 0 CHECK (credited_minor >= 0),
    allocated_minor bigint NOT NULL DEFAULT 0 CHECK (allocated_minor >= 0),
    outstanding_minor bigint NOT NULL CHECK (outstanding_minor >= 0),
    due_on date NOT NULL,
    status text NOT NULL CHECK (status IN ('open', 'partial', 'settled', 'credited')),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (receivable_id),
    UNIQUE (workspace_id, project_id, receivable_id),
    UNIQUE (workspace_id, project_id, invoice_id),
    FOREIGN KEY (workspace_id, project_id, invoice_id) REFERENCES platform.bp_invoices(workspace_id, project_id, invoice_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, debtor_party_id) REFERENCES platform.bp_parties(workspace_id, project_id, party_id) ON DELETE RESTRICT,
    CHECK (outstanding_minor = original_minor - credited_minor - allocated_minor)
);

CREATE TABLE IF NOT EXISTS platform.bp_payment_allocations (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    payment_allocation_id uuid NOT NULL DEFAULT gen_random_uuid(),
    payment_id uuid NOT NULL,
    receivable_id uuid NOT NULL,
    currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    status text NOT NULL CHECK (status IN ('applied', 'reversed')),
    reversed_at timestamptz,
    reverse_reason text CHECK (reverse_reason IS NULL OR length(btrim(reverse_reason)) BETWEEN 1 AND 200),
    version integer NOT NULL DEFAULT 1 CHECK (version BETWEEN 1 AND 2147483647),
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (payment_allocation_id),
    UNIQUE (workspace_id, project_id, payment_allocation_id),
    FOREIGN KEY (workspace_id, project_id, payment_id) REFERENCES platform.bp_payments(workspace_id, project_id, payment_id) ON DELETE RESTRICT,
    FOREIGN KEY (workspace_id, project_id, receivable_id) REFERENCES platform.bp_receivables(workspace_id, project_id, receivable_id) ON DELETE RESTRICT,
    CHECK ((status = 'reversed') = (reversed_at IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS platform.bp_offer_identities (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    offering_id uuid NOT NULL DEFAULT gen_random_uuid(),
    origin text NOT NULL CHECK (origin IN ('booking', 'listing')),
    source_id uuid NOT NULL,
    PRIMARY KEY (offering_id),
    UNIQUE (workspace_id, project_id, offering_id),
    UNIQUE (workspace_id, project_id, origin, source_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_offer_pins (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    offer_revision_id uuid NOT NULL DEFAULT gen_random_uuid(),
    offering_id uuid NOT NULL,
    source_version text NOT NULL CHECK (length(btrim(source_version)) BETWEEN 1 AND 200),
    snapshot_digest text NOT NULL CHECK (snapshot_digest ~ '^[0-9a-f]{64}$'),
    PRIMARY KEY (offer_revision_id),
    UNIQUE (workspace_id, project_id, offer_revision_id),
    UNIQUE (workspace_id, project_id, offering_id, source_version),
    FOREIGN KEY (workspace_id, project_id, offering_id) REFERENCES platform.bp_offer_identities(workspace_id, project_id, offering_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_case_action_links (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    action_id uuid NOT NULL,
    target_kind text NOT NULL CHECK (length(btrim(target_kind)) BETWEEN 1 AND 200),
    target_id uuid NOT NULL,
    target_version integer NOT NULL CHECK (target_version BETWEEN 1 AND 2147483647),
    purpose text NOT NULL CHECK (purpose IN ('approval', 'review', 'escalation', 'acceptance', 'other')),
    PRIMARY KEY (workspace_id, project_id, action_id, purpose),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_work_evidences (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    obligation_id uuid NOT NULL,
    evidence_id uuid NOT NULL,
    PRIMARY KEY (workspace_id, project_id, obligation_id, evidence_id),
    FOREIGN KEY (workspace_id, project_id, obligation_id) REFERENCES platform.bp_obligations(workspace_id, project_id, obligation_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_action_receipts (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    environment_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000000'::uuid,
    idempotency_key text NOT NULL CHECK (length(btrim(idempotency_key)) BETWEEN 1 AND 200),
    actor_principal_id uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    definition_version text NOT NULL DEFAULT 'v1' CHECK (length(btrim(definition_version)) BETWEEN 1 AND 120),
    canonical_command text NOT NULL,
    result_json jsonb NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, project_id, environment_id, idempotency_key),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_event_outbox (
    event_id uuid NOT NULL DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    environment_id uuid NOT NULL DEFAULT '00000000-0000-4000-8000-000000000000'::uuid,
    blueprint_id text NOT NULL DEFAULT 'unknown' CHECK (length(btrim(blueprint_id)) BETWEEN 1 AND 120),
    entity_id uuid NOT NULL,
    entity_version integer NOT NULL CHECK (entity_version BETWEEN 1 AND 2147483647),
    action_id text NOT NULL DEFAULT 'unknown' CHECK (length(btrim(action_id)) BETWEEN 1 AND 200),
    event_name text NOT NULL CHECK (length(btrim(event_name)) BETWEEN 1 AND 200),
    actor_principal_id uuid NOT NULL REFERENCES identity.principals(principal_id) ON DELETE RESTRICT,
    correlation_id uuid NOT NULL DEFAULT gen_random_uuid(),
    causation_id uuid,
    definition_version text NOT NULL DEFAULT 'v1' CHECK (length(btrim(definition_version)) BETWEEN 1 AND 120),
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    occurred_at timestamptz NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (event_id),
    UNIQUE (workspace_id, project_id, environment_id, entity_id, entity_version, event_name),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS bp_event_outbox_correlation_idx
    ON platform.bp_event_outbox (workspace_id, project_id, environment_id, correlation_id, occurred_at);

CREATE TABLE IF NOT EXISTS platform.bp_change_sets (
    change_set_id text NOT NULL CHECK (length(btrim(change_set_id)) BETWEEN 1 AND 120),
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
    reason text NOT NULL,
    purpose_ref text,
    goal_ref text,
    rule_strength text NOT NULL CHECK (rule_strength IN ('Principle', 'Mandatory', 'Invariant', 'Policy', 'Procedure', 'Heuristic', 'Experiment')),
    status text NOT NULL CHECK (status IN ('Draft', 'Proposed', 'Approved', 'Scheduled', 'Active', 'Superseded', 'Withdrawn', 'Suspended')),
    activation_policy text NOT NULL DEFAULT 'activate_with_actor_gate' CHECK (activation_policy IN ('activate_on_schedule', 'activate_with_actor_gate', 'activate_when_ready')),
    definition_digest text NOT NULL CHECK (definition_digest ~ '^[0-9a-f]{64}$'),
    effective_at timestamptz,
    in_flight_policy text NOT NULL DEFAULT 'keep_previous' CHECK (in_flight_policy IN ('keep_previous', 'migrate_to_new')),
    acknowledgement_level text NOT NULL DEFAULT 'L2' CHECK (acknowledgement_level IN ('L0', 'L1', 'L2', 'L3', 'L4')),
    required_before_execution boolean NOT NULL DEFAULT false,
    changes_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    diff_summary_json jsonb NOT NULL DEFAULT '[]'::jsonb,
    impact_json jsonb NOT NULL DEFAULT '{}'::jsonb,
    audience_roles jsonb NOT NULL DEFAULT '[]'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, project_id, change_set_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_change_acknowledgements (
    evidence_id uuid NOT NULL DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    change_set_id text NOT NULL,
    definition_digest text NOT NULL CHECK (definition_digest ~ '^[0-9a-f]{64}$'),
    actor_kind text NOT NULL CHECK (actor_kind IN ('human', 'ai_agent', 'robot')),
    actor_id text NOT NULL CHECK (length(btrim(actor_id)) BETWEEN 1 AND 120),
    role_key text NOT NULL CHECK (length(btrim(role_key)) BETWEEN 1 AND 120),
    evidence_type text NOT NULL CHECK (evidence_type IN ('acknowledgement', 'comprehension_test', 'scenario_test', 'practice', 'manager_approval')),
    result text NOT NULL CHECK (result IN ('passed', 'failed')),
    verified_by text NOT NULL CHECK (length(btrim(verified_by)) BETWEEN 1 AND 120),
    definition_version text,
    evidence_ref text,
    verified_at timestamptz NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (evidence_id),
    FOREIGN KEY (workspace_id, project_id, change_set_id) REFERENCES platform.bp_change_sets(workspace_id, project_id, change_set_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_evolution_records (
    evolution_id uuid NOT NULL DEFAULT gen_random_uuid(),
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('Purpose', 'Vision', 'Principle', 'Goal', 'Strategy', 'Hypothesis', 'Observation', 'Insight', 'Knowledge', 'Proposal', 'Experiment', 'Evaluation', 'Decision', 'Revision', 'Contribution')),
    rule_id text,
    purpose_ref text,
    goal_ref text,
    change_set_id text,
    author_kind text NOT NULL CHECK (author_kind IN ('human', 'ai_agent', 'robot')),
    author_id text NOT NULL CHECK (length(btrim(author_id)) BETWEEN 1 AND 120),
    summary text NOT NULL,
    knowledge_status text CHECK (knowledge_status IS NULL OR knowledge_status IN ('supported', 'provisional', 'contested', 'deprecated')),
    applicable_context jsonb,
    limitations jsonb NOT NULL DEFAULT '[]'::jsonb,
    review_after date,
    metrics_delta jsonb,
    occurred_at timestamptz NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (evolution_id),
    FOREIGN KEY (workspace_id, project_id) REFERENCES platform.projects(workspace_id, project_id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS platform.bp_evolution_relations (
    workspace_id uuid NOT NULL,
    project_id uuid NOT NULL,
    from_evolution_id uuid NOT NULL,
    to_evolution_id uuid NOT NULL,
    relation text NOT NULL CHECK (relation IN ('supports', 'contradicts', 'derived_from', 'addresses', 'tests', 'evaluates', 'implements', 'supersedes', 'contributes_to')),
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id, project_id, from_evolution_id, to_evolution_id, relation),
    FOREIGN KEY (from_evolution_id) REFERENCES platform.bp_evolution_records(evolution_id) ON DELETE RESTRICT,
    FOREIGN KEY (to_evolution_id) REFERENCES platform.bp_evolution_records(evolution_id) ON DELETE RESTRICT
);

REVOKE ALL ON FUNCTION platform.bp_enforce_party_relation_no_overlap() FROM PUBLIC;
