-- Idempotent migration 095: Living SSOT Knowledge Context & Evolution Relation Graph
-- Upgrades existing 092 bp_evolution_records tables safely and ensures bp_evolution_relations exists.

ALTER TABLE IF EXISTS platform.bp_evolution_records
    ADD COLUMN IF NOT EXISTS knowledge_status text;

ALTER TABLE IF EXISTS platform.bp_evolution_records
    ADD COLUMN IF NOT EXISTS applicable_context jsonb;

ALTER TABLE IF EXISTS platform.bp_evolution_records
    ADD COLUMN IF NOT EXISTS limitations jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE IF EXISTS platform.bp_evolution_records
    ADD COLUMN IF NOT EXISTS review_after date;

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
