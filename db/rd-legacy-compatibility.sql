-- MANUAL ONLY. Preserve legacy ledgers and quotas; application no longer creates them.
-- Inspect existing definitions first: IF NOT EXISTS is not schema validation.
BEGIN;
SET LOCAL lock_timeout='3s';
SET LOCAL statement_timeout='15s';
CREATE TABLE IF NOT EXISTS public.rd_contact_delivery (
  fingerprint text PRIMARY KEY, state text NOT NULL DEFAULT 'pending',
  consent_version text NOT NULL, consent_text text NOT NULL,
  consent_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.rd_contact_quota (
  key text PRIMARY KEY, attempts int NOT NULL, expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS public.saved_search_delivery (
  fingerprint text PRIMARY KEY, reference uuid NOT NULL, consent_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), expires_at timestamptz NOT NULL,
  central text NOT NULL DEFAULT 'pending', rd text NOT NULL DEFAULT 'pending'
);
CREATE TABLE IF NOT EXISTS public.saved_search_quota (
  key text PRIMARY KEY, attempts int NOT NULL, expires_at timestamptz NOT NULL
);
COMMIT;
-- No DROP/rollback of historical ledgers. They may be used by older deployments.
