DROP TABLE "title_hero_catalogue";--> statement-breakpoint
ALTER TABLE "title_estate_expeditions" ADD COLUMN "cost" bigint NOT NULL;--> statement-breakpoint
ALTER TABLE "title_estate_expeditions" ADD COLUMN "cost_currency" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "title_estate_expeditions" ADD COLUMN "reward_currency" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "title_estate_expeditions" ADD COLUMN "release" text NOT NULL;--> statement-breakpoint
ALTER TABLE "title_ledger_batches" ADD COLUMN "release" text;--> statement-breakpoint
ALTER TABLE "title_estate_expeditions" ALTER COLUMN "reward" SET NOT NULL;