CREATE TABLE `friends` (
	`asker` integer NOT NULL,
	`asked` integer NOT NULL,
	`state` integer NOT NULL,
	PRIMARY KEY(`asker`, `asked`)
);
--> statement-breakpoint
CREATE INDEX `friends_asked` ON `friends` (`asked`);--> statement-breakpoint
CREATE TABLE `invites` (
	`host` integer NOT NULL,
	`guest` integer NOT NULL,
	`code` text NOT NULL,
	`at` integer NOT NULL,
	`open` integer NOT NULL,
	PRIMARY KEY(`host`, `guest`)
);
--> statement-breakpoint
CREATE INDEX `invites_guest` ON `invites` (`guest`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`secret` text NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`push` text,
	`seen` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_secret_unique` ON `players` (`secret`);--> statement-breakpoint
CREATE UNIQUE INDEX `players_slug_unique` ON `players` (`slug`);--> statement-breakpoint
CREATE TABLE `settings` (
	`name` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
