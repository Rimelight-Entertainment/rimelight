-- Issue attachments in the project drive: each row names its drive file (drive_file_id) instead of an R2 key.
-- The R2 key column (blob_key) stays, nullable, until the one-shot migration POST /v1/admin/drive/migrate-attachments
-- has moved every row; the follow-up migration drops it. Created by hand and applied once: not idempotent.

ALTER TABLE issue_attachments ADD COLUMN drive_file_id text NULL;
ALTER TABLE issue_attachments ALTER COLUMN blob_key DROP NOT NULL;
