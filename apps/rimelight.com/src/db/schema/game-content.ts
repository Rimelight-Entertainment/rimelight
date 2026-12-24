import { sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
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

/** The one draft a record may have. `revision` counts its saves, so an older copy can't overwrite a newer one. */
export const gcDrafts = pgTable("gc_drafts", {
  recordId: uuid("record_id")
    .notNull()
    .primaryKey()
    .references(() => gcRecords.id, { onDelete: "cascade" }),
  revision: bigint("revision", { mode: "number" }).default(0).notNull(),
  /** Empty until the first save. */
  body: text("body"),
  hash: text("hash"),
  ready: boolean("ready").default(false).notNull(),
  updatedBy: uuid("updated_by").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Builds made from drafts with `gtc pull`. The game names one as `dev-<id>`. */
export const gcDevBuilds = pgTable(
  "gc_dev_builds",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    title: text("title").notNull(),
    /** The Git branch whose lock file uses the build. */
    branch: text("branch").notNull(),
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
