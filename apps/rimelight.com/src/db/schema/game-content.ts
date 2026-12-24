import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  customType,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Versioned game content, edited in Rimelight Space and compiled into packs by the Space app or `gtc`. The `body` columns
 * hold the exact text that was hashed, so nothing here ever writes that JSON again.
 */

/** The type files a schema editor uploaded: what each kind of record holds. */
export const gcTypes = pgTable(
  "gc_types",
  {
    title: text("title").notNull(),
    id: uuid("id").notNull(),
    name: text("name").notNull(),
    body: text("body").notNull(),
    hash: text("hash").notNull(),
    updatedBy: uuid("updated_by").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.title, t.id] }),
    unique("gc_types_title_name_key").on(t.title, t.name),
  ],
);

/** What stays the same about a record. Its id and player code are never used again, even if it is discarded. */
export const gcRecords = pgTable(
  "gc_records",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    title: text("title").notNull(),
    typeId: uuid("type_id").notNull(),
    key: text("key").notNull(),
    code: integer("code"),
    /** The version it first went live in. From then on its key can't change and it can't be discarded. */
    firstLive: text("first_live"),
    /** Set when the draft of a record that was never live is discarded. Its key is then free again. */
    discardedAt: timestamp("discarded_at", { withTimezone: true }),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("gc_records_title_key_key").on(t.title, t.key),
    uniqueIndex("gc_records_title_code_key")
      .on(t.title, t.code)
      .where(sql`${t.code} IS NOT NULL`),
    index("gc_records_title_type_idx").on(t.title, t.typeId),
  ],
);

/**
 * The one draft a record may have. The row stays when the draft is closed, with no contents, so `revision` keeps counting the
 * saves and an older copy can't overwrite a newer one.
 */
export const gcDrafts = pgTable("gc_drafts", {
  recordId: uuid("record_id")
    .notNull()
    .primaryKey()
    .references(() => gcRecords.id, { onDelete: "cascade" }),
  revision: bigint("revision", { mode: "number" }).default(0).notNull(),
  /** Empty until the first save, and again once its contents are live. */
  body: text("body"),
  hash: text("hash"),
  /** The live contents the draft was started from. When live has others, the draft needs a look. */
  baseHash: text("base_hash"),
  ready: boolean("ready").default(false).notNull(),
  /** The change also needs art or behaviour the compiler can't see, so it can't go out without a new build. */
  needsBuild: boolean("needs_build").default(false).notNull(),
  updatedBy: uuid("updated_by").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

const bytea = customType<{ data: Uint8Array }>({ dataType: () => "bytea" });

/**
 * The live document of a page's text, so what several people write at once keeps merging after its room was closed. The text
 * itself is in the draft: without this row, the room starts from there.
 */
export const gcPageRooms = pgTable("gc_page_rooms", {
  recordId: uuid("record_id")
    .notNull()
    .primaryKey()
    .references(() => gcRecords.id, { onDelete: "cascade" }),
  loro: bytea("loro").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Builds made from drafts. The game names one as `dev-<id>`. */
export const gcDevBuilds = pgTable(
  "gc_dev_builds",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: text("title").notNull(),
    /** The Git branch whose lock file uses the build. Empty for one made for the dev channel, which holds the newest of them. */
    branch: text("branch"),
    contentHash: text("content_hash").notNull(),
    serverFingerprint: text("server_fingerprint").notNull(),
    clientFingerprint: text("client_fingerprint").notNull(),
    serverPack: text("server_pack").notNull(),
    clientPack: text("client_pack").notNull(),
    rulesPack: text("rules_pack").notNull(),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("gc_dev_builds_title_branch_idx").on(t.title, t.branch, t.id)],
);

/** Contents that are or were in a release or a candidate, and older texts of pages. A row never changes. */
export const gcRevisions = pgTable(
  "gc_revisions",
  {
    recordId: uuid("record_id")
      .notNull()
      .references(() => gcRecords.id),
    hash: text("hash").notNull(),
    body: text("body").notNull(),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.recordId, t.hash] })],
);

/** The types a release was made with. `body` is a JSON list of type files, and `hash` covers their ids and hashes. */
export const gcTypeSets = pgTable(
  "gc_type_sets",
  {
    title: text("title").notNull(),
    hash: text("hash").notNull(),
    body: text("body").notNull(),
  },
  (t) => [primaryKey({ columns: [t.title, t.hash] })],
);

/** Releases and their candidates. Going live changes the status and nothing else, so the tested bytes are the live ones. */
export const gcReleases = pgTable(
  "gc_releases",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: text("title").notNull(),
    /** The version it is or would be. A candidate is named `<version>-rc.<rc>`. */
    version: text("version").notNull(),
    rc: integer("rc").notNull(),
    /** candidate, approved, live (now or before) or dropped. */
    status: text("status").notNull(),
    /** text, data or game: how much of a change it is (Space's PROJECT.md, 6.4). */
    class: text("class").notNull(),
    reasons: text("reasons").notNull(),
    /** The live release it was made on top of. Empty for the first. */
    baseId: bigint("base_id", { mode: "number" }),
    /** The release whose contents this one brings back. */
    restoresId: bigint("restores_id", { mode: "number" }),
    /** Counts the releases that went live, in order. */
    position: integer("position"),
    typesHash: text("types_hash").notNull(),
    contentHash: text("content_hash").notNull(),
    serverFingerprint: text("server_fingerprint").notNull(),
    clientFingerprint: text("client_fingerprint").notNull(),
    serverPack: text("server_pack").notNull(),
    clientPack: text("client_pack").notNull(),
    rulesPack: text("rules_pack").notNull(),
    /** What anyone may know. Only staff can get it until the website and the companion app open. */
    publicPack: text("public_pack").notNull(),
    staffPack: text("staff_pack").notNull(),
    /** What the public website shows, with its pages. */
    webPack: text("web_pack").notNull(),
    compiler: text("compiler").notNull(),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    approvedBy: uuid("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    liveBy: uuid("live_by"),
    liveAt: timestamp("live_at", { withTimezone: true }),
  },
  (t) => [
    unique("gc_releases_title_version_rc_key").on(t.title, t.version, t.rc),
    uniqueIndex("gc_releases_title_live_version_key")
      .on(t.title, t.version)
      .where(sql`${t.status} = 'live'`),
    uniqueIndex("gc_releases_title_position_key").on(t.title, t.position),
  ],
);

/** The records in which a release differs from the live release it was made on top of. */
export const gcReleaseItems = pgTable(
  "gc_release_items",
  {
    releaseId: bigint("release_id", { mode: "number" })
      .notNull()
      .references(() => gcReleases.id, { onDelete: "cascade" }),
    recordId: uuid("record_id").notNull(),
    hash: text("hash").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.releaseId, t.recordId] }),
    index("gc_release_items_record_idx").on(t.recordId),
  ],
);

/** Every record of the live release. */
export const gcLiveItems = pgTable("gc_live_items", {
  recordId: uuid("record_id").notNull().primaryKey(),
  title: text("title").notNull(),
  hash: text("hash").notNull(),
});

/** What the live channel and the two test slots, hotfix and next, hold now. */
export const gcChannels = pgTable(
  "gc_channels",
  {
    title: text("title").notNull(),
    channel: text("channel").notNull(),
    releaseId: bigint("release_id", { mode: "number" })
      .notNull()
      .references(() => gcReleases.id),
  },
  (t) => [primaryKey({ columns: [t.title, t.channel] })],
);

/** Every release a channel has held. */
export const gcChannelHistory = pgTable(
  "gc_channel_history",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: text("title").notNull(),
    channel: text("channel").notNull(),
    releaseId: bigint("release_id", { mode: "number" }).notNull(),
    changedBy: uuid("changed_by").notNull(),
    changedAt: timestamp("changed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("gc_channel_history_release_idx").on(t.releaseId, t.channel)],
);

/** Full exports made with `gtc backup`, so Space can say how old the last one is. */
export const gcBackups = pgTable(
  "gc_backups",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: text("title").notNull(),
    createdBy: uuid("created_by").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("gc_backups_title_idx").on(t.title, t.createdAt)],
);
