CREATE TABLE "gc_dev_builds" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"branch" text NOT NULL,
	"content_hash" text NOT NULL,
	"server_fingerprint" text NOT NULL,
	"client_fingerprint" text NOT NULL,
	"server_pack" text NOT NULL,
	"client_pack" text NOT NULL,
	"rules_pack" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_drafts" (
	"record_id" uuid PRIMARY KEY,
	"revision" bigint DEFAULT 0 NOT NULL,
	"body" text,
	"hash" text,
	"ready" boolean DEFAULT false NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"type_id" uuid NOT NULL,
	"key" text NOT NULL,
	"code" integer,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gc_records_title_key_key" UNIQUE("title","key")
);
--> statement-breakpoint
CREATE TABLE "gc_types" (
	"title" text,
	"id" uuid,
	"name" text NOT NULL,
	"body" text NOT NULL,
	"hash" text NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gc_types_pkey" PRIMARY KEY("title","id"),
	CONSTRAINT "gc_types_title_name_key" UNIQUE("title","name")
);
--> statement-breakpoint
CREATE INDEX "gc_dev_builds_title_branch_idx" ON "gc_dev_builds" ("title","branch","id");--> statement-breakpoint
CREATE UNIQUE INDEX "gc_records_title_code_key" ON "gc_records" ("title","code") WHERE "code" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "gc_records_title_type_idx" ON "gc_records" ("title","type_id");--> statement-breakpoint
ALTER TABLE "gc_drafts" ADD CONSTRAINT "gc_drafts_record_id_gc_records_id_fkey" FOREIGN KEY ("record_id") REFERENCES "gc_records"("id") ON DELETE CASCADE;--> statement-breakpoint
-- The roles for game content. src/space/game-content-logic.ts says what each may do. Admins have every right.
ALTER TABLE "user_roles" DROP CONSTRAINT IF EXISTS "user_roles_role_check";--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_check"
  CHECK ("role" IN ('admin', 'hr', 'content_editor', 'game_editor', 'game_schema_editor', 'game_reviewer', 'release_manager', 'game_see_all'));
