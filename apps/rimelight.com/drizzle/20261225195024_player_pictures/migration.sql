CREATE TABLE "player_pictures" (
	"hash" text PRIMARY KEY,
	"user_id" uuid,
	"type" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "player_pictures" ADD CONSTRAINT "player_pictures_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL;