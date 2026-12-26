import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "./users.ts";

/**
 * What players publish from Rimelight Companion (Space's PROJECT.md, "Companion app"). An account can be deleted with its
 * builds, or without them: a build whose owner is empty is by a "Former player".
 */

const day = (name: string) => timestamp(name, { withTimezone: true });
const user = (name: string) =>
  uuid(name)
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });

/** One-time codes that the browser gives back to the app after signing in. */
export const playerLoginCodes = pgTable("player_login_codes", {
  hash: text("hash").notNull().primaryKey(),
  userId: user("user_id"),
  challenge: text("challenge").notNull(),
  expiresAt: day("expires_at").notNull(),
});

/** The apps a player is signed in to, by the hash of their token. */
export const playerSessions = pgTable(
  "player_sessions",
  {
    hash: text("hash").notNull().primaryKey(),
    userId: user("user_id"),
    createdAt: day("created_at").defaultNow().notNull(),
    usedAt: day("used_at").defaultNow().notNull(),
    expiresAt: day("expires_at").notNull(),
  },
  (t) => [index("player_sessions_user_idx").on(t.userId)],
);

/** How others see a player. The name is picked for this: an account's own name can come from its email address. */
export const playerProfiles = pgTable(
  "player_profiles",
  {
    userId: user("user_id").primaryKey(),
    name: text("name").notNull(),
    about: text("about").default("").notNull(),
    /** Set by staff: this player can't publish. */
    blockedAt: day("blocked_at"),
    createdAt: day("created_at").defaultNow().notNull(),
  },
  (t) => [uniqueIndex("player_profiles_name_key").on(sql`lower(${t.name})`)],
);

export const playerBuilds = pgTable(
  "player_builds",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    title: text("title").notNull(),
    /** What it is: `deck` or `guide`. */
    kind: text("kind").notNull(),
    /** The short part of its link. */
    address: text("address").notNull().unique("player_builds_address_key"),
    ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    /** A deck's choices and notes, or a guide's Tale, summary and blocks. */
    body: jsonb("body").$type<Record<string, unknown>>().notNull(),
    tags: text("tags").array().default([]).notNull(),
    /** The release it was made for. */
    version: text("version").notNull(),
    /** everyone, link or me. */
    visibility: text("visibility").notNull(),
    originalId: uuid("original_id").references((): AnyPgColumn => playerBuilds.id, {
      onDelete: "set null",
    }),
    /** The original as the owner of this copy last looked at it, so the website can show what changed in it since. */
    originalSeen: jsonb("original_seen").$type<Record<string, unknown>>(),
    /** Goes up with every change, so followers and copies can tell. */
    revision: integer("revision").default(1).notNull(),
    featuredAt: day("featured_at"),
    /** Set by staff, with the reason the owner reads. */
    removedAt: day("removed_at"),
    removedReason: text("removed_reason"),
    createdAt: day("created_at").defaultNow().notNull(),
    updatedAt: day("updated_at").defaultNow().notNull(),
  },
  (t) => [
    index("player_builds_shown_idx")
      .on(t.title, t.kind, t.updatedAt)
      .where(sql`${t.visibility} = 'everyone' AND ${t.removedAt} IS NULL`),
    index("player_builds_owner_idx").on(t.ownerId, t.createdAt),
  ],
);

/** The pictures in guides, by the hash of their bytes, which are in the private bucket. One that no guide uses is deleted. */
export const playerPictures = pgTable("player_pictures", {
  hash: text("hash").notNull().primaryKey(),
  /** Who sent it last. */
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  sentAt: day("sent_at").defaultNow().notNull(),
});

/** One table for both marks a player can put on a build. `mark` is vote or follow. */
export const playerBuildMarks = pgTable(
  "player_build_marks",
  {
    buildId: uuid("build_id")
      .notNull()
      .references(() => playerBuilds.id, { onDelete: "cascade" }),
    mark: text("mark").notNull(),
    userId: user("user_id"),
    createdAt: day("created_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.buildId, t.mark, t.userId] }),
    index("player_build_marks_user_idx").on(t.userId, t.mark),
  ],
);

/** What a player thinks of an author. `mark` is follow or block. */
export const playerAuthorMarks = pgTable(
  "player_author_marks",
  {
    userId: user("user_id"),
    authorId: user("author_id"),
    mark: text("mark").notNull(),
    createdAt: day("created_at").defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.authorId] }),
    index("player_author_marks_author_idx").on(t.authorId, t.mark),
  ],
);

/** What players report. A player reports a build once until it is decided. */
export const playerReports = pgTable(
  "player_reports",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    buildId: uuid("build_id")
      .notNull()
      .references(() => playerBuilds.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    /** offensive, spam, personal, illegal or other. */
    kind: text("kind").notNull(),
    text: text("text").default("").notNull(),
    createdAt: day("created_at").defaultNow().notNull(),
    decidedAt: day("decided_at"),
    /** The employee, and keep or remove. */
    decidedBy: uuid("decided_by"),
    decision: text("decision"),
  },
  (t) => [
    uniqueIndex("player_reports_open_key")
      .on(t.buildId, t.userId)
      .where(sql`${t.decidedAt} IS NULL`),
    index("player_reports_user_idx").on(t.userId, t.createdAt),
  ],
);
