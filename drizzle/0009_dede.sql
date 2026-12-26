CREATE TABLE `dede` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`day` integer NOT NULL,
	`mode` text NOT NULL,
	`first` integer NOT NULL,
	`lines` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `dede_day` ON `dede` (`day`);