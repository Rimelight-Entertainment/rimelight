-- Space drive: the roles, role assignments and tags the shared drive module (@rimelight/drive) reads through
-- src/space/drive.ts and the admin routes in src/space/drive-admin.ts. File bytes and folders live in the drive's
-- Durable Object (DRIVE_DO) and R2; only the access and admin data lives here.
-- Created by hand and applied once: not idempotent. The tables are listed as unmanaged in drizzle.config.ts.

-- Roles: a named bundle of drive permissions (DRIVE_PERMISSIONS in @rimelight/drive). The four built-in roles mirror
-- DEFAULT_ROLES in @rimelight/drive/permissions; custom roles are added by admins and can be renamed or deleted.
CREATE TABLE drive_roles (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name         text NOT NULL UNIQUE,
    permissions  text[] NOT NULL,
    built_in     boolean NOT NULL DEFAULT false
);

INSERT INTO drive_roles (name, permissions, built_in) VALUES
    ('viewer', ARRAY[
        'drive.view', 'drive.download', 'drive.quota.view'
    ]::text[], true),
    ('editor', ARRAY[
        'drive.view', 'drive.download', 'drive.quota.view',
        'drive.upload', 'drive.folder.create', 'drive.rename', 'drive.move', 'drive.tag',
        'drive.trash', 'drive.restore', 'drive.copy_out'
    ]::text[], true),
    ('manager', ARRAY[
        'drive.view', 'drive.download', 'drive.upload', 'drive.folder.create', 'drive.rename',
        'drive.move', 'drive.copy_out', 'drive.tag', 'drive.trash', 'drive.restore', 'drive.purge',
        'drive.public_link', 'drive.permissions.manage', 'drive.quota.view'
    ]::text[], true),
    ('owner', ARRAY[
        'drive.view', 'drive.download', 'drive.upload', 'drive.folder.create', 'drive.rename',
        'drive.move', 'drive.copy_out', 'drive.tag', 'drive.trash', 'drive.restore', 'drive.purge',
        'drive.public_link', 'drive.permissions.manage', 'drive.quota.view'
    ]::text[], true);

-- An employee's role on one drive, overriding the role the drive kind would otherwise give them. drive_id is a
-- DriveId string ("user:<uuid>", "project:<uuid>", "org:org"), so there is no foreign key to a drive.
CREATE TABLE drive_role_assignments (
    drive_id     text NOT NULL,
    employee_id  uuid NOT NULL REFERENCES employees (id),
    role_id      uuid NOT NULL REFERENCES drive_roles (id),
    PRIMARY KEY (drive_id, employee_id)
);

CREATE INDEX drive_role_assignments_role_idx ON drive_role_assignments (role_id);

-- Tags a file may carry (PATCH /drives/:id/files/:fid with tags). Tags are the same on every drive.
CREATE TABLE drive_tags (
    id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name    text NOT NULL UNIQUE,
    color   text NULL,
    sort    integer NOT NULL DEFAULT 0
);
