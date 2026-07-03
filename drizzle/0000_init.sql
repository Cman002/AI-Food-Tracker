CREATE TABLE `dishes` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`diameter_cm` real,
	`capacity_ml` real,
	`is_default` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `meals` (
	`id` text PRIMARY KEY NOT NULL,
	`timestamp` integer NOT NULL,
	`name` text NOT NULL,
	`items` text NOT NULL,
	`total_calories` integer NOT NULL,
	`protein` real NOT NULL,
	`carbs` real NOT NULL,
	`fat` real NOT NULL,
	`confidence` real NOT NULL,
	`photo_uri` text,
	`meal_type` text NOT NULL,
	`is_manual` integer NOT NULL,
	`dish_id` text
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`daily_target` integer,
	`use_health_burn` integer NOT NULL,
	`onboarding_complete` integer NOT NULL
);
