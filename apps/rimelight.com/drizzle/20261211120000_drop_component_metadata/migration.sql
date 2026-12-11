-- Drops the component metadata tables. Their data is replaced by the design docs bundle (packages/design
-- generated/docs.json, README 4.10): the component reference blocks read the bundle, and api/routes/docs.ts (the
-- only reader and writer) and src/db/schema/component-metadata.ts are removed in the same change.
-- Created by hand and applied once: not idempotent, and not in drizzle's journal, so `db:migrate` never runs it.
--
-- NOT RUN. Apply by hand after the change is deployed, in this order:
--
-- 1. Data note (what is lost). These tables hold copies of component metadata extracted from the source by the removed
--    POST /docs/metadata/extract endpoint, plus cached copies and dependency rows. None of it is authored content:
--    every value comes back from packages/design/generated/docs.json. Nothing outside the removed routes read them.
--    Before dropping, record the row counts so the backup can be checked against them:
--
--      SELECT 'component_metadata' AS t, count(*) FROM component_metadata
--      UNION ALL SELECT 'component_versions', count(*) FROM component_versions
--      UNION ALL SELECT 'component_metadata_cache', count(*) FROM component_metadata_cache
--      UNION ALL SELECT 'component_dependencies', count(*) FROM component_dependencies;
--
-- 2. Backup. Take a Neon backup branch of the production branch first (Neon API, project rimelight.com, branch
--    production; key NEON_API_KEY in apps/rimelight.com/.dev.vars). Name it so it is findable, for example
--    pre-drop-component-metadata-2026-12-11. Confirm the row counts on the backup match step 1.
--
-- 3. Apply this file to the production database. Verify the four tables are gone:
--
--      SELECT table_name FROM information_schema.tables
--      WHERE table_schema = 'public' AND table_name LIKE 'component_%';   -- expect no rows
--
-- Rollback is the backup branch (restore the four tables from it); there is no down migration.

DROP TABLE IF EXISTS component_dependencies;
DROP TABLE IF EXISTS component_metadata_cache;
DROP TABLE IF EXISTS component_versions;
DROP TABLE IF EXISTS component_metadata;
