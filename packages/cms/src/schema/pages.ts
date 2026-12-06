import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  type PgTableWithColumns,
} from "drizzle-orm/pg-core";
import type { BaseBlock } from "../core/types/blocks";
import type { EntryStatus, Localized, PageCollection } from "../core/types/pages";
import type { BylineCredit } from "../core/types/bylines";
import { pageVersions } from "./page_versions";
import { pageTemplates } from "./page_templates";

export const pages: PgTableWithColumns<any> = pgTable(
  "pages",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    slug: text("slug").notNull(),
    type: text("type").$type<string>().notNull(),
    templateId: uuid("template_id").references(() => pageTemplates.id, { onDelete: "set null" }),
    templateVersion: integer("template_version").default(1).notNull(),
    title: jsonb("title").$type<Localized>().notNull(),
    description: jsonb("description").$type<Localized>(),
    tags: jsonb("tags").$type<Localized[]>().default([]).notNull(),
    authorIds: jsonb("author_ids").$type<string[]>().default([]),
    bylines: jsonb("bylines").$type<BylineCredit[]>().default([]),
    /**
     * Denormalized read-cache of the active published version content (NULL if unpublished draft)
     */
    content: jsonb("content")
      .$type<{
        blocks: BaseBlock[];
        properties: Record<string, any>;
      }>()
      .notNull(),
    /** Lifecycle status. Existing rows default to "published" so legacy content stays live. */
    status: text("status").$type<EntryStatus>().default("published").notNull(),
    /** When set and status is "scheduled", the cron publishes the draft at this time. */
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedVersionId: uuid("published_version_id").references(() => pageVersions.id, {
      onDelete: "set null",
    }),
    /** Space scope (migration 0017): Project, Team, Department or Company. scope_id is NULL only for Company. */
    scopeKind: text("scope_kind")
      .$type<"Project" | "Team" | "Department" | "Company">()
      .default("Company")
      .notNull(),
    scopeId: uuid("scope_id"),
    /** Internal pages are seen only inside Space; Public pages may be read by the website. */
    visibility: text("visibility").$type<"Internal" | "Public">().default("Internal").notNull(),
    /** The page's collection (migration 0016). Team and Department scopes hold only wiki pages. */
    collection: text("collection").$type<PageCollection>().default("wiki").notNull(),
    /** The parent page: wiki and docs pages only, in the same scope and collection. */
    parentId: uuid("parent_id"),
    /** The user who created the page (migration 0017). Pages created before it are NULL. */
    createdBy: uuid("created_by"),
    /** Sort order among siblings. */
    position: integer("position").default(0).notNull(),
    isArchived: boolean("is_archived").default(false).notNull(),
    isTrashed: boolean("is_trashed").default(false).notNull(),
    trashedAt: timestamp("trashed_at", { withTimezone: true }),
    postedAt: timestamp("posted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("pages_slug_unique").on(table.slug)],
);
