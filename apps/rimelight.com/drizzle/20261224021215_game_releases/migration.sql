CREATE TABLE "gc_backups" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_channel_history" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"channel" text NOT NULL,
	"release_id" bigint NOT NULL,
	"changed_by" uuid NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_channels" (
	"title" text,
	"channel" text,
	"release_id" bigint NOT NULL,
	CONSTRAINT "gc_channels_pkey" PRIMARY KEY("title","channel")
);
--> statement-breakpoint
CREATE TABLE "gc_live_items" (
	"record_id" uuid PRIMARY KEY,
	"title" text NOT NULL,
	"hash" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gc_release_items" (
	"release_id" bigint,
	"record_id" uuid,
	"hash" text NOT NULL,
	CONSTRAINT "gc_release_items_pkey" PRIMARY KEY("release_id","record_id")
);
--> statement-breakpoint
CREATE TABLE "gc_releases" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"version" text NOT NULL,
	"rc" integer NOT NULL,
	"status" text NOT NULL,
	"class" text NOT NULL,
	"reasons" text NOT NULL,
	"base_id" bigint,
	"restores_id" bigint,
	"position" integer,
	"types_hash" text NOT NULL,
	"content_hash" text NOT NULL,
	"server_fingerprint" text NOT NULL,
	"client_fingerprint" text NOT NULL,
	"server_pack" text NOT NULL,
	"client_pack" text NOT NULL,
	"rules_pack" text NOT NULL,
	"compiler" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"live_by" uuid,
	"live_at" timestamp with time zone,
	CONSTRAINT "gc_releases_title_version_rc_key" UNIQUE("title","version","rc")
);
--> statement-breakpoint
CREATE TABLE "gc_revisions" (
	"record_id" uuid,
	"hash" text,
	"body" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gc_revisions_pkey" PRIMARY KEY("record_id","hash")
);
--> statement-breakpoint
CREATE TABLE "gc_type_sets" (
	"title" text,
	"hash" text,
	"body" text NOT NULL,
	CONSTRAINT "gc_type_sets_pkey" PRIMARY KEY("title","hash")
);
--> statement-breakpoint
ALTER TABLE "gc_drafts" ADD COLUMN "base_hash" text;--> statement-breakpoint
ALTER TABLE "gc_drafts" ADD COLUMN "needs_build" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "gc_records" ADD COLUMN "first_live" text;--> statement-breakpoint
ALTER TABLE "gc_records" ADD COLUMN "discarded_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "gc_backups_title_idx" ON "gc_backups" ("title","created_at");--> statement-breakpoint
CREATE INDEX "gc_channel_history_release_idx" ON "gc_channel_history" ("release_id","channel");--> statement-breakpoint
CREATE INDEX "gc_release_items_record_idx" ON "gc_release_items" ("record_id");--> statement-breakpoint
CREATE UNIQUE INDEX "gc_releases_title_live_version_key" ON "gc_releases" ("title","version") WHERE "status" = 'live';--> statement-breakpoint
CREATE UNIQUE INDEX "gc_releases_title_position_key" ON "gc_releases" ("title","position");--> statement-breakpoint
ALTER TABLE "gc_channels" ADD CONSTRAINT "gc_channels_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id");--> statement-breakpoint
ALTER TABLE "gc_release_items" ADD CONSTRAINT "gc_release_items_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "gc_revisions" ADD CONSTRAINT "gc_revisions_record_id_gc_records_id_fkey" FOREIGN KEY ("record_id") REFERENCES "gc_records"("id");