-- Issue attachments: drop the old R2 key and require the drive file id. PENDING: rename this folder to
-- 20261205130000_issue_attachments_drop_key only after POST /v1/admin/drive/migrate-attachments reports remaining 0.
-- Created by hand and applied once: not idempotent.

ALTER TABLE issue_attachments DROP COLUMN blob_key;
ALTER TABLE issue_attachments ALTER COLUMN drive_file_id SET NOT NULL;
