-- The content tables (pages, versions, templates, taxonomies, bylines, search, settings) move from the removed cms package
-- to the website's own migrations. They already exist in production with their data, so every CREATE is a no-op there.
-- `page_versions` keeps three unused columns in production (deleted_at, posted_at, updated_at).
--
-- It also rewrites stored text: the language key `pt` becomes `pt-BR`, and old media links point to the CDN.
--
-- Applied by hand, in one transaction, after a backup branch and after comparing production's tables with the schema.
-- Stop if it says a page has a live document: the editing rooms keep their own copy, which SQL cannot change. An open
-- draft on any other page can hold `pt` text that is not published yet; check those first too.

CREATE TABLE IF NOT EXISTS "byline_fields" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	"translatable" boolean DEFAULT false NOT NULL,
	"options" jsonb DEFAULT '[]' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "bylines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"slug" text NOT NULL CONSTRAINT "bylines_slug_unique" UNIQUE,
	"website_url" text,
	"bio" text,
	"avatar" text,
	"user_id" text,
	"socials" jsonb DEFAULT '{}',
	"metadata" jsonb DEFAULT '{}',
	"is_guest" boolean DEFAULT false NOT NULL,
	"fields" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "content_search_index" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"page_id" uuid NOT NULL,
	"locale" text NOT NULL,
	"title_text" text NOT NULL,
	"content_text" text NOT NULL,
	"search_vector" tsvector
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "content_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"collection" text DEFAULT 'wiki' NOT NULL,
	"slug" text NOT NULL,
	"name" jsonb NOT NULL,
	"description" jsonb,
	"icon" text,
	"color" text,
	"mode" text DEFAULT 'document' NOT NULL,
	"field_schema" jsonb DEFAULT '{}' NOT NULL,
	"initial_blocks" jsonb DEFAULT '[]' NOT NULL,
	"features" jsonb DEFAULT '{}' NOT NULL,
	"workflow" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	CONSTRAINT "content_types_collection_slug_unique" UNIQUE("collection","slug"),
	CONSTRAINT "content_types_collection_check" CHECK (collection IN ('wiki', 'blog', 'docs', 'legal'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_draft_locks" (
	"page_id" uuid PRIMARY KEY,
	"locked_by_user_id" text NOT NULL,
	"locked_by_user_name" text NOT NULL,
	"acquired_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_drafts" (
	"page_id" uuid PRIMARY KEY,
	"content" jsonb NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_taxonomy_terms" (
	"page_id" uuid,
	"term_id" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "page_taxonomy_terms_page_id_term_id_pk" PRIMARY KEY("page_id","term_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL CONSTRAINT "page_templates_slug_unique" UNIQUE,
	"title" jsonb NOT NULL,
	"description" jsonb,
	"page_type" text NOT NULL,
	"collection" text DEFAULT 'wiki' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"allowed_roles" jsonb DEFAULT '[]' NOT NULL,
	"role_permissions" jsonb DEFAULT '{"whoCanCreate":[],"whoCanEdit":[],"whoCanReview":[],"whoCanView":[]}' NOT NULL,
	"required_permission" text,
	"approval_rules" jsonb DEFAULT '{"allowSelfApproval":true,"minApprovals":1}' NOT NULL,
	"default_properties" jsonb DEFAULT '{}' NOT NULL,
	"initial_blocks" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	CONSTRAINT "page_templates_collection_check" CHECK (collection IN ('wiki', 'blog', 'docs', 'legal'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_version_approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"version_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"user_role" text NOT NULL,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_version_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"version_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"user_role" text NOT NULL,
	"content" text NOT NULL,
	"block_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_versions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"page_id" uuid NOT NULL,
	"version_number" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"slug" text NOT NULL,
	"type" text NOT NULL,
	"title" jsonb NOT NULL,
	"description" jsonb,
	"tags" jsonb DEFAULT '[]' NOT NULL,
	"author_ids" jsonb DEFAULT '[]',
	"bylines" jsonb DEFAULT '[]',
	"content" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"approved_by" jsonb DEFAULT '[]' NOT NULL,
	"approved_at" timestamp with time zone,
	"change_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL CONSTRAINT "pages_slug_unique" UNIQUE,
	"type" text NOT NULL,
	"template_id" uuid,
	"template_version" integer DEFAULT 1 NOT NULL,
	"title" jsonb NOT NULL,
	"description" jsonb,
	"tags" jsonb DEFAULT '[]' NOT NULL,
	"author_ids" jsonb DEFAULT '[]',
	"bylines" jsonb DEFAULT '[]',
	"content" jsonb NOT NULL,
	"status" text DEFAULT 'published' NOT NULL,
	"scheduled_at" timestamp with time zone,
	"published_version_id" uuid,
	"scope_kind" text DEFAULT 'Company' NOT NULL,
	"scope_id" uuid,
	"visibility" text DEFAULT 'Internal' NOT NULL,
	"collection" text DEFAULT 'wiki' NOT NULL,
	"parent_id" uuid,
	"created_by" uuid,
	"position" integer DEFAULT 0 NOT NULL,
	"is_archived" boolean DEFAULT false NOT NULL,
	"is_trashed" boolean DEFAULT false NOT NULL,
	"trashed_at" timestamp with time zone,
	"posted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone,
	CONSTRAINT "pages_collection_check" CHECK (collection IN ('wiki', 'blog', 'docs', 'legal')),
	CONSTRAINT "pages_scope_kind_check" CHECK (scope_kind IN ('Project', 'Team', 'Department', 'Company')),
	CONSTRAINT "pages_scope_id_matches_kind" CHECK ((scope_kind = 'Company') = (scope_id IS NULL)),
	CONSTRAINT "pages_visibility_check" CHECK (visibility IN ('Internal', 'Public'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "search_index" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"source_type" text NOT NULL,
	"source_id" text NOT NULL,
	"title" text NOT NULL,
	"url" text NOT NULL,
	"body_content" text NOT NULL,
	"searchable_text" tsvector,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "search_index_source_type_source_id_key" UNIQUE("source_type","source_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "site_settings" (
	"id" text PRIMARY KEY DEFAULT 'default',
	"name" text NOT NULL,
	"description" text NOT NULL,
	"url" text NOT NULL,
	"og_image" text NOT NULL,
	"author" text NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"branding" jsonb NOT NULL,
	"seo" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "taxonomies" (
	"slug" text PRIMARY KEY,
	"label" jsonb NOT NULL,
	"description" jsonb,
	"hierarchical" boolean DEFAULT false NOT NULL,
	"collections" jsonb DEFAULT '[]' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "taxonomy_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"taxonomy" text NOT NULL,
	"slug" text NOT NULL,
	"label" jsonb NOT NULL,
	"description" jsonb,
	"parent_id" uuid,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "byline_fields_slug_idx" ON "byline_fields" ("slug");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "search_vector_gin_idx" ON "content_search_index" USING gin ("search_vector");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pages_type_status_idx" ON "pages" ("type","status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pages_scheduled_idx" ON "pages" ("scheduled_at") WHERE status = 'scheduled';--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "pages_scope_idx" ON "pages" ("scope_kind","scope_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_search_index_text" ON "search_index" USING gin ("searchable_text");--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'page_versions_page_id_pages_id_fk') THEN
    ALTER TABLE "page_versions" ADD CONSTRAINT "page_versions_page_id_pages_id_fk" FOREIGN KEY ("page_id") REFERENCES "pages"("id") ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pages_parent_id_fkey') THEN
    ALTER TABLE "pages" ADD CONSTRAINT "pages_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "pages"("id") ON DELETE SET NULL;
  END IF;
END $$;
--> statement-breakpoint
-- The `pt` key of every object in a value, at any depth, as `pt-BR`. An existing `pt-BR` value wins.
CREATE FUNCTION pg_temp.content_text(v jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
  IF jsonb_typeof(v) = 'object' THEN
    RETURN (SELECT COALESCE(jsonb_object_agg(CASE WHEN key = 'pt' THEN 'pt-BR' ELSE key END, pg_temp.content_text(value)), '{}')
      FROM jsonb_each(v) WHERE NOT (key = 'pt' AND v ? 'pt-BR'));
  ELSIF jsonb_typeof(v) = 'array' THEN
    RETURN (SELECT COALESCE(jsonb_agg(pg_temp.content_text(value) ORDER BY n), '[]')
      FROM jsonb_array_elements(v) WITH ORDINALITY AS e(value, n));
  ELSIF jsonb_typeof(v) = 'string' THEN
    RETURN to_jsonb(regexp_replace(v #>> '{}', '(https://rimelight\.com)?/api/cms/media/file/', 'https://cdn.rimelight.com/', 'g'));
  END IF;
  RETURN v;
END $$;
--> statement-breakpoint
DO $$
DECLARE
  live text;
  col record;
BEGIN
  SELECT string_agg(p.slug, ', ' ORDER BY p.slug) INTO live FROM pages p
    WHERE (pg_temp.content_text(p.content) <> p.content OR pg_temp.content_text(p.title) <> p.title
        OR pg_temp.content_text(p.description) <> p.description)
      AND (EXISTS (SELECT 1 FROM content_docs d WHERE d.page_id = p.id)
        OR EXISTS (SELECT 1 FROM content_drafts d WHERE d.page_id = p.id AND d.status IN ('Open', 'InReview')));
  IF live IS NOT NULL THEN
    RAISE EXCEPTION 'pages with old text have a live document: %', live;
  END IF;

  FOR col IN
    SELECT table_name AS t, column_name AS c FROM information_schema.columns
    WHERE table_schema = 'public' AND data_type = 'jsonb' AND table_name IN ('pages', 'page_drafts', 'page_versions',
      'page_templates', 'content_types', 'taxonomies', 'taxonomy_terms', 'bylines', 'site_settings')
  LOOP
    EXECUTE format('UPDATE %1$I SET %2$I = pg_temp.content_text(%2$I) WHERE pg_temp.content_text(%2$I) <> %2$I', col.t, col.c);
  END LOOP;
END $$;
--> statement-breakpoint
UPDATE "bylines" SET "avatar" = regexp_replace("avatar", '^(https://rimelight\.com)?/api/cms/media/file/', 'https://cdn.rimelight.com/')
  WHERE "avatar" ~ '^(https://rimelight\.com)?/api/cms/media/file/';
--> statement-breakpoint
UPDATE "content_search_index" SET "locale" = 'pt-BR' WHERE "locale" = 'pt';
--> statement-breakpoint
DROP TABLE IF EXISTS "_rimelight_cms_migrations";

