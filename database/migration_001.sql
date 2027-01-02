-- Migration 001 (Step B1): idempotent upgrade for existing databases.
-- Safe to run many times.

ALTER TABLE service_listings
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

DO $$
DECLARE
  con_name TEXT;
BEGIN
  SELECT c.conname INTO con_name
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
  WHERE t.relname = 'bookings'
    AND c.contype = 'c'
    AND a.attname = 'status'
  LIMIT 1;

  IF con_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE bookings DROP CONSTRAINT %I', con_name);
  END IF;
END $$;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'));
