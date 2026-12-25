CREATE TABLE "player_author_marks" (
	"user_id" uuid,
	"author_id" uuid,
	"mark" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_author_marks_pkey" PRIMARY KEY("user_id","author_id")
);
--> statement-breakpoint
CREATE TABLE "player_build_marks" (
	"build_id" uuid,
	"mark" text,
	"user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_build_marks_pkey" PRIMARY KEY("build_id","mark","user_id")
);
--> statement-breakpoint
CREATE TABLE "player_builds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"address" text NOT NULL CONSTRAINT "player_builds_address_key" UNIQUE,
	"owner_id" uuid,
	"name" text NOT NULL,
	"body" jsonb NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"version" text NOT NULL,
	"visibility" text NOT NULL,
	"original_id" uuid,
	"revision" integer DEFAULT 1 NOT NULL,
	"featured_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	"removed_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_login_codes" (
	"hash" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"challenge" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_profiles" (
	"user_id" uuid PRIMARY KEY,
	"name" text NOT NULL,
	"about" text DEFAULT '' NOT NULL,
	"blocked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "player_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"build_id" uuid NOT NULL,
	"user_id" uuid,
	"kind" text NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"decided_at" timestamp with time zone,
	"decided_by" uuid,
	"decision" text
);
--> statement-breakpoint
CREATE TABLE "player_sessions" (
	"hash" text PRIMARY KEY,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"used_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "player_author_marks_author_idx" ON "player_author_marks" ("author_id","mark");--> statement-breakpoint
CREATE INDEX "player_build_marks_user_idx" ON "player_build_marks" ("user_id","mark");--> statement-breakpoint
CREATE INDEX "player_builds_shown_idx" ON "player_builds" ("title","kind","updated_at") WHERE "visibility" = 'everyone' AND "removed_at" IS NULL;--> statement-breakpoint
CREATE INDEX "player_builds_owner_idx" ON "player_builds" ("owner_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "player_profiles_name_key" ON "player_profiles" (lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "player_reports_open_key" ON "player_reports" ("build_id","user_id") WHERE "decided_at" IS NULL;--> statement-breakpoint
CREATE INDEX "player_reports_user_idx" ON "player_reports" ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "player_sessions_user_idx" ON "player_sessions" ("user_id");--> statement-breakpoint
ALTER TABLE "player_author_marks" ADD CONSTRAINT "player_author_marks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_author_marks" ADD CONSTRAINT "player_author_marks_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_build_marks" ADD CONSTRAINT "player_build_marks_build_id_player_builds_id_fkey" FOREIGN KEY ("build_id") REFERENCES "player_builds"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_build_marks" ADD CONSTRAINT "player_build_marks_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_builds" ADD CONSTRAINT "player_builds_owner_id_users_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "player_builds" ADD CONSTRAINT "player_builds_original_id_player_builds_id_fkey" FOREIGN KEY ("original_id") REFERENCES "player_builds"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "player_login_codes" ADD CONSTRAINT "player_login_codes_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_reports" ADD CONSTRAINT "player_reports_build_id_player_builds_id_fkey" FOREIGN KEY ("build_id") REFERENCES "player_builds"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "player_reports" ADD CONSTRAINT "player_reports_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "player_sessions" ADD CONSTRAINT "player_sessions_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;