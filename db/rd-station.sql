-- Manual, reviewed migration only. Never loaded by scripts/migrate.ts.
-- Run as the server connection's table-owning role; RLS deliberately grants no browser access.
-- Fail on an existing table instead of silently accepting schema drift.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';
CREATE TABLE public.rd_station_conversions (
  action_id uuid PRIMARY KEY,
  fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
  event_identifier text NOT NULL CHECK (length(event_identifier) BETWEEN 1 AND 200),
  status text NOT NULL CHECK (status IN ('pending', 'sent', 'uncertain', 'rejected')),
  consent_version text NOT NULL,
  -- UTMs can contain personal data entered by third parties. Restrict access and retention.
  attribution jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(attribution) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX rd_station_conversions_fingerprint_idx
  ON public.rd_station_conversions (fingerprint, created_at DESC);
ALTER TABLE public.rd_station_conversions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rd_station_conversions FROM PUBLIC;
-- Supabase may grant these roles privileges through ALTER DEFAULT PRIVILEGES.
-- RLS alone does not restrict TRUNCATE, so remove explicit grants as well.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE public.rd_station_conversions FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE public.rd_station_conversions FROM authenticated;
  END IF;
END $$;
COMMIT;
