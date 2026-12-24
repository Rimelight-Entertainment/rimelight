ALTER TABLE "gc_releases" ADD COLUMN "public_pack" text NOT NULL;--> statement-breakpoint
ALTER TABLE "gc_releases" ADD COLUMN "staff_pack" text NOT NULL;--> statement-breakpoint
ALTER TABLE "gc_dev_builds" ALTER COLUMN "branch" DROP NOT NULL;