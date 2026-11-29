-- Space mail (decision: mail plan). An inbox is a mailbox that receives and sends mail: one 'user' inbox per person,
-- and 'shared' inboxes that the members of their teams can read. An alias is another address that delivers into an
-- inbox. An archived inbox receives nothing; its address may then be reused by an alias (the offboarding case).
-- Teams and employees come from the Rust backend's migrations; mail_inbox_teams references teams(id) (uuid).
-- Not idempotent: applied once.

CREATE TABLE mail_inboxes (
    id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    address       text NOT NULL UNIQUE CHECK (address = lower(address) AND length(btrim(address)) > 0),
    display_name  text NOT NULL,
    kind          text NOT NULL CHECK (kind IN ('user', 'shared')),
    user_id       uuid NULL REFERENCES employees (id),
    archived_at   timestamptz NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT mail_inboxes_kind_owner CHECK (
        (kind = 'user' AND user_id IS NOT NULL) OR (kind = 'shared' AND user_id IS NULL)
    )
);

-- A person has at most one active user inbox.
CREATE UNIQUE INDEX mail_inboxes_one_active_user_idx ON mail_inboxes (user_id) WHERE archived_at IS NULL;

CREATE TABLE mail_inbox_teams (
    inbox_id  uuid NOT NULL REFERENCES mail_inboxes (id) ON DELETE CASCADE,
    team_id   uuid NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
    PRIMARY KEY (inbox_id, team_id)
);

CREATE INDEX mail_inbox_teams_team_idx ON mail_inbox_teams (team_id);

CREATE TABLE mail_aliases (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    address     text NOT NULL UNIQUE CHECK (address = lower(address) AND length(btrim(address)) > 0),
    inbox_id    uuid NOT NULL REFERENCES mail_inboxes (id),
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX mail_aliases_inbox_idx ON mail_aliases (inbox_id);

-- Backfill: one user inbox for every active, non-deleted employee with a @rimelight.com address. Employee emails are
-- case-sensitive, so two rows can differ only by case: DISTINCT ON keeps one per lower-cased address (the oldest), and
-- ON CONFLICT makes a repeated run add nothing.
INSERT INTO mail_inboxes (address, display_name, kind, user_id)
SELECT DISTINCT ON (lower(e.email)) lower(e.email), e.name, 'user', e.id
  FROM employees e
 WHERE e.is_active
   AND e.deleted_at IS NULL
   AND lower(e.email) LIKE '%@rimelight.com'
 ORDER BY lower(e.email), e.created_at, e.id
ON CONFLICT DO NOTHING;
