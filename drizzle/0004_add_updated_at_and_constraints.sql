ALTER TABLE "meal_ideas" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "height_check" CHECK ("user_profiles"."height" BETWEEN 50 AND 300);--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "weight_check" CHECK ("user_profiles"."weight" BETWEEN 20 AND 500);--> statement-breakpoint
ALTER TABLE "user_profiles" ADD CONSTRAINT "age_check" CHECK ("user_profiles"."age" BETWEEN 1 AND 120);