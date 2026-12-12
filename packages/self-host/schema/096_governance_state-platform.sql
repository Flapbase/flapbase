-- 096_governance_state-platform.sql
-- Idempotent PostgreSQL persistence tables for GovernanceStateStore
-- Enables zero-rewrite migration from local JSON files to PostgreSQL / Cloud SQL.

CREATE SCHEMA IF NOT EXISTS platform;

CREATE TABLE IF NOT EXISTS platform.governance_configs (
  workspace_id TEXT PRIMARY KEY,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform.governance_snapshots (
  workspace_id TEXT PRIMARY KEY,
  snapshots_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS platform.governance_states (
  workspace_id TEXT PRIMARY KEY,
  state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
