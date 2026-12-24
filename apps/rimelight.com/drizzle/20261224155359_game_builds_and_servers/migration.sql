CREATE TABLE "gc_game_builds" (
	"id" bigserial PRIMARY KEY,
	"title" text NOT NULL,
	"release" text NOT NULL,
	"server_fingerprint" text NOT NULL,
	"client_fingerprint" text NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gc_game_builds_key" UNIQUE("title","release","server_fingerprint","client_fingerprint")
);
--> statement-breakpoint
ALTER TABLE "game_server_credentials" ADD COLUMN "slot" text;