-- NOT EXECUTED. First disable RD, drain requests/after callbacks and confirm target/backup.
-- Non-destructive rollback: retain the idempotency history. Fail if archive already exists.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '15s';
ALTER TABLE public.rd_station_conversions RENAME TO rd_station_conversions_retired;
ALTER TABLE public.rd_station_conversions_retired RENAME CONSTRAINT rd_station_conversions_pkey TO rd_station_conversions_retired_pkey;
ALTER INDEX public.rd_station_conversions_fingerprint_idx RENAME TO rd_station_conversions_retired_fingerprint_idx;
COMMIT;

-- To restore, with RD still disabled, reverse these three renames in a transaction.
-- Do not rerun the forward migration to create an empty replacement: that loses deduplication.
