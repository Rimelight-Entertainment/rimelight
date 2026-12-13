-- One-off repair: jsonb values stored as a JSON string that holds JSON text.
--
-- Cause: postgres.js encodes a jsonb parameter itself. A bind of JSON.stringify(x) with a bare ::jsonb cast therefore
-- stored the JSON text as a jsonb string instead of the value. The code now binds ${JSON.stringify(x)}::text::jsonb.
--
-- Per column, the rows repaired are those whose value is a jsonb string whose text parses to the container type the
-- column always holds (object or array). A column that can legitimately hold a string is not listed here. Nothing else
-- is touched. Rows written by the fixed code are already objects or arrays, so the predicate does not match them.
--
--   content_types.name, features, field_schema   objects (localized name, feature flags, field schema)
--   page_templates.title, description            objects (localized)
--   page_templates.initial_blocks, allowed_roles arrays (blocks, role names)
--   page_templates.default_properties            object
--   page_templates.approval_rules                object (min approvals, self approval, required roles)
--   page_versions.title, content                 objects (localized title, document content)
--   page_versions.approved_by                    array (user ids)
--   pages.title, content                         objects (localized title, document content)
--   content_comments.anchor                      object (validated as an object on write; nullable)
--   audit_events.detail                          object (NOT NULL, default {})
--   audit_settings.value                         object (settings)
--
-- Not repaired:
--   page_templates.role_permissions                   never written by the buggy sites
--   space_notes.tags                                  CHECK (jsonb_typeof(tags) = 'array') rejected the string form
--
-- Usage: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f apps/rimelight.com/scripts/repair-double-encoded-jsonb.sql
-- Run the preview block first. The repair runs in one transaction and commits at the end. To rehearse, replace the
-- final COMMIT with ROLLBACK.

-- Guard used by every predicate: the string's text parses as JSON and is the container type the column holds.
-- The regex alone would let an unparseable string abort the whole transaction on the cast.
CREATE OR REPLACE FUNCTION pg_temp.json_text_is(v jsonb, want text) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE inner_v jsonb;
BEGIN
  IF jsonb_typeof(v) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  BEGIN
    inner_v := (v #>> '{}')::jsonb;
  EXCEPTION WHEN others THEN
    RETURN false;
  END;
  RETURN jsonb_typeof(inner_v) = want;
END $$;

-- Preview: counts per column of rows the repair will rewrite.
SELECT 'content_types.name' AS col, count(*) FROM content_types
  WHERE jsonb_typeof(name) = 'string' AND (name #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(name, 'object')
UNION ALL SELECT 'content_types.features', count(*) FROM content_types
  WHERE jsonb_typeof(features) = 'string' AND (features #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(features, 'object')
UNION ALL SELECT 'content_types.field_schema', count(*) FROM content_types
  WHERE jsonb_typeof(field_schema) = 'string' AND (field_schema #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(field_schema, 'object')
UNION ALL SELECT 'page_templates.title', count(*) FROM page_templates
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object')
UNION ALL SELECT 'page_templates.description', count(*) FROM page_templates
  WHERE jsonb_typeof(description) = 'string' AND (description #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(description, 'object')
UNION ALL SELECT 'page_templates.initial_blocks', count(*) FROM page_templates
  WHERE jsonb_typeof(initial_blocks) = 'string' AND (initial_blocks #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(initial_blocks, 'array')
UNION ALL SELECT 'page_templates.approval_rules', count(*) FROM page_templates
  WHERE jsonb_typeof(approval_rules) = 'string' AND (approval_rules #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(approval_rules, 'object')
UNION ALL SELECT 'page_templates.allowed_roles', count(*) FROM page_templates
  WHERE jsonb_typeof(allowed_roles) = 'string' AND (allowed_roles #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(allowed_roles, 'array')
UNION ALL SELECT 'page_templates.default_properties', count(*) FROM page_templates
  WHERE jsonb_typeof(default_properties) = 'string' AND (default_properties #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(default_properties, 'object')
UNION ALL SELECT 'page_versions.title', count(*) FROM page_versions
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object')
UNION ALL SELECT 'page_versions.content', count(*) FROM page_versions
  WHERE jsonb_typeof(content) = 'string' AND (content #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(content, 'object')
UNION ALL SELECT 'page_versions.approved_by', count(*) FROM page_versions
  WHERE jsonb_typeof(approved_by) = 'string' AND (approved_by #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(approved_by, 'array')
UNION ALL SELECT 'pages.title', count(*) FROM pages
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object')
UNION ALL SELECT 'pages.content', count(*) FROM pages
  WHERE jsonb_typeof(content) = 'string' AND (content #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(content, 'object')
UNION ALL SELECT 'content_comments.anchor', count(*) FROM content_comments
  WHERE jsonb_typeof(anchor) = 'string' AND (anchor #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(anchor, 'object')
UNION ALL SELECT 'audit_events.detail', count(*) FROM audit_events
  WHERE jsonb_typeof(detail) = 'string' AND (detail #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(detail, 'object')
UNION ALL SELECT 'audit_settings.value', count(*) FROM audit_settings
  WHERE jsonb_typeof(value) = 'string' AND (value #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(value, 'object');

BEGIN;

UPDATE content_types SET name = (name #>> '{}')::jsonb
  WHERE jsonb_typeof(name) = 'string' AND (name #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(name, 'object');
UPDATE content_types SET features = (features #>> '{}')::jsonb
  WHERE jsonb_typeof(features) = 'string' AND (features #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(features, 'object');
UPDATE content_types SET field_schema = (field_schema #>> '{}')::jsonb
  WHERE jsonb_typeof(field_schema) = 'string' AND (field_schema #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(field_schema, 'object');

UPDATE page_templates SET title = (title #>> '{}')::jsonb
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object');
UPDATE page_templates SET description = (description #>> '{}')::jsonb
  WHERE jsonb_typeof(description) = 'string' AND (description #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(description, 'object');
UPDATE page_templates SET initial_blocks = (initial_blocks #>> '{}')::jsonb
  WHERE jsonb_typeof(initial_blocks) = 'string' AND (initial_blocks #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(initial_blocks, 'array');
UPDATE page_templates SET approval_rules = (approval_rules #>> '{}')::jsonb
  WHERE jsonb_typeof(approval_rules) = 'string' AND (approval_rules #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(approval_rules, 'object');
UPDATE page_templates SET allowed_roles = (allowed_roles #>> '{}')::jsonb
  WHERE jsonb_typeof(allowed_roles) = 'string' AND (allowed_roles #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(allowed_roles, 'array');
UPDATE page_templates SET default_properties = (default_properties #>> '{}')::jsonb
  WHERE jsonb_typeof(default_properties) = 'string' AND (default_properties #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(default_properties, 'object');

UPDATE page_versions SET title = (title #>> '{}')::jsonb
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object');
UPDATE page_versions SET content = (content #>> '{}')::jsonb
  WHERE jsonb_typeof(content) = 'string' AND (content #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(content, 'object');
UPDATE page_versions SET approved_by = (approved_by #>> '{}')::jsonb
  WHERE jsonb_typeof(approved_by) = 'string' AND (approved_by #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(approved_by, 'array');

UPDATE pages SET title = (title #>> '{}')::jsonb
  WHERE jsonb_typeof(title) = 'string' AND (title #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(title, 'object');
UPDATE pages SET content = (content #>> '{}')::jsonb
  WHERE jsonb_typeof(content) = 'string' AND (content #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(content, 'object');

UPDATE content_comments SET anchor = (anchor #>> '{}')::jsonb
  WHERE jsonb_typeof(anchor) = 'string' AND (anchor #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(anchor, 'object');

-- audit_events is append-only: its guard trigger rejects every UPDATE. The owner approved lifting it for this repair
-- only, inside this transaction, so a failure rolls back with the guard still on. The hash chain stays valid: each hash
-- was computed over the detail object, and the stored text parses back to that same object.
ALTER TABLE audit_events DISABLE TRIGGER audit_events_guard_update_delete;
UPDATE audit_events SET detail = (detail #>> '{}')::jsonb
  WHERE jsonb_typeof(detail) = 'string' AND (detail #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(detail, 'object');
ALTER TABLE audit_events ENABLE TRIGGER audit_events_guard_update_delete;

UPDATE audit_settings SET value = (value #>> '{}')::jsonb
  WHERE jsonb_typeof(value) = 'string' AND (value #>> '{}') ~ '^\s*[\[{]' AND pg_temp.json_text_is(value, 'object');

COMMIT;

-- After the COMMIT, run the preview block again: every count should be 0.
