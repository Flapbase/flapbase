-- Idempotent migration 094: Append-only ReadinessEvidence bound to definition_digest
-- Legacy acknowledgement records without a verified definition_digest are never auto-promoted.

CREATE TABLE IF NOT EXISTS platform.bp_readiness_evidences (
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
    verifier_role text,
    definition_version text,
    scenario_version text,
    evidence_ref text,
    expires_at timestamptz,
    revoked_at timestamptz,
    verified_at timestamptz NOT NULL,
    recorded_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (evidence_id),
    FOREIGN KEY (workspace_id, project_id, change_set_id) REFERENCES platform.bp_change_sets(workspace_id, project_id, change_set_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS bp_readiness_evidences_lookup_idx
    ON platform.bp_readiness_evidences (workspace_id, project_id, change_set_id, definition_digest, actor_kind, actor_id, verified_at DESC);
