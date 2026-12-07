-- Space audit log, v2: a hash chain, request metadata, a settings row, and purge.
-- Written by the @rimelight/audit package through src/space/audit.ts (the Postgres AuditStore); read by its auditApi.
-- Created by hand and applied once: not idempotent. The tables are listed as unmanaged in drizzle.config.ts.
--
-- Chain: every new row gets seq (one above the last row), prev_hash (the previous row's hash, or 64 zeros for the
-- first chained row) and hash (sha256 of the row's canonical JSON, computed by the package).
--
-- Legacy rows (written before this migration) are NOT chained. seq is assigned to them by (at, id) order so the
-- sequence is unbroken, but prev_hash and hash stay NULL: a SHA-256 over canonical JSON cannot be produced in SQL.
-- The chain therefore starts after the last legacy row. The store adapter treats a NULL hash as the genesis value
-- (64 zeros) when it chains the next row, and verify skips rows whose hash is NULL.
--
-- Append-only: UPDATE is always refused. DELETE is refused unless the transaction has set
-- rimelight.audit_purge = 'on' (the purge routine does this with set_config(..., true), i.e. SET LOCAL).

-- Replace the old trigger first: the backfill below updates seq on legacy rows.
DROP TRIGGER audit_events_no_update_delete ON audit_events;
DROP FUNCTION audit_events_append_only();

ALTER TABLE audit_events
    ADD COLUMN seq         bigint NULL UNIQUE,
    ADD COLUMN prev_hash   text NULL,
    ADD COLUMN hash        text NULL,
    ADD COLUMN ip          text NULL,
    ADD COLUMN user_agent  text NULL,
    ADD COLUMN request_id  text NULL;

-- Legacy rows: seq by (at, id). prev_hash and hash stay NULL (see the header).
WITH numbered AS (
    SELECT id, row_number() OVER (ORDER BY at, id) AS n FROM audit_events
)
UPDATE audit_events e
   SET seq = numbered.n
  FROM numbered
 WHERE e.id = numbered.id;

CREATE INDEX audit_events_target_at_idx ON audit_events (target_kind, target_id, at DESC);

CREATE FUNCTION audit_events_guard() RETURNS trigger AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        RAISE EXCEPTION 'audit_events is append-only: rows cannot be changed';
    END IF;
    IF current_setting('rimelight.audit_purge', true) IS DISTINCT FROM 'on' THEN
        RAISE EXCEPTION 'audit_events is append-only: rows are removed only by purge';
    END IF;
    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_events_guard_update_delete
    BEFORE UPDATE OR DELETE ON audit_events
    FOR EACH ROW EXECUTE FUNCTION audit_events_guard();

-- The audit settings (retention per area, log reads, alert rules, schedules): one JSON row.
CREATE TABLE audit_settings (
    id          int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    value       jsonb NOT NULL,
    updated_at  timestamptz
);
