-- Space audit log: one row per audited action (first use: drive file downloads). Written by recordAudit in
-- src/space/audit.ts; read by GET /v1/admin/audit (admin role only).
-- Actors are Space employees (employees.id), the same identities the session check and every other Space FK use.
-- Append-only: a trigger refuses UPDATE and DELETE, so history can only grow.
-- Created by hand and applied once: not idempotent. The table is unmanaged by drizzle-kit (see drizzle.config.ts).

CREATE TABLE audit_events (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    at           timestamptz NOT NULL DEFAULT now(),
    actor_id     uuid NULL REFERENCES employees (id),
    area         text NOT NULL,
    action       text NOT NULL,
    target_kind  text NOT NULL,
    target_id    text NOT NULL,
    scope        text NULL,
    detail       jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX audit_events_at_idx ON audit_events (at DESC);
CREATE INDEX audit_events_actor_at_idx ON audit_events (actor_id, at DESC);
CREATE INDEX audit_events_area_at_idx ON audit_events (area, at DESC);

CREATE FUNCTION audit_events_append_only() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_events is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_events_no_update_delete
    BEFORE UPDATE OR DELETE ON audit_events
    FOR EACH ROW EXECUTE FUNCTION audit_events_append_only();
