-- Drops the old CMS media library table. Its bytes were moved to the org drive by the one-shot media migration, which
-- has been removed; the table had no rows. Created by hand and applied once.

DROP TABLE IF EXISTS media_assets;
