import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { BaseBlock } from "#content/types/blocks.ts";
import type { BylineCredit, BylineFieldStored, BylineFieldType } from "#content/types/bylines.ts";
import type { EntryStatus, Localized, PageCollection } from "#content/types/pages.ts";

/**
 * The content tables: pages with their versions, drafts and templates, page types, taxonomies, bylines, the search index
 * and the site settings. Pages are written by Space (src/space/content) and read by the website through its public API.
 */

/** What a page, a version and a draft store as `content`. */
type PageContent = { blocks: BaseBlock[]; properties: Record<string, unknown> };

const COLLECTIONS = sql.raw("'wiki', 'blog', 'docs', 'legal'");

export const pageTemplates = pgTable(
  "page_templates",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    slug: text("slug").notNull(),
    title: jsonb("title").$type<Localized>().notNull(),
    description: jsonb("description").$type<Localized>(),
    /** The page type, unique within the collection. */
    pageType: text("page_type").$type<string>().notNull(),
    collection: text("collection").$type<PageCollection>().default("wiki").notNull(),
    version: integer("version").default(1).notNull(),
    allowedRoles: jsonb("allowed_roles").$type<string[]>().default([]).notNull(),
    rolePermissions: jsonb("role_permissions")
      .$type<{
        whoCanCreate?: string[];
        whoCanEdit?: string[];
        whoCanReview?: string[];
        whoCanView?: string[];
      }>()
      .default({ whoCanCreate: [], whoCanEdit: [], whoCanReview: [], whoCanView: [] })
      .notNull(),
    requiredPermission: text("required_permission"),
    approvalRules: jsonb("approval_rules")
      .$type<{
        minApprovals?: number;
        allowSelfApproval?: boolean;
        requiredRolesForApproval?: string[];
      }>()
      .default({ allowSelfApproval: true, minApprovals: 1 })
      .notNull(),
    defaultProperties: jsonb("default_properties").default({}).notNull(),
    initialBlocks: jsonb("initial_blocks").$type<BaseBlock[]>().default([]).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
  },
  (table) => [
    unique("page_templates_slug_unique").on(table.slug),
    check("page_templates_collection_check", sql`collection IN (${COLLECTIONS})`),
  ],
);

export const pageVersions = pgTable(
  "page_versions",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    pageId: uuid("page_id").notNull(),
    versionNumber: integer("version_number").default(1).notNull(),
    status: text("status")
      .$type<"pending" | "approved" | "rejected" | "published">()
      .default("pending")
      .notNull(),
    slug: text("slug").notNull(),
    type: text("type").$type<string>().notNull(),
    title: jsonb("title").$type<Localized>().notNull(),
    description: jsonb("description").$type<Localized>(),
    tags: jsonb("tags").$type<Localized[]>().default([]).notNull(),
    authorIds: jsonb("author_ids").$type<string[]>().default([]),
    bylines: jsonb("bylines").$type<BylineCredit[]>().default([]),
    content: jsonb("content").$type<PageContent>().notNull(),
    createdBy: text("created_by").notNull(),
    approvedBy: jsonb("approved_by").$type<string[]>().default([]).notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    changeSummary: text("change_summary"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.pageId],
      foreignColumns: [pages.id],
      name: "page_versions_page_id_pages_id_fk",
    }).onDelete("cascade"),
  ],
);

export const pages = pgTable(
  "pages",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    slug: text("slug").notNull(),
    type: text("type").$type<string>().notNull(),
    templateId: uuid("template_id"),
    templateVersion: integer("template_version").default(1).notNull(),
    title: jsonb("title").$type<Localized>().notNull(),
    description: jsonb("description").$type<Localized>(),
    tags: jsonb("tags").$type<Localized[]>().default([]).notNull(),
    authorIds: jsonb("author_ids").$type<string[]>().default([]),
    bylines: jsonb("bylines").$type<BylineCredit[]>().default([]),
    /**
     * Denormalized read-cache of the active published version content (NULL if unpublished draft)
     */
    content: jsonb("content").$type<PageContent>().notNull(),
    /** Lifecycle status. Existing rows default to "published" so legacy content stays live. */
    status: text("status").$type<EntryStatus>().default("published").notNull(),
    /** When set and status is "scheduled", the cron publishes the draft at this time. */
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    publishedVersionId: uuid("published_version_id"),
    /** Space scope: Project, Team, Department or Company. scope_id is NULL only for Company. */
    scopeKind: text("scope_kind")
      .$type<"Project" | "Team" | "Department" | "Company">()
      .default("Company")
      .notNull(),
    scopeId: uuid("scope_id"),
    /** Internal pages are seen only inside Space; Public pages may be read by the website. */
    visibility: text("visibility").$type<"Internal" | "Public">().default("Internal").notNull(),
    /** The page's collection. Team and Department scopes hold only wiki pages. */
    collection: text("collection").$type<PageCollection>().default("wiki").notNull(),
    /** The parent page: wiki and docs pages only, in the same scope and collection. */
    parentId: uuid("parent_id"),
    /** The user who created the page; NULL for older pages. */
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
  (table) => [
    unique("pages_slug_unique").on(table.slug),
    index("pages_type_status_idx").on(table.type, table.status),
    index("pages_scheduled_idx")
      .on(table.scheduledAt)
      .where(sql`status = 'scheduled'`),
    index("pages_scope_idx").on(table.scopeKind, table.scopeId),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: "pages_parent_id_fkey",
    }).onDelete("set null"),
    check("pages_collection_check", sql`collection IN (${COLLECTIONS})`),
    check(
      "pages_scope_kind_check",
      sql`scope_kind IN ('Project', 'Team', 'Department', 'Company')`,
    ),
    check("pages_scope_id_matches_kind", sql`(scope_kind = 'Company') = (scope_id IS NULL)`),
    check("pages_visibility_check", sql`visibility IN ('Internal', 'Public')`),
  ],
);

export const pageDrafts = pgTable("page_drafts", {
  pageId: uuid("page_id").notNull().primaryKey(),
  content: jsonb("content").$type<PageContent>().notNull(),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pageDraftLocks = pgTable("page_draft_locks", {
  pageId: uuid("page_id").notNull().primaryKey(),
  lockedByUserId: text("locked_by_user_id").notNull(),
  lockedByUserName: text("locked_by_user_name").notNull(),
  acquiredAt: timestamp("acquired_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const pageVersionComments = pgTable("page_version_comments", {
  id: uuid("id").defaultRandom().notNull().primaryKey(),
  versionId: uuid("version_id").notNull(),
  userId: text("user_id").notNull(),
  userRole: text("user_role").notNull(),
  content: text("content").notNull(),
  blockId: text("block_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pageVersionApprovals = pgTable("page_version_approvals", {
  id: uuid("id").defaultRandom().notNull().primaryKey(),
  versionId: uuid("version_id").notNull(),
  userId: text("user_id").notNull(),
  userRole: text("user_role").notNull(),
  approvedAt: timestamp("approved_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * One row per page type. A page type belongs to one collection (wiki, blog, docs or legal), and its slug is unique
 * within that collection.
 */
export const contentTypes = pgTable(
  "content_types",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    collection: text("collection").$type<PageCollection>().default("wiki").notNull(),
    slug: text("slug").notNull(),
    name: jsonb("name").$type<Localized>().notNull(),
    description: jsonb("description").$type<Localized>(),
    icon: text("icon"),
    /** Entity colour (mention chips etc.). Null = derived from the slug. */
    color: text("color"),
    mode: text("mode").$type<"document" | "singleton" | "data">().default("document").notNull(),

    fieldSchema: jsonb("field_schema")
      .$type<{ groups: Record<string, unknown>; fields: Record<string, unknown> }>()
      .default({} as { groups: Record<string, unknown>; fields: Record<string, unknown> })
      .notNull(),

    initialBlocks: jsonb("initial_blocks").$type<BaseBlock[]>().default([]).notNull(),
    features: jsonb("features").$type<Record<string, unknown>>().default({}).notNull(),
    workflow: jsonb("workflow").$type<Record<string, unknown>>().default({}).notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
  },
  (table) => [
    unique("content_types_collection_slug_unique").on(table.collection, table.slug),
    check("content_types_collection_check", sql`collection IN (${COLLECTIONS})`),
  ],
);

const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

export const contentSearchIndex = pgTable(
  "content_search_index",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    pageId: uuid("page_id").notNull(),
    locale: text("locale").notNull(),
    titleText: text("title_text").notNull(),
    contentText: text("content_text").notNull(),
    searchVector: tsvector("search_vector"),
  },
  (table) => [index("search_vector_gin_idx").using("gin", table.searchVector)],
);

export const searchIndex = pgTable(
  "search_index",
  {
    id: uuid("id").defaultRandom().notNull().primaryKey(),
    sourceType: text("source_type").notNull(),
    sourceId: text("source_id").notNull(),
    title: text("title").notNull(),
    url: text("url").notNull(),
    bodyContent: text("body_content").notNull(),
    searchableText: tsvector("searchable_text"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    unique("search_index_source_type_source_id_key").on(t.sourceType, t.sourceId),
    index("idx_search_index_text").using("gin", t.searchableText),
  ],
);

export type SearchIndex = typeof searchIndex.$inferSelect;
export type NewSearchIndex = typeof searchIndex.$inferInsert;

/** A vocabulary. Its terms live in `taxonomy_terms`, keyed by this slug. */
export const taxonomies = pgTable("taxonomies", {
  slug: text("slug").notNull().primaryKey(),
  label: jsonb("label").$type<Localized>().notNull(),
  description: jsonb("description").$type<Localized>(),
  hierarchical: boolean("hierarchical").default(false).notNull(),
  /** Collections this taxonomy applies to. Empty = any. */
  collections: jsonb("collections").$type<string[]>().default([]).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
});

export const taxonomyTerms = pgTable("taxonomy_terms", {
  id: uuid("id").defaultRandom().notNull().primaryKey(),
  taxonomy: text("taxonomy").notNull(), // "category" | "tag" | custom (e.g. "genre")
  slug: text("slug").notNull(),
  label: jsonb("label").$type<Localized | string>().notNull(),
  description: jsonb("description").$type<Localized | string>(),
  parentId: uuid("parent_id"),
  displayOrder: integer("display_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).$onUpdate(() => new Date()),
});

export const pageTaxonomyTerms = pgTable(
  "page_taxonomy_terms",
  {
    pageId: uuid("page_id").notNull(),
    termId: uuid("term_id").notNull(),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      name: "page_taxonomy_terms_page_id_term_id_pk",
      columns: [table.pageId, table.termId],
    }),
  ],
);

export const bylines = pgTable(
  "bylines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    websiteUrl: text("website_url"),
    bio: text("bio"),
    avatar: text("avatar"),
    userId: text("user_id"),
    socials: jsonb("socials").$type<Record<string, string>>().default({}),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().default({}),
    isGuest: boolean("is_guest").default(false).notNull(),
    fields: jsonb("fields").$type<Record<string, BylineFieldStored>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
  },
  (table) => [unique("bylines_slug_unique").on(table.slug)],
);

export const bylineFields = pgTable(
  "byline_fields",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    label: text("label").notNull(),
    type: text("type").$type<BylineFieldType>().notNull(),
    required: boolean("required").default(false).notNull(),
    translatable: boolean("translatable").default(false).notNull(),
    options: jsonb("options").$type<string[]>().default([]).notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("byline_fields_slug_idx").on(table.slug)],
);

export interface SiteSettingsBranding {
  logo: {
    alt: string;
  };
  favicon: {
    svg: string;
  };
  colors: {
    themeColor: string;
    backgroundColor: string;
  };
}

export interface SiteSettingsSeo {
  titleTemplate: string;
  ogImageFallback: string;
  maxDescriptionLength: number;
  authorHandle?: string;
}

export const siteSettings = pgTable("site_settings", {
  id: text("id").primaryKey().default("default"),
  name: text("name").notNull(),
  description: text("description").notNull(),
  url: text("url").notNull(),
  ogImage: text("og_image").notNull(),
  author: text("author").notNull(),
  email: text("email").notNull().default(""),
  branding: jsonb("branding").$type<SiteSettingsBranding>().notNull(),
  seo: jsonb("seo").$type<SiteSettingsSeo>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
});
