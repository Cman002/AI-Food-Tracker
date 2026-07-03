CREATE TABLE `corrections` (
	`id` text PRIMARY KEY NOT NULL,
	`timestamp` integer NOT NULL,
	`food_name_normalized` text NOT NULL,
	`ai_estimate` integer NOT NULL,
	`user_value` integer NOT NULL,
	`delta` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `saved_recipes` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`ingredients` text NOT NULL,
	`total_calories` integer NOT NULL,
	`protein` real NOT NULL,
	`carbs` real NOT NULL,
	`fat` real NOT NULL,
	`photo_uri` text,
	`times_logged` integer DEFAULT 0,
	`last_logged_at` integer
);
--> statement-breakpoint
ALTER TABLE `meals` ADD `photo_uri_side` text;--> statement-breakpoint
ALTER TABLE `meals` ADD `cooking_method` text;--> statement-breakpoint
ALTER TABLE `meals` ADD `meal_context` text;