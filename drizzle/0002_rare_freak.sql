CREATE TABLE `devices` (
	`secret` text PRIMARY KEY NOT NULL,
	`player` integer NOT NULL,
	`push` text,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `devices_player` ON `devices` (`player`);--> statement-breakpoint
ALTER TABLE `players` ADD `google` text;--> statement-breakpoint
ALTER TABLE `players` ADD `tir` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `players_google_unique` ON `players` (`google`);--> statement-breakpoint
INSERT INTO `devices` (`secret`, `player`, `push`, `seen`) SELECT `secret`, `id`, `push`, `seen` FROM `players`;
