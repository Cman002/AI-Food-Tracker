CREATE TABLE `weight_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`timestamp` integer NOT NULL,
	`weight_kg` real NOT NULL,
	`source` text NOT NULL,
	`photo_uri` text,
	`confidence` real,
	`notes` text
);
