-- Space tasks, notes and notebooks: the Postgres home of the Personal app's todos, notes and notebooks, served by
-- src/space/tasks.ts under /v1/todos, /v1/notes and /v1/notebooks (wire-compatible with Rimelight Personal's worker).
-- Every row belongs to one employee (user_id); every route scopes its reads and writes to the caller.
-- Created by hand and applied once: not idempotent. The tables are listed as unmanaged in drizzle.config.ts.

CREATE TABLE space_todos (
    id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id            uuid NOT NULL REFERENCES employees (id),
    title              text NOT NULL CHECK (length(btrim(title)) > 0),
    description        text NULL,
    category           text NOT NULL DEFAULT 'General',
    priority           text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    is_completed       boolean NOT NULL DEFAULT false,
    due_date           timestamptz NULL,
    is_recurring       boolean NOT NULL DEFAULT false,
    recurring_interval text NULL CHECK (recurring_interval IN ('daily', 'weekly', 'monthly')),
    created_at         timestamptz NOT NULL DEFAULT now(),
    updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX space_todos_user_created_idx ON space_todos (user_id, created_at DESC);

CREATE TABLE space_notes (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      uuid NOT NULL REFERENCES employees (id),
    title        text NOT NULL,
    content      text NOT NULL DEFAULT '',
    tags         jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(tags) = 'array'),
    color        text NOT NULL DEFAULT 'default',
    is_pinned    boolean NOT NULL DEFAULT false,
    is_archived  boolean NOT NULL DEFAULT false,
    is_trashed   boolean NOT NULL DEFAULT false,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX space_notes_user_updated_idx ON space_notes (user_id, updated_at DESC);

CREATE TABLE space_notebooks (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      uuid NOT NULL REFERENCES employees (id),
    title        text NOT NULL,
    color        text NOT NULL DEFAULT 'neutral',
    is_pinned    boolean NOT NULL DEFAULT false,
    is_archived  boolean NOT NULL DEFAULT false,
    is_trashed   boolean NOT NULL DEFAULT false,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX space_notebooks_user_updated_idx ON space_notebooks (user_id, updated_at DESC);

CREATE TABLE space_notebook_entries (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    notebook_id  uuid NOT NULL REFERENCES space_notebooks (id) ON DELETE CASCADE,
    user_id      uuid NOT NULL REFERENCES employees (id),
    content      text NOT NULL DEFAULT '',
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX space_notebook_entries_notebook_created_idx ON space_notebook_entries (notebook_id, created_at);
