CREATE TABLE "gc_public" (
	"title" text PRIMARY KEY,
	"release_id" bigint NOT NULL,
	"opened_by" uuid NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_public_changes" (
	"release_id" bigint,
	"record_id" uuid,
	"body" text NOT NULL,
	CONSTRAINT "gc_public_changes_pkey" PRIMARY KEY("release_id","record_id")
);
--> statement-breakpoint
CREATE TABLE "gc_public_files" (
	"title" text,
	"hash" text,
	"record_id" uuid,
	"language" text,
	"address" text,
	"name" text,
	"label" text,
	"intro" text,
	"search_name" text,
	"search_text" text,
	"search" tsvector GENERATED ALWAYS AS (setweight(to_tsvector('simple'::regconfig, coalesce(search_name, '')), 'A') || setweight(to_tsvector('simple'::regconfig, coalesce(search_text, '')), 'B')) STORED,
	"live" boolean DEFAULT false NOT NULL,
	CONSTRAINT "gc_public_files_pkey" PRIMARY KEY("title","hash")
);
--> statement-breakpoint
CREATE TABLE "gc_redirects" (
	"title" text,
	"address" text,
	"record_id" uuid NOT NULL,
	CONSTRAINT "gc_redirects_pkey" PRIMARY KEY("title","address")
);
--> statement-breakpoint
CREATE TABLE "gc_suggestions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"user_id" uuid,
	"record_id" uuid NOT NULL,
	"version" text NOT NULL,
	"language" text NOT NULL,
	"part" text,
	"seen" text,
	"text" text NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"reason" text,
	"draft_id" uuid,
	"released_in" text,
	"decided_by" uuid,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "notes" text DEFAULT '{}' NOT NULL;--> statement-breakpoint
CREATE INDEX "gc_public_files_search_idx" ON "gc_public_files" USING gin ("search") WHERE "live";--> statement-breakpoint
CREATE INDEX "gc_public_files_live_idx" ON "gc_public_files" ("title","record_id") WHERE "live";--> statement-breakpoint
CREATE INDEX "gc_suggestions_title_status_idx" ON "gc_suggestions" ("title","status","created_at");--> statement-breakpoint
CREATE INDEX "gc_suggestions_user_idx" ON "gc_suggestions" ("user_id","created_at");--> statement-breakpoint
ALTER TABLE "gc_public" ADD CONSTRAINT "gc_public_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id");--> statement-breakpoint
ALTER TABLE "gc_public_changes" ADD CONSTRAINT "gc_public_changes_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "gc_suggestions" ADD CONSTRAINT "gc_suggestions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "gc_suggestions" ADD CONSTRAINT "gc_suggestions_record_id_gc_records_id_fkey" FOREIGN KEY ("record_id") REFERENCES "gc_records"("id");--> statement-breakpoint
ALTER TABLE "gc_suggestions" ADD CONSTRAINT "gc_suggestions_draft_id_gc_records_id_fkey" FOREIGN KEY ("draft_id") REFERENCES "gc_records"("id");