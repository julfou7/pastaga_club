CREATE TABLE `results` (
	`game` text NOT NULL,
	`player` integer NOT NULL,
	`side` integer NOT NULL,
	`won` integer NOT NULL,
	`duel` integer NOT NULL,
	`at` integer NOT NULL,
	PRIMARY KEY(`game`, `player`)
);
--> statement-breakpoint
CREATE INDEX `results_player` ON `results` (`player`);