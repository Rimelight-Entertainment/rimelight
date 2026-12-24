CREATE TABLE "gc_blocks" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"release_id" bigint,
	"record_id" uuid,
	"reason" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"lifted_by" uuid,
	"lifted_at" timestamp with time zone,
	CONSTRAINT "gc_blocks_one_target" CHECK (("release_id" IS NULL) <> ("record_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "gc_maintenance" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"release_id" bigint,
	"finish_by" timestamp with time zone NOT NULL,
	"started_by" uuid NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"switched_at" timestamp with time zone,
	"ended_by" uuid,
	"ended_at" timestamp with time zone,
	"outcome" text
);
--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "revoked_by" uuid;--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "revoked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "revoke_reason" text;--> statement-breakpoint
CREATE UNIQUE INDEX "gc_maintenance_open_key" ON "gc_maintenance" ("title") WHERE "ended_at" IS NULL;--> statement-breakpoint
ALTER TABLE "gc_blocks" ADD CONSTRAINT "gc_blocks_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id");--> statement-breakpoint
ALTER TABLE "gc_blocks" ADD CONSTRAINT "gc_blocks_record_id_gc_records_id_fkey" FOREIGN KEY ("record_id") REFERENCES "gc_records"("id");--> statement-breakpoint
ALTER TABLE "gc_maintenance" ADD CONSTRAINT "gc_maintenance_release_id_gc_releases_id_fkey" FOREIGN KEY ("release_id") REFERENCES "gc_releases"("id");