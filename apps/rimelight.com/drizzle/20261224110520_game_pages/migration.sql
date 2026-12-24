CREATE TABLE "gc_page_rooms" (
	"record_id" uuid PRIMARY KEY,
	"loro" bytea NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "web_pack" text NOT NULL;--> statement-breakpoint
ALTER TABLE "gc_page_rooms" ADD CONSTRAINT "gc_page_rooms_record_id_gc_records_id_fkey" FOREIGN KEY ("record_id") REFERENCES "gc_records"("id") ON DELETE CASCADE;