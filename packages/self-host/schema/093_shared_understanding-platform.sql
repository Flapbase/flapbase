-- Idempotent migration 093: Shared Understanding ChangeSets (upgrades existing 092 databases safely)
-- Adds definition_digest, activation_policy, diff_summary_json, impact_json, audience_status, and audience_json.

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS activation_policy text NOT NULL DEFAULT 'activate_with_actor_gate';

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS definition_digest text NOT NULL DEFAULT repeat('0', 64);

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS diff_summary_json jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS impact_json jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS audience_status text NOT NULL DEFAULT 'unresolved';

ALTER TABLE IF EXISTS platform.bp_change_sets
    ADD COLUMN IF NOT EXISTS audience_json jsonb NOT NULL DEFAULT '{}'::jsonb;
